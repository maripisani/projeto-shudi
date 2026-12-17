// Resumo da conversa com a consultora no ChatGPT.
// Fluxo: a pessoa conversa com o GPT da consultora, ele gera um resumo num formato fixo
// (veja INSTRUCOES-GPT.md) e exporta em PDF; aqui o protótipo lê esse PDF no próprio aparelho,
// tira as pistas de cada campo e soma com o quiz e as fotos.
//
// Nada sai do aparelho: o PDF é aberto com o pdf.js, que fica na pasta vendor/pdfjs.

import { lerPistas } from './conversa.js';

// >>> COLE AQUI O LINK DO GPT DA CONSULTORA <<<
// Enquanto estiver vazio, o botão "Conversar no ChatGPT" avisa que o link chega em breve.
export const LINK_CONSULTORA_GPT = '';

// Rótulos do resumo, do jeito que o GPT escreve (sem acento e minúsculo, para comparar).
// inverter: o campo lista o que a pessoa NÃO quer.
export const CAMPOS = [
  { chave: 'gosta', nome: 'Estilos que gosta', rotulos: ['estilos que gosta', 'estilos que a pessoa gosta', 'estilos que gosto', 'gosta'] },
  { chave: 'naogosta', nome: 'Estilos que não gosta', inverter: true, rotulos: ['estilos que nao gosta', 'estilos que a pessoa nao gosta', 'estilos que nao gosto', 'nao gosta', 'evitar'] },
  { chave: 'temas', nome: 'Temas e elementos', rotulos: ['temas e elementos', 'temas', 'elementos'] },
  { chave: 'cor', nome: 'Cor', rotulos: ['cor', 'cores'] },
  { chave: 'traco', nome: 'Traço', rotulos: ['traco'] },
  { chave: 'composicao', nome: 'Composição', rotulos: ['composicao'] },
  { chave: 'local', nome: 'Local do corpo', rotulos: ['local do corpo', 'local', 'regiao', 'regiao do corpo'] },
  { chave: 'tamanho', nome: 'Tamanho', rotulos: ['tamanho'] },
  { chave: 'referencias', nome: 'Referências', rotulos: ['referencias', 'referencia'] },
];

const VAZIO = ['nao definido', 'nao definida', 'indefinido', 'nenhum', 'nenhuma', 'nada', 'nao sei', 'nao informado', 'n a', '-'];

const semAcento = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// ---------- texto do PDF ----------
let pdfjs = null;
async function abrirPdfjs() {
  if (pdfjs) return pdfjs;
  pdfjs = await import(new URL('../vendor/pdfjs/pdf.min.mjs', import.meta.url).href);
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  return pdfjs;
}

export async function textoDoPdf(arquivo) {
  const lib = await abrirPdfjs();
  const dados = new Uint8Array(await arquivo.arrayBuffer());
  const doc = await lib.getDocument({ data: dados, isEvalSupported: false }).promise;
  let texto = '';
  const paginas = Math.min(doc.numPages, 30);
  for (let n = 1; n <= paginas; n++) {
    const pagina = await doc.getPage(n);
    const conteudo = await pagina.getTextContent();
    let fimAnterior = null;
    for (const item of conteudo.items) {
      if (!('str' in item)) continue;
      const x = item.transform[4];
      const altura = Math.abs(item.transform[3]) || 10;
      // alguns PDFs não trazem o espaço entre pedaços da mesma linha: põe um quando há vão
      if (fimAnterior !== null && x - fimAnterior > altura * 0.15 && !texto.endsWith(' ') && !texto.endsWith('\n')) texto += ' ';
      texto += item.str;
      fimAnterior = x + (item.width || 0);
      if (item.hasEOL) {
        texto += '\n';
        fimAnterior = null;
      }
    }
    texto += '\n';
  }
  await doc.destroy();
  return texto;
}

// ---------- leitura do resumo ----------
// Procura o ÚLTIMO bloco "RESUMO SHUDI" (se a pessoa imprimir a conversa inteira, vale o resumo final)
// e separa os campos "Rótulo: valor". Um valor pode continuar nas linhas de baixo.
// Quebra a linha antes de cada rótulo, para o caso de o texto vir todo numa linha só
// (texto colado no chat ou PDF sem quebras).
const TODOS_ROTULOS = CAMPOS.flatMap((c) => c.rotulos).sort((a, b) => b.length - a.length);
const RE_ROTULO = new RegExp(`(^|[^a-z])(${TODOS_ROTULOS.join('|')})\\s*:`, 'g');
function quebrarNosRotulos(texto) {
  const norm = [...texto].map((ch) => semAcento(ch)[0] || ch).join('');
  if (norm.length !== texto.length) return texto;
  const cortes = [];
  for (const m of norm.matchAll(RE_ROTULO)) cortes.push(m.index + m[1].length);
  let saida = '';
  let ini = 0;
  for (const c of cortes) {
    saida += texto.slice(ini, c) + '\n';
    ini = c;
  }
  return saida + texto.slice(ini);
}

export function lerResumo(texto) {
  let corpo = quebrarNosRotulos(texto.replace(/\r/g, ''));
  const i = semAcento(corpo).lastIndexOf('resumo shudi');
  const temTitulo = i >= 0;
  if (temTitulo) corpo = corpo.slice(i + 'resumo shudi'.length);

  const campos = [];
  let atual = null;
  for (const linhaBruta of corpo.split('\n')) {
    const linha = linhaBruta.replace(/^[\s\-•*·]+/, '').trim();
    if (!linha) continue;
    const dois = linha.indexOf(':');
    const rotulo = dois > 0 ? semAcento(linha.slice(0, dois)).replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim() : '';
    const campo = rotulo && CAMPOS.find((c) => c.rotulos.includes(rotulo));
    if (campo) {
      atual = { ...campo, valor: linha.slice(dois + 1).trim() };
      campos.push(atual);
    } else if (atual) {
      atual.valor += ' ' + linha;
    }
  }
  // limpa as dicas entre parênteses que o GPT às vezes copia do formato
  for (const c of campos) c.valor = c.valor.replace(/\s+/g, ' ').trim();
  const preenchidos = campos.filter((c) => c.valor && !VAZIO.includes(semAcento(c.valor).replace(/[.!]/g, '').trim()));
  return { temTitulo, campos: preenchidos, formatoCombinado: campos.length >= 3 };
}

// Junta as pistas de cada campo. Sem o formato combinado, lê o texto inteiro como fallback.
export function pistasDoResumo(texto) {
  const r = lerResumo(texto);
  if (r.formatoCombinado) {
    const itens = r.campos.map((c) => ({ campo: c, achadas: lerPistas(c.valor) }));
    return { ...r, itens };
  }
  const frases = texto.split(/[\n.!?]+/).filter((f) => f.trim());
  return { ...r, itens: [{ campo: { chave: 'texto', nome: 'Texto do PDF', valor: '' }, achadas: frases.flatMap((f) => lerPistas(f)) }] };
}

// Para colar o texto do resumo no chat em vez de mandar o PDF.
export function pareceResumo(texto) {
  const t = semAcento(texto);
  if (t.includes('resumo shudi')) return true;
  return lerResumo(texto).formatoCombinado;
}
