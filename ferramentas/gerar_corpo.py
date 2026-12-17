"""Gera os arquivos do corpo 3D (assets/corpo/) a partir dos dados do MPFB2.

Base mesh e targets do MakeHuman / MPFB2 são CC0 (domínio público).
Uso: python3 ferramentas/gerar_corpo.py CAMINHO/mpfb2/src/mpfb/data assets/corpo

O script:
- lê o base.obj e mantém só o corpo, os olhos e a "touca" de cabelo;
- monta os morfos (gênero, peso, musculatura, altura e detalhes) e comprime
  com SVD para o navegador baixar pouco;
- calcula atributos por vértice para a roupa e para a manga de tatuagem.
"""
import gzip, json, os, sys, struct
import numpy as np

DADOS, SAIDA = sys.argv[1], sys.argv[2]
os.makedirs(SAIDA, exist_ok=True)
ESCALA = 0.1  # decímetros -> metros
K_MAX = 40
ERRO_MAX_MM = 1.5

grupos = json.load(open(os.path.join(DADOS, 'mesh_metadata/basemesh_vertex_groups.json')))
def faixa(nome):
    return np.concatenate([np.arange(a, b + 1) for a, b in grupos[nome]])

# ---------- malha ----------
V, faces = [], {}
g_atual = None
for l in open(os.path.join(DADOS, '3dobjs/base.obj')):
    if l.startswith('v '):
        V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '):
        g_atual = l.split()[1]
    elif l.startswith('f '):
        idx = [int(p.split('/')[0]) - 1 for p in l.split()[1:]]
        faces.setdefault(g_atual, []).append(idx)
V = np.array(V, dtype=np.float64)
NV0 = len(V)

PARTES = ['body', 'helper-l-eye', 'helper-r-eye', 'helper-hair']
manter = np.concatenate([faixa(p) for p in PARTES])
JUNTAS = ['joint-r-shoulder', 'joint-r-elbow', 'joint-r-hand', 'joint-l-shoulder', 'joint-l-elbow', 'joint-l-hand',
          'joint-r-upper-leg', 'joint-r-knee', 'joint-r-ankle', 'joint-l-upper-leg', 'joint-l-knee', 'joint-l-ankle',
          'joint-pelvis', 'joint-spine-1', 'joint-spine-2', 'joint-spine-3', 'joint-spine-4', 'joint-neck', 'joint-head',
          'joint-r-clavicle', 'joint-l-clavicle', 'joint-r-scapula', 'joint-l-scapula']
# uma "âncora" por junta: o vértice do cubo da junta mais perto do centro
ancoras = []
for j in JUNTAS:
    ids = faixa(j)
    c = V[ids].mean(0)
    ancoras.append(ids[np.argmin(((V[ids] - c) ** 2).sum(1))])
sub = np.concatenate([manter, np.array(ancoras)])
novo = -np.ones(NV0, dtype=np.int64)
novo[sub] = np.arange(len(sub))
N = len(sub)

def tri(grupo):
    out = []
    for f in faces[grupo]:
        for i in range(1, len(f) - 1):
            out += [novo[f[0]], novo[f[i]], novo[f[i + 1]]]
    return out
grupos_render = {}
indices = []
for p in PARTES:
    t = tri(p)
    grupos_render[p] = [len(indices), len(t)]
    indices += t
indices = np.array(indices, dtype=np.uint16)
assert indices.max() < N

# ---------- targets ----------
def ler_target(rel):
    d = np.zeros((NV0, 3))
    caminho = os.path.join(DADOS, 'targets', rel + '.target.gz')
    for l in gzip.open(caminho, 'rt'):
        l = l.strip()
        if not l or l.startswith('#'):
            continue
        p = l.split()
        d[int(p[0])] = [float(p[1]), float(p[2]), float(p[3])]
    return d[sub] * ESCALA

nomes, mats = [], []
# No MakeHuman o gênero vem dos alvos por etnia (o 'universal' médio é vazio).
for gen in ['female', 'male']:
    # média das três etnias, como o MakeHuman faz por padrão (1/3 cada)
    nomes.append(f'macrodetails/{gen}-young')
    mats.append(sum(ler_target(f'macrodetails/{et}-{gen}-young') for et in ['african', 'asian', 'caucasian']) / 3)
