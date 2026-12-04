/* © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins. */
/* ==========================================================================
   Entre Linhas — modelos 3D das taças (three.js), feitos por código a partir das proporções das peças reais.
   Cada taça tem ~10 unidades de altura, base em y = 0 e a frente voltada para +z. Nomes de patrocinador ficam de fora.
   Roda dentro do Chrome, chamado por scripts/tacas-3d/gerar.mjs (o site recebe só as imagens prontas).
   ========================================================================== */
import * as THREE from "three";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";

const V2 = (x, y) => new THREE.Vector2(x, y), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const metal = (cor, aspero = 0.14) => new THREE.MeshPhysicalMaterial({ color: cor, metalness: 1, roughness: aspero, envMapIntensity: 1.15, side: THREE.DoubleSide });
const M = {
  prata: metal("#dfe3e8"), prataFosca: metal("#c3c8ce", 0.34), ouro: metal("#f0b93a", 0.15), ouroFosco: metal("#d79b2a", 0.36), ouroEscuro: metal("#7d5212", 0.2),
  bronze: metal("#c99a4b", 0.18), preto: new THREE.MeshPhysicalMaterial({ color: "#0c0c0e", metalness: 0.1, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12 }),
  madeira: new THREE.MeshPhysicalMaterial({ color: "#4a160c", roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.15 }),
  madeiraClara: new THREE.MeshPhysicalMaterial({ color: "#8a5227", roughness: 0.45, clearcoat: 0.6 }),
  vidro: new THREE.MeshPhysicalMaterial({ color: "#eef1f3", roughness: 0.38, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.3, side: THREE.DoubleSide }),
  verde: new THREE.MeshPhysicalMaterial({ color: "#0c8f45", roughness: 0.3, clearcoat: 1 }), amarelo: new THREE.MeshPhysicalMaterial({ color: "#f4d01c", roughness: 0.3, clearcoat: 1 }),
  vermelho: new THREE.MeshPhysicalMaterial({ color: "#b51f2a", roughness: 0.3, clearcoat: 1 }), azul: new THREE.MeshPhysicalMaterial({ color: "#1d4f86", roughness: 0.3, clearcoat: 1 }),
};
let fonte;
export const usaFonte = (dados) => { fonte = new FontLoader().parse(dados); };
export async function carregaFonte(url) { fonte = await new FontLoader().loadAsync(url); }

