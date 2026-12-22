/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 8071f55ad4 · Entre Linhas */
import { chromium } from "playwright";
import fs from "node:fs";
/* grava a abertura de um clube em 12 quadros (para conferir a cena): node tests/visual/grava-cena.mjs <clube> <pasta> [largura] */
const [clube, saida, larg = "1366"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const p = await b.newPage({ viewport: { width: +larg, height: 860 } });
await p.goto(`http://127.0.0.1:8775/#/clube/${clube}`, { waitUntil: "load" });
await p.waitForSelector("canvas[data-hero-scene]", { timeout: 15000 }).catch(() => {});
await p.waitForTimeout(300);
const hero = await p.$("section.hero:has(canvas[data-hero-scene]), .hero");
const caixa = hero ? await hero.boundingBox() : { x: 0, y: 0, width: +larg, height: 520 };
const fotos = [];
for (let i = 0; i < 12; i++) { await p.waitForTimeout(i < 8 ? 420 : 900); fotos.push(await p.screenshot({ clip: { x: 0, y: caixa.y, width: caixa.width, height: Math.min(caixa.height, 560) } })); }
fs.mkdirSync(saida, { recursive: true });
fotos.forEach((f, i) => fs.writeFileSync(`${saida}/${clube}-${String(i).padStart(2, "0")}.png`, f));
console.log(clube, "ok", JSON.stringify(caixa));
await b.close();
