import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import { PLACE_IDS, SLUGS } from './src/content.ts'
import { about, pageMeta, projectList, sceneIndex, scenes } from './src/html.ts'

// LinkedIn e X só mostram a imagem de prévia com URL absoluta. No deploy, o workflow passa SITE_URL.
const site = process.env.SITE_URL?.replace(/\/$/, '') ?? ''

// Telas do JRPG, que mora em /rpg. Mantenha igual a ROUTES em src/rpg/main.ts.
const RPG_ROUTES = ['menu', 'status', 'skills', 'quests', 'journey', 'contact', 'secrets', 'options']

/** Projetos, sobre e contato já saem prontos no HTML: o site é legível antes do JavaScript e do 3D. */
const staticContent = (): Plugin => ({
  name: 'conteudo-no-html',
  transformIndexHtml: (html) =>
    html
      .replace('<!--projetos-->', () => projectList('pt'))
      .replace('<!--sobre-->', () => about('pt'))
      .replace('<!--cenas-->', () => scenes('pt'))
      .replace('<!--indice-->', () => sceneIndex('pt'))
      .replace(/(property="og:image" content=")\//, `$1${site}/`),
})

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

// Endereços limpos no GitHub Pages: ele serve /casamy a partir de casamy.html.
const pages = (): Plugin => ({
  name: 'paginas',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (/^\/rpg(\/[a-z]*)?(\?|$)/.test(req.url ?? '')) req.url = '/rpg/index.html'
      next()
    })
  },
  apply: () => true,
  writeBundle({ dir }) {
    if (!dir) return
    const home = readFileSync(join(dir, 'index.html'), 'utf8')
    for (const id of PLACE_IDS) {
      const { title, description } = pageMeta(id, 'pt')
      writeFileSync(
        join(dir, `${SLUGS[id]}.html`),
        home
          .replace(/<title>.*?<\/title>/, () => `<title>${attr(title)}</title>`)
          .replace(/(property="og:title" content=")[^"]*/, (_, a) => a + attr(title))
          .replace(/((?:name="description"|property="og:description") content=")[^"]*/g, (_, a) => a + attr(description)),
      )
    }
    copyFileSync(join(dir, 'index.html'), join(dir, '404.html'))
    for (const r of RPG_ROUTES) {
      copyFileSync(join(dir, 'rpg/index.html'), join(dir, `rpg/${r}.html`))
      // Links antigos (/status, /quests…) continuam levando ao JRPG.
      writeFileSync(
        join(dir, `${r}.html`),
        `<!doctype html><meta charset="utf-8"><title>Lucas Boroto</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=/rpg/${r}"><a href="/rpg/${r}">/rpg/${r}</a>\n`,
      )
    }
  },
})

export default defineConfig({
  // O site fica na raiz (LucasLangley.github.io), então os caminhos são absolutos.
  base: '/',
  plugins: [staticContent(), pages()],
  build: { rollupOptions: { input: ['index.html', 'rpg/index.html'] }, chunkSizeWarningLimit: 800 },
})
