/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 9800ce4d65 · Entre Linhas */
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
  /* ---------- as taças de fora (22/12/2026), a partir de fotos das peças reais; nomes de patrocinador ficam de fora ---------- */
  // Champions League: o vaso de prata alto com as duas alças enormes ("orelhonas") e o pé redondo em degraus
  "champions-league"() {
    const g = G(
      torno([[0, 0], [1.62, 0], [1.64, 0.1], [1.6, 0.3], [1.34, 0.4], [1.3, 0.55], [1.0, 0.7], [0.66, 1.0], [0.46, 1.45], [0.38, 1.9]], M.prata),
      anel(0.42, 0.09, 1.95, M.prata),
      torno([[0.38, 2.0], [0.46, 2.4], [0.72, 3.1], [1.02, 4.0], [1.3, 5.1], [1.52, 6.3], [1.68, 7.5], [1.76, 8.6], [1.78, 9.35], [1.84, 9.5]], M.prata),
      anel(1.82, 0.05, 9.5, M.prata));
    espelha(g, () => fita([[1.74, 9.1], [2.3, 9.55], [3.15, 9.38], [3.66, 8.5], [3.64, 7.0], [3.18, 5.5], [2.36, 4.3], [1.06, 3.75]], 0.2, 0.17, M.prata));
    return g;
  },
  // Premier League: copa de prata com leões nas alças, faixa e coroa de ouro no alto, sobre a base de malaquita
  "premier-league"() {
    const malaquita = new THREE.MeshPhysicalMaterial({ color: "#0f6b4a", roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 });
    const g = G(disco(1.95, 1.95, 0.18, 0, M.prata), disco(1.75, 1.8, 2.0, 0.18, malaquita, 128), disco(1.95, 1.95, 0.16, 2.18, M.prata),
      torno([[0, 2.34], [1.5, 2.34], [1.2, 2.6], [0.7, 2.9], [0.42, 3.4], [0.4, 3.8]], M.prata), anel(0.48, 0.1, 3.8, M.prata),
      torno([[0.4, 3.85], [0.9, 4.1], [1.45, 4.7], [1.72, 5.5], [1.7, 6.3], [1.45, 6.9], [1.2, 7.25], [1.3, 7.45]], M.prata), anel(1.73, 0.08, 5.5, M.ouro),
      torno([[1.3, 7.45], [1.22, 7.6], [0.9, 7.9], [0.55, 8.1]], M.prata), torno([[0.55, 8.05], [0.64, 8.1], [0.64, 8.55], [0.56, 8.6]], M.ouro, { liso: false }));
    for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; g.add(em(malha(new THREE.ConeGeometry(0.11, 0.42, 12), M.ouro), Math.sin(t) * 0.6, 8.8, Math.cos(t) * 0.6)); }
    for (let i = 0; i < 4; i++) { const t = (i / 4) * Math.PI * 2 + Math.PI / 4; g.add(tubo([[Math.sin(t) * 0.62, 8.55, Math.cos(t) * 0.62], [Math.sin(t) * 0.38, 9.15, Math.cos(t) * 0.38], [0, 9.32, 0]], 0.05, M.ouro)); }
    g.add(em(malha(new THREE.SphereGeometry(0.17, 24, 16), M.ouro), 0, 9.45, 0));
    espelha(g, () => { const h = new THREE.Group(); h.add(tubo([[1.5, 6.85, 0], [2.15, 7.0, 0], [2.48, 6.35, 0], [2.32, 5.55, 0], [1.74, 5.15, 0]], 0.17, M.prata)); h.add(em(malha(new THREE.SphereGeometry(0.3, 24, 18), M.prata), 2.2, 7.12, 0), em(malha(new THREE.SphereGeometry(0.19, 20, 14), M.prata), 2.48, 6.95, 0.04)); return h; });
    return g;
  },
  // Serie A (Coppa Campioni d'Italia): o funil de ouro canelado sobre a haste de anéis e a base com a placa
  "serie-a-italia"() {
    const g = G(disco(1.35, 1.35, 0.25, 0, M.azul), disco(1.25, 1.25, 1.3, 0.25, M.ouro), disco(0.95, 1.1, 0.25, 1.55, M.ouro),
      torno([[0.55, 1.8], [0.5, 2.4], [0.64, 2.55], [0.5, 2.7], [0.42, 3.3], [0.62, 3.5], [0.48, 3.7], [0.42, 4.4]], M.ouro));
    g.add(sup((u, v) => { const t = u * Math.PI * 2, y = 4.4 + v * 5.4, r = 0.42 + (2.75 - 0.42) * v ** 1.35, f = 1 - 0.03 * Math.abs(Math.cos(t * 12)); return [Math.sin(t) * r * f, y, Math.cos(t) * r * f]; }, M.ouroFosco, 240, 60), anel(2.75, 0.06, 9.8, M.ouro));
    const placa = malha(new THREE.BoxGeometry(1.3, 0.5, 0.06), M.preto); g.add(em(placa, 0, 0.92, 1.26));
    return g;
  },
  // Bundesliga (Meisterschale): o prato de prata em pé, com os anéis dos campeões, o anel de ouro e as cinco turmalinas
  bundesliga() {
    const prato = new THREE.Group();
    prato.add(torno([[0, 0.34], [0.85, 0.34], [0.95, 0.42], [1.3, 0.4], [1.42, 0.3], [2.45, 0.22], [2.55, 0.3], [2.65, 0.22], [3.6, 0.16], [3.7, 0.26], [4.15, 0.1], [4.25, 0]], M.prata, { liso: false, lados: 160 }));
    prato.add(anel(1.38, 0.13, 0.36, M.ouro), anel(0.9, 0.06, 0.4, M.ouro));
    for (const r of [1.8, 2.05, 2.3, 2.85, 3.1, 3.35]) prato.add(anel(r, 0.018, 0.25 - (r - 1.8) * 0.03, M.prataFosca));
    const turm = new THREE.MeshPhysicalMaterial({ color: "#0e7a3c", roughness: 0.08, transmission: 0.2, clearcoat: 1, metalness: 0 });
    for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2 + Math.PI / 2, gem = malha(new THREE.SphereGeometry(0.3, 32, 20), turm); gem.scale.y = 0.55; gem.position.set(Math.cos(t) * 2.0, 0.3, Math.sin(t) * 2.0); prato.add(gem, em(anel(0.32, 0.05, 0, M.ouro), Math.cos(t) * 2.0, 0.27, Math.sin(t) * 2.0)); }
    prato.rotation.x = Math.PI / 2; prato.position.y = 4.4;
    const g = G(prato, disco(1.5, 1.7, 0.3, 0, M.preto));
    return g;
  },
  // Copa da Alemanha (DFB-Pokal): a taça alta de ouro com a faixa de turmalinas verdes e o pé canelado
  "copa-da-alemanha"() {
    const g = new THREE.Group(), p = [];
    for (let i = 0; i <= 14; i++) { const y = (i / 14) * 1.7; p.push([1.42 - y * 0.3 + (i % 2 ? -0.05 : 0.05), y]); }
    g.add(torno([[0, 0], ...p, [0.9, 1.8], [0.62, 2.0], [0.78, 2.3], [0.5, 2.7], [0.82, 2.85]], M.ouro, { liso: false }));
    g.add(torno([[0.82, 2.85], [1.12, 3.4], [1.34, 4.2], [1.4, 5.2], [1.42, 7.0], [1.46, 8.8], [1.5, 9.6], [1.55, 9.7]], M.ouro), anel(1.42, 0.08, 4.25, M.ouroFosco), anel(1.45, 0.08, 7.7, M.ouroFosco), anel(1.52, 0.07, 9.6, M.ouro));
    const turm = new THREE.MeshPhysicalMaterial({ color: "#0e7a3c", roughness: 0.08, clearcoat: 1 });
    for (let i = 0; i < 14; i++) { const t = (i / 14) * Math.PI * 2, gem = malha(new THREE.SphereGeometry(0.17, 20, 14), turm); gem.position.set(Math.sin(t) * 1.44, 6.1, Math.cos(t) * 1.44); g.add(gem); }
    for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2, gem = malha(new THREE.SphereGeometry(0.08, 14, 10), turm); gem.position.set(Math.sin(t) * 1.49, 8.6, Math.cos(t) * 1.49); g.add(gem); }
    const grande = malha(new THREE.SphereGeometry(0.42, 32, 20), turm); grande.scale.z = 0.5; g.add(em(grande, 0, 6.1, 1.5), em(anel(0.46, 0.07, 0, M.ouro), 0, 6.1, 1.48));
    g.children.at(-1).rotation.x = 0;
    return g;
  },
  // Copa da Liga Inglesa: a copa de prata de três alças trabalhadas, boca larga, sobre a base em degraus
  "copa-da-liga-inglesa"() {
    const g = G(torno([[0, 0], [1.7, 0], [1.7, 0.6], [1.5, 0.7], [1.5, 1.3], [1.2, 1.42], [0.62, 1.62], [0.45, 2.2]], M.prata, { liso: false }),
      torno([[0.45, 2.2], [0.9, 2.5], [1.6, 3.2], [2.0, 4.2], [2.12, 5.4], [2.06, 6.5], [2.24, 7.2], [2.32, 7.32]], M.prata), anel(2.08, 0.06, 5.4, M.prata));
    for (let k = 0; k < 3; k++) { const h = new THREE.Group(); h.add(fita([[2.14, 7.0], [2.85, 7.25], [3.12, 6.5], [2.78, 5.5], [2.12, 4.95]], 0.24, 0.14, M.prata)); h.rotation.y = (k / 3) * Math.PI * 2 + Math.PI / 2; g.add(h); }
    return g;
  },
  // Community Shield: o escudo de prata de doze lados, com rebites na borda e o disco no centro
  "community-shield"() {
    const n = 12, R = 4.0, pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.PI / n; pts.push(V2(Math.cos(a) * R, Math.sin(a) * R)); }
    const placa = malha(new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.22, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.1, bevelSegments: 4 }), M.prata);
    const meio = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.PI / n; meio.push(V2(Math.cos(a) * 2.9, Math.sin(a) * 2.9)); }
    const g = new THREE.Group(), e = new THREE.Group();
    e.add(placa, em(malha(new THREE.ExtrudeGeometry(new THREE.Shape(meio), { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05 }), M.prataFosca), 0, 0, 0.26));
    const med = torno([[0, 0.34], [0.7, 0.32], [1.0, 0.26], [1.16, 0.16], [1.22, 0.04], [1.24, 0]], M.prata, { liso: false }); med.rotation.x = Math.PI / 2; med.position.z = 0.36; e.add(med, em(anel(1.24, 0.05, 0, M.prata), 0, 0, 0.38)); e.children.at(-1).rotation.x = 0;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; e.add(em(malha(new THREE.SphereGeometry(0.15, 16, 12), M.prata), Math.cos(a) * 3.45, Math.sin(a) * 3.45, 0.36)); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; e.add(em(malha(new THREE.SphereGeometry(0.1, 14, 10), M.prata), Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0.42)); }
    e.position.y = 4.35; g.add(e, disco(1.2, 1.4, 0.3, 0, M.preto));
    return g;
  },
  // Copa do Rei: o bojo de prata em tulipa com as alças retas que sobem acima da boca, sobre a base preta em degraus
  "copa-do-rei"() {
    const g = G(torno([[0, 0], [2.1, 0], [2.1, 0.5], [1.85, 0.6], [1.85, 1.4], [1.45, 1.55], [1.45, 2.3], [1.2, 2.4], [0, 2.4]], M.preto, { liso: false }),
      torno([[1.1, 2.4], [1.0, 2.6], [0.5, 3.0], [0.32, 3.6]], M.prata), em(malha(new THREE.SphereGeometry(0.4, 40, 24), M.prata), 0, 3.9, 0),
      torno([[0.3, 4.15], [0.36, 4.6], [0.9, 4.8], [1.55, 5.4], [1.85, 6.4], [1.95, 7.6], [2.0, 8.6], [2.06, 8.7]], M.prata));
    espelha(g, () => fita([[1.82, 6.2], [2.45, 6.25], [2.62, 6.6], [2.62, 9.0], [2.5, 9.28], [2.08, 9.3], [2.02, 8.7]], 0.3, 0.1, M.prata));
    g.add(em(malha(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 40).rotateX(Math.PI / 2), M.ouro), 0, 7.2, 1.98));
    return g;
  },
  // Copa da Itália: a tulipa alta de ouro com a faixa tricolor, haste em degraus e base larga
  "copa-da-italia"() {
    const g = G(torno([[0, 0], [1.5, 0], [1.5, 0.45], [1.3, 0.55], [1.25, 1.0], [0.9, 1.15], [0.6, 1.5], [0.5, 2.2], [0.68, 2.35], [0.46, 2.55], [0.4, 3.4]], M.ouro, { liso: false }),
      torno([[0.4, 3.4], [0.7, 3.7], [1.2, 4.3], [1.5, 5.5], [1.72, 7.0], [1.95, 8.6], [2.1, 9.6], [2.15, 9.7]], M.ouro));
    const tri = [["#0c8f45", 3.96, 0.93], ["#f4f4f4", 4.08, 1.03], ["#c1272d", 4.2, 1.13]];
    for (const [cor, y, r] of tri) g.add(malha(new THREE.CylinderGeometry(r + 0.06, r, 0.12, 96, 1, true), new THREE.MeshPhysicalMaterial({ color: cor, roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide })).translateY(y));
    return g;
  },
  // Conference League: o vaso de prata de hastes verticais, fino na cintura e aberto em cima, sobre o pé redondo
  "conference-league"() {
    const r = tabela([[0.5, 1.25], [1.6, 0.95], [3.2, 0.6], [4.4, 0.58], [6.0, 0.9], [7.8, 1.5], [9.8, 2.05]]);
    const g = G(disco(1.45, 1.5, 0.35, 0, M.prata), disco(1.3, 1.4, 0.18, 0.35, M.prataFosca));
    g.add(sup((u, v) => { const t = u * Math.PI * 2, y = 0.5 + v * 9.3, R = r(y) * (1 - 0.06 * Math.abs(Math.sin(t * 14))); return [Math.sin(t) * R, y, Math.cos(t) * R]; }, M.prata, 336, 90), anel(2.05, 0.05, 9.8, M.prata));
    return g;
  },
  // Supercopa da UEFA: a peça de prata esguia, com o pé aberto, a haste fina e a boca em tulipa
  "supercopa-da-uefa"() {
    return G(torno([[0, 0], [1.4, 0], [1.42, 0.12], [1.2, 0.5], [0.8, 1.4], [0.5, 2.6], [0.36, 3.8], [0.34, 4.6], [0.5, 5.4], [0.95, 6.5], [1.4, 7.8], [1.68, 9.0], [1.74, 9.8], [1.8, 9.9]], M.prata), anel(1.77, 0.05, 9.88, M.prata), anel(0.37, 0.07, 4.2, M.prata));
  },
  // Supercopa da Alemanha: a coluna de prata torcida em espiral, que se abre para cima
  "supercopa-da-alemanha"() {
    const g = G(disco(1.3, 1.4, 0.4, 0, M.preto), disco(1.0, 1.1, 0.2, 0.4, M.prata));
    g.add(sup((u, v) => { const t = u * Math.PI * 2, y = 0.6 + v * 9.2, R = (0.55 + 1.05 * v ** 1.6) * (1 + 0.07 * Math.cos(4 * t + v * 15)); return [Math.sin(t) * R, y, Math.cos(t) * R]; }, M.prata, 288, 120));
    return g;
  },
  // Liga Profesional (Argentina): as duas hastes de prata que saem da base e erguem a bola no alto
  "liga-argentina"() {
    const g = G(torno([[0, 0], [1.5, 0], [1.5, 1.2], [1.3, 1.3], [1.1, 1.5], [0, 1.5]], M.prata, { liso: false, lados: 4 }));
    g.children[0].rotation.y = Math.PI / 4;
    espelha(g, () => fita([[0.3, 1.45], [0.75, 2.8], [1.25, 4.6], [1.5, 6.3], [1.42, 7.5], [1.0, 8.1]], 0.5, (t) => 0.07 + 0.12 * Math.sin(Math.PI * t), M.prata));
    g.add(torno([[0.18, 1.5], [0.16, 4.5], [0.3, 6.8], [0.5, 7.6]], M.prataFosca), em(bola(1.05, M.prata, M.prataFosca), 0, 8.4, 0));
    return g;
  },
  // US Open Cup: a copa clássica de duas alças, com tampa e pináculo, sobre a base redonda
  "us-open-cup"() {
    const g = G(torno([[0, 0], [1.55, 0], [1.55, 0.55], [1.3, 0.65], [1.25, 1.1], [0.8, 1.3], [0.42, 1.9], [0.38, 2.6]], M.prata, { liso: false }),
      torno([[0.38, 2.6], [0.8, 2.9], [1.45, 3.6], [1.8, 4.8], [1.8, 6.0], [1.5, 6.9], [1.62, 7.1]], M.prata),
      torno([[1.6, 7.1], [1.45, 7.3], [1.0, 7.9], [0.4, 8.25], [0.22, 8.6], [0.34, 8.95], [0.18, 9.4], [0.05, 9.55]], M.prata));
    espelha(g, () => fita([[1.6, 6.8], [2.4, 7.1], [2.75, 6.4], [2.5, 5.3], [1.82, 4.6]], 0.25, 0.12, M.prata));
    return g;
  },
  // Europa League: o vaso alto de prata trabalhado, estreito embaixo e aberto em cima em seis pétalas, sobre o pé redondo
  "europa-league"() {
    const r = tabela([[1.6, 0.5], [3.0, 0.72], [4.6, 1.02], [6.2, 1.38], [7.8, 1.8], [9.4, 2.2]]);
    const g = G(torno([[0, 0], [1.45, 0], [1.48, 0.12], [1.4, 0.55], [1.1, 0.7], [1.05, 1.1], [0.7, 1.3], [0.5, 1.62]], M.prata, { liso: false }), anel(1.42, 0.07, 0.6, M.ouro));
    g.add(sup((u, v) => {
      const t = u * Math.PI * 2, y0 = 1.6 + v * 7.8, p = Math.max(0, Math.cos(6 * t)), y = y0 + v ** 6 * 0.55 * p, R = r(y0) * (1 + 0.05 * v * Math.cos(6 * t)) * (1 - 0.018 * Math.abs(Math.sin(t * 30)) * (1 - v));
      return [Math.sin(t) * R, y, Math.cos(t) * R];
    }, M.prata, 360, 100));
    g.add(anel(0.62, 0.08, 2.4, M.prata), anel(0.86, 0.06, 3.9, M.prataFosca));
    return g;
  },
  // Ligue 1 (Hexagoal): o hexágono facetado de prata em volta da bola, sobre o pedestal quadrado
  "ligue-1"() {
    const hexa = (r) => { const p = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; p.push(V2(Math.cos(a) * r, Math.sin(a) * r)); } return p; };
    const forma = new THREE.Shape(hexa(3.3)); forma.holes.push(new THREE.Path(hexa(1.75).reverse()));
    const aro = malha(new THREE.ExtrudeGeometry(forma, { depth: 1.0, bevelEnabled: true, bevelSize: 0.45, bevelThickness: 0.5, bevelSegments: 1 }), metal("#e7eaee", 0.06));
    aro.position.set(0, 6.0, -0.5);
    const g = G(aro, em(malha(new THREE.SphereGeometry(1.38, 96, 64), M.prata), 0, 6.0, 0));
    g.add(em(malha(new THREE.BoxGeometry(1.7, 2.2, 1.7), M.vidro), 0, 1.1, 0), em(malha(new THREE.BoxGeometry(1.9, 0.12, 1.9), M.prata), 0, 2.26, 0), em(malha(new THREE.CylinderGeometry(0.32, 0.4, 0.5, 32), M.prata), 0, 2.55, 0));
    return g;
  },
  // FA Cup: a copa de prata trabalhada, com as duas alças altas, a tampa em degraus e o pináculo
  "fa-cup"() {
    const g = G(torno([[0, 0], [1.5, 0], [1.52, 0.1], [1.42, 0.45], [1.1, 0.6], [0.9, 1.0], [0.55, 1.3], [0.42, 1.8]], M.prata, { liso: false }), anel(0.46, 0.09, 1.85, M.prata),
      torno([[0.42, 1.9], [0.9, 2.15], [1.45, 2.75], [1.62, 3.6], [1.45, 4.3], [1.3, 4.6], [1.42, 5.6], [1.62, 6.5], [1.78, 6.9]], M.prata), anel(1.58, 0.1, 3.6, M.prataFosca), anel(1.32, 0.07, 4.6, M.prata),
      torno([[1.74, 6.9], [1.55, 7.05], [1.4, 7.4], [0.95, 7.6], [0.82, 7.95], [0.5, 8.1], [0.38, 8.5], [0.55, 8.7], [0.3, 9.1], [0.16, 9.6], [0.06, 9.8]], M.prata));
    espelha(g, () => fita([[1.7, 6.6], [2.4, 7.25], [2.75, 6.9], [2.55, 6.1], [2.05, 5.2], [1.45, 4.7]], 0.22, (t) => 0.08 + 0.06 * Math.sin(Math.PI * t), M.prata));
    return g;
  },
  // Copa da França: a copa de prata alongada, com placa na frente, duas alças altas e a tampa com pináculo
  "copa-da-franca"() {
    const g = G(torno([[0, 0], [1.45, 0], [1.47, 0.1], [1.35, 0.45], [1.05, 0.6], [0.95, 0.95], [0.55, 1.25], [0.36, 1.9]], M.prata, { liso: false }), em(malha(new THREE.SphereGeometry(0.4, 40, 24), M.prata), 0, 2.15, 0),
      torno([[0.34, 2.4], [0.8, 2.7], [1.3, 3.4], [1.55, 4.6], [1.58, 5.8], [1.42, 6.6], [1.32, 6.9], [1.42, 7.05]], M.prata), anel(1.56, 0.06, 4.6, M.prataFosca),
      torno([[1.4, 7.05], [1.25, 7.25], [0.9, 7.6], [0.5, 7.85], [0.32, 8.2], [0.46, 8.4], [0.24, 8.7], [0.3, 9.1], [0.12, 9.6], [0.03, 9.75]], M.prata));
    espelha(g, () => fita([[1.36, 6.8], [1.95, 7.3], [2.25, 6.9], [2.1, 5.9], [1.62, 5.0]], 0.2, (t) => 0.06 + 0.05 * Math.sin(Math.PI * t), M.prata));
    const placa = malha(new THREE.BoxGeometry(1.0, 0.62, 0.05), metal("#b9bec5", 0.3)); g.add(em(placa, 0, 4.25, 1.53));
    return g;
  },
  // Taça de Portugal: a copa esguia de prata, de haste longa trabalhada, alças finas e tampa, sobre a base de madeira
  "taca-de-portugal"() {
    const g = G(disco(1.25, 1.4, 1.1, 0, M.madeira), disco(1.05, 1.15, 0.2, 1.1, M.prata),
      torno([[0.95, 1.3], [0.7, 1.55], [0.32, 2.0], [0.22, 3.2], [0.36, 3.45], [0.2, 3.7], [0.18, 4.6], [0.34, 4.85], [0.2, 5.1], [0.22, 5.6]], M.prata),
      torno([[0.22, 5.6], [0.6, 5.85], [1.05, 6.4], [1.2, 7.1], [1.08, 7.7], [1.18, 7.85]], M.prata),
      torno([[1.16, 7.85], [1.0, 8.05], [0.6, 8.3], [0.26, 8.55], [0.36, 8.8], [0.18, 9.2], [0.06, 9.6]], M.prata));
    espelha(g, () => fita([[1.12, 7.6], [1.75, 8.15], [1.95, 7.7], [1.7, 6.85], [1.16, 6.5]], 0.16, 0.06, M.prata));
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
