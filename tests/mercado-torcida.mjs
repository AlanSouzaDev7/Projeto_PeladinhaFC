/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura bd0668200e · Entre Linhas */
/* Mercado da torcida sem rede: banco D1 simulado. Uso: node tests/mercado-torcida.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import worker from "../worker/ao-vivo.mjs";
import { guardaElenco, rankingJanela, limpaJanela, VALE } from "../worker/mercado-torcida.mjs";
import { d1Simulado } from "./sim/d1.mjs";

let ok = 0;
const t = async (nome, fn) => { await fn(); ok++; console.log("✓", nome); };
const DB = d1Simulado(), env = { DB }, agora = Date.now();
const ap = (n) => `aparelho-${String(n).padStart(12, "0")}`;
const base = { clube: "flamengo", modo: "real", formacao: "4-3-3", chegadas: ["100", "tm-5"], saidas: ["7"], dispositivo: ap(1) };
const manda = (x, quando = agora) => guardaElenco(env, JSON.stringify({ ...base, ...x }), "1.1.1.1", quando);
const linhas = () => DB._db.prepare("SELECT * FROM janela_elencos").all();

await t("guarda o elenco; o mesmo aparelho no mesmo clube troca, não soma", async () => {
  assert.equal((await manda({})).status, 200);
  assert.equal((await manda({ chegadas: ["100"], formacao: "4-4-2" })).status, 200);
  assert.equal(linhas().length, 1);
  assert.equal(linhas()[0].chegadas, '["100"]');
});
await t("nada pessoal no banco: nem o código do aparelho, nem o IP, nem coluna de conexão", async () => {
  assert.ok(!/aparelho-0|1\.1\.1\.1/.test(JSON.stringify(linhas())));
  assert.deepEqual(Object.keys(linhas()[0]).sort(), ["aparelho", "chegadas", "clube", "formacao", "modo", "quando", "saidas"]);
});
await t("ranking do clube e geral", async () => {
  await manda({ dispositivo: ap(2), chegadas: ["100", "200"], modo: "manager" });
  await manda({ dispositivo: ap(3), clube: "palmeiras", chegadas: ["100"], saidas: [] });
  const f = await rankingJanela(env, "flamengo"), g = await rankingJanela(env);
  assert.deepEqual(f.chegadas.map((x) => [x.id, x.n]), [["100", 2], ["200", 1]]);
  assert.deepEqual([f.total, f.modos, f.saidas.map((x) => x.n)], [2, { real: 1, manager: 1 }, [2]]);
  assert.equal(g.total, 3);
  assert.deepEqual(g.chegadas[0], Object.assign(Object.create(null), { id: "100", clube: "flamengo", n: 2 }));
  assert.deepEqual(g.clubes.map((x) => [x.clube, x.n]), [["flamengo", 2], ["palmeiras", 1]]);
});
await t("recusa o que não é elenco: clube, modo, formação, texto no lugar de código, lista grande ou vazia", async () => {
  for (const x of [{ clube: "clube-inventado" }, { modo: "x" }, { formacao: "<b>" }, { chegadas: ["<script>"] }, { chegadas: [100] }, { chegadas: "100" }, { chegadas: [], saidas: [] }, { dispositivo: "x" },
    { chegadas: Array.from({ length: 31 }, (_, i) => String(i)) }, { saidas: Array.from({ length: 61 }, (_, i) => String(i)) }]) assert.equal((await manda(x)).status, 400, JSON.stringify(x).slice(0, 60));
  assert.equal((await guardaElenco(env, "{", "1.1.1.1")).status, 400);
  assert.equal(linhas().length, 3);
  // clube das ligas de fora (worker/clubes-ligas.mjs) é aceito, como os da Série A
  assert.equal((await manda({ clube: "real-madrid" })).status, 200);
});
await t("jogador repetido na mesma lista conta uma vez", async () => {
  await manda({ dispositivo: ap(4), clube: "santos", chegadas: ["9", "9", "9"] });
  assert.equal((await rankingJanela(env, "santos")).chegadas[0].n, 1);
});
await t("rotas: grava, lê, 404 em clube de fora, 413 em pedido enorme", async () => {
  const chama = (p, o) => worker.fetch(new Request(`https://w.test${p}`, o), env);
  assert.equal((await chama("/janela/elenco", { method: "POST", body: JSON.stringify({ ...base, dispositivo: ap(5) }) })).status, 200);
  assert.equal((await (await chama("/janela/flamengo")).json()).total, 3);
  assert.equal((await chama("/janela")).status, 200);
  assert.equal((await chama("/janela/clube-inventado")).status, 404);
  assert.equal((await chama("/janela/elenco", { method: "POST", headers: { "content-length": "9000" }, body: "x".repeat(9000) })).status, 413);
});
await t("no máximo 8 aparelhos por conexão por dia, contados só no cache da borda", async () => {
  const m = new Map();
  globalThis.caches = { default: { match: async (k) => m.get(k)?.clone(), put: async (k, r) => { m.set(k, r); }, delete: async (k) => m.delete(k) } };
  for (let i = 20; i < 28; i++) assert.equal((await guardaElenco(env, JSON.stringify({ ...base, dispositivo: ap(i) }), "9.9.9.9")).status, 200);
  assert.equal((await guardaElenco(env, JSON.stringify({ ...base, dispositivo: ap(99) }), "9.9.9.9")).status, 429);
  assert.equal((await guardaElenco(env, JSON.stringify({ ...base, dispositivo: ap(20) }), "9.9.9.9")).status, 200); // trocar o próprio continua valendo
  assert.ok(![...m.keys()].join().includes("9.9.9.9"));
  delete globalThis.caches;
});
await t("elenco antigo sai do ranking e do banco", async () => {
  await manda({ dispositivo: ap(50), clube: "bahia" }, agora - VALE - 1000);
  assert.equal((await rankingJanela(env, "bahia")).total, 0);
  await limpaJanela(env);
  assert.equal(linhas().filter((x) => x.clube === "bahia").length, 0);
});
await t("todo clube que tem Janela é aceito: liga nova não entra sem o Mercado da torcida", async () => {
  const pasta = new URL("../dados/mercado/", import.meta.url);
  const clubes = fs.readdirSync(pasta).filter((f) => /^[a-z-]+\.json$/.test(f)).filter((f) => JSON.parse(fs.readFileSync(new URL(f, pasta), "utf8")).elenco).map((f) => f.replace(".json", ""));
  assert.ok(clubes.length >= 24);
  for (const clube of clubes) assert.equal((await rankingJanela(env, clube)).status, 200, `${clube}: falta em CLUBE_POR_ESPN (worker/alertas.mjs)`);
});
await t("migração igual ao esquema", () => {
  const sql = (a) => /CREATE TABLE IF NOT EXISTS janela_elencos[^]*?janela_elencos \(quando\);/.exec(fs.readFileSync(new URL(a, import.meta.url), "utf8").replace(/\r/g, ""))[0];
  assert.equal(sql("../worker/migracoes/013-janela-da-torcida.sql"), sql("../worker/schema.sql"));
});
console.log(`\n${ok} testes do Mercado da torcida passaram`);
