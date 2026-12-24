// O filme da bancada. A malha e a luz saem do Blender (scripts/bancada.py); aqui a rolagem vira tempo:
// tempo 2,4 quer dizer "a 40% da cena 2". Tudo o que se mexe é função desse número, então o filme anda e volta igual.
import * as T from 'three'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { CONTENT, type Lang, type PlaceId } from './content.ts'

export const SCENES = ['abertura', 'casamy', 'caridle', 'retrato', 'conty', 'rpg', 'contato'] as const
export type SceneName = (typeof SCENES)[number]
/** Parte final de cada cena, em que a câmera viaja até a próxima. */
export const TRAVEL = 0.3

type Vec = [number, number, number]
/** Enquadramento: centro, meia largura e meia altura do que precisa caber, em metros; ângulos em graus. */
type View = { at: Vec; w: number; h: number; az: number; el: number }
type Rgb = [number, number, number]
type Mood = { ceu: Rgb; manha: number; tarde: number; gloss: number; dark: number }

const FOV = 27
const WALL = -0.42
// Onde cada cena fica na bancada. Mantenha igual às constantes de scripts/bancada.py.
const X = { casamy: 0, caridle: 1.55, retrato: 3.15, conty: 4.7, rpg: 6.15, contato: 7.6 }
const PHOTO: Vec = [X.retrato + 0.36, 0.62, WALL + 0.0084]

/** Cada cena começa no primeiro enquadramento e chega devagar ao segundo. */
const VIEWS: Record<SceneName, [View, View]> = {
  abertura: [
    { at: [0.31, 0.26, 0], w: 0.47, h: 0.36, az: -3, el: 10 },
    { at: [0.31, 0.26, 0], w: 0.43, h: 0.33, az: 0, el: 9 },
  ],
  casamy: [
    { at: [0.32, 0.235, 0.36], w: 0.15, h: 0.12, az: 10, el: 5 },
    { at: [0.32, 0.235, 0.4], w: 0.12, h: 0.1, az: -4, el: 3 },
  ],
  caridle: [
    { at: [X.caridle + 0.38, 0.1, 0], w: 0.27, h: 0.2, az: 24, el: 24 },
    { at: [X.caridle + 0.375, 0.128, -0.1], w: 0.19, h: 0.135, az: -5, el: 8 },
  ],
  retrato: [
    { at: [X.retrato + 0.36, 0.55, WALL], w: 0.42, h: 0.33, az: -14, el: 2 },
    { at: [X.retrato + 0.36, 0.63, WALL], w: 0.33, h: 0.24, az: 3, el: 0 },
  ],
  conty: [
    { at: [X.conty + 0.44, 0.24, -0.1], w: 0.4, h: 0.31, az: 20, el: 12 },
    { at: [X.conty + 0.37, 0.19, -0.02], w: 0.25, h: 0.2, az: -6, el: 6 },
  ],
  rpg: [
    { at: [X.rpg + 0.36, 0.13, -0.05], w: 0.25, h: 0.18, az: 16, el: 14 },
    { at: [X.rpg + 0.36, 0.107, -0.07], w: 0.155, h: 0.108, az: -6, el: 11 },
  ],
  contato: [
    { at: [X.contato + 0.36, 0.3, 0], w: 0.36, h: 0.34, az: 12, el: 9 },
    { at: [X.contato + 0.36, 0.19, 0.08], w: 0.2, h: 0.19, az: -3, el: 9 },
  ],
}

/** Na tela em pé, o que muda no enquadramento para o tampo terminar acima do texto. */
const TALL: Partial<Record<SceneName, Partial<View>>> = {
  abertura: { w: 0.38 },
  casamy: { w: 0.15, el: 1 },
  retrato: { el: -8 },
  contato: { el: 7 },
}

const NIGHT: Rgb = [0.032, 0.041, 0.062]
const MOODS: Record<SceneName, Mood> = {
  abertura: { ceu: [0.94, 0.97, 1.03], manha: 1, tarde: 0, gloss: 1, dark: 0 },
  casamy: { ceu: [0.94, 0.97, 1.03], manha: 1, tarde: 0, gloss: 1, dark: 0 },
  caridle: { ceu: [0.105, 0.098, 0.15], manha: 0, tarde: 0.2, gloss: 0.2, dark: 1 },
  retrato: { ceu: NIGHT, manha: 0, tarde: 0, gloss: 0.03, dark: 1 },
  conty: { ceu: NIGHT, manha: 0, tarde: 0, gloss: 0.05, dark: 1 },
  rpg: { ceu: [0.026, 0.034, 0.066], manha: 0, tarde: 0, gloss: 0.03, dark: 1 },
  contato: { ceu: [0.94, 0.97, 1.03], manha: 1, tarde: 0, gloss: 1, dark: 0 },
}
/** O que passa na frente da lente na saída de cada cena. O pilar cobre a tela inteira: é nele que a noite cai. */
const WIPES: Partial<Record<SceneName, 'folhagem' | 'pilar'>> = { casamy: 'folhagem', caridle: 'pilar', retrato: 'folhagem', conty: 'pilar' }

const LAYERS = ['ceu', 'manha', 'tarde', 'quadro', 'mesa', 'telas'] as const

