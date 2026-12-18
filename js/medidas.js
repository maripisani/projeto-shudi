// Medidas do corpo 3D em centímetros e quilos, e o ajuste do corpo às medidas reais do cliente.
// Funções puras (sem three.js), usadas pelo provador e pelos testes.
//
// Como medimos, do jeito da fita métrica:
// - altura: do chão ao topo da cabeça;
// - peso: volume do corpo vezes a densidade média do corpo humano (cerca de 1,01 kg por litro);
// - peito, cintura e quadril: cortes horizontais do tronco; a fita passa por cima das reentrâncias,
//   então usamos o contorno convexo do corte. Peito e quadril = parte mais cheia, cintura = parte mais fina;
// - braço: corte no meio do braço (entre ombro e cotovelo), na parte mais cheia.

export const DENSIDADE = 1010; // kg/m³

export const CAMPOS_MEDIDA = [
  ['altura', 'Altura', 'cm', 140, 210],
  ['peso', 'Peso', 'kg', 35, 160],
  ['peito', 'Peito ou busto', 'cm', 65, 150],
  ['cintura', 'Cintura', 'cm', 50, 150],
  ['quadril', 'Quadril', 'cm', 70, 160],
  ['braco', 'Braço', 'cm', 18, 50],
];

// Pesos dos "targets" do MakeHuman para um conjunto de valores (genero, peso, musculo, altura e detalhes).
export function pesosDoCorpo(meta, idxTarget, valores) {
  const w = new Float32Array(meta.targets.length);
  const tres = (v) => (v < 0.5 ? [1 - 2 * v, 2 * v, 0] : [0, 2 - 2 * v, 2 * v - 1]);
  const g = [1 - valores.genero, valores.genero];
  const m = tres(valores.musculo);
  const p = tres(valores.peso);
  const nomesM = ['minmuscle', 'averagemuscle', 'maxmuscle'];
  const nomesP = ['minweight', 'averageweight', 'maxweight'];
  const h = valores.altura;
  ['female', 'male'].forEach((gen, gi) => {
    if (g[gi]) w[idxTarget[`macrodetails/${gen}-young`]] += g[gi]; // traços de gênero (base do MakeHuman é neutra)
    nomesM.forEach((mu, mi) => {
      nomesP.forEach((pe, pi) => {
        const peso = g[gi] * m[mi] * p[pi];
        if (!peso) return;
        w[idxTarget[`macrodetails/universal-${gen}-young-${mu}-${pe}`]] += peso;
        if (h < 0) w[idxTarget[`macrodetails/height/${gen}-young-${mu}-${pe}-minheight`]] += peso * -h;
        if (h > 0) w[idxTarget[`macrodetails/height/${gen}-young-${mu}-${pe}-maxheight`]] += peso * h;
      });
    });
  });
  for (const [k, [menos, mais]] of Object.entries(meta.detalhes)) {
    let v = valores[k] || 0;
    if (k === 'busto') v = v * g[0]; // busto acompanha os traços femininos
    if (v < 0) w[idxTarget[menos]] += -v;
    if (v > 0) w[idxTarget[mais]] += v;
  }
  return w;
}

// Posições do corpo para os valores dados (pés no chão, escala uniforme opcional).
export function calcularPosicoes(dados, valores, saida) {
  const { meta, idxTarget, base, morfos, K, L, P, N } = dados;
  const w = pesosDoCorpo(meta, idxTarget, valores);
  const c = new Float32Array(K);
  for (let t = 0; t < w.length; t++) {
    if (!w[t]) continue;
    const linha = P[t];
    for (let k = 0; k < K; k++) c[k] += w[t] * linha[k];
  }
  const pos = saida || new Float32Array(base.length);
  pos.set(base);
  for (let k = 0; k < K; k++) {
    const ck = c[k];
    if (Math.abs(ck) < 1e-6) continue;
    const off = k * L;
    for (let i = 0; i < L; i++) pos[i] += ck * morfos[off + i];
  }
  let minY = Infinity;
  for (let i = 1; i < N * 3; i += 3) if (pos[i] < minY) minY = pos[i];
  const e = valores.escala || 1;
  for (let i = 0; i < N * 3; i += 3) {
    pos[i] *= e;
    pos[i + 1] = (pos[i + 1] - minY) * e;
    pos[i + 2] *= e;
  }
  return pos;
}

