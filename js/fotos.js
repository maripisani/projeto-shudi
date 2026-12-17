// Leitura de estilos a partir de fotos de tatuagens que a pessoa curte.
// Tudo roda no aparelho da pessoa: as fotos não são enviadas a nenhum servidor.
//
// Dois níveis:
// 1. leituraRapida(): olha cores, quanto é preenchido de preto e a espessura dos traços (instantânea).
// 2. IA no navegador: modelo de visão MobileCLIP (Apple, via Transformers.js), baixado do Hugging Face
//    só quando a pessoa pede, e guardado no cache do navegador para as próximas vezes.
//    Compara cada foto com descrições de cada estilo ("zero-shot"); não foi treinado com tatuagens,
//    então acerta estilos bem marcados e confunde os parecidos.

import { ESTILOS } from './dados.js';

export const MODELO_IA = 'Xenova/mobileclip_s0';
// Transformers.js (Apache 2.0), versão fixa, vinda do jsDelivr só quando a pessoa pede a IA
const BIBLIOTECA_IA = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';

// Descrições em inglês, que é a língua em que o modelo foi treinado.
const DESCRICOES = {
  tradicional: ['an american traditional old school tattoo with bold black outlines and solid red, yellow and green colors', 'a classic sailor flash tattoo'],
  neotradicional: ['a neo traditional tattoo with rich colors, ornate details and bold outlines', 'a colorful illustrative animal portrait tattoo with flowers'],
  fineline: ['a fine line tattoo with very thin delicate lines', 'a delicate single needle tattoo of small flowers'],
  blackwork: ['a blackwork tattoo with large solid black filled areas', 'a heavy black ink tattoo with strong contrast'],
  tribal: ['a black tribal tattoo with polynesian patterns', 'a traditional tribal tattoo in solid black'],
  cybertribal: ['a cybertribal neo tribal tattoo with sharp spiky flowing black shapes', 'a sigilism tattoo with sharp thorny lines'],
  geometrico: ['a geometric dotwork tattoo with a symmetric mandala', 'a tattoo made of dots and geometric shapes'],
  aquarela: ['a watercolor tattoo with soft color splashes and no outlines', 'a pastel watercolor painting style tattoo'],
  ornamental: ['an ornamental tattoo with lace and jewelry patterns', 'an elegant filigree ornamental tattoo'],
  minimalista: ['a small minimalist tattoo of a simple symbol', 'a tiny minimal outline tattoo'],
};
const CHAVES = Object.keys(DESCRICOES);

// ---------- leitura rápida ----------
function carregarImagem(arquivo) {
  return new Promise((ok, erro) => {
    const url = URL.createObjectURL(arquivo); // endereço local do próprio navegador
    const img = new Image();
    img.onload = () => ok({ img, url });
    img.onerror = () => erro(new Error('Não consegui abrir essa imagem.'));
    img.src = url;
  });
}

function hsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) {
    if (mx === r) h = ((g - b) / d) % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, mx ? d / mx : 0, mx / 255];
}

export function medirImagem(img) {
  const lado = 160;
  const k = Math.min(1, lado / Math.max(img.width, img.height));
  const w = Math.max(8, Math.round(img.width * k)), h = Math.max(8, Math.round(img.height * k));
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;
  const lum = new Float32Array(w * h);
  let escuro = 0, cor = 0;
  for (let i = 0; i < w * h; i++) {
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
    const [hue, s, v] = hsv(r, g, b);
    lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    if (v < 0.25) escuro++;
    // cor de tinta: bem saturada e fora da faixa de tons de pele (laranjas e beges)
    else if (s > 0.5 && v > 0.3 && (hue < 8 || hue > 48 || s > 0.78)) cor++;
  }
  let borda = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = lum[i + 1] - lum[i - 1], gy = lum[i + w] - lum[i - w];
      if (Math.hypot(gx, gy) > 60) borda++;
    }
  }
  const n = w * h;
  return { escuro: escuro / n, cor: cor / n, borda: borda / n };
}

// Transforma as medidas em afinidade por estilo (0 a 1, somando 1).
export function estilosDasMedidas(m) {
  const p = Object.fromEntries(CHAVES.map((k) => [k, 0.1]));
  const tinta = m.escuro + m.cor + 1e-6;
  const fracCor = m.cor / tinta;
  const preenchido = m.escuro / (m.borda + 1e-6); // muito preto para pouca borda = áreas cheias
  let familia;
  if (fracCor > 0.3 && m.cor > 0.01) {
    familia = 'cor forte com contorno';
    p.tradicional += 2; p.neotradicional += 2; p.aquarela += 2;
    if (m.escuro < 0.015) { p.aquarela += 2.5; familia = 'cor suave, quase sem contorno'; }
    else p.tradicional += 1;
  } else if (m.escuro < 0.05 && m.borda < 0.12) {
    familia = 'traço fino e pouco preenchimento';
    p.fineline += 3; p.minimalista += 2.5; p.ornamental += 0.5;
  } else if (preenchido > 1.6) {
    familia = 'preto preenchido e alto contraste';
    p.blackwork += 3; p.tribal += 2; p.cybertribal += 1.5;
  } else if (m.borda > 0.16) {
    familia = 'muitos detalhes, padrões e pontos';
    p.geometrico += 2.5; p.ornamental += 2; p.blackwork += 0.5;
  } else {
    familia = 'preto com linhas marcadas';
    p.blackwork += 1.5; p.tribal += 1; p.cybertribal += 1.5; p.geometrico += 1; p.fineline += 0.5;
  }
  if (m.escuro + m.cor < 0.03) p.minimalista += 1.5;
  const soma = Object.values(p).reduce((a, b) => a + b, 0);
  for (const k of CHAVES) p[k] /= soma;
  return { afinidade: p, familia };
}

