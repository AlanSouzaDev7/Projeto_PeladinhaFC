/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura eeec8e62ed · Entre Linhas */
/* ==========================================================================
   Entre Linhas — tráfego alto no Worker (a API), sem rede: o código de produção (worker/ao-vivo.mjs) com o banco
   simulado e a ESPN simulada, recebendo um "dia de clássico":
     1) 3.000 torcedores, cada um com o seu IP, abrindo placar (repasse da ESPN), "Em alta", gols recentes, ranking do
        bolão e status, e registrando a visita, em ondas de 500 ao mesmo tempo;
     2) no meio disso, 20 origens atacando (900 pedidos cada, acima do limite de 600 por minuto, o mais rápido possível) e 2 redes IPv6 trocando de
        endereço dentro da mesma /64 para fugir do limite;
     3) uma onda de votos na "voz da torcida" maior que o teto por hora (o teto existe para proteger a cota do banco).
   Confere: nenhum erro 5xx, nenhum torcedor comum barrado (429) nas leituras, os atacantes barrados, o repasse da
   ESPN servido do cache (a ESPN recebe poucas consultas, não uma por torcedor) e o tempo de resposta.
   Uso: node tests/trafego-alto.mjs
   ========================================================================== */
import assert from "node:assert/strict";
import worker from "../worker/ao-vivo.mjs";
import { _protecao } from "../worker/protecao.mjs";
import { _visitas } from "../worker/painel.mjs";
import { _cotas, TETOS } from "../worker/cotas.mjs";
import { d1Simulado } from "./sim/d1.mjs";

let ok = 0;
const t = async (nome, fn) => { await fn(); ok++; console.log("✓", nome); };

// ESPN simulada: conta quantas consultas chegam de verdade lá (o resto tem de sair do cache do Worker)
let consultasEspn = 0;
const fetchOriginal = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const u = String(url);
  if (/espn\.com/.test(u)) { consultasEspn++; await new Promise((r) => setTimeout(r, 40)); return new Response(JSON.stringify({ events: [{ id: "1", competitions: [] }] }), { headers: { "content-type": "application/json" } }); }
  return fetchOriginal(url, init);
};
// Cache API simulada (no Worker de verdade é a cache de borda da Cloudflare, compartilhada)
if (!globalThis.caches) {
  const loja = new Map();
  globalThis.caches = { default: { match: async (r) => loja.get(typeof r === "string" ? r : r.url)?.clone(), put: async (r, resp) => { loja.set(typeof r === "string" ? r : r.url, resp.clone()); }, delete: async (r) => loja.delete(typeof r === "string" ? r : r.url) }, open: async () => globalThis.caches.default };
}

const DB = d1Simulado(), env = { DB, GOOGLE_CLIENT_ID: "x.apps.googleusercontent.com", ROBO_CHAVE: "r".repeat(40), DONOS: "" };
const ctxExec = { waitUntil: (p) => p?.catch?.(() => {}), passThroughOnException: () => {} };
const ip4 = (i) => `10.${(i >> 16) & 255}.${(i >> 8) & 255}.${i & 255}`;
async function pede(caminho, ip, metodo = "GET", corpo) {
  const t0 = performance.now();
  const r = await worker.fetch(new Request(`https://w.test${caminho}`, { method: metodo, body: corpo === undefined ? undefined : JSON.stringify(corpo), headers: { "cf-connecting-ip": ip, origin: "https://entrelinhasfc.pages.dev", "content-type": "application/json" } }), env, ctxExec);
  await r.arrayBuffer();
  return { s: r.status, ms: performance.now() - t0 };
}
const pct = (l, p) => { const s = l.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * p))] || 0; };
const resumo = (lista) => {
  const st = {}; for (const r of lista) st[r.s] = (st[r.s] || 0) + 1;
  return { n: lista.length, st, p50: Math.round(pct(lista.map((r) => r.ms), 0.5)), p95: Math.round(pct(lista.map((r) => r.ms), 0.95)), p99: Math.round(pct(lista.map((r) => r.ms), 0.99)) };
};
const ROTAS_TORCEDOR = [
  ["/espn/site.api.espn.com/apis/site/v2/sports/soccer/bra.1/scoreboard", "GET"],
  ["/em-alta", "GET"], ["/gols/recentes", "GET"], ["/bolao/ranking", "GET"], ["/status", "GET"],
  ["/visita", "POST", { p: "partida", c: "celular" }],
];

_protecao.reset(); _visitas.reset(); _cotas.reset();
const torcedores = [], ataque = [];
const t0 = performance.now();

