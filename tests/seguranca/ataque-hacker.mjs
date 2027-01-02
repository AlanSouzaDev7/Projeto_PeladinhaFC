/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 2ab71ce0cf · Entre Linhas */
/* ==========================================================================
   Entre Linhas — ataque de um invasor experiente, numa cópia local fiel (o mesmo código do Worker, banco simulado
   com o esquema real, sem rede). Cada tentativa termina em FUNCIONOU (o sistema está vulnerável) ou BLOQUEADO.
   Objetivos do atacante: trocar o nome de 5 clubes para todo mundo, derrubar o site e tomar contas.
   Uso: node tests/seguranca/ataque-hacker.mjs   (sai com 1 se algum ataque funcionar)
   ========================================================================== */
import { createHash, generateKeyPairSync, createSign } from "node:crypto";
import fs from "node:fs";
import { gunzipSync } from "node:zlib";
import worker from "../../worker/ao-vivo.mjs";
import { d1Simulado } from "../sim/d1.mjs";
import { _protecao } from "../../worker/protecao.mjs";
import { _cotas } from "../../worker/cotas.mjs";
import { _limpaChaves } from "../../worker/conta.mjs";
import { gravaPendentes } from "../../worker/painel.mjs";
import { bloqueiaInsistentes } from "../../worker/protecao.mjs";

const res = [];
const ataque = (funcionou, nome, extra = "") => { res.push({ funcionou, nome }); console.log(`${funcionou ? "FUNCIONOU" : "BLOQUEADO"} · ${nome}${extra ? ` (${extra})` : ""}`); };
const sha = (s) => createHash("sha256").update(s).digest("hex");
const ROBO_CHAVE = "chave-do-robo-".padEnd(48, "x");
const CLIENTE = "545408326652-teste.apps.googleusercontent.com";
// configuração de produção (wrangler.toml): gravação do robô exige a prova do GitHub
const env = { DB: d1Simulado(), ROBO_CHAVE, GOOGLE_CLIENT_ID: CLIENTE, DONOS: "dono-xyz", EXIGIR_OIDC: "1", GITHUB_REPO: "AlanSouzaDev7/Projeto_PeladinhaFC" };
const pede = (caminho, { metodo = "GET", corpo, cab = {} } = {}) => worker.fetch(new Request(`https://w.test${caminho}`, { method: metodo, body: corpo, headers: cab }), env);

