// Conversa livre SIMULADA: a pessoa escreve do jeito dela e o protótipo procura palavras e gostos
// para sugerir estilo, composição e região, sem passar pelo quiz.
//
// >>> PONTO DE TROCA PELA IA REAL (MVP) <<<
// No app real, `conversar()` vira uma chamada ao seu backend com uma LLM, que devolve o mesmo
// formato { texto, sugestoes, perfil? }. Aqui tudo roda no navegador, por palavras-chave.

import { ESTILOS, COMPOSICOES, REGIOES } from './dados.js';

const normalizar = (t) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ');

const NEGACOES = ['nao', 'sem', 'odeio', 'nada', 'nunca', 'detesto', 'evito', 'menos'];

// Cada pista: palavras (início de palavra; frases com espaço), o tema que ela responde,
// o que a consultora diz ter entendido e os pontos por estilo, composição (c) e região (r).
const PISTAS = [
  // cor
  { p: ['colorid', 'vibrante', 'cores fortes', 'muita cor', 'cor chapada', 'cor viva'], tema: 'cor', diz: 'cor forte', e: { tradicional: 3, neotradicional: 3, aquarela: 1, blackwork: -2, tribal: -2, cybertribal: -1 } },
  { p: ['cor', 'cores'], geral: true, tema: 'cor', diz: 'cor', e: { tradicional: 1, neotradicional: 1, aquarela: 1, blackwork: -1 } },
  { p: ['aquarela', 'pastel', 'cor suave', 'manchas', 'respingo', 'pintura', 'cores suaves'], tema: 'cor', diz: 'cor suave, tipo pintura', e: { aquarela: 5, fineline: 1, blackwork: -2 } },
  { p: ['preto', 'preta', 'escuro', 'escura', 'dark', 'black'], geral: true, tema: 'cor', diz: 'preto', e: { blackwork: 2, tribal: 1, cybertribal: 1, geometrico: 1, aquarela: -2 } },
  { p: ['cinza', 'sombra', 'sombreado'], tema: 'cor', diz: 'preto e cinza com sombra', e: { ornamental: 1, geometrico: 1, fineline: 1, aquarela: -1 } },
  // traço
  { p: ['fino', 'fina', 'finos', 'finas', 'delicad', 'fine line', 'fineline', 'sutil', 'leve', 'traco suave'], tema: 'traco', diz: 'traço fino e delicado', adj: 'de traço delicado', e: { fineline: 4, minimalista: 2, ornamental: 1 } },
  { p: ['grosso', 'grossa', 'marcad', 'marcante', 'traco forte', 'linha forte', 'contorno', 'chapad'], tema: 'traco', diz: 'traço forte', adj: 'de traço forte', e: { tradicional: 3, neotradicional: 2, tribal: 1, blackwork: 1 } },
  { p: ['ponto', 'pontilh', 'dotwork', 'padro', 'padrao'], tema: 'traco', diz: 'pontos e padrões', adj: 'de pontos e padrões', e: { geometrico: 4, ornamental: 2 } },
  { p: ['preenchid', 'solido', 'bloco', 'tudo preto', 'contraste'], tema: 'traco', diz: 'áreas preenchidas e contraste', adj: 'de alto contraste', e: { blackwork: 4, tribal: 1 } },
  // estética e referências
  { senao: ['neo tradicional', 'neotradicional'], p: ['old school', 'tradicional', 'classic', 'retro', 'flash', 'marinheir', 'pin up', 'ancora', 'andorinha'], tema: 'visual', diz: 'pegada clássica old school', e: { tradicional: 5, neotradicional: 1 } },
  { p: ['neo trad', 'neotrad', 'neo tradicional'], tema: 'visual', diz: 'neo-tradicional', e: { neotradicional: 6 } },
  { p: ['tribal', 'maori', 'polines', 'indigena', 'grafismo', 'ancestral'], tema: 'visual', diz: 'grafismo tribal', e: { tribal: 5, cybertribal: 2, blackwork: 1 } },
  { p: ['cyber', 'neotribal', 'neo tribal', 'futur', 'digital', 'afiad', 'pontiagud', 'espinh', 'y2k', 'sigil', 'cromad', 'tecnolog'], tema: 'visual', diz: 'visual afiado e futurista', e: { cybertribal: 5, tribal: 1, blackwork: 1 } },
  { p: ['geometr', 'mandala', 'simetri', 'triangul', 'hexagon', 'sagrad', 'linhas retas'], tema: 'visual', diz: 'geometria e simetria', e: { geometrico: 5, ornamental: 1 } },
  { p: ['renda', 'joia', 'filigran', 'ornament', 'pingente', 'barroc', 'arabesc', 'elegante'], tema: 'visual', diz: 'ornamentos tipo renda e joia', e: { ornamental: 5, geometrico: 1, fineline: 1 } },
  { p: ['minimal', 'simples', 'discret', 'clean', 'pouca coisa', 'poucos elementos', 'menos e mais'], tema: 'visual', diz: 'algo simples e discreto', e: { minimalista: 5, fineline: 2 } },
  { p: ['blackwork', 'black work', 'cover up', 'cobrir', 'cobertura'], tema: 'visual', diz: 'blackwork', e: { blackwork: 5 } },
  { p: ['detalh', 'realist', 'volume', 'riqueza'], tema: 'visual', diz: 'bastante detalhe', e: { neotradicional: 3, ornamental: 1, minimalista: -2 } },
  { p: ['botanic', 'flor', 'flores', 'folha', 'ramo', 'planta', 'galho'], tema: 'visual', diz: 'elementos botânicos', elemento: 'flores e plantas', e: { fineline: 2, ornamental: 1, aquarela: 1, neotradicional: 1 } },
  { p: ['caveira', 'cranio', 'adaga', 'punhal', 'rosa vermelha', 'coracao', 'pantera', 'tigre', 'aguia'], tema: 'visual', diz: 'símbolos clássicos', elemento: 'símbolos clássicos', e: { tradicional: 3, neotradicional: 2 } },
  { p: ['borboleta', 'passaro', 'beija flor', 'lua', 'estrela', 'sol'], tema: 'visual', diz: 'elementos delicados da natureza', elemento: 'natureza (lua, sol, aves, borboletas)', e: { fineline: 2, minimalista: 1, aquarela: 1 } },
  { p: ['lobo', 'leao', 'raposa', 'gato', 'cobra', 'serpente', 'dragao', 'animal', 'bicho'], tema: 'visual', diz: 'um animal como tema', elemento: 'animal', e: { neotradicional: 3, tradicional: 1, blackwork: 1 } },
  // composição e tamanho
  { p: ['patchwork', 'varias', 'colecao', 'aos poucos', 'pequenas', 'adesivo', 'sticker'], tema: 'composicao', diz: 'várias peças que vão se somando', c: { patchwork: 4 }, e: { tradicional: 1, minimalista: 1 } },
  { senao: ['meia manga', 'meio braco'], p: ['fechamento', 'fechar o braco', 'braco fechado', 'manga', 'sleeve', 'braco inteiro'], tema: 'composicao', diz: 'fechar o braço', c: { manga: 5 }, r: { braco: 3 }, e: { blackwork: 1, neotradicional: 1, tribal: 1 } },
  { p: ['meia manga', 'meio braco', 'so o antebraco'], tema: 'composicao', diz: 'meia manga', c: { meiamanga: 6, manga: -3 }, r: { antebraco: 3 } },
  { p: ['uma so', 'unica', 'uma peca', 'primeira', 'uma tattoo'], tema: 'composicao', diz: 'uma peça só', c: { unica: 4 }, e: { minimalista: 1 } },
  { p: ['grande', 'enorme', 'gigante', 'impacto'], tema: 'composicao', diz: 'algo grande', c: { unica: 1, manga: 1 }, e: { blackwork: 1, neotradicional: 1, minimalista: -2 } },
  { p: ['pequen', 'mini', 'pequenininha'], tema: 'composicao', diz: 'algo pequeno', c: { unica: 1, patchwork: 1 }, e: { minimalista: 2, fineline: 2, blackwork: -1 } },
  { p: ['projeto', 'etapas', 'longo prazo', 'crescer'], tema: 'composicao', diz: 'um projeto em etapas', c: { etapas: 4 } },
  // região
  { p: ['antebraco', 'pulso'], tema: 'regiao', diz: 'antebraço', r: { antebraco: 5 } },
  { p: ['braco', 'biceps'], tema: 'regiao', diz: 'braço', r: { braco: 4 } },
  { p: ['ombro'], tema: 'regiao', diz: 'ombro', r: { ombro: 5 } },
  { p: ['costas', 'coluna', 'nuca'], tema: 'regiao', diz: 'costas', r: { costas: 5 }, e: { cybertribal: 1, ornamental: 1 } },
  { p: ['peito', 'esterno', 'costela'], tema: 'regiao', diz: 'peito', r: { peito: 5 } },
  { p: ['coxa', 'quadril'], tema: 'regiao', diz: 'coxa', r: { coxa: 5 } },
  { p: ['perna', 'panturrilha', 'canela', 'tornozelo'], tema: 'regiao', diz: 'perna', r: { panturrilha: 5 } },
];

