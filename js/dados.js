// Dados do protótipo: estilos, composições, regiões e perguntas do quiz.
// Tudo fica aqui, separado do código, para poder ajustar os pesos sem mexer na lógica.

export const ESTILOS = {
  tradicional: {
    nome: 'Tradicional (old school)',
    curto: 'Tradicional',
    traços: 'Contorno grosso, paleta limitada e símbolos clássicos.',
    combina: 'Patchwork e flashes avulsos.',
    descricao:
      'Peças de leitura rápida, que envelhecem bem na pele e convivem fácil umas com as outras. Bom para quem gosta de símbolos clássicos e cor chapada.',
  },
  neotradicional: {
    nome: 'Neo-tradicional',
    curto: 'Neo-tradicional',
    traços: 'Contorno marcado, mais detalhe, cor rica e ornamentos.',
    combina: 'Peça única ou fechamento.',
    descricao:
      'Herda a força do tradicional, mas com mais detalhe, volume e paletas ricas. Bom para quem quer uma peça marcante com personalidade.',
  },
  fineline: {
    nome: 'Fine line',
    curto: 'Fine line',
    traços: 'Linhas finas, delicadas e pouca sombra.',
    combina: 'Peças pequenas e patchwork delicado.',
    descricao:
      'Traço leve e elegante, ótimo para peças discretas e detalhes botânicos. Pede um tatuador especialista em linha fina.',
  },
  blackwork: {
    nome: 'Blackwork',
    curto: 'Blackwork',
    traços: 'Grandes áreas pretas e alto contraste.',
    combina: 'Fechamento e cover-up.',
    descricao:
      'Contraste máximo e presença forte. Muito usado para fechar áreas grandes e cobrir tatuagens antigas.',
  },
  tribal: {
    nome: 'Tribal',
    curto: 'Tribal',
    traços: 'Grafismos pretos com significado cultural.',
    combina: 'Fechamento que segue a anatomia.',
    descricao:
      'Grafismos que acompanham o corpo. Estilos de origem cultural (polinésio, maori e outros) têm significado próprio: vale procurar um artista especializado.',
  },
  cybertribal: {
    nome: 'Cybertribal / neo-tribal',
    curto: 'Cybertribal',
    traços: 'Formas afiadas e fluidas, estética digital.',
    combina: 'Peças que acompanham músculo e coluna.',
    descricao:
      'Releitura contemporânea do tribal, com pontas afiadas, simetria e cara de interface digital. Fica forte seguindo o desenho dos músculos.',
  },
  geometrico: {
    nome: 'Geométrico e pontilhismo',
    curto: 'Geométrico',
    traços: 'Simetria, padrões e dotwork.',
    combina: 'Mandalas, faixas e fechamento.',
    descricao:
      'Padrões precisos e pontilhismo para dar sombra. Funciona bem em áreas simétricas como antebraço, coluna e joelho.',
  },
  aquarela: {
    nome: 'Aquarela',
    curto: 'Aquarela',
    traços: 'Manchas de cor e pouco contorno.',
    combina: 'Peça única.',
    descricao:
      'Cor solta e transparente, como pintura em papel. Vale combinar com algum contorno para a peça durar mais nítida.',
  },
  ornamental: {
    nome: 'Ornamental',
    curto: 'Ornamental',
    traços: 'Padrões decorativos inspirados em joias e arquitetura.',
    combina: 'Faixas, coluna e mãos.',
    descricao:
      'Rendas, pingentes e filigranas que valorizam a forma do corpo. Elegante e muito versátil.',
  },
  minimalista: {
    nome: 'Minimalista',
    curto: 'Minimalista',
    traços: 'Poucos elementos e muito espaço vazio.',
    combina: 'Patchwork e peças pequenas.',
    descricao:
      'Menos é mais: símbolos simples, traço limpo e discrição. Ótimo para a primeira tatuagem.',
  },
};

