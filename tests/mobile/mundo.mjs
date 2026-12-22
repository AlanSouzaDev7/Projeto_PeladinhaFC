/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 052e19a152 · Entre Linhas */
/* Campeonatos de fora do Brasil (js/mundo.js, js/copa.js, js/jogo-liga.js): desligados, nada muda no site; ligados, a faixa de
   países troca de campeonato, cada liga tem tabela com as vagas, rodada, jogo com minuto a minuto e escalações, clube com elenco,
   e "Jogos de hoje" junta todas. As ligas são ligadas aqui, simulando js/config.js depois da aprovação.
   Uso: BASE=http://127.0.0.1:8775 node tests/mobile/mundo.mjs */
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://127.0.0.1:8775";
const TODAS = ["premier-league", "championship", "laliga", "laliga-2", "serie-a-italia", "serie-b-italia", "bundesliga", "bundesliga-2", "ligue-1", "ligue-2", "liga-portugal", "saudi-pro-league", "mls", "usl-championship", "liga-argentina", "primera-nacional"];
const res = [], ok = (c, n, x = "") => { res.push(!!c); console.log(`${c ? "ok    " : "FALHOU"} · ${n}${x ? ` (${x})` : ""}`); };
const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const novo = async (vp, ligas) => {
  const ctx = await b.newContext({ ...vp, serviceWorkers: "block" }), p = await ctx.newPage(), erros = [];
  p.on("pageerror", (e) => erros.push(e.message));
  await p.route(/js\/config\.js/, async (r) => { const t = await (await r.fetch()).text(); await r.fulfill({ contentType: "text/javascript", body: `${t}\nwindow.PLACAR_CONFIG.ligas = ${JSON.stringify(ligas)}; window.PLACAR_CONFIG.semBanco = true;` }); });
  return { ctx, p, erros };
};
const texto = (p) => p.innerText("#view");

