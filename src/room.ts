// O quarto em 3D. Tudo aqui é geometria simples montada em código; as únicas imagens são
// a tela do Casamy, a tela do JRPG e os sprites do Caridle, que viram carrinhos de voxel.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'
import type { Lang, PlaceId } from './content.ts'
import { FOLDERS } from './html.ts'
import { PORTRAIT, spriteToRGBA } from './rpg/sprites.ts'

export type CatId = 'lili' | 'todinho'
type PickId = PlaceId | CatId | 'lampada'
export type Anchor = { x: number; y: number }

type View = { target: [number, number, number]; azimuth: number; elevation: number; size: number }

const NIGHT = '#1d2440'
const INK = '#1a1916'
const CREAM = '#fbeedb'
const AMBER = '#f3b431'
const WOOD = '#8c5a3c'

// Para onde a câmera vai ao abrir cada lugar. size = metade da altura visível, em unidades da cena.
const VIEWS: Record<PlaceId, View> = {
  casamy: { target: [1.3, 1.25, -1.2], azimuth: 38, elevation: 16, size: 2.1 },
  caridle: { target: [0.2, 0.2, 1.5], azimuth: 30, elevation: 40, size: 2.4 },
  retrato: { target: [5.65, 1.35, -1.2], azimuth: 14, elevation: 14, size: 2.6 },
  conty: { target: [-3.7, 1.0, 0.1], azimuth: 66, elevation: 16, size: 1.9 },
  rpg: { target: [-2.3, 1.55, -2.7], azimuth: 24, elevation: 18, size: 1.8 },
  sobre: { target: [2.0, 2.1, -2.9], azimuth: 16, elevation: 10, size: 1.5 },
  contato: { target: [1.1, 0.75, 3.8], azimuth: 34, elevation: 18, size: 1.8 },
}
const HOME: View = { target: [1.15, 1.0, 0.1], azimuth: 45, elevation: 33, size: 5.4 }

const ANCHORS: Record<PlaceId, [number, number, number]> = {
  casamy: [1.3, 2.75, -1.2],
  caridle: [2.2, 0.45, 1.75],
  retrato: [5.65, 3.75, -3],
  conty: [-3.75, 2.1, 0.95],
  rpg: [-2.4, 2.85, -2.9],
  sobre: [2.0, 3.15, -2.9],
  contato: [1.1, 1.75, 3.8],
}

const rad = T.MathUtils.degToRad
const mat = (color: string, extra: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color, roughness: 0.85, ...extra })

function box(parent: T.Object3D, size: [number, number, number], color: string | T.Material, pos: [number, number, number], radius = 0.03): T.Mesh {
  const r = Math.min(radius, size[0] / 2.1, size[1] / 2.1, size[2] / 2.1)
  const mesh = new T.Mesh(new RoundedBoxGeometry(...size, 2, r), typeof color === 'string' ? mat(color) : color)
  mesh.position.set(...pos)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function add(parent: T.Object3D, geometry: T.BufferGeometry, color: string | T.Material, pos: [number, number, number]): T.Mesh {
  const mesh = new T.Mesh(geometry, typeof color === 'string' ? mat(color) : color)
  mesh.position.set(...pos)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): T.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = src
  })

/** Tela acesa: a imagem com os cantos arredondados, sem sofrer com a luz do quarto. */
function screen(image: HTMLImageElement, w: number, h: number, radius: number): T.Mesh {
  const pw = 640
  const ph = Math.round((pw * h) / w)
  const map = canvasTexture(pw, ph, (ctx) => {
    ctx.beginPath()
    ctx.roundRect(0, 0, pw, ph, (radius / w) * pw)
    ctx.clip()
    const scale = Math.max(pw / image.width, ph / image.height)
    ctx.drawImage(image, (pw - image.width * scale) / 2, 0, image.width * scale, image.height * scale)
  })
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true, toneMapped: false }))
}

// ---------------------------------------------------------------- lápis (Retrato Falado)

const PAPER = new T.MeshBasicMaterial({ color: '#c9bb97', toneMapped: false })
const PAPER_DARK = new T.MeshBasicMaterial({ color: '#b5a681', toneMapped: false })
const OUTLINE = new T.MeshBasicMaterial({ color: '#2c2720', side: T.BackSide, toneMapped: false })
const PENCIL = new LineMaterial({ color: '#2c2720', linewidth: 1.5, transparent: true, opacity: 0.85 })
const PENCIL_SOFT = new LineMaterial({ color: '#2c2720', linewidth: 1, transparent: true, opacity: 0.5 })

let seed = 7
const random = () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

/** Refaz cada aresta com dois traços tortos que passam um pouco do ponto, como num esboço. */
function sketch(positions: ArrayLike<number>, wobble = 0.018): number[] {
  const out: number[] = []
  for (let i = 0; i < positions.length; i += 6) {
    const a = new T.Vector3(positions[i], positions[i + 1], positions[i + 2])
    const b = new T.Vector3(positions[i + 3], positions[i + 4], positions[i + 5])
    const d = b.clone().sub(a).normalize()
    for (let pass = 0; pass < 2; pass++) {
      const j = () => (random() - 0.5) * wobble
      const over = random() * 0.05
      out.push(a.x - d.x * over + j(), a.y - d.y * over + j(), a.z - d.z * over + j())
      out.push(b.x + d.x * over + j(), b.y + d.y * over + j(), b.z + d.z * over + j())
    }
  }
  return out
}

function strokes(parent: T.Object3D, segments: number[], material = PENCIL) {
  const lines = new LineSegments2(new LineSegmentsGeometry().setPositions(sketch(segments)), material)
  parent.add(lines)
}

