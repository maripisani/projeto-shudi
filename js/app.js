// Navegação e telas do protótipo.
import { ESTILOS, COMPOSICOES, REGIOES, PERGUNTAS } from './dados.js';
import { resultado, precisaDesempate } from './quiz.js';
import { urlDaArte } from './artes.js';
import { boasVindas, responder, gerarBriefing } from './agente.js';
import { novaConversa, abertura, conversar, somarPistas, sugestao, NA } from './conversa.js';
import { textoDoPdf, pistasDoResumo, pareceResumo, LINK_CONSULTORA_GPT } from './resumo-pdf.js';
import { leituraRapida, carregarIA, leituraIA, iaPronta, resumo as resumoFotos } from './fotos.js';
import { iniciarPedidos, mostrarTatuadores } from './pedido.js';
import { CAMPOS_MEDIDA } from './medidas.js';
import { editarFoto } from './foto-arte.js';
import { abrirSalvarEMandar } from './compartilhar.js';

const $ = (s) => document.querySelector(s);
const salvo = JSON.parse(localStorage.getItem('prototipo-tattoo') || '{}');

const app = {
  respostas: {},
  passo: 0,
  desempate: null,
  emDesempate: null,
  perfil: salvo.perfil || null,
  // o resultado do quiz fica guardado à parte para cruzar com a conversa, as fotos e o PDF
  quiz: salvo.quiz || (salvo.perfil && !salvo.perfil.origem ? salvo.perfil : null),
  nome: salvo.nome || '',
  desbloqueado: !!salvo.perfil,
  provador: null,
  chatIniciado: false,
};

function guardar() {
  localStorage.setItem('prototipo-tattoo', JSON.stringify({ perfil: app.perfil, quiz: app.quiz, nome: app.nome }));
}

// ---------- navegação ----------
function ir(tela) {
  if ((tela === 'resultado' || tela === 'consultora') && !app.desbloqueado) tela = app.perfil ? 'previa' : 'quiz';
  if (tela === 'quiz' && app.passo >= PERGUNTAS.length && !app.emDesempate) {
    app.respostas = {};
    app.passo = 0;
    app.desempate = null;
  }
  if (tela === 'quiz' && app.passo === 0 && !app.emDesempate) mostrarPergunta();
  document.querySelectorAll('.tela').forEach((t) => t.classList.toggle('ativa', t.id === tela));
  document.querySelectorAll('.abas button').forEach((b) => b.classList.toggle('atual', b.dataset.ir === tela));
  if (tela === 'consultora') iniciarChat();
  if (tela === 'conversa') iniciarConversa();
  if (tela === 'provador') abrirProvador();
  if (tela === 'tatuadores') mostrarTatuadores();
  else if (app.provador && document.querySelector('#provador').dataset.visto) {
    // guarda a última vista do corpo para o briefing antes de esconder o 3D
    app.ultimaImagem = app.provador.capturarImagem();
    app.provador.pausar(true);
  }
  if (tela === 'provador') document.querySelector('#provador').dataset.visto = '1';
  window.scrollTo({ top: 0, behavior: 'smooth' });
  history.replaceState(null, '', '#' + tela);
}

function atualizarAbas() {
  document.querySelectorAll('[data-precisa="resultado"]').forEach((b) => (b.disabled = !app.desbloqueado));
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ir]');
  if (b && !b.disabled) ir(b.dataset.ir);
});

// ---------- início ----------
function montarVitrine() {
  const v = $('#vitrine');
  for (const [k, e] of Object.entries(ESTILOS)) {
    const f = document.createElement('figure');
    f.innerHTML = `<img src="${urlDaArte(k, 1)}" alt="Exemplo de ${e.curto}"><figcaption>${e.curto}</figcaption>`;
    v.appendChild(f);
  }
}

// ---------- quiz ----------
function mostrarPergunta() {
  const total = PERGUNTAS.length;
  let p;
  if (app.emDesempate) {
    const [a, b] = app.emDesempate;
    p = {
      titulo: 'Quase lá! Qual dessas duas tem mais a sua cara?',
      tipo: 'imagens',
      opcoes: [
        { texto: ESTILOS[a].curto, arte: a, chave: a },
        { texto: ESTILOS[b].curto, arte: b, chave: b },
      ],
    };
    $('#contador').textContent = 'Pergunta de desempate';
    $('#barra').style.width = '100%';
  } else {
    p = PERGUNTAS[app.passo];
    $('#contador').textContent = `Pergunta ${app.passo + 1} de ${total}`;
    $('#barra').style.width = `${(app.passo / total) * 100}%`;
  }
  $('#pergunta').textContent = p.titulo;
  const box = $('#opcoes');
  box.className = 'opcoes' + (p.tipo === 'imagens' ? ' imagens' : '');
  box.innerHTML = '';
  p.opcoes.forEach((op, i) => {
    const b = document.createElement('button');
    b.className = 'opcao';
    b.innerHTML = (op.arte ? `<img src="${urlDaArte(op.arte, 2)}" alt="">` : '') + `<span>${op.texto}</span>`;
    b.onclick = () => responderPergunta(app.emDesempate ? op.chave : i);
    box.appendChild(b);
  });
  $('#voltar').style.visibility = app.passo > 0 || app.emDesempate ? 'visible' : 'hidden';
}

