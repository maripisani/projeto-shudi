// Provador 3D: corpo humano ajustável (base MakeHuman / MPFB2, CC0) + tatuagem na pele.
// Os ajustes (traços, peso, músculo, altura e detalhes) misturam "morfos" pré-calculados
// em ferramentas/gerar_corpo.py. A tatuagem entra como decal (peça única, patchwork)
// ou direto no material da pele (manga e meia manga).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { desenharArte } from './artes.js';
import { pesosDoCorpo, calcularPosicoes, prepararMedidor, medir, ajustarAsMedidas } from './medidas.js';

export const TONS_DE_PELE = [
  '#f6e0d2', '#efcfb6', '#e6bd9b', '#d8a780', '#c99067', '#b77b51',
  '#a06843', '#875536', '#6e442a', '#583520', '#432818', '#2f1c11',
];
export const CORES_DE_ROUPA = ['#1d1b22', '#f1ede6', '#3b4f7a', '#7a2e3b', '#4f6b4a', '#c9a27a'];
export const CORES_DE_CABELO = ['#1b1512', '#3b2618', '#6b4428', '#a8784a', '#d9c08f', '#8c8c8c'];

// Pontos de partida (todos ajustáveis depois). Traços: 0 = femininos, 1 = masculinos.
export const CORPOS = {
  // femininos
  curvilineo: { grupo: 'f', nome: 'Curvilíneo', genero: 0, peso: 0.6, musculo: 0.45, altura: 0, ombros: -0.1, cintura: -0.35, quadril: 0.55, barriga: 0, busto: 0.45 },
  suave: { grupo: 'f', nome: 'Suave', genero: 0.05, peso: 0.45, musculo: 0.35, altura: -0.15, ombros: -0.2, cintura: 0, quadril: 0.15, barriga: 0.1, busto: 0.15 },
  forte: { grupo: 'f', nome: 'Forte', genero: 0.05, peso: 0.55, musculo: 0.85, altura: 0.2, ombros: 0.25, cintura: -0.1, quadril: 0.2, barriga: -0.3, busto: 0.2 },
  esguia: { grupo: 'f', nome: 'Esguia', genero: 0, peso: 0.2, musculo: 0.4, altura: 0.35, ombros: -0.05, cintura: -0.2, quadril: -0.1, barriga: -0.3, busto: -0.1 },
  // masculinos
  atletico: { grupo: 'm', nome: 'Atlético', genero: 1, peso: 0.5, musculo: 0.9, altura: 0.1, ombros: 0.45, cintura: -0.25, quadril: -0.2, barriga: -0.4, busto: 0 },
  medio: { grupo: 'm', nome: 'Médio', genero: 1, peso: 0.5, musculo: 0.5, altura: 0, ombros: 0.1, cintura: 0, quadril: -0.1, barriga: 0, busto: 0 },
  esguio: { grupo: 'm', nome: 'Esguio', genero: 1, peso: 0.2, musculo: 0.45, altura: 0.15, ombros: 0, cintura: -0.2, quadril: -0.25, barriga: -0.3, busto: 0 },
  robusto: { grupo: 'm', nome: 'Robusto', genero: 1, peso: 0.85, musculo: 0.6, altura: 0, ombros: 0.3, cintura: 0.3, quadril: 0.1, barriga: 0.45, busto: 0 },
};
export const GRUPOS = { f: { nome: 'Feminino', inicial: 'curvilineo' }, m: { nome: 'Masculino', inicial: 'atletico' } };
// [chave, rótulo, texto da ponta esquerda, texto da ponta direita, mínimo, máximo]
export const AJUSTES = {
  principais: [
    ['genero', 'Traços', 'Femininos', 'Masculinos', 0, 1],
    ['altura', 'Altura', 'Baixa', 'Alta', -1, 1],
    ['peso', 'Peso', 'Magro', 'Cheio', 0, 1],
    ['musculo', 'Musculatura', 'Pouca', 'Muita', 0, 1],
  ],
  detalhes: [
    ['ombros', 'Ombros', 'Estreitos', 'Largos', -1, 1],
    ['busto', 'Busto', 'Menor', 'Maior', -1, 1],
    ['cintura', 'Cintura', 'Fina', 'Larga', -1, 1],
    ['quadril', 'Quadril', 'Estreito', 'Largo', -1, 1],
    ['barriga', 'Barriga', 'Chapada', 'Saliente', -1, 1],
  ],
};

