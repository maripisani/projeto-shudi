// Dados da área dos tatuadores e dos pedidos dos clientes.
//
// Dois modos com as mesmas funções:
//   - nuvem: Supabase (login, banco e arquivos), quando js/config.js está preenchido;
//   - demonstração: tudo guardado só neste navegador, para apresentar sem conta nenhuma.

import { SUPABASE_URL, SUPABASE_CHAVE_PUBLICA } from './config.js';
import { comprimir, blobParaDataUrl } from './imagens.js';

export const NA_NUVEM = !!(SUPABASE_URL && SUPABASE_CHAVE_PUBLICA);

export const STATUS = {
  novo: 'Novo',
  em_analise: 'Em análise',
  orcamento: 'Orçamento enviado',
  agendado: 'Agendado',
  recusado: 'Recusado',
  concluido: 'Concluído',
};

// ---------------------------------------------------------------
// Mensagens de erro em português
// ---------------------------------------------------------------
const ERROS = {
  invalid_credentials: 'E-mail ou senha incorretos.',
  email_not_confirmed: 'Falta confirmar o e-mail. Abra o link que enviamos e depois entre.',
  user_already_exists: 'Já existe uma conta com este e-mail. Tente entrar ou recuperar a senha.',
  email_exists: 'Já existe uma conta com este e-mail. Tente entrar ou recuperar a senha.',
  weak_password: 'A senha está fraca. Use pelo menos 8 caracteres, misturando letras e números.',
  over_email_send_rate_limit: 'Muitos e-mails enviados agora. Espere alguns minutos e tente de novo.',
  over_request_rate_limit: 'Muitas tentativas seguidas. Espere um pouco e tente de novo.',
  same_password: 'A nova senha precisa ser diferente da anterior.',
  signup_disabled: 'Novos cadastros estão fechados no momento.',
  validation_failed: 'Confira o e-mail digitado.',
};

export function mensagemDeErro(e) {
  if (!e) return 'Algo deu errado.';
  if (e.code && ERROS[e.code]) return ERROS[e.code];
  const m = String(e.message || e);
  if (/Invalid login credentials/i.test(m)) return ERROS.invalid_credentials;
  if (/Email not confirmed/i.test(m)) return ERROS.email_not_confirmed;
  if (/already registered/i.test(m)) return ERROS.user_already_exists;
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Sem conexão com o servidor. Confira a internet e tente de novo.';
  if (/Password should be/i.test(m)) return ERROS.weak_password;
  if (/exceeded the maximum allowed size|Payload too large/i.test(m)) return 'A imagem ficou grande demais. Tente outra foto.';
  if (/mime type/i.test(m)) return 'Esse tipo de arquivo não é aceito. Use JPG, PNG ou WebP.';
  if (/row-level security|permission denied/i.test(m)) return 'Sem permissão para isso. Se for um tatuador, confira se ele já foi aprovado.';
  if (/QuotaExceeded|quota/i.test(m)) return 'O espaço da demonstração neste navegador acabou. Apague algumas artes.';
  if (/[À-ú]/.test(m)) return m; // mensagens nossas, do banco, já em português
  return 'Algo deu errado: ' + m;
}

function falhar(error) {
  if (error) throw error;
}

function novoId() {
  return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// ---------------------------------------------------------------
// Modo nuvem (Supabase)
// ---------------------------------------------------------------
let clientePromessa = null;

function carregarScript(src) {
  return new Promise((ok, erro) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = ok;
    s.onerror = () => erro(new Error('Não consegui carregar a biblioteca do Supabase.'));
    document.head.appendChild(s);
  });
}

function sb() {
  if (!clientePromessa) {
    clientePromessa = (async () => {
      if (!window.supabase) await carregarScript(new URL('../vendor/supabase/supabase.js', import.meta.url).href);
      return window.supabase.createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      });
    })();
  }
  return clientePromessa;
}

// Endereço para onde os e-mails de confirmação e de nova senha mandam a pessoa.
function enderecoDaArea() {
  return new URL('tatuador.html', location.href.split('#')[0]).href.split('?')[0];
}

