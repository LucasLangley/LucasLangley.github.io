// Todo o texto do site, em português e inglês. O TypeScript acusa chave faltando em uma das línguas.
// Arquivo sem DOM: o vite.config.ts também importa daqui para gerar o HTML e o título de cada página.

export type Lang = 'pt' | 'en'
export type ProjectId = 'casamy' | 'caridle' | 'retrato' | 'conty' | 'rpg'
export type PlaceId = ProjectId | 'sobre' | 'contato'

/** Endereço de cada lugar do site. Os endereços antigos do JRPG estão em vite.config.ts. */
export const SLUGS: Record<PlaceId, string> = {
  casamy: 'casamy',
  caridle: 'caridle',
  retrato: 'retrato-falado',
  conty: 'conty',
  rpg: 'portfolio-rpg',
  sobre: 'sobre',
  contato: 'contato',
}
export const PROJECT_IDS: ProjectId[] = ['casamy', 'caridle', 'retrato', 'conty', 'rpg']
export const PLACE_IDS: PlaceId[] = [...PROJECT_IDS, 'sobre', 'contato']

export const EMAIL = 'lucas.assistente@mail.grokbot.com'
export const LINKEDIN = 'https://www.linkedin.com/in/lucas-boroto/'
export const GITHUB = 'https://github.com/LucasLangley'

type Link = { label: string; href: string }
export type Project = {
  name: string
  /** O que é, em uma frase. */
  line: string
  state: string
  stack: string
  body: string[]
  facts: [string, string][]
  links: Link[]
}
export type Repo = { slug: string; name: string; text: string }

export type Content = {
  title: string
  description: string
  hello: string
  intro: string
  nav: { projects: string; about: string; contact: string; lang: string; langLabel: string }
  tags: Record<PlaceId, string>
  projectsTitle: string
  projects: Record<ProjectId, Project>
  repos: Repo[]
  alt: Record<string, string>
  sheet: { label: string; before: string; after: string }
  about: { title: string; body: string[]; usesTitle: string; uses: [string, string][]; pathTitle: string; path: [string, string, string][] }
  contact: { title: string; body: string; copy: string; copied: string }
  ui: { close: string; next: string; room: string; footer: string }
}

const REPO = `${GITHUB}/conty-challenge-`
export const repoUrl = (slug: string) => REPO + slug

