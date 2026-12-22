/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura a527f9ade7 · Entre Linhas */
/* Entre Linhas — taça em 3D ao vivo: abre ao tocar, gira com o dedo, aproxima, fecha e funciona sem placa de vídeo.
   Todas as taças, num celular simulado com a CPU 4x mais lenta. Uso: BASE=http://localhost:5173 node tests/qa/taca-3d.mjs [pasta dos prints] */
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://localhost:5173", FOTOS = process.argv[2];
let falhas = 0; const ok = (c, n) => { if (!c) falhas++; console.log(`${c ? "ok    " : "FALHOU"} ${n}`); };
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: "dark" });
const p = await ctx.newPage(), erros = []; p.on("pageerror", (e) => erros.push(e.message)); p.on("console", (m) => /Content Security|WebGL|THREE/.test(m.text()) && m.type() === "error" && erros.push(m.text().slice(0, 200)));
const pedidos = []; p.on("request", (r) => /taca-viva/.test(r.url()) && pedidos.push(r.url()));
const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
const rotas = [["#/", "brasileirao"], ...["serie-b", "serie-c", "serie-d", "libertadores", "sul-americana", "copa-do-brasil", "paulistao", "carioca", "mineiro", "gauchao", "estaduais"].map((x) => [`#/copa/${x}`, x])];
await p.goto(`${BASE}/#/`, { waitUntil: "load" }); await p.waitForTimeout(3000);
ok(!pedidos.length, "o 3D não é baixado antes do toque");
// o desenho na tela muda quando a taça gira: compara a imagem do canvas
const foto = async () => (await p.locator(".taca-janela canvas").screenshot()).toString("base64");
for (const [rota, id] of rotas) {
  await p.evaluate((r) => { location.hash = r; }, rota); await p.waitForTimeout(2800);
  await p.locator(".cpx-emb").tap();
  const t0 = Date.now(), abriu = await p.locator(".taca-janela.viva").waitFor({ timeout: 15000 }).then(() => true, () => false);
  const ms = Date.now() - t0; await p.waitForTimeout(1600);
  const a = await foto(), c = await p.locator(".taca-janela canvas").boundingBox();
  await p.mouse.move(c.x + 120, c.y + 250); await p.mouse.down(); for (let i = 1; i <= 8; i++) await p.mouse.move(c.x + 120 + i * 16, c.y + 250 + i * 3); await p.mouse.up(); await p.waitForTimeout(500);
  const d = await foto();
  ok(abriu && a !== d, `${id}: pronta em ${ms} ms e girou com o dedo`);
  if (FOTOS) await p.screenshot({ path: `${FOTOS}/v-${id}.png` });
  await p.locator(".taca-fecha").tap(); await p.waitForTimeout(200);
  ok(!(await p.locator(".taca-janela").evaluate((x) => x.open)), `${id}: fecha`);
}
await p.locator(".cpx-emb").tap(); await p.waitForTimeout(2500);
await p.evaluate(() => { location.hash = "#/tabela"; }); await p.waitForTimeout(600);
ok(!(await p.locator(".taca-janela").evaluate((x) => x.open)), "trocar de página fecha a janela");
// aparelho sem 3D: a imagem continua, com aviso
const p2 = await ctx.newPage(); await p2.addInitScript(() => { HTMLCanvasElement.prototype.getContext = ((o) => function (t, ...r) { return /webgl/.test(t) ? null : o.call(this, t, ...r); })(HTMLCanvasElement.prototype.getContext); });
await p2.goto(`${BASE}/#/`, { waitUntil: "load" }); await p2.waitForTimeout(2500); await p2.locator(".cpx-emb").tap(); await p2.waitForTimeout(3000);
ok(/volta completa/.test(await p2.locator(".taca-janela p").innerText()) && await p2.locator(".taca-foto img").isVisible(), "sem placa de vídeo: mostra a imagem e o aviso");
await p2.locator(".taca-foto").tap(); await p2.waitForTimeout(150); ok(await p2.locator(".taca-foto .taca-giro").count() === 1, "sem placa de vídeo: o toque dá a volta completa");
ok(!erros.length, `nenhum erro na página ${erros.slice(0, 3).join(" | ")}`);
await b.close(); console.log(falhas ? `${falhas} falhas` : "tudo certo"); process.exitCode = falhas ? 1 : 0;
