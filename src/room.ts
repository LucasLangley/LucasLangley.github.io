// A mesa de trabalho em 3D. Os objetos são geometria montada em código; o que aparece nas telas,
// no quadro e no tablet são imagens reais dos projetos. A cena é parada: só redesenha quando algo muda.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { Lang, PlaceId } from './content.ts'

export type Anchor = { x: number; y: number }
type Vec = [number, number, number]
/** size = metade da altura visível no ponto de interesse, em metros. */
type View = { target: Vec; azimuth: number; elevation: number; size: number }

const FOV = 24
const WALL = -0.42
const HOME: View = { target: [0.02, 0.42, -0.1], azimuth: 0, elevation: 11, size: 0.76 }
const HOME_NARROW: View = { target: [0.5, 0.48, -0.1], azimuth: 0, elevation: 11, size: 0.86 }
const VIEWS: Record<PlaceId, View> = {
  casamy: { target: [0.3, 0.29, -0.1], azimuth: -6, elevation: 8, size: 0.36 },
  caridle: { target: [-0.76, 0.12, -0.05], azimuth: 12, elevation: 14, size: 0.23 },
  retrato: { target: [0.89, 0.77, WALL], azimuth: -9, elevation: 3, size: 0.3 },
  conty: { target: [0.97, 0.16, -0.18], azimuth: -16, elevation: 12, size: 0.25 },
  rpg: { target: [-0.42, 0.1, -0.12], azimuth: 8, elevation: 10, size: 0.18 },
  sobre: { target: [0.27, 0.78, WALL], azimuth: -8, elevation: 2, size: 0.24 },
  contato: { target: [-0.17, 0.02, 0.23], azimuth: 6, elevation: 42, size: 0.17 },
}
const ANCHORS: Record<PlaceId, Vec> = {
  casamy: [0.32, 0.54, -0.15],
  caridle: [-0.76, 0.27, -0.14],
  retrato: [0.89, 0.965, WALL],
  conty: [0.97, 0.325, -0.18],
  rpg: [-0.42, 0.19, -0.14],
  sobre: [0.27, 0.915, WALL],
  contato: [-0.17, 0.03, 0.17],
}

const rad = T.MathUtils.degToRad
let seed = 11
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

const material = (color: string, roughness = 0.6, extra: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color, roughness, ...extra })
const BLACK = material('#17181a', 0.42)
const ALUMINIUM = material('#a9acae', 0.38, { metalness: 0.75 })
const PAPER = material('#eeede8', 0.9)

function mesh(parent: T.Object3D, geometry: T.BufferGeometry, mat: T.Material, pos: Vec): T.Mesh {
  const m = new T.Mesh(geometry, mat)
  m.position.set(...pos)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
const box = (parent: T.Object3D, size: Vec, mat: T.Material, pos: Vec, radius = 0.003) =>
  mesh(parent, new RoundedBoxGeometry(...size, 3, Math.min(radius, Math.min(...size) / 2.1)), mat, pos)

function group(parent: T.Object3D, pos: Vec, turn = 0): T.Group {
  const g = new T.Group()
  g.position.set(...pos)
  g.rotation.y = rad(turn)
  parent.add(g)
  return g
}

function texture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): T.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = src
  })

function cover(c: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, w: number, h: number, top = false) {
  const s = Math.max(w / image.width, h / image.height)
  const sw = w / s
  const sh = h / s
  c.drawImage(image, (image.width - sw) / 2, top ? 0 : (image.height - sh) / 2, sw, sh, x, y, w, h)
}

/** Tela acesa: não recebe sombra nem luz da sala. */
function screen(parent: T.Object3D, w: number, h: number, z: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, radius = 0): T.Mesh {
  const pw = 1400
  const ph = Math.round((pw * h) / w)
  const map = texture(pw, ph, (c) => {
    c.beginPath()
    c.roundRect(0, 0, pw, ph, (radius / w) * pw)
    c.clip()
    draw(c, pw, ph)
  })
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: radius > 0, toneMapped: false }))
  m.position.z = z
  parent.add(m)
  return m
}