function responderPergunta(valor) {
  if (app.emDesempate) {
    app.desempate = valor;
    app.emDesempate = null;
    return concluirQuiz();
  }
  app.respostas[PERGUNTAS[app.passo].id] = valor;
  app.passo++;
  if (app.passo < PERGUNTAS.length) return mostrarPergunta();
  const empate = precisaDesempate(app.respostas);
  if (empate) {
    app.emDesempate = empate;
    return mostrarPergunta();
  }
  concluirQuiz();
}

$('#voltar').onclick = () => {
  if (app.emDesempate) app.emDesempate = null;
  else if (app.passo > 0) app.passo--;
  mostrarPergunta();
};

function concluirQuiz() {
  app.perfil = resultado(app.respostas, app.desempate);
  app.quiz = app.perfil;
  app.desbloqueado = false;
  app.chatIniciado = false;
  $('#mensagens').innerHTML = '';
  $('#previa-estilo').textContent = ESTILOS[app.perfil.principal].nome;
  atualizarAbas();
  ir('previa');
}

function reiniciarQuiz() {
  app.respostas = {};
  app.passo = 0;
  app.desempate = null;
  app.emDesempate = null;
  ir('quiz');
}
$('#refazer').onclick = reiniciarQuiz;

// ---------- desbloqueio ----------
$('#form-desbloqueio').addEventListener('submit', (e) => {
  e.preventDefault();
  const dados = new FormData(e.target);
  app.nome = (dados.get('nome') || '').toString().trim();
  app.desbloqueado = true;
  // PROTÓTIPO: aqui o app real enviaria o contato e os consentimentos ao backend.
  guardar();
  mostrarResultado();
  atualizarAbas();
  ir('resultado');
});

// ---------- resultado ----------
function mostrarResultado() {
  const p = app.perfil;
  const est = ESTILOS[p.principal];
  $('#res-arte').src = urlDaArte(p.principal, 1);
  $('#res-ola').textContent = app.nome ? `${app.nome}, seu perfil é` : 'Seu perfil é';
  $('#res-perfil').textContent = p.perfil;
  $('#res-descricao').textContent = est.descricao;
  $('#res-afinidade').innerHTML = [p.principal, ...p.secundarios]
    .map((k) => `<div class="barra-afinidade"><span>${ESTILOS[k].curto}</span><span><i style="width:${p.afinidade[k]}%"></i></span><span>${p.afinidade[k]}%</span></div>`)
    .join('');
  $('#res-composicao').innerHTML = `<strong>${COMPOSICOES[p.composicao].nome}</strong><br>${COMPOSICOES[p.composicao].descricao}`;
  $('#res-regiao').innerHTML = `<strong>${REGIOES[p.regiao].nome}</strong><br>Você pode testar outras regiões no provador.`;
}