function pencil(parent: T.Object3D, geometry: T.BufferGeometry, pos: [number, number, number], opts: { fill?: T.Material; edges?: boolean; hull?: number; rot?: [number, number, number] } = {}): T.Group {
  const group = new T.Group()
  group.position.set(...pos)
  if (opts.rot) group.rotation.set(...opts.rot)
  group.add(new T.Mesh(geometry, opts.fill ?? PAPER))
  if (opts.edges !== false) strokes(group, Array.from(new T.EdgesGeometry(geometry, 30).attributes.position.array))
  if (opts.hull) {
    const hull = geometry.clone()
    const p = hull.attributes.position
    const n = hull.attributes.normal
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * opts.hull, p.getY(i) + n.getY(i) * opts.hull, p.getZ(i) + n.getZ(i) * opts.hull)
    group.add(new T.Mesh(hull, OUTLINE))
  }
  parent.add(group)
  return group
}

/** O corredor de 1974 e Ele, no fundo. */
function buildCorridor(scene: T.Scene) {
  const g = new T.Group()
  g.position.set(5.65, 0, -0.5)
  scene.add(g)
  const W = 2.5
  const L = 5
  const back = -L / 2
  pencil(g, new T.BoxGeometry(W, 0.3, L), [0, -0.15, 0], { fill: PAPER_DARK })
  pencil(g, new T.BoxGeometry(W, 3.3, 0.14), [0, 1.65, back - 0.07])
  // tábuas do piso
  const floor: number[] = []
  for (let i = 1; i < 8; i++) {
    const x = -W / 2 + (W / 8) * i
    floor.push(x, 0.012, back, x, 0.012, -back)
  }
  for (let i = 0; i < 12; i++) {
    const c = Math.floor(random() * 8)
    const x = -W / 2 + (W / 8) * c
    const z = back + random() * L
    floor.push(x, 0.012, z, x + W / 8, 0.012, z)
  }
  strokes(g, floor, PENCIL_SOFT)
  // lambri
  const wall: number[] = [-W / 2, 1.05, back + 0.02, W / 2, 1.05, back + 0.02, -W / 2, 0.98, back + 0.02, W / 2, 0.98, back + 0.02]
  for (let i = 1; i < 14; i++) {
    const x = -W / 2 + (W / 14) * i
    wall.push(x, 0, back + 0.02, x, 0.98, back + 0.02)
  }
  // hachura no canto de cima
  for (let i = 0; i < 26; i++) {
    const x = -W / 2 + 0.1 + i * 0.045
    wall.push(x, 3.25, back + 0.02, x - 0.08 - random() * 0.1, 3.25 - (1 - i / 26) * 0.9 - 0.1, back + 0.02)
  }
  strokes(g, wall, PENCIL_SOFT)
  // porta
  pencil(g, new T.BoxGeometry(1.14, 2.3, 0.06), [0, 1.15, back + 0.03])
  pencil(g, new T.BoxGeometry(0.92, 2.14, 0.06), [0, 1.07, back + 0.06], { fill: PAPER_DARK })
  for (const [x, y, h] of [[-0.22, 1.6, 0.8], [0.22, 1.6, 0.8], [-0.22, 0.55, 0.75], [0.22, 0.55, 0.75]]) pencil(g, new T.BoxGeometry(0.32, h, 0.02), [x, y, back + 0.1], { fill: PAPER_DARK })
  // relógio de pé
  pencil(g, new T.BoxGeometry(0.42, 1.9, 0.34), [0.98, 0.95, back + 0.2])
  pencil(g, new T.BoxGeometry(0.5, 0.42, 0.4), [0.98, 2.1, back + 0.22])
  pencil(g, new T.CylinderGeometry(0.14, 0.14, 0.02, 24), [0.98, 2.1, back + 0.44], { rot: [Math.PI / 2, 0, 0], hull: 0.012 })
  strokes(g, [0.98, 2.1, back + 0.47, 0.98, 2.2, back + 0.47, 0.98, 2.1, back + 0.47, 1.05, 2.06, back + 0.47])
  // retrato oval
  const oval = pencil(g, new T.CylinderGeometry(0.2, 0.2, 0.04, 28), [-0.88, 1.85, back + 0.04], { rot: [Math.PI / 2, 0, 0], hull: 0.015 })
  oval.scale.z = 1.3
  // caixas
  pencil(g, new T.BoxGeometry(0.5, 0.32, 0.42), [-0.9, 0.16, back + 0.35], { rot: [0, 0.2, 0] })
  pencil(g, new T.BoxGeometry(0.44, 0.26, 0.38), [-0.9, 0.45, back + 0.35], { rot: [0, -0.1, 0] })

  // Ele: casaco comprido, chapéu enterrado, 1,90 m
  const he = new T.Group()
  g.add(he)
  const hull = 0.016
  const coat = new T.LatheGeometry([[0.0, 1.5], [0.12, 1.49], [0.23, 1.42], [0.245, 1.25], [0.215, 1.0], [0.25, 0.7], [0.31, 0.36], [0.3, 0.35], [0, 0.36]].reverse().map(([x, y]) => new T.Vector2(x, y)), 20)
  pencil(he, coat, [0, 0, 0], { edges: false, hull }).scale.z = 0.72
  strokes(he, [0, 1.38, 0.17, 0.01, 0.9, 0.17, 0.01, 0.9, 0.17, 0.02, 0.38, 0.235, -0.09, 1.46, 0.12, 0, 1.2, 0.18, 0.09, 1.46, 0.12, 0, 1.2, 0.18])
  const legs: T.Group[] = []
  for (const s of [-1, 1]) {
    const arm = pencil(he, new T.CapsuleGeometry(0.068, 0.62, 4, 10), [s * 0.275, 1.05, 0], { edges: false, hull })
    arm.rotation.z = s * 0.1
    const leg = new T.Group()
    leg.position.set(s * 0.1, 0.45, 0)
    pencil(leg, new T.CylinderGeometry(0.07, 0.06, 0.45, 10), [0, -0.22, 0], { edges: false, hull })
    pencil(leg, new T.BoxGeometry(0.11, 0.07, 0.25), [0, -0.415, 0.06], { hull })
    he.add(leg)
    legs.push(leg)
  }
  pencil(he, new T.SphereGeometry(0.115, 16, 12), [0, 1.62, 0], { edges: false, hull }).scale.y = 1.2
  pencil(he, new T.CylinderGeometry(0.25, 0.25, 0.022, 24), [0, 1.7, 0.02], { edges: false, hull, rot: [0.08, 0, 0] })
  pencil(he, new T.CylinderGeometry(0.12, 0.145, 0.17, 20), [0, 1.79, 0], { fill: PAPER_DARK, edges: false, hull, rot: [0.08, 0, 0] })
  he.scale.setScalar(1.1)
  const START = back + 0.75
  he.position.z = START

  // "Enquanto você olha, Ele anda": só dá um passo com o projeto aberto.
  let watched = 0
  return (dt: number, focused: boolean, still: boolean) => {
    watched = focused ? watched + dt : 0
    if (still) return
    const step = 1.5
    const n = Math.min(Math.floor(watched / step), 9)
    const t = Math.min(((watched / step) % 1) / 0.45, 1)
    const walking = focused && n > 0 && n < 9
    const goal = START + Math.max(0, n - 1 + (walking ? t : 1)) * (n > 0 ? 0.24 : 0)
    he.position.z = focused ? goal : T.MathUtils.damp(he.position.z, START, 4, dt)
    const swing = walking ? Math.sin(t * Math.PI) * 0.45 * (n % 2 ? 1 : -1) : 0
    legs[0].rotation.x = swing
    legs[1].rotation.x = -swing
  }
}

