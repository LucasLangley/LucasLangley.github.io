import '@fontsource-variable/gabarito/wght.css'
import { CONTENT, EMAIL, PLACE_IDS, SLUGS, type Lang, type PlaceId } from './content.ts'
import { about, contact, pageMeta, panel, projectList } from './html.ts'
import type { createRoom } from './room.ts'

const $ = <E extends Element = HTMLElement>(selector: string, root: ParentNode = document) => root.querySelector<E>(selector)!
const LANG_KEY = 'lucas-boroto:idioma'

const room3d = $('#quarto')
const tags = $('#tags')
const speech = $('#fala')
const aside = $('#painel')
const asideBody = $('#painel-corpo')
const narrow = matchMedia('(max-width: 859px)')

let lang = readLang()
let open: PlaceId | null = null
let opener: Element | null = null
let room: Awaited<ReturnType<typeof createRoom>> | null = null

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
  if (path === 'intro') return matchMedia('(hover: none)').matches ? c.introTouch : c.intro
  return path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], c) as string
}

function renderTexts() {
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en'
  for (const el of document.querySelectorAll<HTMLElement>('[data-text]')) el.textContent = text(el.dataset.text!)
  $('[data-lang]').setAttribute('aria-label', CONTENT[lang].nav.langLabel)
  $('#projetos').innerHTML = projectList(lang)
  $('#sobre').innerHTML = about(lang)
  $('#contato').innerHTML = contact(lang)
  tags.innerHTML = PLACE_IDS.map((id) => `<a class="tag" href="/${SLUGS[id]}" data-open="${id}">${CONTENT[lang].tags[id]}</a>`).join('')
}

function renderTitle() {
  document.title = open ? pageMeta(open, lang).title : CONTENT[lang].title
}

// ---------------------------------------------------------------- painel e endereços

const placeFromUrl = (): PlaceId | null => {
  const slug = location.pathname.replace(/^\/|\/$|\.html$/g, '')
  return PLACE_IDS.find((id) => SLUGS[id] === slug) ?? null
}

function fillPanel(id: PlaceId) {
  asideBody.innerHTML = panel(id, lang)
  aside.scrollTop = 0
  aside.dataset.place = id
  aside.setAttribute('aria-label', CONTENT[lang].tags[id])
}

function show(id: PlaceId | null) {
  if (id === open) return
  const was = open
  open = id
  if (id) {
    if (!was) opener = document.activeElement
    fillPanel(id)
    aside.hidden = false
    scrollTo({ top: 0, behavior: 'instant' })
    $('h2', asideBody).focus({ preventScroll: true })
  } else {
    aside.hidden = true
    if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
  }
  document.documentElement.classList.toggle('is-open', !!id)
  // Com o painel aberto, o que está atrás dele sai da ordem do teclado e do leitor de tela.
  for (const el of document.querySelectorAll('main > section:not(.room), footer, .room__text, #tags')) el.toggleAttribute('inert', !!id)
  room?.focus(id)
  renderTitle()
}

function go(id: PlaceId | null) {
  if (id === open) return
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
    go(opens.dataset.open as PlaceId)
    return
  }
  if (target.closest('[data-home]') && plain) {
    e.preventDefault()
    go(null)
    scrollTo({ top: 0 })
    return
  }
  if (target.closest('[data-close]')) go(null)
  const jump = target.closest<HTMLAnchorElement>('.top nav a')
  if (jump) go(null)
  if (target.closest('[data-lang]')) {
    lang = lang === 'pt' ? 'en' : 'pt'
    try {
      localStorage.setItem(LANG_KEY, lang)
    } catch {
      // vale só para esta visita
    }
    renderTexts()
    renderTitle()
    if (open) fillPanel(open)
    room?.setLang(lang)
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

// ---------------------------------------------------------------- a folha do Retrato Falado

const raise = (sheet: HTMLElement, value: number) => {
  sheet.style.setProperty('--y', `${value}%`)
  $<HTMLInputElement>('input', sheet).value = String(value)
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
if (start) show(start)
renderTitle()

const highlight = (id: PlaceId | null) => {
  for (const tag of tags.children) tag.classList.toggle('is-hot', (tag as HTMLElement).dataset.open === id)
}
for (const [on, off] of [['pointerover', 'pointerout'], ['focusin', 'focusout']]) {
  tags.addEventListener(on, (e) => {
    const id = (e.target as Element).closest<HTMLElement>('[data-open]')?.dataset.open as PlaceId | undefined
    if (id) room?.highlight(id)
  })
  tags.addEventListener(off, () => room?.highlight(null))
}

let quiet = 0
async function startRoom() {
  try {
    const { createRoom } = await import('./room.ts')
    room = await createRoom(
      $<HTMLCanvasElement>('#cena'),
      {
        pick: go,
        hover: highlight,
        pet(cat, at) {
          speech.textContent = CONTENT[lang].ui.cats[cat === 'lili' ? 0 : 1]
          speech.style.transform = `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px)`
          speech.classList.add('is-on')
          clearTimeout(quiet)
          quiet = window.setTimeout(() => speech.classList.remove('is-on'), 1600)
        },
        frame(anchors) {
          if (narrow.matches || open) return
          for (const tag of tags.children as unknown as Iterable<HTMLElement>) {
            const a = anchors[tag.dataset.open as PlaceId]
            tag.style.transform = `translate(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px) translate(-50%, -100%)`
          }
        },
      },
      lang,
    )
    room.enter(open)
    room3d.classList.add('is-ready')
  } catch (error) {
    // Sem WebGL, a lista de projetos logo abaixo continua completa.
    console.warn('O quarto 3D não abriu neste aparelho:', error)
    room3d.classList.add('no-3d')
  }
}
void startRoom()
