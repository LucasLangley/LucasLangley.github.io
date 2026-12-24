import '@fontsource-variable/schibsted-grotesk/wght.css'
import { CONTENT, EMAIL, PLACE_IDS, SLUGS, type Lang, type PlaceId } from './content.ts'
import { about, pageMeta, panel, projectList, sceneIndex, scenes } from './html.ts'
import { SCENES, TRAVEL, type SceneName, type createStage } from './stage.ts'

const $ = <E extends Element = HTMLElement>(selector: string, root: ParentNode = document) => root.querySelector<E>(selector)!
const LANG_KEY = 'lucas-boroto:idioma'

const root = document.documentElement
const says = $('#cenas')
const index = $('#indice')
const page = $('#pagina')
const pageBody = $('#pagina-corpo')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

let lang = readLang()
let open: PlaceId | null = null
let opener: Element | null = null
let stage: Awaited<ReturnType<typeof createStage>> | null = null

function readLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY)
    if (saved === 'pt' || saved === 'en') return saved
  } catch {
    // sem storage: segue o idioma do navegador
  }
  return navigator.language?.toLowerCase().startsWith('pt') ? 'pt' : 'en'
}

// ---------------------------------------------------------------- textos

function text(path: string): string {
  const c = CONTENT[lang]
  return path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], c) as string
}

function renderTexts() {
  root.lang = lang === 'pt' ? 'pt-BR' : 'en'
  for (const el of document.querySelectorAll<HTMLElement>('[data-text]')) el.textContent = text(el.dataset.text!)
  $('[data-lang]').setAttribute('aria-label', CONTENT[lang].nav.langLabel)
  $('#projetos').innerHTML = projectList(lang)
  $('#sobre').innerHTML = about(lang)
  says.innerHTML = scenes(lang)
  index.innerHTML = sceneIndex(lang)
  index.setAttribute('aria-label', CONTENT[lang].ui.index)
}

function renderTitle() {
  document.title = open ? pageMeta(open, lang).title : CONTENT[lang].title
}

// ---------------------------------------------------------------- o filme: textos e índice seguem a câmera

const part = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)))
const ease = (t: number) => t * t * (3 - 2 * t)

function follow(time: number, dark: number) {
  root.classList.toggle('is-dark', dark > 0.5)
  SCENES.forEach((name, i) => {
    const el = says.children[i] as HTMLElement
    // O texto anda para o mesmo lado que a parede: entra pela direita e sai pela esquerda.
    const enter = i === 0 ? 1 : ease(part(time, i - TRAVEL * 0.42, i + 0.03))
    const leave = i === SCENES.length - 1 || name === 'rpg' ? 0 : ease(part(time, i + 1 - TRAVEL, i + 1 - TRAVEL * 0.5))
    const show = enter * (1 - leave) * (name === 'rpg' && time >= 6 ? 0 : 1)
    el.style.opacity = show.toFixed(3)
    el.style.transform = reduced.matches ? '' : `translate3d(${((1 - enter) * 9 - leave * 12).toFixed(2)}vw,0,0)`
    el.classList.toggle('is-on', show > 0.5)
  })
  root.classList.toggle('is-end', time > 6)
  const now = SCENES[Math.min(SCENES.length - 1, Math.floor(time + TRAVEL * 0.5))]
  for (const a of index.children as unknown as Iterable<HTMLElement>) a.toggleAttribute('aria-current', a.dataset.go === now)
}

/** Rola até o meio de uma cena, onde o objeto já fez a sua parte. */
function toScene(name: SceneName, smooth = true) {
  const el = $(`[data-scene="${name}"]`)
  const top = el.getBoundingClientRect().top + scrollY
  const hold = name === 'contato' ? el.offsetHeight : (el.offsetHeight - (name === 'rpg' ? innerHeight : 0)) * (1 - TRAVEL) * 0.94
  scrollTo({ top: top + hold, behavior: smooth && !reduced.matches ? 'smooth' : 'instant' })
}

says.addEventListener('focusin', (e) => {
  const say = (e.target as Element).closest<HTMLElement>('.say')
  if (say && root.classList.contains('filme') && !say.classList.contains('is-on')) toScene(say.dataset.say as SceneName, false)
})

// ---------------------------------------------------------------- a página do projeto cresce a partir do objeto