const rad = T.MathUtils.degToRad
const lerp = T.MathUtils.lerp
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
/** O trecho de `a` a `b` virado em 0 a 1. */
const part = (v: number, a: number, b: number) => clamp((v - a) / (b - a))
const inOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const out = (t: number) => 1 - (1 - t) ** 4
const move = (v: number, a: number, b: number) => inOut(part(v, a, b))
const arrive = (v: number, a: number, b: number) => out(part(v, a, b))

// ---------------------------------------------------------------- imagens

const loadImage = async (src: string) => {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

function drawn(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): T.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  t.flipY = false
  return t
}

const FONT = '"Schibsted Grotesk Variable", system-ui, sans-serif'

/** As sete etiquetas das pastas, lado a lado, com o texto de pé. */
const labels = (lang: Lang) =>
  drawn(7 * 256, 1068, (c) => {
    c.fillStyle = '#f1efe8'
    c.fillRect(0, 0, 7 * 256, 1068)
    c.fillStyle = '#1b1d1c'
    CONTENT[lang].repos.forEach((repo, i) => {
      c.save()
      c.translate(i * 256 + 128, 1024)
      c.rotate(-Math.PI / 2)
      c.textBaseline = 'middle'
      c.font = `600 86px ${FONT}`
      const fit = Math.min(1, 860 / c.measureText(repo.name).width)
      c.font = `600 ${86 * fit}px ${FONT}`
      c.fillText(repo.name, 0, 0)
      c.restore()
      c.font = `600 58px ${FONT}`
      c.textAlign = 'center'
      c.fillText(String(i + 1), i * 256 + 128, 84)
      c.textAlign = 'start'
    })
  })

const sheetOfPaper = (lang: Lang) =>
  drawn(700, 990, (c) => {
    c.fillStyle = '#f6f4ed'
    c.fillRect(0, 0, 700, 990)
    c.fillStyle = '#1b1d1c'
    c.font = `600 72px ${FONT}`
    c.fillText('Lucas', 70, 140)
    c.fillText('Boroto', 70, 214)
    let y = 300
    for (const [when, what] of CONTENT[lang].about.path) {
      c.font = `400 24px ${FONT}`
      c.fillStyle = '#6a6e6b'
      c.fillText(when, 70, y)
      c.font = `600 28px ${FONT}`
      c.fillStyle = '#1b1d1c'
      c.fillText(what.length > 38 ? `${what.slice(0, 36)}…` : what, 70, y + 36)
      y += 104
    }
  })

const letterText = (email: string) =>
  drawn(1230, 630, (c) => {
    c.fillStyle = '#f7f5ee'
    c.fillRect(0, 0, 1230, 630)
    c.fillStyle = '#1b1d1c'
    c.font = `600 132px ${FONT}`
    c.fillText('Lucas Boroto', 84, 196)
    c.font = `500 56px ${FONT}`
    c.fillText(email, 84, 440)
    c.fillStyle = '#4e5250'
    c.fillText('github.com/LucasLangley', 84, 536)
  })

const roundMask = (w: number, h: number, r: number) => {
  const t = drawn(w, h, (c) => {
    c.fillStyle = '#000'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#fff'
    c.beginPath()
    c.roundRect(0, 0, w, h, r)
    c.fill()
  })
  t.colorSpace = T.NoColorSpace
  return t
}

// ---------------------------------------------------------------- cena

export type StageEvents = {
  /** Chamado a cada quadro desenhado: o tempo do filme e quanto a cena está escura (0 a 1). */
  frame(time: number, dark: number): void
}

