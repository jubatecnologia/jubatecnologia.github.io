// Leão da Jubá em 3D: acompanha o ponteiro, respira e ruge ao toque.
import * as T from 'three';
import * as G from './geo.js';

const box = document.getElementById('leao');
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const p = (t, a, l) => cl((t - a) / l);
const io = x => x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2;
const oQ = x => 1 - (1 - x) ** 5;
const oB = x => 1 + 2.5 * (x - 1) ** 3 + 1.5 * (x - 1) ** 2;
const nz = (t, s) => (Math.sin(t * 61 + s * 3.1) + Math.sin(t * 97 + s * 7.7) * .7 + Math.sin(t * 143 + s * 1.3) * .45) / 2.15;

const r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
r.setPixelRatio(Math.min(devicePixelRatio, 2));
r.shadowMap.enabled = true;
r.shadowMap.type = T.PCFSoftShadowMap;
r.toneMapping = T.NeutralToneMapping;
box.appendChild(r.domElement);

const sc = new T.Scene();
const cam = new T.PerspectiveCamera(28, 1, 50, 9000);

// estúdio de luz, só para os reflexos
{
  const e = new T.Scene();
  e.background = new T.Color('#0a1030');
  const painel = (c, i, x, y, z, w, h) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: 2 }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m);
  };
  painel('#fff4e2', 7, -5, 7, 6, 7, 3);
  painel('#3350ff', 9, -9, 0, -2, 2, 12);
  painel('#3350ff', 9, 9, 0, -2, 2, 12);
  painel('#ffffff', 2.2, 6, 3, 7, 2, 7);
  sc.environment = new T.PMREMGenerator(r).fromScene(e, .03).texture;
  sc.environmentIntensity = .42;
}

const creme = new T.MeshPhysicalMaterial({ color: '#FFF3E4', roughness: .4, clearcoat: .7, clearcoatRoughness: .22, side: 2 });
const dente = new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: .16, clearcoat: 1, side: 2 });
const azul = new T.MeshPhysicalMaterial({ color: '#0d1fc0', roughness: .3, clearcoat: .8, side: 2 });
const limao = new T.MeshBasicMaterial({ color: '#DCF862', toneMapped: false });
const escuro = new T.MeshBasicMaterial({ color: '#02030c' });

// placa com chanfro; z(x, y) inclina a face da frente
function placa(P, dep, z, bv = 4, lado = 1) {
  const s = new T.Shape(P.map(q => new T.Vector2(q[0], -q[1])));
  const g = new T.ExtrudeGeometry(s, { depth: dep, bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelOffset: -bv, bevelSegments: 2, curveSegments: 1 });
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) - dep - bv + z(Math.abs(a.getX(i)), -a.getY(i)));
  if (lado < 0) {
    for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i));
    for (const n of ['position', 'normal', 'uv']) {
      const b = g.attributes[n], k = b.itemSize, A = b.array;
      for (let i = 0; i < b.count; i += 3) for (let j = 0; j < k; j++) {
        const u = (i + 1) * k + j, v = (i + 2) * k + j, w = A[u]; A[u] = A[v]; A[v] = w;
      }
    }
  }
  g.computeVertexNormals();
  // a face da frente recebe uma normal só, para ficar lisa
  const Q = g.attributes.position, N = g.attributes.normal, gr = g.groups[0], L = [];
  const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3();
  let maior = 0, bn = new T.Vector3(0, 0, 1);
  for (let i = gr.start; i < gr.start + gr.count; i += 3) {
    A.fromBufferAttribute(Q, i); B.fromBufferAttribute(Q, i + 1).sub(A); C.fromBufferAttribute(Q, i + 2).sub(A); B.cross(C);
    const ar = B.length();
    if (N.getZ(i) > 0 || B.z >= 0) { L.push(i); if (ar > maior) { maior = ar; bn = B.clone().normalize(); } }
  }
  for (const i of L) for (let j = 0; j < 3; j++) N.setXYZ(i + j, bn.x, bn.y, bn.z);
  return g;
}

const leao = new T.Group();
sc.add(leao);
function par(P, dep, z, mat, piv, pai = leao, bv = 4) {
  return [1, -1].map(q => {
    const m = new T.Mesh(placa(P, dep, z, bv, q), mat);
    m.castShadow = m.receiveShadow = true;
    const g = new T.Group();
    g.position.set(q * piv[0], -piv[1], 0);
    m.position.set(-q * piv[0], piv[1], 0);
    g.add(m); pai.add(g);
    g.userData = { q, x: q * piv[0], y: -piv[1] };
    return g;
  });
}

