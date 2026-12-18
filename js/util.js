// Pequenas ajudas usadas pela área do tatuador e pelo envio de pedidos.

// Tudo o que vem de outra pessoa passa por aqui antes de ir para a tela.
export function esc(t) {
  return String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

export function dataCurta(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

const EMAIL = /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]+$/;

// Monta os botões de contato a partir do que o cliente escreveu, sem confiar no texto.
export function linksDeContato(contato, nome, assunto) {
  const links = [];
  const t = String(contato || '').trim();
  if (EMAIL.test(t)) {
    const q = `subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(`Oi, ${nome}!\n\n`)}`;
    links.push({ rotulo: 'Responder por e-mail', href: `mailto:${encodeURIComponent(t).replace('%40', '@')}?${q}` });
  }
  let digitos = t.replace(/\D/g, '');
  if (!EMAIL.test(t) && digitos.length >= 10 && digitos.length <= 13) {
    if (digitos.length <= 11) digitos = '55' + digitos;
    links.push({
      rotulo: 'Chamar no WhatsApp',
      href: `https://wa.me/${digitos}?text=${encodeURIComponent(`Oi, ${nome}! ${assunto}.`)}`,
    });
  }
  return links;
}

export function instagramSeguro(usuario) {
  const u = String(usuario || '').replace(/^@/, '').trim();
  return /^[A-Za-z0-9._]{1,30}$/.test(u) ? u : '';
}