const PERGUNTAS = {
  visual: 'Para começar: o que te atrai numa tatuagem? Pode falar de temas, de referências ou de alguém cujo trabalho você curte.',
  cor: 'E a cor: você se vê mais com preto, com preto e cinza, com cor forte ou com cor suave, tipo aquarela?',
  traco: 'Que tipo de traço te agrada: fino e delicado, forte e marcado, pontos e padrões, ou áreas bem preenchidas?',
  composicao: 'Você pensa numa peça só, em várias que vão se somando ou em fechar uma área grande, como o braço?',
  regiao: 'Já tem ideia de onde no corpo? Antebraço, braço, ombro, costas, peito, coxa ou perna.',
};
export const NA = { antebraco: 'no', braco: 'no', ombro: 'no', costas: 'nas', peito: 'no', coxa: 'na', panturrilha: 'na' };
const ORDEM = ['visual', 'cor', 'traco', 'composicao', 'regiao'];

export function novaConversa() {
  return { e: Object.fromEntries(Object.keys(ESTILOS).map((k) => [k, 0])), c: {}, r: {}, temas: new Set(), entendi: [], elementos: new Set(), adj: '', mensagens: 0, sugeriu: false };
}

export function abertura() {
  return {
    texto: 'Oi! Me conta do seu jeito que tatuagem você imagina. Não precisa saber o nome do estilo: fala de temas, cores, tamanho, do que você gosta e do que não gosta.',
    sugestoes: ['Gosto de coisas delicadas, com flores', 'Quero algo preto e marcante', 'Não sei por onde começar'],
  };
}

