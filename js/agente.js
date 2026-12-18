// Consultora de estilo SIMULADA.
// Neste protótipo as respostas são roteirizadas a partir do resultado do quiz e de palavras-chave.
//
// >>> PONTO DE TROCA PELA IA REAL <<<
// Para usar uma LLM de verdade, substitua o corpo de `responder()` por uma chamada ao seu backend
// (nunca coloque a chave da API no navegador). O backend recebe { mensagem, perfil, historico },
// envia ao modelo com o prompt de sistema abaixo e devolve o mesmo formato: { texto, sugestoes, acao }.
// As "ações" (abrir_no_provador, gerar_briefing) são as ferramentas que o agente poderá chamar.

import { ESTILOS, COMPOSICOES, REGIOES } from './dados.js';

export const PROMPT_DE_SISTEMA = `Você é uma consultora de estilo de tatuagem, acolhedora e direta.
Explique o resultado do quiz, refine a ideia com perguntas curtas, sugira composição e região
com prós e contras, mostre referências e monte um briefing para o tatuador.
Limites: você não gera arte, não dá orientação médica e não promete resultado na pele.`;

const normalizar = (t) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

function tem(t, ...palavras) {
  return palavras.some((p) => t.includes(p));
}

export function boasVindas(perfil) {
  const est = ESTILOS[perfil.principal];
  return {
    texto: `Oi! Pelo seu quiz, seu perfil é **${perfil.perfil}**. ${est.descricao} Quer que eu explique por que esse estilo combinou com você, ou prefere já ver no corpo?`,
    sugestoes: ['Por que esse estilo?', 'Que composição você sugere?', 'Ver no corpo 3D', 'Montar briefing'],
  };
}

export function responder(mensagem, perfil) {
  const t = normalizar(mensagem);
  const est = ESTILOS[perfil.principal];
  const comp = COMPOSICOES[perfil.composicao];
  const reg = REGIOES[perfil.regiao];
  const sec = perfil.secundarios.map((s) => ESTILOS[s].curto).join(' e ');

  // trocar de estilo pelo nome
  // nomes mais longos primeiro, para "neo-tradicional" não ser lido como "tradicional"
  const porNome = Object.entries(ESTILOS).sort((a, b) => b[1].curto.length - a[1].curto.length);
  for (const [chave, e] of porNome) {
    if (t.includes(normalizar(e.curto)) && tem(t, 'mostra', 'ver', 'troca', 'quero', 'prefiro', 'testar')) {
      perfil.principal = chave;
      return {
        texto: `Combinado, troquei para **${e.nome}**. ${e.traços} Costuma funcionar em: ${e.combina}`,
        sugestoes: ['Ver no corpo 3D', 'Montar briefing'],
        acao: { tipo: 'abrir_no_provador', estilo: chave },
      };
    }
  }

  if (tem(t, 'por que', 'porque', 'combinou', 'explica')) {
    return {
      texto: `Suas respostas pesaram para ${est.curto}: ${est.traços.toLowerCase()} Em segundo plano apareceram ${sec}, que podem entrar como detalhe ou numa próxima peça.`,
      sugestoes: ['Que composição você sugere?', `Quero ver ${ESTILOS[perfil.secundarios[0]].curto}`, 'Ver no corpo 3D'],
    };
  }
  if (tem(t, 'composic', 'patchwork', 'fechamento', 'manga', 'montar as')) {
    return {
      texto: `Para você eu sugiro **${comp.nome}**: ${comp.descricao} No ${est.curto}, o que costuma funcionar é ${est.combina.toLowerCase()} Prós: coerência visual. Contras: pede planejamento com o tatuador desde a primeira peça.`,
      sugestoes: ['E a região?', 'Ver no corpo 3D', 'Montar briefing'],
    };
  }
  if (tem(t, 'regiao', 'onde', 'lugar', 'braco', 'costas', 'perna', 'peito')) {
    return {
      texto: `Você escolheu **${reg.nome}**. É uma boa área para ${est.curto}, porque dá espaço para a peça acompanhar o desenho do corpo. No provador você pode clicar em outras regiões para comparar.`,
      sugestoes: ['Ver no corpo 3D', 'Montar briefing'],
      acao: { tipo: 'abrir_no_provador' },
    };
  }
  if (tem(t, 'cor', 'preto', 'colorid')) {
    return {
      texto: `Em ${est.curto}, a escolha de cor muda bastante o resultado. Uma dica: em tons de pele mais escuros, o preto e as cores fortes aparecem melhor. Teste no provador mudando o tom de pele.`,
      sugestoes: ['Ver no corpo 3D'],
    };
  }
  if (tem(t, 'cuidad', 'cicatriz', 'pomada', 'saude', 'alergi', 'machuca')) {
    return {
      texto: 'Sobre cuidados e saúde, quem orienta é o seu tatuador e, se precisar, um médico. Eu posso ajudar com o estilo e com o pedido que você vai levar ao estúdio.',
      sugestoes: ['Montar briefing'],
    };
  }
  if (tem(t, 'provador', '3d', 'corpo', 'ver no')) {
    return {
      texto: 'Abrindo o provador com a arte de exemplo do seu estilo. Clique no corpo para mudar a posição.',
      acao: { tipo: 'abrir_no_provador' },
    };
  }
  if (tem(t, 'briefing', 'tatuador', 'pedido', 'resumo')) {
    return { texto: 'Pronto, montei o briefing para você levar ao tatuador:', acao: { tipo: 'gerar_briefing' }, sugestoes: ['Ver no corpo 3D'] };
  }
  if (tem(t, 'outra', 'referencia', 'exemplo')) {
    return {
      texto: 'Trouxe outra referência de exemplo do mesmo estilo. No app real, as referências vêm do portfólio de tatuadores que autorizaram o uso.',
      acao: { tipo: 'abrir_no_provador', novaVariacao: true },
    };
  }
  if (tem(t, 'oi', 'ola', 'bom dia', 'boa tarde', 'boa noite')) {
    return boasVindas(perfil);
  }
  return {
    texto: `Entendi. Para refinar a ideia de ${est.curto}, me conta: tem algum elemento que não pode faltar (um animal, uma flor, um símbolo)? Neste protótipo eu respondo a partir de um roteiro; na versão real, uma IA conversa livremente.`,
    sugestoes: ['Que composição você sugere?', 'Ver no corpo 3D', 'Montar briefing'],
  };
}

export function gerarBriefing(perfil, ajustes = {}) {
  const est = ESTILOS[ajustes.estilo || perfil.principal];
  return {
    estilo: est.nome,
    estilos_secundarios: perfil.secundarios.map((s) => ESTILOS[s].nome),
    composicao: COMPOSICOES[ajustes.composicao || perfil.composicao].nome,
    regiao: ajustes.regiaoTexto || REGIOES[ajustes.regiao || perfil.regiao].nome,
    tamanho: perfil.tamanho ? perfil.tamanho + (ajustes.tamanho ? ` (${ajustes.tamanho})` : '') : ajustes.tamanho || 'a definir com o tatuador',
    ...(ajustes.medidas ? { medidas_cliente: ajustes.medidas } : {}),
    ...(ajustes.arte ? { arte: ajustes.arte } : {}),
    ...(perfil.referencias ? { referencias: perfil.referencias } : {}),
    observacoes: 'Referência de exemplo gerada no protótipo; a arte final é criação do tatuador.',
  };
}