const wood = () =>
  texture(2048, 768, (c) => {
    c.fillStyle = '#6b4a34'
    c.fillRect(0, 0, 2048, 768)
    for (let i = 0; i < 1500; i++) {
      const y = random() * 768
      const wave = 3 + random() * 9
      const phase = random() * 6
      c.strokeStyle = random() > 0.45 ? `rgba(38,22,13,${0.04 + random() * 0.13})` : `rgba(176,128,90,${0.03 + random() * 0.09})`
      c.lineWidth = 0.6 + random() * 2.2
      const start = random() * 1500 - 300
      const length = 400 + random() * 1700
      c.beginPath()
      for (let x = start; x <= start + length; x += 40) c.lineTo(x, y + Math.sin(x / 330 + phase + y / 90) * wave)
      c.stroke()
    }
  })

const plaster = () =>
  texture(512, 512, (c) => {
    c.fillStyle = '#fff'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = `rgba(${random() > 0.5 ? '0,0,0' : '255,255,255'},${random() * 0.02})`
      c.fillRect(random() * 512, random() * 512, 1 + random() * 3, 1 + random() * 3)
    }
  })

/** A luz do sol atravessando uma janela de quatro vidros. */
const windowLight = () =>
  texture(512, 512, (c) => {
    c.fillStyle = '#000'
    c.fillRect(0, 0, 512, 512)
    c.filter = 'blur(5px)'
    c.fillStyle = '#fff'
    for (const x of [96, 264]) for (const y of [70, 262]) c.fillRect(x, y, 152, 176)
  })

export type RoomEvents = {
  pick(id: PlaceId): void
  hover(id: PlaceId | null): void
  frame(anchors: Record<PlaceId, Anchor>): void
}