const nuvem = {
  async iniciar(aoMudar) {
    const c = await sb();
    c.auth.onAuthStateChange((evento, sessao) => {
      // deixa o Supabase terminar o que está fazendo antes de chamar o banco
      setTimeout(() => aoMudar(evento, sessao?.user ? { id: sessao.user.id, email: sessao.user.email, nome: sessao.user.user_metadata?.nome || '' } : null), 0);
    });
  },
  async entrar(email, senha) {
    const c = await sb();
    const { error } = await c.auth.signInWithPassword({ email, password: senha });
    falhar(error);
  },
  async cadastrar(email, senha, nome) {
    const c = await sb();
    const { data, error } = await c.auth.signUp({
      email,
      password: senha,
      options: { data: { nome }, emailRedirectTo: enderecoDaArea() },
    });
    falhar(error);
    return { precisaConfirmar: !data.session };
  },
  async sair() {
    const c = await sb();
    await c.auth.signOut();
  },
  async recuperarSenha(email) {
    const c = await sb();
    const { error } = await c.auth.resetPasswordForEmail(email, { redirectTo: enderecoDaArea() });
    falhar(error);
  },
  async definirSenha(senha) {
    const c = await sb();
    const { error } = await c.auth.updateUser({ password: senha });
    falhar(error);
  },
  async usuario() {
    const c = await sb();
    const { data } = await c.auth.getSession();
    const u = data.session?.user;
    return u ? { id: u.id, email: u.email, nome: u.user_metadata?.nome || '' } : null;
  },

  async meuPerfil() {
    const c = await sb();
    const u = await this.usuario();
    if (!u) return null;
    const { data, error } = await c.from('tatuadores').select('*').eq('id', u.id).maybeSingle();
    falhar(error);
    return data;
  },
  async criarPerfil(dados) {
    const c = await sb();
    const u = await this.usuario();
    const { error } = await c.from('tatuadores').insert({ id: u.id, ...dados });
    falhar(error);
  },
  async salvarPerfil(dados) {
    const c = await sb();
    const u = await this.usuario();
    const { error } = await c.from('tatuadores').update(dados).eq('id', u.id);
    falhar(error);
  },

  urlDaArte(caminho) {
    return `${SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/public/portfolio/${caminho.split('/').map(encodeURIComponent).join('/')}`;
  },
  async minhasArtes() {
    const c = await sb();
    const u = await this.usuario();
    const { data, error } = await c.from('portfolio').select('*').eq('tatuador_id', u.id).order('criado_em', { ascending: false });
    falhar(error);
    return data.map((a) => ({ ...a, url: this.urlDaArte(a.imagem) }));
  },
  async enviarArte(arquivo, meta) {
    const c = await sb();
    const u = await this.usuario();
    const blob = await comprimir(arquivo, 1600, 0.85);
    const caminho = `${u.id}/${novoId()}.jpg`;
    const up = await c.storage.from('portfolio').upload(caminho, blob, { contentType: 'image/jpeg', upsert: false });
    falhar(up.error);
    const { error } = await c.from('portfolio').insert({ imagem: caminho, ...meta });
    if (error) {
      await c.storage.from('portfolio').remove([caminho]);
      throw error;
    }
  },
  async apagarArte(arte) {
    const c = await sb();
    const { error } = await c.from('portfolio').delete().eq('id', arte.id);
    falhar(error);
    await c.storage.from('portfolio').remove([arte.imagem]);
  },

  async meusPedidos() {
    const c = await sb();
    const { data, error } = await c.from('pedidos').select('*').order('criado_em', { ascending: false });
    falhar(error);
    return data;
  },
  async atualizarPedido(id, campos) {
    const c = await sb();
    const { error } = await c.from('pedidos').update(campos).eq('id', id);
    falhar(error);
  },
  async apagarPedido(pedido) {
    const c = await sb();
    if (pedido.imagem) await c.storage.from('pedidos').remove([pedido.imagem]);
    const { error } = await c.from('pedidos').delete().eq('id', pedido.id);
    falhar(error);
  },
  async imagemDoPedido(pedido) {
    if (!pedido.imagem) return null;
    const c = await sb();
    const { data, error } = await c.storage.from('pedidos').createSignedUrl(pedido.imagem, 600);
    if (error) return null;
    return data.signedUrl;
  },

  // lado do cliente
  async tatuadoresPublicos() {
    const c = await sb();
    const { data: tats, error } = await c
      .from('tatuadores')
      .select('id, nome_artistico, cidade, estilos, bio, instagram')
      .eq('aprovado', true)
      .eq('visivel', true)
      .order('criado_em');
    falhar(error);
    if (!tats.length) return [];
    const { data: artes, error: e2 } = await c
      .from('portfolio')
      .select('id, tatuador_id, imagem, titulo, estilo')
      .in('tatuador_id', tats.map((t) => t.id))
      .order('criado_em', { ascending: false })
      .limit(600);
    falhar(e2);
    return tats.map((t) => ({
      ...t,
      artes: artes.filter((a) => a.tatuador_id === t.id).map((a) => ({ ...a, url: this.urlDaArte(a.imagem) })),
    }));
  },
  async enviarPedido(tatuadorId, dados, imagem) {
    const c = await sb();
    let caminho = null;
    if (imagem) {
      const blob = await comprimir(imagem, 1200, 0.8);
      caminho = `${tatuadorId}/${novoId()}.jpg`;
      const up = await c.storage.from('pedidos').upload(caminho, blob, { contentType: 'image/jpeg', upsert: false });
      if (up.error) caminho = null; // o pedido segue sem a imagem
    }
    const { error } = await c.from('pedidos').insert({ ...dados, tatuador_id: tatuadorId, imagem: caminho, consentimento: true });
    falhar(error);
    return { comImagem: !!caminho || !imagem };
  },
};

