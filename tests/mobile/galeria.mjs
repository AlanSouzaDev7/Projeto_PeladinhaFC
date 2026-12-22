/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 84c4d64af4 · Entre Linhas */
/* Galeria de aprovação (js/galeria.js): escondida no site oficial; na prévia, cada clube desenha a cena, mostra GOL!, ficha
   e respeita o movimento reduzido. A chave da prévia é simulada aqui. Uso: BASE=http://127.0.0.1:8775 node tests/mobile/galeria.mjs */
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://127.0.0.1:8775";
const res = [], ok = (c, n, x = "") => { res.push(!!c); console.log(`${c ? "ok    " : "FALHOU"} · ${n}${x ? ` (${x})` : ""}`); };
const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const novo = async (vp, chave, rm) => {
  const ctx = await b.newContext({ ...vp, serviceWorkers: "block", reducedMotion: rm ? "reduce" : "no-preference" }), p = await ctx.newPage(), erros = []; p.on("pageerror", (e) => erros.push(`${e.message} ${(e.stack || "").split("\n")[1] || ""}`));
  await p.route(/js\/config\.js/, async (r) => { const t = await (await r.fetch()).text(); await r.fulfill({ contentType: "text/javascript", body: `${t}\nwindow.PLACAR_CONFIG.galeria = ${chave};` }); });
  return { ctx, p, erros };
};
{
  const { ctx, p } = await novo({ viewport: { width: 1366, height: 900 } }, false); const pedidos = [];
  p.on("request", (r) => { if (/inglaterra\.js|espanha\.js|italia\.js|alemanha\.js|franca\.js|portugal\.js|arabia\.js|eua\.js|argentina\.js|acesso-mundo\.js|galeria\.js/.test(r.url())) pedidos.push(r.url()); });
  await p.goto(`${BASE}/`, { waitUntil: "load" }); await p.waitForTimeout(6000); ok(!pedidos.length, "site oficial: nada da Inglaterra é baixado nas outras páginas", pedidos.join());
  await p.goto(`${BASE}/?g=1#/galeria/inglaterra`, { waitUntil: "load" }); await p.waitForTimeout(2500); ok(/não encontrada/.test(await p.innerText("#view")), "site oficial: a galeria não existe"); await ctx.close();
}
for (const [tela, vp, rm] of [["PC", { viewport: { width: 1366, height: 900 } }, false], ["celular", { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true }, false], ["movimento reduzido", { viewport: { width: 1366, height: 900 } }, true]]) {
  const { ctx, p, erros } = await novo(vp, true, rm), falhas = [];
  for (const pais of ["inglaterra", "espanha", "italia", "alemanha", "franca", "portugal", "arabia", "eua", "argentina", "inglaterra2", "espanha2", "italia2", "alemanha2", "franca2", "eua2", "argentina2"]) {
  await p.goto(`${BASE}/#/galeria/${pais}`, { waitUntil: "load" });
  await p.waitForFunction((x) => { const ids = Object.keys(window.IDENTIDADES_MAO?.[x]?.clubes || {}); return ids.length && document.querySelector(`[data-gl="${ids[0]}"]`) && document.querySelector(".gl-ficha"); }, pais, { timeout: 25000 });
  // no GitHub (CI), 3 clubes por país em cada tela, para caber no tempo; GALERIA_TUDO=1 confere os 355 (rodar no computador antes de publicar identidade nova)
  const todos = await p.evaluate((x) => Object.keys(IDENTIDADES_MAO[x].clubes), pais), lista = process.env.CI && !process.env.GALERIA_TUDO ? [todos[0], todos[Math.floor(todos.length / 2)], todos[todos.length - 1]] : todos;
  for (const id of lista) {
    await p.evaluate((x) => document.querySelector(`[data-gl="${x}"]`).click(), id); await p.waitForTimeout(rm ? 1800 : 2600); // movimento reduzido: tempo para a foto da cidade aparecer (cena noturna sem ela fica com poucas cores)
    const r = await p.evaluate(() => { const c = document.querySelector("canvas[data-hero-scene]"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, cores = new Set(); for (let i = 0; i < d.length; i += 4 * 997) cores.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4}`); return { cores: cores.size, gol: !!document.querySelector(".hero-gb .gb"), texto: document.querySelector("[data-galeria]").innerText, larg: document.documentElement.scrollWidth > innerWidth + 1 }; });
    if (r.cores < 8 || !r.gol || r.larg || /undefined|NaN|null/.test(r.texto)) falhas.push(`${id}: ${r.cores} cores${r.gol ? "" : ", sem GOL!"}${r.larg ? ", vaza" : ""}`);
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/gl-${tela}-${id}.png` });
  }
  }
  ok(!falhas.length, `${tela} · ${process.env.CI && !process.env.GALERIA_TUDO ? "amostra de 3 por país dos " : ""}${await p.evaluate(() => Object.values(IDENTIDADES_MAO).reduce((t, x) => t + Object.keys(x.clubes).length, 0))} clubes (${await p.evaluate(() => Object.values(IDENTIDADES_MAO).map((x) => x.nome).join(", "))}) com cena, GOL! e ficha`, falhas.join(" | ")); ok(!erros.length, `${tela} · sem erros de JavaScript`, erros[0]); await ctx.close();
}
await b.close();
console.log(`\n${res.filter(Boolean).length} de ${res.length} conferências passaram`);
process.exit(res.every(Boolean) ? 0 : 1);
