/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura dbd8d78632 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — Mercado da torcida: os reforços e as saídas que a torcida mais escolhe na Janela (T25)

   POST /janela/elenco {clube, modo: "real"|"manager", formacao, chegadas: [id], saidas: [id], dispositivo}
     enviado quando a pessoa compartilha ou baixa o elenco que montou
   GET  /janela            -> { total, chegadas: [{id, clube, n}], saidas: [...], clubes: [{clube, n}] }
   GET  /janela/<clube>    -> { total, chegadas: [{id, n}], saidas: [...], formacoes: [{f, n}], modos: {real, manager} }
   O que fica guardado: clube, modo, formação e os códigos dos jogadores, com um resumo do código aleatório do aparelho
   (um elenco por aparelho em cada clube: montar de novo troca, não soma). Sem nome, conta ou IP, nem resumo dele.
   Nenhum texto do navegador é aceito: só códigos. O nome de cada jogador sai dos arquivos do site, na tela.
   Fraude: limite por origem e teto por hora (worker/cotas.mjs) e, por conexão, no máximo 8 aparelhos por dia. Essa
   conta fica só no cache da borda da Cloudflare, por 24 h, e nunca no banco.
   ========================================================================== */
import { CLUBES_TODOS } from "./alertas.mjs";

const CLUBES = CLUBES_TODOS; // Série A, quem sobe e os clubes das ligas de fora
const FORMACOES = new Set(["4-3-3", "4-4-2", "4-2-3-1", "3-5-2", "3-4-3", "5-3-2", "4-1-4-1", "3-4-2-1"]); // as da Janela (js/mercado.js)
const ID = /^(tm-)?\d{1,10}$/;
export const MAX_CHEGADAS = 30, MAX_SAIDAS = 60, APARELHOS_POR_CONEXAO = 8, VALE = 120 * 864e5; // uma janela dura menos que isso
const corpoJSON = (txt) => { try { return JSON.parse(txt || ""); } catch { return null; } };
const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
const borda = () => (typeof caches !== "undefined" ? caches.default : null);
const listaIds = (l, max) => (Array.isArray(l) && l.length <= max && l.every((x) => typeof x === "string" && ID.test(x)) ? [...new Set(l)].sort() : null);

/* quantos aparelhos diferentes a conexão já usou hoje: só no cache da borda, some sozinho em 24 h */
async function conexaoCheia(ip, aparelho, agora) {
  const c = borda();
  if (!c || !ip) return false;
  const chave = `https://cache.cazestats.interno/janela-conexao/${await sha(`${ip}|${new Date(agora).toISOString().slice(0, 10)}`)}`;
  const l = await c.match(chave).then((r) => (r ? r.json() : []), () => []);
  if (l.includes(aparelho)) return false;
  if (l.length >= APARELHOS_POR_CONEXAO) return true;
  await c.put(chave, new Response(JSON.stringify([...l, aparelho]), { headers: { "cache-control": "public, max-age=86400" } })).catch(() => {});
  return false;
}

export async function guardaElenco(env, txt, ip = "", agora = Date.now()) {
  const d = corpoJSON(txt), clube = String(d?.clube ?? ""), modo = String(d?.modo ?? ""), formacao = String(d?.formacao ?? "");
  if (!CLUBES.has(clube) || !["real", "manager"].includes(modo) || !FORMACOES.has(formacao)) return { status: 400, erro: "elenco inválido" };
  if (!/^[\w-]{16,64}$/.test(String(d?.dispositivo ?? ""))) return { status: 400, erro: "aparelho inválido" };
  const chegadas = listaIds(d.chegadas, MAX_CHEGADAS), saidas = listaIds(d.saidas, MAX_SAIDAS);
  if (!chegadas || !saidas || !(chegadas.length + saidas.length)) return { status: 400, erro: "lista de jogadores inválida" };
  const aparelho = await sha(`janela:${d.dispositivo}`);
  if (await conexaoCheia(ip, aparelho, agora)) return { status: 429, erro: "Muitos elencos desta conexão hoje." };
  await env.DB.prepare(`INSERT INTO janela_elencos (clube, aparelho, modo, formacao, chegadas, saidas, quando) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
    ON CONFLICT(clube, aparelho) DO UPDATE SET modo = ?3, formacao = ?4, chegadas = ?5, saidas = ?6, quando = ?7`)
    .bind(clube, aparelho, modo, formacao, JSON.stringify(chegadas), JSON.stringify(saidas), agora).run();
  return { status: 200 };
}

export async function rankingJanela(env, clube = "", agora = Date.now()) {
  if (clube && !CLUBES.has(clube)) return { status: 404, erro: "clube fora do site" };
  const c = borda(), chave = `https://cache.cazestats.interno/janela/${clube || "geral"}`;
  const hit = c ? await c.match(chave).catch(() => null) : null;
  if (hit) return { status: 200, ...(await hit.json()) };
  const de = agora - VALE, todos = async (sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  // o total de cada clube vai junto: a tela mostra a porcentagem dos elencos daquele clube
  const jogadores = (campo, n) => (clube
    ? todos(`SELECT j.value AS id, COUNT(*) AS n FROM janela_elencos e, json_each(e.${campo}) j WHERE e.clube = ?1 AND e.quando > ?2 GROUP BY id ORDER BY n DESC, id LIMIT ${n}`, clube, de)
    : todos(`SELECT j.value AS id, e.clube AS clube, COUNT(*) AS n FROM janela_elencos e, json_each(e.${campo}) j WHERE e.quando > ?1 GROUP BY id, clube ORDER BY n DESC, id LIMIT ${n}`, de));
  const [chegadas, saidas, porClube] = await Promise.all([jogadores("chegadas", 20), jogadores("saidas", 15), todos("SELECT clube, COUNT(*) AS n FROM janela_elencos WHERE quando > ?1 GROUP BY clube ORDER BY n DESC, clube", de)]);
  let out;
  if (clube) {
    const [formacoes, m] = await Promise.all([todos("SELECT formacao AS f, COUNT(*) AS n FROM janela_elencos WHERE clube = ?1 AND quando > ?2 GROUP BY f ORDER BY n DESC, f LIMIT 5", clube, de), todos("SELECT modo, COUNT(*) AS n FROM janela_elencos WHERE clube = ?1 AND quando > ?2 GROUP BY modo", clube, de)]);
    const de_ = Object.fromEntries(m.map((x) => [x.modo, x.n]));
    out = { clube, total: porClube.find((x) => x.clube === clube)?.n || 0, chegadas, saidas, formacoes, modos: { real: de_.real || 0, manager: de_.manager || 0 } };
  } else out = { total: porClube.reduce((s, x) => s + x.n, 0), chegadas, saidas, clubes: porClube };
  if (c) await c.put(chave, new Response(JSON.stringify(out), { headers: { "cache-control": "public, max-age=600" } })).catch(() => {});
  return { status: 200, ...out };
}
export const limpaJanela = (env, agora = Date.now()) => env.DB.prepare("DELETE FROM janela_elencos WHERE quando < ?1").bind(agora - VALE).run();
