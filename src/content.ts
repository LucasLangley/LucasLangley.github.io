// Todo o texto do site, em português e inglês. O TypeScript acusa chave faltando em uma das línguas.
// Arquivo sem DOM: o vite.config.ts também importa daqui para gerar o HTML e o título de cada página.

export type Lang = 'pt' | 'en'
export type ProjectId = 'casamy' | 'caridle' | 'retrato' | 'conty' | 'rpg'
export type PlaceId = ProjectId | 'sobre' | 'contato'

/** Endereço de cada lugar do quarto. Os endereços antigos do JRPG estão em vite.config.ts. */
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
  introTouch: string
  nav: { projects: string; about: string; contact: string; lang: string; langLabel: string }
  tags: Record<PlaceId, string>
  projectsTitle: string
  projects: Record<ProjectId, Project>
  repos: Repo[]
  alt: Record<string, string>
  sheet: { label: string; before: string; after: string }
  about: { title: string; body: string[]; usesTitle: string; uses: [string, string][]; pathTitle: string; path: [string, string, string][] }
  contact: { title: string; body: string; copy: string; copied: string }
  ui: { close: string; next: string; room: string; cats: [string, string]; footer: string }
}

const REPO = `${GITHUB}/conty-challenge-`
export const repoUrl = (slug: string) => REPO + slug