/* ---------- peças básicas ---------- */
const malha = (g, m) => new THREE.Mesh(g, m);
// torno: pontos [raio, altura]; "liso" passa uma curva suave por eles
function torno(pts, mat, { liso = true, lados = 128 } = {}) {
  const p = pts.map(([r, y]) => V2(Math.max(r, 0.001), y));
  return malha(new THREE.LatheGeometry(liso ? new THREE.SplineCurve(p).getPoints(pts.length * 14) : p, lados), mat);
}
const disco = (r1, r2, h, y, mat, lados = 96) => { const m = malha(new THREE.CylinderGeometry(r1, r2, h, lados), mat); m.position.y = y + h / 2; return m; };
const anel = (r, g, y, mat, esc = 1) => { const m = malha(new THREE.TorusGeometry(r, g, 20, 128), mat); m.rotation.x = Math.PI / 2; m.position.y = y; m.scale.z = esc; return m; };
const tubo = (pts, r, mat, achata = 1) => { const m = malha(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p)), false, "centripetal"), 90, r, 14), mat); m.scale.z = achata; return m; };
// fita chata (alça, perna): segue os pontos no plano xy, com largura em z e espessura no plano
function fita(pts, larg, esp, mat) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => V3(x, y, 0)), false, "centripetal").getPoints(80);
  const L = [], R = [];
  c.forEach((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], d = b.clone().sub(a).normalize(), e = typeof esp === "function" ? esp(i / 80) : esp; L.push(V2(p.x - d.y * e, p.y + d.x * e)); R.unshift(V2(p.x + d.y * e, p.y - d.x * e)); });
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([...L, ...R]), { depth: larg, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3 });
  g.translate(0, 0, -larg / 2);
  return malha(g, mat);
}
const espelha = (g, fn) => { for (const s of [1, -1]) { const lado = new THREE.Group(); lado.add(fn()); lado.scale.x = s; g.add(lado); } };
// superfície livre: f(u, v) → [x, y, z]
function sup(f, mat, nu = 120, nv = 80) {
  const p = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...f(i / nu, j / nv));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; ix.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  return malha(g, mat);
}
// valor interpolado suave numa tabela [[y, valor], ...]
function tabela(t) {
  const c = new THREE.SplineCurve(t.map(([y, v]) => V2(y, v))).getPoints(400);
  return (y) => { if (y <= c[0].x) return c[0].y; for (let i = 1; i < c.length; i++) if (c[i].x >= y) { const a = c[i - 1], b = c[i], k = (y - a.x) / (b.x - a.x || 1); return a.y + (b.y - a.y) * k; } return c.at(-1).y; };
}
// bola de futebol: esfera com as costuras do icosaedro truncado
function bola(r, mat, costura) {
  const g = new THREE.Group(); g.add(malha(new THREE.SphereGeometry(r, 64, 48), mat));
  const f = (1 + Math.sqrt(5)) / 2, ico = [];
  for (const a of [-1, 1]) for (const b of [-f, f]) ico.push(V3(0, a, b), V3(a, b, 0), V3(b, 0, a));
  const vs = [];
  for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if (i !== j && Math.abs(ico[i].distanceTo(ico[j]) - 2) < 0.01) vs.push(ico[i].clone().lerp(ico[j], 1 / 3));
  for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) if (vs[i].distanceTo(vs[j]) < 0.7) {
    const pts = []; for (let k = 0; k <= 8; k++) pts.push(vs[i].clone().lerp(vs[j], k / 8).normalize().multiplyScalar(r * 1.002));
    g.add(malha(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, r * 0.03, 6), costura));
  }
  g.rotation.set(0.35, 0.3, 0.1);
  return g;
}
// uma letra em relevo; a fonte não tem acentos, então o til e o agudo são desenhados por cima da letra base
function letra(ch, alt, fundo) {
  const [base, acento] = ch.normalize("NFD"), o = { font: fonte, size: alt, depth: fundo, curveSegments: 5, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.012, bevelSegments: 2 };
  const geo = new TextGeometry(base, o); geo.computeBoundingBox();
  const x0 = geo.boundingBox.min.x, w = geo.boundingBox.max.x - x0; geo.translate(-x0 - w / 2, 0, 0);
  const g = new THREE.Group(); g.partes = [geo];
  if (acento) {
    const a = acento === "̃" ? new TextGeometry("~", { ...o, size: alt * 0.8 }) : new THREE.BoxGeometry(alt * 0.36, alt * 0.13, fundo + 0.04);
    a.center(); if (acento !== "̃") a.rotateZ(0.6);
    a.translate(0, alt * 1.17, fundo / 2); g.partes.push(a);
  }
  return { partes: g.partes, w };
}
// letras em volta de um corpo redondo: raio(y), inclinação da parede e altura da linha
function letras(txt, y, alt, raio, mat, { incl = 0, fundo = 0.09, esp = 1.12 } = {}) {
  const g = new THREE.Group(); let ang = 0; const itens = [];
  for (const ch of txt) {
    const l = ch === " " ? null : letra(ch, alt, fundo), w = l ? l.w : alt * 0.45;
    const a = (w * esp + alt * 0.08) / raio; itens.push([l, ang + a / 2]); ang += a;
  }
  for (const [l, a] of itens) for (const geo of l ? l.partes : []) { const t = a - ang / 2, m = malha(geo, mat); m.position.set(Math.sin(t) * raio, y, Math.cos(t) * raio); m.rotation.order = "YXZ"; m.rotation.y = t; m.rotation.x = -incl; g.add(m); }
  return g;
}
const G = (...f) => { const g = new THREE.Group(); f.flat().forEach((x) => x && g.add(x)); return g; };
const em = (m, x, y, z) => { m.position.set(x, y, z); return m; };

