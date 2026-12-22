/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura f852ee14da · Entre Linhas */
/* ==========================================================================
   Entre Linhas — renderiza os modelos 3D das taças (modelos.js) e grava em assets/tacas:
     <id>.webp        taça parada, 480×480, fundo transparente (faixa, abertura)
     <id>-p.webp      miniatura 96×96 (menus e listas)
     <id>-giro.webp   volta completa: 24 quadros de 240×240 lado a lado (o CSS só desliza a fita, na GPU)
   O three.js não é dependência do projeto: instale numa pasta à parte (npm i three@0.180.0) e aponte em THREE_DIR.
   Uso: THREE_DIR=/caminho/node_modules/three node scripts/tacas-3d/gerar.mjs [ids...]   (PROVA=arquivo.png: só a prova)
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const AQUI = path.dirname(fileURLToPath(import.meta.url)), SAIDA = path.resolve(AQUI, "../../assets/tacas"), TRES = process.env.THREE_DIR;
if (!TRES) throw new Error("defina THREE_DIR com a pasta do three.js");
const QUADROS = 24, G = 240;

const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await b.newPage();
p.on("console", (m) => { if (m.type() === "error") console.log("navegador:", m.text()); });
p.on("pageerror", (e) => console.log("erro:", e.message));
const tipo = { ".js": "text/javascript", ".json": "application/json" };
await p.route("http://tacas.test/**", (r) => {
  const u = new URL(r.request().url()).pathname;
  if (u === "/") return r.fulfill({ contentType: "text/html", body: `<!doctype html><meta charset="utf-8"><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><body style="background:#14161b">` });
  const f = u.startsWith("/three/") ? path.join(TRES, u.slice(7)) : path.join(AQUI, u);
  return fs.existsSync(f) ? r.fulfill({ contentType: tipo[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: "" });
});
await p.goto("http://tacas.test/");
const ids = await p.evaluate(async () => {
  const THREE = await import("three"), mod = await import("/modelos.js");
  await mod.carregaFonte("/three/examples/fonts/helvetiker_bold.typeface.json");
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  const cena = new THREE.Scene(); cena.environment = mod.estudio(R);
  const cam = new THREE.PerspectiveCamera(16, 1, 1, 200);
  const luz = new THREE.DirectionalLight("#fff", 1.2); luz.position.set(-6, 14, 12); cena.add(luz);
  let atual, grupo;
  window.desenha = (id, tam, giro = 0) => {
    if (atual !== id) {
      if (grupo) cena.remove(grupo);
      grupo = new THREE.Group(); const m = mod.constroi(id); grupo.add(m); cena.add(grupo); atual = id;
      // enquadra pela altura e pelo maior raio (na volta completa nada sai do quadro)
      const c = new THREE.Box3().setFromObject(m), alt = c.max.y - c.min.y; let raio = 0;
      m.updateWorldMatrix(true, true); m.traverse((o) => { if (!o.isMesh) return; const q = o.geometry.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < q.count; i += 7) { v.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld); raio = Math.max(raio, Math.hypot(v.x, v.z)); } });
      const lado = Math.max(alt * 1.07, raio * 2.1), dist = lado / 2 / Math.tan((8 * Math.PI) / 180) + raio * 0.55, meio = (c.max.y + c.min.y) / 2;
      cam.position.set(0, meio + dist * 0.12, dist); cam.lookAt(0, meio, 0);
    }
    grupo.rotation.y = giro; R.setSize(tam, tam, false); R.render(cena, cam);
    return R.domElement;
  };
  window.foto = (id, tam, q) => { const o = window.desenha(id, tam * 3), c = document.createElement("canvas"); c.width = c.height = tam; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(o, 0, 0, tam, tam); return c.toDataURL("image/webp", q); };
  window.fita = (id, n, tam, q) => { const c = document.createElement("canvas"); c.width = n * tam; c.height = tam; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; for (let i = 0; i < n; i++) g.drawImage(window.desenha(id, tam * 2, (i / n) * Math.PI * 2), i * tam, 0, tam, tam); return c.toDataURL("image/webp", q); };
  return mod.IDS;
});
const pedidos = process.argv.slice(2), lista = pedidos.length ? pedidos : ids;
if (process.env.PROVA) {
  const prova = await p.evaluate(async (l) => {
    const n = Math.min(4, l.length), c = document.createElement("canvas"); c.width = n * 420; c.height = Math.ceil(l.length / n) * 440; const g = c.getContext("2d"); g.fillStyle = "#1b1e25"; g.fillRect(0, 0, c.width, c.height);
    l.forEach((id, i) => { const x = (i % n) * 420, y = Math.floor(i / n) * 440; g.drawImage(window.desenha(id, 840), x, y, 420, 420); g.fillStyle = "#ccc"; g.font = "15px sans-serif"; g.fillText(id, x + 12, y + 432); });
    return c.toDataURL("image/png");
  }, lista);
  fs.writeFileSync(process.env.PROVA, Buffer.from(prova.split(",")[1], "base64"));
} else {
  fs.mkdirSync(SAIDA, { recursive: true });
  const grava = (n, d) => { const x = Buffer.from(d.split(",")[1], "base64"); fs.writeFileSync(path.join(SAIDA, n), x); return Math.round(x.length / 1024); };
  for (const id of lista) console.log(id, grava(`${id}.webp`, await p.evaluate((i) => window.foto(i, 480, 0.9), id)), "KB · mini", grava(`${id}-p.webp`, await p.evaluate((i) => window.foto(i, 96, 0.9), id)), "KB · giro", grava(`${id}-giro.webp`, await p.evaluate(([i, n, t]) => window.fita(i, n, t, 0.82), [id, QUADROS, G])), "KB");
}
await b.close();
