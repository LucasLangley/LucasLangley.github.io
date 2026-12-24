# Lucas Boroto · Portfólio

Meu portfólio é um filme que anda com a rolagem: a câmera percorre uma bancada comprida, do começo da manhã até a noite, e em cada parada o objeto de um projeto faz a sua parte. Modelado no Blender, desenhado no navegador com TypeScript e three.js, sem framework. A versão anterior, um menu de RPG em pixel art, continua disponível dentro dele.

**https://lucaslangley.github.io** · **[versão anterior](https://lucaslangley.github.io/rpg/)**

![A bancada](public/og.png)

## A cena

- **Malha e luz saem do Blender** ([`scripts/bancada.py`](scripts/bancada.py)). O Cycles grava seis luzes separadas, em cinza: céu, sol da manhã, sol da tarde, luz do quadro, luminária e telas. O navegador soma as seis com a cor e a força de cada hora do dia, então a manhã vira noite sem baixar outra imagem.
- **A rolagem é o tempo** ([`src/stage.ts`](src/stage.ts)). Câmera, luz e objetos são função de um número só: o filme anda e volta igual.
- **Abrir um projeto** leva a tela do objeto até o lugar dela na página; fechar devolve.
- O que aparece nas telas e no quadro são imagens reais dos projetos.
- **Os textos são HTML** gerado no build: aparecem sem JavaScript e sem WebGL. Cada projeto tem endereço próprio (`/casamy`, `/retrato-falado`…), com título e descrição para o link.
- Respeita `prefers-reduced-motion` (cada cena aparece pronta, sem viagem de câmera) e funciona com teclado e toque.

### Refazer a cena

Com o Blender 4.5, na raiz do projeto:

```bash
blender -b -P scripts/bancada.py -- --previa casamy,conty              # imagens de conferência em rascunhos/
blender -b -P scripts/bancada.py -- --gravar --so-malha                # só a malha
blender -b -P scripts/bancada.py -- --gravar --lado 2048 --amostras 56 # malha e luz, uns 20 minutos
blender -b -P scripts/planta.py                                        # a folhagem que passa na frente da câmera
```

## Mudar o conteúdo

Os textos em português e inglês ficam em [`src/content.ts`](src/content.ts); o TypeScript avisa se faltar algo numa das línguas. O HTML das cenas, das páginas e da lista sai de [`src/html.ts`](src/html.ts). As imagens ficam em `public/img/`.

A imagem de prévia (`public/og.png`) é uma captura da cena em 1200 × 630.

## Versão anterior (`/rpg`)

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

- Fontes [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) e [DotGothic16](https://fonts.google.com/specimen/DotGothic16), sob a SIL Open Font License (licenças em `src/rpg/fonts/`), e [Schibsted Grotesk](https://fonts.google.com/specimen/Schibsted+Grotesk), também OFL.
- Cena, personagem, ícones, cenário, sons e música: originais, feitos para este projeto.
- 3D com [Blender](https://www.blender.org) e [three.js](https://threejs.org) (MIT).