// Separa os vértices por parte do corpo (no corpo base) e guarda os triângulos de cada medida.
export function prepararMedidor(base, indices, fimCorpo, juntas, segmentos, N) {
  const j = (n) => { const i = juntas[n]; return [base[i * 3], base[i * 3 + 1], base[i * 3 + 2]]; };
  const segs = segmentos.map(([nome, a, b]) => [nome, j(a), j(b)]);
  const parte = new Array(N).fill('');
  const usado = new Uint8Array(N);
  for (let i = 0; i < fimCorpo; i++) usado[indices[i]] = 1;
  for (let v = 0; v < N; v++) {
    if (!usado[v]) continue;
    const p = [base[v * 3], base[v * 3 + 1], base[v * 3 + 2]];
    let melhor = '', dm = Infinity;
    for (const [nome, A, B] of segs) {
      const ab = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
      const ap = [p[0] - A[0], p[1] - A[1], p[2] - A[2]];
      const t = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)));
      const d = Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t);
      if (d < dm) { dm = d; melhor = nome; }
    }
    parte[v] = melhor;
  }
  const tris = (aceita) => {
    const out = [];
    for (let i = 0; i < fimCorpo; i += 3) {
      const a = indices[i], b = indices[i + 1], c = indices[i + 2];
      if (aceita(parte[a]) && aceita(parte[b]) && aceita(parte[c])) out.push(a, b, c);
    }
    return Uint32Array.from(out);
  };
  return {
    juntas,
    corpo: Uint32Array.from(indices.subarray(0, fimCorpo)),
    tronco: tris((p) => p === 'tronco'),
    quadril: tris((p) => p === 'tronco' || p.startsWith('coxa')),
    braco: tris((p) => p === 'bracoD'),
  };
}

// Perímetro do contorno convexo de pontos 2D [x0, y0, x1, y1, ...].
function perimetroConvexo(pts) {
  const n = pts.length / 2;
  if (n < 3) return 0;
  const idx = Array.from({ length: n }, (_, i) => i).sort((a, b) => pts[a * 2] - pts[b * 2] || pts[a * 2 + 1] - pts[b * 2 + 1]);
  const cruz = (o, a, b) => (pts[a * 2] - pts[o * 2]) * (pts[b * 2 + 1] - pts[o * 2 + 1]) - (pts[a * 2 + 1] - pts[o * 2 + 1]) * (pts[b * 2] - pts[o * 2]);
  const baixo = [];
  for (const i of idx) {
    while (baixo.length >= 2 && cruz(baixo[baixo.length - 2], baixo[baixo.length - 1], i) <= 0) baixo.pop();
    baixo.push(i);
  }
  const cima = [];
  for (let k = idx.length - 1; k >= 0; k--) {
    const i = idx[k];
    while (cima.length >= 2 && cruz(cima[cima.length - 2], cima[cima.length - 1], i) <= 0) cima.pop();
    cima.push(i);
  }
  const casco = baixo.slice(0, -1).concat(cima.slice(0, -1));
  let per = 0;
  for (let k = 0; k < casco.length; k++) {
    const a = casco[k], b = casco[(k + 1) % casco.length];
    per += Math.hypot(pts[a * 2] - pts[b * 2], pts[a * 2 + 1] - pts[b * 2 + 1]);
  }
  return per;
}

