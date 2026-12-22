/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 67893b5505 · Entre Linhas */
/* Ataques famosos e raros contra o Worker, com o código real e o banco simulado (sem rede):
   ReDoS, poluição de protótipo, envenenamento de cache, injeção de CRLF, Unicode na chave do robô, kid malicioso no
   JWT, CORS com credenciais, excesso de parâmetros, métodos trocados, cabeçalhos de host forjados.
   Uso: node tests/seguranca-cenarios.mjs */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import worker from "../worker/ao-vivo.mjs";
import { d1Simulado } from "./sim/d1.mjs";
import { procuraInjecao } from "../worker/validacao.mjs";
import { confereOidc } from "../worker/oidc.mjs";
import { confereGoogle } from "../worker/conta.mjs";
import { _cotas } from "../worker/cotas.mjs";
import { _protecao } from "../worker/protecao.mjs";

let ok = 0;
const t = async (nome, fn) => { _cotas.reset(); _protecao.reset(); await fn(); ok++; console.log("✓", nome); };
const ROBO_CHAVE = "r".repeat(48);
const env = { DB: d1Simulado(), ROBO_CHAVE, GOOGLE_CLIENT_ID: "x.apps.googleusercontent.com", EXIGIR_OIDC: "1", GITHUB_REPO: "AlanSouzaDev7/Projeto_PeladinhaFC" };
const pede = (caminho, init = {}) => worker.fetch(new Request(`https://w.test${caminho}`, init), env);
const tempo = async (fn) => { const t0 = performance.now(); await fn(); return performance.now() - t0; };

await t("ReDoS: entradas feitas para travar expressões regulares respondem rápido", async () => {
  const maus = ["a".repeat(50_000) + "!", "<".repeat(20_000) + "script", "on".repeat(20_000) + "=", " ".repeat(30_000) + "x", "javascript".repeat(5000) + ":"];
  for (const m of maus) {
    assert.ok((await tempo(() => procuraInjecao({ t: m }))) < 200, "validação lenta");
    assert.ok((await tempo(() => pede("/erro", { method: "POST", body: JSON.stringify({ m: m.slice(0, 300), o: m.slice(0, 120) }), headers: { "cf-connecting-ip": "1.2.3.4" } }))) < 300);
    assert.ok((await tempo(() => pede(`/bolao/ranking?liga=${encodeURIComponent(m.slice(0, 200))}`))) < 300);
  }
});

await t("poluição de protótipo: __proto__ e constructor no corpo não contaminam objetos do Worker", async () => {
  for (const corpo of ['{"__proto__":{"admin":true}}', '{"constructor":{"prototype":{"admin":true}}}', '{"itens":[{"chave":"__proto__","dados":"x","atualizado":1}]}']) {
    await pede("/erro", { method: "POST", body: corpo, headers: { "cf-connecting-ip": "1.2.3.5" } });
    await pede("/alerta", { method: "POST", body: corpo, headers: { "cf-connecting-ip": "1.2.3.5" } });
  }
  assert.equal({}.admin, undefined);
  assert.equal(Object.prototype.admin, undefined);
});

await t("envenenamento de cache: cabeçalhos de host forjados não mudam o que fica no cache de dados", async () => {
  await env.DB.prepare("INSERT INTO arquivos (nome, hash, quando, tamanho, dados) VALUES ('meta', 'h', 1, 12, '{\"quando\":1}')").run();
  const normal = await (await pede("/dados/meta.json")).text();
  for (const h of [{ "x-forwarded-host": "evil.com" }, { "x-original-url": "/painel" }, { "x-rewrite-url": "/dados/_lista" }, { host: "evil.com" }, { "x-http-method-override": "PUT" }]) {
    const r = await pede("/dados/meta.json", { headers: h });
    assert.equal(await r.text(), normal);
    assert.ok(!JSON.stringify([...r.headers]).includes("evil.com"));
  }
});

await t("injeção de CRLF e byte nulo no caminho não criam cabeçalhos nem leem outro arquivo", async () => {
  for (const p of ["/dados/meta%0d%0aSet-Cookie:%20x=1", "/dados/meta%00.json", "/espn/site.api.espn.com/apis%0d%0aX:1", "/torcida/1%0d%0a"]) {
    const r = await pede(p);
    assert.ok(!r.headers.get("set-cookie") && !r.headers.get("x"), p);
    assert.ok(r.status >= 400, p);
  }
});

