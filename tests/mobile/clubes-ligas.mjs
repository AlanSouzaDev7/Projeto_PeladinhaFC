/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 82e5cfed59 · Entre Linhas */
/* Menu por liga da página Clubes (js/ligas.js): abrir, fechar, memória, expandir e recolher tudo, busca, link direto,
   teclado, carga só ao abrir e tamanhos de tela. Uso: BASE=http://127.0.0.1:8775 node tests/mobile/clubes-ligas.mjs */
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://127.0.0.1:8775";
const res = [], ok = (c, n, x = "") => { res.push(!!c); console.log(`${c ? "ok    " : "FALHOU"} · ${n}${x ? ` (${x})` : ""}`); };
const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const est = (p) => p.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-ac]")].map((s) => [s.dataset.ac, s.querySelector("button").getAttribute("aria-expanded") === "true" && !s.querySelector(".ac-p").hidden])));
const bt = (id) => `#ac-b-${id}`;
for (const [tela, vp] of [["PC", { viewport: { width: 1366, height: 900 } }], ["celular", { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true }]]) {
  const ctx = await b.newContext({ ...vp, serviceWorkers: "block", locale: "pt-BR" }), p = await ctx.newPage(), erros = [], pedidos = [];
  p.on("pageerror", (e) => erros.push(e.message)); p.on("request", (r) => { if (/competicoes\/serie-[cd]\.json/.test(r.url())) pedidos.push(r.url()); });
  const abre = async (h) => { await p.goto(`${BASE}/?x=${Math.random()}#/${h}`, { waitUntil: "load" }); await p.waitForSelector("[data-ac-menu]", { timeout: 20000 }); await p.waitForTimeout(900); };
  await abre("clubes"); let e = await est(p);
  ok(e.brasil && e["serie-a"] && !e["serie-b"] && !e["serie-c"] && !e["serie-d"], `${tela} · começa com a Série A aberta`, JSON.stringify(e));
  // a Inglaterra aparece só com a Premier League ligada em js/config.js (ligada desde 21/12/2026), e começa fechada
  const ingLigada = await p.evaluate(() => (window.PLACAR_CONFIG?.ligas || []).includes("premier-league"));
  ok(!("meus" in e) && ("inglaterra" in e) === ingLigada && !e.inglaterra, `${tela} · sem favoritos não há "Meus clubes"; liga aparece só se ligada, fechada`, JSON.stringify(e));
  ok(await p.locator('[data-ac="serie-a"] .club-card').count() === 24 && !pedidos.length, `${tela} · cartões da Série A; C e D ainda não baixadas`, `${pedidos.length} pedidos`);
  if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/lg-${tela}-inicio.png` });
  await p.click(bt("serie-a")); await p.click(bt("serie-c")); await p.waitForSelector('[data-ac="serie-c"] [data-ac-item]'); await p.waitForTimeout(400); e = await est(p);
  ok(!e["serie-a"] && e["serie-c"] && await p.locator('[data-ac="serie-c"] [data-ac-item]').count() === 20, `${tela} · fecha a A e abre a C com 20 clubes`);
  await p.reload({ waitUntil: "load" }); await p.waitForSelector('[data-ac="serie-c"] [data-ac-item]', { timeout: 20000 }); e = await est(p);
  ok(!e["serie-a"] && e["serie-c"], `${tela} · lembra depois de recarregar`);
  await p.fill("[data-ac-busca]", "fortaleza"); await p.waitForFunction(() => /clube/.test(document.querySelector("[data-ac-aviso]").textContent) && !/Buscando/.test(document.querySelector("[data-ac-aviso]").textContent), null, { timeout: 20000 });
  const achou = await p.evaluate(() => [...document.querySelectorAll("[data-ac-item]:not([hidden])")].map((x) => x.innerText.replace(/\s+/g, " ").trim().slice(0, 30)));
  ok(achou.length >= 2 && await p.evaluate(() => document.querySelectorAll("mark.ac-m").length >= 1 && !document.querySelector('[data-ac="serie-c"]:not([hidden]) [data-ac-item]:not([hidden]) b')?.textContent.includes("Maringá")), `${tela} · busca em todas as divisões, com destaque`, achou.join(" | "));
  if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/lg-${tela}-busca.png` });
  await p.fill("[data-ac-busca]", "zzzz"); await p.waitForFunction(() => /Nenhum clube/.test(document.querySelector("[data-ac-aviso]").textContent)); await p.fill("[data-ac-busca]", ""); await p.waitForTimeout(500); e = await est(p);
  ok(!e["serie-a"] && e["serie-c"] && !e["serie-b"] && await p.evaluate(() => !document.querySelector("mark.ac-m") && !document.querySelector("[data-ac-item][hidden]")), `${tela} · limpar a busca volta ao estado de antes`, JSON.stringify(e));
  await p.click('[data-ac-tudo="1"]'); await p.waitForTimeout(900); e = await est(p); ok(Object.values(e).every(Boolean), `${tela} · expandir tudo`);
  await p.waitForSelector('[data-ac="serie-d"] [data-ac-item]', { timeout: 20000 }); ok(await p.locator('[data-ac="serie-d"] [data-ac-item]').count() === 96, `${tela} · Série D com 96 clubes`);
  const largo = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), alvo = await p.evaluate(() => Math.min(...[...document.querySelectorAll(".ac-h button, .ac-barra .chip, .ac-busca input")].map((x) => x.getBoundingClientRect().height)));
  ok(!largo && alvo >= 44, `${tela} · cabe na tela e alvos de toque de 44 px`, `menor ${alvo}`);
  await p.click('[data-ac-tudo=""]'); await p.waitForTimeout(300); e = await est(p); ok(!Object.values(e).some(Boolean), `${tela} · recolher tudo`);
  await abre("clubes/serie-d"); await p.waitForSelector('[data-ac="serie-d"] [data-ac-item]', { timeout: 20000 }); await p.waitForTimeout(700); e = await est(p);
  ok(e.brasil && e["serie-d"] && await p.evaluate(() => { const t = document.querySelector('[data-ac="serie-d"]').getBoundingClientRect().top; return t > -5 && t < innerHeight * 0.6; }), `${tela} · link direto abre a liga e rola até ela`);
  await p.click('[data-ac="serie-d"] [data-ac-item] a'); ok(await p.waitForFunction(() => /#\/copa\/serie-d\/clube\//.test(location.hash), null, { timeout: 8000 }).then(() => true, () => false), `${tela} · clube da Série D abre a página dele`);
  if (tela === "PC") {
    await p.evaluate(() => localStorage.removeItem("placar:clubes-abertos")); await p.evaluate(() => localStorage.setItem("placar:favs", '["santos","fortaleza"]')); await abre("clubes");
    ok((await est(p)).meus && await p.locator('[data-ac="meus"] [data-ac-item]').count() === 2, "favoritos no grupo Meus clubes, no topo");
    await p.focus(bt("serie-b")); await p.keyboard.press("Enter"); await p.waitForTimeout(400); const ab = (await est(p))["serie-b"]; await p.keyboard.press("Space"); await p.waitForTimeout(400);
    ok(ab && !(await est(p))["serie-b"], "teclado: Enter abre e Espaço fecha");
    ok(await p.evaluate(() => [...document.querySelectorAll(".ac-h button")].every((x) => { const r = document.getElementById(x.getAttribute("aria-controls")); return r?.getAttribute("role") === "region" && r.getAttribute("aria-labelledby") === x.id; })), "leitor de tela: cada cabeçalho ligado ao seu painel");
    await p.click('[data-region="Sul"]'); await p.waitForTimeout(900); ok(await p.locator('[data-ac="serie-a"] .club-card').count() === 6, "filtro por região continua", String(await p.locator('[data-ac="serie-a"] .club-card').count()));
    // uma liga de fora ligada entra no menu só pelo cadastro
    await p.evaluate(() => { PLACAR_CONFIG.ligas = ["premier-league", "championship"]; location.hash = "#/tabela"; }); await p.waitForTimeout(900); await p.evaluate(() => { location.hash = "#/clubes"; }); await p.waitForSelector('[data-ac="inglaterra"]', { timeout: 8000 });
    ok(await p.evaluate(() => [...document.querySelectorAll('[data-ac="inglaterra"] [data-ac]')].map((x) => x.dataset.ac).join()) === "premier-league,championship", "liga nova entra só pelo cadastro");
  }
  ok(!erros.length, `${tela} · sem erros de JavaScript`, erros[0]); await ctx.close();
}
await b.close();
console.log(`\n${res.filter(Boolean).length} de ${res.length} conferências passaram`);
process.exit(res.every(Boolean) ? 0 : 1);