const pt: Content = {
  title: 'Lucas Boroto, programador',
  description: 'O quarto onde o Lucas Boroto faz app e jogo: Casamy, Caridle, Retrato Falado e outros projetos.',
  hello: 'Aqui é onde eu faço app e jogo.',
  intro: 'Sou o Lucas, programador em Taubaté. Clique num objeto para ver o projeto, ou arraste para girar o quarto.',
  introTouch: 'Sou o Lucas, programador em Taubaté. Toque num objeto para ver o projeto.',
  nav: { projects: 'Projetos', about: 'Sobre', contact: 'Contato', lang: 'EN', langLabel: 'Switch to English' },
  tags: { casamy: 'Casamy', caridle: 'Caridle', retrato: 'Retrato Falado', conty: 'Desafios Conty', rpg: 'Portfólio RPG', sobre: 'Sobre mim', contato: 'Contato' },
  projectsTitle: 'Projetos',
  projects: {
    casamy: {
      name: 'Casamy',
      line: 'O app que monta a lista do que falta na casa nova, cômodo por cômodo e com preço.',
      state: 'Na App Store e no Google Play',
      stack: 'React Native, Supabase, Claude',
      body: [
        'Você responde a um quiz de 3 minutos e recebe a lista da casa: o que falta, quanto custa e o que comprar primeiro. A família abre um link no navegador e reserva os presentes, sem instalar nada e sem repetir.',
        'A Nia, assistente com IA, responde olhando a sua lista. Ela sugere mudanças, e nada muda antes do seu toque.',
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
      line: 'Jogo de navegador em que a sua garagem corre rachas sozinha, até com a aba fechada.',
      state: 'Beta aberta',
      stack: 'JavaScript, Node.js, Postgres',
      body: [
        'Os carros correm, ganham dinheiro e sobem de nível sem você. Quando você entra, faz ofertas pelos rivais vencidos, completa a coleção, negocia com outros jogadores e disputa o PvP ranqueado.',
        'Nasceu como um jogo de piratas. Virou corrida em novembro de 2026 e manteve o servidor e as fórmulas.',
      ],
      facts: [
        ['Começo', 'Novembro de 2026'],
        ['Jogo', 'Canvas e JavaScript, sem framework'],
        ['Servidor', 'Node.js e Postgres, com partidas ao vivo'],
        ['Garagem', 'Mais de 200 veículos em pixel art'],
        ['Idiomas', 'Português, inglês e espanhol'],
        ['Classificação', 'Só para maiores de 18 anos'],
      ],
      links: [{ label: 'Jogar em caridle.app', href: 'https://caridle.app' }],
    },
    retrato: {
      name: 'Retrato Falado',
      line: 'Terror em primeira pessoa: uma folha de papel desenha 1974 a lápis em cima do que você vê.',
      state: 'Em desenvolvimento, nome provisório',
      stack: 'Unreal Engine 5, C++, Blender',
      body: [
        'Em 1974, numa delegacia do interior, cinco pessoas inventaram um assassino para esconder um crime. O campo da boca ficou em branco. Depois disso, ele apareceu.',
        'Você é o detetive que reabre o caso em 1994. Com a folha erguida, dá para comparar o desenho com o lugar de verdade. Só que ela tapa a sua vista, e enquanto você olha, Ele anda.',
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
      line: 'Sete APIs pequenas sobre campanhas com criadores, cada uma com testes e as decisões por escrito.',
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
      line: 'A versão anterior deste site: um menu de JRPG em pixel art, ainda jogável.',
      state: 'No ar',
      stack: 'TypeScript, canvas, WebAudio',
      body: [
        'Cada sprite é um texto no código, em que uma letra vale um pixel. A música e os sons são gerados no navegador, sem nenhum arquivo de áudio.',
        'Tem 8 segredos escondidos. A Lili e o Todinho também estão lá.',
      ],
      facts: [
        ['Feito em', 'Outubro de 2026'],
        ['Controles', 'Teclado, mouse e toque'],
        ['Dependências', 'Nenhuma no navegador'],
      ],
      links: [
        { label: 'Jogar o portfólio antigo', href: '/rpg/' },
        { label: 'Código no GitHub', href: `${GITHUB}/LucasLangley.github.io` },
      ],
    },
  },
  repos: [
    { slug: 'views-bots', name: 'Views que não parecem humanas', text: 'Diz se a curva de views parece de gente e explica o motivo. Um sinal sozinho nunca acusa ninguém.' },
    { slug: 'vendas-atribuidas', name: 'Vendas atribuídas', text: 'Recebe pedidos e estornos e credita cada venda a no máximo um criador.' },
    { slug: 'metricas-redes', name: 'Métricas das redes', text: 'Sincroniza views e curtidas mesmo quando a rede responde com erro ou limite.' },
    { slug: 'revisao-video', name: 'Revisão de vídeo', text: 'A entrega só é aprovada quando toda peça exigida tem a versão atual aprovada.' },
    { slug: 'revisao-roteiro', name: 'Revisão de roteiro', text: 'Versões, aprovação e prazo contado no fuso da marca.' },
    { slug: 'rastreio-produto', name: 'Rastreio de produto', text: 'Junta os status das transportadoras e avisa o atraso uma vez só.' },
    { slug: 'origem-cadastro', name: 'Origem do cadastro', text: 'Descobre se a pessoa veio de campanha, indicação, comunidade ou sozinha.' },
  ],
  alt: {
    casa: 'Tela inicial do Casamy com 27% dos itens essenciais resolvidos',
    comodo: 'Lista da cozinha no Casamy, com 7 de 19 essenciais',
    nia: 'Conversa com a Nia sugerindo três mudanças na lista',
    orcamento: 'Orçamento do Casamy dividido por cômodo',
    pista: 'Dois carros em pixel art correndo lado a lado numa pista do Caridle',
    carros: 'Oito veículos do Caridle, de um esportivo laranja a um disco voador',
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
      'Sou programador júnior na Hermanos TI, em Taubaté, desde junho de 2025. Fora do expediente, publico os meus próprios produtos.',
      'Comecei por redes e segurança, na Cisco Networking Academy. Hoje faço o caminho inteiro: a ideia, a tela, o servidor e a loja. Uso IA todos os dias para programar.',
      'Estou aberto a vagas presenciais, híbridas ou remotas, a partir de Taubaté.',
    ],
    usesTitle: 'O que eu uso, e onde',
    uses: [
      ['TypeScript', 'Casamy, desafios Conty e este site'],
      ['React Native', 'Casamy, no iOS e no Android'],
      ['Next.js', 'casamy.com.br'],
      ['Supabase e Postgres', 'Casamy e Caridle'],
      ['Node.js', 'Servidor do Caridle, desafios Conty'],
      ['API do Claude', 'Nia, a assistente do Casamy'],
      ['Unreal e C++', 'Retrato Falado'],
      ['three.js', 'Este quarto'],
    ],
    pathTitle: 'Trabalho e estudo',
    path: [
      ['2025, hoje', 'Programador júnior', 'Hermanos TI, Taubaté'],
      ['2025', 'Introduction to IoT', 'Cisco Networking Academy'],
      ['2024', 'CCNA: Introduction to Networks', 'Cisco, com carta de honraria'],
      ['2024', 'Cibersegurança, Endpoint Security, Networking Basics e Python', 'Cisco Networking Academy'],
      ['Formação', 'Escola e Faculdade SENAI Félix Guisard', 'Taubaté'],
    ],
  },
  contact: {
    title: 'Me escreva',
    body: 'Uma vaga, um projeto ou uma dúvida sobre algum destes trabalhos. O e-mail chega direto em mim.',
    copy: 'Copiar e-mail',
    copied: 'E-mail copiado',
  },
  ui: {
    close: 'Voltar ao quarto',
    next: 'Próximo',
    room: 'Quarto em 3D com objetos que abrem os projetos',
    cats: ['Lili: miau!', 'Todinho: mrrr…'],
    footer: 'Quarto feito em three.js. O corredor a lápis é do Retrato Falado, e os carrinhos são do Caridle.',
  },
}

const en: Content = {
  title: 'Lucas Boroto, programmer',
  description: 'The room where Lucas Boroto makes apps and games: Casamy, Caridle, Retrato Falado and other projects.',
  hello: 'This is where I make apps and games.',
  intro: "I'm Lucas, a programmer in Taubaté, Brazil. Click an object to see the project, or drag to turn the room.",
  introTouch: "I'm Lucas, a programmer in Taubaté, Brazil. Tap an object to see the project.",
  nav: { projects: 'Projects', about: 'About', contact: 'Contact', lang: 'PT', langLabel: 'Mudar para português' },
  tags: { casamy: 'Casamy', caridle: 'Caridle', retrato: 'Retrato Falado', conty: 'Conty challenges', rpg: 'RPG portfolio', sobre: 'About me', contato: 'Contact' },
  projectsTitle: 'Projects',
  projects: {
    casamy: {
      name: 'Casamy',
      line: 'The app that lists what your new home still needs, room by room, with prices.',
      state: 'On the App Store and Google Play',
      stack: 'React Native, Supabase, Claude',
      body: [
        'You take a 3-minute quiz and get the list for your home: what is missing, what it costs and what to buy first. Family members open a link in the browser and reserve gifts, with nothing to install and no duplicates.',
        'Nia, the AI assistant, answers by looking at your list. She suggests changes, and nothing changes until you tap.',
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
      line: 'A browser game where your garage street-races on its own, even with the tab closed.',
      state: 'Open beta',
      stack: 'JavaScript, Node.js, Postgres',
      body: [
        'The cars race, earn money and level up without you. When you come back, you make offers on beaten rivals, complete the collection, trade with other players and enter ranked PvP.',
        'It started out as a pirate game. It became a racing game in November 2026 and kept the server and the formulas.',
      ],
      facts: [
        ['Started', 'November 2026'],
        ['Game', 'Canvas and JavaScript, no framework'],
        ['Backend', 'Node.js and Postgres, with live matches'],
        ['Garage', 'More than 200 pixel art vehicles'],
        ['Languages', 'Portuguese, English and Spanish'],
        ['Rating', 'Adults only (18+)'],
      ],
      links: [{ label: 'Play at caridle.app', href: 'https://caridle.app' }],
    },
    retrato: {
      name: 'Retrato Falado',
      line: 'First-person horror: a sheet of paper draws 1974 in pencil over what you see.',
      state: 'In development, working title',
      stack: 'Unreal Engine 5, C++, Blender',
      body: [
        'In 1974, in a small-town police station in Brazil, five people made up a killer to hide a crime. The mouth field was left blank. After that, he showed up.',
        'You are the detective who reopens the case in 1994. With the sheet raised, you can compare the drawing with the real place. But it blocks your view, and while you look, He walks.',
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
      line: 'Seven small APIs about creator campaigns, each with tests and its decisions written down.',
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
      line: 'The previous version of this site: a pixel art JRPG menu, still playable.',
      state: 'Live',
      stack: 'TypeScript, canvas, WebAudio',
      body: [
        'Every sprite is text in the code, where one letter is one pixel. Music and sounds are generated in the browser, with no audio files.',
        'It hides 8 secrets. Lili and Todinho are in there too.',
      ],
      facts: [
        ['Made in', 'October 2026'],
        ['Controls', 'Keyboard, mouse and touch'],
        ['Dependencies', 'None in the browser'],
      ],
      links: [
        { label: 'Play the old portfolio', href: '/rpg/' },
        { label: 'Code on GitHub', href: `${GITHUB}/LucasLangley.github.io` },
      ],
    },
  },
  repos: [
    { slug: 'views-bots', name: 'Views that do not look human', text: 'Tells whether a view curve looks like people and explains why. One signal alone never accuses anyone.' },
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
    carros: 'Eight Caridle vehicles, from an orange sports car to a flying saucer',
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
      "I've been a junior programmer at Hermanos TI, in Taubaté, since June 2025. After hours, I ship my own products.",
      'I started out in networking and security, at the Cisco Networking Academy. Today I do the whole path: the idea, the screens, the server and the store. I use AI every day to write code.',
      "I'm open to on-site, hybrid or remote jobs, based in Taubaté, Brazil.",
    ],
    usesTitle: 'What I use, and where',
    uses: [
      ['TypeScript', 'Casamy, Conty challenges and this site'],
      ['React Native', 'Casamy, on iOS and Android'],
      ['Next.js', 'casamy.com.br'],
      ['Supabase and Postgres', 'Casamy and Caridle'],
      ['Node.js', 'Caridle server, Conty challenges'],
      ['Claude API', 'Nia, the assistant in Casamy'],
      ['Unreal and C++', 'Retrato Falado'],
      ['three.js', 'This room'],
    ],
    pathTitle: 'Work and study',
    path: [
      ['2025, now', 'Junior programmer', 'Hermanos TI, Taubaté'],
      ['2025', 'Introduction to IoT', 'Cisco Networking Academy'],
      ['2024', 'CCNA: Introduction to Networks', 'Cisco, with letter of merit'],
      ['2024', 'Cybersecurity, Endpoint Security, Networking Basics and Python', 'Cisco Networking Academy'],
      ['School', 'SENAI Félix Guisard', 'Taubaté'],
    ],
  },
  contact: {
    title: 'Write to me',
    body: 'About a job, a project or a question on any of this work. The email comes straight to me.',
    copy: 'Copy email',
    copied: 'Email copied',
  },
  ui: {
    close: 'Back to the room',
    next: 'Next',
    room: '3D room with objects that open the projects',
    cats: ['Lili: meow!', 'Todinho: mrrr…'],
    footer: 'Room built in three.js. The pencil hallway is from Retrato Falado, and the toy cars are from Caridle.',
  },
}

export const CONTENT: Record<Lang, Content> = { pt, en }