// ---------------------------------------------------------------- pista (Caridle)

const TRACK = { half: 1.45, radius: 0.72, x: 0.15, z: 1.62 }

/** Posição e direção num circuito em forma de estádio. */
function onTrack(distance: number, lane: number): { x: number; z: number; angle: number } {
  const { half, radius } = TRACK
  const r = radius + lane
  const straight = half * 2
  const arc = Math.PI * radius
  let d = distance % (2 * straight + 2 * arc)
  if (d < straight) return { x: -half + d, z: r, angle: 0 }
  d -= straight
  if (d < arc) {
    const a = d / radius
    return { x: half + Math.sin(a) * r, z: Math.cos(a) * r, angle: a }
  }
  d -= arc
  if (d < straight) return { x: half - d, z: -r, angle: Math.PI }
  d -= straight
  const a = d / radius
  return { x: -half - Math.sin(a) * r, z: -Math.cos(a) * r, angle: Math.PI + a }
}

function buildTrack(scene: T.Scene, sprites: HTMLImageElement) {
  const g = new T.Group()
  g.position.set(TRACK.x, 0.015, TRACK.z)
  scene.add(g)
  const w = (TRACK.half + TRACK.radius + 0.4) * 2
  const h = (TRACK.radius + 0.4) * 2
  const px = 220
  const map = canvasTexture(w * px, h * px, (ctx) => {
    const path = () => {
      ctx.beginPath()
      const { half, radius } = TRACK
      ctx.roundRect((w / 2 - half - radius) * px, (h / 2 - radius) * px, (half + radius) * 2 * px, radius * 2 * px, radius * px)
    }
    for (const [width, color, dash] of [[0.76, '#15121f', 0], [0.72, AMBER, 0], [0.67, '#3a3148', 0], [0.035, CREAM, 0.16]] as const) {
      ctx.lineWidth = width * px
      ctx.strokeStyle = color
      ctx.setLineDash(dash ? [dash * px, dash * px] : [])
      path()
      ctx.stroke()
    }
    // largada quadriculada
    for (let i = 0; i < 2; i++) for (let j = 0; j < 8; j++) {
      ctx.fillStyle = (i + j) % 2 ? '#15121f' : CREAM
      ctx.fillRect((w / 2 + i * 0.08) * px, (h / 2 + TRACK.radius - 0.32 + j * 0.08) * px, 0.08 * px, 0.08 * px)
    }
  })
  const road = new T.Mesh(new T.PlaneGeometry(w, h), mat('#ffffff', { map, transparent: true }))
  road.rotation.x = -Math.PI / 2
  road.receiveShadow = true
  g.add(road)

  // Cada pixel do sprite vira um cubinho. A cabine é mais estreita que a carroceria.
  const canvas = document.createElement('canvas')
  canvas.width = sprites.width
  canvas.height = sprites.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(sprites, 0, 0)
  const cube = new T.BoxGeometry(1, 1, 1)
  const cars = [0, 1].map((index) => {
    const { data } = ctx.getImageData(index * 96, 0, 96, 96)
    const cells: [number, number, number][] = []
    let bottom = 0
    let top = 96
    for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
      const i = (y * 96 + x) * 4
      if (data[i + 3] < 250) continue
      cells.push([x, y, i])
      bottom = Math.max(bottom, y)
      top = Math.min(top, y)
    }
    // Visto de cima, o contorno preto e os vidros listram o teto: ali entra a cor mais comum da lataria.
    const light = (i: number) => data[i] + data[i + 1] + data[i + 2]
    const count = new Map<number, number>()
    let body = cells[0][2]
    let most = 0
    for (const [, , i] of cells) {
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]]
      if (light(i) < 230 || Math.max(r, g, b) - Math.min(r, g, b) < 60) continue
      const key = (r << 16) | (g << 8) | b
      const n = (count.get(key) ?? 0) + 1
      count.set(key, n)
      if (n > most) [most, body] = [n, i]
    }
    const paint = (y: number, i: number) => (y < 2 || data[i - 96 * 4 + 3] < 250 || data[i - 96 * 8 + 3] < 250 ? body : i)
    const mesh = new T.InstancedMesh(cube, new T.MeshStandardMaterial({ roughness: 0.5 }), cells.length)
    const s = 0.0105
    const m = new T.Matrix4()
    const color = new T.Color()
    const height = bottom - top
    cells.forEach(([x, y, i], n) => {
      const up = (bottom - y) / height
      const depth = up > 0.58 ? 0.27 : 0.36
      m.makeScale(s, s, depth).setPosition((x - 48) * s, (bottom - y + 0.5) * s, 0)
      mesh.setMatrixAt(n, m)
      const c = paint(y, i)
      mesh.setColorAt(n, color.setRGB(data[c] / 255, data[c + 1] / 255, data[c + 2] / 255, T.SRGBColorSpace).multiplyScalar(1.7))
    })
    mesh.castShadow = true
    g.add(mesh)
    return mesh
  })
  const place = [0.35, 0]
  const lanes = [0.17, -0.17]
  return (dt: number, time: number, focused: boolean) => {
    const base = focused ? 1.5 : 1.05
    // O ritmo varia para os dois se revezarem na frente.
    place[0] += dt * base * (1 + Math.sin(time * 0.5) * 0.14)
    place[1] += dt * base * (1 - Math.sin(time * 0.5) * 0.14)
    cars.forEach((car, i) => {
      const p = onTrack(place[i], lanes[i])
      car.position.set(p.x, 0.01, p.z)
      car.rotation.y = p.angle
    })
  }
}

