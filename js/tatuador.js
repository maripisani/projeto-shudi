// Área restrita dos tatuadores: login, pedidos, portfólio e perfil.
import { ESTILOS, REGIOES } from './dados.js';
import { dados, NA_NUVEM, STATUS, mensagemDeErro } from './nuvem.js';
import { esc, dataCurta, linksDeContato, instagramSeguro } from './util.js';

const $ = (s) => document.querySelector(s);
const estado = { usuario: null, perfil: null, pedidos: [], artes: [], filtro: 'ativos', pedidoAberto: null, carregando: null };

function mostrar(id) {
  document.querySelectorAll('.tela').forEach((t) => t.classList.toggle('ativa', t.id === id));
  $('#sair').hidden = id !== 't-painel';
}

function avisar(el, texto, tipo = '') {
  el.textContent = texto || '';
  el.className = 'aviso' + (tipo ? ' ' + tipo : '');
}

function ocupado(botao, sim, texto) {
  if (sim) {
    botao.dataset.texto = botao.textContent;
    botao.textContent = texto || 'Aguarde…';
    botao.disabled = true;
  } else {
    botao.textContent = botao.dataset.texto || botao.textContent;
    botao.disabled = false;
  }
}

// ---------- modo ----------
if (!NA_NUVEM) {
  $('#selo-modo').hidden = false;
  $('#faixa-modo').hidden = false;
}

// ---------- entrar e criar conta ----------
document.querySelectorAll('[data-modo]').forEach((b) =>
  b.addEventListener('click', () => {
    document.querySelectorAll('[data-modo]').forEach((x) => x.classList.toggle('atual', x === b));
    $('#f-entrar').hidden = b.dataset.modo !== 'entrar';
    $('#f-criar').hidden = b.dataset.modo !== 'criar';
    avisar($('#aviso-entrar'), '');
  }),
);

$('#f-entrar').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  const botao = f.querySelector('[type=submit]');
  ocupado(botao, true, 'Entrando…');
  avisar($('#aviso-entrar'), '');
  try {
    await dados.entrar(f.email.value.trim(), f.senha.value);
  } catch (err) {
    avisar($('#aviso-entrar'), mensagemDeErro(err), 'erro');
  } finally {
    ocupado(botao, false);
  }
});

$('#f-criar').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  const botao = f.querySelector('[type=submit]');
  ocupado(botao, true, 'Criando…');
  avisar($('#aviso-entrar'), '');
  try {
    const r = await dados.cadastrar(f.email.value.trim(), f.senha.value, f.nome.value.trim());
    if (r.precisaConfirmar) {
      avisar($('#aviso-entrar'), 'Conta criada. Abra o e-mail que enviamos e toque no link para confirmar. Depois é só entrar.', 'ok');
      f.reset();
    }
  } catch (err) {
    avisar($('#aviso-entrar'), mensagemDeErro(err), 'erro');
  } finally {
    ocupado(botao, false);
  }
});

$('#esqueci').addEventListener('click', async () => {
  const email = $('#f-entrar').email.value.trim();
  if (!email) {
    avisar($('#aviso-entrar'), 'Escreva seu e-mail no campo acima e toque de novo em "Esqueci minha senha".', 'erro');
    $('#f-entrar').email.focus();
    return;
  }
  if (!NA_NUVEM) {
    avisar($('#aviso-entrar'), 'Na demonstração não há senha: qualquer uma entra.', 'ok');
    return;
  }
  try {
    await dados.recuperarSenha(email);
    avisar($('#aviso-entrar'), 'Se houver conta com este e-mail, chega um link para criar uma senha nova.', 'ok');
  } catch (err) {
    avisar($('#aviso-entrar'), mensagemDeErro(err), 'erro');
  }
});

$('#f-nova-senha').addEventListener('submit', async (e) => {
  e.preventDefault();
  const botao = e.target.querySelector('[type=submit]');
  ocupado(botao, true, 'Salvando…');
  try {
    await dados.definirSenha(e.target.senha.value);
    avisar($('#aviso-senha'), 'Senha nova salva.', 'ok');
    const u = await dados.usuario();
    if (u) setTimeout(() => abrirPainel(u), 800);
  } catch (err) {
    avisar($('#aviso-senha'), mensagemDeErro(err), 'erro');
  } finally {
    ocupado(botao, false);
  }
});

