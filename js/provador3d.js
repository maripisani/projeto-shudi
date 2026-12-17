// Provador 3D: corpo-manequim original feito de formas simples + arte projetada na pele (decal).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { desenharArte } from './artes.js';

export const TONS_DE_PELE = ['#f6dcc6', '#eac3a0', '#d9a57c', '#c28a5e', '#a06a44', '#7d4e31', '#5c3722', '#3d2416'];

// Corpos base: proporções originais e simples.
export const CORPOS = {
  esguio: { nome: 'Esguio', ombro: 0.19, quadril: 0.145, cintura: 0.12, profundidade: 0.62, membro: 0.9 },
  curvilineo: { nome: 'Curvilíneo', ombro: 0.18, quadril: 0.172, cintura: 0.115, profundidade: 0.68, membro: 1.05 },
  atletico: { nome: 'Atlético', ombro: 0.245, quadril: 0.16, cintura: 0.15, profundidade: 0.66, membro: 1.18 },
};

// Para cada região: qual parte do corpo recebe a arte e de que lado o projetor "olha".
const ALVOS = {
  antebraco: { parte: 'antebracoD', dir: [0, 0, 1], camera: 'frente' },
  braco: { parte: 'bracoD', dir: [0, 0, 1], camera: 'frente' },
  ombro: { parte: 'bracoD', dir: [1, 0.2, 0], camera: 'lado', ajusteY: 0.09 },
  costas: { parte: 'tronco', dir: [0, 0, -1], camera: 'costas', ajusteY: 0.12 },
  peito: { parte: 'tronco', dir: [0, 0, 1], camera: 'frente', ajusteY: 0.14 },
  coxa: { parte: 'coxaD', dir: [0, 0, 1], camera: 'frente' },
  panturrilha: { parte: 'canelaD', dir: [0, 0, -1], camera: 'costas' },
};