// Para cada região: entre quais juntas fica, de onde olhar e o tamanho base da arte (m).
// Neste corpo o lado direito da pessoa fica em -x e a frente aponta para +z.
const ALVOS = {
  antebraco: { a: 'joint-r-elbow', b: 'joint-r-hand', t: 0.45, dir: [0, 0, 1], base: 0.13 },
  braco: { a: 'joint-r-shoulder', b: 'joint-r-elbow', t: 0.6, dir: [-1, 0, 0.55], base: 0.13 },
  ombro: { a: 'joint-r-shoulder', b: 'joint-r-elbow', t: 0.05, dir: [-1, 0.75, 0.15], base: 0.13 },
  costas: { a: 'joint-pelvis', b: 'joint-neck', t: 0.68, dir: [0, 0, -1], base: 0.24 },
  peito: { a: 'joint-pelvis', b: 'joint-neck', t: 0.8, dx: -0.085, dir: [0, 0, 1], base: 0.15 },
  coxa: { a: 'joint-r-upper-leg', b: 'joint-r-knee', t: 0.42, dir: [-0.35, 0, 1], base: 0.16 },
  panturrilha: { a: 'joint-r-knee', b: 'joint-r-ankle', t: 0.32, dir: [0, 0, -1], base: 0.12 },
};
const SEGMENTOS = [
  ['bracoD', 'joint-r-shoulder', 'joint-r-elbow'], ['antebracoD', 'joint-r-elbow', 'joint-r-hand'],
  ['bracoE', 'joint-l-shoulder', 'joint-l-elbow'], ['antebracoE', 'joint-l-elbow', 'joint-l-hand'],
  ['coxaD', 'joint-r-upper-leg', 'joint-r-knee'], ['canelaD', 'joint-r-knee', 'joint-r-ankle'],
  ['coxaE', 'joint-l-upper-leg', 'joint-l-knee'], ['canelaE', 'joint-l-knee', 'joint-l-ankle'],
  ['tronco', 'joint-pelvis', 'joint-neck'], ['cabeca', 'joint-neck', 'joint-head'],
];

async function baixar(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('Falha ao baixar ' + url);
  let buf = new Uint8Array(await r.arrayBuffer());
  // arquivos .gz: descompacta aqui, a não ser que o servidor já tenha feito isso
  if (buf[0] === 0x1f && buf[1] === 0x8b) {
    const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
    buf = new Uint8Array(await new Response(s).arrayBuffer());
  }
  return buf.buffer;
}

function lerArray(buf, info) {
  const Tipo = { float32: Float32Array, uint16: Uint16Array, uint8: Uint8Array }[info.dtype];
  return new Tipo(buf, info.offset, info.bytes / Tipo.BYTES_PER_ELEMENT);
}

// Pele: material físico com roupa (short e top) e manga de tatuagem no próprio shader.
function criarPele() {
  const mat = new THREE.MeshPhysicalMaterial({
    color: TONS_DE_PELE[3],
    roughness: 0.58,
    metalness: 0,
    sheen: 0.35,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color('#ff8f73'),
    clearcoat: 0.06,
    clearcoatRoughness: 0.5,
    specularIntensity: 0.45,
  });
  const u = {
    corRoupa: { value: new THREE.Color(CORES_DE_ROUPA[0]) },
    corCabelo: { value: new THREE.Color(CORES_DE_CABELO[0]) },
    mostrarTop: { value: 1 },
    mostrarCabelo: { value: 1 },
    topCostas: { value: 1 },
    faixaShort: { value: new THREE.Vector2(0.7, 0.95) },
    faixaTop: { value: new THREE.Vector2(1.07, 1.27) },
    mangaAtiva: { value: 0 },
    mangaInicio: { value: 0 },
    mangaFim: { value: 0 },
    mangaArte: { value: null },
    mangaRepeticao: { value: new THREE.Vector2(3, 6) },
    mangaGiro: { value: 0 },
  };
  mat.userData.u = u;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 manga; attribute vec2 roupa; attribute float cabeloCampo;
        varying vec4 vManga; varying vec2 vRoupa; varying vec3 vPosCorpo; varying float vCabelo;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vManga = manga; vRoupa = roupa; vPosCorpo = position; vCabelo = cabeloCampo;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec4 vManga; varying vec2 vRoupa; varying vec3 vPosCorpo; varying float vCabelo;
        uniform vec3 corRoupa, corCabelo; uniform float mostrarTop, mostrarCabelo, topCostas;
        uniform vec2 faixaShort, faixaTop;
        float faixa(float y, vec2 f) { return smoothstep(f.x - 0.002, f.x + 0.002, y) * (1.0 - smoothstep(f.y - 0.002, f.y + 0.002, y)); }
        uniform float mangaAtiva, mangaInicio, mangaFim, mangaGiro;
        uniform sampler2D mangaArte; uniform vec2 mangaRepeticao;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float y = vPosCorpo.y;
        // top de costas abertas quando a tatuagem vai nas costas
        float topAqui = mostrarTop * mix(smoothstep(-0.004, 0.0, vPosCorpo.z), 1.0, topCostas);
        float tecido = max(smoothstep(0.5, 0.9, vRoupa.x) * faixa(y, faixaShort), smoothstep(0.5, 0.9, vRoupa.y) * faixa(y, faixaTop) * topAqui);
        // costura: linha um pouco mais escura perto das bordas da roupa
        float interno = max(smoothstep(0.5, 0.9, vRoupa.x) * faixa(y, faixaShort + vec2(0.008, -0.008)), smoothstep(0.5, 0.9, vRoupa.y) * faixa(y, faixaTop + vec2(0.008, -0.008)) * topAqui);
        float borda = clamp(tecido - interno, 0.0, 1.0);
        float cab = smoothstep(-0.012, 0.01, vCabelo) * mostrarCabelo;
        if (mangaAtiva > 0.5) {
          float noBraco = smoothstep(0.55, 0.9, vManga.x);
          float s = vManga.y;
          float faixa = smoothstep(mangaInicio, mangaInicio + 0.02, s) * (1.0 - smoothstep(mangaFim - 0.02, mangaFim, s));
          float ang = atan(vManga.w, vManga.z) + mangaGiro;
          vec2 uvM = vec2(ang / 6.2831853 * mangaRepeticao.x, s * mangaRepeticao.y);
          vec4 tinta = texture2D(mangaArte, uvM);
          float a = tinta.a * noBraco * faixa * 0.93;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * tinta.rgb * 1.05, a);
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, corRoupa * (1.0 - 0.25 * clamp(borda, 0.0, 1.0)), tecido);
        float fios = 0.82 + 0.18 * sin(vPosCorpo.x * 1400.0 + vPosCorpo.z * 900.0 + sin(vPosCorpo.y * 300.0) * 2.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, corCabelo * fios, cab);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.92, tecido);
        roughnessFactor = mix(roughnessFactor, 0.68, cab);`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_SHEEN
        material.sheenColor *= (1.0 - tecido) * (1.0 - cab);
        #endif
        #ifdef USE_CLEARCOAT
        material.clearcoat *= (1.0 - tecido) * (1.0 - cab);
        #endif`);
  };
  mat.customProgramCacheKey = () => 'pele-tattoo-v2';
  return mat;
}

