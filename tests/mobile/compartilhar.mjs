/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 48a7702227 · Entre Linhas */
/* Compartilhar em um toque: cada card monta a imagem e leva o endereço certo no WhatsApp, no Copiar link e no menu do
   aparelho; elenco da Janela (com empréstimo) abre igual para o amigo. Uso: BASE=http://127.0.0.1:8775 node tests/mobile/compartilhar.mjs */
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://127.0.0.1:8775", SITE = "https://entrelinhasfc.pages.dev/";
const res = [], ok = (c, n, x = "") => { res.push(!!c); console.log(`${c ? "ok    " : "FALHOU"} · ${n}${x ? ` (${x})` : ""}`); };
const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const CARDS = [["partida/vasco-x-vitoria-r38", "partida", "jogo/vasco-x-vitoria-r38", /Vasco 3 x 0 Vitória/], ["clube/flamengo/comparar/vasco", "clubes", "comparar/flamengo-x-vasco", /Flamengo ou Vasco/], ["clube/vasco/comparar/flamengo", "clubes", "comparar/flamengo-x-vasco", /Vasco ou Flamengo/],
  ["bora-pro-jogo/cruzeiro/flamengo", "bora", "#/bora-pro-jogo/cruzeiro/flamengo", /Montei este jogo/], ["rodada/38", "rodada", "#/rodada/38", /38ª rodada/]];
for (const [tela, vp] of [["PC", { viewport: { width: 1366, height: 900 } }], ["celular", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
  const ctx = await b.newContext({ ...vp, locale: "pt-BR", serviceWorkers: "block", permissions: ["clipboard-read", "clipboard-write"] }), p = await ctx.newPage(), erros = [];
  p.on("pageerror", (e) => erros.push(e.message));
  await p.addInitScript(() => { window.__env = null; navigator.canShare = () => true; navigator.share = async (d) => { window.__env = { text: d.text, n: d.files?.length }; }; });
  for (const [rota, tipo, fim, frase] of CARDS) {
    await p.goto(`${BASE}/?t=${tipo}#/${rota}`, { waitUntil: "load" });
    const bt = p.locator(`[data-cp="${tipo}"]`).first(); await bt.waitFor({ timeout: 25000 }); await p.waitForTimeout(800); await bt.click();
    const abriu = await p.waitForSelector(".cp-dlg[open] [data-cp-img]", { timeout: 15000 }).then(() => true, () => false);
    if (!abriu) { ok(false, `${tela} · ${tipo}: abre a imagem`, await p.locator(".cp-msg").first().textContent().catch(() => "")); continue; }
    await p.waitForTimeout(400);
    const zap = new URL(await p.getAttribute("[data-cp-zap]", "href")), txt = zap.searchParams.get("text");
    await p.click("[data-cp-link]"); await p.waitForTimeout(150); const copiado = await p.evaluate(() => navigator.clipboard.readText());
    await p.click("[data-cp-enviar]"); await p.waitForTimeout(200); const env = await p.evaluate(() => window.__env);
    const img = await p.$eval("[data-cp-img]", (i) => i.naturalWidth), cabe = await p.$eval(".cp-dlg-f", (f) => f.scrollWidth <= f.clientWidth + 1 && [...f.querySelectorAll(".cp-dlg-b")].every((x) => x.getBoundingClientRect().height >= 43 && x.scrollWidth <= x.clientWidth + 1));
    ok(zap.host === "wa.me" && txt.endsWith(SITE + fim) && frase.test(txt) && copiado === SITE + fim && env?.n === 1 && env.text === txt && img === 1080 && cabe, `${tela} · ${rota}`, cabe ? txt : `botões não cabem; ${txt}`);
    if (process.env.FOTOS) { await p.screenshot({ path: `${process.env.FOTOS}/cp-${tela}-${tipo}.png` }); }
  }
  ok(!erros.length, `${tela} · sem erros de JavaScript`, erros[0]);
  await ctx.close();
}
{ // elenco com empréstimo: o código tem ponto
  const p = await (await b.newContext({ viewport: { width: 1366, height: 900 }, serviceWorkers: "block" })).newPage();
  await p.goto(`${BASE}/#/clube/flamengo/mercado`, { waitUntil: "load" }); await p.waitForFunction(() => window.MERCADO_UI?.carrega, null, { timeout: 20000 });
  const cod = await p.evaluate(async () => { const D = await MERCADO_UI.carrega("flamengo"); return `vm1${"a".repeat(D.elenco.length)}-zzzzzzzzzzzzzzzzzzzzzz-_abc-._abc.5k.50.6`; });
  const volta = await p.evaluate(async (c) => { const D = await MERCADO_UI.carrega("flamengo"); return MERCADO_UI.decodifica(D, c)?.emp; }, cod);
  ok(Object.values(volta || {})[0]?.meses === 6, "código de elenco leva o empréstimo");
  for (const u of process.env.CURTO === "0" ? [`#/clube/flamengo/mercado/${cod}`] : [`#/clube/flamengo/mercado/${cod}`, `elenco/flamengo/${cod}`]) {
    const q = await (await b.newContext({ viewport: { width: 1366, height: 900 }, serviceWorkers: "block" })).newPage();
    await q.goto(`${BASE}/${u}`, { waitUntil: "load" });
    if (!u.startsWith("#") && !(await q.title()).includes("Entre Linhas")) { console.log("        (este servidor não tem a regra do endereço curto: conferido na prévia)"); continue; }
    if (!u.startsWith("#") && (await q.locator("#view").count()) === 0) { console.log("        (sem a regra do endereço curto aqui)"); continue; }
    ok(await q.waitForFunction(() => /montado por um amigo/i.test(document.querySelector("#view").innerText), null, { timeout: 20000 }).then(() => true, () => false), `elenco do amigo abre por ${u.split("/")[0] === "#" ? "link antigo" : "endereço curto"}`);
  }
}
await b.close();
console.log(`\n${res.filter(Boolean).length} de ${res.length} conferências passaram`);
process.exit(res.every(Boolean) ? 0 : 1);
