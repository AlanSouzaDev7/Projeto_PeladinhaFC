/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 89cf1d2537 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — clubes completos fora da Série A do momento (quem sobe, até a virada) e a própria virada de temporada
   Uso: BASE=http://127.0.0.1:8773 node tests/mobile/promovidos.mjs   (site montado em _site; sem o banco)
   ========================================================================== */
import { chromium } from "playwright";
import fs from "node:fs";
const BASE = process.env.BASE || "http://127.0.0.1:8773";
const res = [];
const ok = (c, nome, extra = "") => { res.push(!!c); console.log(`${c ? "ok    " : "FALHOU"} · ${nome}${extra ? ` (${extra})` : ""}`); };
const T = JSON.parse(fs.readFileSync(new URL("../../dados/temporadas/2027.json", import.meta.url), "utf8"));
const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const abre = async (viewport) => {
  const ctx = await b.newContext({ viewport, locale: "pt-BR", timezoneId: "America/Sao_Paulo", reducedMotion: "reduce", serviceWorkers: "block" });
  await ctx.route(/workers\.dev\//, (r) => r.fulfill({ status: 404, body: "" }));
  await ctx.route(/espn\.com\/apis/, (r) => r.abort());
  const p = await ctx.newPage(), erros = [];
  p.on("pageerror", (e) => erros.push(`${e.message} ${(e.stack || "").split("\n")[1]}`));
  return { ctx, p, erros, vai: async (rota, sel) => { await p.goto(`${BASE}/?x=${Math.random()}#/${rota}`, { waitUntil: "domcontentloaded" }); await p.waitForSelector(sel, { timeout: 40000 }); } };
};
const ABAS = [["", ".kpis"], ["/partidas", ".hm-list"], ["/escalacoes", "#view .card"], ["/historico", ".hs-topo"], ["/elenco", "#view .card"], ["/mercado", ":is(.jt-escolha, .jt-tabela, .jt-mesa-tit)"], ["/estatisticas", ".rx-heads"], ["/comparar", ".cc-top"], ["/tabela", "table.table"]];
for (const [dev, viewport] of [["PC", { width: 1366, height: 900 }], ["celular", { width: 360, height: 640 }]]) {
  const { ctx, p, erros, vai } = await abre(viewport);
  for (const c of T.sobem) {
    const ruins = [];
    for (const [aba, sel] of ABAS) {
      try { await vai(`clube/${c}${aba}`, sel); } catch { ruins.push(`${aba || "geral"} não abriu`); continue; }
      const r = await p.evaluate(() => ({ t: document.querySelector("#view").textContent, largo: document.documentElement.scrollWidth > innerWidth + 1 }));
      if (/\b(undefined|NaN)\b/.test(r.t)) ruins.push(`${aba}: texto quebrado`);
      if (r.largo) ruins.push(`${aba}: passa da largura`);
      if (!aba && !/da Série B 2026/.test(r.t)) ruins.push("sem a campanha da Série B");
      if (aba === "/tabela" && (await p.locator("table.table tbody tr").count()) !== 20) ruins.push("tabela da Série B incompleta");
    }
    ok(!ruins.length, `${dev}: ${c} com as 9 abas`, ruins.join("; "));
  }
  await vai("clubes", ".cl-sobem");
  const n = await p.evaluate(() => [...document.querySelectorAll(".clubs")].map((x) => x.children.length));
  ok(n[0] === 20 && n[1] === 4, `${dev}: página Clubes com os 20 da Série A e os 4 que sobem`, n.join("+"));
  await vai("bora-pro-jogo/fortaleza/flamengo", ".board");
  ok(!/NaN|undefined/.test(await p.innerText("#view")), `${dev}: Bora pro jogo com clube que sobe`);
  await vai("clube/cruzeiro", ".kpis");
  ok(!erros.length, `${dev}: sem erros`, erros.slice(0, 2).join(" | "));
  await ctx.close();
}
/* a virada, simulada: o robô manda a tabela zerada e as 38 rodadas de 2027 */
{
  const { ctx, p, erros, vai } = await abre({ width: 1366, height: 900 });
  const L = JSON.parse(fs.readFileSync(new URL("../../dados/live-data.json", import.meta.url), "utf8"));
  L.temporada = 2027; L.round = 1; L.scorers = [];
  L.standings = T.a.map((c) => [c, 0, 0, 0, 0, 0, 0, 0, 0, 0, null]);
  L.fixtures = {};
  for (const j of T.jogos) (L.fixtures[j.rodada] = L.fixtures[j.rodada] || []).push([j.casa, j.fora, null, null, j.data, j.hora, j.local, j.id, null]);
  await ctx.route(/js\/live-data\.js/, (r) => r.fulfill({ contentType: "text/javascript", body: `window.LIVE_DATA = ${JSON.stringify(L)};` }));
  await ctx.route(/dados\/live-data\.json/, (r) => r.fulfill({ json: L }));
  await vai("", ".round-nav");
  const h = await p.evaluate(() => ({ t: document.querySelector(".round-nav").innerText, n: document.querySelectorAll("#match-list .match").length, sobra: !!document.querySelector("[data-temporada-inicio]") }));
  ok(/1ª rodada/.test(h.t) && /2027/.test(h.t) && h.n === 10 && !h.sobra, "virada: a página inicial abre na 1ª rodada de 2027", JSON.stringify(h));
  await vai("clubes", ".club-card");
  const ids = await p.evaluate(() => [...document.querySelectorAll(".clubs")].map((x) => [...x.children].map((a) => a.getAttribute("href").split("/").pop())));
  ok(JSON.stringify([...ids[0]].sort()) === JSON.stringify([...T.a].sort()) && JSON.stringify([...ids[1]].sort()) === JSON.stringify([...T.caem].sort()), "virada: Série A com os 20 da CBF e quem caiu fora dela");
  for (const [r, sel] of [["tabela", "table.table"], ["clube/fortaleza", ".kpis"], ["clube/fortaleza/mercado", ":is(.jt-escolha, .jt-mesa-tit)"], ["clube/remo", ".kpis"], ["clube/flamengo", ".kpis"], ["simulador", ".sim-grid"], ["previsao", ".pv-tab"], ["bora-pro-jogo/fortaleza/flamengo", ".board"]]) {
    let erro = ""; try { await vai(r, sel); await p.waitForTimeout(800); const tx = await p.innerText("#view"), q = /.{0,50}\b(undefined|NaN)\b.{0,30}/s.exec(tx); if (q) erro = `texto quebrado: ${q[0].replace(/\s+/g, " ")}`; } catch (e) { erro = e.message.split("\n")[0]; }
    ok(!erro, `virada: ${r} funciona`, erro);
  }
  ok(!erros.length, "virada: sem erros", erros.slice(0, 3).join(" | "));
  await ctx.close();
}
await b.close();
console.log(`\n${res.filter(Boolean).length} de ${res.length} conferências passaram`);
process.exit(res.every(Boolean) ? 0 : 1);