// Quais vértices podem receber roupa (tronco e coxas, nunca braços) e o "campo" do cabelo
// (positivo no couro cabeludo). Calculado uma vez sobre o corpo base.
function mascaras(base, meta, roupaOriginal) {
  const N = meta.vertices;
  const fimCorpo = meta.grupos.body[0] + meta.grupos.body[1];
  const j = (n) => { const i = meta.juntas[n]; return [base[i * 3], base[i * 3 + 1], base[i * 3 + 2]]; };
  const segs = SEGMENTOS.map(([nome, a, b]) => [nome, j(a), j(b)]);
  const noCorpo = new Uint8Array(N);
  // vértices usados pelo corpo (olhos e guias ficam de fora)
  const ind = meta._indices;
  for (let i = 0; i < fimCorpo; i++) noCorpo[ind[i]] = 1;
  const roupa = new Uint8Array(N * 2);
  const campo = new Float32Array(N).fill(-1);
  const cab = j('joint-head');
  const centro = [cab[0], cab[1] + 0.045, cab[2] + 0.012];
  for (let v = 0; v < N; v++) {
    if (!noCorpo[v]) continue;
    const p = [base[v * 3], base[v * 3 + 1], base[v * 3 + 2]];
    let melhor = '', dm = Infinity;
    for (const [nome, A, B] of segs) {
      const ab = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
      const ap = [p[0] - A[0], p[1] - A[1], p[2] - A[2]];
      const t = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)));
      const d = Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t);
      if (d < dm) { dm = d; melhor = nome; }
    }
    if (melhor === 'tronco' || melhor.startsWith('coxa')) roupa[v * 2] = 255;
    // o top usa uma borda gradual pela largura do peito, para o recorte na axila sair liso
    if (melhor === 'tronco' || melhor.startsWith('braco')) {
      roupa[v * 2 + 1] = Math.round(255 * Math.max(0, Math.min(1, (0.19 - Math.abs(p[0])) / 0.03)));
    }
    if (melhor === 'cabeca' && p[1] > cab[1] - 0.06) {
      const d = [p[0] - centro[0], p[1] - centro[1], p[2] - centro[2]];
      const n = Math.hypot(...d) || 1;
      const [dx, dy, dz] = [d[0] / n, d[1] / n, d[2] / n];
      const topo = dy - 0.16 + 0.12 * Math.abs(dx);
      const nuca = Math.min(-dz - 0.05, dy + 0.5);
      campo[v] = Math.max(topo, nuca);
    }
  }
  return { roupa, cabeloCampo: campo };
}

