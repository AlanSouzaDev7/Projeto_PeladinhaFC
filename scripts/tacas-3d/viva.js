/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura d8dd9324e4 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — taça em 3D ao vivo (o miolo do visualizador; a janela fica em js/tacas.js)
   Arrastar gira, dois dedos ou a roda do mouse aproximam, dois toques voltam à posição inicial, setas e + − no teclado.
   Só desenha quando algo se mexe: parada, a taça não gasta bateria. As peças do mesmo metal viram uma malha só.
   Vira js/taca-viva.js com scripts/tacas-3d/empacotar.mjs. Não é editado à mão lá.
   ========================================================================== */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { constroi, estudio, usaFonte } from "./modelos.js";
import fonte from "fonte-reduzida";

usaFonte(fonte);

function junta(raiz) {
  const por = new Map(), fora = new THREE.Group();
  raiz.updateWorldMatrix(true, true);
  raiz.traverse((o) => {
    if (!o.isMesh) return;
    const g = new THREE.BufferGeometry(), de = o.geometry, n = de.attributes.position.count;
    g.setAttribute("position", de.attributes.position.clone()); g.setAttribute("normal", de.attributes.normal.clone());
    const ix = de.index ? Array.from(de.index.array) : Array.from({ length: n }, (_, i) => i);
    // peça espelhada: a ordem dos vértices inverte, senão o metal acende do lado de dentro
    if (o.matrixWorld.determinant() < 0) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
    g.setIndex(ix); g.applyMatrix4(o.matrixWorld); de.dispose();
    por.has(o.material) ? por.get(o.material).push(g) : por.set(o.material, [g]);
  });
  for (const [m, gs] of por) { fora.add(new THREE.Mesh(mergeGeometries(gs), m)); gs.forEach((g) => g.dispose()); }
  return fora;
}

function abre(tela, id, { calmo = false, pronto } = {}) {
  const R = new THREE.WebGLRenderer({ canvas: tela, antialias: true, alpha: true, powerPreference: "low-power" });
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(16, 1, 1, 300), eixo = new THREE.Group(), taca = junta(constroi(id));
  cena.environment = estudio(R);
  const luz = new THREE.DirectionalLight("#fff", 1.2); luz.position.set(-6, 14, 12); cena.add(luz, eixo); eixo.add(taca);
  const c = new THREE.Box3().setFromObject(taca), alt = c.max.y - c.min.y, v = new THREE.Vector3(); let raio = 0;
  taca.traverse((o) => { if (o.isMesh) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 5) { v.fromBufferAttribute(p, i); raio = Math.max(raio, Math.hypot(v.x, v.z)); } } });
  taca.position.y = -(c.max.y + c.min.y) / 2;

  let giro = calmo ? 0 : -2.6, tomba = 0.1, zoom = 1, vel = 0, alvo = calmo ? null : 0, quadro = 0, ult = 0, vivo = true, larg = 0, altu = 0;
  const pinta = () => {
    const asp = larg / altu || 1, dist = Math.max(alt * 1.1, (raio * 2.15) / asp) / 2 / Math.tan((8 * Math.PI) / 180) + raio * 0.4;
    cam.aspect = asp; cam.position.set(0, 0, dist / zoom); cam.updateProjectionMatrix();
    eixo.rotation.set(tomba, giro, 0, "XYZ"); R.render(cena, cam);
  };
  const passo = (t) => {
    quadro = 0; if (!vivo) return;
    const dt = Math.min(50, t - (ult || t)) / 16.7; ult = t;
    let mexe = false;
    if (alvo != null) { giro += (alvo - giro) * (1 - 0.93 ** dt); mexe = Math.abs(alvo - giro) > 0.002; if (!mexe) { giro = alvo; alvo = null; } }
    else if (!dedos.size && Math.abs(vel) > 0.0006) { giro += vel * dt; vel *= 0.95 ** dt; mexe = true; }
    pinta(); if (mexe) pede(); else ult = 0;
  };
  const pede = () => { if (!quadro && vivo) quadro = requestAnimationFrame(passo); };
  const mede = () => {
    const r = tela.getBoundingClientRect(); if (!r.width) return;
    larg = r.width; altu = r.height; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(larg, altu, false); pede();
  };
  const dedos = new Map(), ro = new ResizeObserver(mede), aprox = (f) => { zoom = Math.min(3, Math.max(0.8, zoom * f)); pede(); };
  let vao = 0, toque = 0;
  const distancia = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const ouve = {
    pointerdown(e) { tela.setPointerCapture(e.pointerId); dedos.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp }); vel = 0; alvo = null; if (dedos.size === 2) vao = distancia(); if (dedos.size === 1) { if (e.timeStamp - toque < 300) { alvo = Math.round(giro / (2 * Math.PI)) * 2 * Math.PI; tomba = 0.1; zoom = 1; pede(); } toque = e.timeStamp; } },
    pointermove(e) {
      const d = dedos.get(e.pointerId); if (!d) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y, dt = Math.max(1, e.timeStamp - d.t);
      if (Math.abs(dx) + Math.abs(dy) < 1) return;
      dedos.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp });
      if (dedos.size === 2) { const n = distancia(); if (vao) aprox(n / vao); vao = n; return; }
      if (Math.abs(dx) > 1) { alvo = null; toque = e.timeStamp - 400; }
      giro += dx * 0.011; tomba = Math.min(0.75, Math.max(-0.45, tomba + dy * 0.006)); vel = calmo ? 0 : vel * 0.5 + ((dx * 0.011) / dt) * 16.7 * 0.5; pede();
    },
    pointerup(e) { const d = dedos.get(e.pointerId); if (d && e.timeStamp - d.t > 90) vel = 0; dedos.delete(e.pointerId); vao = 0; pede(); },
    pointercancel(e) { dedos.delete(e.pointerId); vao = 0; },
    wheel(e) { e.preventDefault(); aprox(Math.exp(-e.deltaY * 0.0012)); },
    keydown(e) {
      const k = { ArrowLeft: () => { giro -= 0.2; }, ArrowRight: () => { giro += 0.2; }, ArrowUp: () => { tomba = Math.max(-0.45, tomba - 0.08); }, ArrowDown: () => { tomba = Math.min(0.75, tomba + 0.08); }, "+": () => aprox(1.15), "=": () => aprox(1.15), "-": () => aprox(1 / 1.15) }[e.key];
      if (k) { e.preventDefault(); alvo = null; vel = 0; k(); pede(); }
    },
  };
  for (const [n, f] of Object.entries(ouve)) tela.addEventListener(n, f, { passive: false });
  mede(); ro.observe(tela); pinta(); pronto?.();
  return {
    fecha() {
      vivo = false; cancelAnimationFrame(quadro); ro.disconnect();
      for (const [n, f] of Object.entries(ouve)) tela.removeEventListener(n, f);
      taca.traverse((o) => o.geometry?.dispose()); cena.environment.dispose(); R.dispose(); R.forceContextLoss();
    },
  };
}
window.TACA_VIVA = { abre };