export function criarProvador(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 50);
  camera.position.set(0, 1.25, 3.4);

  const controles = new OrbitControls(camera, renderer.domElement);
  controles.target.set(0, 1.0, 0);
  controles.enableDamping = true;
  controles.minDistance = 0.8;
  controles.maxDistance = 6;
  controles.enablePan = false;

  cena.add(new THREE.HemisphereLight(0xffffff, 0x3a3340, 1.6));
  const luz = new THREE.DirectionalLight(0xffffff, 1.8);
  luz.position.set(2, 3, 2.5);
  cena.add(luz);
  const contra = new THREE.DirectionalLight(0xb9a6ff, 0.8);
  contra.position.set(-2, 2, -3);
  cena.add(contra);

  const chao = new THREE.Mesh(
    new THREE.CircleGeometry(0.9, 48),
    new THREE.MeshStandardMaterial({ color: 0x2a2433, roughness: 1 })
  );
  chao.rotation.x = -Math.PI / 2;
  cena.add(chao);

  const pele = new THREE.MeshStandardMaterial({ color: TONS_DE_PELE[2], roughness: 0.62, metalness: 0 });

  const estado = {
    corpo: 'curvilineo',
    altura: 1,
    porte: 1,
    tom: TONS_DE_PELE[2],
    estilo: 'tribal',
    secundarios: ['blackwork', 'geometrico'],
    composicao: 'unica',
    regiao: 'antebraco',
    tamanho: 1,
    giro: 0,
    variacao: 1,
    pontoManual: null, // { parte, ponto, normal } quando a pessoa clica no corpo
  };

  let corpo = new THREE.Group();
  let partes = {};
  const decals = new THREE.Group();
  cena.add(corpo, decals);
  const texturas = new Map();

  function textura(estilo, variacao) {
    const chave = `${estilo}-${variacao}`;
    if (!texturas.has(chave)) {
      const t = new THREE.CanvasTexture(desenharArte(estilo, variacao));
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      texturas.set(chave, t);
    }
    return texturas.get(chave);
  }

  function capsula(raio, comprimento) {
    return new THREE.CapsuleGeometry(raio, comprimento, 8, 24);
  }

  function montarCorpo() {
    cena.remove(corpo);
    corpo.traverse((o) => o.geometry && o.geometry.dispose());
    corpo = new THREE.Group();
    partes = {};
    const c = CORPOS[estado.corpo];
    const m = c.membro;

    // tronco em torno (lathe), com perfil suavizado por spline: quadril > cintura > peito > ombro
    const controle = [
      [0.02, 0.8],
      [c.quadril * 0.7, 0.82],
      [c.quadril * 0.93, 0.88],
      [c.quadril, 0.95],
      [(c.quadril + c.cintura) / 2, 1.03],
      [c.cintura, 1.1],
      [c.ombro * 0.74, 1.2],
      [c.ombro * 0.84, 1.3],
      [c.ombro * 0.86, 1.37],
      [c.ombro * 0.62, 1.44],
      [0.075, 1.48],
      [0.02, 1.49],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const perfil = new THREE.SplineCurve(controle).getPoints(70);
    perfil.unshift(new THREE.Vector2(0.0001, 0.8));
    perfil.push(new THREE.Vector2(0.0001, 1.49));
    const tronco = new THREE.Mesh(new THREE.LatheGeometry(perfil, 64), pele);
    tronco.scale.z = c.profundidade;
    tronco.name = 'tronco';
    corpo.add(tronco);
    partes.tronco = tronco;

    const pescoco = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.12, 24), pele);
    pescoco.position.y = 1.51;
    corpo.add(pescoco);
    const cabeca = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 24), pele);
    cabeca.scale.set(0.92, 1.12, 1);
    cabeca.position.y = 1.66;
    corpo.add(cabeca);
    const nariz = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), pele);
    nariz.scale.set(0.8, 1.2, 1);
    nariz.position.set(0, 1.655, 0.098);
    corpo.add(nariz);

    // braços (pose em A, levemente afastados)
    for (const lado of [1, -1]) {
      const sufixo = lado === 1 ? 'D' : 'E';
      const ombro = new THREE.Group();
      ombro.position.set(lado * (c.ombro * 0.86 + 0.025), 1.39, 0);
      ombro.rotation.z = lado * 0.2;
      corpo.add(ombro);
      const deltoide = new THREE.Mesh(new THREE.SphereGeometry(0.058 * m, 24, 18), pele);
      deltoide.position.y = -0.03;
      ombro.add(deltoide);
      const braco = new THREE.Mesh(capsula(0.046 * m, 0.24), pele);
      braco.position.y = -0.16;
      braco.name = 'braco' + sufixo;
      ombro.add(braco);
      const cotovelo = new THREE.Group();
      cotovelo.position.y = -0.31;
      cotovelo.rotation.z = -lado * 0.06;
      ombro.add(cotovelo);
      const antebraco = new THREE.Mesh(capsula(0.038 * m, 0.22), pele);
      antebraco.position.y = -0.14;
      antebraco.name = 'antebraco' + sufixo;
      cotovelo.add(antebraco);
      const mao = new THREE.Mesh(new THREE.SphereGeometry(0.042, 20, 16), pele);
      mao.scale.set(0.7, 1.35, 0.45);
      mao.position.y = -0.32;
      cotovelo.add(mao);
      partes['braco' + sufixo] = braco;
      partes['antebraco' + sufixo] = antebraco;

      // pernas
      const quadril = new THREE.Group();
      quadril.position.set(lado * c.quadril * 0.5, 0.93, 0);
      quadril.rotation.z = lado * 0.03;
      corpo.add(quadril);
      const coxa = new THREE.Mesh(capsula(0.072 * m, 0.3), pele);
      coxa.position.y = -0.22;
      coxa.name = 'coxa' + sufixo;
      quadril.add(coxa);
      const joelho = new THREE.Group();
      joelho.position.y = -0.45;
      quadril.add(joelho);
      const canela = new THREE.Mesh(capsula(0.054 * m, 0.3), pele);
      canela.position.y = -0.19;
      canela.name = 'canela' + sufixo;
      joelho.add(canela);
      const pe = new THREE.Mesh(capsula(0.035, 0.12), pele);
      pe.rotation.x = Math.PI / 2;
      pe.scale.set(1.15, 1, 0.8);
      pe.position.set(0, -0.415, 0.045);
      joelho.add(pe);
      partes['coxa' + sufixo] = coxa;
      partes['canela' + sufixo] = canela;
    }

    corpo.scale.set(estado.porte, estado.altura, estado.porte);
    cena.add(corpo);
    corpo.updateMatrixWorld(true);
  }

  const raycaster = new THREE.Raycaster();

  // Acha o ponto da pele de uma parte, olhando a partir de uma direção.
  function pontoNaParte(parte, dir, ajusteY = 0) {
    const malha = partes[parte];
    const caixa = new THREE.Box3().setFromObject(malha);
    const centro = caixa.getCenter(new THREE.Vector3());
    centro.y += ajusteY * estado.altura;
    const d = new THREE.Vector3(...dir).normalize();
    raycaster.set(centro.clone().addScaledVector(d, 2), d.clone().negate());
    const hit = raycaster.intersectObject(malha, false)[0];
    if (!hit) return null;
    const normal = hit.face.normal.clone().transformDirection(malha.matrixWorld);
    return { malha, ponto: hit.point, normal };
  }

  function colar(alvo, estilo, variacao, tamanho, profundidade, giroExtra = 0) {
    if (!alvo) return;
    const ajudante = new THREE.Object3D();
    ajudante.position.copy(alvo.ponto);
    ajudante.lookAt(alvo.ponto.clone().add(alvo.normal));
    ajudante.rotateZ(estado.giro + giroExtra);
    const geo = new DecalGeometry(alvo.malha, alvo.ponto, ajudante.rotation, new THREE.Vector3(tamanho, tamanho, profundidade));
    const mat = new THREE.MeshStandardMaterial({
      map: textura(estilo, variacao),
      transparent: true,
      opacity: 0.93,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      roughness: 0.7,
    });
    decals.add(new THREE.Mesh(geo, mat));
  }

  const mangas = [];
  function limparDecals() {
    while (mangas.length) {
      const m = mangas.pop();
      m.material.map.dispose();
      m.material.dispose();
      m.parent && m.parent.remove(m);
    }
    for (const d of [...decals.children]) {
      d.geometry.dispose();
      d.material.dispose();
      decals.remove(d);
    }
  }

  function aplicarTatuagens() {
    limparDecals();
    corpo.updateMatrixWorld(true);
    const s = estado.tamanho;
    const v = estado.variacao;
    const comp = estado.composicao;

    if (comp === 'manga' || comp === 'meiamanga') {
      // fechamento: a arte é repetida em volta do membro, como uma "manga" na pele
      const partesManga = comp === 'manga' ? ['bracoD', 'antebracoD'] : ['antebracoD'];
      partesManga.forEach((p, i) => {
        const t = new THREE.CanvasTexture(desenharArte(estado.estilo, v + i));
        t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        // 2 cópias em volta do membro e 1 ao longo; o controle de tamanho muda a densidade
        t.repeat.set(Math.max(1, Math.round(2 / s)), Math.max(1, Math.round(1 / s)));
        t.rotation = estado.giro;
        const mat = new THREE.MeshStandardMaterial({
          map: t,
          transparent: true,
          opacity: 0.93,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -4,
          roughness: 0.7,
        });
        const manga = new THREE.Mesh(partes[p].geometry, mat);
        manga.scale.setScalar(1.004);
        manga.userData.manga = true;
        partes[p].add(manga);
        mangas.push(manga);
      });
      return;
    }
    if (comp === 'patchwork') {
      colar(pontoNaParte('antebracoD', [0, 0, 1], 0.02), estado.estilo, v, 0.1 * s, 0.06);
      colar(pontoNaParte('bracoD', [0.5, 0, 1]), estado.secundarios[0], v + 1, 0.09 * s, 0.06);
      colar(pontoNaParte('antebracoD', [1, 0, 0.2], -0.07), estado.secundarios[1], v + 2, 0.07 * s, 0.05);
      colar(pontoNaParte('coxaD', [0, 0, 1], 0.05), estado.estilo, v + 3, 0.11 * s, 0.07);
      return;
    }
    // peça única: na região escolhida ou onde a pessoa clicou
    let alvo;
    let base = 0.16;
    let prof = 0.08;
    if (estado.pontoManual) {
      const m = partes[estado.pontoManual.parte];
      if (m) alvo = { malha: m, ponto: estado.pontoManual.ponto, normal: estado.pontoManual.normal };
      if (estado.pontoManual.parte === 'tronco') {
        base = 0.2;
        prof = 0.12;
      }
    } else {
      const a = ALVOS[estado.regiao];
      alvo = pontoNaParte(a.parte, a.dir, a.ajusteY || 0);
      if (estado.regiao === 'costas' || estado.regiao === 'peito') {
        base = 0.24;
        prof = 0.14;
      }
      if (estado.regiao === 'coxa') base = 0.16;
    }
    colar(alvo, estado.estilo, v, base * s, prof);
  }

  function posicionarCamera(lado) {
    const alvoY = { frente: 0.9, costas: 0.9, lado: 1.2 }[lado] * estado.altura;
    controles.target.set(0, alvoY, 0);
    const pos = { frente: [0.6, 1.15, 3.5], costas: [-0.6, 1.15, -3.5], lado: [2.3, 1.45, 1.3] }[lado];
    camera.position.set(pos[0], pos[1] * estado.altura, pos[2]);
  }

  // Clique no corpo para posicionar a tatuagem
  let inicioToque = null;
  renderer.domElement.addEventListener('pointerdown', (e) => (inicioToque = [e.clientX, e.clientY]));
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!inicioToque) return;
    const moveu = Math.hypot(e.clientX - inicioToque[0], e.clientY - inicioToque[1]);
    inicioToque = null;
    if (moveu > 6) return; // foi um arrasto para girar a câmera
    const r = renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(mouse, camera);
    const alvos = Object.values(partes);
    const hit = raycaster.intersectObjects(alvos, false)[0];
    if (!hit) return;
    const nomeParte = Object.keys(partes).find((k) => partes[k] === hit.object);
    estado.pontoManual = {
      parte: nomeParte,
      ponto: hit.point.clone(),
      normal: hit.face.normal.clone().transformDirection(hit.object.matrixWorld),
    };
    if (estado.composicao !== 'unica') estado.composicao = 'unica';
    aplicarTatuagens();
    api.aoMudar && api.aoMudar(estado);
  });

  function redimensionar() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(redimensionar).observe(container);
  redimensionar();

  let ativo = true;
  renderer.setAnimationLoop(() => {
    if (!ativo) return;
    controles.update();
    renderer.render(cena, camera);
  });

  montarCorpo();
  aplicarTatuagens();
  posicionarCamera('frente');

  const api = {
    estado,
    aoMudar: null,
    atualizar(mudancas) {
      const corpoMudou = ['corpo', 'altura', 'porte'].some((k) => k in mudancas && mudancas[k] !== estado[k]);
      Object.assign(estado, mudancas);
      if ('regiao' in mudancas || 'composicao' in mudancas) estado.pontoManual = null;
      if ('tom' in mudancas) pele.color.set(estado.tom);
      if (corpoMudou) {
        // o clique manual não vale mais depois de mudar o corpo
        estado.pontoManual = null;
        montarCorpo();
      }
      aplicarTatuagens();
      if ('regiao' in mudancas) posicionarCamera(ALVOS[estado.regiao].camera);
      if ('composicao' in mudancas && mudancas.composicao !== 'unica') posicionarCamera('frente');
    },
    novaVariacao() {
      estado.variacao += 1;
      aplicarTatuagens();
    },
    capturarImagem() {
      renderer.render(cena, camera);
      return renderer.domElement.toDataURL('image/png');
    },
    pausar(p) {
      ativo = !p;
    },
    redimensionar,
    // usado nos testes automáticos
    _contarDecals: () => decals.children.length + mangas.length,
  };
  return api;
}
