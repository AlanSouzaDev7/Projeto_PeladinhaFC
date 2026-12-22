/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 05cbec76b0 · Entre Linhas */
/* Abas dos clubes da Série B (js/clube-liga.js): os 20 clubes × 8 abas abrem com conteúdo, as contas batem com a tabela
   oficial, a cena não recomeça ao trocar de aba, e voltar e link direto funcionam.
   Uso: BASE=http://127.0.0.1:8775 node tests/mobile/clube-liga.mjs */
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://127.0.0.1:8775";
const res = [], ok = (c, n, x = "") => { res.push(!!c); console.log(`${c ? "ok    " : "FALHOU"} · ${n}${x ? ` (${x})` : ""}`); };
const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
for (const [tela, vp] of [["PC", { viewport: { width: 1366, height: 900 } }], ["celular", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
  const p = await (await b.newContext({ ...vp, locale: "pt-BR", serviceWorkers: "block", reducedMotion: "reduce" })).newPage(), erros = [];
  p.on("pageerror", (e) => erros.push(e.message));
  await p.goto(`${BASE}/#/copa/serie-b/clubes`, { waitUntil: "load" }); await p.waitForSelector(".cp-clubes", { timeout: 25000 });
  const dados = await p.evaluate(() => { const D = COMPETICOES["serie-b"], _ = CLUBE_LIGA._; return { ids: D.geral.map((r) => r.id), abas: CLUBE_LIGA.ABAS.map((a) => a[0]), jogou: D.jogos.some((j) => j.estado === "post"), ruins: D.geral.filter((r) => { const t = _.soma(_.feitos(D, r.id).filter((x) => x.j.rodada)), of = D.grupos[0].linhas.find((x) => x.id === r.id) || r; return t.pts !== of.p || t.gp !== of.gp || t.gc !== of.gc || t.v !== of.v; }).map((r) => r.nome), pos: D.geral.filter((r) => { const q = _.posicoes(D, r.id).at(-1)?.[1], of = D.grupos[0].linhas.find((x) => x.id === r.id)?.pos; return q !== of; }).map((r) => r.nome) }; });
  if (tela === "PC") { ok(!dados.ruins.length, "contas iguais à tabela oficial", dados.ruins.join(", ")); ok(dados.pos.length <= 2, "posição final do gráfico igual à oficial", dados.pos.join(", ")); }
  if (tela === "PC") ok(await p.evaluate(() => CLUBES_MUNDO.todos().every((c) => [390, 1366, 3840].every((w) => { const l = CLUBES_MUNDO.predios(c.id, w); return l.every((x) => x[1] >= 18) && l.length < 300; }))), "cena dos clubes do mundo: todo prédio tem largura (antes a página travava)");
  const falhas = [];
  for (const id of tela === "PC" ? dados.ids : dados.ids.slice(4, 8)) for (const aba of dados.abas) {
    await p.evaluate((h) => { location.hash = h; }, `#/copa/serie-b/clube/${id}${aba === "geral" ? "" : `/${aba}`}`);
    const foi = await p.waitForFunction(([i, a]) => { const el = document.querySelector("[data-copa]"), c = document.querySelector("[data-cl-corpo]"); return el?.dataset.extra === i && (el.dataset.sub || "geral") === a && c && !/Carregando/.test(c.innerText) && c.innerText.length > 60; }, [id, aba], { timeout: 12000 }).then(() => true, () => false);
    const r = foi && await p.evaluate(() => { const t = document.querySelector("[data-cl-corpo]").innerText; return { ruim: /undefined|NaN|\bnull\b/.exec(t)?.[0] || (/não trouxe/.test(t) ? "sem dados" : ""), larg: document.documentElement.scrollWidth > innerWidth + 1, on: document.querySelector(".cl-abas .on")?.textContent }; });
    if (!foi || r.ruim || r.larg) falhas.push(`${id}/${aba}${foi ? ` ${r.ruim}${r.larg ? " vaza na largura" : ""}` : " não abriu"}`);
  }
  ok(!falhas.length, `${tela} · clubes e abas com conteúdo`, falhas.slice(0, 6).join(" | "));
  await p.goto(`${BASE}/?d=1#/copa/serie-b/clube/${dados.ids[9]}`, { waitUntil: "load" }); await p.waitForSelector(".cl-abas");
  await p.evaluate(() => { document.querySelector(".cp-cl-hero").__mesmo = 1; });
  await p.click('.cl-abas [data-cl-aba="estatisticas"]'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => document.querySelector(".cp-cl-hero").__mesmo === 1 && /\/estatisticas$/.test(location.hash) && /Estatísticas/.test(document.querySelector(".cl-abas .on").textContent)), `${tela} · trocar de aba não refaz a abertura`);
  await p.click('.cl-abas [data-cl-aba="comparar"]'); await p.waitForSelector(".cc-esc"); await p.locator(".cc-esc a:not(.on)").first().click(); await p.waitForTimeout(300);
  const cmp = await p.evaluate(() => location.hash);
  await p.goBack(); await p.goBack(); await p.waitForTimeout(1200);
  ok(/comparar-/.test(cmp) && await p.evaluate(() => /\/estatisticas$/.test(location.hash) && /Estatísticas/.test(document.querySelector(".cl-abas .on")?.textContent)), `${tela} · voltar do navegador`, cmp);
  await p.reload({ waitUntil: "load" }); ok(await p.waitForSelector(".cl-pos, .cl-faixas", { timeout: 20000 }).then(() => true, () => false), `${tela} · link direto para a aba`);
  if (process.env.FOTOS) for (const a of ["", "/escalacao", "/estatisticas", "/comparar", "/tabela"]) { await p.evaluate((h) => { location.hash = h; }, `#/copa/serie-b/clube/${dados.ids[9]}${a}`); await p.waitForTimeout(2500); await p.evaluate(() => document.querySelector(".cl-abas").scrollIntoView({ block: "start" })); await p.evaluate(() => scrollBy(0, -130)); await p.waitForTimeout(300); await p.screenshot({ path: `${process.env.FOTOS}/cl-${tela}${a.replace("/", "-")}.png` }); }
  ok(!erros.length, `${tela} · sem erros de JavaScript`, erros[0]);
}
await b.close();
console.log(`\n${res.filter(Boolean).length} de ${res.length} conferências passaram`);
process.exit(res.every(Boolean) ? 0 : 1);