export async function leituraRapida(arquivos) {
  const fotos = [];
  for (const arq of arquivos) {
    const { img, url } = await carregarImagem(arq);
    const r = estilosDasMedidas(medirImagem(img));
    fotos.push({ url, img, ...r });
  }
  return fotos;
}

// ---------- IA no navegador ----------
let ia = null; // { processar(img) } depois de carregada

export function iaPronta() {
  return !!ia;
}

export async function carregarIA(aoProgresso = () => {}) {
  if (ia) return ia;
  const T = await import(BIBLIOTECA_IA);
  T.env.allowLocalModels = false; // o modelo vem do Hugging Face e fica no cache do navegador
  const baixados = {};
  const progresso = (e) => {
    if (e.status === 'progress' && e.file) {
      baixados[e.file] = [e.loaded || 0, e.total || 0];
      const [l, t] = Object.values(baixados).reduce((a, [x, y]) => [a[0] + x, a[1] + y], [0, 0]);
      if (t) aoProgresso(Math.round((l / t) * 100), Math.round(t / 1e6));
    }
  };
  const opc = { dtype: 'q8', progress_callback: progresso };
  const [tokenizer, texto, processador, visao] = await Promise.all([
    T.AutoTokenizer.from_pretrained(MODELO_IA, { progress_callback: progresso }),
    T.CLIPTextModelWithProjection.from_pretrained(MODELO_IA, opc),
    T.AutoProcessor.from_pretrained(MODELO_IA, { progress_callback: progresso }),
    T.CLIPVisionModelWithProjection.from_pretrained(MODELO_IA, opc),
  ]);
  // vetores de cada estilo, calculados uma vez
  const frases = CHAVES.flatMap((k) => DESCRICOES[k].map((d) => `a photo of ${d}`));
  const tk = tokenizer(frases, { padding: 'max_length', truncation: true });
  const { text_embeds } = await texto(tk);
  const dim = text_embeds.dims[1];
  const dados = text_embeds.data;
  const normal = (v) => {
    const n = Math.hypot(...v) || 1;
    return v.map((x) => x / n);
  };
  const vetores = {};
  let i = 0;
  for (const k of CHAVES) {
    const soma = new Array(dim).fill(0);
    for (let j = 0; j < DESCRICOES[k].length; j++, i++) {
      const v = normal(Array.from(dados.slice(i * dim, (i + 1) * dim)));
      v.forEach((x, d) => (soma[d] += x));
    }
    vetores[k] = normal(soma);
  }
  ia = {
    async processar(url) {
      const imagem = await T.RawImage.fromURL(url);
      const entrada = await processador(imagem);
      const { image_embeds } = await visao(entrada);
      const v = normal(Array.from(image_embeds.data));
      const logit = CHAVES.map((k) => 100 * vetores[k].reduce((a, x, d) => a + x * v[d], 0));
      const mx = Math.max(...logit);
      const ex = logit.map((l) => Math.exp(l - mx));
      const s = ex.reduce((a, b) => a + b, 0);
      return Object.fromEntries(CHAVES.map((k, j) => [k, ex[j] / s]));
    },
  };
  return ia;
}

export async function leituraIA(fotos) {
  for (const f of fotos) f.afinidadeIA = await ia.processar(f.url);
  return fotos;
}

// Junta as fotos numa afinidade só (média), usando a IA quando houver.
export function resumo(fotos) {
  const total = Object.fromEntries(CHAVES.map((k) => [k, 0]));
  for (const f of fotos) {
    const a = f.afinidadeIA || f.afinidade;
    for (const k of CHAVES) total[k] += a[k] / fotos.length;
  }
  const ordem = Object.entries(total).sort((a, b) => b[1] - a[1]);
  // afinidade relativa ao estilo mais forte (100%), como no resultado do quiz
  const max = ordem[0][1] || 1;
  return { total, ordem, nomes: ordem.slice(0, 3).map(([k, v]) => ({ chave: k, nome: ESTILOS[k].curto, pct: Math.round((v / max) * 100) })) };
}