// ---------- consultora ----------
function negrito(t) {
  const esc = t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return esc.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

function adicionarMensagem(quem, texto, extraHtml = '') {
  const m = document.createElement('div');
  m.className = 'msg ' + quem;
  m.innerHTML = negrito(texto) + extraHtml;
  $('#mensagens').appendChild(m);
  $('#mensagens').scrollTop = 1e6;
}

function mostrarSugestoes(lista = []) {
  const box = $('#sugestoes');
  box.innerHTML = '';
  lista.forEach((s) => {
    const b = document.createElement('button');
    b.textContent = s;
    b.onclick = () => enviarChat(s);
    box.appendChild(b);
  });
}

function iniciarChat() {
  if (app.chatIniciado || !app.perfil) return;
  app.chatIniciado = true;
  const r = boasVindas(app.perfil);
  adicionarMensagem('agente', r.texto);
  mostrarSugestoes(r.sugestoes);
}

function enviarChat(texto) {
  if (!texto.trim()) return;
  adicionarMensagem('pessoa', texto);
  mostrarSugestoes([]);
  setTimeout(() => {
    const r = responder(texto, app.perfil);
    let extra = '';
    if (r.acao?.tipo === 'gerar_briefing') {
      const b = gerarBriefing(app.perfil, ajustesDoProvador());
      extra = `<pre>${textoBriefing(b)}</pre>`;
    }
    adicionarMensagem('agente', r.texto, extra);
    mostrarSugestoes(r.sugestoes);
    if (r.acao?.tipo === 'abrir_no_provador') {
      guardar();
      setTimeout(async () => {
        ir('provador');
        await abrirProvador();
        if (!app.provador) return;
        if (r.acao.estilo) app.provador.atualizar({ estilo: r.acao.estilo, secundarios: app.perfil.secundarios });
        if (r.acao.novaVariacao) app.provador.novaVariacao();
        sincronizarPainel();
      }, 700);
    }
  }, 450);
}

$('#form-chat').addEventListener('submit', (e) => {
  e.preventDefault();
  const i = $('#texto-chat');
  enviarChat(i.value);
  i.value = '';
});

// ---------- conversa livre e fotos (demonstração, sem quiz) ----------
const conv = { est: novaConversa(), iniciada: false, fotos: [], contrib: {}, quizContrib: {}, resumos: 0 };
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function msgConv(quem, texto, extraHtml = '') {
  const m = document.createElement('div');
  m.className = 'msg ' + quem;
  m.innerHTML = negrito(texto) + extraHtml;
  $('#conv-mensagens').appendChild(m);
  $('#conv-mensagens').scrollTop = 1e6;
  return m;
}

function chipsConv(lista = []) {
  const box = $('#conv-sugestoes');
  box.innerHTML = '';
  lista.forEach((s) => {
    const b = document.createElement('button');
    b.textContent = s;
    b.onclick = () => enviarConv(s);
    box.appendChild(b);
  });
  // os chips encolhem a área das mensagens: volta para a última
  $('#conv-mensagens').scrollTop = 1e6;
}

function iniciarConversa() {
  if (conv.iniciada) return;
  conv.iniciada = true;
  const r = abertura();
  msgConv('agente', r.texto);
  chipsConv(r.sugestoes);
}

function recomecarConversa() {
  conv.est = novaConversa();
  conv.fotos = [];
  conv.contrib = {};
  conv.quizContrib = {};
  conv.resumos = 0;
  conv.iniciada = false;
  $('#conv-mensagens').innerHTML = '';
  iniciarConversa();
}

// Usa o que saiu da conversa como resultado (no lugar do quiz) e no provador.
function usarPerfilDaConversa(p) {
  app.perfil = p;
  app.chatIniciado = false;
  $('#mensagens').innerHTML = '';
  $('#previa-estilo').textContent = ESTILOS[p.principal].nome;
  guardar();
  if (app.desbloqueado) mostrarResultado();
  if (app.provador) {
    app.provador.atualizar({ estilo: p.principal, secundarios: p.secundarios, composicao: p.composicao, regiao: p.regiao });
    sincronizarPainel();
  }
}

function enviarConv(texto) {
  if (!texto.trim()) return;
  if (texto === 'Mandar mais fotos' || texto === 'Mandar fotos também') return $('#conv-fotos').click();
  if (texto === 'Enviar resumo em PDF') return $('#conv-pdf').click();
  if (pareceResumo(texto)) {
    msgConv('pessoa', 'Resumo colado da consultora no ChatGPT');
    chipsConv([]);
    return setTimeout(() => aplicarResumo(texto, 'o resumo que você colou'), 350);
  }
  msgConv('pessoa', texto);
  chipsConv([]);
  if (texto === 'Sim, analisar com IA') return setTimeout(analisarComIA, 300);

  if (texto === 'Agora não') {
    setTimeout(() => {
      msgConv('agente', 'Tudo bem, fico com a leitura rápida. Se quiser, me conta mais com palavras ou manda outras fotos.');
      chipsConv(['Qual estilo combina comigo?']);
    }, 350);
    return;
  }
  setTimeout(() => {
    const r = conversar(texto, conv.est);
    if (r.acao === 'recomecar') return recomecarConversa();
    if (r.acao === 'provador') {
      usarPerfilDaConversa(r.perfil);
      msgConv('agente', `Abrindo o provador com uma arte de exemplo em ${ESTILOS[r.perfil.principal].curto}.`);
      setTimeout(() => ir('provador'), 600);
      return;
    }
    if (r.acao === 'resultado') {
      usarPerfilDaConversa(r.perfil);
      if (app.desbloqueado) {
        mostrarResultado();
        ir('resultado');
      } else ir('previa');
      return;
    }
    msgConv('agente', r.texto);
    chipsConv(r.sugestoes);
  }, 450);
}

$('#form-conv').addEventListener('submit', (e) => {
  e.preventDefault();
  const i = $('#texto-conv');
  enviarConv(i.value);
  i.value = '';
});

function barrasHtml(nomes) {
  return `<div class="leitura">${nomes
    .map((n) => `<div class="linha"><span>${esc(n.nome)}</span><span class="barra-fundo"><span class="barra-cheia" style="display:block;width:${n.pct}%"></span></span><small>${n.pct}%</small></div>`)
    .join('')}</div>`;
}

// As fotos entram na conta da conversa como mais uma pista; a leitura da IA substitui a rápida.
function somarFotosNaConversa() {
  const { total } = resumoFotos(conv.fotos);
  const est = conv.est;
  for (const [k, v] of Object.entries(conv.contrib)) est.e[k] -= v;
  conv.contrib = {};
  for (const [k, v] of Object.entries(total)) {
    conv.contrib[k] = v * 10;
    est.e[k] += v * 10;
  }
  est.temas.add('visual');
  est.entendi = est.entendi.filter((x) => !x.startsWith('as fotos'));
  const top = Object.entries(total).sort((a, b) => b[1] - a[1])[0][0];
  est.entendi.push(`as fotos, que puxam para ${ESTILOS[top].curto}`);
}

function comparaQuiz(chave) {
  const p = app.quiz;
  if (!p) return '';
  return p.principal === chave
    ? ` Bate com o seu quiz, que também deu ${ESTILOS[chave].curto}.`
    : ` No seu quiz deu ${ESTILOS[p.principal].curto}, então vale conversar com o tatuador sobre os dois.`;
}

async function receberFotos(arquivos) {
  const lista = [...arquivos].filter((a) => a.type.startsWith('image/')).slice(0, 6);
  if (!lista.length) return;
  iniciarConversa();
  chipsConv([]);
  let fotos;
  try {
    fotos = await leituraRapida(lista);
  } catch (err) {
    msgConv('agente', 'Não consegui abrir essas fotos. Tente outro arquivo de imagem (JPG ou PNG).');
    return;
  }
  msgConv('pessoa', lista.length > 1 ? `${lista.length} fotos` : '1 foto', `<div class="fotos-msg">${fotos.map((f) => `<img src="${f.url}" alt="Foto enviada" />`).join('')}</div>`);
  conv.fotos.push(...fotos);
  conv.fotos = conv.fotos.slice(-12);
  if (iaPronta()) return analisarComIA();
  const r = resumoFotos(fotos);
  const porFoto = fotos.map((f) => `<div class="por-foto"><img src="${f.url}" alt="" /> ${esc(f.familia)}</div>`).join('');
  somarFotosNaConversa();
  setTimeout(() => {
    msgConv(
      'agente',
      `Leitura rápida, pelas cores e pelo traço: o que mais aparece é **${r.nomes[0].nome}**.${comparaQuiz(r.nomes[0].chave)} Quer que a IA olhe com mais calma? Ela roda aqui no aparelho e baixa um modelo de cerca de 50 MB na primeira vez (melhor no wi-fi); depois fica guardado.`,
      barrasHtml(r.nomes) + porFoto,
    );
    chipsConv(['Sim, analisar com IA', 'Agora não', 'Qual estilo combina comigo?']);
  }, 400);
}

$('#conv-fotos').addEventListener('change', (e) => {
  receberFotos(e.target.files);
  e.target.value = '';
});

async function analisarComIA() {
  const fotos = conv.fotos;
  if (!fotos.length) {
    msgConv('agente', 'Manda uma ou mais fotos pelo botão de câmera e eu olho.');
    return;
  }
  const aviso = msgConv('agente', iaPronta() ? 'Olhando suas fotos com a IA…' : 'Preparando a IA no seu aparelho…');
  try {
    await carregarIA((pct, mb) => {
      aviso.innerHTML = negrito(`Baixando a IA para o seu aparelho: ${pct}% de ${mb} MB. Isso só acontece na primeira vez.`);
    });
    aviso.innerHTML = negrito('Olhando suas fotos com a IA…');
    await leituraIA(fotos);
  } catch (err) {
    console.error(err);
    aviso.innerHTML = negrito('Não consegui carregar a IA agora (pode ser a conexão ou o navegador). Fico com a leitura rápida, que já entrou na conta.');
    chipsConv(['Qual estilo combina comigo?']);
    return;
  }
  const r = resumoFotos(fotos);
  somarFotosNaConversa();
  const porFoto = fotos
    .map((f) => {
      const [k, v] = Object.entries(f.afinidadeIA).sort((a, b) => b[1] - a[1])[0];
      return `<div class="por-foto"><img src="${f.url}" alt="" /> ${esc(ESTILOS[k].curto)}</div>`;
    })
    .join('');
  aviso.innerHTML = negrito(
    `Pela IA, suas fotos puxam para **${r.nomes[0].nome}**, depois ${r.nomes[1].nome} e ${r.nomes[2].nome}.${comparaQuiz(r.nomes[0].chave)} Ela confunde estilos parecidos, como tribal e cybertribal, então use como ponto de partida.`,
  ) + barrasHtml(r.nomes) + porFoto;
  $('#conv-mensagens').scrollTop = 1e6;
  chipsConv(['Qual estilo combina comigo?', 'Mandar mais fotos']);
}

// ---------- resumo da consultora no ChatGPT (PDF ou texto colado) ----------
const NOME_CAMPO_CURTO = { gosta: 'Gosta', naogosta: 'Não gosta', temas: 'Temas', cor: 'Cor', traco: 'Traço', composicao: 'Composição', local: 'Local', tamanho: 'Tamanho', referencias: 'Referências' };

// O quiz entra na conta com o peso da afinidade de cada estilo (até 4 pontos), uma vez só.
function somarQuizNaConversa() {
  const est = conv.est;
  for (const [k, v] of Object.entries(conv.quizContrib)) est.e[k] -= v;
  conv.quizContrib = {};
  const q = app.quiz;
  if (!q || !q.afinidade) return false;
  for (const [k, v] of Object.entries(q.afinidade)) {
    conv.quizContrib[k] = (v / 100) * 4;
    est.e[k] += conv.quizContrib[k];
  }
  if (!est.entendi.some((x) => x.startsWith('seu quiz'))) est.entendi.push(`seu quiz, que deu ${ESTILOS[q.principal].curto}`);
  return true;
}

// Cada resumo novo substitui o anterior: a conta recomeça com o resumo, as fotos e o quiz.
function aplicarResumo(texto, origem) {
  const r = pistasDoResumo(texto);
  const achouAlgo = r.itens.some((it) => it.achadas.length);
  if (!achouAlgo) {
    msgConv('agente', 'Não achei o resumo de estilo nesse arquivo. Peça à consultora no ChatGPT o "RESUMO SHUDI" e mande de novo, em PDF ou colando o texto aqui.');
    chipsConv(['Enviar resumo em PDF']);
    return;
  }
  conv.est = novaConversa();
  conv.contrib = {};
  conv.quizContrib = {};
  if (conv.fotos.length) somarFotosNaConversa();
  const est = conv.est;
  const linhas = [];
  for (const { campo, achadas } of r.itens) {
    const novas = somarPistas(est, achadas, { peso: 1.5, inverter: !!campo.inverter });
    if (campo.chave === 'tamanho') est.tamanho = campo.valor;
    if (campo.chave === 'referencias') est.referencias = campo.valor;
    if (campo.chave !== 'texto') linhas.push(`<li><strong>${esc(NOME_CAMPO_CURTO[campo.chave] || campo.nome)}:</strong> ${esc(campo.valor)}</li>`);
  }
  conv.resumos += 1;
  est.entendi = est.entendi.filter((x) => !x.startsWith('o resumo do ChatGPT'));
  const temQuiz = somarQuizNaConversa();
  const fontes = [];
  if (conv.fotos.length) fontes.push(conv.fotos.length > 1 ? `as suas ${conv.fotos.length} fotos` : 'a sua foto');
  if (temQuiz) fontes.push('o seu quiz');
  const lista = fontes.length > 1 ? fontes.slice(0, -1).join(', ') + ' e ' + fontes[fontes.length - 1] : fontes[0] || '';

  const p = sugestao(est).perfil;
  const top = [p.principal, ...p.secundarios].map((k) => ({ nome: ESTILOS[k].curto, pct: p.afinidade[k] }));
  const aviso = r.formatoCombinado ? '' : ' Não achei o resumo no formato combinado, então li o texto inteiro; confira se faz sentido.';
  msgConv(
    'agente',
    `Li ${origem}${lista ? ' e cruzei com ' + lista : ''}.${aviso} O estilo que mais combina é **${ESTILOS[p.principal].nome}**. Para a composição, **${COMPOSICOES[p.composicao].nome.toLowerCase()}**, ${NA[p.regiao]} **${REGIOES[p.regiao].nome.toLowerCase()}**.${comparaQuiz(p.principal)}`,
    (linhas.length ? `<ul class="resumo-lido">${linhas.join('')}</ul>` : '') + barrasHtml(top),
  );
  chipsConv(['Ver no corpo 3D', 'Ver meu resultado completo', 'Por que esse estilo?', 'Mandar fotos também']);
}

async function receberPdf(arquivo) {
  if (!arquivo) return;
  ir('conversa');
  iniciarConversa();
  chipsConv([]);
  msgConv('pessoa', `📄 ${arquivo.name}`);
  const aviso = msgConv('agente', 'Lendo o seu resumo…');
  let texto;
  try {
    texto = await textoDoPdf(arquivo);
  } catch (err) {
    console.error(err);
    aviso.innerHTML = negrito('Não consegui abrir esse PDF. Tente baixar de novo o resumo no ChatGPT, ou copie o texto do resumo e cole aqui no chat.');
    chipsConv(['Enviar resumo em PDF']);
    return;
  }
  aviso.remove();
  if (!texto.trim()) {
    msgConv('agente', 'Esse PDF não tem texto que eu consiga ler (parece ser uma imagem). Copie o texto do resumo e cole aqui no chat.');
    return;
  }
  aplicarResumo(texto, 'o seu resumo');
}

$('#conv-pdf').addEventListener('change', (e) => {
  receberPdf(e.target.files[0]);
  e.target.value = '';
});
document.querySelectorAll('[data-pdf]').forEach((b) =>
  b.addEventListener('click', () => {
    ir('conversa');
    $('#conv-pdf').click();
  }),
);
const linkGpt = $('#link-gpt');
if (LINK_CONSULTORA_GPT) linkGpt.href = LINK_CONSULTORA_GPT;
else
  linkGpt.addEventListener('click', (e) => {
    e.preventDefault();
    iniciarConversa();
    msgConv('agente', 'O link da consultora no ChatGPT chega em breve. Enquanto isso, dá para conversar comigo aqui ou mandar fotos.');
  });

// ---------- briefing ----------
const NOME_DA_PARTE = {
  antebracoD: 'Antebraço direito', antebracoE: 'Antebraço esquerdo', bracoD: 'Braço direito', bracoE: 'Braço esquerdo',
  tronco: 'Tronco', coxaD: 'Coxa direita', coxaE: 'Coxa esquerda', canelaD: 'Perna direita', canelaE: 'Perna esquerda',
};

// O que a pessoa ajustou no provador entra no briefing.
function ajustesDoProvador() {
  if (!app.provador || !document.querySelector('#provador').dataset.visto) return {};
  const s = app.provador.estado;
  const aj = {
    estilo: s.estilo,
    composicao: s.composicao,
    tamanho: `${app.provador.tamanhoInfo().texto} no provador (${app.provador.tamanhoInfo().rotulo}); medida final com o tatuador`,
  };
  if (s.medidasCliente) aj.medidas = textoMedidas(s.medidasCliente);
  if (s.foto) aj.arte = 'Imagem enviada pela pessoa';
  if (s.pontoManual) aj.regiaoTexto = `${NOME_DA_PARTE[s.pontoManual.parte] || 'Corpo'} (posição marcada no provador)`;
  else if (s.composicao === 'manga') aj.regiaoTexto = 'Braço inteiro';
  else if (s.composicao === 'meiamanga') aj.regiaoTexto = 'Antebraço inteiro';
  else if (s.composicao === 'patchwork') aj.regiaoTexto = 'Braço e perna (peças avulsas)';
  else aj.regiao = s.regiao;
  return aj;
}

function textoBriefing(b) {
  return [
    `Estilo: ${b.estilo}`,
    `Estilos de apoio: ${b.estilos_secundarios.join(', ')}`,
    `Composição: ${b.composicao}`,
    `Região: ${b.regiao}`,
    `Tamanho: ${b.tamanho}`,
    ...(b.medidas_cliente ? [`Medidas do cliente: ${b.medidas_cliente}`] : []),
    ...(b.arte ? [`Arte: ${b.arte}`] : []),
    ...(b.referencias ? [`Referências: ${b.referencias}`] : []),
    `Observações: ${b.observacoes}`,
  ].join('\n');
}

function abrirBriefing() {
  if (!app.perfil) return;
  const b = gerarBriefing(app.perfil, ajustesDoProvador());
  $('#briefing-dados').innerHTML = [
    ['Estilo', b.estilo],
    ['Estilos de apoio', b.estilos_secundarios.join(', ')],
    ['Composição', b.composicao],
    ['Região', b.regiao],
    ['Tamanho', b.tamanho],
    ...(b.medidas_cliente ? [['Medidas do cliente', b.medidas_cliente]] : []),
    ...(b.arte ? [['Arte', b.arte]] : []),
    ...(b.referencias ? [['Referências', b.referencias]] : []),
    ['Observações', b.observacoes],
  ]
    .map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`)
    .join('');
  const img = $('#briefing-img');
  const vista = $('#provador').classList.contains('ativa') && app.provador ? app.provador.capturarImagem() : app.ultimaImagem;
  if (vista) {
    img.src = vista;
    img.hidden = false;
  } else img.hidden = true;
  $('#copiar-briefing').onclick = async () => {
    try {
      await navigator.clipboard.writeText(textoBriefing(b));
      $('#copiar-briefing').textContent = 'Copiado!';
    } catch {
      $('#copiar-briefing').textContent = 'Não foi possível copiar';
    }
  };
  $('#copiar-briefing').textContent = 'Copiar texto';
  $('#briefing').showModal();
}
$('#abrir-briefing').onclick = abrirBriefing;
$('#briefing-para-tatuador').onclick = () => {
  $('#briefing').close();
  ir('tatuadores');
};

// O briefing que vai junto quando a pessoa manda o pedido a um tatuador.
function briefingAtual() {
  if (!app.perfil) return null;
  const aj = ajustesDoProvador();
  const b = gerarBriefing(app.perfil, aj);
  const imagem = $('#provador').classList.contains('ativa') && app.provador ? app.provador.capturarImagem() : app.ultimaImagem || null;
  return { b, chave: aj.estilo || app.perfil.principal, imagem };
}
iniciarPedidos({ briefing: briefingAtual, nome: () => app.nome, ir });

// ---------- provador 3D ----------
let promessaProvador = null;
function abrirProvador() {
  if (!promessaProvador) promessaProvador = criarProvadorUmaVez();
  return promessaProvador.then(() => {
    if (!app.provador) return;
    app.provador.pausar(false);
    app.provador.redimensionar();
  });
}

async function criarProvadorUmaVez() {
  try {
    const mod = await import('./provador3d.js');
    const texto = $('#carregando-texto');
    app.provador = await mod.criarProvador($('#palco'), (pct) => {
      texto.textContent = `Preparando o corpo 3D… ${pct}%`;
    });
    $('#carregando').remove();
    montarPainel(mod);
    if (app.perfil) {
      app.provador.atualizar({
        estilo: app.perfil.principal,
        secundarios: app.perfil.secundarios,
        composicao: app.perfil.composicao,
        regiao: app.perfil.regiao,
      });
    }
    app.provador.aoMudar = sincronizarPainel;
    sincronizarPainel();
    window.__provador = app.provador; // para testes
  } catch (err) {
    console.error(err);
    const c = $('#carregando');
    if (c) c.remove();
    $('#aviso-3d').hidden = false;
  }
}

function botoes(box, itens, aoClicar) {
  box.innerHTML = '';
  for (const [chave, rotulo] of itens) {
    const b = document.createElement('button');
    b.textContent = rotulo;
    b.dataset.chave = chave;
    b.onclick = () => aoClicar(chave);
    box.appendChild(b);
  }
}

function bolinhas(box, cores, rotulo, aoClicar) {
  box.innerHTML = '';
  cores.forEach((cor, i) => {
    const b = document.createElement('button');
    b.style.background = cor;
    b.dataset.chave = cor;
    b.setAttribute('aria-label', `${rotulo} ${i + 1}`);
    b.onclick = () => aoClicar(cor);
    box.appendChild(b);
  });
}

// Mostra o valor como "pontos" para a direita ou esquerda do meio, sem número técnico.
function textoDoValor(v, min, max) {
  const meio = (min + max) / 2;
  const p = Math.round(((v - meio) / (max - meio)) * 100);
  return p === 0 ? 'meio' : p > 0 ? `+${p}` : `${p}`;
}

function controles(box, lista) {
  const pv = app.provador;
  box.innerHTML = '';
  for (const [chave, rotulo, esq, dir, min, max] of lista) {
    const d = document.createElement('div');
    d.className = 'controle';
    d.innerHTML = `
      <div class="controle-topo"><strong>${rotulo}</strong><span data-valor="${chave}"></span></div>
      <input type="range" id="aj-${chave}" min="${min}" max="${max}" step="0.01" aria-label="${rotulo}" />
      <div class="controle-pontas"><span>${esq}</span><span>${dir}</span></div>`;
    d.querySelector('input').oninput = (e) => {
      pv.atualizar({ [chave]: parseFloat(e.target.value) });
      sincronizarPainel();
    };
    box.appendChild(d);
  }
}

function montarPainel({ CORPOS, GRUPOS, TONS_DE_PELE, CORES_DE_ROUPA, CORES_DE_CABELO, AJUSTES }) {
  const pv = app.provador;
  const mudar = (m) => { pv.atualizar(m); sincronizarPainel(); };

  // guias do painel
  document.querySelectorAll('.guias button').forEach((b) => {
    b.onclick = () => {
      document.querySelectorAll('.guias button').forEach((x) => x.classList.toggle('atual', x === b));
      document.querySelectorAll('.guia').forEach((g) => g.classList.toggle('ativa', g.id === b.dataset.guia));
    };
  });
  document.querySelectorAll('#vistas button').forEach((b) => (b.onclick = () => pv.vista(b.dataset.vista)));

  botoes($('#grupos'), Object.entries(GRUPOS).map(([k, g]) => [k, g.nome]), (k) => mudar({ grupo: k }));
  botoes($('#corpos'), Object.entries(CORPOS).map(([k, c]) => [k, c.nome]), (k) => mudar({ corpo: k }));
  document.querySelectorAll('#corpos button').forEach((b) => (b.dataset.grupo = CORPOS[b.dataset.chave].grupo));
  controles($('#ajustes-principais'), AJUSTES.principais);
  controles($('#ajustes-detalhes'), AJUSTES.detalhes);
  $('#aleatorio').onclick = () => { pv.aleatorio(); sincronizarPainel(); };
  $('#zerar-detalhes').onclick = () => mudar(Object.fromEntries(AJUSTES.detalhes.map((d) => [d[0], 0])));

  bolinhas($('#tons'), TONS_DE_PELE, 'Tom de pele', (t) => mudar({ tom: t }));
  bolinhas($('#cabelos'), CORES_DE_CABELO, 'Cor do cabelo', (c) => mudar({ cabelo: c, semCabelo: false }));
  bolinhas($('#roupas'), CORES_DE_ROUPA, 'Cor da roupa', (c) => mudar({ roupa: c }));
  $('#sem-cabelo').onchange = (e) => mudar({ semCabelo: e.target.checked });
  $('#com-top').onchange = (e) => mudar({ top: e.target.checked });

  botoes($('#regioes'), Object.entries(REGIOES).map(([k, r]) => [k, r.nome]), (k) => mudar({ regiao: k, composicao: 'unica', tamanho: 1 })); // cada região começa no tamanho típico dela
  $('#sel-estilo').innerHTML = Object.entries(ESTILOS).map(([k, e]) => `<option value="${k}">${e.curto}</option>`).join('');
  $('#sel-composicao').innerHTML = ['unica', 'patchwork', 'manga', 'meiamanga']
    .map((k) => `<option value="${k}">${COMPOSICOES[k].nome}</option>`)
    .join('');
  $('#sel-estilo').onchange = (e) => pv.atualizar({ estilo: e.target.value });
  $('#sel-composicao').onchange = (e) => mudar({ composicao: e.target.value, tamanho: 1 });
  $('#giro').oninput = (e) => pv.atualizar({ giro: parseFloat(e.target.value) });
  // tamanho real: a pessoa escolhe em centímetros
  const mudarCm = (cm) => {
    if (!(cm > 0)) return;
    pv.atualizar({ tamanho: Math.min(80, Math.max(2, cm)) / pv.tamanhoInfo().base });
    sincronizarTamanho();
  };
  $('#tamanho').oninput = (e) => mudarCm(parseFloat(e.target.value));
  $('#tamanho-cm').onchange = (e) => mudarCm(parseFloat(String(e.target.value).replace(',', '.')));
  $('#outra-ref').onclick = () => pv.novaVariacao();
  $('#baixar-img').onclick = () => {
    const b = app.perfil ? gerarBriefing(app.perfil, ajustesDoProvador()) : null;
    const s = pv.estado;
    const linhas = [
      ['Estilo', s.foto ? 'Arte própria' : ESTILOS[s.estilo].nome],
      ['Onde', b ? b.regiao : ajustesDoProvador().regiaoTexto || REGIOES[s.regiao].nome],
      ['Tamanho', `${pv.tamanhoInfo().texto} (${pv.tamanhoInfo().rotulo})`],
      ['Medidas do corpo', s.medidasCliente ? textoMedidas(s.medidasCliente) : null],
    ];
    abrirSalvarEMandar(pv, linhas, 'Olha como ficaria a minha tatuagem. Prévia feita no protótipo do Projeto Shudi.');
  };

  // imagem própria da tatuagem
  $('#foto-tattoo').onchange = async (e) => {
    const arq = e.target.files[0];
    e.target.value = '';
    if (!arq) return;
    try {
      const canvas = await editarFoto(arq);
      if (!canvas) return;
      pv.usarFoto(canvas);
      if (pv.estado.composicao === 'patchwork') pv.atualizar({ composicao: 'unica' });
      sincronizarPainel();
      requestAnimationFrame(() => pv.vista('tatuagem'));
    } catch (err) {
      $('#foto-ativa').hidden = false;
      $('#foto-ativa').textContent = err.message || 'Não consegui abrir essa imagem.';
    }
  };
  $('#tirar-foto').onclick = () => { pv.usarFoto(null); sincronizarPainel(); };

  // medidas do cliente
  $('#campos-medidas').innerHTML = CAMPOS_MEDIDA.map(([k, rotulo, un, min, max]) => `
    <label>${rotulo}<span class="campo"><input type="number" id="med-${k}" min="${min}" max="${max}" step="${k === 'peso' ? 0.5 : 1}" inputmode="decimal" /><span>${un}</span></span></label>`).join('');
  $('#aplicar-medidas').onclick = () => {
    const alvos = {};
    const fora = [];
    for (const [k, rotulo, , min, max] of CAMPOS_MEDIDA) {
      const v = parseFloat(String($('#med-' + k).value).replace(',', '.'));
      if (!(v > 0)) continue;
      if (v < min || v > max) fora.push(`${rotulo.toLowerCase()} (de ${min} a ${max})`);
      else alvos[k] = v;
    }
    const res = $('#resultado-medidas');
    if (fora.length) { res.textContent = `Confira: ${fora.join(', ')}.`; return; }
    if (!Object.keys(alvos).length) { res.textContent = 'Digite pelo menos uma medida.'; return; }
    const botao = $('#aplicar-medidas');
    botao.disabled = true;
    botao.textContent = 'Moldando…';
    res.textContent = '';
    setTimeout(() => {
      const obtido = pv.ajustarMedidas(alvos);
      botao.disabled = false;
      botao.textContent = 'Moldar o corpo';
      sincronizarPainel();
      const longe = Object.keys(alvos).filter((k) => Math.abs(obtido[k] - alvos[k]) > (k === 'peso' ? 2.5 : 2));
      res.textContent = `Corpo moldado: ${textoMedidas(obtido)}.` +
        (longe.length ? ` Não deu para chegar exatamente em ${longe.map((k) => CAMPOS_MEDIDA.find((c) => c[0] === k)[1].toLowerCase()).join(', ')} junto com as outras medidas; ficou o mais perto possível neste modelo.` : '');
    }, 30);
  };
  $('#limpar-medidas').onclick = () => {
    for (const [k] of CAMPOS_MEDIDA) $('#med-' + k).value = '';
    $('#resultado-medidas').textContent = '';
  };
  pv.aoCorpo = () => mostrarMedidasAtuais();
  mostrarMedidasAtuais();
}

// "1,65 m · 68 kg · peito 96 cm · …" (só o que existir)
function textoMedidas(m) {
  const r = (v) => Math.round(v);
  return [
    m.altura ? `${(m.altura / 100).toFixed(2).replace('.', ',')} m` : null,
    m.peso ? `${r(m.peso)} kg` : null,
    m.peito ? `peito ${r(m.peito)} cm` : null,
    m.cintura ? `cintura ${r(m.cintura)} cm` : null,
    m.quadril ? `quadril ${r(m.quadril)} cm` : null,
    m.braco ? `braço ${r(m.braco)} cm` : null,
  ].filter(Boolean).join(' · ');
}

// os campos mostram, em cinza, as medidas do corpo que está na tela
function mostrarMedidasAtuais() {
  if (!app.provador) return;
  const m = app.provador.medidas();
  for (const [k] of CAMPOS_MEDIDA) {
    const inp = $('#med-' + k);
    if (inp) inp.placeholder = String(Math.round(m[k]));
  }
}

function sincronizarTamanho() {
  const info = app.provador.tamanhoInfo();
  const r = $('#tamanho');
  r.min = Math.max(2, Math.round(info.base * 0.4));
  r.max = Math.round(info.base * 2.4);
  r.value = info.cm;
  if (document.activeElement !== $('#tamanho-cm')) $('#tamanho-cm').value = Math.round(info.cm * 2) / 2;
  $('#tamanho-texto').textContent = `${info.texto} no corpo, em tamanho real (${info.rotulo}).`;
}

function sincronizarPainel() {
  if (!app.provador) return;
  const s = app.provador.estado;
  const marcar = (sel, valor) => document.querySelectorAll(sel + ' button').forEach((b) => b.classList.toggle('atual', b.dataset.chave === valor));
  marcar('#grupos', s.grupo);
  marcar('#corpos', s.corpo);
  document.querySelectorAll('#corpos button').forEach((b) => (b.hidden = b.dataset.grupo !== s.grupo));
  marcar('#tons', s.tom);
  marcar('#cabelos', s.semCabelo ? null : s.cabelo);
  marcar('#roupas', s.roupa);
  marcar('#regioes', s.pontoManual || s.composicao !== 'unica' ? null : s.regiao);
  document.querySelectorAll('.controle input').forEach((inp) => {
    const chave = inp.id.replace('aj-', '');
    inp.value = s[chave];
    const rot = document.querySelector(`[data-valor="${chave}"]`);
    if (rot) rot.textContent = textoDoValor(s[chave], parseFloat(inp.min), parseFloat(inp.max));
  });
  $('#sem-cabelo').checked = s.semCabelo;
  $('#com-top').checked = s.top;
  const marcado = $('#ponto-marcado');
  marcado.hidden = !s.pontoManual;
  if (s.pontoManual) marcado.textContent = `Posição marcada à mão: ${NOME_DA_PARTE[s.pontoManual.parte] || 'corpo'}. Escolha uma região para voltar ao automático.`;
  $('#sel-estilo').value = s.estilo;
  $('#sel-composicao').value = ['unica', 'patchwork', 'manga', 'meiamanga'].includes(s.composicao) ? s.composicao : 'unica';
  $('#giro').value = s.giro;
  sincronizarTamanho();
  $('#tirar-foto').hidden = !s.foto;
  $('#foto-ativa').hidden = !s.foto;
  if (s.foto) $('#foto-ativa').textContent = 'Sua imagem está no corpo. Ela fica só no seu aparelho.';
  $('#rotulo-foto-tattoo').firstChild.textContent = s.foto ? 'Trocar a imagem ' : 'Usar uma imagem minha ';
  $('#sel-estilo').disabled = !!s.foto;
}

// ---------- partida ----------
montarVitrine();
atualizarAbas();
if (app.perfil) {
  $('#previa-estilo').textContent = ESTILOS[app.perfil.principal].nome;
  mostrarResultado();
}
const inicial = location.hash.replace('#', '');
ir(['quiz', 'resultado', 'consultora', 'conversa', 'provador', 'tatuadores'].includes(inicial) ? inicial : 'inicio');
