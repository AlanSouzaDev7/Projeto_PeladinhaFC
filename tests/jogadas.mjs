/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 95c949b7f2 · Entre Linhas */
/* Jogadas descritas no Bora pro jogo: o motor (js/jogadas.js, num navegador de mentira) e o banco (worker/jogadas.mjs,
   D1 simulado). Uso: node tests/jogadas.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import worker from "../worker/ao-vivo.mjs";
import { guardaJogada, leJogada, planoValido, limpaJogadas } from "../worker/jogadas.mjs";
import { d1Simulado } from "./sim/d1.mjs";

let ok = 0;
const t = async (nome, fn) => { await fn(); ok++; console.log("✓", nome); };

/* ---------- motor ---------- */
const janela = { SEG: { esc: (x) => String(x) }, matchMedia: () => ({ matches: false }), PLACAR_CONFIG: {} };
vm.runInNewContext(fs.readFileSync(new URL("../js/jogadas.js", import.meta.url), "utf8"), { window: janela, crypto: globalThis.crypto, TextEncoder });
const J = janela.JOGADAS;
// 4-2-3-1 do Flamengo e 3-4-2-1 do Palmeiras, como o campinho entrega (role, grupo, lateral, prof. sem e com a bola)
const F4231 = [["GOL", "G", 50, 4, 4], ["LD", "D", 86, 22, 40], ["ZAG", "D", 62, 18, 30], ["ZAG", "D", 38, 18, 30], ["LE", "D", 14, 22, 40], ["VOL", "M", 35, 28, 44], ["VOL", "M", 65, 28, 44], ["PE", "F", 14, 40, 76], ["MEI", "M", 50, 40, 72], ["PD", "F", 86, 40, 76], ["CA", "F", 50, 46, 88]];
const F3421 = [["GOL", "G", 50, 4, 4], ["ZAG", "D", 72, 18, 28], ["ZAG", "D", 50, 16, 26], ["ZAG", "D", 28, 18, 28], ["ALD", "D", 88, 30, 62], ["VOL", "M", 60, 30, 46], ["VOL", "M", 40, 30, 46], ["ALE", "D", 12, 30, 62], ["MEI", "M", 64, 42, 72], ["MEI", "M", 36, 42, 72], ["CA", "F", 50, 46, 86]];
const fla = ["Rossi", "Varela", "Léo Ortiz", "Danilo", "Alex Sandro", "Evertton", "Jorginho", "Samuel Lino", "Giorgian de Arrascaeta", "Luiz Araújo", "Pedro"];
const pal = ["Weverton", "Gómez", "Murilo", "Bruno Fuchs", "Giay", "Aníbal Moreno", "Evangelista", "Piquerez", "Ramón Sosa", "Maurício", "Flaco López"];
const forma = (F, nomes) => F.map(([role, g, l, dd, da], i) => ({ role, g, l, dd, da, p: { name: nomes[i] } }));
const ctx = { a: "flamengo", b: "palmeiras", A: { name: "Flamengo", short: "Flamengo", abbr: "FLA" }, B: { name: "Palmeiras", short: "Palmeiras", abbr: "PAL" }, sa: forma(F4231, fla), sb: forma(F3421, pal), fa: "4-2-3-1", fb: "3-4-2-1" };
const PEDIDO = "Quero simular um ataque do Flamengo com Samuel Lino e Arrascaeta atacando pelas beiradas e o Pedro infiltrando entre os dois zagueiros para ocasionar confusão no sistema defensivo e abrir espaço para um dos volantes dar um chute de fora da grande área, ocasionando em uma finalização. Em caso de falha, o contra-ataque do Palmeiras.";

