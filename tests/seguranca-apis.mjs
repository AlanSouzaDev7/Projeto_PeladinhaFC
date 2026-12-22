/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura f246025f22 · Entre Linhas */
/* APIs de segurança do Worker: validação dos dados (worker/validacao.mjs) e cotas contra o esgotamento do banco
   (worker/cotas.mjs), testadas com o banco simulado (SQL de verdade, schema real). Sem rede.
   Uso: node tests/seguranca-apis.mjs */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import worker from "../worker/ao-vivo.mjs";
import { validaArquivo, procuraInjecao } from "../worker/validacao.mjs";
import { cotaAnonima, dentroDoTeto, gastaCotaConta, TETOS, ANONIMO_POR_MINUTO, CONTA_LINHAS_DIA, _cotas } from "../worker/cotas.mjs";
import { d1Simulado } from "./sim/d1.mjs";

let ok = 0;
const t = async (nome, fn) => { await fn(); ok++; console.log("✓", nome); };
const sha = (s) => createHash("sha256").update(s).digest("hex");
const ROBO_CHAVE = "k".repeat(40);

// ---------- validação dos dados ----------
await t("dado legítimo passa (com hash certo)", async () => {
  const txt = JSON.stringify({ clube: "Cruzeiro", noticia: "Gabigol marca e Cruzeiro vence por 2 > 1 no Mineirão", url: "https://ge.globo.com/x" });
  assert.equal((await validaArquivo("live-data", txt, sha(txt))).ok, true);
});
await t("x-hash que não confere com o conteúdo é recusado (dado trocado no caminho)", async () => {
  const txt = '{"a":1}';
  assert.equal((await validaArquivo("live-data", txt, sha('{"a":2}'))).ok, false);
});
for (const [nome, valor] of [
  ["<script> num nome de jogador", { jogadores: [{ nome: "Fulano<script>fetch('//x')</script>" }] }],
  ["<img onerror> numa manchete", { manchetes: ["<img src=x onerror=alert(1)>"] }],
  ["javascript: num link", { link: "javascript:alert(document.cookie)" }],
  ["<iframe> escondido fundo no JSON", { a: { b: { c: [{ d: "ok" }, { e: "<iframe src=//evil>" }] } } }],
  ["<svg onload> numa legenda", { legenda: "<svg/onload=alert(1)>" }],
  ["data:text/html", { foto: "data:text/html;base64,PHNjcmlwdD4=" }],
  ["atributo de evento sem tag", { t: "x\" onmouseover=\"alert(1)" }],
  ["chave __proto__ (poluição de protótipo)", JSON.parse('{"__proto__":{"admin":true}}')],
]) {
  await t(`conteúdo malicioso recusado: ${nome}`, async () => {
    const txt = JSON.stringify(valor);
    const r = await validaArquivo("live-data", txt, sha(txt));
    assert.equal(r.ok, false, txt);
  });
}
await t("\\u003cscript (escapado no JSON) também é pego: a checagem é no texto decodificado", async () => {
  const txt = '{"nome":"\\u003cscript\\u003ealert(1)\\u003c/script\\u003e"}';
  assert.equal((await validaArquivo("live-data", txt, sha(txt))).ok, false);
});
await t("bomba de JSON (profundidade enorme) é recusada sem travar", async () => {
  const txt = "[".repeat(5000) + "]".repeat(5000);
  const r = await validaArquivo("live-data", txt, sha(txt));
  assert.equal(r.ok, false);
});
await t("meta.json sem o campo quando é recusado (o site diria 'dados de agora' sem ser)", async () => {
  const txt = '{"x":1}';
  assert.equal((await validaArquivo("meta", txt, sha(txt))).ok, false);
});
await t("texto comum com 'on' e '=' não é falso positivo", async () => {
  assert.equal(procuraInjecao({ t: "Donation = R$ 5; placar 2 = 2; online", p: "Ponte Preta x Botafogo-SP" }), null);
});

// ---------- rota de dados: validação ligada de verdade ----------
const DB = d1Simulado();
const env = { DB, ROBO_CHAVE, GOOGLE_CLIENT_ID: "x.apps.googleusercontent.com" };
const put = (nome, corpo, hash = sha(corpo)) => worker.fetch(new Request(`https://w.test/dados/${nome}.json`, { method: "PUT", body: corpo, headers: { authorization: `Bearer ${ROBO_CHAVE}`, "x-hash": hash, "cf-connecting-ip": "1.1.1.1" } }), env);
await t("robô com a chave grava dado limpo", async () => { assert.equal((await put("live-data", '{"ok":1}')).status, 200); });
await t("robô com a chave NÃO grava dado com código malicioso (chave vazada ou fonte envenenada)", async () => {
  const r = await put("live-data", JSON.stringify({ manchete: "<script>roubaSessao()</script>" }));
  assert.equal(r.status, 422);
  const g = await (await worker.fetch(new Request("https://w.test/dados/live-data.json"), env)).text();
  assert.equal(g, '{"ok":1}', "o banco continua com o dado limpo");
});
await t("robô com a chave NÃO grava com x-hash falso", async () => { assert.equal((await put("live-data", '{"ok":2}', sha("outro"))).status, 400); });

