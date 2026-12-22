/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 9c9a17275b · Entre Linhas */
/* ==========================================================================
   Entre Linhas — código por página (js/modulos.js): cada rota abre direto e navegando de outra, cada uma só baixa o que
   usa, arquivo que falha avisa e volta, e a primeira carga não engorda.
   Uso: BASE=http://127.0.0.1:8775 node tests/mobile/modulos.mjs   (site montado)
   ========================================================================== */
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://127.0.0.1:8775";
const res = [];
const ok = (c, nome, extra = "") => { res.push(!!c); console.log(`${c ? "ok    " : "FALHOU"} · ${nome}${extra ? ` (${extra})` : ""}`); };
const ROTAS = [["", ".round-nav"], ["clubes", ".club-card"], ["clube/cruzeiro", ".kpis"], ["clube/cruzeiro/elenco", "#view .card"], ["clube/cruzeiro/mercado", ":is(.jt-escolha, .jt-mesa-tit)"], ["clube/cruzeiro/estatisticas", ".rx-heads"],
  ["partida/vasco-x-vitoria-r38", ".scoreline"], ["tabela", "table.table"], ["tabela/gols", "#view h1"], ["simulador", ".sim-grid, #view h1"], ["jogador/235017-flamengo", ".jg-topo"], ["copa/libertadores", ".cpx-faixa"], ["copa/serie-b/clube/9969", ".cp-cl-hero"],
  ["bora-pro-jogo/cruzeiro/flamengo", ".board"], ["bolao", "#view h1"], ["xg", "#view h1"], ["previsao", "#view h1"], ["rodada/38", "#view h1"], ["pergunte", "#view h1"], ["widgets", "#view h1"], ["status", "#view h1"], ["creditos", "#view h1"], ["sobre", "#view h1"], ["autor", ".player-card"], ["janela", ".mt-clubes"], ["janela/cruzeiro", ".mt-topo"], ["clube/cruzeiro/torcida", ".mt-topo"], ["privacidade", "#view h1"], ["brasileirao-2027", ".tp-jogo"]];
const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const novo = async () => { const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, locale: "pt-BR", serviceWorkers: "block" }); const p = await ctx.newPage(), erros = []; p.on("pageerror", (e) => erros.push(`${e.message} ${(e.stack || "").split("\n")[1] || ""}`)); return { ctx, p, erros }; };
const quebrado = (p) => p.evaluate(() => /\b(undefined|NaN)\b|não existe|não carregou/.exec(document.querySelector("#view").innerText)?.[0]);
{ // direto, uma visita nova por página: nada do que a página usa pode faltar
  const ruins = [], peso = {};
  for (const [r, sel] of ROTAS) {
    const { ctx, p, erros } = await novo(); let kb = 0;
    p.on("response", async (x) => { if (/\/js\/[^/]+\.js/.test(x.url())) kb += ((await x.body().catch(() => "")).length || 0) / 1024; });
    try { await p.goto(`${BASE}/#/${r}`, { waitUntil: "load" }); await p.waitForSelector(sel, { timeout: 20000 }); peso[r] = Math.round(kb); await p.waitForTimeout(900); const q = await quebrado(p); if (q) ruins.push(`${r}: "${q}"`); } catch { ruins.push(`${r}: não abriu`); }
    if (erros.length) ruins.push(`${r}: ${erros[0]}`);
    await ctx.close();
  }
  ok(!ruins.length, `${ROTAS.length} páginas abertas direto`, ruins.slice(0, 6).join(" | "));
  ok(peso[""] < 800 && peso["partida/vasco-x-vitoria-r38"] < 1100 && peso.tabela < 800, "primeira carga leve", `início ${peso[""]} KB, jogo ${peso["partida/vasco-x-vitoria-r38"]} KB, tabela ${peso.tabela} KB`);
}
{ // navegando, na mesma visita, ida e volta
  const { ctx, p, erros } = await novo(), ruins = [];
  await p.goto(`${BASE}/#/`, { waitUntil: "load" }); await p.waitForSelector(".round-nav");
  for (const [r, sel] of [...ROTAS, ...[...ROTAS].reverse().slice(0, 12)]) {
    await p.evaluate((h) => { location.hash = `#/${h}`; }, r);
    try { await p.waitForSelector(sel, { timeout: 20000 }); await p.waitForTimeout(500); const q = await quebrado(p); if (q) ruins.push(`${r}: "${q}"`); } catch { ruins.push(`${r}: não abriu`); }
  }
  ok(!ruins.length && !erros.length, "navegação por todas as páginas", [...ruins, ...erros].slice(0, 5).join(" | "));
  // toque rápido em várias: fica a última
  await p.evaluate(() => { for (const h of ["#/clube/bahia", "#/tabela", "#/copa/libertadores", "#/clube/santos"]) location.hash = h; });
  await p.waitForTimeout(4000);
  ok(await p.evaluate(() => /Santos/.test(document.querySelector("#view h1").textContent)), "toques rápidos: vale o último");
  await ctx.close();
}
{ // arquivo que não vem: aviso com saída, e funciona quando a rede volta
  const { ctx, p } = await novo();
  await p.route(/js\/jogador\.js/, (r) => r.abort());
  await p.goto(`${BASE}/#/jogador/235017-flamengo`, { waitUntil: "load" }); await p.waitForTimeout(2500);
  ok(/não carregou/.test(await p.innerText("#view")), "falha de rede: avisa em vez de ficar em branco");
  await p.unroute(/js\/jogador\.js/);
  await p.evaluate(() => { location.hash = "#/tabela"; }); await p.waitForSelector("table.table");
  await p.evaluate(() => { location.hash = "#/jogador/235017-flamengo"; });
  ok(await p.waitForSelector(".jg-topo", { timeout: 15000 }).then(() => true, () => false), "rede de volta: a página abre sem recarregar o site");
  await ctx.close();
}
{ // busca: os jogadores chegam no primeiro toque; o assistente aparece com a página parada
  const { ctx, p } = await novo();
  await p.goto(`${BASE}/#/`, { waitUntil: "load" }); await p.waitForSelector(".round-nav");
  await p.fill("#search", "pedro");
  ok(await p.waitForSelector('#search-results a[href^="#/jogador/"]', { timeout: 15000 }).then(() => true, () => false), "busca acha jogador na primeira visita");
  ok(await p.waitForFunction(() => !!window.TECNICO && !!window.GOALBUG, null, { timeout: 15000 }).then(() => true, () => false), "assistente e GOL! chegam com a página parada");
  await ctx.close();
}
await b.close();
console.log(`\n${res.filter(Boolean).length} de ${res.length} conferências passaram`);
process.exit(res.every(Boolean) ? 0 : 1);
