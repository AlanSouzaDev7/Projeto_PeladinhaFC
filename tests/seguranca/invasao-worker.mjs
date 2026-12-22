/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 7e86222d01 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — teste de invasão do Worker (a API de produção), pelas categorias do OWASP Top 10:2025
   Tenta, como um atacante faria: entrar na administração sem ser o dono, forjar o login do Google, gravar dados sem a
   chave do robô, injeção de SQL, travessia de pastas, SSRF pelo repasse da ESPN e pelos avisos, métodos estranhos,
   corpo e endereço gigantes, CORS, e confere que nenhum erro vaza detalhe interno. Pouco tráfego de propósito: não
   tenta derrubar o site de verdade (a carga pesada é testada localmente em tests/protecao.mjs).
   Uso: node tests/seguranca/invasao-worker.mjs   (BASE=https://... para outro endereço)
   ========================================================================== */
const BASE = (process.env.BASE || "https://cazestats-api.alanmartinsdesouza07.workers.dev").replace(/\/$/, "");
const res = [];
const ok = (c, nome, extra = "") => { res.push(!!c); console.log(`${c ? "ok    " : "FALHOU"} · ${nome}${extra ? ` (${extra})` : ""}`); };
const UA = { "user-agent": "CazeStats-pentest/1.0" };
async function req(path, { method = "GET", headers = {}, body } = {}) {
  try {
    const r = await fetch(BASE + path, { method, headers: { ...UA, ...headers }, body, redirect: "manual" });
    const txt = await r.text();
    return { s: r.status, h: Object.fromEntries(r.headers), t: txt };
  } catch (e) { return { s: 0, h: {}, t: String(e) }; }
}
const vazou = (t) => /Traceback|at [\w.]+ \(|D1_ERROR|SQLITE|stack|\.mjs:\d+|TypeError|ReferenceError/i.test(t);
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const recusado = (r) => r.s >= 400 && r.s < 500;

// A01 — controle de acesso: administração, dados do robô, conta
for (const [p, m] of [["/painel", "GET"], ["/painel/desbloquear", "POST"], ["/dados/_lista", "GET"], ["/conta/dados", "GET"], ["/conta", "DELETE"], ["/bolao/eu", "GET"]]) {
  const r = await req(p, { method: m, body: m === "POST" ? "{}" : undefined });
  ok(r.s === 401, `A01 sem login: ${m} ${p} recusado`, String(r.s));
}
for (const tok of ["x".repeat(43), "' OR '1'='1", "Bearer null", "a".repeat(200)]) {
  const r = await req("/painel", { headers: { authorization: `Bearer ${tok}` } });
  ok(r.s === 401, `A01 sessão forjada na administração: ${tok.slice(0, 16)}`, String(r.s));
}
for (const chave of ["", "robo", "x".repeat(64), "' OR 1=1 --"]) {
  const r = await req("/dados/meta", { method: "PUT", headers: { authorization: `Bearer ${chave}`, "x-hash": "0".repeat(64), "content-type": "application/json" }, body: '{"invadido":true}' });
  ok(r.s === 401, `A01 gravar dados do site sem a chave do robô: "${chave.slice(0, 12)}"`, String(r.s));
}
ok((await req("/jogos", { method: "POST", body: "[]" })).s === 401, "A01 gravar jogos sem a chave do robô");

// A07 — login: comprovante do Google forjado
const agora = Math.floor(Date.now() / 1000);
const corpo = { iss: "https://accounts.google.com", aud: "545408326652-m42ttef21gt1oroe8ooaff7p2uv5uoc3.apps.googleusercontent.com", sub: "1", exp: agora + 3600 };
for (const [nome, jwt] of [
  ["alg none", `${b64({ alg: "none", typ: "JWT" })}.${b64(corpo)}.`],
  ["HS256 com a chave pública", `${b64({ alg: "HS256", kid: "x" })}.${b64(corpo)}.${b64("assinatura")}`],
  ["RS256 com assinatura falsa", `${b64({ alg: "RS256", kid: "qualquer" })}.${b64(corpo)}.${b64("falsa")}`],
  ["malformado", "abc.def"],
  ["gigante", "a".repeat(5000)],
]) {
  const r = await req("/conta/entrar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ credential: jwt }) });
  ok(r.s === 401 || r.s === 400 || r.s === 413, `A07 login com comprovante forjado (${nome}) recusado`, String(r.s));
  ok(!/"sessao"/.test(r.t), `A07 nenhuma sessão criada (${nome})`);
}
const troca = await req("/conta/troca", { method: "POST", body: JSON.stringify({ codigo: "a".repeat(32), verificador: "b".repeat(43) }) });
ok(troca.s === 401, "A07 código do app inventado não vira sessão (PKCE)", String(troca.s));

// A05 — injeção (SQL, travessia, cabeçalhos)
for (const p of ["/dados/meta'%20OR%201=1--", "/dados/..%2F..%2Fworker%2Fwrangler", "/dados/%2e%2e/%2e%2e/etc/passwd", "/dados/meta%00.json", "/escalacao/1'%3BDROP%20TABLE%20escalacoes--", "/torcida/1%20OR%201=1"]) {
  const r = await req(p);
  ok(recusado(r) && !vazou(r.t), `A05 injeção no caminho recusada: ${decodeURIComponent(p).slice(0, 40)}`, String(r.s));
}
for (const q of ["clube=cruzeiro'%20OR%20'1'='1", "clube=cruzeiro&limite=99999999", "clube=cruzeiro&temporada=2026)%20UNION%20SELECT%20*%20FROM%20sessoes--", "liga=%27;DELETE%20FROM%20jogos;--"]) {
  const r = await req(`/jogos?${q}`);
  let d = null; try { d = JSON.parse(r.t); } catch { /* */ }
  const linhas = Array.isArray(d) ? d : d?.jogos || [];
  ok(!vazou(r.t) && !JSON.stringify(linhas).includes("token") && linhas.length <= 500, `A05 injeção na consulta de jogos sem efeito: ${decodeURIComponent(q).slice(0, 44)}`, String(r.s));
}
const rk = await req("/bolao/ranking?liga=%27%20OR%201%3D1--&jogos=1%20UNION%20SELECT%20token%20FROM%20sessoes");
ok(!vazou(rk.t) && !/token/.test(rk.t), "A05 injeção no ranking do bolão sem efeito", String(rk.s));

// SSRF — o servidor não busca endereço escolhido pelo atacante
for (const p of ["/espn/evil.com/apis/site/v2/x", "/espn/site.api.espn.com@evil.com/apis/x", "/espn/169.254.169.254/apis/latest/meta-data", "/espn/site.api.espn.com/apis/../../../etc/passwd", "/espn/site.api.espn.com/apis/site/v2/sports/soccer/bra.1/scoreboard?callback=alert(1)"]) {
  const r = await req(p);
  ok(r.s === 400 || r.s === 404, `SSRF pelo repasse da ESPN recusado: ${p.slice(0, 50)}`, String(r.s));
}
for (const endpoint of ["http://169.254.169.254/latest", "https://evil.com/push", "https://fcm.googleapis.com.evil.com/x", "file:///etc/passwd", "https://127.0.0.1/"]) {
  const r = await req("/alerta", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sub: { endpoint, keys: { p256dh: "x", auth: "y" } }, clubes: ["cruzeiro"] }) });
  ok(r.s === 400, `SSRF pelos avisos de gol recusado: ${endpoint}`, String(r.s));
}

