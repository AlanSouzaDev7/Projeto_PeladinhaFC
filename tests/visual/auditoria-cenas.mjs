/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 5b8eadc532 · Entre Linhas */
/* Entre Linhas — auditoria das cenas de abertura: fotografa o topo de cada clube num instante da animação e monta folhas
   por liga, para conferir clube a clube. Uso: SHARP_PATH=... node tests/visual/auditoria-cenas.mjs <lista.txt> <pasta> [segundo] */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { chromium } from "playwright";
const sharp = createRequire(import.meta.url)(process.env.SHARP_PATH);
const [lista, saida, seg = "3.4"] = process.argv.slice(2);
const BASE = process.env.BASE || "http://127.0.0.1:8775";
fs.mkdirSync(saida, { recursive: true });
const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const p = await b.newPage({ viewport: { width: 1366, height: 860 } });
for (const linha of fs.readFileSync(lista, "utf8").trim().split(/\r?\n/)) {
  const [liga, ids] = linha.split(" "), fotos = [];
  for (const id of ids.split(",").filter(Boolean)) {
    try {
      await p.goto(`${BASE}/?cena=${seg}&a=${Date.now()}#/clube/${id}`, { waitUntil: "load", timeout: 30000 });
      await p.waitForSelector("canvas[data-hero-scene]", { timeout: 12000 });
      await p.waitForTimeout(+(process.env.ESPERA || 2600));
      const el = await p.$("section.hero:has(canvas[data-hero-scene]), .hero"), bx = el ? await el.boundingBox() : null;
      const img = await p.screenshot({ clip: bx ? { x: 0, y: bx.y, width: 1366, height: Math.min(bx.height, 520) } : { x: 0, y: 0, width: 1366, height: 520 } });
      fotos.push([id, await sharp(img).resize(456, 170, { fit: "cover", position: "top" }).toBuffer()]);
    } catch (e) { fotos.push([id, null]); }
  }
  for (let k = 0; k < fotos.length; k += 12) {
    const parte = fotos.slice(k, k + 12), comp = [];
    parte.forEach(([id, buf], i) => {
      const x = (i % 3) * 456, y = Math.floor(i / 3) * 192;
      if (buf) comp.push({ input: buf, left: x, top: y + 22 });
      comp.push({ input: Buffer.from(`<svg width="456" height="22"><text x="4" y="16" font-size="15" font-family="Arial" font-weight="700" fill="#ffd34d">${id}</text></svg>`), left: x, top: y });
    });
    await sharp({ create: { width: 456 * 3, height: 192 * Math.ceil(parte.length / 3), channels: 3, background: "#111" } }).composite(comp).jpeg({ quality: 70 }).toFile(path.join(saida, `${liga}-${k / 12 + 1}.jpg`));
  }
  console.log(liga, fotos.length, "clubes");
}
await b.close();
