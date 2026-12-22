/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura d286de4eef · Entre Linhas */
/* Mercado da torcida (js/mercado-torcida.js) com a API simulada: ranking com nomes do site, código desconhecido não aparece,
   poucos elencos, vazio, sem rede, e o envio ao compartilhar. Nada é gravado no banco de verdade.
   Uso: BASE=http://127.0.0.1:8775 node tests/mobile/mercado-torcida.mjs */
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://127.0.0.1:8775";
const res = [], ok = (c, n, x = "") => { res.push(!!c); console.log(`${c ? "ok    " : "FALHOU"} · ${n}${x ? ` (${x})` : ""}`); };
const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const CLUBE = { ok: true, clube: "flamengo", total: 20, chegadas: [{ id: "215388", n: 12 }, { id: "999999999", n: 9 }, { id: "3494", n: 5 }], saidas: [{ id: "278802", n: 7 }], formacoes: [{ f: "4-3-3", n: 11 }], modos: { real: 15, manager: 5 } };
const GERAL = { ok: true, total: 32, chegadas: [{ id: "215388", clube: "palmeiras", n: 8 }], saidas: [{ id: "278802", clube: "flamengo", n: 7 }], clubes: [{ clube: "flamengo", n: 20 }, { clube: "palmeiras", n: 12 }] };
for (const [tela, vp] of [["PC", { viewport: { width: 1366, height: 900 } }], ["celular", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
  const ctx = await b.newContext({ ...vp, serviceWorkers: "block", reducedMotion: "reduce" }), p = await ctx.newPage(), erros = []; let resposta = CLUBE;
  p.on("pageerror", (e) => erros.push(e.message));
  await p.route(/\/janela(\/[a-z-]+)?$/, (r) => (/workers\.dev/.test(r.request().url()) ? (resposta ? r.fulfill({ json: /\/janela$/.test(r.request().url()) && resposta === CLUBE ? GERAL : resposta, headers: { "access-control-allow-origin": "*" } }) : r.abort()) : r.continue()));
  const abre = async (rota, r) => { resposta = r; await p.goto(`${BASE}/?x=${Math.random()}#/${rota}`, { waitUntil: "load" }); await p.waitForFunction(() => { const e = document.querySelector("[data-mercado-torcida]"); return e && !/Carregando/.test(e.innerText); }, null, { timeout: 20000 }); return p.innerText("#view"); };
  const t = await abre("clube/flamengo/torcida", CLUBE);
  ok(/Agustín Rossi/.test(t) && /60%/.test(t) && /4-3-3/.test(t) && /75%/.test(t), `${tela} · ranking do clube com nomes e porcentagens`);
  ok(!/999999999|undefined|NaN/.test(t), `${tela} · código desconhecido não aparece`);
  if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/mt-${tela}-clube.png` });
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${tela} · cabe na tela`);
  ok(await p.evaluate(() => document.querySelector(".club-tabs .tab.on")?.textContent === "Mercado da torcida" && !!document.querySelector(".hero")), `${tela} · é uma aba da página do clube`);
  ok(/Agustín Rossi/.test(await abre("janela/flamengo", CLUBE)) && await p.evaluate(() => !!document.querySelector(".hero")), `${tela} · link antigo cai na aba`);
  if (tela === "PC") {
    const semAba = [];
    for (const id of await p.evaluate(() => PD.TODOS.map((c) => c.id))) { await p.evaluate((x) => { location.hash = `#/clube/${x}/mercado`; }, id); const foi = await p.waitForFunction((x) => document.querySelector(`.club-tabs a[href="#/clube/${x}/torcida"]`), id, { timeout: 15000 }).then(() => true, () => false); if (!foi) semAba.push(id); }
    ok(!semAba.length, "todos os clubes com Janela têm a aba", semAba.join(", "));
    await p.goto(`${BASE}/?c=1#/clubes`, { waitUntil: "load" }); ok(await p.waitForSelector('.mt-chamada[href="#/janela"]', { timeout: 15000 }).then(() => true, () => false), "chamada na página Clubes");
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/mt-PC-clubes.png` });
  }
  const g = await abre("janela", CLUBE);
  ok(/para o Palmeiras · hoje: Flamengo/.test(g) && /67%/.test(g) && /Elencos por clube/i.test(g), `${tela} · ranking geral: porcentagem do clube de cada jogador`);
  if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/mt-${tela}-geral.png` });
  const pou = await abre("clube/flamengo/torcida", { ...CLUBE, total: 3, chegadas: [{ id: "215388", n: 2 }], modos: { real: 3, manager: 0 } });
  ok(/poucos elencos/.test(pou) && !/67%/.test(pou), `${tela} · poucos elencos: sem porcentagem`);
  ok(/comece o ranking/.test(await abre("clube/santos/torcida", { ok: true, total: 0, chegadas: [], saidas: [], formacoes: [], modos: {} })), `${tela} · vazio convida a montar`);
  ok(/Não deu para carregar/.test(await abre("clube/santos/torcida", null)), `${tela} · sem rede avisa`);
  ok(!erros.length, `${tela} · sem erros de JavaScript`, erros[0]);
  await ctx.close();
}
{ // envio: fora do site publicado não manda nada; o pacote só tem códigos
  const p = await (await b.newContext({ viewport: { width: 1366, height: 900 }, serviceWorkers: "block" })).newPage(), posts = [];
  await p.route(/workers\.dev\/janela\/elenco/, (r) => { posts.push(r.request().postData()); return r.fulfill({ json: { ok: true }, headers: { "access-control-allow-origin": "*" } }); });
  await p.goto(`${BASE}/#/clube/flamengo/mercado`, { waitUntil: "load" }); await p.waitForFunction(() => window.MERCADO_TORCIDA && window.MERCADO_UI, null, { timeout: 20000 });
  const pac = await p.evaluate(() => MERCADO_TORCIDA._pacote("flamengo", { modo: "real", form: "4-3-3", apelido: "x" }, { chegadas: [{ id: "10", nome: "Fulano" }, { id: "10" }], saidas: [{ id: "emp-x" }, { id: "tm-7" }] }));
  ok(JSON.stringify(pac) === '{"clube":"flamengo","modo":"real","formacao":"4-3-3","chegadas":["10"],"saidas":["tm-7"]}', "pacote: só códigos, sem nome e sem repetir", JSON.stringify(pac));
  ok(await p.evaluate(() => MERCADO_TORCIDA._pacote("flamengo", { form: "4-3-3" }, { chegadas: [], saidas: [] })) === null, "elenco sem mudança não é enviado");
  await p.evaluate(() => MERCADO_TORCIDA.envia("flamengo", { modo: "real", form: "4-3-3" }, { chegadas: [{ id: "10" }], saidas: [] })); await p.waitForTimeout(400);
  const oficial = new URL(BASE).hostname === "entrelinhasfc.pages.dev"; // lá o envio vale (aqui a resposta é simulada)
  ok(posts.length === (oficial ? 1 : 0), oficial ? "site oficial: entra na conta" : "teste e prévia não entram na conta");
  await p.evaluate(() => { window.APP_NATIVO = {}; for (let i = 0; i < 3; i++) MERCADO_TORCIDA.envia("flamengo", { modo: "real", form: "4-3-3" }, { chegadas: [{ id: "10" }], saidas: [] }); }); await p.waitForTimeout(400);
  ok(posts.length === 1 && Object.keys(JSON.parse(posts[0])).sort().join() === "chegadas,clube,dispositivo,formacao,modo,saidas", "publicado: um envio por elenco, com os campos combinados", `${posts.length} envio(s)`);
}
await b.close();
console.log(`\n${res.filter(Boolean).length} de ${res.length} conferências passaram`);
process.exit(res.every(Boolean) ? 0 : 1);
