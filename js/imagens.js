// Reduz fotos antes de enviar: menos espaço na nuvem e envio mais rápido no celular.

async function paraBitmap(fonte) {
  if (typeof fonte === 'string') {
    const img = new Image();
    img.src = fonte;
    await img.decode();
    return img;
  }
  try {
    return await createImageBitmap(fonte, { imageOrientation: 'from-image' });
  } catch {
    const url = URL.createObjectURL(fonte);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

// Devolve um JPEG com o lado maior de no máximo `max` pixels.
export async function comprimir(fonte, max = 1600, qualidade = 0.85) {
  const bmp = await paraBitmap(fonte);
  const w = bmp.width, h = bmp.height;
  if (!w || !h) throw new Error('Não consegui ler esta imagem.');
  const escala = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * escala);
  c.height = Math.round(h * escala);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  if (bmp.close) bmp.close();
  return await new Promise((ok, erro) =>
    c.toBlob((b) => (b ? ok(b) : erro(new Error('Não consegui preparar a imagem.'))), 'image/jpeg', qualidade),
  );
}

export function blobParaDataUrl(blob) {
  return new Promise((ok, erro) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = () => erro(r.error);
    r.readAsDataURL(blob);
  });
}