/* ---------- as taças ---------- */
const T = {
  // Série A: corpo de prata em ampulheta com as duas pontas abertas, losango e bola de ouro, anel verde e base cônica
  brasileirao() {
    const a = tabela([[2.3, 1.78], [3.4, 1.55], [4.7, 1.5], [6, 1.78], [7.4, 2.4], [8.6, 3.1], [9.4, 3.65]]), b = (y) => a(y) * 0.74;
    const frente = (x, y) => b(y) * (1 - (x / a(y)) ** 2);
    const corpo = sup((u, v) => {
      const t = u * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), y = 2.3 + v * 6.6;
      return [a(y) * c, y + v ** 6 * 1.05 * Math.abs(c) ** 3, b(y) * s * Math.abs(s)];
    }, M.prata, 240, 110);
    const g = G(corpo, torno([[0, 0], [2.6, 0], [2.62, 0.08], [1.95, 2.2], [1.8, 2.28], [0, 2.28]], M.prata, { liso: false }), anel(1.88, 0.07, 2.26, M.verde));
    g.add(letras("BRASILEIRÃO", 1.25, 0.46, 2.25, M.ouro, { incl: 0.28 }));
    // losango facetado
    g.add(sup((u, v) => {
      const y = 4.1 + v * 4.2, w = v < 0.36 ? (v / 0.36) * 1.42 : ((1 - v) / 0.64) * 1.42, x = (u * 2 - 1) * w;
      return [x, y, frente(x, y) + 0.05 + 0.3 * (1 - Math.abs(u * 2 - 1)) * Math.min(1, w)];
    }, M.ouro, 40, 80));
    // lâminas de ouro dos dois lados do painel de baixo
    for (const s of [1, -1]) g.add(sup((u, v) => {
      const y = 2.34 + v * 3.1, dentro = 0.6 + 0.75 * (v - 0.35) ** 2 * 2, fora = Math.min(a(y) * 0.86, 1.38), x = s * (dentro + (fora - dentro) * u);
      return [x, y, frente(x, y) + 0.05];
    }, M.ouro, 20, 60));
    g.add(em(malha(new THREE.TorusGeometry(1.08, 0.11, 18, 80), M.prata), 0, 5.45, frente(0, 5.45) + 0.32), em(bola(0.98, M.ouro, M.ouroEscuro), 0, 5.45, frente(0, 5.45) + 0.42));
    return g;
  },
  // Série B: lâmina de ouro em ampulheta, pirâmide espelhada e a bola; base cônica
  "serie-b"() {
    const a = tabela([[1.95, 1.62], [3.2, 1.45], [4.8, 1.22], [6.2, 1.18], [7.8, 1.36], [10, 1.75]]);
    const g = G(torno([[0, 0], [2.64, 0], [2.67, 0.1], [2.24, 1.82], [2.1, 1.96], [0, 1.96]], M.ouro, { liso: false }), letras("SÉRIE B", 0.85, 0.42, 2.46, M.ouroEscuro, { incl: 0.24 }));
    g.add(sup((u, v) => { // retângulo de cantos vivos, um pouco arredondado
      const t = u * Math.PI * 2, e = 0.16, q = (n) => Math.sign(n) * Math.abs(n) ** e, y = 1.95 + v * 8.05; return [a(y) * q(Math.cos(t)), y, 0.5 * q(Math.sin(t)) - 0.45];
    }, M.ouro, 240, 70));
    g.add(em(malha(new THREE.BoxGeometry(3.46, 0.04, 0.98), M.ouro), 0, 9.99, -0.45));
    const pir = malha(new THREE.ConeGeometry(1.85, 5.3, 4, 1), metal("#a8731a", 0.07)); pir.scale.z = 0.8; g.add(em(pir, 0, 4.6, 0.15));
    const pl = letras("BRASILEIRÃO", 9.1, 0.31, 60, M.ouroEscuro); pl.position.z = -59.94; g.add(pl);
    g.add(em(malha(new THREE.TorusGeometry(1.12, 0.09, 16, 80), M.ouro), 0, 3.15, 1.38), em(bola(1.04, M.ouro, M.ouroEscuro), 0, 3.15, 1.25));
    return g;
  },
  // Séries C e D: coluna aberta em cima, com o "V" dourado que segura a bola; mudam o metal e a base
  coluna(letra, corpo, base, detalhe) {
    const r = tabela([[1.2, 1.36], [2.3, 1.2], [3.4, 1.0], [5, 0.92], [6.8, 1.02], [8.4, 1.24], [10, 1.52]]);
    const perfil = []; for (let i = 0; i <= 60; i++) { const y = 1.2 + (i / 60) * 8.8; perfil.push(V2(r(y), y)); }
    const dentro = perfil.slice(30).reverse().map((p) => V2(p.x - 0.09, p.y));
    const g = G(malha(new THREE.LatheGeometry([...perfil, ...dentro], 160), corpo));
    g.add(torno([[0, 0], [1.74, 0], [1.76, 0.08], [1.4, 1.0], [1.3, 1.06], [0, 1.06]], base, { liso: false }), anel(1.3, 0.06, 1.13, detalhe));
    const face = (x, y, d) => [x, y, Math.sqrt(Math.max(0, r(y) ** 2 - x * x)) + d];
    g.add(sup((u, v) => face((u * 2 - 1) * v * 0.92, 6.5 + v * 3.35, 0.035), M.ouro, 30, 50)); // o V
    for (const s of [1, -1]) { const p = []; for (let i = 0; i <= 20; i++) p.push(face(s * (i / 20) * 0.94, 6.45 + (i / 20) * 3.45, 0.05)); g.add(tubo(p, 0.05, corpo)); }
    g.add(em(bola(0.8, M.ouro, M.ouroEscuro), 0, 8.85, r(8.85) + 0.12));
    if (letra === "D") { // manga dourada em arco, com o filete azul
      const topo = (u) => 2.35 + 1.0 * Math.cos((u * 2 - 1) * Math.PI) * 0.5 + 0.5;
      g.add(sup((u, v) => { const t = (u * 2 - 1) * Math.PI, y = 1.22 + v * (topo(u) - 1.22); return [Math.sin(t) * (r(y) + 0.05), y, Math.cos(t) * (r(y) + 0.05)]; }, M.ouro, 160, 30));
      const p = []; for (let i = 0; i <= 80; i++) { const u = i / 80, t = (u * 2 - 1) * Math.PI, y = topo(u); p.push([Math.sin(t) * (r(y) + 0.07), y, Math.cos(t) * (r(y) + 0.07)]); } g.add(tubo(p, 0.06, M.azul));
      g.add(letras("SÉRIE D", 1.5, 0.32, 1.4, M.ouroEscuro));
    } else g.add(anel(1.14, 0.06, 2.55, M.verde), letras("SÉRIE C", 1.65, 0.36, 1.32, M.ouro));
    return g;
  },
  "serie-c": () => T.coluna("C", M.prata, M.prata, M.ouro),
  "serie-d": () => T.coluna("D", M.prata, M.ouro, M.verde),
  // Libertadores: pedestal de madeira com as plaquetas dos campeões, coluna, globo de prata e o jogador no alto
  libertadores() {
    const g = G(torno([[0, 0], [1.66, 0], [1.66, 0.24], [1.6, 0.3], [1.6, 0.55], [1.54, 0.62], [1.54, 3.55], [0, 3.55]], M.madeira, { liso: false }));
    const cores = [M.vermelho, M.azul, M.ouro, M.preto, M.verde];
    for (let l = 0; l < 6; l++) for (let c = 0; c < 10; c++) {
      const t = ((c + 0.5) / 10) * Math.PI * 2, y = 1.2 + l * 0.395;
      const pl = malha(new THREE.CylinderGeometry(1.575, 1.575, 0.33, 16, 1, true, t - 0.285, 0.57), M.prataFosca); pl.position.y = y; g.add(pl);
      const e = malha(new THREE.CircleGeometry(0.095, 20), cores[(l * 3 + c) % 5]); e.position.set(Math.sin(t - 0.15) * 1.585, y, Math.cos(t - 0.15) * 1.585); e.rotation.y = t - 0.15; g.add(e);
    }
    g.add(torno([[0, 3.55], [1.5, 3.55], [1.5, 3.78], [1.42, 3.84], [1.4, 4.1], [1.28, 4.18], [1.25, 4.34], [1.08, 4.4], [1.06, 4.5], [0, 4.5]], M.prata, { liso: false }));
    g.add(torno([[1.06, 4.5], [0.72, 4.68], [0.42, 5.05], [0.3, 5.7], [0.26, 6.4], [0.3, 6.5], [0.2, 6.58], [0.34, 6.72]], M.prata));
    for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; g.add(tubo([[Math.sin(t) * 0.8, 4.66, Math.cos(t) * 0.8], [Math.sin(t) * 0.45, 5.05, Math.cos(t) * 0.45], [Math.sin(t) * 0.3, 5.9, Math.cos(t) * 0.3]], 0.035, M.prata)); }
    g.add(em(malha(new THREE.SphereGeometry(0.98, 96, 64), M.prata), 0, 7.68, 0), disco(1.0, 1.0, 0.36, 7.5, M.prataFosca), anel(1.01, 0.035, 7.5, M.prata), anel(1.01, 0.035, 7.86, M.prata), letras("LIBERTADORES", 7.58, 0.2, 1.0, M.prata, { fundo: 0.06 }));
    espelha(g, () => { const d = malha(new THREE.CylinderGeometry(0.36, 0.28, 0.34, 48), M.prata); d.rotation.z = -Math.PI / 2; return em(d, 1.16, 7.68, 0); });
    // o jogador
    const J = new THREE.Group(), osso = (a, b, r) => J.add(tubo([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], r, M.prata));
    osso([0.02, 0.1, 0], [0.0, 0.5, 0], 0.075); osso([0.0, 0.5, 0], [0.2, 0.28, 0.14], 0.065); osso([0, 0.48, 0], [-0.03, 0.92, 0], 0.12); osso([-0.04, 0.88, 0], [-0.24, 1.08, 0.04], 0.05); osso([-0.02, 0.88, 0], [0.2, 0.7, 0.04], 0.05);
    J.add(em(malha(new THREE.SphereGeometry(0.11, 24, 18), M.prata), -0.04, 1.12, 0), em(malha(new THREE.SphereGeometry(0.085, 24, 18), M.prata), 0.28, 0.22, 0.2), disco(0.17, 0.2, 0.1, 0, M.prata));
    J.position.y = 8.64; g.add(J);
    return g;
  },
  // Sul-Americana: globo de prata com a faixa de ouro, duas hastes curvas, medalhão e base preta
  "sul-americana"() {
    const g = G(torno([[0, 0], [2.06, 0], [2.1, 0.14], [2.04, 0.4], [1.86, 0.62], [1.84, 0.75], [1.84, 2.4], [1.78, 2.52], [0, 2.52]], M.preto, { liso: false }), disco(1.4, 1.42, 0.12, 2.52, M.prata));
    g.add(em(malha(new THREE.SphereGeometry(1.9, 128, 96), M.prata), 0, 8.1, 0), malha(new THREE.CylinderGeometry(2.14, 2.14, 0.6, 128, 1, true), M.ouro).translateY(7.8), anel(2.14, 0.06, 7.5, M.ouro), anel(2.14, 0.06, 8.1, M.ouro));
    g.add(malha(new THREE.RingGeometry(1.85, 2.16, 96), M.ouro).translateY(8.1).rotateX(Math.PI / 2), malha(new THREE.RingGeometry(1.85, 2.16, 96), M.ouro).translateY(7.5).rotateX(Math.PI / 2));
    for (let k = 0; k < 2; k++) { const l = letras("COPA SUDAMERICANA", 7.66, 0.3, 2.14, M.ouroEscuro, { fundo: 0.05 }); l.rotation.y = k * Math.PI; g.add(l); }
    espelha(g, () => fita([[2.02, 7.55], [1.75, 6.7], [1.0, 5.75], [0.66, 4.85], [0.8, 3.7], [0.98, 2.62]], 0.46, 0.07, M.prata));
    const med = malha(new THREE.CylinderGeometry(0.62, 0.62, 0.3, 64), M.preto); med.rotation.x = Math.PI / 2; g.add(em(med, 0, 4.85, 0));
    for (const z of [0.16, -0.16]) g.add(em(malha(new THREE.TorusGeometry(0.58, 0.06, 14, 64), M.ouro), 0, 4.85, z));
    const am = new THREE.Shape([[0.02, 0.34], [0.22, 0.22], [0.26, 0.04], [0.08, -0.16], [0, -0.38], [-0.07, -0.3], [-0.06, -0.06], [-0.2, 0.1], [-0.16, 0.28]].map(([x, y]) => V2(x, y)));
    g.add(em(malha(new THREE.ExtrudeGeometry(am, { depth: 0.05, bevelEnabled: false }), M.ouro), 0, 4.85, 0.14));
    return g;
  },
  // Copa do Brasil: bojo largo de prata, duas alças de lâmina, faixa verde e amarela, placa na frente e base em degraus
  "copa-do-brasil"() {
    const g = G(torno([[0, 0], [3.1, 0], [3.2, 0.14], [3.14, 1.3], [2.95, 1.75], [2.5, 2.0], [0, 2.0]], M.prata, { liso: false }), torno([[0, 2.0], [2.32, 2.0], [2.42, 2.2], [2.36, 2.6], [1.9, 2.82], [0, 2.82]], M.prata, { liso: false }), anel(2.4, 0.06, 2.1, M.ouro));
    const corpo = [[1.1, 2.8], [1.3, 3.15], [2.1, 3.7], [2.6, 4.6], [2.82, 5.8], [3.0, 7.4], [3.02, 8.6], [2.75, 9.25], [1.75, 9.5]];
    g.add(torno(corpo, M.prata), torno([[1.64, 9.45], [1.66, 9.95], [1.72, 10], [1.55, 10], [1.5, 9.5]], M.prata, { liso: false }), anel(1.68, 0.05, 9.98, M.ouro));
    g.add(torno([[2.66, 4.5], [3.34, 4.5], [3.4, 4.56], [3.4, 5.42], [3.34, 5.48], [2.7, 5.48]], M.prata, { liso: false }), torno([[3.42, 4.5], [3.43, 4.62]], M.verde, { liso: false }), torno([[3.42, 4.64], [3.43, 4.76]], M.amarelo, { liso: false }), letras("COPA DO BRASIL", 4.86, 0.48, 3.4, M.ouro));
    espelha(g, () => fita([[2.6, 9.05], [3.7, 9.3], [4.6, 8.9], [4.55, 7.7], [3.9, 6.0], [3.3, 4.4], [2.3, 3.3], [1.5, 2.95]], 0.95, (t) => 0.1 + 0.16 * Math.sin(Math.PI * t), M.prata));
    const placa = malha(new THREE.ExtrudeGeometry(new THREE.Shape([[-1.2, -1.35], [1.2, -1.35], [1.28, 1.1], [0.7, 1.4], [0, 1.5], [-0.7, 1.4], [-1.28, 1.1]].map(([x, y]) => V2(x, y))), { depth: 0.14, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06 }), metal("#6f767f", 0.25));
    g.add(em(placa, 0, 7.45, 2.86));
    for (const a of [0, 1, 2, 3]) { const br = malha(new THREE.ExtrudeGeometry(new THREE.Shape([[-0.14, 0.1], [0.14, 0.1], [0.4, 1.02], [-0.4, 1.02]].map(([x, y]) => V2(x, y))), { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 }), M.prata); br.rotation.z = (a * Math.PI) / 2; g.add(em(br, 0, 7.48, 3.05)); const q = malha(new THREE.BoxGeometry(0.3, 0.3, 0.08), M.ouro); g.add(em(q, Math.sin((a * Math.PI) / 2) * 1.0, 7.48 + Math.cos((a * Math.PI) / 2) * 1.12, 3.12)); }
    return g;
  },
  // Paulistão: copo de ouro com seis colunas que se torcem em ramos na cintura
  paulistao() {
    const r = tabela([[1.3, 1.62], [1.9, 1.32], [2.8, 1.24], [3.8, 1.55], [5.2, 1.92], [7, 1.98], [9.7, 2.0]]);
    const p = []; for (let i = 0; i <= 60; i++) { const y = 1.3 + (i / 60) * 8.4; p.push(V2(r(y), y)); }
    const g = G(malha(new THREE.LatheGeometry([...p, ...p.slice(25).reverse().map((q) => V2(q.x - 0.1, q.y))], 144), M.ouro));
    g.add(torno([[0, 0], [2.26, 0], [2.28, 0.1], [1.78, 1.08], [1.7, 1.12], [0, 1.12]], M.bronze, { liso: false }), anel(1.68, 0.13, 1.24, M.ouroFosco), anel(2.0, 0.06, 9.55, M.ouro), anel(2.02, 0.07, 9.0, M.ouro));
    for (let i = 0; i < 6; i++) {
      const t0 = (i / 6) * Math.PI * 2 + Math.PI / 6, q = [];
      for (let k = 0; k <= 30; k++) { const y = 1.4 + (k / 30) * 8.5, t = t0 + 0.75 * Math.max(0, 1 - (y - 1.4) / 5) ** 1.5, R = r(y) + 0.04; q.push([Math.sin(t) * R, y, Math.cos(t) * R]); }
      g.add(tubo(q, 0.13, M.ouro));
      for (let k = 1; k < 20; k++) { const a = q[k], f = malha(new THREE.SphereGeometry(0.17, 12, 8), M.ouroFosco); f.scale.set(0.75, 1.5, 0.6); f.position.set(...a); f.rotation.set(0, Math.atan2(a[0], a[2]), k % 2 ? 0.6 : -0.6); g.add(f); }
      const b = malha(new THREE.BoxGeometry(0.42, 1.0, 0.2), M.ouro); b.position.set(Math.sin(t0) * 2.04, 9.5, Math.cos(t0) * 2.04); b.rotation.y = t0; g.add(b);
    }
    return g;
  },
  // Carioca: taça de ouro com a borda trabalhada, alças altas em ângulo, haste de nós e base octogonal de madeira
  carioca() {
    const oct = (r1, r2, h, y, m) => { const d = disco(r1, r2, h, y, m, 8); d.rotation.y = Math.PI / 8; return d; };
    const g = G(oct(1.86, 2.0, 1.5, 0, M.madeiraClara), oct(1.7, 1.86, 0.14, 1.5, M.madeiraClara));
    for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2, b = malha(new THREE.BoxGeometry(1.12, 1.02, 0.06), i % 2 ? M.preto : M.ouroEscuro); b.position.set(Math.sin(t) * 1.8, 0.76, Math.cos(t) * 1.8); b.rotation.y = t; g.add(b); }
    g.add(torno([[1.42, 1.64], [1.44, 1.84], [1.2, 2.0], [0.95, 2.3], [0.6, 2.8], [0.34, 3.25], [0.3, 3.4]], M.ouro), torno([[0.3, 3.4], [0.62, 3.65], [0.34, 3.92], [0.3, 4.0], [0.52, 4.22], [0.4, 4.5], [0.3, 4.6]], M.ouro));
    for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; g.add(tubo([[Math.sin(t) * 1.22, 2.02, Math.cos(t) * 1.22], [Math.sin(t) * 0.8, 2.56, Math.cos(t) * 0.8], [Math.sin(t) * 0.42, 3.15, Math.cos(t) * 0.42]], 0.07, M.ouroFosco)); }
    g.add(torno([[0.3, 4.55], [0.95, 4.95], [1.55, 5.75], [1.92, 6.9], [2.08, 8.0], [2.16, 9.1], [2.04, 9.08], [1.9, 7.4], [1.2, 5.6]], M.ouro), torno([[2.12, 8.2], [2.24, 8.24], [2.28, 8.84], [2.2, 8.9]], M.ouroFosco, { liso: false }), anel(2.2, 0.07, 8.2, M.ouro), anel(2.26, 0.08, 8.92, M.ouro));
    for (let i = 0; i < 30; i++) { const t = (i / 30) * Math.PI * 2, e = malha(new THREE.TorusGeometry(0.16, 0.05, 8, 18), M.ouro); e.position.set(Math.sin(t) * 2.3, 8.54, Math.cos(t) * 2.3); e.rotation.y = t; g.add(e); }
    espelha(g, () => { const h = new THREE.Group(), pts = [[2.2, 8.2], [2.45, 8.75], [2.4, 9.9], [3.55, 9.95], [3.45, 8.7], [3.1, 7.3], [2.3, 6.0], [1.65, 5.55]]; for (let i = 1; i < pts.length; i++) { h.add(tubo([[...pts[i - 1], 0], [(pts[i - 1][0] + pts[i][0]) / 2, (pts[i - 1][1] + pts[i][1]) / 2, 0], [...pts[i], 0]], 0.12, M.bronze), em(malha(new THREE.SphereGeometry(0.155, 16, 12), M.bronze), pts[i][0], pts[i][1], 0)); } return h; });
    g.add(letras("FERJ", 7.3, 0.34, 1.98, M.ouroEscuro));
    return g;
  },
  // Mineiro: bojo de prata com tampa em degraus, cinta saliente, triângulo vermelho, alças finas e base preta
  mineiro() {
    const g = G(torno([[0, 0], [1.94, 0], [1.98, 0.14], [1.92, 0.4], [1.84, 0.5], [1.84, 1.6], [1.7, 1.94], [0, 1.98]], M.preto, { liso: false }), malha(new THREE.CylinderGeometry(1.86, 1.86, 0.78, 40, 1, true, -0.75, 1.5), M.prata).translateY(1.05));
    g.add(torno([[1.62, 1.98], [1.6, 2.14], [1.2, 2.34], [1.05, 2.6], [0.72, 2.74], [0.68, 2.95], [0.86, 3.1], [0.7, 3.28], [0.64, 3.5], [0.84, 3.66], [0.72, 3.86], [0.62, 4.0], [0.85, 4.2]], M.prata));
    g.add(torno([[0.8, 4.15], [1.25, 4.7], [1.9, 5.7], [2.28, 6.8], [2.38, 7.7], [2.38, 8.6], [2.36, 8.85]], M.prata), torno([[2.3, 7.55], [2.5, 7.58], [2.54, 8.0], [2.54, 8.4], [2.5, 8.5], [2.3, 8.52]], M.prata, { liso: false }));
    g.add(torno([[2.36, 8.82], [2.5, 8.92], [2.46, 9.1], [2.18, 9.22], [2.14, 9.4], [1.8, 9.5], [1.78, 9.72], [1.5, 9.8], [0, 9.86]], M.prata, { liso: false }));
    espelha(g, () => tubo([[2.4, 8.7, 0], [2.86, 8.95, 0], [2.96, 8.2, 0], [2.5, 6.6, 0], [1.75, 5.1, 0], [0.95, 4.3, 0]], 0.09, M.prata));
    const tri = (e, m, z) => em(malha(new THREE.ExtrudeGeometry(new THREE.Shape([[-e, e * 1.25], [e, e * 1.25], [0, -e * 1.5]].map(([x, y]) => V2(x, y))), { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 }), m), 0, 7.95, z);
    g.add(tri(0.82, M.prata, 2.5), tri(0.66, M.vermelho, 2.62)); const tb = malha(new THREE.ExtrudeGeometry(new THREE.Shape([[-0.2, -0.18], [0.2, -0.18], [0, 0.22]].map(([x, y]) => V2(x, y))), { depth: 0.06, bevelEnabled: false }), M.vidro); g.add(em(tb, 0, 7.85, 2.74));
    return g;
  },
  // Gauchão: copo fosco canelado, cinta e pernas de ouro que descem até a bola, base preta
  gauchao() {
    const g = G(torno([[0, 0], [1.58, 0], [1.6, 0.08], [1.3, 0.94], [1.22, 1.0], [0, 1.0]], M.preto, { liso: false }), em(malha(new THREE.BoxGeometry(0.6, 0.18, 0.04), M.amarelo), 0, 0.42, 1.48));
    const b = bola(1.25, M.ouro, M.ouroEscuro); b.scale.y = 0.95; g.add(em(b, 0, 2.0, 0), anel(1.24, 0.13, 1.9, M.ouro, 1.6));
    const r = tabela([[3.9, 0.05], [4.2, 0.5], [5, 1.05], [6, 1.42], [7.2, 1.64], [8.5, 1.74], [9.9, 1.78]]);
    g.add(sup((u, v) => { const t = u * Math.PI * 2, y = 3.9 + v * 6, c = Math.max(0, 1 - Math.max(0, (y - 6.6) / 0.8)), R = r(y) * (1 - 0.035 * c * Math.abs(Math.sin(t * 18))); return [Math.sin(t) * R, y, Math.cos(t) * R]; }, M.vidro, 288, 80), anel(1.78, 0.07, 9.9, M.ouro));
    g.add(torno([[1.72, 7.2], [1.9, 7.24], [1.94, 7.7], [1.9, 8.4], [1.76, 8.48]], M.ouro));
    espelha(g, () => fita([[1.88, 7.9], [1.86, 6.6], [1.5, 5.0], [0.86, 3.6], [0.52, 3.15], [0.8, 2.75], [1.2, 2.2]], 0.5, (t) => 0.13 - 0.08 * Math.sin(Math.PI * Math.min(1, t * 1.2)), M.ouro));
    g.add(letras("GAUCHÃO", 6.6, 0.32, 1.56, M.prataFosca), em(malha(new THREE.ExtrudeGeometry(new THREE.Shape([[-0.28, 0.3], [0, 0.38], [0.28, 0.3], [0.26, -0.1], [0, -0.38], [-0.26, -0.1]].map(([x, y]) => V2(x, y))), { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 }), M.ouro), 0, 9.2, 1.78));
    return g;
  },
  // Estaduais (todos juntos): três das taças lado a lado
  estaduais() {
    const g = new THREE.Group(), c = T.paulistao(), e = T.carioca(), d = T.gauchao();
    e.scale.setScalar(0.8); e.position.set(-2.9, 0, -1.9); d.scale.setScalar(0.8); d.position.set(2.9, 0, -1.9); c.position.z = 1.1; g.add(e, d, c);
    return g;
  },
};
export const IDS = Object.keys(T).filter((k) => k !== "coluna");
export const constroi = (id) => T[id]();