const pt: Content = {
  title: 'Lucas Boroto, desenvolvedor de software',
  description: 'Aplicativos e jogos desenvolvidos por Lucas Boroto: Casamy, Caridle, Retrato Falado e outros projetos.',
  hello: 'Desenvolvedor de aplicativos e jogos',
  intro: 'Programador na Hermanos TI, em Taubaté, e fundador do Casamy, publicado na App Store e no Google Play.',
  nav: { projects: 'Projetos', about: 'Sobre', contact: 'Contato', lang: 'EN', langLabel: 'Switch to English' },
  tags: { casamy: 'Casamy', caridle: 'Caridle', retrato: 'Retrato Falado', conty: 'Desafios Conty', rpg: 'Portfólio RPG', sobre: 'Sobre mim', contato: 'Contato' },
  projectsTitle: 'Projetos',
  projects: {
    casamy: {
      name: 'Casamy',
      line: 'Aplicativo que organiza a compra da casa nova, com lista por cômodo, preços e orçamento.',
      state: 'Na App Store e no Google Play',
      stack: 'React Native, Supabase, Claude',
      body: [
        'Um questionário de 3 minutos gera a lista da casa: o que falta, quanto custa e o que comprar primeiro. A família reserva os presentes por um link no navegador, sem instalar o aplicativo e sem itens repetidos.',
        'A Nia, assistente com IA, responde com base na lista do usuário e sugere mudanças, que só são aplicadas depois da confirmação.',
      ],
      facts: [
        ['Lançamento', 'App Store em outubro de 2026, Google Play em novembro'],
        ['Meu papel', 'Fundador solo: produto, código, design e lançamento'],
        ['App', 'Expo e React Native, em TypeScript'],
        ['Servidor', 'Postgres com RLS em toda tabela e Edge Functions em Deno'],
        ['Pagamento', 'RevenueCat nas lojas, Stripe e Pix na web'],
        ['Catálogo', '164 itens em 8 tipos de cômodo'],
      ],
      links: [
        { label: 'casamy.com.br', href: 'https://casamy.com.br' },
        { label: 'App Store', href: 'https://apps.apple.com/app/id6814494833' },
        { label: 'Google Play', href: 'https://play.google.com/store/apps/details?id=com.lucasboroto.casamy' },
      ],
    },
    caridle: {
      name: 'Caridle',
      line: 'Jogo de corrida para navegador, com progresso contínuo, comércio entre jogadores e partidas ranqueadas.',
      state: 'Beta aberta',
      stack: 'JavaScript, Node.js, Postgres',
      body: [
        'As corridas continuam no servidor mesmo com a aba fechada. Ao voltar, o jogador negocia os carros vencidos, amplia a coleção, faz trocas com outras pessoas e disputa o modo ranqueado.',
        'O projeto reaproveita o servidor e as fórmulas de um jogo anterior, convertido para corridas em novembro de 2026.',
      ],
      facts: [
        ['Começo', 'Novembro de 2026'],
        ['Jogo', 'Canvas e JavaScript, sem framework'],
        ['Servidor', 'Node.js e Postgres, com partidas ao vivo'],
        ['Garagem', 'Mais de 200 veículos em pixel art'],
        ['Idiomas', 'Português, inglês e espanhol'],
        ['Classificação', 'Só para maiores de 18 anos'],
      ],
      links: [{ label: 'caridle.app', href: 'https://caridle.app' }],
    },
    retrato: {
      name: 'Retrato Falado',
      line: 'Jogo de terror em primeira pessoa sobre um caso policial brasileiro, investigado em 1994 e desenhado em 1974.',
      state: 'Em desenvolvimento, nome provisório',
      stack: 'Unreal Engine 5, C++, Blender',
      body: [
        'Em 1974, numa delegacia do interior, cinco pessoas inventaram um assassino para esconder um crime. O campo da boca ficou em branco. Depois disso, o homem do retrato apareceu.',
        'O jogador é o detetive que reabre o caso em 1994. Uma folha de papel mostra o lugar como era em 1974, desenhado a lápis. Ela revela pistas, mas cobre a visão enquanto está erguida.',
      ],
      facts: [
        ['Estado', 'Em produção, sem data de lançamento'],
        ['Motor', 'Unreal Engine 5.9, com o jogo escrito em C++'],
        ['Lugar', 'Uma cidade pequena brasileira, em 1974 e 1994'],
        ['Vozes', 'Português e inglês'],
      ],
      links: [],
    },
    conty: {
      name: 'Desafios Conty',
      line: 'Sete APIs para campanhas com criadores de conteúdo, com testes e decisões técnicas documentadas.',
      state: 'Código aberto no GitHub',
      stack: 'TypeScript, Node.js',
      body: [
        'São desafios técnicos que resolvi em outubro de 2026. Cada repositório tem uma regra difícil no centro e um README que explica por que ela ficou assim.',
        'Fiz com o Claude Code: coordenei o trabalho, revisei cada entrega contra o enunciado e conferi os testes. Os READMEs contam o que eu revisei em cada um.',
      ],
      facts: [],
      links: [],
    },
    rpg: {
      name: 'Portfólio RPG',
      line: 'Versão anterior deste site, em formato de menu de RPG com pixel art, ainda disponível.',
      state: 'No ar',
      stack: 'TypeScript, canvas, WebAudio',
      body: [
        'Os gráficos são descritos em texto no próprio código, um caractere por pixel. A música e os sons são sintetizados no navegador, sem arquivos de áudio.',
      ],
      facts: [
        ['Feito em', 'Outubro de 2026'],
        ['Controles', 'Teclado, mouse e toque'],
        ['Dependências', 'Nenhuma no navegador'],
      ],
      links: [
        { label: 'Abrir a versão anterior', href: '/rpg/' },
        { label: 'Código no GitHub', href: `${GITHUB}/LucasLangley.github.io` },
      ],
    },
  },
  repos: [
    { slug: 'views-bots', name: 'Detecção de views artificiais', text: 'Avalia a curva de views e explica o resultado. Um único sinal nunca basta para acusar.' },
    { slug: 'vendas-atribuidas', name: 'Vendas atribuídas', text: 'Recebe pedidos e estornos e credita cada venda a no máximo um criador.' },
    { slug: 'metricas-redes', name: 'Métricas das redes', text: 'Sincroniza views e curtidas mesmo quando a rede responde com erro ou limite.' },
    { slug: 'revisao-video', name: 'Revisão de vídeo', text: 'A entrega só é aprovada quando toda peça exigida tem a versão atual aprovada.' },
    { slug: 'revisao-roteiro', name: 'Revisão de roteiro', text: 'Versões, aprovação e prazo contado no fuso da marca.' },
    { slug: 'rastreio-produto', name: 'Rastreio de produto', text: 'Junta os status das transportadoras e avisa o atraso uma vez só.' },
    { slug: 'origem-cadastro', name: 'Origem do cadastro', text: 'Descobre se o cadastro veio de campanha, indicação, comunidade ou busca própria.' },
  ],
  alt: {
    casa: 'Tela inicial do Casamy com 27% dos itens essenciais resolvidos',
    comodo: 'Lista da cozinha no Casamy, com 7 de 19 essenciais',
    nia: 'Conversa com a Nia sugerindo três mudanças na lista',
    orcamento: 'Orçamento do Casamy dividido por cômodo',
    pista: 'Dois carros em pixel art correndo lado a lado numa pista do Caridle',
    r1994: 'Corredor de uma casa antiga à noite, vazio',
    r1974: 'O mesmo corredor desenhado a lápis, com um homem de chapéu e casaco comprido no fundo',
    rua: 'Portão de ferro de uma casa à noite, na chuva',
    ficha: 'Ficha policial de 1974 com o campo da boca em branco',
    rpg: 'Tela do portfólio antigo, com o personagem do Lucas e dois gatos em pixel art',
  },
  sheet: { label: 'Erguer a folha', before: '1994', after: '1974' },
  about: {
    title: 'Sobre mim',
    body: [
      'Sou programador júnior na Hermanos TI, em Taubaté, desde junho de 2025. Em paralelo, desenvolvo e publico produtos próprios.',
      'Minha formação começou em redes e segurança, na Cisco Networking Academy. Hoje trabalho no produto completo: definição, interface, servidor e publicação nas lojas. Uso IA no desenvolvimento, com revisão e testes.',
      'Estou aberto a vagas presenciais, híbridas ou remotas, a partir de Taubaté.',
    ],
    usesTitle: 'Tecnologias e onde uso',
    uses: [
      ['TypeScript', 'Casamy, desafios Conty e este site'],
      ['React Native', 'Casamy, no iOS e no Android'],
      ['Next.js', 'casamy.com.br'],
      ['Supabase e Postgres', 'Casamy e Caridle'],
      ['Node.js', 'Servidor do Caridle, desafios Conty'],
      ['API do Claude', 'Nia, a assistente do Casamy'],
      ['Unreal e C++', 'Retrato Falado'],
      ['three.js', 'A cena 3D deste site'],
    ],
    pathTitle: 'Experiência e formação',
    path: [
      ['2025, hoje', 'Programador júnior', 'Hermanos TI, Taubaté'],
      ['2025', 'Introduction to IoT', 'Cisco Networking Academy'],
      ['2024', 'CCNA: Introduction to Networks', 'Cisco, com carta de honraria'],
      ['2024', 'Cibersegurança, Endpoint Security, Networking Basics e Python', 'Cisco Networking Academy'],
      ['Formação', 'Escola e Faculdade SENAI Félix Guisard', 'Taubaté'],
    ],
  },
  contact: {
    title: 'Contato',
    body: 'Para vagas, projetos ou dúvidas sobre estes trabalhos, escreva por e-mail.',
    copy: 'Copiar e-mail',
    copied: 'E-mail copiado',
  },
  ui: {
    close: 'Fechar',
    next: 'Próximo',
    room: 'Mesa de trabalho em 3D com objetos que abrem os projetos',
    footer: 'Lucas Boroto, Taubaté, SP',
  },
}