$('#sair').addEventListener('click', () => dados.sair());

// ---------- abas do painel ----------
function abrirAba(id) {
  document.querySelectorAll('[data-aba]').forEach((b) => b.classList.toggle('atual', b.dataset.aba === id));
  document.querySelectorAll('.aba-painel').forEach((a) => a.classList.toggle('ativa', a.id === id));
}
document.querySelectorAll('[data-aba]').forEach((b) => b.addEventListener('click', () => !b.disabled && abrirAba(b.dataset.aba)));

// ---------- painel ----------
async function abrirPainel(usuario) {
  const vez = Symbol();
  estado.carregando = vez;
  estado.usuario = usuario;
  try {
    let perfil = await dados.meuPerfil();
    if (!perfil && usuario.nome && usuario.nome.length >= 2) {
      await dados.criarPerfil({ nome_artistico: usuario.nome.slice(0, 80), estilos: [], visivel: true });
      perfil = await dados.meuPerfil();
    }
    if (estado.carregando !== vez) return;
    estado.perfil = perfil;
    mostrar('t-painel');
    montarPerfil();
    atualizarCabecalho();
    if (!perfil) {
      abrirAba('a-perfil');
      avisar($('#aviso-perfil'), 'Preencha seu perfil para começar.', 'ok');
      return;
    }
    await Promise.all([carregarPedidos(), carregarArtes()]);
  } catch (err) {
    mostrar('t-painel');
    avisar($('#aviso-perfil'), mensagemDeErro(err), 'erro');
    abrirAba('a-perfil');
  }
}

function atualizarCabecalho() {
  const p = estado.perfil;
  $('#ola').textContent = estado.usuario?.email || '';
  $('#nome-estudio').textContent = p?.nome_artistico || 'Seu painel';
  const faixa = $('#faixa-aprovacao');
  let texto = '';
  if (!p) texto = 'Complete o perfil para liberar o portfólio e os pedidos.';
  else if (!p.aprovado) texto = 'Seu perfil está em análise. Os clientes só veem você depois da aprovação; enquanto isso, já dá para montar o portfólio.';
  else if (!p.visivel) texto = 'Seu perfil está oculto e não recebe pedidos novos. Para voltar a aparecer, marque "Mostrar meu perfil" na aba Perfil.';
  faixa.textContent = texto;
  faixa.hidden = !texto;
  document.querySelectorAll('[data-aba="a-pedidos"], [data-aba="a-portfolio"]').forEach((b) => (b.disabled = !p));
}

// ---------- pedidos ----------
const FILTROS = [
  ['ativos', 'Em aberto'],
  ['novo', STATUS.novo],
  ['em_analise', STATUS.em_analise],
  ['orcamento', STATUS.orcamento],
  ['agendado', STATUS.agendado],
  ['encerrados', 'Encerrados'],
  ['todos', 'Todos'],
];
const ABERTOS = ['novo', 'em_analise', 'orcamento', 'agendado'];

function filtrar(lista) {
  if (estado.filtro === 'todos') return lista;
  if (estado.filtro === 'ativos') return lista.filter((p) => ABERTOS.includes(p.status));
  if (estado.filtro === 'encerrados') return lista.filter((p) => !ABERTOS.includes(p.status));
  return lista.filter((p) => p.status === estado.filtro);
}

function combina(p) {
  return !!(p.estilo_chave && estado.perfil?.estilos?.includes(p.estilo_chave));
}

async function carregarPedidos() {
  try {
    estado.pedidos = await dados.meusPedidos();
  } catch (err) {
    $('#lista-pedidos').innerHTML = `<p class="aviso erro">${esc(mensagemDeErro(err))}</p>`;
    return;
  }
  desenharPedidos();
}

