# Lucas Boroto · Portfólio

Meu portfólio é um quarto em 3D: cada objeto abre um projeto. Feito com TypeScript e three.js, sem framework. O portfólio anterior, um menu de JRPG em pixel art, continua jogável dentro dele.

**https://lucaslangley.github.io** · **[o JRPG](https://lucaslangley.github.io/rpg/)**

![O quarto](public/og.png)

## O quarto

- **Tudo é geometria montada em código** ([`src/room.ts`](src/room.ts)). As únicas imagens são a tela do Casamy, a do JRPG e os sprites do Caridle, que viram carrinhos de voxel: cada pixel é um cubo.
- **O corredor do Retrato Falado é desenhado a lápis**: cada aresta é refeita com dois traços tortos. Ele só anda enquanto você olha.
- **A Lili e o Todinho**, meus gatos de verdade, respondem a carinho. A luminária acende e apaga. Arrastar gira o quarto.
- **Quem está com pressa** tem a lista de projetos logo abaixo, em HTML pronto no build: aparece sem JavaScript e sem WebGL.
- Cada lugar tem endereço próprio (`/casamy`, `/retrato-falado`…), com título e descrição para o link.
- Respeita `prefers-reduced-motion` e funciona com teclado e toque.

## Mudar o conteúdo

Os textos em português e inglês ficam em [`src/content.ts`](src/content.ts); o TypeScript avisa se faltar algo numa das línguas. O HTML dos painéis e da lista sai de [`src/html.ts`](src/html.ts). As imagens ficam em `public/img/`.

A imagem de prévia (`public/og.png`) é uma foto do quarto em 1200 × 630.

## O JRPG (`/rpg`)

### Como jogar

| Ação | Teclado | Mouse / toque |
|---|---|---|
| Escolher | ↑ ↓ ← → ou WASD | passar o mouse |
| Abrir | Enter, Espaço ou Z | clicar / tocar |
| Voltar | Esc, X ou Backspace | botão ◀ |
| Som | M | ♪ no topo |

Cada seção aberta vale uma ★. Junte as 5.

E há 8 segredos escondidos, com pistas diferentes no computador e no celular (lá, o que pede teclado vira gesto). A tela **SEGREDOS** mostra quantos você já achou.

### O que tem nele

- **A Lili e o Todinho**, meus gatos de verdade (tricolor e frajola), acompanham o personagem: piscam, mexem a cauda, miam com carinho e cochilam junto.
- **Sprites desenhados como texto** em [`src/rpg/sprites.ts`](src/rpg/sprites.ts): cada caractere é um pixel.
- **Cenário em canvas** de baixa resolução ([`src/rpg/scene.ts`](src/rpg/scene.ts)): céu pontilhado, lua, estrelas, cidade com janelas que acendem, estrelas cadentes e fogos. A cidade muda a cada visita.
- **Sons e música 8-bit gerados no navegador** com WebAudio ([`src/rpg/audio.ts`](src/rpg/audio.ts)), sem nenhum arquivo de áudio.
- **Transição em blocos**, caixa de diálogo letra por letra e conquistas.
- **Acentos desenhados em pixel** ([`src/rpg/accents.ts`](src/rpg/accents.ts)): a Press Start 2P encolhe maiúscula acentuada; aqui a letra fica cheia e o acento vai por cima.
- **Endereços limpos** (`/rpg/status`, `/rpg/quests`…): dá para mandar o link de uma seção direto. O build gera uma página por tela, que o GitHub Pages serve sem `.html`; os endereços antigos (`/status`, `/#/status`) levam para lá.
- Respeita `prefers-reduced-motion` e funciona com leitor de tela, teclado, mouse e toque.

Os textos dele ficam em [`src/rpg/i18n/pt.ts`](src/rpg/i18n/pt.ts) e [`src/rpg/i18n/en.ts`](src/rpg/i18n/en.ts). Se entrar texto com caracteres novos (principalmente japonês), o `npm run build` inclui os blocos de fonte que faltarem.

## Scripts

```bash
npm install
npm run dev       # servidor local
npm run build     # fontes + checagem de tipos + build em dist/
npm run sprites   # gera .sprite-preview/sheet.png para conferir os sprites
npm run og        # gera public/rpg/og.png (prévia do JRPG) e public/rpg/favicon.svg
```

## Publicar no GitHub Pages

O workflow em [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) publica a cada push na `main`.

1. No repositório: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Faça push na `main`. O endereço aparece na aba **Actions** quando o deploy termina.

## Créditos

- Fontes [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) e [DotGothic16](https://fonts.google.com/specimen/DotGothic16), sob a SIL Open Font License (licenças em `src/rpg/fonts/`), e [Gabarito](https://fonts.google.com/specimen/Gabarito), também OFL.
- Quarto, personagem, ícones, cenário, sons e música: originais, feitos para este projeto.
- 3D com [three.js](https://threejs.org) (MIT).