const en: Content = {
  title: 'Lucas Boroto, software developer',
  description: 'Apps and games developed by Lucas Boroto: Casamy, Caridle, Retrato Falado and other projects.',
  hello: 'App and game developer',
  intro: 'Programmer at Hermanos TI, in Taubaté, Brazil, and founder of Casamy, available on the App Store and Google Play.',
  nav: { projects: 'Projects', about: 'About', contact: 'Contact', lang: 'PT', langLabel: 'Mudar para português' },
  tags: { casamy: 'Casamy', caridle: 'Caridle', retrato: 'Retrato Falado', conty: 'Conty challenges', rpg: 'RPG portfolio', sobre: 'About me', contato: 'Contact' },
  projectsTitle: 'Projects',
  projects: {
    casamy: {
      name: 'Casamy',
      line: 'An app that organizes buying for a new home, with lists by room, prices and a budget.',
      state: 'On the App Store and Google Play',
      stack: 'React Native, Supabase, Claude',
      body: [
        'A 3-minute questionnaire builds the list for the home: what is missing, what it costs and what to buy first. Family members reserve gifts through a browser link, with no app to install and no duplicates.',
        'Nia, the AI assistant, answers based on the user’s list and suggests changes, which are applied only after confirmation.',
      ],
      facts: [
        ['Launch', 'App Store in October 2026, Google Play in November'],
        ['My role', 'Solo founder: product, code, design and launch'],
        ['App', 'Expo and React Native, in TypeScript'],
        ['Backend', 'Postgres with RLS on every table, Edge Functions in Deno'],
        ['Payments', 'RevenueCat in the stores, Stripe and Pix on the web'],
        ['Catalog', '164 items across 8 kinds of room'],
      ],
      links: [
        { label: 'casamy.com.br', href: 'https://casamy.com.br' },
        { label: 'App Store', href: 'https://apps.apple.com/app/id6814494833' },
        { label: 'Google Play', href: 'https://play.google.com/store/apps/details?id=com.lucasboroto.casamy' },
      ],
    },
    caridle: {
      name: 'Caridle',
      line: 'A racing game for the browser, with continuous progress, player trading and ranked matches.',
      state: 'Open beta',
      stack: 'JavaScript, Node.js, Postgres',
      body: [
        'Races keep running on the server even with the tab closed. On return, players negotiate for beaten cars, expand their collection, trade with other people and compete in ranked mode.',
        'The project reuses the server and formulas of an earlier game, converted to racing in November 2026.',
      ],
      facts: [
        ['Started', 'November 2026'],
        ['Game', 'Canvas and JavaScript, no framework'],
        ['Backend', 'Node.js and Postgres, with live matches'],
        ['Garage', 'More than 200 pixel art vehicles'],
        ['Languages', 'Portuguese, English and Spanish'],
        ['Rating', 'Adults only (18+)'],
      ],
      links: [{ label: 'caridle.app', href: 'https://caridle.app' }],
    },
    retrato: {
      name: 'Retrato Falado',
      line: 'A first-person horror game about a Brazilian police case, investigated in 1994 and drawn in 1974.',
      state: 'In development, working title',
      stack: 'Unreal Engine 5, C++, Blender',
      body: [
        'In 1974, in a small-town police station in Brazil, five people made up a killer to hide a crime. The mouth field was left blank. After that, the man in the sketch appeared.',
        'The player is the detective who reopens the case in 1994. A sheet of paper shows the place as it was in 1974, drawn in pencil. It reveals clues but blocks the view while raised.',
      ],
      facts: [
        ['Status', 'In production, no release date yet'],
        ['Engine', 'Unreal Engine 5.9, game code in C++'],
        ['Setting', 'A small Brazilian town, in 1974 and 1994'],
        ['Voices', 'Portuguese and English'],
      ],
      links: [],
    },
    conty: {
      name: 'Conty challenges',
      line: 'Seven APIs for creator campaigns, with tests and documented technical decisions.',
      state: 'Open source on GitHub',
      stack: 'TypeScript, Node.js',
      body: [
        'These are technical challenges I solved in October 2026. Each repository has one hard rule at its center and a README that explains why it ended up that way.',
        'I built them with Claude Code: I coordinated the work, reviewed each one against the brief and checked the tests. The READMEs say what I reviewed in each.',
      ],
      facts: [],
      links: [],
    },
    rpg: {
      name: 'RPG portfolio',
      line: 'The previous version of this site, a pixel art RPG menu, still available.',
      state: 'Live',
      stack: 'TypeScript, canvas, WebAudio',
      body: [
        'The graphics are described as text in the code itself, one character per pixel. Music and sounds are synthesized in the browser, with no audio files.',
      ],
      facts: [
        ['Made in', 'October 2026'],
        ['Controls', 'Keyboard, mouse and touch'],
        ['Dependencies', 'None in the browser'],
      ],
      links: [
        { label: 'Open the previous version', href: '/rpg/' },
        { label: 'Code on GitHub', href: `${GITHUB}/LucasLangley.github.io` },
      ],
    },
  },
  repos: [
    { slug: 'views-bots', name: 'Artificial view detection', text: 'Evaluates the view curve and explains the result. A single signal is never enough to accuse.' },
    { slug: 'vendas-atribuidas', name: 'Attributed sales', text: 'Takes in orders and refunds and credits each sale to one creator at most.' },
    { slug: 'metricas-redes', name: 'Social metrics', text: 'Syncs views and likes even when the network answers with errors or rate limits.' },
    { slug: 'revisao-video', name: 'Video review', text: 'A delivery is approved only when every required piece has its current version approved.' },
    { slug: 'revisao-roteiro', name: 'Script review', text: "Versions, approval and deadlines counted in the brand's time zone." },
    { slug: 'rastreio-produto', name: 'Product tracking', text: 'Unifies carrier statuses and reports a delay only once.' },
    { slug: 'origem-cadastro', name: 'Sign-up source', text: 'Works out whether someone came from a campaign, a referral, a community or on their own.' },
  ],
  alt: {
    casa: 'Casamy home screen with 27% of the essentials sorted',
    comodo: 'Kitchen list in Casamy, 7 of 19 essentials done',
    nia: 'Chat with Nia suggesting three changes to the list',
    orcamento: 'Casamy budget split by room',
    pista: 'Two pixel art cars racing side by side on a Caridle track',
    r1994: 'Hallway of an old house at night, empty',
    r1974: 'The same hallway drawn in pencil, with a man in a hat and long coat at the far end',
    rua: 'Iron gate of a house at night, in the rain',
    ficha: '1974 police form with the mouth field left blank',
    rpg: "Old portfolio screen, with Lucas's character and two pixel art cats",
  },
  sheet: { label: 'Raise the sheet', before: '1994', after: '1974' },
  about: {
    title: 'About me',
    body: [
      "I've been a junior programmer at Hermanos TI, in Taubaté, since June 2025. Alongside that, I develop and publish my own products.",
      'My training began in networking and security, at the Cisco Networking Academy. Today I work on the complete product: definition, interface, server and store release. I use AI in development, with review and tests.',
      "I'm open to on-site, hybrid or remote jobs, based in Taubaté, Brazil.",
    ],
    usesTitle: 'Technologies and where I use them',
    uses: [
      ['TypeScript', 'Casamy, Conty challenges and this site'],
      ['React Native', 'Casamy, on iOS and Android'],
      ['Next.js', 'casamy.com.br'],
      ['Supabase and Postgres', 'Casamy and Caridle'],
      ['Node.js', 'Caridle server, Conty challenges'],
      ['Claude API', 'Nia, the assistant in Casamy'],
      ['Unreal and C++', 'Retrato Falado'],
      ['three.js', 'The 3D scene on this site'],
    ],
    pathTitle: 'Experience and education',
    path: [
      ['2025, now', 'Junior programmer', 'Hermanos TI, Taubaté'],
      ['2025', 'Introduction to IoT', 'Cisco Networking Academy'],
      ['2024', 'CCNA: Introduction to Networks', 'Cisco, with letter of merit'],
      ['2024', 'Cybersecurity, Endpoint Security, Networking Basics and Python', 'Cisco Networking Academy'],
      ['School', 'SENAI Félix Guisard', 'Taubaté'],
    ],
  },
  contact: {
    title: 'Contact',
    body: 'For jobs, projects or questions about this work, please send an email.',
    copy: 'Copy email',
    copied: 'Email copied',
  },
  ui: {
    close: 'Close',
    next: 'Next',
    room: '3D work desk with objects that open the projects',
    footer: 'Lucas Boroto, Taubaté, Brazil',
  },
}

export const CONTENT: Record<Lang, Content> = { pt, en }
