// Imagem da tatuagem que a pessoa anexa: recorte e fundo removido, tudo no próprio aparelho.
// Desenho em papel branco sai limpo; foto de tatuagem na pele precisa de um recorte justo,
// e o fundo (a pele) é tirado pela cor da borda do recorte.

const MAX_TRABALHO = 1400; // lado maior da imagem enquanto edita
const MAX_FINAL = 1024; // lado maior da textura que vai para o corpo

function criarDialogo() {
  const d = document.createElement('dialog');
  d.id = 'editor-foto';
  d.innerHTML = `
    <div class="cartao editor-foto">
      <h2>Sua imagem no corpo</h2>
      <p class="nota">Arraste sobre a imagem para recortar só a tatuagem. A imagem fica no seu aparelho.</p>
      <div class="editor-area"><canvas id="ef-original"></canvas></div>
      <label>Tirar o fundo <input type="range" id="ef-forca" min="0" max="100" step="1" /></label>
      <p class="nota" id="ef-dica"></p>
      <div class="ef-previa-caixa"><canvas id="ef-previa"></canvas></div>
      <div class="acoes">
        <button class="botao primario" type="button" id="ef-usar">Colocar no corpo</button>
        <button class="botao" type="button" id="ef-tudo">Usar a imagem inteira</button>
        <button class="botao" type="button" id="ef-cancelar">Cancelar</button>
      </div>
    </div>`;
  document.body.appendChild(d);
  return d;
}

function lerImagem(arquivo) {
  return new Promise((ok, erro) => {
    const url = URL.createObjectURL(arquivo);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); ok(img); };
    img.onerror = () => { URL.revokeObjectURL(url); erro(new Error('Não consegui abrir essa imagem.')); };
    img.src = url;
  });
}

// cor típica da borda do recorte (mediana de cada canal)
function corDaBorda(dados, w, h) {
  const rs = [], gs = [], bs = [];
  const pega = (x, y) => { const i = (y * w + x) * 4; rs.push(dados[i]); gs.push(dados[i + 1]); bs.push(dados[i + 2]); };
  const passo = Math.max(1, Math.round((w + h) / 400));
  for (let x = 0; x < w; x += passo) { pega(x, 0); pega(x, h - 1); }
  for (let y = 0; y < h; y += passo) { pega(0, y); pega(w - 1, y); }
  const med = (a) => a.sort((p, q) => p - q)[a.length >> 1];
  return [med(rs), med(gs), med(bs)];
}

// recorta, tira o fundo pela cor da borda e corta as sobras transparentes
export function tratarImagem(fonte, recorte, forca) {
  const { x, y, w, h } = recorte;
  const esc = Math.min(1, MAX_FINAL / Math.max(w, h));
  const W = Math.max(1, Math.round(w * esc)), H = Math.max(1, Math.round(h * esc));
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(fonte, x, y, w, h, 0, 0, W, H);
  if (forca <= 0) return c;
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  const [kr, kg, kb] = corDaBorda(d, W, H);
  const limite = 8 + forca * 1.1; // distância de cor que ainda conta como fundo
  const suave = 18;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const dist = Math.hypot(d[i] - kr, d[i + 1] - kg, d[i + 2] - kb);
    const a = Math.min(1, Math.max(0, (dist - limite) / suave));
    d[i + 3] = Math.round(d[i + 3] * a);
    if (d[i + 3] > 24) {
      const px = p % W, py = (p / W) | 0;
      if (px < x0) x0 = px; if (px > x1) x1 = px;
      if (py < y0) y0 = py; if (py > y1) y1 = py;
    }
  }
  ctx.putImageData(img, 0, 0);
  if (x1 < 0) return c; // tirou tudo: devolve como está, a prévia mostra vazio
  const m = Math.round(Math.max(x1 - x0, y1 - y0) * 0.02);
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m);
  x1 = Math.min(W - 1, x1 + m); y1 = Math.min(H - 1, y1 + m);
  const t = document.createElement('canvas');
  t.width = x1 - x0 + 1;
  t.height = y1 - y0 + 1;
  t.getContext('2d').drawImage(c, x0, y0, t.width, t.height, 0, 0, t.width, t.height);
  return t;
}