/* ---------- estúdio: caixas de luz em volta, para o metal ter o que refletir ---------- */
export function estudio(renderer) {
  const s = new THREE.Scene(), luz = (w, h, x, y, z, i, cor = "#ffffff") => { const m = malha(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  // fundo em degradê: claro em cima e na altura dos olhos, escuro no chão (as faces planas refletem esse fundo)
  const ceu = new THREE.SphereGeometry(40, 48, 32), cor = [], pos = ceu.attributes.position, c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const k = (pos.getY(i) / 40 + 1) / 2, f = 0.5 + 0.5 * Math.sin(Math.atan2(pos.getX(i), pos.getZ(i)) * 3 + 0.9); c.setScalar(0.03 + 0.5 * k ** 1.6 * (0.45 + 0.55 * f)); cor.push(c.r, c.g, c.b * 1.04); }
  ceu.setAttribute("color", new THREE.Float32BufferAttribute(cor, 3));
  s.add(malha(ceu, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  luz(7, 10, 3, 9, 26, 1.1);
  luz(5, 22, -15, 4, 9, 7); luz(3, 22, 16, 3, 7, 5); luz(1.4, 20, 5, 2, 18, 3); luz(20, 9, 0, 19, 3, 5); luz(8, 20, -10, 2, -16, 3, "#dfe6ff"); luz(8, 20, 12, 2, -14, 3, "#fff2dc"); luz(30, 30, 0, -18, 0, 0.35);
  return new THREE.PMREMGenerator(renderer).fromScene(s, 0.015).texture;
}