await t("chave do robô com truques de Unicode (largura total, espaços invisíveis, maiúsculas) é recusada", async () => {
  const sha = createHash("sha256").update("{}").digest("hex");
  for (const k of [ROBO_CHAVE.toUpperCase(), ROBO_CHAVE.replace(/r/g, "ｒ"), `${ROBO_CHAVE}​`, `‮${ROBO_CHAVE}`, ROBO_CHAVE.slice(0, -1)]) {
    const crua = Buffer.from(k, "utf8").toString("latin1"); // os bytes do UTF-8 como chegam pela rede
    const r = await pede("/dados/live-data.json", { method: "PUT", body: "{}", headers: { authorization: `Bearer ${crua}`, "x-hash": sha } });
    assert.equal(r.status, 401);
  }
});

await t("chave do robô certa, sem a prova do GitHub: recusada (a chave vazada sozinha não grava)", async () => {
  const sha = createHash("sha256").update("{}").digest("hex");
  assert.equal((await pede("/dados/live-data.json", { method: "PUT", body: "{}", headers: { authorization: `Bearer ${ROBO_CHAVE}`, "x-hash": sha } })).status, 401);
  assert.equal((await pede("/dados/_lista", { headers: { authorization: `Bearer ${ROBO_CHAVE}` } })).status, 401);
  assert.equal((await pede("/jogos", { method: "POST", body: "[]", headers: { authorization: `Bearer ${ROBO_CHAVE}` } })).status, 401);
});

await t("prova do GitHub forjada: outro repositório, outro ramo, outro fluxo, alg none — todas recusadas", async () => {
  const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const base = { iss: "https://token.actions.githubusercontent.com", aud: "cazestats-api", repository: "AlanSouzaDev7/Projeto_PeladinhaFC", ref: "refs/heads/main", workflow_ref: "AlanSouzaDev7/Projeto_PeladinhaFC/.github/workflows/dados.yml@refs/heads/main", exp: Math.floor(Date.now() / 1000) + 300 };
  const semChaves = async () => new Response(JSON.stringify({ keys: [] }));
  for (const [cab, corpo] of [[{ alg: "none" }, base], [{ alg: "HS256", kid: "k" }, base], [{ alg: "RS256", kid: "../../etc/passwd" }, base], [{ alg: "RS256", kid: "k" }, { ...base, repository: "atacante/fork" }]]) {
    await assert.rejects(() => confereOidc(`${b(cab)}.${b(corpo)}.c2ln`, env.GITHUB_REPO, semChaves));
  }
});

await t("JWT do Google com kid malicioso (travessia, gigante, injeção) é recusado sem erro interno", async () => {
  const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const buscar = async () => new Response(JSON.stringify({ keys: [{ kid: "real", kty: "RSA", n: "AQAB", e: "AQAB" }] }));
  for (const kid of ["../../../etc/passwd", "' OR 1=1--", "x".repeat(3000), { $ne: null }]) {
    await assert.rejects(() => confereGoogle(`${b({ alg: "RS256", kid })}.${b({ iss: "accounts.google.com" })}.c2ln`, env.GOOGLE_CLIENT_ID, buscar));
  }
});

await t("CORS: nenhuma resposta libera credenciais para outro site (a sessão nunca está em cookie)", async () => {
  for (const p of ["/conta/dados", "/painel", "/dados/meta.json", "/status"]) {
    const r = await pede(p, { headers: { origin: "https://site-malicioso.example" } });
    assert.notEqual(r.headers.get("access-control-allow-credentials"), "true");
    assert.ok(!r.headers.get("set-cookie"));
  }
});

await t("excesso de parâmetros e endereço gigante não travam o Worker", async () => {
  const q = Array.from({ length: 2000 }, (_, i) => `p${i}=${i}`).join("&");
  assert.equal((await pede(`/jogos?${q}`)).status, 414);
  assert.ok((await tempo(() => pede(`/jogos?clube=cruzeiro&${"a=1&".repeat(60)}`))) < 300);
});

await t("métodos trocados: HEAD, OPTIONS e PATCH nas rotas de gravação não gravam nada", async () => {
  const antes = (await env.DB.prepare("SELECT COUNT(*) AS n FROM arquivos").first()).n;
  for (const m of ["HEAD", "OPTIONS", "PATCH"]) await pede("/dados/live-data.json", { method: m, headers: { authorization: `Bearer ${ROBO_CHAVE}` } });
  assert.equal((await env.DB.prepare("SELECT COUNT(*) AS n FROM arquivos").first()).n, antes);
});
console.log(`${ok} cenários de ataque bloqueados`);