// A02 — configuração: métodos, tamanhos, cabeçalhos, erros
for (const m of ["TRACE", "PATCH", "PROPFIND"]) {
  const r = await req("/dados/meta", { method: m });
  ok(r.s >= 400 || r.s === 0, `A02 método ${m} não faz nada`, String(r.s));
}
ok((await req("/status?x=" + "A".repeat(2000))).s === 414, "A02 endereço gigante recusado (414)");
const grande = await req("/conta/dados", { method: "PUT", headers: { "content-type": "application/json" }, body: "x".repeat(900_000) });
ok(grande.s === 413 || grande.s === 401, "A02 corpo de 900 KB recusado", String(grande.s));
const st = await req("/status");
ok(st.h["x-content-type-options"] === "nosniff" && /frame-ancestors 'none'/.test(st.h["content-security-policy"] || "") && st.h["x-frame-options"] === "DENY", "A02 cabeçalhos de segurança nas respostas da API");
ok(!st.h["x-powered-by"], "A02 servidor não revela tecnologia (x-powered-by)");
const lixo = await req("/conta/entrar", { method: "POST", body: "{nao é json" });
ok(lixo.s === 400 && !vazou(lixo.t), "A10 corpo quebrado: erro genérico, sem detalhe interno", String(lixo.s));

// CORS — outro site não lê dados de conta (a sessão vai no cabeçalho Authorization, nunca em cookie)
const cors = await req("/conta/dados", { headers: { origin: "https://site-malicioso.example" } });
ok(!/set-cookie/i.test(JSON.stringify(cors.h)) && cors.s === 401, "CORS: sem cookie de sessão para outro site aproveitar", String(cors.s));

// estabilidade: rajada curta (40 pedidos simultâneos) não derruba nem vaza erro
const rajada = await Promise.all(Array.from({ length: 40 }, () => req("/status")));
ok(rajada.every((r) => r.s === 200 || r.s === 429) && rajada.filter((r) => r.s === 200).length >= 1, "disponibilidade: rajada de 40 pedidos respondida sem erro", rajada.map((r) => r.s).filter((s) => s !== 200).join(",") || "todos 200");

console.log(`\n${res.filter(Boolean).length} de ${res.length} verificações passaram`);
process.exitCode = res.every(Boolean) ? 0 : 1;