// Corte por um plano (ponto o, normal n; u e v formam a base do plano): perímetro convexo.
function corte(pos, tris, o, n, u, v) {
  const pts = [];
  const d = (i) => (pos[i * 3] - o[0]) * n[0] + (pos[i * 3 + 1] - o[1]) * n[1] + (pos[i * 3 + 2] - o[2]) * n[2];
  const add = (i, j, di, dj) => {
    const t = di / (di - dj);
    const x = pos[i * 3] + (pos[j * 3] - pos[i * 3]) * t - o[0];
    const y = pos[i * 3 + 1] + (pos[j * 3 + 1] - pos[i * 3 + 1]) * t - o[1];
    const z = pos[i * 3 + 2] + (pos[j * 3 + 2] - pos[i * 3 + 2]) * t - o[2];
    pts.push(x * u[0] + y * u[1] + z * u[2], x * v[0] + y * v[1] + z * v[2]);
  };
  for (let k = 0; k < tris.length; k += 3) {
    const a = tris[k], b = tris[k + 1], c = tris[k + 2];
    const da = d(a), db = d(b), dc = d(c);
    if ((da > 0) === (db > 0) && (db > 0) === (dc > 0)) continue;
    if ((da > 0) !== (db > 0)) add(a, b, da, db);
    if ((db > 0) !== (dc > 0)) add(b, c, db, dc);
    if ((dc > 0) !== (da > 0)) add(c, a, dc, da);
  }
  return perimetroConvexo(pts);
}

function cortesHorizontais(pos, tris, y0, y1, passos) {
  const r = [];
  for (let s = 0; s <= passos; s++) {
    const y = y0 + ((y1 - y0) * s) / passos;
    r.push(corte(pos, tris, [0, y, 0], [0, 1, 0], [1, 0, 0], [0, 0, 1]));
  }
  return r;
}

// Todas as medidas de um corpo (posições em metros). Devolve cm e kg.
export function medir(med, pos) {
  const J = (n) => { const i = med.juntas[n]; return [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]; };
  const y = (n) => J(n)[1];
  const mix = (a, b, t) => a + (b - a) * t;
  // altura
  let minY = Infinity, maxY = -Infinity;
  const corpo = med.corpo;
  for (let k = 0; k < corpo.length; k++) {
    const yy = pos[corpo[k] * 3 + 1];
    if (yy < minY) minY = yy;
    if (yy > maxY) maxY = yy;
  }
  // volume (teorema da divergência sobre os triângulos do corpo)
  let vol = 0;
  for (let k = 0; k < corpo.length; k += 3) {
    const a = corpo[k] * 3, b = corpo[k + 1] * 3, c = corpo[k + 2] * 3;
    vol += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1])
      - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c])
      + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]);
  }
  vol = Math.abs(vol) / 6;
  const s1 = y('joint-spine-1'), s2 = y('joint-spine-2'), s3 = y('joint-spine-3');
  const peito = Math.max(...cortesHorizontais(pos, med.tronco, mix(s2, s1, 0.3), mix(s1, y('joint-neck'), 0.1), 10));
  const cintura = Math.min(...cortesHorizontais(pos, med.tronco, mix(s3, s2, 0.2), mix(s2, s1, 0.2), 10));
  const quadril = Math.max(...cortesHorizontais(pos, med.quadril, y('joint-r-upper-leg') - 0.1 * (maxY - minY) / 1.7, y('joint-pelvis'), 10));
  // braço: cortes perpendiculares ao braço direito, entre 45% e 60% do caminho ombro → cotovelo
  const A = J('joint-r-shoulder'), B = J('joint-r-elbow');
  const n = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
  const nl = Math.hypot(...n);
  n[0] /= nl; n[1] /= nl; n[2] /= nl;
  let u = [n[1], -n[0], 0];
  const ul = Math.hypot(...u) || 1;
  u = [u[0] / ul, u[1] / ul, 0];
  const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  let braco = 0;
  for (const t of [0.45, 0.52, 0.6]) {
    braco = Math.max(braco, corte(pos, med.braco, [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t], n, u, v));
  }
  return {
    altura: (maxY - minY) * 100,
    peso: vol * DENSIDADE,
    peito: peito * 100,
    cintura: cintura * 100,
    quadril: quadril * 100,
    braco: braco * 100,
  };
}

