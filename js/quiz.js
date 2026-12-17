// Lógica de pontuação do quiz (sem interface), separada para ficar fácil de testar e ajustar.
import { ESTILOS, COMPOSICOES, REGIOES, PERGUNTAS, ADJETIVO_TRACO } from './dados.js';

function zerar(obj) {
  return Object.fromEntries(Object.keys(obj).map((k) => [k, 0]));
}

function somar(alvo, pesos = {}) {
  for (const [k, v] of Object.entries(pesos)) if (k in alvo) alvo[k] += v;
}

function ordenar(pontos) {
  return Object.entries(pontos).sort((a, b) => b[1] - a[1]);
}

// respostas: objeto { idDaPergunta: indiceDaOpcao }
export function calcularPontos(respostas, desempate = null) {
  const e = zerar(ESTILOS);
  const c = zerar(COMPOSICOES);
  const r = zerar(REGIOES);
  for (const p of PERGUNTAS) {
    const i = respostas[p.id];
    if (i === undefined) continue;
    const op = p.opcoes[i];
    somar(e, op.e);
    somar(c, op.c);
    somar(r, op.r);
  }
  if (desempate) e[desempate] += 2;
  return { e, c, r };
}

// Empate quando os dois primeiros estilos ficam com a mesma pontuação.
export function precisaDesempate(respostas) {
  const [a, b] = ordenar(calcularPontos(respostas).e);
  return a[1] === b[1] ? [a[0], b[0]] : null;
}

export function resultado(respostas, desempate = null) {
  const { e, c, r } = calcularPontos(respostas, desempate);
  const estilos = ordenar(e);
  const principal = estilos[0][0];
  const secundarios = [estilos[1][0], estilos[2][0]];
  let composicao = ordenar(c)[0][0];
  let regiao = ordenar(r)[0][0];
  if (c[composicao] === 0) composicao = 'unica';
  if (r[regiao] === 0) regiao = 'antebraco';
  // fechamento de braço só faz sentido em braço ou antebraço
  if ((composicao === 'manga' || composicao === 'meiamanga') && !['braco', 'antebraco', 'ombro'].includes(regiao)) {
    composicao = 'unica';
  }
  const adj = ADJETIVO_TRACO[respostas.traco] || '';
  const perfil = `${ESTILOS[principal].curto} ${adj}`.trim();
  // porcentagem de afinidade, só para mostrar ao usuário
  const max = Math.max(...estilos.map(([, v]) => v), 1);
  const afinidade = Object.fromEntries(estilos.map(([k, v]) => [k, Math.max(0, Math.round((v / max) * 100))]));
  return { principal, secundarios, composicao, regiao, perfil, afinidade };
}