function desenharPedidos() {
  const novos = estado.pedidos.filter((p) => p.status === 'novo').length;
  const c = $('#contagem-novos');
  c.textContent = novos;
  c.hidden = !novos;

  $('#filtros-status').innerHTML = FILTROS.map(([k, r]) => {
    const n = k === 'todos' ? estado.pedidos.length : (k === 'ativos' || k === 'encerrados' ? null : estado.pedidos.filter((p) => p.status === k).length);
    return `<button type="button" data-filtro="${k}" class="${estado.filtro === k ? 'atual' : ''}">${r}${n ? ` · ${n}` : ''}</button>`;
  }).join('');

  const lista = filtrar(estado.pedidos);
  const box = $('#lista-pedidos');
  if (!lista.length) {
    box.innerHTML = estado.pedidos.length
      ? '<p class="vazio">Nenhum pedido nesta situação.</p>'
      : `<p class="vazio">Nenhum pedido ainda. Quando um cliente escolher você no site, o pedido aparece aqui.${estado.perfil && !estado.perfil.aprovado ? ' Lembre que seu perfil ainda está em análise.' : ''}</p>`;
    return;
  }
  box.innerHTML = lista
    .map(
      (p) => `
      <button type="button" class="item-pedido ${p.status === 'novo' ? 'novo' : ''}" data-pedido="${esc(p.id)}">
        <span class="chip status-${esc(p.status)}">${esc(STATUS[p.status] || p.status)}</span>
        <strong>${esc(p.nome_cliente)}</strong>
        <span class="resumo">${esc([p.estilo, p.composicao, p.regiao].filter(Boolean).join(' · ') || 'Pedido sem briefing')}</span>
        <span class="rodape-item">${esc(dataCurta(p.criado_em))}${combina(p) ? ' · <em class="combina">combina com você</em>' : ''}${p.imagem ? ' · com imagem' : ''}</span>
      </button>`,
    )
    .join('');
}

$('#filtros-status').addEventListener('click', (e) => {
  const b = e.target.closest('[data-filtro]');
  if (!b) return;
  estado.filtro = b.dataset.filtro;
  desenharPedidos();
});

$('#lista-pedidos').addEventListener('click', (e) => {
  const b = e.target.closest('[data-pedido]');
  if (b) abrirPedido(b.dataset.pedido);
});

$('#pedido-status').innerHTML = Object.entries(STATUS)
  .map(([k, v]) => `<option value="${k}">${v}</option>`)
  .join('');