// ---------- rota de escalação desativada ----------
await t("rota de escalação compartilhada desativada (410), gravar e ler", async () => {
  assert.equal((await worker.fetch(new Request("https://w.test/escalacao", { method: "POST", body: "{}" }), env)).status, 410);
  assert.equal((await worker.fetch(new Request("https://w.test/escalacao/abcdefgh"), env)).status, 410);
});

// ---------- login: resposta genérica ----------
await t("login recusado responde sempre a mesma mensagem (não ensina o atacante)", async () => {
  const r1 = await (await worker.fetch(new Request("https://w.test/conta/entrar", { method: "POST", body: JSON.stringify({ credential: "a.b.c" }) }), env)).json();
  const r2 = await (await worker.fetch(new Request("https://w.test/conta/entrar", { method: "POST", body: JSON.stringify({ credential: "x" }) }), env)).json();
  assert.equal(r1.erro, r2.erro);
  assert.doesNotMatch(r1.erro, /assinatura|emissor|algoritmo|kid|malformado/i);
});

// ---------- cotas ----------
await t(`rotas sem login: no máximo ${ANONIMO_POR_MINUTO} por minuto por origem`, async () => {
  _cotas.reset();
  const e2 = { DB: d1Simulado() };
  const r = [];
  for (let i = 0; i < ANONIMO_POR_MINUTO + 5; i++) r.push((await cotaAnonima(e2, "erro", "abcdef0123")).ok);
  assert.equal(r.filter(Boolean).length, ANONIMO_POR_MINUTO);
  assert.equal((await cotaAnonima(e2, "erro", "outraorig1")).ok, true, "outra origem continua podendo");
});
await t("teto global por hora: muitas origens juntas não passam do teto (botnet)", async () => {
  _cotas.reset();
  const e2 = { DB: d1Simulado() };
  let aceitos = 0;
  for (let i = 0; i < TETOS.erro.porHora + 50; i++) aceitos += (await dentroDoTeto(e2, "erro")) ? 1 : 0;
  assert.equal(aceitos, TETOS.erro.porHora);
});
await t("teto global lê o banco no máximo 1 vez por minuto por instância (não vira ataque à cota de leitura)", async () => {
  _cotas.reset();
  let leituras = 0;
  const real = d1Simulado();
  const e2 = { DB: { prepare: (sql) => { if (/COUNT|SUM/.test(sql)) leituras++; return real.prepare(sql); } } };
  for (let i = 0; i < 100; i++) await dentroDoTeto(e2, "voto");
  assert.equal(leituras, 1);
});
await t("orçamento diário por conta: uma conta sozinha não esgota o banco", async () => {
  const e2 = { DB: d1Simulado() };
  await e2.DB.prepare("INSERT INTO usuarios (id, criado, visto) VALUES ('u1', 1, 1)").run();
  assert.equal(await gastaCotaConta(e2, "u1", CONTA_LINHAS_DIA - 1), true);
  assert.equal(await gastaCotaConta(e2, "u1", 1), true);
  assert.equal(await gastaCotaConta(e2, "u1", 1), false, "passou do orçamento");
  assert.equal(await gastaCotaConta(e2, "u1", 1, Date.now() + 864e5), true, "no dia seguinte o orçamento volta");
});
await t("rota /erro acima do teto some em silêncio (204) e não grava", async () => {
  _cotas.reset();
  const e2 = { DB: d1Simulado() };
  const manda = () => worker.fetch(new Request("https://w.test/erro", { method: "POST", body: JSON.stringify({ m: "erro de teste", o: "x.js" }), headers: { "cf-connecting-ip": "9.9.9.9" } }), e2);
  for (let i = 0; i < ANONIMO_POR_MINUTO; i++) await manda();
  const r = await manda();
  assert.equal(r.status, 204);
  const { n } = await e2.DB.prepare("SELECT COUNT(*) AS n FROM erros").first();
  assert.equal(n, ANONIMO_POR_MINUTO);
});
console.log(`${ok} testes das APIs de segurança passaram`);