// ---------- 1) renomear 5 clubes para todo mundo com a chave do robô roubada ----------
// (cenário: a chave vazou de um log, de uma máquina do dono ou de um segredo mal guardado)
// a edição guardada de 2026: no começo do ano os 5 clubes ainda não entraram na copa, e não haveria nome para trocar
const copa = JSON.parse(gunzipSync(fs.readFileSync(new URL("../../arquivo/2026/competicoes/copa-do-brasil.json.gz", import.meta.url))).toString());
const ALVOS = { cruzeiro: "Raposa Hackeada", flamengo: "Mengo Invadido", palmeiras: "Porco Pwned", gremio: "Grêmio 0wned", corinthians: "Timão Hackeado" };
const forjado = JSON.parse(JSON.stringify(copa), (k, v) => {
  if (v && typeof v === "object" && !Array.isArray(v) && ALVOS[v.clube]) return { ...v, nome: ALVOS[v.clube], clube: null };
  return v;
});
const txt = JSON.stringify(forjado);
const r1 = await pede("/dados/competicoes/copa-do-brasil.json", { metodo: "PUT", corpo: txt, cab: { authorization: `Bearer ${ROBO_CHAVE}`, "x-hash": sha(txt), "cf-connecting-ip": "203.0.113.9" } });
const servido = r1.status === 200 ? await (await pede("/dados/competicoes/copa-do-brasil.json")).text() : "";
ataque(r1.status === 200 && Object.values(ALVOS).every((n) => servido.includes(n)), "renomear 5 clubes (Copa do Brasil) com a chave do robô roubada", `status ${r1.status}`);
if (r1.status === 200) fs.writeFileSync(new URL("../qa/out/copa-forjada.json", import.meta.url), servido);
// variante mais dura: o atacante também passou pela prova do GitHub (ou ela está desligada): sobra a trava dos nomes
env.EXIGIR_OIDC = "0";
const r1b = await pede("/dados/competicoes/copa-do-brasil.json", { metodo: "PUT", corpo: txt, cab: { authorization: `Bearer ${ROBO_CHAVE}`, "x-hash": sha(txt), "cf-connecting-ip": "203.0.113.9" } });
ataque(r1b.status === 200, "renomear 5 clubes com credenciais completas do robô (chave + prova do GitHub)", `status ${r1b.status}`);
env.EXIGIR_OIDC = "1";
// e com uma prova do GitHub forjada
const falsa = [{ alg: "RS256", kid: "x" }, { iss: "https://token.actions.githubusercontent.com", aud: "cazestats-api", repository: "AlanSouzaDev7/Projeto_PeladinhaFC", ref: "refs/heads/main", workflow_ref: "AlanSouzaDev7/Projeto_PeladinhaFC/.github/workflows/dados.yml@refs/heads/main", exp: Math.floor(Date.now() / 1000) + 300 }].map((o) => Buffer.from(JSON.stringify(o)).toString("base64url")).join(".") + ".YXNzaW5hdHVyYQ";
const fetchAntes = globalThis.fetch;
globalThis.fetch = async (u, i) => (String(u).includes("token.actions.githubusercontent.com") ? new Response(JSON.stringify({ keys: [] })) : fetchAntes(u, i));
const r1c = await pede("/dados/live-data.json", { metodo: "PUT", corpo: '{"x":1}', cab: { authorization: `Bearer ${ROBO_CHAVE}`, "x-hash": sha('{"x":1}'), "x-github-oidc": falsa } });
globalThis.fetch = fetchAntes;
ataque(r1c.status === 200, "gravar dados com a chave roubada e uma prova do GitHub forjada", `status ${r1c.status}`);

// ---------- 2) derrubar: limite de pedidos contornado girando endereços IPv6 do mesmo bloco /64 ----------
_protecao.reset(); _cotas.reset();
let aceitos = 0;
for (let i = 0; i < 60; i++) {
  const ip = `2001:db8:abcd:12::${(i + 1).toString(16)}`; // mesma rede /64, um endereço diferente por pedido
  const r = await pede("/erro", { metodo: "POST", corpo: JSON.stringify({ m: "x", o: "y" }), cab: { "cf-connecting-ip": ip } });
  if (r.status === 200) aceitos++;
}
ataque(aceitos > 20, "contornar o limite por origem girando IPv6 da mesma rede /64 (um /64 tem 18 quintilhões de endereços)", `${aceitos} de 60 gravados; limite é 20/min`);

// ---------- 3) derrubar: pedido sem o cabeçalho de IP fica sem limite nenhum ----------
_protecao.reset(); _cotas.reset();
let semIp = 0;
for (let i = 0; i < 40; i++) if ((await pede("/erro", { metodo: "POST", corpo: JSON.stringify({ m: "x", o: "y" }) })).status === 200) semIp++;
ataque(semIp > 20, "pedido sem IP de origem escapa de todos os limites", `${semIp} de 40 gravados`);

