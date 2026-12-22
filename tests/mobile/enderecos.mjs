/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura eeec1e8ca2 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — endereços sem # (páginas para buscadores) e página da próxima temporada
   O endereço canônico fica na barra, a navegação dali não recarrega o site, voltar funciona, jogo de rodada antiga
   mostra a página guardada e nada dá 404.
   Uso: node scripts/montar-site.mjs _site, servir a pasta _site e BASE=http://127.0.0.1:8773 node tests/mobile/enderecos.mjs
   ========================================================================== */
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://127.0.0.1:8773";
const res = [];
const ok = (c, nome, extra = "") => { res.push(!!c); console.log(`${c ? "ok    " : "FALHOU"} · ${nome}${extra ? ` (${extra})` : ""}`); };
const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
for (const [dev, viewport] of [["PC", { width: 1366, height: 900 }], ["celular", { width: 360, height: 640 }]]) {
  const ctx = await b.newContext({ viewport, locale: "pt-BR", timezoneId: "America/Sao_Paulo", reducedMotion: "reduce", serviceWorkers: "block" });
  await ctx.route(/workers\.dev\//, (r) => r.fulfill({ status: 404, body: "" }));
  const p = await ctx.newPage(), erros = [], ruins = [];
  p.on("pageerror", (e) => erros.push(`${e.message} ${(e.stack || "").split("\n").slice(1, 4).map((x) => x.trim().replace(/https?:[^ ]*\/js\//, "")).join(" < ")}`));
  p.on("response", (r) => { if (r.status() === 404 && r.url().startsWith(BASE) && !r.url().includes("/api/")) /* a API em Python só é procurada em localhost */ ruins.push(r.url()); });
  const caminho = () => p.evaluate(() => location.pathname + location.hash);
  const largura = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  for (const [u, sel] of [["/clube/flamengo", ".club-page"], ["/jogo/vasco-x-vitoria-r38", ".scoreline"], ["/jogador/235017-flamengo", "#view h1"], ["/tabela-brasileirao-serie-a", "#view table.table"], ["/artilharia-brasileirao", "#view h1"], ["/brasileirao-2027", ".tp-jogo"], ["/jogos-de-hoje", ".seo-inicial h2"], ["/sobre", ".sobre-lead"], ["/autor", ".player-card"], ["/janela", ".mt-clubes"], ["/clubes", "[data-ac-menu]"], ["/clubes/serie-c", '[data-ac="serie-c"] [data-ac-item]'], ["/janela/flamengo", ".mt-topo"], ["/comparar/flamengo-x-vasco", ".cc-top"], ["/elenco/flamengo", ":is(.jt-escolha, .jt-mesa-tit)"], ["/flamengo/proximo-jogo", ".seo-inicial h1"], ["/estaduais/rio-de-janeiro", ".cpx-faixa, .cp-topo, #view h1"]]) {
    await p.goto(BASE + u, { waitUntil: "domcontentloaded" });
    const inicial = await p.title();
    await p.waitForSelector(sel, { timeout: 30000 });
    ok((await caminho()) === u && (await p.title()) === inicial, `${dev}: ${u} mantém o endereço e o título`, await caminho());
    ok(await largura(), `${dev}: ${u} cabe na largura da tela`);
  }
  await p.goto(`${BASE}/brasileirao-2027`, { waitUntil: "domcontentloaded" });
  await p.waitForSelector(".tp-jogo");
  await p.evaluate(() => { window.__mesma = 1; });
  await p.evaluate(() => document.querySelector('a[href="#/tabela"]').click());
  await p.waitForFunction(() => location.hash === "#/tabela" && document.querySelector("#view table.table"));
  ok((await caminho()) === "/#/tabela" && (await p.evaluate(() => window.__mesma === 1)), `${dev}: navegar dali não recarrega o site`, await caminho());
  await p.goBack();
  await p.waitForSelector(".tp-jogo");
  ok((await caminho()) === "/brasileirao-2027", `${dev}: voltar traz a página anterior`, await caminho());
  await p.evaluate(() => { location.hash = "#/clubes"; });
  await p.waitForSelector(".club-card");
  ok((await caminho()) === "/#/clubes", `${dev}: mudança de rota pelo código limpa o endereço`, await caminho());

  await p.goto(`${BASE}/jogo/2026/flamengo-x-vitoria`, { waitUntil: "domcontentloaded" });
  await p.waitForTimeout(2500);
  const antigo = await p.evaluate(() => ({ t: document.querySelector("#view").innerText, l: document.querySelector("#view h1")?.textContent }));
  ok(/Flamengo 2 x 0 Vitória/.test(antigo.l) && /Escalações/.test(antigo.t), `${dev}: jogo de outra rodada mostra a página guardada`, antigo.l);
  ok(await largura(), `${dev}: página guardada cabe na largura da tela`);

  await p.goto(`${BASE}/#/brasileirao-2027`, { waitUntil: "domcontentloaded" });
  await p.waitForSelector(".tp-jogo");
  const t = await p.evaluate(() => ({ n: document.querySelectorAll(".tp-jogo").length, a: document.querySelectorAll(".tp-clubes")[0].children.length, b: document.querySelectorAll(".tp-clubes")[1].children.length, subiu: [...document.querySelectorAll(".tp-clubes")[0].querySelectorAll("em")].length, caiu: document.querySelectorAll(".tp-clubes")[1].querySelectorAll("em").length, semEscudo: [...document.querySelectorAll(".tp-clubes li")].filter((x) => !x.querySelector("img, svg")).length }));
  ok(t.n === 10 && t.a === 20 && t.b === 20 && t.subiu === 4 && t.caiu === 4 && !t.semEscudo, `${dev}: 10 jogos na rodada, 20 clubes em cada série, 4 subiram e 4 caíram`, JSON.stringify(t));
  await p.click('[data-tp-r="2"]');
  ok(/2ª rodada/.test(await p.innerText("[data-tp-rodada] .round-nav")), `${dev}: troca de rodada`);
  await p.goto(`${BASE}/#/`, { waitUntil: "domcontentloaded" });
  if (await p.evaluate(() => !!window.TEMPORADA.cartao())) {
    await p.waitForSelector("[data-temporada-inicio] .tp-jogo:not(.tp-espera)");
    ok(/Brasileirão 2027 começa em 27\/01/.test(await p.innerText("[data-temporada-inicio] .card-h")), `${dev}: página inicial anuncia a 1ª rodada`);
  }
  // simulador: com o campeonato encerrado, usa a tabela de 2027 e os 20 clubes dela
  await p.goto(`${BASE}/#/simulador`, { waitUntil: "domcontentloaded" });
  if (await p.evaluate(() => window.PD.encerrado())) {
    await p.waitForSelector(".sim-grid");
    const linhas = () => p.evaluate(() => [...document.querySelectorAll("[data-sim-tabela] tbody tr")].map((tr) => [tr.querySelector("td.club a").getAttribute("href"), tr.children[2].textContent]));
    const s0 = await linhas();
    ok(s0.length === 20 && s0.every((x) => x[1] === "0") && s0.some((x) => x[0].endsWith("/fortaleza")) && !s0.some((x) => x[0].endsWith("/remo")), `${dev}: simulador 2027 com 20 clubes zerados, com quem subiu e sem quem caiu`);
    await p.click('.sim-j[data-k="vila-nova-x-flamengo"] [data-rap="h"]');
    const s1 = await linhas();
    ok(s1[0][0].endsWith("/vila-nova") && s1[0][1] === "3", `${dev}: vitória do Vila Nova leva o clube à liderança`, JSON.stringify(s1[0]));
    ok(await largura(), `${dev}: simulador cabe na largura da tela`);
  }
  ok(!ruins.length, `${dev}: nenhum 404 no próprio site`, ruins.slice(0, 3).join(" "));
  ok(!erros.length, `${dev}: sem erros na página`, erros.slice(0, 2).join(" | "));
  await ctx.close();
}
await b.close();
console.log(`\n${res.filter(Boolean).length} de ${res.length} conferências passaram`);
process.exit(res.every(Boolean) ? 0 : 1);