async function abrirPedido(id) {
  const p = estado.pedidos.find((x) => x.id === id);
  if (!p) return;
  estado.pedidoAberto = p;
  const assunto = `Recebi seu pedido de tatuagem${p.estilo ? ` (${p.estilo})` : ''}`;
  const links = linksDeContato(p.contato, p.nome_cliente, assunto)
    .map((l) => `<a class="botao" href="${esc(l.href)}" target="_blank" rel="noopener noreferrer">${esc(l.rotulo)}</a>`)
    .join('');
  const linhas = [
    ['Estilo', p.estilo],
    ['Estilos de apoio', p.estilos_apoio],
    ['Composição', p.composicao],
    ['Região', p.regiao],
    ['Tamanho', p.tamanho],
    ['Referências', p.referencias],
    ['Mensagem', p.mensagem],
  ].filter(([, v]) => v);
  const estilosSeus = (estado.perfil?.estilos || []).map((k) => ESTILOS[k]?.curto).filter(Boolean);
  let analise = '';
  if (p.estilo_chave) {
    analise = combina(p)
      ? `<p class="faixa-ok">O estilo pedido está entre os que você faz.</p>`
      : `<p class="faixa-aviso">O estilo pedido não está no seu perfil${estilosSeus.length ? ` (${esc(estilosSeus.join(', '))})` : ''}. Vale indicar outro artista ou explicar o que você faria.</p>`;
  }
  $('#pedido-detalhe').innerHTML = `
    <p class="selo">Pedido de ${esc(dataCurta(p.criado_em))}</p>
    <h2>${esc(p.nome_cliente)}</h2>
    <p class="contato-cliente">${esc(p.contato)}</p>
    <div class="acoes">${links}<button type="button" class="botao" id="copiar-contato">Copiar contato</button></div>
    ${analise}
    <figure class="imagem-pedido" id="imagem-pedido" hidden><img alt="Vista do provador 3D enviada pelo cliente" /><figcaption>Vista do provador 3D enviada pelo cliente</figcaption></figure>
    <dl class="dados-pedido">${linhas.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
  $('#copiar-contato').onclick = async () => {
    try {
      await navigator.clipboard.writeText(p.contato);
      $('#copiar-contato').textContent = 'Copiado!';
    } catch {
      $('#copiar-contato').textContent = 'Não foi possível copiar';
    }
  };
  $('#pedido-status').value = p.status;
  $('#pedido-notas').value = p.notas || '';
  avisar($('#aviso-pedido'), '');
  $('#apagar-pedido').textContent = 'Apagar pedido';
  delete $('#apagar-pedido').dataset.confirmar;
  $('#d-pedido').showModal();
  if (p.imagem) {
    const url = await dados.imagemDoPedido(p);
    if (url && estado.pedidoAberto === p) {
      const fig = $('#imagem-pedido');
      fig.querySelector('img').src = url;
      fig.hidden = false;
    }
  }
  // abrir um pedido novo já o marca como "em análise"
  if (p.status === 'novo') {
    try {
      await dados.atualizarPedido(p.id, { status: 'em_analise' });
      p.status = 'em_analise';
      $('#pedido-status').value = 'em_analise';
      desenharPedidos();
    } catch {
      /* segue como novo */
    }
  }
}

$('#salvar-pedido').addEventListener('click', async () => {
  const p = estado.pedidoAberto;
  if (!p) return;
  const botao = $('#salvar-pedido');
  ocupado(botao, true, 'Salvando…');
  try {
    const campos = { status: $('#pedido-status').value, notas: $('#pedido-notas').value.trim() || null };
    await dados.atualizarPedido(p.id, campos);
    Object.assign(p, campos);
    desenharPedidos();
    avisar($('#aviso-pedido'), 'Salvo.', 'ok');
  } catch (err) {
    avisar($('#aviso-pedido'), mensagemDeErro(err), 'erro');
  } finally {
    ocupado(botao, false);
  }
});

$('#apagar-pedido').addEventListener('click', async () => {
  const b = $('#apagar-pedido');
  const p = estado.pedidoAberto;
  if (!p) return;
  if (!b.dataset.confirmar) {
    b.dataset.confirmar = '1';
    b.textContent = 'Toque de novo para apagar de vez';
    return;
  }
  try {
    await dados.apagarPedido(p);
    estado.pedidos = estado.pedidos.filter((x) => x.id !== p.id);
    desenharPedidos();
    $('#d-pedido').close();
  } catch (err) {
    avisar($('#aviso-pedido'), mensagemDeErro(err), 'erro');
  }
});

// ---------- portfólio ----------
$('#arte-estilo').innerHTML = '<option value="">—</option>' + Object.entries(ESTILOS).map(([k, e]) => `<option value="${k}">${e.curto}</option>`).join('');
$('#arte-regiao').innerHTML = '<option value="">—</option>' + Object.entries(REGIOES).map(([k, r]) => `<option value="${k}">${r.nome}</option>`).join('');

$('#f-arte').fotos.addEventListener('change', (e) => {
  const n = e.target.files.length;
  $('#rotulo-fotos').textContent = n ? (n === 1 ? e.target.files[0].name : `${n} fotos escolhidas`) : 'Escolher fotos das suas artes';
});

async function carregarArtes() {
  try {
    estado.artes = await dados.minhasArtes();
  } catch (err) {
    avisar($('#aviso-arte'), mensagemDeErro(err), 'erro');
    return;
  }
  desenharArtes();
}

function desenharArtes() {
  const g = $('#grade-artes');
  if (!estado.artes.length) {
    g.innerHTML = '<p class="vazio">Seu portfólio está vazio. Suba algumas artes: é o que os clientes olham primeiro.</p>';
    return;
  }
  g.innerHTML = estado.artes
    .map(
      (a) => `
      <figure class="arte" data-arte="${esc(a.id)}">
        <img src="${esc(a.url)}" alt="${esc(a.titulo || 'Arte do portfólio')}" loading="lazy" />
        <figcaption>
          <span>${esc(a.titulo || ESTILOS[a.estilo]?.curto || 'Sem título')}</span>
          <button type="button" class="link perigo" data-apagar="${esc(a.id)}">Apagar</button>
        </figcaption>
      </figure>`,
    )
    .join('');
}

$('#grade-artes').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-apagar]');
  if (!b) return;
  if (!b.dataset.confirmar) {
    b.dataset.confirmar = '1';
    b.textContent = 'Confirmar';
    return;
  }
  const arte = estado.artes.find((a) => a.id === b.dataset.apagar);
  try {
    await dados.apagarArte(arte);
    estado.artes = estado.artes.filter((a) => a !== arte);
    desenharArtes();
  } catch (err) {
    avisar($('#aviso-arte'), mensagemDeErro(err), 'erro');
  }
});

$('#f-arte').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  const arquivos = [...f.fotos.files];
  if (!arquivos.length) return;
  const botao = f.querySelector('[type=submit]');
  const meta = { titulo: f.titulo.value.trim() || null, estilo: f.estilo.value || null, regiao: f.regiao.value || null };
  let ok = 0;
  const erros = [];
  for (let i = 0; i < arquivos.length; i++) {
    ocupado(botao, true, `Enviando ${i + 1} de ${arquivos.length}…`);
    try {
      await dados.enviarArte(arquivos[i], meta);
      ok++;
    } catch (err) {
      erros.push(`${arquivos[i].name}: ${mensagemDeErro(err)}`);
    }
  }
  ocupado(botao, false);
  f.reset();
  $('#rotulo-fotos').textContent = 'Escolher fotos das suas artes';
  avisar($('#aviso-arte'), [ok ? `${ok} ${ok === 1 ? 'arte enviada' : 'artes enviadas'}.` : '', ...erros].filter(Boolean).join(' '), erros.length ? 'erro' : 'ok');
  await carregarArtes();
});

// ---------- perfil ----------
$('#perfil-estilos').innerHTML = Object.entries(ESTILOS)
  .map(([k, e]) => `<label class="check"><input type="checkbox" name="estilos" value="${k}" /> ${e.curto}</label>`)
  .join('');

function montarPerfil() {
  const f = $('#f-perfil');
  const p = estado.perfil || {};
  f.nome_artistico.value = p.nome_artistico || estado.usuario?.nome || '';
  f.cidade.value = p.cidade || '';
  f.instagram.value = p.instagram || '';
  f.bio.value = p.bio || '';
  f.visivel.checked = p.visivel !== false;
  f.querySelectorAll('[name=estilos]').forEach((c) => (c.checked = (p.estilos || []).includes(c.value)));
  $('#salvar-perfil').textContent = estado.perfil ? 'Salvar perfil' : 'Criar perfil';
}

$('#f-perfil').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  const botao = $('#salvar-perfil');
  const campos = {
    nome_artistico: f.nome_artistico.value.trim(),
    cidade: f.cidade.value.trim() || null,
    instagram: instagramSeguro(f.instagram.value) || null,
    bio: f.bio.value.trim() || null,
    estilos: [...f.querySelectorAll('[name=estilos]:checked')].map((c) => c.value),
    visivel: f.visivel.checked,
  };
  ocupado(botao, true, 'Salvando…');
  try {
    const novo = !estado.perfil;
    if (novo) await dados.criarPerfil(campos);
    else await dados.salvarPerfil(campos);
    estado.perfil = await dados.meuPerfil();
    atualizarCabecalho();
    avisar($('#aviso-perfil'), novo ? 'Perfil criado. Agora suba suas artes na aba Portfólio.' : 'Perfil salvo.', 'ok');
    if (novo) await Promise.all([carregarPedidos(), carregarArtes()]);
    desenharPedidos();
  } catch (err) {
    avisar($('#aviso-perfil'), mensagemDeErro(err), 'erro');
  } finally {
    ocupado(botao, false);
    montarPerfil();
  }
});

// ---------- início ----------
dados
  .iniciar((evento, usuario) => {
    if (evento === 'PASSWORD_RECOVERY') return mostrar('t-nova-senha');
    if (evento === 'TOKEN_REFRESHED' || evento === 'USER_UPDATED') return;
    if (usuario) {
      if (evento === 'SIGNED_IN' && estado.usuario?.id === usuario.id && $('#t-painel').classList.contains('ativa')) return;
      abrirPainel(usuario);
    } else {
      estado.usuario = null;
      estado.perfil = null;
      estado.carregando = null;
      mostrar('t-entrar');
    }
  })
  .catch((err) => {
    mostrar('t-entrar');
    avisar($('#aviso-entrar'), mensagemDeErro(err), 'erro');
  });
