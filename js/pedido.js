// Lado do cliente: ver os tatuadores e mandar o briefing como pedido.
import { ESTILOS } from './dados.js';
import { dados, NA_NUVEM, mensagemDeErro } from './nuvem.js';
import { esc, instagramSeguro } from './util.js';

const $ = (s) => document.querySelector(s);
let opcoes = null;
let lista = null;
let escolhido = null;

// opcoes: { briefing(): {b, chave, imagem} | null, nome(): string, ir(tela) }
export function iniciarPedidos(o) {
  opcoes = o;
  $('#tat-modo').textContent = NA_NUVEM
    ? 'Estes são os tatuadores cadastrados e aprovados. Escolha um para mandar seu briefing.'
    : 'Demonstração: os estúdios abaixo são exemplos. Se você criar um perfil na área do tatuador neste navegador, ele aparece aqui e recebe o pedido de verdade, no painel.';
  $('#tat-filtro').addEventListener('change', desenhar);
  $('#tat-lista').addEventListener('click', (e) => {
    const b = e.target.closest('[data-enviar]');
    if (b) abrirEnvio(b.dataset.enviar);
  });
  $('#form-pedido').addEventListener('submit', enviar);
  $('#cancelar-pedido').addEventListener('click', () => $('#d-enviar-pedido').close());
}

export async function mostrarTatuadores() {
  const box = $('#tat-lista');
  const filtro = $('#tat-filtro');
  if (!filtro.options.length) {
    filtro.innerHTML = '<option value="">Todos os estilos</option>' + Object.entries(ESTILOS).map(([k, e]) => `<option value="${k}">${e.curto}</option>`).join('');
  }
  const br = opcoes.briefing();
  if (br?.chave && !filtro.dataset.tocado) filtro.value = br.chave;
  filtro.onchange = () => (filtro.dataset.tocado = '1');
  box.innerHTML = '<p class="nota">Carregando tatuadores…</p>';
  try {
    lista = await dados.tatuadoresPublicos();
  } catch (err) {
    box.innerHTML = `<p class="aviso erro">${esc(mensagemDeErro(err))}</p>`;
    return;
  }
  desenhar();
}

function desenhar() {
  const box = $('#tat-lista');
  if (!lista) return;
  const chave = $('#tat-filtro').value;
  let mostrados = chave ? lista.filter((t) => (t.estilos || []).includes(chave)) : lista;
  let aviso = '';
  if (chave && !mostrados.length && lista.length) {
    aviso = `<p class="nota">Ninguém marcou ${esc(ESTILOS[chave]?.curto || chave)} ainda. Veja todos:</p>`;
    mostrados = lista;
  }
  if (!mostrados.length) {
    box.innerHTML = '<p class="vazio">Ainda não há tatuadores aprovados. Volte em breve.</p>';
    return;
  }
  box.innerHTML =
    aviso +
    mostrados
      .map((t) => {
        const insta = instagramSeguro(t.instagram);
        const estilos = (t.estilos || []).map((k) => ESTILOS[k]?.curto).filter(Boolean);
        const artes = (t.artes || []).slice(0, 8);
        return `
        <article class="tatuador">
          <header>
            <div>
              <h3>${esc(t.nome_artistico)}${t.seu ? ' <span class="selo-demo">seu perfil</span>' : ''}</h3>
              <p class="nota">${esc([t.cidade, estilos.join(', ')].filter(Boolean).join(' · '))}</p>
            </div>
            <button type="button" class="botao primario" data-enviar="${esc(t.id)}">Enviar meu pedido</button>
          </header>
          ${t.bio ? `<p class="bio">${esc(t.bio)}</p>` : ''}
          ${artes.length ? `<div class="mini-portfolio">${artes.map((a) => `<img src="${esc(a.url)}" alt="${esc(a.titulo || 'Arte do portfólio')}" loading="lazy" />`).join('')}</div>` : '<p class="nota">Portfólio ainda vazio.</p>'}
          ${insta ? `<a class="link" href="https://instagram.com/${insta}" target="_blank" rel="noopener noreferrer">@${insta} no Instagram</a>` : ''}
        </article>`;
      })
      .join('');
}

function abrirEnvio(id) {
  escolhido = lista.find((t) => t.id === id);
  if (!escolhido) return;
  const br = opcoes.briefing();
  const f = $('#form-pedido');
  f.reset();
  $('#pedido-para').textContent = escolhido.nome_artistico;
  f.nome.value = opcoes.nome() || '';
  const resumo = $('#pedido-resumo');
  if (br) {
    const b = br.b;
    resumo.innerHTML = `<dt>Estilo</dt><dd>${esc(b.estilo)}</dd><dt>Composição</dt><dd>${esc(b.composicao)}</dd><dt>Região</dt><dd>${esc(b.regiao)}</dd><dt>Tamanho</dt><dd>${esc(b.tamanho)}</dd>${b.referencias ? `<dt>Referências</dt><dd>${esc(b.referencias)}</dd>` : ''}`;
    $('#pedido-sem-briefing').hidden = true;
  } else {
    resumo.innerHTML = '';
    $('#pedido-sem-briefing').hidden = false;
  }
  const temImagem = !!br?.imagem;
  $('#linha-imagem').hidden = !temImagem;
  f.imagem.checked = temImagem;
  $('#aviso-envio').textContent = '';
  $('#aviso-envio').className = 'aviso';
  f.querySelector('[type=submit]').disabled = false;
  f.querySelector('[type=submit]').hidden = false;
  $('#d-enviar-pedido').showModal();
}

async function enviar(e) {
  e.preventDefault();
  const f = e.target;
  const br = opcoes.briefing();
  const b = br?.b;
  const botao = f.querySelector('[type=submit]');
  const corte = (t, n) => (t ? String(t).slice(0, n) : null);
  const pedido = {
    nome_cliente: corte(f.nome.value.trim(), 80),
    contato: corte(f.contato.value.trim(), 120),
    mensagem: corte(f.mensagem.value.trim(), 1500),
    estilo: corte(b?.estilo, 80),
    estilo_chave: corte(br?.chave, 40),
    estilos_apoio: corte(b?.estilos_secundarios?.join(', '), 200),
    composicao: corte(b?.composicao, 80),
    regiao: corte(b?.regiao, 120),
    tamanho: corte(b?.tamanho, 200),
    referencias: corte(b?.referencias, 1000),
  };
  if (!b && !pedido.mensagem) {
    $('#aviso-envio').textContent = 'Sem o quiz, conte na mensagem o que você quer tatuar.';
    $('#aviso-envio').className = 'aviso erro';
    return;
  }
  botao.disabled = true;
  botao.textContent = 'Enviando…';
  try {
    const r = await dados.enviarPedido(escolhido.id, pedido, f.imagem.checked && br?.imagem ? br.imagem : null);
    $('#aviso-envio').textContent = r.simulado
      ? `Pedido simulado: ${escolhido.nome_artistico} é um estúdio de exemplo da demonstração.`
      : `Pedido enviado para ${escolhido.nome_artistico}. O contato vem por ${pedido.contato}.${r.comImagem ? '' : ' A imagem do provador não foi junto.'}`;
    $('#aviso-envio').className = 'aviso ok';
    botao.hidden = true;
  } catch (err) {
    $('#aviso-envio').textContent = mensagemDeErro(err);
    $('#aviso-envio').className = 'aviso erro';
    botao.disabled = false;
  } finally {
    botao.textContent = 'Enviar pedido';
  }
}