// Abre o editor e devolve o canvas tratado (ou null se a pessoa cancelar).
export async function editarFoto(arquivo) {
  const img = await lerImagem(arquivo);
  const d = document.getElementById('editor-foto') || criarDialogo();
  const orig = d.querySelector('#ef-original');
  const previa = d.querySelector('#ef-previa');
  const forca = d.querySelector('#ef-forca');
  const dica = d.querySelector('#ef-dica');

  // imagem de trabalho reduzida
  const esc = Math.min(1, MAX_TRABALHO / Math.max(img.naturalWidth, img.naturalHeight));
  const fonte = document.createElement('canvas');
  fonte.width = Math.round(img.naturalWidth * esc);
  fonte.height = Math.round(img.naturalHeight * esc);
  fonte.getContext('2d').drawImage(img, 0, 0, fonte.width, fonte.height);
  orig.width = fonte.width;
  orig.height = fonte.height;

  // sugestão de força: fundo claro e uniforme (papel) pede mais; pele, menos
  const amostra = fonte.getContext('2d').getImageData(0, 0, fonte.width, fonte.height).data;
  const [r, g, b] = corDaBorda(amostra, fonte.width, fonte.height);
  const claro = (r + g + b) / 3 > 200 && Math.max(r, g, b) - Math.min(r, g, b) < 40;
  forca.value = claro ? 45 : 25;
  dica.textContent = claro
    ? 'Fundo claro encontrado: ele sai sozinho. Aumente se sobrar fundo, diminua se a arte começar a sumir.'
    : 'Parece foto na pele: recorte bem justo na tatuagem e ajuste até a pele sumir. Se não ficar bom, use um desenho em fundo branco.';

  let recorte = { x: 0, y: 0, w: fonte.width, h: fonte.height };
  let resultado = null;
  const desenhar = () => {
    const ctx = orig.getContext('2d');
    ctx.drawImage(fonte, 0, 0);
    const cheio = recorte.w === fonte.width && recorte.h === fonte.height;
    if (!cheio) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 0, orig.width, recorte.y);
      ctx.fillRect(0, recorte.y + recorte.h, orig.width, orig.height - recorte.y - recorte.h);
      ctx.fillRect(0, recorte.y, recorte.x, recorte.h);
      ctx.fillRect(recorte.x + recorte.w, recorte.y, orig.width - recorte.x - recorte.w, recorte.h);
      ctx.strokeStyle = '#ff6b4a';
      ctx.lineWidth = Math.max(2, orig.width / 300);
      ctx.strokeRect(recorte.x, recorte.y, recorte.w, recorte.h);
    }
    resultado = tratarImagem(fonte, recorte, parseFloat(forca.value));
    const lado = 220;
    const e = Math.min(lado / resultado.width, lado / resultado.height);
    previa.width = Math.round(resultado.width * e);
    previa.height = Math.round(resultado.height * e);
    previa.getContext('2d').drawImage(resultado, 0, 0, previa.width, previa.height);
  };

  // arrastar para recortar
  let inicio = null;
  const ponto = (ev) => {
    const r2 = orig.getBoundingClientRect();
    return [
      Math.min(fonte.width, Math.max(0, ((ev.clientX - r2.left) / r2.width) * fonte.width)),
      Math.min(fonte.height, Math.max(0, ((ev.clientY - r2.top) / r2.height) * fonte.height)),
    ];
  };
  orig.onpointerdown = (ev) => { inicio = ponto(ev); orig.setPointerCapture(ev.pointerId); };
  orig.onpointermove = (ev) => {
    if (!inicio) return;
    const [px, py] = ponto(ev);
    const w = Math.abs(px - inicio[0]), h = Math.abs(py - inicio[1]);
    if (w < 8 || h < 8) return;
    recorte = { x: Math.round(Math.min(px, inicio[0])), y: Math.round(Math.min(py, inicio[1])), w: Math.round(w), h: Math.round(h) };
    desenhar();
  };
  orig.onpointerup = () => { inicio = null; };
  forca.oninput = desenhar;
  desenhar();

  return new Promise((ok) => {
    const fechar = (valor) => { d.close(); ok(valor); };
    d.querySelector('#ef-usar').onclick = () => fechar(resultado);
    d.querySelector('#ef-tudo').onclick = () => { recorte = { x: 0, y: 0, w: fonte.width, h: fonte.height }; desenhar(); };
    d.querySelector('#ef-cancelar').onclick = () => fechar(null);
    d.oncancel = (ev) => { ev.preventDefault(); fechar(null); };
    d.showModal();
  });
}