for gen in ['female', 'male']:
    for mu in ['minmuscle', 'averagemuscle', 'maxmuscle']:
        for pe in ['minweight', 'averageweight', 'maxweight']:
            nome = f'macrodetails/universal-{gen}-young-{mu}-{pe}'
            nomes.append(nome); mats.append(ler_target(nome))
            for h in ['minheight', 'maxheight']:
                nome = f'macrodetails/height/{gen}-young-{mu}-{pe}-{h}'
                nomes.append(nome); mats.append(ler_target(nome))
DETALHES = {
    'ombros': ('torso/measure-shoulder-dist-decr', 'torso/measure-shoulder-dist-incr'),
    'cintura': ('torso/measure-waist-circ-decr', 'torso/measure-waist-circ-incr'),
    'quadril': ('torso/measure-hips-circ-decr', 'torso/measure-hips-circ-incr'),
    'barriga': ('stomach/stomach-pregnant-decr', 'stomach/stomach-pregnant-incr'),
    'busto': ('breast/female-young-averagemuscle-averageweight-mincup-averagefirmness',
              'breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness'),
}
for k, (a, b) in DETALHES.items():
    for nome in (a, b):
        nomes.append(nome); mats.append(ler_target(nome))
T = np.stack([m.reshape(-1) for m in mats])  # (nt, N*3)

U, S, Vt = np.linalg.svd(T, full_matrices=False)
for K in range(4, min(K_MAX, len(S)) + 1):
    rec = (U[:, :K] * S[:K]) @ Vt[:K]
    err = np.abs(rec - T).reshape(len(nomes), -1, 3)
    err = np.sqrt((err ** 2).sum(2)).max() * 1000
    if err < ERRO_MAX_MM:
        break
print('componentes', K, 'erro max mm', round(err, 3))
PASSO = 0.0002  # 0,2 mm por unidade
B = (Vt[:K] * S[:K, None])  # componentes já em metros
P = U[:, :K]  # (nt, K)
B8 = np.round(B / PASSO).astype(np.int16)
escalas = np.full(K, PASSO)
rec = P @ (B8 * PASSO)
err8 = np.sqrt(((rec - T).reshape(len(nomes), -1, 3) ** 2).sum(2)).max() * 1000
print('erro max mm quantizado', round(err8, 3))

# ---------- posições, centralização ----------
pos = V[sub] * ESCALA
pos[:, 1] -= (V[faixa('body'), 1].min() * ESCALA)

def junta(nome):
    return pos[novo[ancoras[JUNTAS.index(nome)]]]

# ---------- atributos ----------
nb = len(faixa('body'))
# manga: coordenadas cilíndricas nos dois braços (ombro->cotovelo->punho)
manga = np.zeros((N, 4), dtype=np.float32)  # lado(+1 dir, -1 esq, 0 nada), s (m), cos, sin
def braco(lado, pref):
    J = [junta(f'joint-{pref}-shoulder'), junta(f'joint-{pref}-elbow'), junta(f'joint-{pref}-hand')]
    seg = [(J[0], J[1]), (J[1], J[2])]
    comp = [np.linalg.norm(b - a) for a, b in seg]
    for i in range(nb):
        p = pos[i]
        melhor = None
        acum = 0.0
        for k, (a, b) in enumerate(seg):
            ab = b - a; t = np.dot(p - a, ab) / np.dot(ab, ab)
            tc = min(max(t, 0), 1)
            q = a + ab * tc
            d = np.linalg.norm(p - q)
            if melhor is None or d < melhor[0]:
                melhor = (d, k, t, tc, acum + tc * comp[k], ab, q)
            acum += comp[k]
        d, k, t, tc, s, ab, q = melhor
        if k == 0 and t < 0.12:
            continue  # ombro/axila fica de fora
        if k == 1 and t > 1.0:
            continue  # mão
        if d > 0.075:
            continue
        # lado de fora do torso: x além do ombro na direção do braço
        if lado * (p[0] - J[0][0]) > 0.02:  # lado: +1 para o braço em -x
            continue
        eixo = ab / np.linalg.norm(ab)
        ref = np.array([0, 0, 1.0]); ref = ref - eixo * np.dot(ref, eixo); ref /= np.linalg.norm(ref)
        bi = np.cross(eixo, ref)
        r = p - q; r = r - eixo * np.dot(r, eixo)
        nr = np.linalg.norm(r) + 1e-9
        manga[i] = [lado, s, np.dot(r, ref) / nr, np.dot(r, bi) / nr]
    return comp