const juba = G.mane.map((P, k) => par(P, 46, x => 8 - .34 * (x - 158) - k * 4, creme, [150 + k * 40, -240 + k * 30]));
const ponte = par(G.bridge, 60, (x, y) => 74 - .62 * x + .13 * y, creme, [0, -200]);
const testa = par(G.brow, 50, (x, y) => 62 - .42 * x + .1 * (y + 130), creme, [120, -120]);
const rosto = par(G.cheek, 46, (x, y) => 54 - .42 * x - .05 * y, creme, [130, 20]);
const focinho = par(G.muz, 50, (x, y) => 88 - .62 * x - .06 * (y - 150), creme, [60, 150]);
const queixoG = new T.Group(); leao.add(queixoG);
par(G.chin, 46, (x, y) => 62 - .7 * x - .12 * (y - 210), creme, [0, 210], queixoG);
const presaBaixo = par(G.lfang, 18, x => 26 - .2 * x, dente, [50, 214], queixoG, 3);
const olho = par(G.eye, 16, (x, y) => 28 - .4 * x + .1 * (y + 30), limao, [98, -30], leao, 2);
const boca = new T.Group(); boca.position.y = -140; leao.add(boca);
const dentro = new T.Group(); dentro.position.y = 140; boca.add(dentro);
par(G.jaw, 34, x => 36 - .3 * x, creme, [0, 0], dentro);
par(G.tongue, 26, (x, y) => 6 - .35 * x + .12 * (y - 300), azul, [0, 0], dentro);
{
  const m = new T.Mesh(new T.ShapeGeometry(new T.Shape(G.vazio.map(q => new T.Vector2(q[0], -q[1])))), escuro);
  m.position.z = -52; dentro.add(m);
}
const presa = focinho.map(g => {
  const q = g.userData.q, o = new T.Group();
  o.position.y = -22;
  [[G.fang, 44], [G.inc, 40]].forEach(([P, z]) => {
    const m = new T.Mesh(placa(P, 16, x => z - .25 * x, 3, q), dente);
    m.position.set(-g.position.x, 172, 0); o.add(m);
  });
  g.add(o); return o;
});