export async function createStage(canvas: HTMLCanvasElement, events: StageEvents, lang: Lang, email: string) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = T.AgXToneMapping
  renderer.toneMappingExposure = 1.12
  renderer.autoClear = false

  const draco = new DRACOLoader()
  const gltf = new GLTFLoader().setDRACOLoader(draco)
  const textures = new T.TextureLoader()
  const color = async (src: string) => {
    const t = await textures.loadAsync(src)
    t.colorSpace = T.SRGBColorSpace
    t.flipY = false
    t.anisotropy = 8
    return t
  }
  const light = async (name: string) => {
    const t = await textures.loadAsync(`/cena/${name}.webp`)
    t.format = T.RedFormat
    t.colorSpace = T.NoColorSpace
    t.flipY = false
    t.generateMipmaps = false
    t.minFilter = T.LinearFilter
    return t
  }
  const strip = async (l: Lang) => {
    const shots = await Promise.all(['casa', 'comodo', 'orcamento', 'nia'].map((n) => loadImage(`/img/casamy-${n}-${l}.webp`)))
    return drawn(640 * 4, 1385, (c) => shots.forEach((s, i) => c.drawImage(s, i * 640, 0, 640, 1385)))
  }
  const [model, power, wood, plant, photo, drawing, rpg, menu, site, , ...lights] = await Promise.all([
    gltf.loadAsync('/cena/bancada.glb'),
    fetch('/cena/luz.json').then((r) => r.json() as Promise<Record<string, number>>),
    color('/cena/madeira.webp'),
    color('/cena/folhagem.webp'),
    color('/img/retrato-1994.webp'),
    color('/img/retrato-1974.webp'),
    color('/cena/rpg-titulo.webp'),
    color('/cena/rpg-menu.webp'),
    color(`/cena/casamy-site-${lang}.webp`),
    document.fonts.load(`600 40px ${FONT}`),
    ...['bancada', 'coisas'].flatMap((o) => LAYERS.map((l) => light(`${o}-${l}`))),
  ])
  draco.dispose()

  const world = model.scene
  const scene = new T.Scene()
  // O que aparece abaixo da bancada: sombra, na cor da hora do dia.
  const under = new T.Color()
  scene.background = under
  scene.add(world)
  const camera = new T.PerspectiveCamera(FOV, 1, 0.05, 30)
  const part3d = (name: string) => {
    const o = world.getObjectByName(name)
    if (!o) throw new Error(`Falta "${name}" em bancada.glb`)
    return o
  }

  // Reflexos: uma sala escura com as janelas atrás de quem olha.
  const room = new T.Scene()
  const glow = (c: string, power: number) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(power), side: T.DoubleSide })
  room.add(new T.Mesh(new T.BoxGeometry(14, 5, 9), new T.MeshBasicMaterial({ color: '#3d3e3f', side: T.BackSide })))
  for (const x of [-4.6, -3.1, -1.4, 0.1, 1.8, 3.3]) {
    const pane = new T.Mesh(new T.PlaneGeometry(1.25, 2.3), glow('#f4f6ff', 5))
    pane.position.set(x, 0.75, 4.2)
    room.add(pane)
  }
  const ceiling = new T.Mesh(new T.PlaneGeometry(12, 7), glow('#ffffff', 0.55))
  ceiling.rotation.x = Math.PI / 2
  ceiling.position.y = 2.4
  room.add(ceiling)
  const pmrem = new T.PMREMGenerator(renderer)
  const environment = pmrem.fromScene(room, 0.02).texture

  // ---------------------------------------------------------------- luz gravada

  const tint = Object.fromEntries(LAYERS.map((l) => [l, { value: new T.Color(0, 0, 0) }])) as Record<(typeof LAYERS)[number], { value: T.Color }>
  /** Cor das telas do monitor, do notebook e do tablet: cada uma ilumina a sua parte da bancada. */
  const screenLight = { value: [new T.Color(), new T.Color(), new T.Color()] }
  const gloss = { value: 1 }

  function lit(source: T.MeshStandardMaterial, target: 'bancada' | 'coisas') {
    const m = source.clone()
    m.envMap = environment
    m.envMapIntensity = 1
    m.side = T.FrontSide
    m.dithering = true
    const offset = target === 'bancada' ? 0 : LAYERS.length
    m.onBeforeCompile = (s) => {
      LAYERS.forEach((l, i) => {
        s.uniforms[`luz${i}`] = { value: lights[offset + i] }
        s.uniforms[`cor${i}`] = tint[l]
      })
      s.uniforms.topo = { value: LAYERS.map((l) => power[`${target}-${l}`]) }
      s.uniforms.brilho = gloss
      s.uniforms.corTelas = screenLight
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 uv1;\nvarying vec2 vLuz;\nvarying float vLado;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvLuz = uv1;\nvLado = (modelMatrix * vec4(transformed, 1.0)).x;')
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec2 vLuz;
          varying float vLado;
          uniform float topo[6];
          uniform float brilho;
          uniform vec3 corTelas[3];
          ${LAYERS.map((_, i) => `uniform sampler2D luz${i};\nuniform vec3 cor${i};`).join('\n')}
          // Um grão menor que um degrau de 8 bits: esconde as faixas nas sombras da parede.
          float grao() { return (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 160.0; }
          float camada(sampler2D t, float maximo) { float v = max(texture2D(t, vLuz).r + grao(), 0.0); return v * v * v * maximo; }`,
        )
        .replace(
          '#include <lights_fragment_maps>',
          `float ceu = camada(luz0, topo[0]);
          vec3 tela = mix(corTelas[0], mix(corTelas[1], corTelas[2], smoothstep(3.6, 4.6, vLado)), smoothstep(0.85, 1.35, vLado));
          irradiance += PI * (ceu * cor0 + camada(luz1, topo[1]) * cor1 + camada(luz2, topo[2]) * cor2
            + camada(luz3, topo[3]) * cor3 + camada(luz4, topo[4]) * cor4 + camada(luz5, topo[5]) * tela);
          radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * brilho * smoothstep(0.0, 0.7, ceu);`,
        )
    }
    m.customProgramCacheKey = () => `luz-${target}`
    return m
  }

  const baked = (o: T.Object3D, target: 'bancada' | 'coisas', maps: Record<string, T.Texture> = {}) =>
    o.traverse((m) => {
      if (!(m instanceof T.Mesh)) return
      const material = lit(m.material as T.MeshStandardMaterial, target)
      const map = maps[material.name]
      if (map) {
        material.map = map
        material.color.set('#ffffff')
      }
      m.material = material
      m.frustumCulled = false
    })

  wood.wrapS = wood.wrapT = T.MirroredRepeatWrapping
  baked(part3d('bancada'), 'bancada', { madeira: wood })

  const both = (make: (l: Lang) => T.Texture) => ({ pt: make('pt'), en: make('en') })
  const labelMaps = both(labels)
  const paperMaps = both(sheetOfPaper)
  const letterMaps = both(() => letterText(email))
  const things = part3d('coisas')
  baked(things, 'coisas', { 'quadro-imagem': photo, 'curriculo-imagem': paperMaps[lang] })
  const lid = part3d('notebook-tampa')
  baked(lid, 'coisas')
  const binders = Array.from({ length: 7 }, (_, i) => part3d(`pasta-${i}`))
  for (const b of binders) baked(b, 'coisas', { etiqueta: labelMaps[lang] })
  const flap = part3d('envelope-aba')
  baked(flap, 'coisas')

  const setMap = (o: T.Object3D, name: string, map: T.Texture) =>
    o.traverse((m) => {
      if (m instanceof T.Mesh && m.material.name === name) m.material.map = map
    })

  // teclas do notebook, desenhadas
  setMap(
    things,
    'notebook-teclas',
    drawn(1168, 432, (c) => {
      c.fillStyle = '#5d6063'
      c.fillRect(0, 0, 1168, 432)
      c.fillStyle = '#1a1b1d'
      for (let r = 0; r < 5; r++)
        for (let k = 0; k < 14; k++) {
          const space = r === 4 && k > 3 && k < 10
          if (space && k > 4) continue
          c.beginPath()
          c.roundRect(k * 83.4 + 5, r * 86.4 + 5, space ? 83.4 * 6 - 10 : 73, 76, 10)
          c.fill()
        }
    }),
  )
  things.traverse((m) => {
    if (m instanceof T.Mesh && m.material.name === 'notebook-teclas') m.material.color.set('#ffffff')
  })

  // ---------------------------------------------------------------- telas

  function screen(name: string, map: T.Texture | null, alphaMap: T.Texture | null = null) {
    const m = part3d(name) as T.Mesh
    const material = new T.MeshBasicMaterial({ map, alphaMap, transparent: !!alphaMap, toneMapped: false, color: '#000' })
    m.material = material
    return material
  }
  const monitor = screen('tela-monitor', site)
  const tablet = screen('tela-tablet', rpg)
  // Troca de tela de JRPG: a imagem vira blocos, muda de cena e volta a ficar nítida.
  const blocks = { value: 0 }
  tablet.onBeforeCompile = (s) => {
    s.uniforms.blocos = blocks
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float blocos;')
      .replace('#include <map_fragment>', `vec2 p = vMapUv;
        if (blocos > 0.0) { vec2 n = vec2(1.5, 1.0) * blocos; p = (floor(p * n) + 0.5) / n; }
        diffuseColor *= textureLod(map, p, blocos > 0.0 ? 2.0 : 0.0);`)
  }

  const video = document.createElement('video')
  Object.assign(video, { src: '/cena/corrida.mp4', muted: true, loop: true, playsInline: true, preload: 'none' })
  const race = new T.VideoTexture(video)
  race.colorSpace = T.SRGBColorSpace
  race.flipY = false
  race.magFilter = T.NearestFilter
  const still = await color('/img/caridle-pista.webp')
  const laptop = screen('tela-notebook', still)
  video.addEventListener('playing', () => {
    laptop.map = race
    laptop.needsUpdate = true
  })
  const lidScreen = part3d('tela-notebook')

  // ---------------------------------------------------------------- o que se mexe: celular, folha e carta

  const phone = part3d('celular-malha')
  const strips = {} as Record<Lang, T.Texture>
  strips[lang] = await strip(lang)
  const loose: T.MeshStandardMaterial[] = []
  let phoneScreen!: T.MeshBasicMaterial
  phone.traverse((m) => {
    if (!(m instanceof T.Mesh)) return
    if (m.material.name === 'tela-celular') {
      m.material = phoneScreen = new T.MeshBasicMaterial({ map: strips[lang], alphaMap: roundMask(338, 732, 46), transparent: true, toneMapped: false })
    } else {
      m.material = m.material.clone()
      m.material.envMap = environment
      loose.push(m.material)
    }
  })
  const paper = (name: string, face: string, map: T.Texture, alphaMap: T.Texture | null = null) => {
    const o = part3d(name)
    let front!: T.MeshBasicMaterial
    const back = new T.MeshBasicMaterial({ color: '#8c887e' })
    o.traverse((m) => {
      if (!(m instanceof T.Mesh)) return
      m.material = m.material.name === face ? (front = new T.MeshBasicMaterial({ map, alphaMap, transparent: !!alphaMap, toneMapped: !alphaMap })) : back
    })
    return { o, front, back }
  }
  const sheet = paper('folha-malha', 'folha-imagem', drawing)
  const letter = paper('carta-malha', 'carta-imagem', letterMaps[lang], roundMask(1230, 630, 44))

  const softShadow = drawn(128, 128, (c) => {
    c.filter = 'blur(13px)'
    c.fillStyle = '#000'
    c.fillRect(32, 32, 64, 64)
  })
  const shadow = (parent: T.Object3D) => {
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: softShadow, transparent: true, depthWrite: false, toneMapped: false }))
    m.rotation.x = -Math.PI / 2
    parent.add(m)
    return m
  }
  const phoneShadow = shadow(scene)

  // ---------------------------------------------------------------- o que passa na frente da lente

  const front = new T.Scene()
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const wipe = (map: T.Texture) => {
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map, transparent: true, depthTest: false, toneMapped: false }))
    m.visible = false
    front.add(m)
    return m
  }
  const wipes = {
    folhagem: wipe(plant),
    pilar: wipe(drawn(1, 1, () => {})),
  }

  // O pilar é desenhado no shader: bordas desfocadas, sem os degraus de um degradê de 8 bits.
  wipes.pilar.material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `float borda = min(vMapUv.x, 1.0 - vMapUv.x);
      float grao = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
      diffuseColor = vec4(vec3(0.0032, 0.0030, 0.0030) * (1.0 + smoothstep(0.34, 0.2, borda)), smoothstep(0.0, 0.26, borda) + grao / 90.0);`,
    )
  }

  // ---------------------------------------------------------------- medidas

  let width = 1
  let height = 1
  let ratio = 1
  let mosaic = 1
  /** Topo e tamanho de cada cena na página, em pixels. */
  let marks: { top: number; size: number }[] = []
  const tall = () => width / height < 1

  function applySize() {
    renderer.setPixelRatio(ratio / mosaic)
    renderer.setSize(width, height, false)
    canvas.style.imageRendering = mosaic > 1 ? 'pixelated' : ''
  }
  function measure() {
    const r = canvas.getBoundingClientRect()
    if (!r.width || !r.height) return
    width = r.width
    height = r.height
    ratio = Math.min(devicePixelRatio, 2, Math.sqrt(3.8e6 / (width * height)))
    applySize()
    marks = SCENES.map((name) => {
      const el = document.querySelector<HTMLElement>(`[data-scene="${name}"]`)!
      const top = el.getBoundingClientRect().top + scrollY
      return { top, size: name === 'contato' ? Math.max(1, document.documentElement.scrollHeight - innerHeight - top) : el.offsetHeight }
    })
    dirty = true
  }

  /** O tempo do filme na posição atual da rolagem. */
  function timeAt(y: number): number {
    for (let i = SCENES.length - 1; i >= 0; i--) {
      const { top, size } = marks[i]
      if (y < top - 1) continue
      const p = (y - top) / size
      if (i === SCENES.length - 1) return i + clamp(p) * (1 - TRAVEL)
      if (SCENES[i] !== 'rpg') return i + p
      // Depois do RPG, as seções de texto cobrem a cena: a câmera só troca de lugar quando já está escondida.
      return p < 1 ? i + clamp((y - top) / (size - innerHeight)) * (1 - TRAVEL) : i + 1
    }
    return 0
  }

  // ---------------------------------------------------------------- o quadro

  const eye = new T.Vector3()
  const target = new T.Vector3()
  const pointer = { x: 0, y: 0, gx: 0, gy: 0 }
  let intro = reduced.matches ? 1 : 0
  let dive = 0
  let shot = 0
  let diveGoal = 0

  function frameView(v: View, title: number) {
    // Tela deitada: o objeto fica à direita do texto. Tela em pé: em cima dele.
    const [cx, cy, fw, fh] = tall() ? [0.5, lerp(0.29, 0.63, title), 0.9, 0.5] : [lerp(0.71, 0.7, title), lerp(0.5, 0.56, title), 0.5, 0.84]
    return { cx, cy, size: Math.max(v.h / fh, v.w / (fw * (width / height))) }
  }

  function setCamera(time: number) {
    const i = Math.min(SCENES.length - 1, Math.floor(time))
    const p = time - i
    const view = (n: number, k: 0 | 1): View => ({ ...VIEWS[SCENES[n]][k], ...(tall() ? TALL[SCENES[n]] : height < 520 && SCENES[n] === 'contato' ? { at: [X.contato + 0.36, 0.25, 0.08] as Vec } : null) })
    const a = view(i, 0)
    const b = view(i, 1)
    const next = view(Math.min(i + 1, SCENES.length - 1), 0)
    const k = part(p, 0, 1 - TRAVEL)
    const hold = k * (2 - k)
    const go = inOut(part(p, 1 - TRAVEL, 1))
    const mix3 = (f: (v: View) => number) => lerp(lerp(f(a), f(b), hold), f(next), go)
    const A = frameView(a, i === 0 ? 1 : 0)
    const B = frameView(b, i === 0 ? 1 : 0)
    const N = frameView(next, 0)
    const mix = (f: (v: typeof A) => number) => lerp(lerp(f(A), f(B), hold), f(N), go)
    const away = i === 0 ? 0 : Math.sin(Math.PI * go)
    // No meio da viagem a câmera recua, sobe um pouco e olha para onde vai.
    let size = mix((v) => v.size) * (1 + 0.55 * away)
    size *= 1 + 0.16 * (1 - out(intro))
    const az = rad(mix3((v) => v.az) - 13 * away + pointer.x * 2.2 * (1 - dive))
    const el = rad(mix3((v) => v.el) + 3 * away - pointer.y * 1.4 * (1 - dive))
    target.set(mix3((v) => v.at[0]), mix3((v) => v.at[1]), mix3((v) => v.at[2]))
    const d = inOut(dive)
    size *= lerp(1, 0.5, d)
    eye.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(size / Math.tan(rad(FOV / 2)))
    camera.position.copy(target).add(eye)
    camera.lookAt(target)
    camera.aspect = width / height
    camera.setViewOffset(width, height, (0.5 - lerp(mix((v) => v.cx), 0.5, d)) * width, (0.5 - lerp(mix((v) => v.cy), 0.5, d)) * height, width, height)
    camera.updateMatrixWorld()
  }

  const q0 = new T.Quaternion()
  const q1 = new T.Quaternion()
  const euler = new T.Euler()
  const turn = (q: T.Quaternion, x: number, y: number, z = 0) => q.setFromEuler(euler.set(rad(x), rad(y), rad(z), 'YXZ'))
  const lidOpen = lid.quaternion.clone()
  const flapShut = flap.quaternion.clone()
  const binderZ = binders.map((b) => b.position.z)
  const xAxis = new T.Vector3(1, 0, 0)
  const temp = new T.Color()

  /** A lâmpada velha falha duas vezes antes de firmar. */
  const flicker = (v: number) => (v < 0.05 ? 0 : v < 0.085 ? 0.7 : v < 0.115 ? 0.08 : v < 0.14 ? 0.85 : v < 0.165 ? 0.25 : lerp(0.6, 1, part(v, 0.165, 0.24)))

  function setLight(time: number) {
    const i = Math.min(SCENES.length - 1, Math.floor(time))
    const a = MOODS[SCENES[i]]
    const b = MOODS[SCENES[Math.min(i + 1, SCENES.length - 1)]]
    const p = part(time - i, 1 - TRAVEL, 1)
    const k = WIPES[SCENES[i]] === 'pilar' ? part(p, 0.46, 0.54) : inOut(p)
    const wake = lerp(0.12, 1, out(intro))
    tint.ceu.value.setRGB(...(a.ceu.map((v, n) => lerp(v, b.ceu[n], k)) as Rgb)).multiplyScalar(wake)
    tint.manha.value.set(1.0, 0.9, 0.76).multiplyScalar(lerp(a.manha, b.manha, k) * inOut(intro))
    tint.tarde.value.set(1.0, 0.56, 0.27).multiplyScalar(lerp(a.tarde, b.tarde, k) * 1.05)
    gloss.value = lerp(a.gloss, b.gloss, k) * wake
    return { dark: lerp(a.dark, b.dark, part(k, 0.4, 0.6)), sky: tint.ceu.value.g }
  }

  function draw(time: number, seconds: number) {
    const at = (i: number) => part(time - i, 0, 1 - TRAVEL)
    const near = (i: number) => time > i - TRAVEL && time < i + 1
    const { dark, sky } = setLight(time)
    setCamera(time)

    under.setRGB(0.05, 0.042, 0.036).multiplyScalar(sky)

    // monitor e celular
    const on = move(intro, 0.35, 0.75)
    monitor.color.setScalar(on * (near(0) || near(1) ? 1 : 0.7))
    screenLight.value[0].set(0.5, 0.42, 0.36).multiplyScalar(on)
    const c = time < 1 ? part(time, 1 - TRAVEL, 1) * 0.3 : 0.3 + at(1) * 0.7
    const lift = move(c, 0.06, 0.42)
    const float = Math.sin(seconds * 1.1) * 0.0022 * lift * (reduced.matches ? 0 : 1)
    const arc = Math.sin(Math.PI * lift) * 0.05
    phone.position.set(lerp(-0.001, 0.32, lift), lerp(0.088, 0.235, lift) + arc + float, lerp(0.031, 0.42, lift))
    phone.quaternion.copy(turn(q0, -14, 9)).slerp(turn(q1, -3 + Math.sin(seconds * 0.9) * 0.8 * lift, lerp(24, -13, move(c, 0.25, 1)), -2.5), lift)
    const slide = move(c, 0.46, 0.56) + move(c, 0.64, 0.74) + move(c, 0.82, 0.92)
    shot = Math.round(slide)
    if (phoneScreen.map) {
      phoneScreen.map.repeat.x = 0.25
      phoneScreen.map.offset.x = slide / 4
    }
    for (const m of loose) m.envMapIntensity = 0.75 * sky + 0.02
    phoneShadow.position.set(phone.position.x + 0.01, 0.0012, lerp(0.02, 0.2, lift))
    phoneShadow.scale.set(lerp(0.14, 0.3, lift), lerp(0.12, 0.34, lift), 1)
    phoneShadow.material.opacity = lerp(0.42, 0.12, lift) * (1 - dark)

    // notebook
    const n = time < 2 ? 0 : at(2)
    const open = move(n, 0.02, 0.42)
    lid.quaternion.copy(lidOpen).multiply(q0.setFromAxisAngle(xAxis, rad(104) * (1 - open)))
    lidScreen.quaternion.copy(lid.quaternion)
    const awake = move(n, 0.3, 0.46) * (1 - part(time, 3, 3.2))
    laptop.color.setScalar(awake)
    screenLight.value[1].set(1.1, 0.62, 1.0).multiplyScalar(awake * 1.5)

    // Retrato Falado: a luz do quadro falha e firma; a folha sobe na frente dos olhos, como no jogo
    const r = time < 3 ? 0 : at(3)
    const bulb = (reduced.matches && time >= 3 ? 1 : flicker(r)) * (1 - part(time, 3.9, 4))
    tint.quadro.value.set(1.0, 0.74, 0.46).multiplyScalar(bulb * 1.5)
    const raise = arrive(r, 0.3, 0.82)
    sheet.o.visible = raise > 0 && time < 4
    if (sheet.o.visible) {
      // Mais perto da câmera e menor na mesma medida: cobre a foto exatamente.
      const nearer = 0.62
      target.set(...PHOTO).sub(camera.position).multiplyScalar(nearer)
      sheet.o.position.copy(camera.position).add(target)
      sheet.o.position.y -= (1 - raise) * 0.42
      sheet.o.scale.setScalar(nearer * 1.004)
      sheet.o.quaternion.copy(turn(q0, -10 * (1 - raise), 5 * (1 - raise), -7 * (1 - raise)))
      sheet.front.color.set(1.75, 1.5, 1.2).multiplyScalar(0.25 + 0.95 * bulb)
      sheet.back.color.set('#8c887e').multiplyScalar(0.4)
    }

    // Conty: a luminária acende e as pastas saem da fila, uma de cada vez
    const k = time < 4 ? 0 : at(4)
    tint.mesa.value.set(1.0, 0.78, 0.52).multiplyScalar((time < 4 ? 0 : lerp(0, 1, arrive(k, 0.03, 0.1))) * (1 - part(time, 4.84, 4.86)) * 1.7)
    binders.forEach((b, j) => {
      const start = 0.16 + j * 0.085
      const pull = arrive(k, start, start + 0.16)
      const back = move(k, start + 0.14, start + 0.32)
      b.position.z = binderZ[j] + pull * 0.105 - back * (0.105 - [0.012, 0.045, 0.02, 0.06, 0.008, 0.036, 0.024][j])
    })

    // RPG: a tela acende e a imagem inteira vira pixel
    const g = time < 5 ? 0 : at(5)
    const lamp = time < 6 ? arrive(g, 0.04, 0.2) : 0
    tablet.color.setScalar(lamp)
    screenLight.value[2].set(0.42, 0.5, 1.25).multiplyScalar(lamp * 2.2)
    const swap = part(g, 0.32, 0.56)
    tablet.map = swap < 0.5 ? rpg : menu
    blocks.value = swap <= 0 || swap >= 1 ? 0 : [90, 45, 24, 12, 7, 7, 12, 24, 45, 90][Math.floor(swap * 10)]
    const grain = time < 5 || time >= 6 || reduced.matches ? 1 : [1, 2, 3, 4, 6, 8, 11][Math.min(6, Math.floor(part(g, 0.76, 1) * 7))]
    if (grain !== mosaic) {
      mosaic = grain
      applySize()
    }

    // contato: a aba abre, a carta sai e se levanta
    const e = time < 6 ? 0 : at(6)
    flap.quaternion.copy(flapShut).multiply(q0.setFromAxisAngle(xAxis, -rad(196) * move(e, 0.04, 0.36)))
    const slip = move(e, 0.26, 0.56)
    const rise = move(e, 0.46, 0.92)
    letter.o.visible = time > 5.5
    const ex = X.contato + 0.37
    letter.o.position.set(lerp(ex + 0.012 * slip, X.contato + 0.36, rise), lerp(0.0021 + 0.012 * slip, 0.21, rise), lerp(0.1 - 0.12 * slip, 0.13, rise))
    letter.o.quaternion.copy(turn(q0, -90, 8)).slerp(turn(q1, -7, -4, 1.5), rise)
    letter.front.color.copy(temp.setRGB(1, 0.99, 0.97)).multiplyScalar(lerp(0.72, 1, rise) * lerp(0.2, 1, sky))
    letter.back.color.set('#cfcabd')
    letter.back.visible = false

    // o objeto que passa na frente
    const scenePart = SCENES[Math.min(SCENES.length - 1, Math.floor(time))]
    const passing = WIPES[scenePart]
    const go = part(time - Math.floor(time), 1 - TRAVEL, 1)
    for (const [name, m] of Object.entries(wipes)) {
      m.visible = name === passing && go > 0 && go < 1
      if (!m.visible) continue
      const wide = name === 'pilar' ? 3.6 : (2.9 * height) / width
      m.scale.set(wide, name === 'pilar' ? 2 : 2.9, 1)
      m.position.set(lerp(1 + wide / 2, -1 - wide / 2, lerp(go, inOut(go), 0.6)), name === 'pilar' ? 0 : -0.35, 0)
      if (name === 'folhagem') m.material.color.setScalar(lerp(0.1, 1, clamp(sky)))
    }

    renderer.clear()
    renderer.render(scene, camera)
    renderer.render(front, flat)
    events.frame(time, dark)
  }

  // ---------------------------------------------------------------- relógio

  let dirty = true
  let visible = true
  let settled = false
  let time = 0
  let last = 0
  let start = 0

  function tick(ms: number) {
    const dt = Math.min((ms - last) / 1000 || 0, 0.05)
    last = ms
    start ||= ms
    const goal = timeAt(scrollY)
    const before = time
    if (reduced.matches) {
      // Sem viagem de câmera: cada cena aparece pronta.
      const i = Math.min(SCENES.length - 1, Math.floor(goal))
      time = i + (1 - TRAVEL)
    } else if (diveGoal === 0) time = Math.abs(goal - time) < 0.0004 ? goal : T.MathUtils.damp(time, goal, 6.5, dt)
    if (intro < 1) intro = Math.min(1, intro + dt / 2.2)
    dive = reduced.matches ? diveGoal : clamp(dive + (Math.sign(diveGoal - dive) * dt) / 0.95)
    if (Math.abs(diveGoal - dive) < 0.001) dive = diveGoal
    pointer.x = T.MathUtils.damp(pointer.x, pointer.gx, 4, dt)
    pointer.y = T.MathUtils.damp(pointer.y, pointer.gy, 4, dt)

    const racing = time > 2.1 && time < 2.98
    if (racing && video.paused && !reduced.matches) void video.play().catch(() => {})
    if (!racing && !video.paused) video.pause()
    if (time > 1.3 && video.preload === 'none') video.preload = 'auto'

    const living = !reduced.matches && ((time > 0.75 && time < 2) || racing)
    const moving = time !== before || intro < 1 || dive !== diveGoal || Math.abs(pointer.x - pointer.gx) + Math.abs(pointer.y - pointer.gy) > 0.002
    if (!dirty && !moving && !living) return
    dirty = false
    draw(time, (ms - start) / 1000)
  }

  const run = () => renderer.setAnimationLoop(visible && !settled && !document.hidden ? tick : null)
  document.addEventListener('visibilitychange', run)
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' || reduced.matches) return
      pointer.gx = (e.clientX / innerWidth) * 2 - 1
      pointer.gy = (e.clientY / innerHeight) * 2 - 1
    },
    { passive: true },
  )

  // ---------------------------------------------------------------- onde cada objeto está na tela

  const corner = new T.Vector3()
  const FACES: Record<PlaceId, { o?: T.Object3D; at: Vec; w: number; h: number }> = {
    casamy: { o: phone, at: [0, 0, 0], w: 0.0728, h: 0.1525 },
    caridle: { o: lidScreen, at: [0, 0.1135, 0], w: 0.3175, h: 0.1985 },
    retrato: { at: PHOTO, w: 0.56, h: 0.315 },
    conty: { at: [X.conty + 0.3575, 0.158, -0.01], w: 0.37, h: 0.315 },
    rpg: { o: part3d('tela-tablet'), at: [0, 0, 0], w: 0.257, h: 0.173 },
    sobre: { at: [X.contato + 0.3, 0.56, WALL], w: 0.21, h: 0.297 },
    contato: { o: letter.o, at: [0, 0, 0], w: 0.205, h: 0.105 },
  }
  // A tela do tablet foi exportada com a posição já aplicada na malha.
  const tabletBox = new T.Box3().setFromObject(part3d('tela-tablet'))
  const tabletMid = tabletBox.getCenter(new T.Vector3())
  FACES.rpg = { at: tabletMid.toArray() as Vec, w: 0.257, h: tabletBox.max.y - tabletBox.min.y }

  function rect(id: PlaceId): DOMRect {
    const f = FACES[id]
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
    f.o?.updateWorldMatrix(true, false)
    for (const sx of [-0.5, 0.5])
      for (const sy of [-0.5, 0.5]) {
        corner.set(f.at[0] + sx * f.w, f.at[1] + sy * f.h, f.at[2])
        if (f.o) corner.applyMatrix4(f.o.matrixWorld)
        corner.project(camera)
        const x = (corner.x * 0.5 + 0.5) * width
        const y = (-corner.y * 0.5 + 0.5) * height
        x0 = Math.min(x0, x)
        y0 = Math.min(y0, y)
        x1 = Math.max(x1, x)
        y1 = Math.max(y1, y)
      }
    const c = canvas.getBoundingClientRect()
    return new DOMRect(x0 + c.left, y0 + c.top, x1 - x0, y1 - y0)
  }

  // ---------------------------------------------------------------- idioma

  let wanted = lang
  async function setLang(l: Lang) {
    wanted = l
    setMap(things, 'curriculo-imagem', paperMaps[l])
    for (const b of binders) setMap(b, 'etiqueta', labelMaps[l])
    letter.front.map = letterMaps[l]
    dirty = true
    const [s, page] = await Promise.all([strips[l] ?? strip(l), color(`/cena/casamy-site-${l}.webp`)])
    strips[l] = s
    if (wanted !== l) return
    phoneScreen.map = s
    monitor.map = page
    dirty = true
  }

  measure()
  time = timeAt(scrollY)
  if (time > 0.5) intro = 1
  setCamera(time)
  await renderer.compileAsync(scene, camera)
  for (const t of [...lights, wood, plant, photo, drawing, rpg, menu, still, strips[lang], letterMaps[lang]]) renderer.initTexture(t)
  new ResizeObserver(measure).observe(canvas)
  new ResizeObserver(measure).observe(document.body)

  return {
    setLang,
    rect,
    start: run,
    /** Leva o filme direto para onde a rolagem está, sem passar pelas cenas do meio. */
    jump() {
      measure()
      time = timeAt(scrollY)
      dirty = true
    },
    /** A câmera entra no objeto da cena atual; com `false`, volta. */
    dive(into: boolean, now = false) {
      diveGoal = into ? 1 : 0
      if (now) dive = diveGoal
      pointer.gx = pointer.gy = 0
      dirty = true
    },
    /** Com uma página aberta por cima, ou com a cena coberta, nada é desenhado. */
    pause(stop: boolean) {
      settled = stop
      if (!stop) dirty = true
      run()
    },
    seen(is: boolean) {
      visible = is
      if (is) {
        time = timeAt(scrollY)
        dirty = true
      }
      run()
    },
    /** A tela que o celular mostra agora: casa, cômodo, orçamento ou Nia. */
    get shot() {
      return ['casa', 'comodo', 'orcamento', 'nia'][shot]
    },
    /** Em que ponto da corrida o notebook está. */
    get race() {
      return video.currentTime
    },
    get time() {
      return time
    },
  }
}