// ---------------------------------------------------------------
// Modo demonstração (só neste navegador)
// ---------------------------------------------------------------
const CHAVE_DEMO = 'shudi-area-demo';
const ID_DEMO = 'demo-voce';

function lerDemo() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_DEMO)) || {};
  } catch {
    return {};
  }
}
function gravarDemo(d) {
  localStorage.setItem(CHAVE_DEMO, JSON.stringify(d));
}

let artesExemplo = null;
async function exemplosDemo() {
  if (artesExemplo) return artesExemplo;
  const { urlDaArte } = await import('./artes.js');
  const art = (estilo, v, titulo) => ({ id: `ex-${estilo}-${v}`, url: urlDaArte(estilo, v), titulo, estilo });
  artesExemplo = [
    {
      id: 'exemplo-1',
      nome_artistico: 'Estúdio Exemplo Linha',
      cidade: 'Cidade de exemplo',
      estilos: ['fineline', 'minimalista', 'aquarela'],
      bio: 'Perfil de exemplo da demonstração. No site ligado à nuvem, aqui aparecem os tatuadores aprovados.',
      instagram: '',
      artes: [art('fineline', 1, 'Botânico'), art('minimalista', 2, 'Traço único'), art('aquarela', 1, 'Mancha')],
    },
    {
      id: 'exemplo-2',
      nome_artistico: 'Estúdio Exemplo Preto',
      cidade: 'Cidade de exemplo',
      estilos: ['blackwork', 'tribal', 'cybertribal', 'geometrico'],
      bio: 'Perfil de exemplo da demonstração, focado em preto sólido e grafismos.',
      instagram: '',
      artes: [art('blackwork', 1, 'Bloco'), art('cybertribal', 2, 'Neo-tribal'), art('geometrico', 1, 'Mandala')],
    },
  ];
  return artesExemplo;
}

const PEDIDOS_EXEMPLO = [
  {
    nome_cliente: 'Cliente de exemplo 1',
    contato: 'exemplo@exemplo.com',
    estilo: 'Fine line',
    estilo_chave: 'fineline',
    estilos_apoio: 'Minimalista, Aquarela',
    composicao: 'Peça única',
    regiao: 'Antebraço',
    tamanho: 'Pequena (até 8 cm)',
    referencias: 'Ramos de lavanda, traço bem fino.',
    mensagem: 'Pedido de exemplo da demonstração. Gostaria de algo delicado no antebraço.',
    status: 'novo',
  },
  {
    nome_cliente: 'Cliente de exemplo 2',
    contato: '(11) 90000-0000',
    estilo: 'Blackwork',
    estilo_chave: 'blackwork',
    estilos_apoio: 'Tribal, Geométrico e pontilhismo',
    composicao: 'Fechamento de braço',
    regiao: 'Braço inteiro',
    tamanho: 'a definir com o tatuador',
    referencias: '',
    mensagem: 'Pedido de exemplo da demonstração. Quero cobrir uma tatuagem antiga no braço.',
    status: 'em_analise',
  },
];