{ // desligadas: o site fica como está
  const { ctx, p, erros } = await novo({ viewport: { width: 1366, height: 900 } }, []);
  await p.goto(`${BASE}/#/copa/serie-b`, { waitUntil: "load" }); await p.waitForSelector(".cp-bar", { timeout: 20000 });
  ok(!(await p.$(".mu-trilho")), "desligadas: sem a faixa de países");
  await p.goto(`${BASE}/#/copa/laliga`, { waitUntil: "load" }); await p.waitForTimeout(2500);
  ok(/não encontrada/i.test(await texto(p)), "desligadas: a página da liga não existe");
  ok(!erros.length, "desligadas: sem erros de JavaScript", erros[0]); await ctx.close();
}
for (const [tela, vp] of [["PC", { viewport: { width: 1366, height: 900 } }], ["celular", { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true }]]) {
  const { ctx, p, erros } = await novo(vp, TODAS);
  await p.goto(`${BASE}/#/copa/serie-b`, { waitUntil: "load" }); await p.waitForSelector(".mu-trilho", { timeout: 20000 });
  ok((await p.$$(".mu-trilho .mu-p")).length === 12, `${tela} · faixa com Ao vivo, Brasil, Europa (copas da UEFA) e os 9 países`);
  await p.click('.mu-trilho a[href="#/copa/premier-league"]'); await p.waitForSelector('[data-copa="premier-league"] .cp-tab', { timeout: 20000 }); await p.waitForFunction(() => /rodada/.test(document.querySelector("[data-cp-fase]")?.innerText || ""), null, { timeout: 10000 }).catch(() => {});
  ok(/Premier League/.test(await p.innerText(".cpx-faixa")) && (await p.$$(".mu-div:not(.mu-copas) a")).length === 2 && (await p.$$(".mu-copas a")).length === 4,
    `${tela} · um toque troca para a Premier League, com as duas divisões e as 4 copas da Inglaterra`);
  const vagas = await p.evaluate(() => [...document.querySelectorAll(".cp-tab .pos")].map((x) => x.className).join(" "));
  ok(/lib/.test(vagas) && /rel/.test(vagas), `${tela} · tabela com vagas e rebaixamento`);
  ok(/rodada/.test(await p.innerText("[data-cp-fase]")), `${tela} · rodada atual na faixa`);
  // jogo: minuto a minuto e escalações (da ESPN, pelo navegador)
  await p.waitForFunction(() => window.LIGAS_DADOS?.["premier-league"], null, { timeout: 20000 });
  const jid = await p.evaluate(() => LIGAS_DADOS["premier-league"].jogos.filter((j) => j.estado === "post").at(-1).id);
  await p.goto(`${BASE}/#/copa/premier-league/jogo/${jid}`, { waitUntil: "load" });
  await p.waitForSelector(".mam .mam-l", { timeout: 25000 }).catch(() => {});
  ok((await p.$$(".mam .mam-l")).length > 3, `${tela} · jogo encerrado: minuto a minuto narrado`);
  await p.waitForSelector(".jl-times", { timeout: 20000 }).catch(() => {});
  ok((await p.$$(".jl-times .squad-list li")).length >= 22, `${tela} · escalações dos dois times`);
  ok(!/Pontos corridos/.test(await texto(p)), `${tela} · rodada pelo número, não "pontos corridos"`);
  // clube: elenco com idade
  const cid = await p.evaluate(() => LIGAS_DADOS["premier-league"].geral[0].id);
  await p.goto(`${BASE}/#/copa/premier-league/clube/${cid}/elenco`, { waitUntil: "load" });
  await p.waitForFunction(() => /anos/.test(document.querySelector("[data-cl-corpo]")?.innerText || ""), null, { timeout: 20000 }).catch(() => {});
  ok(/anos/.test(await p.innerText("[data-cl-corpo]").catch(() => "")), `${tela} · elenco do clube com idade e país`);
  // abrir o site na liga escolhida
  await p.click("[data-mu-inicial]"); await p.goto(`${BASE}/`, { waitUntil: "load" }); await p.waitForTimeout(1500);
  ok(/#\/copa\/premier-league$/.test(p.url()), `${tela} · "Abrir o site aqui" abre direto na liga`, p.url());
  await p.click("[data-mu-inicial]");
  // clube de fora na página completa de clube, como o Flamengo: posição, calendário, elenco, comparar na mesma liga, tabela
  await p.goto(`${BASE}/#/clube/real-madrid`, { waitUntil: "load" });
  await p.waitForFunction(() => /Posição/i.test(document.querySelector("[data-tab-body]")?.innerText || ""), null, { timeout: 25000 }).catch(() => {});
  const geral = await p.innerText("[data-tab-body]").catch(() => "");
  ok(/LaLiga/.test(geral) && /Calendário/.test(geral) && !/undefined|NaN/.test(geral), `${tela} · Real Madrid com a página de clube completa`);
  ok(!!(await p.$("canvas[data-hero-scene]")), `${tela} · Real Madrid com cena de abertura`);
  await p.goto(`${BASE}/#/clube/real-madrid/comparar`, { waitUntil: "load" }); await p.waitForTimeout(2500);
  ok(/outro clube da LaLiga/.test(await p.innerText("[data-tab-body]").catch(() => "")), `${tela} · comparar com clubes da mesma liga`);
  // jogos de hoje de todas
  await p.goto(`${BASE}/#/copa/mundo`, { waitUntil: "load" }); await p.waitForSelector(".mu-filtros", { timeout: 15000 });
  await p.waitForFunction(() => !/Buscando os jogos/.test(document.querySelector("[data-mu-corpo]").innerText), null, { timeout: 45000 }).catch(() => {});
  ok(!/Buscando os jogos/.test(await texto(p)), `${tela} · "Jogos de hoje" termina de buscar as 16 ligas`);
  const largo = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  ok(!largo, `${tela} · nada vaza para o lado`);
  ok(!erros.length, `${tela} · sem erros de JavaScript`, erros[0]); await ctx.close();
}
await b.close();
console.log(`\n${res.filter(Boolean).length} de ${res.length} conferências passaram`);
process.exit(res.every(Boolean) ? 0 : 1);
