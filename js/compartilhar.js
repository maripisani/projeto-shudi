// "Salvar e mandar": monta uma imagem com a tatuagem de perto, de frente e de costas,
// e abre o compartilhamento do celular (ou baixa o arquivo no computador).

function criarDialogo() {
  const d = document.createElement('dialog');
  d.id = 'salvar-mandar';
  d.innerHTML = `
    <div class="cartao">
      <h2>Salvar e mandar</h2>
      <p class="nota">Imagem pronta para mandar ao tatuador ou aos amigos.</p>
      <img id="sm-imagem" class="sm-imagem" alt="Tatuagem no corpo 3D: de perto, de frente e de costas" />
      <p class="nota" id="sm-aviso" aria-live="polite"></p>
      <div class="acoes">
        <button class="botao primario" type="button" id="sm-mandar">Mandar</button>
        <button class="botao" type="button" id="sm-baixar">Baixar imagem</button>
        <button class="botao" type="button" id="sm-fechar">Fechar</button>
      </div>
    </div>`;
  document.body.appendChild(d);
  d.querySelector('#sm-fechar').onclick = () => d.close();
  return d;
}

function caber(ctx, img, x, y, w, h) {
  const e = Math.min(w / img.width, h / img.height);
  const iw = img.width * e, ih = img.height * e;
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
}

function painel(ctx, x, y, w, h, r = 22) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

// linhas: [[rótulo, valor], ...]
export function montarCartao(vistas, linhas) {
  const [perto, frente, costas] = vistas;
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 1000;
  const ctx = c.getContext('2d');
  const fundo = ctx.createLinearGradient(0, 0, 1200, 1000);
  fundo.addColorStop(0, '#1c1722');
  fundo.addColorStop(1, '#120f16');
  ctx.fillStyle = fundo;
  ctx.fillRect(0, 0, 1200, 1000);
  ctx.fillStyle = '#ff6b4a';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText('PROJETO SHUDI', 48, 62);
  ctx.fillStyle = '#f4eff7';
  ctx.font = '700 40px system-ui, sans-serif';
  ctx.fillText('Minha tatuagem no corpo 3D', 48, 110);

  painel(ctx, 48, 140, 560, 740);
  caber(ctx, perto, 58, 150, 540, 720);
  painel(ctx, 632, 140, 250, 330);
  caber(ctx, frente, 637, 145, 240, 320);
  painel(ctx, 902, 140, 250, 330);
  caber(ctx, costas, 907, 145, 240, 320);
  ctx.fillStyle = '#b9aec3';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Frente', 648, 500);
  ctx.fillText('Costas', 918, 500);

  let y = 560;
  for (const [rotulo, valor] of linhas) {
    if (!valor) continue;
    ctx.fillStyle = '#b9aec3';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(rotulo, 632, y);
    ctx.fillStyle = '#f4eff7';
    ctx.font = '600 26px system-ui, sans-serif';
    // quebra simples para valores longos
    const palavras = String(valor).split(' ');
    let linha = '';
    let yy = y + 32;
    for (const p of palavras) {
      const teste = linha ? linha + ' ' + p : p;
      if (ctx.measureText(teste).width > 520 && linha) {
        ctx.fillText(linha, 632, yy);
        linha = p;
        yy += 32;
      } else linha = teste;
    }
    ctx.fillText(linha, 632, yy);
    y = yy + 46;
    if (y > 860) break;
  }
  ctx.fillStyle = '#8f849a';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Prévia feita no protótipo. A arte final e a medida exata são combinadas com o tatuador.', 48, 940);
  return c;
}

export async function abrirSalvarEMandar(provador, linhas, texto) {
  const d = document.getElementById('salvar-mandar') || criarDialogo();
  const vistas = provador.capturarVistas(['tatuagem', 'frente', 'costas']);
  const cartao = montarCartao(vistas, linhas);
  const url = cartao.toDataURL('image/png');
  d.querySelector('#sm-imagem').src = url;
  const aviso = d.querySelector('#sm-aviso');
  aviso.textContent = '';
  const blob = await new Promise((ok) => cartao.toBlob(ok, 'image/png'));
  const arquivo = new File([blob], 'minha-tattoo-shudi.png', { type: 'image/png' });
  const podeMandar = !!(navigator.canShare && navigator.canShare({ files: [arquivo] }));
  const mandar = d.querySelector('#sm-mandar');
  mandar.hidden = !podeMandar;
  const baixar = () => {
    const a = document.createElement('a');
    a.href = url;
    a.download = arquivo.name;
    a.click();
    aviso.textContent = 'Imagem salva nos seus downloads.';
  };
  d.querySelector('#sm-baixar').onclick = baixar;
  mandar.onclick = async () => {
    try {
      await navigator.share({ files: [arquivo], title: 'Minha tatuagem', text: texto });
      aviso.textContent = 'Pronto.';
    } catch (e) {
      if (e.name !== 'AbortError') {
        aviso.textContent = 'Não deu para abrir o compartilhamento aqui. Baixe a imagem e mande pelo app que preferir.';
      }
    }
  };
  d.querySelector('#sm-baixar').classList.toggle('primario', !podeMandar);
  d.showModal();
}