// Ajusta os valores do corpo para chegar perto das medidas pedidas (campos vazios ficam livres).
// A altura sai exata com uma escala uniforme pequena; o resto vem dos controles do corpo.
// Devolve { valores, medidas }.
export function ajustarAsMedidas(dados, med, inicio, alvos) {
  const pos = new Float32Array(dados.base.length);
  const LIM = { peso: [0, 1], musculo: [0, 1], altura: [-1, 1], ombros: [-1, 1], cintura: [-1, 1], quadril: [-1, 1], barriga: [-1, 1], busto: [-1, 1] };
  const valores = { ...inicio, escala: 1 };
  const avaliar = (vals) => {
    const sem = calcularPosicoes(dados, { ...vals, escala: 1 }, pos);
    const m0 = medir(med, sem);
    let escala = 1;
    if (alvos.altura) escala = Math.min(1.2, Math.max(0.83, alvos.altura / m0.altura));
    if (escala === 1) return { m: m0, escala };
    calcularPosicoes(dados, { ...vals, escala }, pos);
    return { m: medir(med, pos), escala };
  };

  // 1) altura: o controle de altura (proporções) chega perto; o resto vira escala
  if (alvos.altura) {
    let lo = -1, hi = 1;
    for (let i = 0; i < 14; i++) {
      const meio = (lo + hi) / 2;
      const h = medir(med, calcularPosicoes(dados, { ...valores, altura: meio, escala: 1 }, pos)).altura;
      if (h < alvos.altura) lo = meio; else hi = meio;
    }
    valores.altura = (lo + hi) / 2;
  }

  // 2) as outras medidas: Gauss-Newton com amortecimento, puxando de leve para o ponto de partida
  const params = ['peso', 'musculo', 'cintura', 'quadril', 'barriga', 'ombros'];
  if (valores.genero < 0.5) params.push('busto');
  const SIGMA = { peso: 1.5, peito: 1, cintura: 1, quadril: 1, braco: 0.5 };
  const chaves = Object.keys(SIGMA).filter((k) => alvos[k]);
  if (chaves.length) {
    const partida = Object.fromEntries(params.map((p) => [p, valores[p]]));
    // quanto cada controle "prefere" ficar onde estava; sem a medida do braço, a musculatura quase não mexe
    const LAMBDA = Object.fromEntries(params.map((p) => [p, p === 'musculo' && !alvos.braco ? 2 : 0.6]));
    const residuos = (m, vals) => [
      ...chaves.map((k) => (m[k] - alvos[k]) / SIGMA[k]),
      ...params.map((p) => (vals[p] - partida[p]) * LAMBDA[p]),
    ];
    let atual = avaliar(valores);
    let r = residuos(atual.m, valores);
    let custo = r.reduce((s, x) => s + x * x, 0);
    let mu = 1;
    for (let it = 0; it < 12; it++) {
      const h = 0.02;
      const Jc = params.map((p) => {
        const passo = valores[p] + h <= LIM[p][1] ? h : -h;
        const v2 = { ...valores, [p]: valores[p] + passo };
        const r2 = residuos(avaliar(v2).m, v2);
        return r2.map((x, i) => (x - r[i]) / passo);
      });
      // (JᵀJ + mu·I) δ = −Jᵀr
      const n = params.length;
      const A = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => Jc[a].reduce((s, x, i) => s + x * Jc[b][i], 0) + (a === b ? mu : 0)));
      const g = Jc.map((col) => -col.reduce((s, x, i) => s + x * r[i], 0));
      const delta = resolver(A, g);
      if (!delta) break;
      const prox = { ...valores };
      params.forEach((p, i) => { prox[p] = Math.min(LIM[p][1], Math.max(LIM[p][0], prox[p] + delta[i])); });
      const av = avaliar(prox);
      const r2 = residuos(av.m, prox);
      const c2 = r2.reduce((s, x) => s + x * x, 0);
      if (c2 < custo) {
        const ganho = custo - c2;
        Object.assign(valores, prox);
        atual = av; r = r2; custo = c2;
        mu = Math.max(0.05, mu * 0.5);
        if (ganho < 1e-3) break;
      } else {
        mu *= 4;
        if (mu > 1e4) break;
      }
    }
  }
  const fim = avaliar(valores);
  valores.escala = fim.escala;
  return { valores, medidas: fim.m };
}

function resolver(A, b) {
  const n = b.length;
  const M = A.map((linha, i) => [...linha, b[i]]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    if (Math.abs(M[piv][c]) < 1e-12) return null;
    [M[c], M[piv]] = [M[piv], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((linha, i) => linha[n] / linha[i]);
}