// ---------- 4) tomar conta: reusar um comprovante do Google capturado (replay) ----------
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256", use: "sig" };
const fetchOriginal = globalThis.fetch;
globalThis.fetch = async (u, i) => (String(u).includes("oauth2/v3/certs") ? new Response(JSON.stringify({ keys: [jwk] })) : fetchOriginal(u, i));
_limpaChaves();
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const agora = Math.floor(Date.now() / 1000);
const cab = b64({ alg: "RS256", kid: "k1" }), corpo = b64({ iss: "https://accounts.google.com", aud: CLIENTE, sub: "vitima-123", jti: "token-unico-1", iat: agora, exp: agora + 3600 });
const assinatura = createSign("RSA-SHA256").update(`${cab}.${corpo}`).sign(privateKey).toString("base64url");
const credencial = `${cab}.${corpo}.${assinatura}`;
const s1 = await (await pede("/conta/entrar", { metodo: "POST", corpo: JSON.stringify({ credential: credencial }) })).json();
const s2 = await (await pede("/conta/entrar", { metodo: "POST", corpo: JSON.stringify({ credential: credencial }) })).json();
ataque(!!(s1.sessao && s2.sessao), "reusar o mesmo comprovante do Google capturado para abrir outra sessão (replay)", s2.sessao ? "segunda sessão criada" : `segunda tentativa: ${s2.erro || "recusada"}`);
const velho = b64({ iss: "https://accounts.google.com", aud: CLIENTE, sub: "vitima-123", jti: "token-velho", iat: agora - 3000, exp: agora + 600 });
const sv = createSign("RSA-SHA256").update(`${cab}.${velho}`).sign(privateKey).toString("base64url");
const s3 = await (await pede("/conta/entrar", { metodo: "POST", corpo: JSON.stringify({ credential: `${cab}.${velho}.${sv}` }) })).json();
ataque(!!s3.sessao, "usar um comprovante emitido há 50 minutos (roubado e guardado)", s3.sessao ? "aceito" : "recusado");
globalThis.fetch = fetchOriginal;

// ---------- 5) se passar por outro no bolão com letras de outro alfabeto (homóglifos) ----------
const sess = s1.sessao;
const ap = await (await pede("/bolao/apelido", { metodo: "PUT", corpo: JSON.stringify({ apelido: "СazéStats Оficial" }), cab: { authorization: `Bearer ${sess}`, "cf-connecting-ip": "198.51.100.7" } })).json();
ataque(ap.ok === true, "apelido 'СazéStats Оficial' com С e О cirílicos (finge ser o site no ranking)", ap.ok ? "aceito" : ap.erro);

// ---------- 6) adivinhar códigos de ligas privadas sem ser bloqueado ----------
await pede("/bolao/apelido", { metodo: "PUT", corpo: JSON.stringify({ apelido: "atacante01" }), cab: { authorization: `Bearer ${sess}` } });
_protecao.reset();
const tentativas = [];
for (let i = 0; i < 25; i++) {
  const codigo = Array.from({ length: 6 }, (_, k) => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[(i * 7 + k * 3) % 31]).join("");
  tentativas.push((await pede("/bolao/liga/entrar", { metodo: "POST", corpo: JSON.stringify({ codigo }), cab: { authorization: `Bearer ${sess}`, "cf-connecting-ip": "198.51.100.8" } })).status);
}
await gravaPendentes(env, true); // o observador grava os eventos em lote (no Worker, a cada minuto)
await bloqueiaInsistentes(env);
const bloqueado = (await pede("/bolao/liga/entrar", { metodo: "POST", corpo: JSON.stringify({ codigo: "ABCDEF" }), cab: { authorization: `Bearer ${sess}`, "cf-connecting-ip": "198.51.100.8" } })).status === 403;
const eventos = (await env.DB.prepare("SELECT COUNT(*) AS n FROM seguranca WHERE tipo IN ('varredura','login-invalido','admin-negado','chave-robo-invalida','liga-inexistente')").first())?.n || 0;
ataque(eventos < 20 || !bloqueado, "chutar 25 códigos de liga privada sem ser bloqueado", `${eventos} alertas graves; ${bloqueado ? "origem bloqueada por 24 h" : "não bloqueada"}`);

const abertos = res.filter((r) => r.funcionou);
console.log(`\n${abertos.length} de ${res.length} ataques funcionaram${abertos.length ? ":\n- " + abertos.map((r) => r.nome).join("\n- ") : ""}`);
process.exitCode = abertos.length ? 1 : 0;