await t("3.000 torcedores ao mesmo tempo (ondas de 500): nenhum erro 5xx e nenhum torcedor barrado nas leituras", async () => {
  const N = 3000, ONDA = 500;
  for (let i = 0; i < N; i += ONDA) {
    const lote = [];
    for (let k = i; k < Math.min(N, i + ONDA); k++) for (const [rota, m, corpo] of ROTAS_TORCEDOR) lote.push(pede(rota, ip4(k + 1), m, corpo).then((r) => torcedores.push({ ...r, rota })));
    // os atacantes batem junto com cada onda
    if (i === ONDA) for (let a = 0; a < 20; a++) for (let j = 0; j < 900; j++) lote.push(pede("/em-alta", `203.0.113.${a + 1}`).then((r) => ataque.push(r)));
    if (i === ONDA * 2) for (let a = 0; a < 2; a++) for (let j = 0; j < 900; j++) lote.push(pede("/gols/recentes", `2001:db8:${a}:7::${(j + 1).toString(16)}`).then((r) => ataque.push({ ...r, v6: true })));
    await Promise.all(lote);
  }
  const r = resumo(torcedores);
  const barrados = torcedores.filter((x) => x.s === 429 && x.rota !== "/visita").length;
  const erros5xx = torcedores.filter((x) => x.s >= 500).length;
  console.log(`   torcedores: ${r.n} pedidos · status ${JSON.stringify(r.st)} · p50 ${r.p50} ms · p95 ${r.p95} ms · p99 ${r.p99} ms`);
  assert.equal(erros5xx, 0, `${erros5xx} erros 5xx`);
  assert.equal(barrados, 0, `${barrados} leituras de torcedores barradas com 429`);
});

await t("os atacantes são barrados (429) e as redes IPv6 que trocam de endereço contam como uma origem só", async () => {
  const v4 = ataque.filter((x) => !x.v6), v6 = ataque.filter((x) => x.v6);
  const barr4 = v4.filter((x) => x.s === 429 || x.s === 403).length, barr6 = v6.filter((x) => x.s === 429 || x.s === 403).length;
  console.log(`   ataque IPv4: ${barr4} de ${v4.length} barrados · IPv6 (/64): ${barr6} de ${v6.length} barrados`);
  assert.ok(barr4 / v4.length > 0, "nenhum pedido de ataque IPv4 barrado");
  assert.ok(barr6 > 0, "trocar de endereço na mesma /64 escapou do limite");
  assert.equal(ataque.filter((x) => x.s >= 500).length, 0, "ataque causou erro 5xx");
});

await t("o placar da ESPN sai do cache: a ESPN recebe poucas consultas, não uma por torcedor", async () => {
  console.log(`   consultas que chegaram à ESPN: ${consultasEspn} (para 3.000 torcedores)`);
  assert.ok(consultasEspn <= 30, `${consultasEspn} consultas à ESPN`);
});

await t(`onda de votos maior que o teto por hora (${TETOS.voto.porHora}): o excesso recebe "serviço ocupado" (503 proposital), nada quebra e o resto continua de pé`, async () => {
  _protecao.reset(); _cotas.reset();
  // o jogo não está no banco simulado: os votos dentro do teto respondem 404 (regra de negócio, não erro do servidor)
  const votos = await Promise.all(Array.from({ length: TETOS.voto.porHora + 400 }, (_, i) => pede("/torcida/voto", ip4(50000 + i), "POST", { jogo: "401", tipo: "vencedor", escolha: ["1", "X", "2"][i % 3], dispositivo: `aparelho-${String(i).padStart(12, "0")}` })));
  const st = resumo(votos).st;
  console.log(`   votos: ${JSON.stringify(st)} (503 = teto por hora atingido, de propósito: protege a cota diária do banco)`);
  assert.equal(votos.filter((x) => x.s >= 500 && x.s !== 503).length, 0, "voto causou erro do servidor");
  assert.ok((st[503] || 0) > 0 && (st[503] || 0) <= 400 + 5, `o teto não segurou o excesso (${st[503] || 0} recusados)`);
  const depois = await pede("/em-alta", ip4(99999));
  assert.equal(depois.s, 200, "leitura comum continua de pé depois da onda de votos");
});

const seg = (performance.now() - t0) / 1000, total = torcedores.length + ataque.length;
console.log(`\n${ok} testes de tráfego alto passaram · ${total} pedidos em ${seg.toFixed(1)} s (${Math.round(total / seg)} pedidos/s numa instância, no computador)`);