await t("entende o pedido do dono: quem ataca, quem abre, quem infiltra, quem chuta e o contra-ataque", () => {
  const p = J.interpreta(PEDIDO, ctx);
  assert.equal(p.lado, "a", "o contra-ataque do Palmeiras não pode virar o ataque principal");
  assert.deepEqual([...p.abertos].sort(), [7, 8], "Samuel Lino e Arrascaeta pelas beiradas");
  assert.equal(p.infiltrador, 10, "Pedro infiltra");
  assert.ok([5, 6].includes(p.chutador), "um volante chuta de fora");
  assert.ok(p.a.largos && p.a.infiltra && p.a.longe && p.contra);
});
await t("o plano é só código: nada do texto vai para o banco", () => {
  const p = J.interpreta(PEDIDO, ctx), s = JSON.stringify(p);
  assert.ok(!/Lino|Pedro|Flamengo|beirada/i.test(s), s);
  assert.deepEqual(planoValido(JSON.parse(s)), JSON.parse(s));
});
await t("roteiro: o volante chuta de fora da área, falha e o Palmeiras sai pela brecha", async () => {
  const p = J.interpreta(PEDIDO, ctx), k = await J.chaveDe(PEDIDO, ctx), r = J.roteiro(p, ctx, k);
  assert.match(k, /^[0-9a-f]{32}$/);
  assert.notEqual(r.resultado, "gol", "quem pede o contra-ataque quer ver a falha");
  assert.ok(r.brecha && ["esquerdo", "central", "direito"].includes(r.brecha.lado));
  const texto = r.falas.map((f) => f[1]).join(" ");
  assert.match(texto, /Samuel Lino e Arrascaeta abrem o campo/);
  assert.match(texto, /Pedro infiltra entre os zagueiros/);
  assert.match(texto, /bomba de fora da área/);
  assert.match(texto, /A bola é do Palmeiras/);
  assert.ok(!/só 0|ficaram só 1 /.test(texto), "concordância");
  // tempo andando para a frente e posições dentro do campo
  for (const kf of [...Object.values(r.fichas), r.bola]) kf.forEach((q, i) => { assert.ok(i === 0 || q[0] >= kf[i - 1][0]); assert.ok(q[1] >= 0 && q[1] <= 100 && q[2] >= 0 && q[2] <= 100); });
  // a mesma chave dá sempre a mesma jogada (o banco pode reaproveitar)
  assert.deepEqual(J.roteiro(p, ctx, k), r);
});
await t("pedido vago e pedido do outro time", () => {
  assert.equal(J.interpreta("faz uma jogada bonita aí", ctx).a.tabela, true);
  assert.equal(J.interpreta("ataque do Palmeiras com cruzamento e cabeçada", ctx).lado, "b");
});

/* ---------- banco ---------- */
const DB = d1Simulado(), env = { DB }, chave = "ab".repeat(16), plano = J.interpreta(PEDIDO, ctx);
await t("guarda, lê e soma quem pediu igual", async () => {
  assert.equal((await guardaJogada(env, chave, JSON.stringify({ a: "flamengo", b: "palmeiras", plano }))).status, 200);
  assert.equal((await guardaJogada(env, chave, JSON.stringify({ a: "flamengo", b: "palmeiras", plano }))).status, 200);
  const r = await leJogada(env, chave);
  assert.equal(r.n, 2);
  assert.deepEqual(r.plano, JSON.parse(JSON.stringify(planoValido(plano))));
  assert.equal((await leJogada(env, "cd".repeat(16))).status, 404);
});
await t("recusa texto, campo estranho, chave ou clube fora do padrão", async () => {
  const ruim = [{ ...plano, lado: "c" }, { ...plano, cit: ["<script>"] }, { ...plano, cit: [11] }, { ...plano, pede: "golaço" }, { ...plano, a: { ...plano.a, xss: true } },
    { ...plano, a: { ...plano.a, largos: "sim" } }, { ...plano, abertos: [1, 2, 3] }, { ...plano, contra: 1 }, { ...plano, v: 0 }];
  for (const p of ruim) assert.equal((await guardaJogada(env, chave, JSON.stringify({ a: "flamengo", b: "palmeiras", plano: p }))).status, 400, JSON.stringify(p).slice(0, 80));
  assert.equal((await guardaJogada(env, "x".repeat(32), JSON.stringify({ a: "flamengo", b: "palmeiras", plano }))).status, 400);
  assert.equal((await guardaJogada(env, chave, JSON.stringify({ a: "<b>", b: "palmeiras", plano }))).status, 400);
  assert.equal((await guardaJogada(env, chave, JSON.stringify({ a: "flamengo", b: "flamengo", plano }))).status, 400);
  assert.equal((await guardaJogada(env, chave, "{")).status, 400);
  // campo a mais no plano não entra no banco
  await guardaJogada(env, "ef".repeat(16), JSON.stringify({ a: "flamengo", b: "palmeiras", plano: { ...plano, texto: "ofensa" } }));
  assert.ok(!JSON.stringify(DB._db.prepare("SELECT * FROM jogadas").all()).includes("ofensa"));
});
await t("rotas do Worker: GET e POST", async () => {
  const pede = (m, c, corpo) => worker.fetch(new Request(`https://api.teste/jogadas/${c}`, { method: m, body: corpo, headers: corpo ? { "content-type": "text/plain" } : {} }), env, { waitUntil() {} });
  assert.equal((await pede("POST", "12".repeat(16), JSON.stringify({ a: "flamengo", b: "palmeiras", plano }))).status, 200);
  const g = await pede("GET", "12".repeat(16));
  assert.equal(g.status, 200);
  assert.equal((await g.json()).plano.lado, "a");
  assert.equal((await pede("GET", "zz".repeat(16))).status, 404);
});
await t("limpeza: pedida uma vez só e esquecida sai; a popular fica", async () => {
  const antes = DB._db.prepare("SELECT COUNT(*) AS n FROM jogadas").get().n;
  await limpaJogadas(env, Date.now() + 200 * 864e5);
  const depois = DB._db.prepare("SELECT chave FROM jogadas").all().map((x) => x.chave);
  assert.ok(antes > depois.length && depois.includes(chave));
});
console.log(`\n${ok} testes passaram`);