const placeFromUrl = (): PlaceId | null => {
  const slug = location.pathname.replace(/^\/|\/$|\.html$/g, '')
  return PLACE_IDS.find((id) => SLUGS[id] === slug) ?? null
}
const sceneOf = (id: PlaceId): SceneName => (id === 'sobre' ? 'contato' : id)
const inStage = (id: PlaceId) => !!stage && Math.abs(stage.time - SCENES.indexOf(sceneOf(id)) - 0.4) < 0.5 && $('#palco').getBoundingClientRect().bottom > 0 && !covered

let covered = false
/** De onde a página sai e para onde volta: a miniatura da lista, o objeto na cena ou o centro da tela. */
function originOf(id: PlaceId): DOMRect {
  const thumb = opener?.isConnected ? opener.closest('.list a')?.querySelector('.list__img') : null
  const r = thumb?.getBoundingClientRect() ?? (inStage(id) ? stage!.rect(id) : null)
  if (r && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth) return r
  return new DOMRect(innerWidth * 0.35, innerHeight * 0.3, innerWidth * 0.3, innerHeight * 0.4)
}
const clip = (r: DOMRect, round: number) => `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round ${round}px)`
const FULL = 'inset(0px 0px 0px 0px round 0px)'
const QUART = 'cubic-bezier(0.76, 0, 0.24, 1)'
const EXPO = 'cubic-bezier(0.16, 1, 0.3, 1)'
let running: Animation[] = []
const animate = (el: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => {
  const a = el.animate(frames, { fill: 'both', ...options })
  running.push(a)
  return a
}
const stopAll = () => {
  for (const a of running) a.cancel()
  running = []
}

/** O conteúdo chega em sequência: título, frase, estado e links. A imagem vem da cena, então não entra na fila. */
function revealBody(body: Element, delay: number, skip: Element | null = null) {
  let i = 0
  for (const el of body.querySelectorAll('.page__title > *, .screens > *, .page__media > :not(.screens), .page__solo > *')) {
    if (el === skip || el.contains(skip)) continue
    animate(el, [{ opacity: 0, transform: 'translateY(34px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: delay + i++ * 55, easing: EXPO, composite: 'add' })
  }
}

/** A imagem da página que é a mesma que o objeto mostra na cena. */
const heroOf = (id: PlaceId): HTMLElement | null =>
  pageBody.querySelector<HTMLElement>(id === 'casamy' ? `.screens img[src*="casamy-${stage?.shot ?? 'casa'}-"]` : id === 'caridle' ? 'video' : id === 'retrato' ? '.sheet__view' : id === 'rpg' ? '.shot img' : 'none')

/** Em voo, a imagem passa por cima das outras e não é cortada pela fila rolável do celular. */
function fly(el: HTMLElement, on: boolean) {
  el.style.position = on ? 'relative' : ''
  el.style.zIndex = on ? '2' : ''
  if (el.parentElement) el.parentElement.style.overflow = on ? 'visible' : ''
}

/** O deslocamento que põe `el` exatamente em cima de `r`. */
function onto(el: HTMLElement, r: DOMRect): string {
  el.style.transform = 'none'
  const to = el.getBoundingClientRect()
  el.style.transform = ''
  return `translate(${r.x + r.width / 2 - to.x - to.width / 2}px, ${r.y + r.height / 2 - to.y - to.height / 2}px) scale(${r.width / to.width}, ${r.height / to.height})`
}

function fillPage(id: PlaceId) {
  pageBody.innerHTML = panel(id, lang)
  page.scrollTop = 0
  page.dataset.place = id
  page.setAttribute('aria-label', CONTENT[lang].tags[id])
  // A tela que estava no celular vem primeiro, e a corrida continua de onde estava no notebook.
  const hero = heroOf(id)
  if (hero && id === 'casamy') hero.parentElement!.prepend(hero)
  if (hero instanceof HTMLVideoElement) {
    hero.currentTime = stage?.race ?? 0
    if (!reduced.matches) void hero.play().catch(() => {})
  }
}

function show(id: PlaceId | null, instant = false) {
  if (id === open) return
  const was = open
  open = id
  const still = instant || reduced.matches
  // Com a página aberta, o que está atrás dela sai da ordem do teclado e do leitor de tela.
  for (const el of document.querySelectorAll('main, footer, .top')) el.toggleAttribute('inert', !!id)
  stopAll()
  renderTitle()

  if (id && was) {
    // De um projeto ao outro: a faixa do próximo sobe e vira a página, e o nome vai para o lugar do título.
    const link = pageBody.querySelector<HTMLElement>('.next')
    const swap = () => {
      fillPage(id)
      $('h2', pageBody).focus({ preventScroll: true })
      opener = null
      if (id !== 'sobre') toScene(sceneOf(id), false)
      stage?.jump()
    }
    if (still || link?.dataset.open !== id) return swap()
    const over = page.cloneNode(false) as HTMLElement
    over.id = ''
    over.className = 'page page--over'
    over.dataset.place = id
    over.setAttribute('aria-hidden', 'true')
    over.innerHTML = panel(id, lang)
    document.body.append(over)
    const title = $('h2', over)
    const name = $('b', link).getBoundingClientRect()
    const place = title.getBoundingClientRect()
    const size = parseFloat(getComputedStyle($('b', link)).fontSize) / parseFloat(getComputedStyle(title).fontSize)
    title.style.transformOrigin = '0 0'
    animate(title, [{ transform: `translate(${name.x - place.x}px, ${name.y - place.y}px) scale(${size})` }, { transform: 'none' }], { duration: 820, easing: QUART })
    revealBody(over, 420, title)
    animate(over, [{ clipPath: clip(link.getBoundingClientRect(), 0) }, { clipPath: FULL }], { duration: 820, easing: QUART })
    setTimeout(() => {
      if (open === id) swap()
      over.remove()
    }, 1750)
    return
  }

  if (id) {
    if (document.activeElement !== document.body) opener ??= document.activeElement
    const from = originOf(id)
    const live = inStage(id)
    fillPage(id)
    page.hidden = false
    root.classList.add('is-open')
    $('h2', pageBody).focus({ preventScroll: true })
    if (still) return stage?.pause(true)
    if (live) stage!.dive(true)
    animate(page, [{ clipPath: clip(from, 16) }, { clipPath: FULL }], { duration: 880, easing: QUART }).finished.then(
      () => open === id && stage?.pause(true),
      () => {},
    )
    animate(page, [{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'linear' })
    const hero = heroOf(id)
    if (hero) {
      fly(hero, true)
      animate(hero, [{ transform: onto(hero, from) }, {}], { duration: 880, easing: QUART }).finished.then(() => fly(hero, false), () => fly(hero, false))
    }
    revealBody(pageBody, 430, hero)
    // A folha chega erguida, como está na cena, e desce até mostrar os dois anos.
    const sheet = pageBody.querySelector<HTMLElement>('[data-sheet]')
    if (sheet && live) lower(sheet)
    return
  }

  const left = was!
  stage?.pause(false)
  const finish = () => {
    if (open) return
    stopAll()
    page.hidden = true
    pageBody.innerHTML = ''
    if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    opener = null
  }
  root.classList.remove('is-open')
  if (still) {
    stage?.dive(false, true)
    return finish()
  }
  // A câmera começa a voltar antes; a página fecha em cima de onde o objeto vai parar.
  stage?.dive(false, true)
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (open) return
      const to = originOf(left)
      const hero = page.scrollTop < innerHeight * 0.4 ? heroOf(left) : null
      if (hero) {
        for (const el of pageBody.querySelectorAll('.page__title, .page__body, .next, .screens > *, .sheet__control'))
          if (el !== hero) animate(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'linear' })
        fly(hero, true)
        animate(hero, [{}, { transform: onto(hero, to) }], { duration: 660, easing: QUART })
      } else animate(pageBody, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'linear' })
      animate(page, [{ clipPath: FULL }, { clipPath: clip(to, 16) }], { duration: 660, easing: QUART })
      animate(page, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, delay: 560, easing: 'linear' }).finished.then(finish, () => {})
    }),
  )
}

