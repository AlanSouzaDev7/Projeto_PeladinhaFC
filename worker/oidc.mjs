/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 297324e2f8 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — prova de que quem grava os dados é o robô deste repositório, rodando no GitHub (OIDC)
   A chave do robô (ROBO_CHAVE) é um segredo que dura para sempre: se vazar (um log, uma máquina, um descuido), quem
   a tiver consegue gravar dados no site, como trocar o nome de clubes. Por isso a gravação pede uma SEGUNDA prova,
   que não pode ser roubada de antemão: um token OIDC que o próprio GitHub emite na hora, só para um fluxo do
   repositório AlanSouzaDev7/Projeto_PeladinhaFC rodando no ramo main, válido por poucos minutos e assinado pelo GitHub.
   O Worker confere: assinatura RS256 com as chaves públicas do GitHub, emissor, público ("cazestats-api"), validade,
   repositório, ramo e qual fluxo (dados.yml ou historico.yml, os únicos que gravam no banco).
   Com EXIGIR_OIDC = "1" (wrangler.toml), sem a prova não grava. Cabeçalho: x-github-oidc: <token>.
   ========================================================================== */
const JWKS_URL = "https://token.actions.githubusercontent.com/.well-known/jwks";
const EMISSOR = "https://token.actions.githubusercontent.com";
export const PUBLICO = "cazestats-api";
const FLUXOS = new Set(["dados.yml", "historico.yml"]); // só os fluxos que gravam no banco

const deB64url = (s) => Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/") + "===".slice((String(s).length + 3) % 4)), (c) => c.charCodeAt(0));
let jwks = null;
export const _limpaJwks = () => { jwks = null; };

async function chaves(buscar) {
  if (jwks && jwks.ate > Date.now()) return jwks.keys;
  const r = await buscar(JWKS_URL, { cf: { cacheTtl: 3600 } });
  if (!r.ok) throw new Error(`chaves do GitHub: HTTP ${r.status}`);
  jwks = { keys: (await r.json()).keys || [], ate: Date.now() + 3600e3 };
  return jwks.keys;
}

/* confere o token; devolve as declarações ou lança o motivo */
export async function confereOidc(token, repo, buscar = fetch, agora = Date.now()) {
  const p = String(token || "").split(".");
  if (p.length !== 3 || token.length > 8192) throw new Error("token malformado");
  const cab = JSON.parse(new TextDecoder().decode(deB64url(p[0])));
  const d = JSON.parse(new TextDecoder().decode(deB64url(p[1])));
  if (cab.alg !== "RS256") throw new Error("algoritmo não aceito");
  const jwk = (await chaves(buscar)).find((k) => k.kid === cab.kid);
  if (!jwk) throw new Error("chave do GitHub desconhecida");
  const chave = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", chave, deB64url(p[2]), new TextEncoder().encode(`${p[0]}.${p[1]}`)))) throw new Error("assinatura inválida");
  if (d.iss !== EMISSOR) throw new Error("emissor inválido");
  if (d.aud !== PUBLICO && !(Array.isArray(d.aud) && d.aud.includes(PUBLICO))) throw new Error("público inválido");
  if (!(d.exp * 1000 > agora) || (d.nbf && d.nbf * 1000 > agora + 60e3)) throw new Error("token fora da validade");
  if (!repo || d.repository !== repo) throw new Error("outro repositório");
  if (d.ref !== "refs/heads/main") throw new Error("outro ramo");
  const fluxo = String(d.workflow_ref || "").replace(`${repo}/.github/workflows/`, "").split("@")[0];
  if (!String(d.workflow_ref || "").startsWith(`${repo}/.github/workflows/`) || !FLUXOS.has(fluxo)) throw new Error("fluxo não autorizado");
  return d;
}

/* a gravação do robô: chave certa E (prova do GitHub, quando exigida) */
export async function provaDoRobo(req, env, buscar = fetch) {
  if (env.EXIGIR_OIDC !== "1") return true;
  try {
    await confereOidc(req.headers.get("x-github-oidc"), env.GITHUB_REPO, buscar);
    return true;
  } catch (e) {
    console.warn("gravação do robô sem prova do GitHub:", String(e?.message || e).slice(0, 80));
    return false;
  }
}