// ---------------------------------------------------------------- gatos

type CatLook = { body: string; belly: string; ears: [string, string]; patch: string; tail: string; face: string }
function buildCat(scene: T.Scene, look: CatLook, pos: [number, number, number], turn: number) {
  const g = new T.Group()
  g.position.set(...pos)
  g.rotation.y = turn
  scene.add(g)
  box(g, [0.36, 0.42, 0.42], look.body, [0, 0.24, 0], 0.14)
  box(g, [0.22, 0.32, 0.05], look.belly, [0, 0.22, 0.2], 0.025)
  box(g, [0.12, 0.24, 0.26], look.patch, [0.135, 0.27, -0.06], 0.05)
  box(g, [0.12, 0.2, 0.22], look.tail, [-0.135, 0.2, -0.07], 0.05)
  const head = new T.Group()
  head.position.set(0, 0.58, 0.1)
  g.add(head)
  box(head, [0.38, 0.32, 0.32], look.body, [0, 0, 0], 0.11)
  box(head, [0.2, 0.13, 0.05], look.face, [0, -0.07, 0.155], 0.02)
  box(head, [0.045, 0.03, 0.03], '#d98a8a', [0, -0.035, 0.18], 0.01)
  const eyes: T.Mesh[] = []
  for (const s of [-1, 1]) {
    const ear = add(head, new T.ConeGeometry(0.075, 0.14, 4), look.ears[s < 0 ? 0 : 1], [s * 0.12, 0.2, 0])
    ear.rotation.y = Math.PI / 4
    eyes.push(box(head, [0.05, 0.07, 0.03], '#1d1a16', [s * 0.095, 0.03, 0.155], 0.012))
    box(head, [0.018, 0.022, 0.012], '#ffffff', [s * 0.095 + 0.01, 0.045, 0.172], 0.004)
    box(g, [0.11, 0.09, 0.15], look.belly, [s * 0.1, 0.045, 0.22], 0.04)
  }
  box(head, [0.17, 0.17, 0.3], look.patch, [0.112, 0.085, 0.018], 0.05)
  box(head, [0.15, 0.1, 0.24], look.tail, [-0.115, 0.12, -0.03], 0.04)
  const tail = new T.Group()
  tail.position.set(0.12, 0.09, -0.18)
  g.add(tail)
  box(tail, [0.1, 0.1, 0.46], look.tail, [0, 0, -0.18], 0.045)
  g.scale.setScalar(1.1)
  const phase = pos[0]
  let jump = 0
  return {
    group: g,
    pet: () => (jump = 1),
    update(dt: number, time: number) {
      tail.rotation.y = Math.sin(time * 1.6 + phase) * 0.45
      const blink = (time + phase * 3) % 4.2 < 0.13 ? 0.1 : 1
      for (const eye of eyes) eye.scale.y = blink
      head.rotation.z = Math.sin(time * 0.5 + phase) * 0.06
      jump = Math.max(0, jump - dt * 2.2)
      g.position.y = pos[1] + Math.sin((1 - jump) * Math.PI) * (jump > 0 ? 0.28 : 0)
    },
  }
}

// ---------------------------------------------------------------- o quarto

export type RoomEvents = {
  pick(id: PlaceId): void
  pet(cat: CatId, at: Anchor): void
  hover(id: PlaceId | null): void
  frame(anchors: Record<PlaceId, Anchor>): void
}