function somar(alvo, pesos = {}, fator = 1) {
  for (const [k, v] of Object.entries(pesos)) alvo[k] = (alvo[k] || 0) + v * fator;
}

// Encontra as pistas numa frase e devolve [{ pista, negada }]
export function lerPistas(texto) {
  const t = ' ' + normalizar(texto).replace(/\s+/g, ' ').trim() + ' ';
  const palavras = t.trim().split(' ');
  const achadas = [];
  for (const pista of PISTAS) {
    let melhor = null;
    for (const p of pista.p) {
      // palavras curtas valem só inteiras ("sol" não pode achar "sólido")
      const i = t.indexOf(' ' + p + (p.length <= 4 ? ' ' : ''));
      if (i < 0) continue;
      // índice da palavra onde a pista começa, para olhar as 3 palavras antes
      const antes = t.slice(0, i).trim();
      const n = antes ? antes.split(' ').length : 0;
      const janela = palavras.slice(Math.max(0, n - 3), n);
      const negada = janela.some((w) => NEGACOES.includes(w));
      if (!melhor || (melhor.negada && !negada)) melhor = { pista, negada };
    }
    if (melhor && pista.senao && pista.senao.some((x) => t.includes(' ' + x))) melhor = null;
    if (melhor) achadas.push(melhor);
  }
  // uma pista genérica ("cor", "preto") sai quando outra mais específica do mesmo tema apareceu
  return achadas.filter((a) => !a.pista.geral || !achadas.some((b) => b !== a && !b.pista.geral && b.pista.tema === a.pista.tema && !b.negada));
}

function ordenar(obj) {
  return Object.entries(obj).sort((a, b) => b[1] - a[1]);
}

export function perfilDaConversa(est) {
  const estilos = ordenar(est.e);
  const principal = estilos[0][0];
  const secundarios = [estilos[1][0], estilos[2][0]];
  const comp = ordenar(est.c).filter(([, v]) => v > 0);
  const reg = ordenar(est.r).filter(([, v]) => v > 0);
  let composicao = comp.length ? comp[0][0] : 'unica';
  let regiao = reg.length ? reg[0][0] : composicao === 'manga' || composicao === 'meiamanga' ? 'braco' : 'antebraco';
  if ((composicao === 'manga' || composicao === 'meiamanga') && !['braco', 'antebraco', 'ombro'].includes(regiao)) composicao = 'unica';
  const max = Math.max(...estilos.map(([, v]) => v), 1);
  const afinidade = Object.fromEntries(estilos.map(([k, v]) => [k, Math.max(0, Math.round((v / max) * 100))]));
  const perfil = `${ESTILOS[principal].curto} ${est.adj}`.trim();
  return { principal, secundarios, composicao, regiao, perfil, afinidade, origem: 'conversa', elementos: [...est.elementos], tamanho: est.tamanho || '', referencias: est.referencias || '' };
}

function lista(itens) {
  if (itens.length <= 1) return itens.join('');
  return itens.slice(0, -1).join(', ') + ' e ' + itens[itens.length - 1];
}

// Soma as pistas achadas no estado e devolve as frases do que foi entendido.
// peso multiplica os pontos (o resumo do ChatGPT vale um pouco mais que uma frase solta);
// inverter trata tudo como "não gosto" (campo de estilos que a pessoa não quer).
export function somarPistas(est, achadas, { peso = 1, inverter = false } = {}) {
  const novas = [];
  for (const { pista, negada: n } of achadas) {
    const negada = inverter ? !n : n;
    const f = (negada ? -0.7 : 1) * peso;
    somar(est.e, pista.e, f);
    if (!negada) {
      somar(est.c, pista.c, peso);
      somar(est.r, pista.r, peso);
      if (pista.adj) est.adj = pista.adj;
      if (pista.elemento) est.elementos.add(pista.elemento);
    }
    est.temas.add(pista.tema);
    const frase = (negada ? 'sem ' : '') + pista.diz;
    if (!est.entendi.includes(frase)) est.entendi.push(frase);
    novas.push(frase);
  }
  return novas;
}