// brilho dos olhos
const cv = document.createElement('canvas'); cv.width = cv.height = 128;
const cx = cv.getContext('2d'), gd = cx.createRadialGradient(64, 64, 0, 64, 64, 64);
gd.addColorStop(0, 'rgba(255,255,255,1)'); gd.addColorStop(.3, 'rgba(255,255,255,.4)'); gd.addColorStop(1, 'rgba(255,255,255,0)');
cx.fillStyle = gd; cx.fillRect(0, 0, 128, 128);
const mapa = new T.CanvasTexture(cv);
const halo = olho.map(g => {
  const m = new T.Mesh(new T.PlaneGeometry(190, 190), new T.MeshBasicMaterial({ map: mapa, color: '#C8F03C', transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
  m.position.z = 40; g.add(m); return m;
});

// luzes
const sol = new T.DirectionalLight('#fff1de', 3.3);
sol.position.set(-900, 1150, 2000); sol.castShadow = true;
sol.shadow.mapSize.set(1024, 1024);
Object.assign(sol.shadow.camera, { left: -420, right: 420, top: 420, bottom: -560, near: 200, far: 4200 });
sol.shadow.bias = -.0006; sol.shadow.normalBias = 1.5; sol.shadow.radius = 4;
sc.add(sol);
const contra = [-1, 1].map(q => { const l = new T.DirectionalLight('#3E5BFF', 5.5); l.position.set(q * 1500, 350, -620); sc.add(l); return l; });
const enche = new T.DirectionalLight('#9fb0ff', .5); enche.position.set(900, -200, 1400); sc.add(enche);
const garganta = new T.PointLight('#4c68ff', 0, 900, 1.2); garganta.position.set(0, -230, 60); leao.add(garganta);

function mede() {
  const w = box.clientWidth, h = box.clientHeight;
  if (!w || !h) return;
  r.setSize(w, h, false);
  cam.aspect = w / h;
  const alt = Math.max(970, 740 * h / w);
  cam.position.set(0, -24, alt / 2 / Math.tan(14 * Math.PI / 180));
  cam.lookAt(0, -24, 0);
  cam.updateProjectionMatrix();
}

let mx = 0, my = 0, ax = 0, ay = 0, rugiu = -9, t0 = performance.now(), piscaEm = 3;
addEventListener('pointermove', e => {
  const b = box.getBoundingClientRect();
  mx = cl((e.clientX - b.left - b.width / 2) / innerWidth * 1.6, -1, 1);
  my = cl((e.clientY - b.top - b.height / 2) / innerHeight * 1.6, -1, 1);
}, { passive: true });

const mover = (arr, f) => arr.forEach(g => {
  const { q, x, y } = g.userData, o = f(q);
  g.position.set(x + q * o[0], y + o[1], o[2]);
  g.rotation.set(o[4] || 0, 0, q * (o[3] || 0));
});

function quadro(agora) {
  const t = calmo ? 9 : (agora - t0) / 1000, u = (agora - rugiu) / 1000;
  const puxa = io(p(u, 0, .4)) * (1 - p(u, .42, .08));
  const ronco = u > .4 && u < 3 ? cl(p(u, .42, .12) * (1 - p(u, 2.35, .4))) : 0;
  let op = u > .4 && u < 3.2 ? oB(p(u, .42, .26)) * (1 - io(p(u, 2.45, .35))) : 0;
  op = Math.max(0, op * (1 + .05 * nz(u, 1) * ronco));
  const resp = Math.sin(t * 1.5) * .5 + .5;

  juba.forEach((dois, k) => {
    const s = calmo ? 0 : 1 - oQ(p(t, .15 + k * .14, .8));
    dois.forEach(g => {
      const { q, x, y } = g.userData;
      g.position.set(x + q * (s * 260 + op * (6 + 9 * k) + resp * (1 + k)) + nz(u, k * 2 + q) * 3 * ronco, y + op * (8 + 6 * k), -s * 420 - op * (10 + 16 * k));
      g.rotation.set(0, q * (s * .9 + op * .1 * (k + 1)), q * ((.055 + .05 * k) * op + s * .3 + resp * .006 * (k + 1)));
    });
  });
  mover(ponte, () => [0, op * 24 - puxa * 4, op * 20, 0, -op * .13]);
  mover(testa, () => [-op * 2, -op * 6 - puxa * 7, op * 14, op * .2 + puxa * .1]);
  mover(olho, () => [op, op - puxa * 3, op * 4, op * .12 + puxa * .05]);
  mover(rosto, () => [op * 18, op * 12, op * 4, op * .1]);
  mover(focinho, () => [op * 10, op * 27, op * 22, op * .07]);
  queixoG.position.set(0, -op * 182, op * 6); queixoG.rotation.x = op * .12;
  boca.visible = op > .03; boca.scale.set(.8 + .2 * cl(op), cl(op, .001, 2), 1);
  [...presa, ...presaBaixo].forEach(f => { f.visible = op > .03; f.scale.y = cl(op, .001, 2); });

  if (!calmo && t > piscaEm + .2) piscaEm = t + 2.5 + Math.random() * 3.5;
  const pis = t > piscaEm ? Math.abs(Math.cos((t - piscaEm) / .2 * Math.PI)) : 1;
  olho.forEach(g => { g.scale.y = Math.max(.04, pis) * (1 - .1 * op - .22 * puxa); });
  halo.forEach(h => { h.material.opacity = pis * (.2 + .25 * ronco); });

  ax += (mx - ax) * .07; ay += (my - ay) * .07;
  leao.rotation.set(ay * .2 + puxa * .16 - ronco * .13 + nz(u, 8) * .016 * ronco, ax * .42 + nz(u, 3) * .012 * ronco, 0);
  leao.position.set(nz(u, 11) * 6 * ronco, 70 * cl(op) + nz(u, 17) * 6 * ronco, -puxa * 60);
  garganta.intensity = ronco * 1500;
  contra.forEach(l => { l.intensity = 5.5 * (1 + .5 * puxa); });
  r.render(sc, cam);
}

let vivo = false, id = 0;
const roda = a => { quadro(a); id = vivo ? requestAnimationFrame(roda) : 0; };
const liga = v => { if (v === vivo) return; vivo = v; if (v && !id) id = requestAnimationFrame(roda); };
let naTela = true;
const vigia = new IntersectionObserver(e => { naTela = e[0].isIntersecting; liga(naTela && !document.hidden && !calmo); });
const tamanho = new ResizeObserver(() => { mede(); if (!vivo) quadro(performance.now()); });
document.addEventListener('visibilitychange', () => liga(naTela && !document.hidden && !calmo));

mede(); quadro(performance.now());
box.classList.add('pronto');
tamanho.observe(box); vigia.observe(box);

const som = new Audio('audio/rugido.mp3');
box.addEventListener('click', () => {
  const agora = performance.now();
  if (agora - rugiu < 2900) return;
  som.currentTime = 0; som.volume = .8; som.play().catch(() => {});
  if (calmo) return;
  rugiu = agora;
  document.body.classList.remove('treme'); void box.offsetWidth; document.body.classList.add('treme');
});