comp_d = braco(1, 'r')   # braço direito do personagem fica em -x
comp_e = braco(-1, 'l')
print('braço direito m', [round(c, 3) for c in comp_d], 'vértices', int((manga[:, 0] == 1).sum()))

# roupa: short e top, por altura em relação às juntas (corpo em pose A)
roupa = np.zeros((N, 2), dtype=np.uint8)
y_pelve = junta('joint-pelvis')[1]
y_coxa = junta('joint-r-upper-leg')[1]
y_joelho = junta('joint-r-knee')[1]
y_ombro = junta('joint-r-shoulder')[1]
y_peito = junta('joint-spine-2')[1]
largura_quadril = abs(junta('joint-r-upper-leg')[0]) * 2.2
for i in range(nb):
    p = pos[i]
    em_braco = manga[i, 0] != 0
    perto_maos = abs(p[0]) > largura_quadril  # mãos e antebraços pendurados ficam de fora
    if not em_braco and not perto_maos and (y_coxa - 0.15) <= p[1] <= (y_pelve + 0.04):
        roupa[i, 0] = 255
    if not em_braco and abs(p[0]) < abs(junta('joint-r-shoulder')[0]) * 0.92 and (y_peito - 0.035) <= p[1] <= (y_ombro - 0.075):
        roupa[i, 1] = 255

# olhos: cor por vértice (íris voltada para frente)
cor_olho = np.zeros((N, 3), dtype=np.uint8)
for nome in ['helper-l-eye', 'helper-r-eye']:
    ids = novo[faixa(nome)]
    c = pos[ids].mean(0)
    for i in ids:
        d = pos[i] - c; d /= np.linalg.norm(d) + 1e-9
        z = d[2]
        if z > 0.97: cor = (18, 12, 10)
        elif z > 0.86: cor = (92, 62, 40)
        else: cor = (238, 234, 228)
        cor_olho[i] = cor

# ---------- grava ----------
partes = []
def add(nome, arr):
    b = arr.tobytes()
    off = sum(len(x[1]) for x in partes)
    pad = (-off) % 4
    if pad:
        partes.append(('pad', b'\0' * pad)); off += pad
    partes.append((nome, b))
    return {'offset': off, 'bytes': len(b), 'dtype': str(arr.dtype), 'shape': list(arr.shape)}
meta = {'versao': 1, 'vertices': N, 'grupos': grupos_render,
        'juntas': {j: int(novo[a]) for j, a in zip(JUNTAS, ancoras)},
        'targets': nomes, 'detalhes': {k: list(v) for k, v in DETALHES.items()},
        'componentes': int(K), 'escalas': escalas.round(8).tolist(),
        'projecao': P.round(6).tolist(),
        'braco_comp': {'direito': [float(c) for c in comp_d], 'esquerdo': [float(c) for c in comp_e]},
        'credito': 'Base mesh e targets: MakeHuman / MPFB2 (CC0 1.0).'}
meta['arrays'] = {
    'posicao': add('posicao', pos.astype(np.float32)),
    'indices': add('indices', indices),
    'manga': add('manga', manga.astype(np.float32)),
    'roupa': add('roupa', roupa),
    'cor_olho': add('cor_olho', cor_olho),
}
# o GitHub Pages não comprime .bin, então gravamos já em gzip (o navegador descompacta)
with gzip.open(os.path.join(SAIDA, 'morfos.bin.gz'), 'wb', compresslevel=9) as f:
    # bytes baixos e altos separados: comprime bem melhor
    bruto = B8.astype('<i2').view(np.uint8).reshape(-1, 2)
    f.write(bruto[:, 0].tobytes()); f.write(bruto[:, 1].tobytes())
with gzip.open(os.path.join(SAIDA, 'corpo.bin.gz'), 'wb', compresslevel=9) as f:
    for _, b in partes: f.write(b)
meta['morfos'] = {'dtype': 'int16-planos', 'shape': [int(K), int(N * 3)]}
json.dump(meta, open(os.path.join(SAIDA, 'corpo.json'), 'w'), separators=(',', ':'))
for n in ['corpo.bin.gz', 'morfos.bin.gz', 'corpo.json']:
    print(n, round(os.path.getsize(os.path.join(SAIDA, n)) / 1024), 'KB')