export function sugestao(est) {
  const p = perfilDaConversa(est);
  const e = ESTILOS[p.principal];
  const sec = p.secundarios.map((s) => ESTILOS[s].curto).join(' e ');
  est.sugeriu = true;
  return {
    texto: `Pelo que você me contou (${lista(est.entendi.slice(-5))}), o estilo que mais combina é **${e.nome}**. ${e.traços} Em segundo plano aparecem ${sec}. Para a composição eu iria em **${COMPOSICOES[p.composicao].nome.toLowerCase()}**, ${NA[p.regiao]} **${REGIOES[p.regiao].nome.toLowerCase()}**.`,
    sugestoes: ['Ver no corpo 3D', 'Ver meu resultado completo', 'Por que esse estilo?', 'Recomeçar a conversa'],
    perfil: p,
  };
}

// Recebe a mensagem e o estado da conversa; devolve { texto, sugestoes, perfil?, acao? }
export function conversar(mensagem, est) {
  const t = normalizar(mensagem);
  const temAlgum = (...ps) => ps.some((p) => t.includes(p));

  if (temAlgum('recomec', 'comecar de novo', 'reiniciar')) return { acao: 'recomecar' };
  if (est.sugeriu && temAlgum('corpo 3d', 'provador', 'ver no corpo')) return { acao: 'provador', perfil: perfilDaConversa(est) };
  if (est.sugeriu && temAlgum('resultado completo', 'meu resultado')) return { acao: 'resultado', perfil: perfilDaConversa(est) };
  if (est.sugeriu && temAlgum('por que', 'porque')) {
    const p = perfilDaConversa(est);
    const fortes = ordenar(est.e).slice(0, 3).map(([k]) => ESTILOS[k].curto);
    return {
      texto: `Cada coisa que você disse soma pontos para alguns estilos e tira de outros. Com ${lista(est.entendi)}, quem somou mais foi ${lista(fortes)}, nessa ordem. Se algo não bate, me conta o que você não curte e eu refaço a conta.`,
      sugestoes: ['Ver no corpo 3D', 'Ver meu resultado completo'],
      perfil: p,
    };
  }
  if (temAlgum('nao sei', 'sei la', 'nao faco ideia') && !lerPistas(mensagem).length) {
    const falta = ORDEM.find((k) => !est.temas.has(k)) || 'visual';
    return { texto: `Tudo bem, vamos por partes. ${PERGUNTAS[falta]}`, sugestoes: [] };
  }

  est.mensagens += 1;
  const novas = somarPistas(est, lerPistas(mensagem));

  const pediuResposta = temAlgum('qual estilo', 'qual e o meu', 'me fala', 'me diz', 'sugere', 'sugestao', 'recomenda', 'resultado');
  const informativo = est.entendi.length >= 4 && est.temas.size >= 3;
  if ((pediuResposta && est.entendi.length) || (informativo && !est.sugeriu) || (est.sugeriu && novas.length) || (est.mensagens >= 5 && est.entendi.length)) {
    const s = sugestao(est);
    if (novas.length) s.texto = `Anotei: ${lista(novas)}. ` + s.texto;
    return s;
  }

  const falta = ORDEM.find((k) => !est.temas.has(k));
  if (!novas.length) {
    return {
      texto: `Não peguei nenhuma pista de estilo nessa. ${PERGUNTAS[falta || 'visual']}`,
      sugestoes: falta === 'cor' ? ['Só preto', 'Preto e cinza', 'Colorido', 'Cor suave'] : [],
    };
  }
  const prox = falta ? PERGUNTAS[falta] : 'Quer me contar mais alguma coisa, ou já te digo o estilo?';
  const chips = {
    cor: ['Só preto', 'Preto e cinza', 'Colorido', 'Cor suave'],
    traco: ['Traço fino', 'Traço forte', 'Pontos e padrões', 'Bem preenchido'],
    composicao: ['Uma peça só', 'Várias aos poucos', 'Fechar o braço'],
    regiao: ['Antebraço', 'Costas', 'Perna'],
  }[falta] || ['Qual estilo combina comigo?'];
  const lista2 = [...new Set([...chips, ...(est.entendi.length >= 2 ? ['Qual estilo combina comigo?'] : [])])];
  return { texto: `Anotei: ${lista(novas)}. ${prox}`, sugestoes: lista2.slice(0, 5) };
}