function go(id: PlaceId | null, from: Element | null = null) {
  if (id === open) return
  if (id && !open) opener = from
  history.pushState(null, '', id ? `/${SLUGS[id]}` : '/')
  show(id)
}

addEventListener('popstate', () => show(placeFromUrl()))
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && open) go(null)
})

document.addEventListener('click', (e) => {
  const target = e.target as Element
  const plain = !(e.metaKey || e.ctrlKey || e.shiftKey || e.button)
  const opens = target.closest<HTMLElement>('[data-open]')
  if (opens && plain) {
    e.preventDefault()
    go(opens.dataset.open as PlaceId, opens)
    return
  }
  const scene = target.closest<HTMLElement>('[data-go]')
  if (scene && plain && stage) {
    e.preventDefault()
    toScene(scene.dataset.go as SceneName)
    return
  }
  if (target.closest('[data-home]') && plain) {
    e.preventDefault()
    go(null)
    scrollTo({ top: 0 })
    return
  }
  if (target.closest('[data-close]')) go(null)
  if (target.closest('[data-lang]')) {
    lang = lang === 'pt' ? 'en' : 'pt'
    try {
      localStorage.setItem(LANG_KEY, lang)
    } catch {
      // vale só para esta visita
    }
    renderTexts()
    renderTitle()
    if (open) fillPage(open)
    void stage?.setLang(lang)
    stage?.jump()
  }
  const copy = target.closest<HTMLButtonElement>('[data-copy]')
  if (copy) {
    navigator.clipboard
      .writeText(EMAIL)
      .then(() => {
        copy.textContent = CONTENT[lang].contact.copied
        setTimeout(() => (copy.textContent = CONTENT[lang].contact.copy), 2200)
      })
      .catch(() => (location.href = `mailto:${EMAIL}`))
  }
})

