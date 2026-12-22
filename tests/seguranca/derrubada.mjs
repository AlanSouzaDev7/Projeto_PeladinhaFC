/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura b268deaf8c · Entre Linhas */
/* ==========================================================================
   Entre Linhas — tentativas de derrubar o site, no navegador
   1) A API (Worker) fora do ar: cota diária de 100 mil pedidos esgotada por uma botnet (a Cloudflare responde 429 com
      uma página HTML), erro 503, conexão recusada ou resposta lenta. O site tem de continuar mostrando tabela,
      clubes e jogos pela cópia publicada, sem erro de JavaScript.
   2) Endereço gigante (100 mil caracteres) para travar o navegador; widget com código no parâmetro.
   Uso: BASE=http://localhost:5173 node tests/seguranca/derrubada.mjs
   ========================================================================== */
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://localhost:5173";
const res = [];
const ok = (c, nome, extra = "") => { res.push(!!c); console.log(`${c ? "ok    " : "FALHOU"} · ${nome}${extra ? ` (${extra})` : ""}`); };
const b = await chromium.launch({ channel: "chrome" });
const PAGINA_1027 = "<!DOCTYPE html><html><head><title>Worker exceeded resource limits | workers.dev | Cloudflare</title></head><body><h1>Error 1027</h1>This website has been temporarily rate limited</body></html>";

for (const [cenario, responde] of [
  ["cota esgotada (429 com página HTML da Cloudflare)", (r) => r.fulfill({ status: 429, contentType: "text/html", body: PAGINA_1027 })],
  ["erro 503 da API", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"erro":"fora"}' })],
  ["conexão recusada (API sumiu)", (r) => r.abort("connectionrefused")],
  ["API lenta (20 s para responder)", async (r) => { await new Promise((f) => setTimeout(f, 20000)); await r.fulfill({ status: 504, body: "" }).catch(() => {}); }],
]) {
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await ctx.route(/workers\.dev\//, responde);
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", (e) => erros.push(e.message));
  const vistos = {};
  for (const rota of ["#/tabela", "#/clube/cruzeiro", "#/"]) {
    await p.goto(`${BASE}/?x=${Date.now()}${rota}`, { waitUntil: "load" });
    await p.waitForTimeout(rota === "#/" ? 4000 : 3500);
    vistos[rota] = await p.evaluate(() => ({ linhas: document.querySelectorAll("table.table tbody tr").length, texto: document.querySelector("main")?.innerText.length || 0 }));
  }
  ok(vistos["#/tabela"].linhas >= 20 && vistos["#/clube/cruzeiro"].texto > 500 && vistos["#/"].texto > 300 && !erros.length,
    `site de pé com a API fora: ${cenario}`, `tabela ${vistos["#/tabela"].linhas} linhas; ${erros.slice(0, 1).join("")}`);
  await ctx.close();
}

{
  const ctx = await b.newContext();
  await ctx.route(/workers\.dev\/dados\//, (r) => r.fulfill({ status: 404, body: "" }));
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", (e) => erros.push(e.message));
  const t0 = Date.now();
  await p.goto(`${BASE}/?x=1#/clube/${"a".repeat(100_000)}`, { waitUntil: "load" }).catch(() => {});
  await p.waitForTimeout(1500);
  const vivo = await p.evaluate(() => 1 + 1).catch(() => 0);
  ok(vivo === 2 && Date.now() - t0 < 20000 && !erros.length, "endereço de 100 mil caracteres não trava a página", `${Date.now() - t0} ms`);
  await p.goto(`${BASE}/widget/?clube=${encodeURIComponent('"><img src=x onerror="window.__w=1">')}&tipo=${encodeURIComponent("<script>window.__w=2</script>")}`, { waitUntil: "load" });
  await p.waitForTimeout(1500);
  ok(!(await p.evaluate(() => window.__w)), "widget com código nos parâmetros não executa nada");
  await ctx.close();
}
await b.close();
console.log(`\n${res.filter(Boolean).length} de ${res.length} verificações passaram`);
process.exitCode = res.every(Boolean) ? 0 : 1;