export async function criarProvador(container, aoProgresso) {
  // ---------- dados do corpo ----------
  let passos = 0;
  const avisar = () => aoProgresso && aoProgresso(Math.round((++passos / 3) * 100));
  const meta = await (await fetch('assets/corpo/corpo.json')).json();
  avisar();
  const [bufCorpo, bufMorfos] = await Promise.all([
    baixar('assets/corpo/corpo.bin.gz').then((b) => (avisar(), b)),
    baixar('assets/corpo/morfos.bin.gz').then((b) => (avisar(), b)),
  ]);
  const N = meta.vertices;
  const base = lerArray(bufCorpo, meta.arrays.posicao);
  const indices = lerArray(bufCorpo, meta.arrays.indices);
  meta._indices = indices;
  const attManga = lerArray(bufCorpo, meta.arrays.manga);
  const attRoupa = lerArray(bufCorpo, meta.arrays.roupa);
  const corOlho = lerArray(bufCorpo, meta.arrays.cor_olho);
  const [K, L] = meta.morfos.shape;
  // morfos gravados em "planos": todos os bytes baixos, depois todos os altos
  const bytes = new Uint8Array(bufMorfos);
  const morfos = new Float32Array(K * L);
  const passo = meta.escalas[0];
  for (let i = 0; i < K * L; i++) {
    let v = bytes[i] | (bytes[i + K * L] << 8);
    if (v > 32767) v -= 65536;
    morfos[i] = v * passo;
  }
  const P = meta.projecao; // (targets x K)
  const idxTarget = Object.fromEntries(meta.targets.map((n, i) => [n, i]));
  const dadosCorpo = { meta, idxTarget, base, morfos, K, L, P, N };
  const medidor = prepararMedidor(base, indices, meta.grupos.body[0] + meta.grupos.body[1], meta.juntas, SEGMENTOS, N);

  // ---------- cena ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  const celular = Math.min(window.innerWidth, window.innerHeight) < 600;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, celular ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);

  const cena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  cena.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 30);
  const controles = new OrbitControls(camera, renderer.domElement);
  controles.enableDamping = true;
  controles.dampingFactor = 0.08;
  controles.minDistance = 0.45;
  controles.maxDistance = 6;
  controles.enablePan = false;
  controles.minPolarAngle = 0.25;
  controles.maxPolarAngle = Math.PI * 0.62;

  const chave = new THREE.DirectionalLight('#fff1e4', 2.4);
  chave.position.set(1.6, 3.2, 2.4);
  chave.castShadow = true;
  chave.shadow.mapSize.set(celular ? 1024 : 2048, celular ? 1024 : 2048);
  Object.assign(chave.shadow.camera, { left: -1.2, right: 1.2, top: 2.2, bottom: -0.2, near: 0.5, far: 8 });
  chave.shadow.bias = -0.0004;
  chave.shadow.normalBias = 0.02;
  chave.shadow.radius = 4;
  const preenchimento = new THREE.DirectionalLight('#cfd8ff', 0.7);
  preenchimento.position.set(-2.5, 1.6, 1.5);
  const recorte = new THREE.DirectionalLight('#c7b3ff', 1.6);
  recorte.position.set(-1.2, 2.4, -2.8);
  const recorte2 = new THREE.DirectionalLight('#ffd9c4', 0.9);
  recorte2.position.set(2.2, 1.2, -2.0);
  cena.add(chave, preenchimento, recorte, recorte2, new THREE.HemisphereLight('#ffffff', '#3b3242', 0.35));

  // pedestal com aro de luz
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.66, 0.05, 72),
    new THREE.MeshStandardMaterial({ color: '#211c28', roughness: 0.85, envMapIntensity: 0.12 })
  );
  pedestal.position.y = -0.025;
  pedestal.receiveShadow = true;
  const aro = new THREE.Mesh(
    new THREE.TorusGeometry(0.64, 0.006, 8, 96),
    new THREE.MeshBasicMaterial({ color: '#ff6b4a', transparent: true, opacity: 0.55 })
  );
  aro.rotation.x = Math.PI / 2;
  aro.position.y = 0.001;
  cena.add(pedestal, aro);

  // ---------- malha do corpo ----------
  const geo = new THREE.BufferGeometry();
  const posicoes = new Float32Array(base);
  geo.setAttribute('position', new THREE.BufferAttribute(posicoes, 3));
  geo.setAttribute('manga', new THREE.BufferAttribute(attManga, 4));
  const { roupa, cabeloCampo } = mascaras(base, meta, attRoupa);
  geo.setAttribute('roupa', new THREE.BufferAttribute(roupa, 2, true));
  geo.setAttribute('cabeloCampo', new THREE.BufferAttribute(cabeloCampo, 1));
  geo.setAttribute('color', new THREE.BufferAttribute(corOlho, 3, true));
  const G = meta.grupos;
  // a malha-guia de cabelo do MakeHuman fica de fora: o cabelo é pintado na pele
  geo.setIndex(new THREE.BufferAttribute(indices.subarray(0, G['helper-hair'][0]), 1));
  geo.addGroup(G.body[0], G.body[1], 0);
  geo.addGroup(G['helper-l-eye'][0], G['helper-l-eye'][1], 1);
  geo.addGroup(G['helper-r-eye'][0], G['helper-r-eye'][1], 1);

  const pele = criarPele();
  const olho = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 });
  const corpo = new THREE.Mesh(geo, [pele, olho]);
  corpo.castShadow = true;
  corpo.receiveShadow = true;
  cena.add(corpo);

  const decals = new THREE.Group();
  cena.add(decals);
  const texturas = new Map();
  // imagem que a pessoa anexou (já recortada e sem fundo); nunca sai do aparelho
  const FOTO = '__foto';
  let fotoCanvas = null;
  function textura(estilo, variacao, repetir = false) {
    const chaveT = estilo === FOTO ? `${FOTO}-${repetir}` : `${estilo}-${variacao}-${repetir}`;
    if (!texturas.has(chaveT)) {
      const t = new THREE.CanvasTexture(estilo === FOTO ? fotoCanvas : desenharArte(estilo, variacao));
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      texturas.set(chaveT, t);
    }
    return texturas.get(chaveT);
  }

  const { nome: _n, grupo: _g, ...inicial } = CORPOS.curvilineo;
  const estado = {
    corpo: 'curvilineo',
    grupo: 'f',
    ...inicial,
    tom: TONS_DE_PELE[3],
    roupa: CORES_DE_ROUPA[0],
    cabelo: CORES_DE_CABELO[0],
    semCabelo: false,
    top: true,
    estilo: 'tribal',
    secundarios: ['blackwork', 'geometrico'],
    composicao: 'unica',
    regiao: 'antebraco',
    tamanho: 1,
    giro: 0,
    escala: 1, // ajuste fino da altura quando a pessoa digita as medidas
    medidasCliente: null, // medidas digitadas (cm e kg), para o briefing
    foto: false, // usar a imagem que a pessoa anexou no lugar da arte de exemplo
    variacao: 1,
    pontoManual: null, // { parte, ponto, normal } quando a pessoa toca no corpo
  };

  // ---------- morfos (mesma lógica de mistura do MakeHuman) ----------
  function aplicarMorfos() {
    calcularPosicoes(dadosCorpo, estado, posicoes); // morfos, pés no chão e escala (medidas do cliente)
    geo.attributes.position.needsUpdate = true;
    const u = pele.userData.u;
    const yj = (n) => posicoes[meta.juntas[n] * 3 + 1];
    u.faixaShort.value.set(yj('joint-r-upper-leg') + (yj('joint-r-knee') - yj('joint-r-upper-leg')) * 0.3, yj('joint-pelvis') + 0.065);
    topAlto = yj('joint-r-shoulder') - 0.105;
    u.faixaTop.value.set(yj('joint-spine-2') - 0.025, topAlto);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
  }

  const junta = (nome) => {
    const i = meta.juntas[nome];
    return new THREE.Vector3(posicoes[i * 3], posicoes[i * 3 + 1], posicoes[i * 3 + 2]);
  };

  // ---------- tatuagens ----------
  const raycaster = new THREE.Raycaster();
  function pontoNaPele(ponto, dir) {
    const d = new THREE.Vector3(...dir).normalize();
    raycaster.set(ponto.clone().addScaledVector(d, 0.6), d.clone().negate());
    const hits = raycaster.intersectObject(corpo, false);
    const hit = hits.find((h) => h.face && h.face.materialIndex === 0) || hits[0];
    if (!hit) return null;
    return { ponto: hit.point.clone(), normal: hit.face.normal.clone().normalize() };
  }
  function alvoDaRegiao(chaveR) {
    const a = ALVOS[chaveR];
    const p = junta(a.a).lerp(junta(a.b), a.t);
    if (a.dx) p.x += a.dx;
    return pontoNaPele(p, a.dir);
  }

  let ultimoAlvo = null;
  let topAlto = 1.24;
  let tamanhoAtual = 0.14;
  function colar(alvo, estilo, variacao, tamanho, profundidade, giroExtra = 0) {
    if (!alvo) return;
    const [largura, altura] = Array.isArray(tamanho) ? tamanho : [tamanho, tamanho];
    const ajudante = new THREE.Object3D();
    ajudante.position.copy(alvo.ponto);
    ajudante.lookAt(alvo.ponto.clone().add(alvo.normal));
    ajudante.rotateZ(estado.giro + giroExtra);
    const g = new DecalGeometry(corpo, alvo.ponto, ajudante.rotation, new THREE.Vector3(largura, altura, profundidade));
    const m = new THREE.MeshPhysicalMaterial({
      map: textura(estilo, variacao),
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      roughness: 0.6,
      sheen: 0.2,
      sheenColor: new THREE.Color('#ff8f73'),
    });
    const d = new THREE.Mesh(g, m);
    d.receiveShadow = true;
    decals.add(d);
  }

  function limparDecals() {
    for (const d of [...decals.children]) {
      d.geometry.dispose();
      d.material.dispose();
      decals.remove(d);
    }
  }

  // tamanho da arte em metros: lado maior = t; a imagem anexada mantém a proporção dela
  function medidasDaArte(estilo, t) {
    if (estilo !== FOTO) return [t, t];
    const r = fotoCanvas.width / fotoCanvas.height;
    return r >= 1 ? [t, t / r] : [t * r, t];
  }
  // tamanho de referência (escala 1) da composição atual, em cm, e o que ele mede
  function tamanhoBase() {
    const comp = estado.composicao;
    if (comp === 'manga' || comp === 'meiamanga') return { cm: 12, rotulo: 'altura de cada repetição' };
    if (comp === 'patchwork') return { cm: 10, rotulo: 'peça do antebraço; as outras acompanham' };
    if (estado.pontoManual) return { cm: estado.pontoManual.parte === 'tronco' ? 20 : 13, rotulo: 'lado maior da arte' };
    return { cm: ALVOS[estado.regiao].base * 100, rotulo: 'lado maior da arte' };
  }

  function aplicarTatuagens() {
    limparDecals();
    const u = pele.userData.u;
    const s = estado.tamanho;
    const v = estado.variacao;
    const comp = estado.composicao;
    const arte = estado.foto && fotoCanvas ? FOTO : estado.estilo;
    u.mangaAtiva.value = 0;
    ultimoAlvo = null;

    if (comp === 'manga' || comp === 'meiamanga') {
      // fechamento: a arte se repete em volta do braço, no próprio material da pele
      const [c1, c2] = meta.braco_comp.direito;
      u.mangaAtiva.value = 1;
      u.mangaInicio.value = comp === 'manga' ? c1 * 0.12 + 0.01 : c1 + 0.015;
      u.mangaFim.value = c1 + c2 * 0.93;
      u.mangaArte.value = textura(arte, v, true);
      u.mangaRepeticao.value.set(Math.max(2, Math.round(3 / s)), 1 / (0.12 * s));
      u.mangaGiro.value = estado.giro;
      ultimoAlvo = alvoDaRegiao(comp === 'manga' ? 'braco' : 'antebraco');
    } else if (comp === 'patchwork') {
      colar(alvoDaRegiao('antebraco'), arte, v, medidasDaArte(arte, 0.1 * s), 0.08);
      colar(pontoNaPele(junta('joint-r-shoulder').lerp(junta('joint-r-elbow'), 0.55), [-1, 0, 0.4]), estado.secundarios[0] || estado.estilo, v + 1, 0.09 * s, 0.08);
      colar(pontoNaPele(junta('joint-r-elbow').lerp(junta('joint-r-hand'), 0.75), [-1, 0, 0.2]), estado.secundarios[1] || estado.estilo, v + 2, 0.065 * s, 0.06);
      colar(alvoDaRegiao('coxa'), estado.estilo, v + 3, 0.12 * s, 0.1);
      colar(pontoNaPele(junta('joint-r-knee').lerp(junta('joint-r-ankle'), 0.3), [-0.3, 0, 1]), estado.secundarios[0] || estado.estilo, v + 4, 0.08 * s, 0.08);
      ultimoAlvo = alvoDaRegiao('braco');
    } else {
      let alvo;
      let tamBase;
      if (estado.pontoManual) {
        alvo = estado.pontoManual;
        tamBase = estado.pontoManual.parte === 'tronco' ? 0.2 : 0.13;
      } else {
        alvo = alvoDaRegiao(estado.regiao);
        tamBase = ALVOS[estado.regiao].base;
      }
      colar(alvo, arte, v, medidasDaArte(arte, tamBase * s), tamBase * 0.8);
      ultimoAlvo = alvo;
      tamanhoAtual = tamBase * s;
    }
    // o top se ajusta para não cobrir a tatuagem no tronco: abre nas costas ou desce na frente
    u.mostrarTop.value = estado.top ? 1 : 0;
    u.topCostas.value = 1;
    u.faixaTop.value.y = topAlto;
    const noTronco = comp === 'unica' && ultimoAlvo && (estado.pontoManual ? estado.pontoManual.parte === 'tronco' : ['peito', 'costas'].includes(estado.regiao));
    if (noTronco) {
      const acimaDoTop = ultimoAlvo.ponto.y + tamanhoAtual / 2 < u.faixaTop.value.x + 0.01;
      const abaixo = ultimoAlvo.ponto.y < u.faixaTop.value.x + 0.03;
      if (ultimoAlvo.normal.z < 0) u.topCostas.value = 0;
      else if (abaixo || acimaDoTop) { /* tatuagem fora do top: nada muda */ }
      else u.faixaTop.value.y = Math.min(topAlto, Math.max(u.faixaTop.value.x + 0.07, ultimoAlvo.ponto.y - tamanhoAtual / 2 - 0.004));
    }
  }

  // ---------- câmera com transição suave ----------
  let animacao = null;
  function irPara(posicao, alvo, duracao = 700) {
    animacao = {
      de: camera.position.clone(), para: posicao,
      alvoDe: controles.target.clone(), alvoPara: alvo,
      inicio: performance.now(), duracao,
    };
  }
  function enquadrar(vista) {
    irPara(...calcularVista(vista));
  }
  function calcularVista(vista) {
    const box = geo.boundingBox;
    const alturaCorpo = box.max.y - box.min.y;
    const meio = alturaCorpo * 0.53;
    const dist = alturaCorpo * 2.15;
    if (vista === 'tatuagem' && ultimoAlvo) {
      const alvo = ultimoAlvo.ponto.clone();
      const dir = ultimoAlvo.normal.clone().setY(ultimoAlvo.normal.y * 0.5 + 0.12).normalize();
      return [alvo.clone().addScaledVector(dir, 0.95), alvo];
    }
    if (vista === 'rosto') {
      const cab = junta('joint-head');
      return [new THREE.Vector3(0.12, cab.y + 0.02, 0.85), new THREE.Vector3(0, cab.y - 0.02, 0)];
    }
    const pos = { frente: [0.35, 0.62, 1], costas: [-0.35, 0.62, -1], lado: [-1, 0.6, 0.25] }[vista] || [0.35, 0.62, 1];
    const v = new THREE.Vector3(pos[0], 0, pos[2]).normalize().multiplyScalar(dist);
    return [new THREE.Vector3(v.x, alturaCorpo * pos[1], v.z), new THREE.Vector3(0, meio, 0)];
  }

  // ---------- toque no corpo para posicionar ----------
  function parteMaisProxima(p) {
    let melhor = ['tronco', Infinity];
    for (const [nome, a, b] of SEGMENTOS) {
      const A = junta(a);
      const B = junta(b);
      const ab = B.clone().sub(A);
      const t = THREE.MathUtils.clamp(p.clone().sub(A).dot(ab) / ab.lengthSq(), 0, 1);
      const d = A.clone().addScaledVector(ab, t).distanceTo(p) * (nome === 'tronco' ? 0.55 : 1);
      if (d < melhor[1]) melhor = [nome, d];
    }
    return melhor[0];
  }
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
    const hit = raycaster.intersectObject(corpo, false)[0];
    if (!hit || hit.face.materialIndex !== 0) return;
    const parte = parteMaisProxima(hit.point);
    if (parte === 'cabeca') return;
    estado.pontoManual = { parte, ponto: hit.point.clone(), normal: hit.face.normal.clone() };
    estado.composicao = 'unica';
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
  renderer.setAnimationLoop((agora) => {
    if (!ativo) return;
    if (animacao) {
      const t = Math.min(1, (agora - animacao.inicio) / animacao.duracao);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      camera.position.lerpVectors(animacao.de, animacao.para, e);
      controles.target.lerpVectors(animacao.alvoDe, animacao.alvoPara, e);
      if (t >= 1) animacao = null;
    }
    controles.update();
    renderer.render(cena, camera);
  });
  controles.addEventListener('start', () => (animacao = null));

  // ajustes de corpo chegam em rajadas (sliders): agrupa num quadro só
  let pendente = false;
  let reenquadrar = false;
  function agendarCorpo(enquadrarDepois) {
    reenquadrar = reenquadrar || enquadrarDepois;
    if (pendente) return;
    pendente = true;
    requestAnimationFrame(() => {
      pendente = false;
      aplicarMorfos();
      aplicarTatuagens();
      if (reenquadrar) enquadrar('frente');
      reenquadrar = false;
      api.aoCorpo && api.aoCorpo(estado);
    });
  }

  aplicarMorfos();
  aplicarTatuagens();
  enquadrar('frente');
  camera.position.copy(animacao.para);
  controles.target.copy(animacao.alvoPara);
  animacao = null;

  const CHAVES_CORPO = ['genero', 'peso', 'musculo', 'altura', 'escala', ...AJUSTES.detalhes.map((d) => d[0])];
  const api = {
    estado,
    aoMudar: null,
    atualizar(mudancas) {
      mudancas = { ...mudancas };
      const trocaDeCorpo = !!(mudancas.corpo || mudancas.grupo || mudancas._aleatorio);
      delete mudancas._aleatorio;
      if (mudancas.grupo && !mudancas.corpo && !CHAVES_CORPO.some((k) => k in mudancas) && GRUPOS[mudancas.grupo]) mudancas.corpo = GRUPOS[mudancas.grupo].inicial;
      if ('genero' in mudancas && !mudancas.corpo && !mudancas.grupo) mudancas.grupo = mudancas.genero < 0.5 ? 'f' : 'm';
      // escolher outro corpo ou mexer na altura à mão desfaz o ajuste pelas medidas
      if ((trocaDeCorpo || 'altura' in mudancas) && !('escala' in mudancas)) {
        mudancas.escala = 1;
        mudancas.medidasCliente = null;
      }
      if (mudancas.corpo && CORPOS[mudancas.corpo]) {
        const { nome, grupo, ...valores } = CORPOS[mudancas.corpo];
        Object.assign(mudancas, valores);
        if (grupo !== estado.grupo && !('top' in mudancas)) mudancas.top = grupo === 'f'; // corpo masculino começa sem top
        mudancas.grupo = grupo;
      } else if (CHAVES_CORPO.some((k) => k in mudancas)) {
        mudancas.corpo = null; // ajustou à mão: sai do ponto de partida
      }
      const corpoMudou = CHAVES_CORPO.some((k) => k in mudancas && mudancas[k] !== estado[k]);
      Object.assign(estado, mudancas);
      if ('regiao' in mudancas || 'composicao' in mudancas) estado.pontoManual = null;
      if ('tom' in mudancas) pele.color.set(estado.tom);
      if ('roupa' in mudancas) pele.userData.u.corRoupa.value.set(estado.roupa);
      if ('cabelo' in mudancas) pele.userData.u.corCabelo.value.set(estado.cabelo);
      if ('semCabelo' in mudancas) pele.userData.u.mostrarCabelo.value = estado.semCabelo ? 0 : 1;
      if (corpoMudou) {
        estado.pontoManual = null; // a marcação feita à mão não vale depois de mudar o corpo
        agendarCorpo(trocaDeCorpo);
      } else {
        aplicarTatuagens();
      }
      if ('regiao' in mudancas || 'composicao' in mudancas) {
        requestAnimationFrame(() => requestAnimationFrame(() => enquadrar('tatuagem')));
      }
    },
    aleatorio() {
      const r = (a, b) => a + Math.random() * (b - a);
      const g = Math.random() < 0.5 ? r(0, 0.3) : r(0.7, 1);
      api.atualizar({
        genero: g, peso: r(0.15, 0.9), musculo: r(0.2, 0.9), altura: r(-0.8, 0.8),
        ombros: r(-0.5, 0.6), cintura: r(-0.5, 0.5), quadril: r(-0.4, 0.7), barriga: r(-0.5, 0.5), busto: r(-0.3, 0.8),
        tom: TONS_DE_PELE[Math.floor(Math.random() * TONS_DE_PELE.length)],
        grupo: g < 0.5 ? 'f' : 'm',
        top: g < 0.5,
        _aleatorio: true,
      });
    },
    vista: enquadrar,
    // medidas do corpo na tela, em cm e kg
    medidas: () => medir(medidor, posicoes),
    // molda o corpo às medidas do cliente (campos vazios ficam livres); devolve as medidas obtidas
    ajustarMedidas(alvos) {
      const limpos = Object.fromEntries(Object.entries(alvos).filter(([, v]) => v > 0));
      const inicio = Object.fromEntries(CHAVES_CORPO.map((k) => [k, estado[k]]));
      const { valores } = ajustarAsMedidas(dadosCorpo, medidor, inicio, limpos);
      delete valores.genero;
      api.atualizar({ ...valores, medidasCliente: Object.keys(limpos).length ? limpos : null });
      aplicarMorfos(); // já, para medir o resultado sem esperar o próximo quadro
      aplicarTatuagens();
      return medir(medidor, posicoes);
    },
    // tamanho real da arte no corpo
    tamanhoInfo() {
      const b = tamanhoBase();
      const cm = b.cm * estado.tamanho;
      const arte = estado.foto && fotoCanvas ? FOTO : estado.estilo;
      const [w, h] = estado.composicao === 'unica' || estado.composicao === 'patchwork' ? medidasDaArte(arte, cm) : [cm, cm];
      const r = (x) => (Math.round(x * 2) / 2).toLocaleString('pt-BR');
      const texto = w === h ? `${r(cm)} cm` : `${r(w)} × ${r(h)} cm`;
      return { base: b.cm, cm, rotulo: b.rotulo, texto };
    },
    // imagem que a pessoa anexou (canvas já tratado) ou null para voltar às artes de exemplo
    usarFoto(canvas) {
      for (const [k, t] of texturas) if (k.startsWith(FOTO)) { t.dispose(); texturas.delete(k); }
      fotoCanvas = canvas || null;
      estado.foto = !!canvas;
      aplicarTatuagens();
    },
    temFoto: () => !!fotoCanvas,
    // fotos do corpo em vistas fixas (para salvar e mandar), sem mexer na câmera da pessoa
    capturarVistas(vistas, largura = 720, altura = 960) {
      const antes = { pos: camera.position.clone(), alvo: controles.target.clone(), aspect: camera.aspect, ratio: renderer.getPixelRatio() };
      const tam = renderer.getSize(new THREE.Vector2());
      animacao = null;
      renderer.setPixelRatio(1);
      renderer.setSize(largura, altura, false);
      camera.aspect = largura / altura;
      camera.updateProjectionMatrix();
      const imagens = vistas.map((vista) => {
        const [pos, alvo] = calcularVista(vista);
        camera.position.copy(pos);
        controles.target.copy(alvo);
        camera.lookAt(alvo);
        renderer.render(cena, camera);
        const c = document.createElement('canvas');
        c.width = largura;
        c.height = altura;
        c.getContext('2d').drawImage(renderer.domElement, 0, 0);
        return c;
      });
      renderer.setPixelRatio(antes.ratio);
      renderer.setSize(tam.x, tam.y, false);
      camera.aspect = antes.aspect;
      camera.updateProjectionMatrix();
      camera.position.copy(antes.pos);
      controles.target.copy(antes.alvo);
      controles.update();
      renderer.render(cena, camera);
      return imagens;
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
    // usados nos testes automáticos
    _contarDecals: () => decals.children.length + pele.userData.u.mangaAtiva.value,
    _alturaCorpo: () => geo.boundingBox.max.y - geo.boundingBox.min.y,
  };
  return api;
}
