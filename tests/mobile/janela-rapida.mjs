/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 2c50ee3049 · Entre Linhas */
/* Janela aberta direto, com os mapas de posição chegando atrasados: a escolha do modo aparece e responde antes deles, a etapa
   espera e se completa, recarregar volta ao mesmo ponto e as outras abas do clube abrem. Também confere que o núcleo é pedido
   junto, e não em fila. Uso: BASE=http://127.0.0.1:8775 node tests/mobile/janela-rapida.mjs */
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://127.0.0.1:8775";
const res = [], ok = (c, n, x = "") => { res.push(!!c); console.log(`${c ? "ok    " : "FALHOU"} · ${n}${x ? ` (${x})` : ""}`); };
const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const novo = async (atraso) => {
  const ctx = await b.newContext({ viewport: { width: 412, height: 823 }, isMobile: true, hasTouch: true, serviceWorkers: "block", reducedMotion: "reduce" }), p = await ctx.newPage(), erros = [];
  p.on("pageerror", (e) => erros.push(`${e.message} ${(e.stack || "").split("\n")[1] || ""}`));
  if (atraso) await p.route(/heatmaps\.json|escalacoes\.json/, async (r) => { await new Promise((f) => setTimeout(f, atraso)); await r.continue().catch(() => {}); });
  return { ctx, p, erros };
};
{
  const { ctx, p, erros } = await novo(4000);
  await p.goto(`${BASE}/#/clube/flamengo/mercado`, { waitUntil: "commit" });
  await p.waitForSelector("[data-jt-modo]", { timeout: 20000 });
  ok(await p.evaluate(() => !window.HEATMAPS), "a escolha do modo aparece antes dos mapas de posição");
  await p.locator("[data-jt-modo]").last().click();
  ok(await p.waitForFunction(() => /Preparando o elenco/.test(document.querySelector("#view").innerText) || document.querySelector("[data-jt-dec]"), null, { timeout: 3000 }).then(() => true, () => false), "o clique responde na hora");
  ok(await p.waitForSelector("[data-jt-dec]", { timeout: 15000 }).then(() => true, () => false), "a etapa se completa sozinha quando os mapas chegam");
  await p.evaluate(() => { location.hash = "#/clube/flamengo/mercado/escalacao"; }); await p.waitForSelector(".jt-ficha", { timeout: 15000 });
  ok(await p.evaluate(() => document.querySelectorAll(".jt-ficha").length === 11 && !!window.LINEUP?.F), "escalação com 11 no campo e as formações carregadas");
  await p.evaluate(() => { location.hash = "#/clube/flamengo/mercado/elenco"; }); await p.waitForSelector("[data-jt-dec]"); await p.evaluate(() => scrollTo({ top: 900, behavior: "instant" })); await p.waitForTimeout(900);
  await p.reload({ waitUntil: "load" }); await p.waitForSelector("[data-jt-dec]", { timeout: 25000 }); await p.waitForTimeout(1500);
  const y = await p.evaluate(() => scrollY); ok(Math.abs(y - 900) < 160, "recarregar volta à mesma altura da tela", `${Math.round(y)} px`);
  ok(!erros.length, "sem erros de JavaScript", erros[0]); await ctx.close();
}
{
  const { ctx, p, erros } = await novo(0), falhas = [];
  for (const aba of ["elenco", "estatisticas", "historico", "escalacoes", "comparar", "partidas", "geral"]) {
    if (aba === "elenco") { await p.goto(`${BASE}/#/clube/cruzeiro/mercado`, { waitUntil: "load" }); await p.waitForSelector("[data-jt-modo]"); }
    await p.evaluate((a) => { location.hash = `#/clube/cruzeiro/${a}`; }, aba); await p.waitForTimeout(2200);
    const t = await p.innerText("#view"); if (t.length < 400 || /\bundefined\b|NaN|não carregou/.test(t)) falhas.push(aba);
  }
  ok(!falhas.length && !erros.length, "da Janela para as outras abas do clube", [...falhas, ...erros].join(" | ")); await ctx.close();
}
{
  const { ctx, p } = await novo(0);
  await p.goto(`${BASE}/`, { waitUntil: "load" });
  const r = await p.evaluate(() => { const js = performance.getEntriesByType("resource").filter((e) => /\/js\/(data|live|copa|app|painel|modulos)\.js/.test(e.name)).map((e) => e.startTime); return { n: js.length, dif: Math.round(Math.max(...js) - Math.min(...js)) }; });
  ok(r.n === 6 && r.dif < 250, "núcleo pedido junto, e não um arquivo por vez", `${r.dif} ms entre o primeiro e o último`); await ctx.close();
}
await b.close();
console.log(`\n${res.filter(Boolean).length} de ${res.length} conferências passaram`);
process.exit(res.every(Boolean) ? 0 : 1);