export async function createRoom(canvas: HTMLCanvasElement, events: RoomEvents, lang: Lang) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05

  const langs: Lang[] = ['pt', 'en']
  const [race, drawing, rpg, ...app] = await Promise.all(
    [
      '/img/caridle-pista.webp',
      '/img/retrato-1974.webp',
      '/rpg/og.png',
      ...langs.flatMap((l) => ['casa', 'comodo', 'orcamento'].map((n) => `/img/casamy-${n}-${l}.webp`)),
    ].map(loadImage),
  )

  await document.fonts.load('600 62px "Schibsted Grotesk Variable"')
  const scene = new T.Scene()
  scene.background = new T.Color('#c9cac6')
  const camera = new T.PerspectiveCamera(FOV, 1, 0.1, 30)
  const pmrem = new T.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.42

  // Só uma luz de cima faz sombra: cada luz com sombra a mais dobra o tempo de abrir a cena.
  // A sombra de contato embaixo dos objetos é pintada, em contact().
  const above = new T.DirectionalLight('#f3f4f6', 0.85)
  above.position.set(-0.3, 3.2, 1.7)
  above.castShadow = true
  above.shadow.mapSize.set(2048, 2048)
  Object.assign(above.shadow.camera, { left: -1.7, right: 1.7, top: 1.5, bottom: -1.5, near: 0.5, far: 6 })
  above.shadow.bias = -0.0006
  above.shadow.normalBias = 0.004
  above.shadow.radius = 7
  const front = new T.DirectionalLight('#f3f4f6', 0.9)
  front.position.set(0.8, 2.6, 2.6)
  scene.add(above, front)
  const sun = new T.SpotLight('#ffe7c8', 95, 0, 0.23, 0.2, 2)
  sun.position.set(-3.6, 3.1, 4.4)
  sun.target.position.set(-0.05, 0.42, WALL)
  sun.map = windowLight()
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.004
  sun.shadow.radius = 4
  scene.add(sun, sun.target)

  // parede e mesa passam das bordas da tela
  const wallMap = plaster()
  wallMap.wrapS = wallMap.wrapT = T.RepeatWrapping
  wallMap.repeat.set(9, 6)
  const wall = mesh(scene, new T.PlaneGeometry(9, 6), material('#c4c5c0', 0.95, { map: wallMap }), [0, 0.6, WALL])
  wall.castShadow = false
  const grain = wood()
  grain.wrapS = T.MirroredRepeatWrapping
  grain.repeat.set(1.6, 1)
  mesh(scene, new T.BoxGeometry(5, 0.035, 0.86), material('#ffffff', 0.5, { map: grain }), [0, -0.0175, 0.01])
  const apron = mesh(scene, new T.BoxGeometry(5, 0.09, 0.02), material('#4a3223', 0.6), [0, -0.08, 0.36])
  apron.castShadow = false

  // debaixo do tampo: sombra que clareia para baixo
  const under = new T.Mesh(
    new T.PlaneGeometry(9, 1.2),
    new T.MeshBasicMaterial({
      toneMapped: false,
      map: texture(8, 256, (c) => {
        const g = c.createLinearGradient(0, 0, 0, 256)
        g.addColorStop(0, '#55544f')
        g.addColorStop(0.3, '#8f908c')
        g.addColorStop(1, '#a9aaa6')
        c.fillStyle = g
        c.fillRect(0, 0, 8, 256)
      }),
    }),
  )
  under.position.set(0, -0.72, 0.3)
  scene.add(under)

  const blur = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    map: texture(128, 128, (c) => {
      c.filter = 'blur(11px)'
      c.fillStyle = 'rgba(20,11,6,0.62)'
      c.fillRect(30, 30, 68, 68)
    }),
  })
  /** Escurece a mesa em volta da base de um objeto. */
  const contact = (x: number, z: number, w: number, d: number, turn = 0) => {
    const m = new T.Mesh(new T.PlaneGeometry(w * 1.75, d * 1.75), blur)
    m.rotation.set(-Math.PI / 2, 0, rad(turn))
    m.position.set(x, 0.0008, z)
    scene.add(m)
    return m
  }
  contact(0.34, -0.19, 0.27, 0.2, -5)
  contact(0.33, 0.175, 0.38, 0.15, -3)
  contact(0.62, 0.185, 0.08, 0.13)
  contact(-0.02, -0.17, 0.11, 0.11)
  contact(-0.76, 0.02, 0.4, 0.28, 11)
  contact(0.985, -0.19, 0.36, 0.28)
  const loose = [contact(-0.42, -0.1, 0.15, 0.13), contact(-0.17, 0.232, 0.235, 0.125, 9)]

  const pickables: T.Mesh[] = []
  const hidden = new T.MeshBasicMaterial({ visible: false })
  const hit = (id: PlaceId, size: Vec, pos: Vec) => {
    const m = new T.Mesh(new T.BoxGeometry(...size), hidden)
    m.position.set(...pos)
    m.userData.id = id
    scene.add(m)
    pickables.push(m)
  }

  // monitor e celular: Casamy
  const monitor = group(scene, [0.34, 0, -0.17], -5)
  box(monitor, [0.72, 0.425, 0.016], BLACK, [0, 0.305, 0], 0.006)
  box(monitor, [0.3, 0.2, 0.03], BLACK, [0, 0.29, -0.018], 0.012)
  box(monitor, [0.05, 0.3, 0.014], ALUMINIUM, [0, 0.15, -0.045])
  box(monitor, [0.24, 0.008, 0.17], ALUMINIUM, [0, 0.004, -0.02], 0.004)
  const displays = Object.fromEntries(
    langs.map((l, i) => {
      const s = screen(monitor, 0.7, 0.4, 0.0085, (c, w, h) => {
        c.fillStyle = '#e9a78c'
        c.fillRect(0, 0, w, h)
        app.slice(i * 3, i * 3 + 3).forEach((image, k) => {
          const pw = w * 0.232
          const x = w * (0.105 + k * 0.279)
          const y = h * (k === 1 ? 0.09 : 0.17)
          c.save()
          c.beginPath()
          c.roundRect(x - 9, y - 9, pw + 18, h, 46)
          c.fillStyle = '#17181a'
          c.fill()
          c.beginPath()
          c.roundRect(x, y, pw, h, 38)
          c.clip()
          c.drawImage(image, x, y, pw, (pw * image.height) / image.width)
          c.restore()
        })
      })
      s.position.y = 0.305
      return [l, s]
    }),
  ) as Record<Lang, T.Mesh>
  hit('casamy', [0.74, 0.54, 0.1], [0.34, 0.27, -0.17])

  // teclado, mouse e caneca
  const keys = group(scene, [0.33, 0, 0.17], -3)
  box(keys, [0.36, 0.014, 0.125], ALUMINIUM, [0, 0.007, 0], 0.005)
  const key = material('#26282a', 0.7)
  const cap = new RoundedBoxGeometry(0.0205, 0.004, 0.0165, 2, 0.0015)
  for (let r = 0; r < 5; r++) for (let k = 0; k < 14; k++) if (r < 4 || k < 3 || k > 8) mesh(keys, cap, key, [-0.1625 + k * 0.025, 0.015, -0.045 + r * 0.0225])
  mesh(keys, new RoundedBoxGeometry(0.146, 0.004, 0.0165, 2, 0.0015), key, [-0.0125, 0.015, 0.045])
  const mouse = mesh(scene, new T.SphereGeometry(0.033, 32, 20), BLACK, [0.62, 0.006, 0.18])
  mouse.scale.set(0.95, 0.75, 1.6)
  const mug = group(scene, [-0.02, 0, -0.17])
  const ceramic = material('#33403c', 0.35, { side: T.DoubleSide })
  mesh(mug, new T.LatheGeometry([[0, 0.003], [0.036, 0.003], [0.04, 0.01], [0.041, 0.095], [0.0385, 0.095], [0.0375, 0.012], [0, 0.012]].map(([x, y]) => new T.Vector2(x, y)), 48), ceramic, [0, 0, 0])
  mesh(mug, new T.TorusGeometry(0.024, 0.005, 12, 28, Math.PI), ceramic, [-0.04, 0.05, 0]).rotation.z = Math.PI / 2

  // notebook: Caridle
  const laptop = group(scene, [-0.76, 0, 0.02], 11)
  box(laptop, [0.37, 0.014, 0.25], ALUMINIUM, [0, 0.009, 0], 0.006)
  const pad = new T.Mesh(
    new T.PlaneGeometry(0.33, 0.11),
    material('#ffffff', 0.7, {
      map: texture(1024, 340, (c) => {
        c.fillStyle = '#8d9092'
        c.fillRect(0, 0, 1024, 340)
        c.fillStyle = '#1d1f21'
        for (let r = 0; r < 5; r++) for (let k = 0; k < 14; k++) {
          c.beginPath()
          c.roundRect(k * 73 + 4, r * 68 + 4, 65, 60, 8)
          c.fill()
        }
      }),
    }),
  )
  pad.rotation.x = -Math.PI / 2
  pad.position.set(0, 0.0166, -0.045)
  pad.receiveShadow = true
  laptop.add(pad)
  box(laptop, [0.11, 0.0008, 0.066], material('#979a9c', 0.3, { metalness: 0.6 }), [0, 0.0164, 0.07], 0.0003)
  const lid = group(laptop, [0, 0.014, -0.122])
  lid.rotation.x = rad(-17)
  box(lid, [0.37, 0.24, 0.007], ALUMINIUM, [0, 0.12, -0.002], 0.003)
  box(lid, [0.362, 0.232, 0.002], BLACK, [0, 0.12, 0.002], 0.001)
  screen(lid, 0.35, 0.217, 0.0036, (c, w, h) => cover(c, race, 0, 0, w, h)).position.y = 0.121
  hit('caridle', [0.4, 0.27, 0.32], [-0.76, 0.13, -0.02])

  // tablet: portfólio de 2026 em pixel art
  const tablet = group(scene, [-0.42, 0.006, -0.1], 5)
  tablet.rotation.x = rad(-14)
  box(tablet, [0.27, 0.156, 0.007], BLACK, [0, 0.084, 0], 0.003)
  screen(tablet, 0.25, 0.1365, 0.0039, (c, w, h) => cover(c, rpg, 0, 0, w, h), 0.003).position.y = 0.084
  const stand = box(scene, [0.12, 0.012, 0.1], ALUMINIUM, [-0.42, 0.006, -0.11])
  hit('rpg', [0.29, 0.19, 0.12], [-0.42, 0.09, -0.12])

  // sete pastas: desafios Conty
  const cloth = ['#2e3a40', '#39454a', '#2e3a40', '#46423c', '#2e3a40', '#39454a', '#46423c']
  cloth.forEach((color, i) => {
    const f = group(scene, [0.835 + i * 0.045, 0, -0.2])
    if (i === 6) {
      f.rotation.z = rad(5)
      f.position.x += 0.024
    }
    box(f, [0.042, 0.29, 0.23], material(color, 0.85), [0, 0.145, 0], 0.002)
    box(f, [0.027, 0.1, 0.001], PAPER, [0, 0.2, 0.1155], 0.0004)
    mesh(f, new T.TorusGeometry(0.0085, 0.0018, 8, 24), ALUMINIUM, [0, 0.055, 0.1155])
    for (const y of [0.225, 0.213, 0.201]) box(f, [0.017, 0.0022, 0.0006], BLACK, [0, y, 0.1163], 0.0002).castShadow = false
  })
  hit('conty', [0.36, 0.3, 0.25], [0.98, 0.15, -0.2])

  // quadros
  const framed = (pos: Vec, w: number, h: number, mat: number, map: T.Texture) => {
    const g = group(scene, pos)
    const [ow, oh] = [w + mat * 2, h + mat * 2]
    const bar = 0.012
    for (const s of [-1, 1]) {
      box(g, [ow + bar * 2, bar, 0.022], BLACK, [0, s * (oh / 2 + bar / 2), 0.011], 0.001)
      box(g, [bar, oh, 0.022], BLACK, [s * (ow / 2 + bar / 2), 0, 0.011], 0.001)
    }
    box(g, [ow, oh, 0.006], PAPER, [0, 0, 0.004], 0.001)
    const m = new T.Mesh(new T.PlaneGeometry(w, h), material('#ffffff', 0.8, { map }))
    m.position.z = 0.0075
    m.receiveShadow = true
    g.add(m)
  }
  framed([0.89, 0.77, WALL], 0.46, 0.259, 0.04, texture(1600, 900, (c) => {
    c.filter = 'brightness(1.55) contrast(1.05)'
    cover(c, drawing, 0, 0, 1600, 900)
  }))
  hit('retrato', [0.58, 0.38, 0.05], [0.89, 0.77, WALL + 0.02])
  framed([0.27, 0.78, WALL], 0.15, 0.2, 0.014, texture(600, 800, (c) => {
    c.fillStyle = '#f6f5f0'
    c.fillRect(0, 0, 600, 800)
    c.fillStyle = '#1b1d1c'
    c.font = '600 62px "Schibsted Grotesk Variable", sans-serif'
    c.fillText('Lucas Boroto', 60, 120)
    c.fillRect(60, 160, 480, 3)
    c.fillStyle = '#4c4f4d'
    for (const [y, w] of [[230, 400], [262, 450], [294, 330], [380, 440], [412, 380], [444, 460], [530, 420], [562, 300]]) c.fillRect(60, y, w, 11)
  }))
  hit('sobre', [0.22, 0.28, 0.05], [0.27, 0.78, WALL + 0.02])

  // envelope: contato
  const letter = group(scene, [-0.17, 0.0025, 0.23], 9)
  box(letter, [0.22, 0.004, 0.11], material('#c4b393', 0.9), [0, 0, 0], 0.001)
  const face = new T.Mesh(
    new T.PlaneGeometry(0.218, 0.108),
    material('#ffffff', 0.9, {
      map: texture(880, 440, (c) => {
        c.fillStyle = '#cdbd9f'
        c.fillRect(0, 0, 880, 440)
        c.strokeStyle = '#8f7e60'
        c.lineWidth = 5
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(440, 250)
        c.lineTo(880, 0)
        c.stroke()
      }),
    }),
  )
  face.rotation.x = -Math.PI / 2
  face.position.y = 0.0025
  face.receiveShadow = true
  letter.add(face)
  hit('contato', [0.26, 0.04, 0.16], [-0.17, 0.01, 0.23])

  // ---------------------------------------------------------------- câmera

  let focused: PlaceId | null = null
  let hovered: PlaceId | null = null
  let turn = 0
  let turnGoal = 0
  let width = 1
  let height = 1
  const now = { x: 0, y: 0, z: 0, azimuth: 0, elevation: 0, size: 1, shiftX: 0, shiftY: 0 }
  let from = { ...now }
  let progress = 1
  let duration = 1
  const narrow = () => width < 860
  /** Tela estreita e em pé: enquadra só o monitor, os quadros e as pastas. */
  const tall = () => narrow() && width / height < 1.2

  function goal(): typeof now {
    const v = focused ? VIEWS[focused] : tall() ? HOME_NARROW : HOME
    const [x, y, z] = v.target
    const out = { x, y, z, azimuth: v.azimuth, elevation: v.elevation, size: v.size, shiftX: 0, shiftY: 0 }
    const aspect = width / height
    if (!focused) {
      if (tall()) out.size = Math.max(0.78, 0.79 / aspect)
      else out.size = Math.max(0.76, 1.19 / aspect)
      return out
    }
    // Com o painel aberto, o objeto fica no centro da parte livre da tela.
    if (narrow()) {
      out.size = Math.max(v.size / 0.36, (v.size * 1.25) / aspect)
      out.shiftY = 0.33
    } else {
      const free = 1 - Math.min(0.5, 700 / width)
      out.shiftX = (1 - free) / 2
      out.size = Math.max(v.size * 1.25, (v.size * 1.5) / (aspect * free))
    }
    return out
  }

  function applyCamera() {
    const a = rad(now.azimuth + turn)
    const e = rad(now.elevation)
    const target = new T.Vector3(now.x, now.y, now.z)
    camera.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(now.size / Math.tan(rad(FOV / 2))).add(target)
    camera.lookAt(target)
    camera.aspect = width / height
    camera.setViewOffset(width, height, now.shiftX * width, now.shiftY * height, width, height)
    camera.updateMatrixWorld()
  }

  let dirty = true
  function moveTo(ms: number) {
    from = { ...now }
    progress = reduced.matches || ms === 0 ? 1 : 0
    duration = ms / 1000
    if (progress === 1) Object.assign(now, goal())
    dirty = true
  }

  function measure() {
    const rect = canvas.parentElement!.getBoundingClientRect()
    if (!rect.width || !rect.height) return false
    width = rect.width
    height = rect.height
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(width, height, false)
    Object.assign(now, goal())
    progress = 1
    return true
  }
  const resize = () => {
    if (measure()) draw(performance.now(), true)
  }

  // ---------------------------------------------------------------- ponteiro

  const raycaster = new T.Raycaster()
  function pickAt(e: PointerEvent): PlaceId | null {
    const r = canvas.getBoundingClientRect()
    raycaster.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera)
    return (raycaster.intersectObjects(pickables, false)[0]?.object.userData.id as PlaceId) ?? null
  }
  function setHover(id: PlaceId | null) {
    if (id === hovered) return
    hovered = id
    canvas.style.cursor = id ? 'pointer' : ''
    events.hover(id)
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
        turnGoal = T.MathUtils.clamp(down.turn - dx * 0.04, -14, 14)
        dirty = true
      }
    } else if (e.pointerType === 'mouse') setHover(e.target === canvas ? pickAt(e) : null)
  })
  addEventListener('pointercancel', () => (down = null))
  addEventListener('pointerup', (e) => {
    const click = down && !down.moved && e.target === canvas
    down = null
    const id = click ? pickAt(e) : null
    if (id) events.pick(id)
  })

  // ---------------------------------------------------------------- desenho

  let visible = true
  let last = 0
  const anchors = {} as Record<PlaceId, Anchor>
  const v3 = new T.Vector3()

  function draw(ms: number, force = false) {
    const dt = Math.min((ms - last) / 1000, 0.05)
    last = ms
    const wanted = focused ? 0 : turnGoal
    if (!force && !dirty && progress === 1 && Math.abs(turn - wanted) < 0.01) return
    dirty = false
    if (progress < 1) {
      progress = Math.min(1, progress + dt / duration)
      const k = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2
      const to = goal()
      for (const p of Object.keys(now) as (keyof typeof now)[]) now[p] = from[p] + (to[p] - from[p]) * k
    }
    turn = reduced.matches ? wanted : T.MathUtils.damp(turn, wanted, 7, dt)
    // Na tela estreita, o tablet e o envelope ficariam cortados na borda.
    const whole = !tall() || !!focused || progress < 1
    if (tablet.visible !== whole) {
      for (const o of [tablet, stand, letter, ...loose]) o.visible = whole
      renderer.shadowMap.needsUpdate = true
    }
    applyCamera()
    for (const id of Object.keys(ANCHORS) as PlaceId[]) {
      v3.set(...ANCHORS[id]).project(camera)
      anchors[id] = { x: (v3.x * 0.5 + 0.5) * width, y: (-v3.y * 0.5 + 0.5) * height }
    }
    events.frame(anchors)
    renderer.render(scene, camera)
  }

  const run = () => renderer.setAnimationLoop(visible && !document.hidden ? (ms) => draw(ms) : null)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    run()
  }).observe(canvas)
  document.addEventListener('visibilitychange', run)

  const setLang = (l: Lang) => {
    for (const k of langs) displays[k].visible = k === l
    dirty = true
  }
  setLang(lang)
  renderer.shadowMap.needsUpdate = true
  measure()
  applyCamera()
  await renderer.compileAsync(scene, camera)
  new ResizeObserver(resize).observe(canvas.parentElement!)

  return {
    setLang,
    enter(id: PlaceId | null) {
      focused = id
      moveTo(0)
      draw(performance.now(), true)
      run()
    },
    focus(id: PlaceId | null) {
      if (id === focused) return
      focused = id
      setHover(null)
      moveTo(900)
    },
  }
}