// O objeto da cena também abre o projeto.
const canvas = $<HTMLCanvasElement>('#cena')
const underPointer = (e: MouseEvent): PlaceId | null => {
  const name = SCENES[Math.floor((stage?.time ?? 0) + 0.02)]
  const id: PlaceId | null = !stage || name === 'contato' ? null : name === 'abertura' ? 'casamy' : name
  if (!id) return null
  const r = stage!.rect(id)
  return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom ? id : null
}
canvas.addEventListener('pointermove', (e) => (canvas.style.cursor = underPointer(e) ? 'pointer' : ''))
canvas.addEventListener('click', (e) => {
  const id = underPointer(e)
  if (id) go(id)
})

// ---------------------------------------------------------------- a folha do Retrato Falado

const raise = (sheet: HTMLElement, value: number) => {
  sheet.style.setProperty('--y', `${value}%`)
  $<HTMLInputElement>('input', sheet).value = String(value)
}
function lower(sheet: HTMLElement) {
  raise(sheet, 100)
  const start = performance.now() + 900
  const step = (now: number) => {
    const value = Number($<HTMLInputElement>('input', sheet).value)
    const t = part(now, start, start + 1100)
    // Se a pessoa já mexeu na folha, ela manda.
    if (!sheet.isConnected || Math.abs(value - last) > 1) return
    last = Math.round(100 - 32 * (1 - (1 - t) ** 4))
    raise(sheet, last)
    if (t < 1) requestAnimationFrame(step)
  }
  let last = 100
  requestAnimationFrame(step)
}

document.addEventListener('input', (e) => {
  const sheet = (e.target as Element).closest<HTMLElement>('[data-sheet]')
  if (sheet) raise(sheet, Number((e.target as HTMLInputElement).value))
})
document.addEventListener('pointerdown', (e) => {
  const view = (e.target as Element).closest<HTMLElement>('.sheet__view')
  if (!view) return
  const sheet = view.closest<HTMLElement>('[data-sheet]')!
  const move = (ev: PointerEvent) => {
    const r = view.getBoundingClientRect()
    raise(sheet, Math.round(Math.min(1, Math.max(0, 1 - (ev.clientY - r.top) / r.height)) * 100))
  }
  view.setPointerCapture(e.pointerId)
  move(e)
  view.addEventListener('pointermove', move)
  view.addEventListener('lostpointercapture', () => view.removeEventListener('pointermove', move), { once: true })
})

// ---------------------------------------------------------------- começo

// Links antigos do JRPG (lucaslangley.github.io/#/status) continuam valendo.
if (location.hash.startsWith('#/')) location.replace(`/rpg/${location.hash}`)

renderTexts()
const start = placeFromUrl()
if (start) show(start, true)
renderTitle()

async function startStage() {
  if (!root.classList.contains('filme')) return
  try {
    const { createStage } = await import('./stage.ts')
    stage = await createStage(canvas, { frame: follow }, lang, EMAIL)
    if (open && open !== 'sobre') {
      toScene(sceneOf(open), false)
      stage.jump()
    }
    stage.start()
    if (open) requestAnimationFrame(() => open && stage!.pause(true))
    root.classList.add('is-ready')
    // Quando as seções de texto cobrem a tela inteira, a cena para.
    const sections = $('#secoes')
    const check = () => {
      const r = sections.getBoundingClientRect()
      const is = r.top <= 0 && r.bottom >= innerHeight
      if (is === covered) return
      covered = is
      root.classList.toggle('is-covered', is)
      stage!.seen(!is)
    }
    addEventListener('scroll', check, { passive: true })
    check()
  } catch (error) {
    // Sem WebGL, os textos das cenas viram uma sequência comum, com imagens.
    console.warn('A cena 3D não abriu neste aparelho:', error)
    root.classList.remove('filme')
  }
}
void startStage()
