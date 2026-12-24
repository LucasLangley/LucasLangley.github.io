// Monta os trechos de HTML a partir do conteúdo. Sem DOM: roda no navegador e no build.
import { CONTENT, EMAIL, GITHUB, LINKEDIN, PROJECT_IDS, SLUGS, repoUrl, type Lang, type PlaceId, type ProjectId } from './content.ts'

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const paras = (list: string[]) => list.map((p) => `<p>${esc(p)}</p>`).join('')
const link = (l: { label: string; href: string }) =>
  `<a class="link" href="${l.href}"${l.href.startsWith('/') ? '' : ' target="_blank" rel="noopener noreferrer"'}>${esc(l.label)}</a>`
const img = (src: string, alt: string, w: number, h: number, cls = '') =>
  `<img src="/img/${src}" alt="${esc(alt)}" width="${w}" height="${h}" loading="lazy" decoding="async"${cls && ` class="${cls}"`}>`

/** Cores das sete pastas dos desafios: as mesmas da estante do quarto. */
export const FOLDERS = ['#f6b093', '#f3b431', '#c5d39a', '#a5dcd0', '#b3c8ec', '#ddc2e6', '#e2694a']

function thumb(id: ProjectId, lang: Lang): string {
  switch (id) {
    case 'casamy':
      return img(`casamy-casa-${lang}.webp`, '', 640, 1385)
    case 'caridle':
      return img('caridle-pista.webp', '', 1084, 671, 'pixel')
    case 'retrato':
      return img('retrato-1974.webp', '', 1600, 900)
    case 'conty':
      return `<span class="spines">${FOLDERS.map((c) => `<i style="background:${c}"></i>`).join('')}</span>`
    case 'rpg':
      return `<img src="/rpg/og.png" alt="" width="1200" height="630" loading="lazy" decoding="async" class="pixel">`
  }
}

function media(id: ProjectId, lang: Lang): string {
  const c = CONTENT[lang]
  switch (id) {
    case 'casamy':
      return `<div class="screens" tabindex="0" role="group" aria-label="Casamy">${(['casa', 'comodo', 'nia', 'orcamento'] as const)
        .map((n) => img(`casamy-${n}-${lang}.webp`, c.alt[n], 640, 1385))
        .join('')}</div>`
    case 'caridle':
      return `<figure>${img('caridle-pista.webp', c.alt.pista, 1084, 671, 'pixel')}</figure>
        <div class="cars" tabindex="0" role="img" aria-label="${esc(c.alt.carros)}">${Array.from({ length: 8 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>`
    case 'retrato':
      return `<div class="sheet" data-sheet>
          <div class="sheet__view">
            ${img('retrato-1994.webp', c.alt.r1994, 1600, 900)}
            <div class="sheet__paper">${img('retrato-1974.webp', c.alt.r1974, 1600, 900)}</div>
            <span class="sheet__year sheet__year--before" aria-hidden="true">${c.sheet.before}</span>
            <span class="sheet__year sheet__year--after" aria-hidden="true">${c.sheet.after}</span>
          </div>
          <label class="sheet__control"><span>${esc(c.sheet.label)}</span><input type="range" min="0" max="100" value="46"></label>
        </div>`
    case 'conty':
      return `<ul class="repos">${c.repos
        .map(
          (r, i) => `<li style="--c:${FOLDERS[i]}"><a href="${repoUrl(r.slug)}" target="_blank" rel="noopener noreferrer"><b>${esc(r.name)}</b><span>${esc(r.text)}</span></a></li>`,
        )
        .join('')}</ul>`
    case 'rpg':
      return `<a class="shot" href="/rpg/"><img src="/rpg/og.png" alt="${esc(c.alt.rpg)}" width="1200" height="630" class="pixel"></a>`
  }
}

const facts = (list: [string, string][]) =>
  list.length ? `<dl class="facts">${list.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''

function project(id: ProjectId, lang: Lang): string {
  const p = CONTENT[lang].projects[id]
  const first = id === 'retrato' || id === 'casamy' || id === 'caridle' || id === 'rpg'
  const links = p.links.length ? `<p class="links">${p.links.map(link).join('')}</p>` : ''
  const extra =
    id === 'retrato'
      ? `<div class="pair">${img('retrato-ficha.webp', CONTENT[lang].alt.ficha, 1600, 900)}${img('retrato-rua.webp', CONTENT[lang].alt.rua, 1600, 900)}</div>`
      : ''
  return `<h2 tabindex="-1">${esc(p.name)}</h2>
    <p class="lead">${esc(p.line)}</p>
    <p class="state">${esc(p.state)}</p>
    ${links}
    ${first ? media(id, lang) : ''}
    <div class="text">${paras(p.body)}</div>
    ${first ? '' : media(id, lang)}
    ${extra}
    ${facts(p.facts)}`
}

export function about(lang: Lang): string {
  const a = CONTENT[lang].about
  return `<h2 tabindex="-1">${esc(a.title)}</h2>
    <div class="about__grid">
      <div class="text text--big">${paras(a.body)}</div>
      <div>
        <h3>${esc(a.usesTitle)}</h3>
        <dl class="facts">${a.uses.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      </div>
      <div>
        <h3>${esc(a.pathTitle)}</h3>
        <ol class="path">${a.path.map(([when, what, where]) => `<li><span>${esc(when)}</span><div><b>${esc(what)}</b><br>${esc(where)}</div></li>`).join('')}</ol>
      </div>
    </div>`
}

export function contact(lang: Lang): string {
  const c = CONTENT[lang].contact
  return `<h2 tabindex="-1">${esc(c.title)}</h2>
    <p class="lead">${esc(c.body)}</p>
    <p class="mail"><a href="mailto:${EMAIL}">${EMAIL}</a><button type="button" class="button" data-copy>${esc(c.copy)}</button></p>
    <p class="links">${link({ label: 'LinkedIn', href: LINKEDIN })}${link({ label: 'GitHub', href: GITHUB })}</p>`
}

export function projectList(lang: Lang): string {
  const c = CONTENT[lang]
  return `<h2>${esc(c.projectsTitle)}</h2><ul class="list">${PROJECT_IDS.map((id) => {
    const p = c.projects[id]
    return `<li><a href="/${SLUGS[id]}" data-open="${id}"><span class="list__img list__img--${id}">${thumb(id, lang)}</span>
      <span class="list__name">${esc(p.name)}</span><span class="list__line">${esc(p.line)}</span>
      <span class="list__meta">${esc(p.state)}<br>${esc(p.stack)}</span></a></li>`
  }).join('')}</ul>`
}

/** O painel de um lugar do quarto, com o link para o próximo projeto. */
export function panel(id: PlaceId, lang: Lang): string {
  if (id === 'sobre') return about(lang)
  if (id === 'contato') return contact(lang)
  const c = CONTENT[lang]
  const next = PROJECT_IDS[(PROJECT_IDS.indexOf(id) + 1) % PROJECT_IDS.length]
  return `${project(id, lang)}<p class="next"><a href="/${SLUGS[next]}" data-open="${next}">${esc(c.ui.next)}: <b>${esc(c.projects[next].name)}</b></a></p>`
}

export function pageMeta(id: PlaceId, lang: Lang): { title: string; description: string } {
  const c = CONTENT[lang]
  if (id === 'sobre') return { title: `${c.about.title} · Lucas Boroto`, description: c.about.body[0] }
  if (id === 'contato') return { title: `${c.contact.title} · Lucas Boroto`, description: c.contact.body }
  return { title: `${c.projects[id].name} · Lucas Boroto`, description: c.projects[id].line }
}