export const COMPOSICOES = {
  unica: { nome: 'Peça única', descricao: 'Uma tatuagem que se basta, pensada para a região escolhida.' },
  patchwork: { nome: 'Patchwork', descricao: 'Peças independentes que convivem lado a lado e vão sendo somadas com o tempo.' },
  manga: { nome: 'Fechamento de braço', descricao: 'Projeto único que cobre o braço inteiro, com um fundo que une as partes.' },
  meiamanga: { nome: 'Meia manga', descricao: 'Fechamento só do antebraço ou só do braço, com fundo unificador.' },
  etapas: { nome: 'Projeto em etapas', descricao: 'Um plano de longo prazo que começa pequeno e cresce de forma organizada.' },
};

export const REGIOES = {
  antebraco: { nome: 'Antebraço' },
  braco: { nome: 'Braço' },
  ombro: { nome: 'Ombro' },
  costas: { nome: 'Costas' },
  peito: { nome: 'Peito' },
  coxa: { nome: 'Coxa' },
  panturrilha: { nome: 'Panturrilha' },
};

// Cada opção soma pontos em estilos (e) e, quando faz sentido, em composições (c) e regiões (r).
// Valores negativos penalizam. "arte" mostra uma miniatura daquele estilo no botão.
export const PERGUNTAS = [
  {
    id: 'visual',
    titulo: 'Qual dessas imagens chama mais sua atenção?',
    tipo: 'imagens',
    opcoes: [
      { texto: 'Grafismo afiado', arte: 'cybertribal', e: { cybertribal: 3, tribal: 2, blackwork: 1 } },
      { texto: 'Linha delicada', arte: 'fineline', e: { fineline: 3, minimalista: 1 } },
      { texto: 'Cor e contorno', arte: 'tradicional', e: { tradicional: 3, neotradicional: 2 } },
      { texto: 'Mandala pontilhada', arte: 'geometrico', e: { geometrico: 3, ornamental: 1 } },
      { texto: 'Traço mínimo', arte: 'minimalista', e: { minimalista: 4, fineline: 1 } },
      { texto: 'Renda e joia', arte: 'ornamental', e: { ornamental: 4, geometrico: 1 } },
    ],
  },
  {
    id: 'cor',
    titulo: 'Preto ou cor?',
    opcoes: [
      { texto: 'Só preto, bem marcado', e: { blackwork: 3, tribal: 2, cybertribal: 2, geometrico: 1, aquarela: -3 } },
      { texto: 'Preto e cinza, com sombra', e: { fineline: 1, geometrico: 1, ornamental: 2, minimalista: 1, aquarela: -2 } },
      { texto: 'Colorido e vibrante', e: { tradicional: 3, neotradicional: 3, aquarela: 2, blackwork: -3, tribal: -2 } },
      { texto: 'Cor suave, quase aquarela', e: { aquarela: 4, fineline: 1, blackwork: -3, tradicional: -1 } },
    ],
  },
  {
    id: 'traco',
    titulo: 'Que tipo de traço você prefere?',
    opcoes: [
      { texto: 'Fino e delicado', e: { fineline: 3, minimalista: 2, ornamental: 1 } },
      { texto: 'Forte e grosso', e: { tradicional: 3, neotradicional: 2, tribal: 1 } },
      { texto: 'Pouco ou nenhum contorno', e: { aquarela: 3, blackwork: 2 } },
      { texto: 'Pontos e padrões', e: { geometrico: 3, ornamental: 2 } },
    ],
  },
  {
    id: 'formas',
    titulo: 'Quais formas têm mais a sua cara?',
    opcoes: [
      { texto: 'Orgânicas e fluidas', e: { aquarela: 2, fineline: 2, tribal: 1, neotradicional: 1 } },
      { texto: 'Geométricas e simétricas', e: { geometrico: 3, ornamental: 2, minimalista: 2 } },
      { texto: 'Pontiagudas e agressivas', e: { cybertribal: 3, tribal: 2, blackwork: 1 } },
      { texto: 'Clássicas: rosas, andorinhas, âncoras', e: { tradicional: 3, neotradicional: 2 } },
    ],
  },
  {
    id: 'tema',
    titulo: 'O que essa tatuagem deve representar?',
    opcoes: [
      { texto: 'Natureza', e: { fineline: 2, aquarela: 2, neotradicional: 1 } },
      { texto: 'Espiritualidade e cultura', e: { tribal: 2, geometrico: 2, ornamental: 2 } },
      { texto: 'Cultura pop e mundo digital', e: { cybertribal: 3, neotradicional: 1 } },
      { texto: 'Homenagem a alguém', e: { fineline: 2, tradicional: 1, minimalista: 1 } },
      { texto: 'Nada específico, é estética', e: { blackwork: 2, minimalista: 2, ornamental: 1 } },
    ],
  },
  {
    id: 'regiao',
    titulo: 'Onde você imagina a tatuagem?',
    opcoes: [
      { texto: 'Antebraço', r: { antebraco: 4 }, e: {} },
      { texto: 'Braço ou ombro', r: { braco: 3, ombro: 2 }, e: { tribal: 1 } },
      { texto: 'Costas', r: { costas: 4 }, e: { ornamental: 1, cybertribal: 1 } },
      { texto: 'Peito', r: { peito: 4 }, e: { ornamental: 1, neotradicional: 1 } },
      { texto: 'Perna', r: { coxa: 2, panturrilha: 3 }, e: {} },
    ],
  },
  {
    id: 'tamanho',
    titulo: 'De que tamanho?',
    opcoes: [
      { texto: 'Pequena, cabe na palma da mão', e: { minimalista: 3, fineline: 1, blackwork: -1 }, c: { unica: 1, patchwork: 2, manga: -4, meiamanga: -3 } },
      { texto: 'Média', e: { tradicional: 1, neotradicional: 1, aquarela: 1 }, c: { unica: 2, patchwork: 1 } },
      { texto: 'Grande', e: { neotradicional: 1, blackwork: 1, tribal: 1, minimalista: -2 }, c: { unica: 2, meiamanga: 2 } },
      { texto: 'Quero cobrir uma área inteira', e: { blackwork: 2, tribal: 2, geometrico: 1, minimalista: -3, fineline: -1 }, c: { manga: 4, meiamanga: 2 } },
    ],
  },
  {
    id: 'composicao',
    titulo: 'Como você quer montar suas tatuagens?',
    opcoes: [
      { texto: 'Uma peça só, bem resolvida', e: {}, c: { unica: 3 } },
      { texto: 'Ir somando peças avulsas', e: { tradicional: 1, minimalista: 1, fineline: 1 }, c: { patchwork: 4 } },
      { texto: 'Um projeto fechado, tudo conversando', e: { tribal: 1, blackwork: 1, geometrico: 1 }, c: { manga: 3, meiamanga: 2 } },
      { texto: 'Começar pequeno e crescer aos poucos', e: {}, c: { etapas: 4, patchwork: 1 } },
    ],
  },
  {
    id: 'existentes',
    titulo: 'Você já tem tatuagens na região escolhida?',
    opcoes: [
      { texto: 'Não, a área está livre', e: {} },
      { texto: 'Sim, e quero combinar com elas', e: {}, c: { patchwork: 2, etapas: 1 } },
      { texto: 'Sim, e quero cobrir uma delas', e: { blackwork: 4, neotradicional: 1, fineline: -3, minimalista: -3, aquarela: -2 } },
    ],
  },
];

// Adjetivo usado no nome do perfil, conforme a resposta sobre traço.
export const ADJETIVO_TRACO = {
  0: 'de traço delicado',
  1: 'de traço forte',
  2: 'sem contorno',
  3: 'de pontos e padrões',
};