const demo = {
  ouvinte: null,
  async iniciar(aoMudar) {
    this.ouvinte = aoMudar;
    const d = lerDemo();
    setTimeout(() => aoMudar('INITIAL_SESSION', d.logado ? d.usuario : null), 0);
  },
  async entrar(email, senha) {
    if (!email || !senha) throw new Error('Preencha e-mail e senha.');
    const d = lerDemo();
    d.usuario = { id: ID_DEMO, email, nome: d.usuario?.nome || '' };
    d.logado = true;
    if (!d.pedidos) {
      const agora = Date.now();
      d.pedidos = PEDIDOS_EXEMPLO.map((p, i) => ({
        ...p,
        id: novoId(),
        tatuador_id: ID_DEMO,
        imagem: null,
        notas: '',
        criado_em: new Date(agora - (i + 1) * 3600e3).toISOString(),
        atualizado_em: new Date(agora - (i + 1) * 3600e3).toISOString(),
      }));
    }
    gravarDemo(d);
    this.ouvinte?.('SIGNED_IN', d.usuario);
  },
  async cadastrar(email, senha, nome) {
    const d = lerDemo();
    d.usuario = { id: ID_DEMO, email, nome };
    gravarDemo(d);
    await this.entrar(email, senha);
    return { precisaConfirmar: false };
  },
  async sair() {
    const d = lerDemo();
    d.logado = false;
    gravarDemo(d);
    this.ouvinte?.('SIGNED_OUT', null);
  },
  async recuperarSenha() {},
  async definirSenha() {},
  async usuario() {
    const d = lerDemo();
    return d.logado ? d.usuario : null;
  },

  async meuPerfil() {
    return lerDemo().perfil || null;
  },
  async criarPerfil(dados) {
    const d = lerDemo();
    // na demonstração, o perfil já aparece para os clientes
    d.perfil = { id: ID_DEMO, ...dados, aprovado: true, criado_em: new Date().toISOString() };
    gravarDemo(d);
  },
  async salvarPerfil(dados) {
    const d = lerDemo();
    d.perfil = { ...d.perfil, ...dados };
    gravarDemo(d);
  },

  async minhasArtes() {
    return lerDemo().artes || [];
  },
  async enviarArte(arquivo, meta) {
    const d = lerDemo();
    d.artes = d.artes || [];
    if (d.artes.length >= 12) throw new Error('A demonstração guarda até 12 artes neste navegador. Apague alguma antes.');
    const url = await blobParaDataUrl(await comprimir(arquivo, 900, 0.75));
    d.artes.unshift({ id: novoId(), tatuador_id: ID_DEMO, imagem: 'demo', url, ...meta, criado_em: new Date().toISOString() });
    gravarDemo(d);
  },
  async apagarArte(arte) {
    const d = lerDemo();
    d.artes = (d.artes || []).filter((a) => a.id !== arte.id);
    gravarDemo(d);
  },

  async meusPedidos() {
    return (lerDemo().pedidos || []).slice().sort((a, b) => b.criado_em.localeCompare(a.criado_em));
  },
  async atualizarPedido(id, campos) {
    const d = lerDemo();
    d.pedidos = (d.pedidos || []).map((p) => (p.id === id ? { ...p, ...campos, atualizado_em: new Date().toISOString() } : p));
    gravarDemo(d);
  },
  async apagarPedido(pedido) {
    const d = lerDemo();
    d.pedidos = (d.pedidos || []).filter((p) => p.id !== pedido.id);
    gravarDemo(d);
  },
  async imagemDoPedido(pedido) {
    return pedido.imagem_url || null;
  },

  async tatuadoresPublicos() {
    const lista = (await exemplosDemo()).slice();
    const d = lerDemo();
    if (d.perfil && d.perfil.visivel !== false) lista.unshift({ ...d.perfil, artes: d.artes || [], seu: true });
    return lista;
  },
  async enviarPedido(tatuadorId, dados, imagem) {
    if (tatuadorId !== ID_DEMO) {
      // os estúdios de exemplo não existem: só simula o envio
      await new Promise((r) => setTimeout(r, 400));
      return { comImagem: true, simulado: true };
    }
    const d = lerDemo();
    let imagem_url = null;
    if (imagem) {
      try {
        imagem_url = await blobParaDataUrl(await comprimir(imagem, 700, 0.7));
      } catch {
        imagem_url = null;
      }
    }
    const agora = new Date().toISOString();
    d.pedidos = d.pedidos || [];
    d.pedidos.push({ ...dados, id: novoId(), tatuador_id: ID_DEMO, imagem: imagem_url ? 'demo' : null, imagem_url, status: 'novo', notas: '', criado_em: agora, atualizado_em: agora });
    gravarDemo(d);
    return { comImagem: true };
  },
};

export const dados = NA_NUVEM ? nuvem : demo;