export async function createRoom(canvas: HTMLCanvasElement, events: RoomEvents, lang: Lang) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12

  const [phonePt, phoneEn, rpgImage, carImage] = await Promise.all(
    ['/img/casamy-casa-pt.webp', '/img/casamy-casa-en.webp', '/rpg/og.png', '/img/caridle-carros.png'].map(loadImage),
  )

  const scene = new T.Scene()
  scene.background = new T.Color(NIGHT)
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80)

  // luz
  scene.add(new T.HemisphereLight('#c3c9ea', '#5a4148', 1.35))
  const moon = new T.DirectionalLight('#e6e8ff', 1.45)
  moon.position.set(5, 11, 8)
  moon.castShadow = true
  moon.shadow.mapSize.set(2048, 2048)
  Object.assign(moon.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 })
  moon.shadow.bias = -0.0004
  moon.shadow.normalBias = 0.03
  moon.shadow.radius = 3
  scene.add(moon)

  // casca do quarto
  box(scene, [8, 0.3, 6], '#9c6443', [0, -0.16, 0])
  for (let i = 0; i < 12; i++) box(scene, [7.96, 0.02, 0.485], i % 2 ? '#c98a5d' : '#c08156', [0, 0, -2.75 + i * 0.5], 0.004)
  box(scene, [8.18, 3.6, 0.18], '#c5d39a', [-0.09, 1.5, -3.09], 0.02)
  box(scene, [0.18, 3.6, 6], '#b3c8ec', [-4.09, 1.5, 0], 0.02)
  box(scene, [8, 0.16, 0.05], CREAM, [0, 0.08, -2.98], 0.01)
  box(scene, [0.05, 0.16, 6], CREAM, [-3.98, 0.08, 0], 0.01)

  // janela
  const win = new T.Group()
  win.position.set(0.05, 2.05, -2.98)
  scene.add(win)
  box(win, [1.5, 1.35, 0.08], CREAM, [0, 0, 0])
  const sky = canvasTexture(256, 220, (ctx) => {
    ctx.fillStyle = '#2c3768'
    ctx.fillRect(0, 0, 256, 220)
    ctx.fillStyle = '#fff3cf'
    ctx.beginPath()
    ctx.arc(188, 58, 24, 0, 7)
    ctx.fill()
    for (let i = 0; i < 26; i++) ctx.fillRect(random() * 256, random() * 150, 2, 2)
    // Taubaté lá fora
    for (let i = 0; i < 9; i++) {
      const h = 30 + random() * 50
      ctx.fillStyle = '#1b2345'
      ctx.fillRect(i * 30, 220 - h, 28, h)
      ctx.fillStyle = '#f3b431'
      for (let k = 0; k < 4; k++) if (random() > 0.45) ctx.fillRect(i * 30 + 5 + (k % 2) * 12, 220 - h + 8 + (k >> 1) * 14, 5, 6)
    }
  })
  const glass = new T.Mesh(new T.PlaneGeometry(1.32, 1.17), new T.MeshBasicMaterial({ map: sky }))
  glass.position.z = 0.045
  win.add(glass)
  box(win, [0.05, 1.2, 0.05], CREAM, [0, 0, 0.05], 0.01)
  box(win, [1.66, 0.07, 0.2], CREAM, [0, -0.7, 0.08], 0.02)

  // lugares clicáveis
  const pickables: T.Mesh[] = []
  const groups = {} as Record<PlaceId, T.Group>
  const invisible = new T.MeshBasicMaterial({ visible: false })
  const hit = (id: PickId, size: [number, number, number], pos: [number, number, number]) => {
    const mesh = new T.Mesh(new T.BoxGeometry(...size), invisible)
    mesh.position.set(...pos)
    mesh.userData.id = id
    scene.add(mesh)
    pickables.push(mesh)
  }
  const place = (id: PlaceId) => {
    const g = new T.Group()
    scene.add(g)
    groups[id] = g
    return g
  }

  // mesa e computador (portfólio RPG)
  box(scene, [2.7, 0.1, 1.1], '#f4dfc0', [-2.35, 1.05, -2.4])
  for (const x of [-3.6, -1.1]) for (const z of [-2.85, -1.95]) box(scene, [0.09, 1.02, 0.09], WOOD, [x, 0.51, z])
  const pc = place('rpg')
  box(pc, [1.72, 0.98, 0.09], INK, [-2.4, 1.98, -2.68])
  box(pc, [0.18, 0.4, 0.1], INK, [-2.4, 1.32, -2.72])
  box(pc, [0.62, 0.04, 0.32], INK, [-2.4, 1.12, -2.68])
  const tv = screen(rpgImage, 1.6, 0.86, 0.02)
  tv.position.set(-2.4, 1.98, -2.632)
  pc.add(tv)
  box(scene, [0.92, 0.05, 0.3], CREAM, [-2.45, 1.125, -2.16])
  for (let r = 0; r < 3; r++) for (let k = 0; k < 11; k++) box(scene, [0.062, 0.03, 0.062], r === 0 && k === 0 ? AMBER : '#cdbfa6', [-2.85 + k * 0.08, 1.16, -2.24 + r * 0.08], 0.008)
  box(scene, [0.15, 0.06, 0.22], CREAM, [-1.72, 1.13, -2.14], 0.03)
  add(scene, new T.CylinderGeometry(0.09, 0.08, 0.2, 24), '#e2694a', [-3.35, 1.2, -2.2])
  hit('rpg', [1.8, 1.2, 0.3], [-2.4, 1.9, -2.6])

  // luminária da mesa
  const shade = mat(AMBER, { emissive: '#f3a431', emissiveIntensity: 0.6 })
  add(scene, new T.CylinderGeometry(0.13, 0.13, 0.03, 24), INK, [-1.25, 1.115, -2.6])
  add(scene, new T.CylinderGeometry(0.02, 0.02, 0.75, 8), INK, [-1.25, 1.48, -2.6])
  add(scene, new T.CylinderGeometry(0.12, 0.25, 0.27, 32, 1, true), shade, [-1.25, 1.92, -2.6])
  shade.side = T.DoubleSide
  const lamp = new T.PointLight('#ffbf73', 15, 7, 1.6)
  lamp.position.set(-1.25, 1.95, -2.15)
  scene.add(lamp)
  hit('lampada', [0.55, 1, 0.5], [-1.25, 1.65, -2.6])

  // cadeira
  const chair = new T.Group()
  chair.position.set(-2.35, 0, -1.25)
  chair.rotation.y = 0.35
  scene.add(chair)
  box(chair, [0.78, 0.13, 0.72], '#2a3fb5', [0, 0.62, 0], 0.06)
  box(chair, [0.74, 0.78, 0.12], '#2a3fb5', [0, 1.15, 0.36], 0.06)
  add(chair, new T.CylinderGeometry(0.045, 0.045, 0.55, 12), INK, [0, 0.33, 0])
  for (let i = 0; i < 5; i++) {
    const leg = box(chair, [0.36, 0.05, 0.07], INK, [Math.cos(i * 1.257) * 0.18, 0.06, Math.sin(i * 1.257) * 0.18], 0.02)
    leg.rotation.y = -i * 1.257
  }

  // estante com as sete pastas (Conty)
  const shelf = place('conty')
  shelf.position.set(-3.72, 0, 0.15)
  for (const z of [-0.93, 0.93]) box(shelf, [0.5, 1.6, 0.07], WOOD, [0, 0.8, z])
  for (const y of [0.1, 0.85, 1.6]) box(shelf, [0.5, 0.07, 1.93], WOOD, [0, y, 0])
  box(shelf, [0.04, 1.5, 1.86], '#6f452e', [-0.22, 0.85, 0], 0.01)
  FOLDERS.forEach((color, i) => {
    const f = new T.Group()
    f.position.set(0.02, 0.885, -0.74 + i * 0.2)
    if (i === 6) f.rotation.x = 0.16
    shelf.add(f)
    box(f, [0.36, 0.56, 0.16], color, [0, 0.29, 0], 0.02)
    box(f, [0.01, 0.2, 0.1], CREAM, [0.183, 0.38, 0], 0.003)
    add(f, new T.TorusGeometry(0.028, 0.009, 8, 16), INK, [0.186, 0.13, 0]).rotation.y = Math.PI / 2
  })
  ;[[0.42, INK, 0.1], [0.48, CREAM, 0.08], [0.38, '#2a3fb5', 0.12], [0.46, '#a5361c', 0.09], [0.4, AMBER, 0.07]].reduce((z, [h, color, w]) => {
    box(shelf, [0.3, h as number, w as number], color as string, [0, 0.135 + (h as number) / 2, z + (w as number) / 2], 0.012)
    return z + (w as number) + 0.012
  }, -0.82)
  add(shelf, new T.SphereGeometry(0.17, 24, 16), '#6f8fd8', [0, 0.36, 0.45])
  add(shelf, new T.CylinderGeometry(0.1, 0.12, 0.05, 20), INK, [0, 0.16, 0.45])
  hit('conty', [0.7, 1.7, 2.1], [-3.65, 0.85, 0.15])

  // tapete e celular (Casamy)
  const rug = add(scene, new T.CylinderGeometry(1.12, 1.12, 0.04, 64), '#f6b093', [1.3, 0.03, -1.2])
  rug.castShadow = false
  add(scene, new T.TorusGeometry(1.0, 0.025, 8, 64), CREAM, [1.3, 0.045, -1.2]).rotation.x = Math.PI / 2
  const phone = place('casamy')
  phone.position.set(1.3, 1.24, -1.2)
  phone.rotation.set(-0.06, rad(40), 0, 'YXZ')
  const outline = new T.Shape()
  const [pw, ph, pr] = [0.565, 1.175, 0.14]
  outline.moveTo(-pw + pr, -ph).lineTo(pw - pr, -ph).absarc(pw - pr, -ph + pr, pr, -Math.PI / 2, 0, false)
  outline.lineTo(pw, ph - pr).absarc(pw - pr, ph - pr, pr, 0, Math.PI / 2, false)
  outline.lineTo(-pw + pr, ph).absarc(-pw + pr, ph - pr, pr, Math.PI / 2, Math.PI, false)
  outline.lineTo(-pw, -ph + pr).absarc(-pw + pr, -ph + pr, pr, Math.PI, Math.PI * 1.5, false)
  const shell = new T.ExtrudeGeometry(outline, { depth: 0.08, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 12 })
  add(phone, shell.translate(0, 0, -0.04), mat(INK, { roughness: 0.35 }), [0, 0, 0])
  const screens = { pt: screen(phonePt, 1.05, 2.27, 0.11), en: screen(phoneEn, 1.05, 2.27, 0.11) }
  for (const s of Object.values(screens)) {
    s.position.z = 0.068
    phone.add(s)
  }
  box(phone, [0.03, 0.3, 0.05], '#3a3833', [0.585, 0.45, 0], 0.01)
  box(scene, [0.9, 0.08, 0.5], WOOD, [1.27, 0.08, -1.24]).rotation.y = rad(40)
  hit('casamy', [1.1, 2.5, 1.0], [1.3, 1.25, -1.2])

  // quadros (Sobre)
  const frames = place('sobre')
  const face = spriteToRGBA(PORTRAIT)
  const portrait = canvasTexture(face.width + 6, face.height + 6, (ctx) => {
    ctx.fillStyle = '#f6b093'
    ctx.fillRect(0, 0, 99, 99)
    const c = document.createElement('canvas')
    c.width = face.width
    c.height = face.height
    c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(face.data), face.width, face.height), 0, 0)
    ctx.drawImage(c, 3, 5)
  })
  portrait.magFilter = T.NearestFilter
  portrait.generateMipmaps = false
  portrait.minFilter = T.LinearFilter
  box(frames, [0.94, 1.0, 0.07], WOOD, [1.75, 2.15, -2.96])
  const photo = new T.Mesh(new T.PlaneGeometry(0.8, 0.86), mat('#ffffff', { map: portrait }))
  photo.position.set(1.75, 2.15, -2.92)
  frames.add(photo)
  const paper = canvasTexture(200, 150, (ctx) => {
    ctx.fillStyle = '#fffaf0'
    ctx.fillRect(0, 0, 200, 150)
    ctx.fillStyle = '#2a3fb5'
    ctx.fillRect(60, 24, 80, 10)
    ctx.fillStyle = '#b9b1a3'
    for (const [y, w] of [[52, 130], [66, 110], [80, 120]]) ctx.fillRect(100 - w / 2, y, w, 5)
    ctx.fillStyle = AMBER
    ctx.beginPath()
    ctx.arc(158, 118, 14, 0, 7)
    ctx.fill()
  })
  for (const y of [2.43, 1.87]) {
    box(frames, [0.64, 0.46, 0.05], INK, [2.68, y, -2.97], 0.012)
    const p = new T.Mesh(new T.PlaneGeometry(0.56, 0.38), mat('#ffffff', { map: paper }))
    p.position.set(2.68, y, -2.94)
    frames.add(p)
  }
  hit('sobre', [1.9, 1.2, 0.3], [2.13, 2.15, -2.9])

  // planta
  const plant = new T.Group()
  plant.position.set(3.4, 0, -2.4)
  scene.add(plant)
  add(plant, new T.CylinderGeometry(0.26, 0.19, 0.42, 24), '#e2694a', [0, 0.22, 0])
  const leaf = new T.SphereGeometry(0.5, 12, 8)
  for (let i = 0; i < 11; i++) {
    const m = add(plant, leaf, i % 3 ? '#4d8a57' : '#6aa566', [0, 0, 0])
    const a = i * 2.4
    const tilt = 0.25 + (i % 4) * 0.2
    m.scale.set(0.13, 0.75 - (i % 3) * 0.13, 0.32)
    m.position.set(Math.sin(a) * tilt * 0.42, 0.72 + (i % 3) * 0.08, Math.cos(a) * tilt * 0.42)
    m.rotation.set(tilt, a, 0, 'YXZ')
  }

  // calçada e caixa de correio (Contato)
  box(scene, [2.3, 0.26, 1.5], '#8b8d98', [1.1, -0.18, 3.82])
  for (const x of [0.35, 1.1, 1.85]) box(scene, [0.72, 0.03, 1.44], '#a3a5ae', [x, -0.05, 3.82], 0.01)
  const mail = place('contato')
  mail.position.set(1.1, -0.04, 3.8)
  mail.rotation.y = rad(20)
  box(mail, [0.16, 0.7, 0.16], INK, [0, 0.35, 0])
  const barrel = add(mail, new T.CylinderGeometry(0.3, 0.3, 0.62, 32, 1, false, 0, Math.PI), AMBER, [0, 0.98, 0])
  barrel.rotation.set(0, Math.PI / 2, Math.PI / 2, 'YXZ')
  box(mail, [0.6, 0.32, 0.62], AMBER, [0, 0.84, 0], 0.01)
  box(mail, [0.4, 0.045, 0.02], INK, [0, 1.06, 0.31], 0.005)
  box(mail, [0.34, 0.24, 0.02], '#fffaf0', [0, 0.85, 0.315], 0.005)
  const flap = [-0.17, 0.12, 0, 0, 0.0, 0, 0.17, 0.12, 0]
  const tri = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(flap, 3))
  tri.computeVertexNormals()
  const seal = new T.Mesh(tri, mat('#d9cdb8', { side: T.DoubleSide }))
  seal.position.set(0, 0.85, 0.33)
  mail.add(seal)
  const flag = box(mail, [0.03, 0.34, 0.06], '#e2694a', [0.33, 1.12, 0.05], 0.01)
  box(mail, [0.03, 0.13, 0.2], '#e2694a', [0.33, 1.25, 0.13], 0.01)
  flag.castShadow = false
  hit('contato', [0.9, 1.5, 0.9], [1.1, 0.7, 3.8])

  // pista, corredor e gatos
  const race = buildTrack(scene, carImage)
  race(0, 0, false)
  hit('caridle', [4.9, 0.3, 2.3], [TRACK.x, 0.1, TRACK.z])
  const haunt = buildCorridor(scene)
  hit('retrato', [2.6, 3.4, 5], [5.65, 1.6, -0.5])
  const cats: Record<CatId, ReturnType<typeof buildCat>> = {
    lili: buildCat(scene, { body: '#fff8ec', belly: '#ffffff', ears: ['#d98b3a', '#6b4428'], patch: '#d98b3a', tail: '#6b4428', face: '#ffffff' }, [-0.35, 0.02, -0.35], rad(50)),
    todinho: buildCat(scene, { body: '#2b2a33', belly: '#f7f3ea', ears: ['#2b2a33', '#2b2a33'], patch: '#2b2a33', tail: '#2b2a33', face: '#f7f3ea' }, [-3.7, 1.63, -0.35], rad(62)),
  }
  hit('lili', [0.6, 0.95, 0.7], [-0.35, 0.48, -0.35])
  hit('todinho', [0.6, 0.95, 0.6], [-3.7, 2.1, -0.35])

  // ---------------------------------------------------------------- câmera

  let focused: PlaceId | null = null
  let hovered: PickId | null = null
  let turn = 0
  let turnGoal = 0
  let sway = 0
  let swayGoal = 0
  let width = 1
  let height = 1
  const now = { x: 0, y: 0, z: 0, azimuth: 45, elevation: 33, size: 5.4, shiftX: 0, shiftY: 0 }
  let from = { ...now }
  let progress = 1
  let duration = 1

  const narrow = () => width < 860
  function goal(): typeof now {
    const v = focused ? VIEWS[focused] : HOME
    const [x, y, z] = v.target
    const out = { x, y, z, azimuth: v.azimuth, elevation: v.elevation, size: v.size, shiftX: 0, shiftY: 0 }
    const aspect = width / height
    if (!focused) {
      if (narrow()) {
        // O quarto cabe na largura e também entre o texto (em cima) e os botões (embaixo).
        const free = height - (width < 600 ? 330 : 280)
        out.size = Math.max(6.3 / aspect, (5 * height) / free)
        out.x = 1.3
        out.z = -0.05
        out.elevation = 38
        out.shiftY = width < 600 ? 0.035 : 0.095
        if (aspect > 1.2) out.shiftX = 0.16
      } else {
        out.size = Math.max(5.35, 9.4 / aspect)
        out.shiftX = Math.min(0.1, 0.06 + (aspect - 1.3) * 0.08)
        out.shiftY = 0.015
      }
      return out
    }
    // Com o painel aberto, o objeto fica no centro da parte livre da tela.
    if (narrow()) {
      out.size = (v.size * 1.08) / 0.36
      out.shiftY = -0.32 + 0.03
      if (aspect * out.size < v.size * 0.95) out.size = (v.size * 0.95) / aspect
    } else {
      const free = 1 - Math.min(0.5, 700 / width)
      out.shiftX = -(1 - free) / 2
      out.size = Math.max(v.size, (v.size * 1.12) / (aspect * free))
    }
    return out
  }

  function applyCamera() {
    const a = rad(now.azimuth + turn + sway)
    const e = rad(now.elevation)
    const d = 30
    const target = new T.Vector3(now.x, now.y, now.z)
    camera.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d).add(target)
    camera.lookAt(target)
    const h = now.size
    const w = (h * width) / height
    camera.left = -w - now.shiftX * 2 * w
    camera.right = w - now.shiftX * 2 * w
    camera.top = h + now.shiftY * 2 * h
    camera.bottom = -h + now.shiftY * 2 * h
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }

  function moveTo(ms: number) {
    from = { ...now }
    progress = reduced.matches || ms === 0 ? 1 : 0
    duration = ms / 1000
    if (progress === 1) Object.assign(now, goal())
    dirty = true
  }

  let dirty = true
  function resize() {
    const rect = canvas.parentElement!.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    width = rect.width
    height = rect.height
    renderer.setPixelRatio(Math.min(devicePixelRatio, narrow() ? 1.75 : 2))
    renderer.setSize(width, height, false)
    Object.assign(now, goal())
    progress = 1
    dirty = true
  }

  // ---------------------------------------------------------------- ponteiro

  const raycaster = new T.Raycaster()
  function pickAt(e: PointerEvent): PickId | null {
    const rect = canvas.getBoundingClientRect()
    raycaster.setFromCamera(new T.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1), camera)
    return (raycaster.intersectObjects(pickables, false)[0]?.object.userData.id as PickId) ?? null
  }
  const isPlace = (id: PickId | null): id is PlaceId => !!id && id in VIEWS
  function setHover(id: PickId | null) {
    if (id === hovered) return
    hovered = id
    canvas.style.cursor = id ? 'pointer' : ''
    events.hover(isPlace(id) ? id : null)
    dirty = true
  }

  let down: { x: number; turn: number; moved: boolean } | null = null
  canvas.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, turn: turnGoal, moved: false }
  })
  addEventListener('pointermove', (e) => {
    if (down) {
      const dx = e.clientX - down.x
      if (Math.abs(dx) > 6) down.moved = true
      if (down.moved && !focused) {
        turnGoal = T.MathUtils.clamp(down.turn - dx * 0.09, -30, 30)
        dirty = true
      }
      return
    }
    if (e.pointerType !== 'mouse') return
    if (!reduced.matches) swayGoal = -(e.clientX / innerWidth - 0.5) * 3
    setHover(e.target === canvas ? pickAt(e) : null)
  })
  addEventListener('pointercancel', () => (down = null))
  addEventListener('pointerup', (e) => {
    const click = down && !down.moved && e.target === canvas
    down = null
    if (!click) return
    const id = pickAt(e)
    if (id === 'lampada') {
      lampOn = !lampOn
      dirty = true
    } else if (id === 'lili' || id === 'todinho') {
      cats[id].pet()
      const rect = canvas.getBoundingClientRect()
      events.pet(id, { x: e.clientX - rect.left, y: e.clientY - rect.top })
    } else if (id) events.pick(id)
  })

  // ---------------------------------------------------------------- laço

  let lampOn = true
  let glow = 1
  let visible = true
  let last = 0
  let time = 0
  const lift = {} as Record<PlaceId, number>
  const anchors = {} as Record<PlaceId, Anchor>
  const v3 = new T.Vector3()
  const baseY = Object.fromEntries(Object.entries(groups).map(([id, g]) => [id, g.position.y])) as Record<PlaceId, number>

  function tick(ms: number) {
    const dt = Math.min((ms - last) / 1000, 0.05)
    last = ms
    const still = reduced.matches
    if (still && !dirty) return
    dirty = false
    time += dt

    if (progress < 1) {
      progress = Math.min(1, progress + dt / duration)
      const k = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2
      const to = goal()
      for (const key of Object.keys(now) as (keyof typeof now)[]) now[key] = from[key] + (to[key] - from[key]) * k
    }
    turn = still ? turnGoal : T.MathUtils.damp(turn, focused ? 0 : turnGoal, 7, dt)
    sway = still ? 0 : T.MathUtils.damp(sway, swayGoal, 3, dt)

    if (!still) {
      race(dt, time, focused === 'caridle')
      cats.lili.update(dt, time)
      cats.todinho.update(dt, time)
    }
    haunt(dt, focused === 'retrato', still)
    for (const id of Object.keys(groups) as PlaceId[]) {
      const goalLift = hovered === id && !focused ? 0.07 : 0
      lift[id] = still ? goalLift : T.MathUtils.damp(lift[id] ?? 0, goalLift, 12, dt)
      groups[id].position.y = baseY[id] + lift[id]
    }
    glow = still ? +lampOn : T.MathUtils.damp(glow, +lampOn, 10, dt)
    lamp.intensity = 15 * glow
    shade.emissiveIntensity = 0.6 * glow

    applyCamera()
    for (const id of Object.keys(ANCHORS) as PlaceId[]) {
      v3.set(...ANCHORS[id]).project(camera)
      anchors[id] = { x: (v3.x * 0.5 + 0.5) * width, y: (-v3.y * 0.5 + 0.5) * height }
    }
    events.frame(anchors)
    renderer.render(scene, camera)
  }

  const run = () => renderer.setAnimationLoop(visible && !document.hidden ? tick : null)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    run()
  }).observe(canvas)
  document.addEventListener('visibilitychange', run)
  new ResizeObserver(resize).observe(canvas.parentElement!)
  resize()

  const setLang = (l: Lang) => {
    screens.pt.visible = l === 'pt'
    screens.en.visible = l === 'en'
    dirty = true
  }
  setLang(lang)
  await renderer.compileAsync(scene, camera)

  return {
    setLang,
    /** Entrada: a câmera chega de um pouco mais longe, uma vez só. */
    enter(id: PlaceId | null) {
      focused = id
      Object.assign(now, goal())
      if (!id && !reduced.matches) {
        now.azimuth += 16
        now.size *= 1.18
        moveTo(1400)
      } else moveTo(0)
      tick(performance.now())
      run()
    },
    focus(id: PlaceId | null) {
      if (id === focused) return
      focused = id
      setHover(null)
      moveTo(950)
    },
    highlight(id: PlaceId | null) {
      hovered = id
      dirty = true
    },
  }
}
