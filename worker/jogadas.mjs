/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura af283076a6 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — banco de jogadas do Bora pro jogo ("Descreva a jogada", js/jogadas.js)
   GET  /jogadas/<chave>   -> { plano, n }   jogada já pedida por alguém (cache de borda de 1 dia: a chave nunca muda)
   POST /jogadas/<chave>   { a, b, plano }   jogada nova, interpretada no aparelho de quem pediu
   A chave é o resumo (SHA-256) do texto normalizado + clubes + formações + versão do motor: o texto do torcedor nunca
   chega aqui. O plano é só código: lado que ataca, posições (0 a 10), ações ligadas, bola parada, jeito de finalizar e o desfecho pedido. Assim o
   banco não guarda nem mostra texto de ninguém, e um pedido repetido por milhões de pessoas vira uma leitura na borda.
   Fraude: limite por origem e teto por hora (worker/cotas.mjs); a mesma chave só soma o contador (n).
   ========================================================================== */
const CHAVE = /^[0-9a-f]{32}$/, CLUBE = /^[a-z0-9-]{2,40}$/;
const ACOES = ["largos", "infiltra", "longe", "cruza", "cabeca", "tabela", "lanca", "dribla", "lateral", "toques", "saida", "pressao", "contragolpe"];
// motor 2 (js/jogadas.js): lado pedido, bola parada e o detalhe dela, o jeito de finalizar e quem faz cada ação (posições de 0 a 10)
const SETOR = new Set([null, "esq", "dir", "meio"]), BP = new Set([null, "escanteio", "falta", "penalti"]);
const BPD = new Set([null, "curto", "primeiro", "segundo", "marca", "direto", "area"]);
const FIN = new Set([null, "angulo", "cavadinha", "voleio", "cruzado", "rasteiro", "primeira", "colocado", "forte"]);
const QUEM = ["cruza", "cabeca", "chute", "lanca", "dribla", "cobra", "tabela", "parede"];
const DESFECHO = new Set([null, "gol", "defesa", "trave", "fora"]);
const posicao = (x) => x === null || (Number.isInteger(x) && x >= 0 && x <= 10);
const lista = (l, max) => Array.isArray(l) && l.length <= max && l.every((x) => Number.isInteger(x) && x >= 0 && x <= 10);
const corpoJSON = (txt) => { try { return JSON.parse(txt || ""); } catch { return null; } };
const borda = () => (typeof caches !== "undefined" ? caches.default : null);

/* devolve o plano limpo (só os campos conhecidos) ou null */
export function planoValido(p) {
  if (!p || typeof p !== "object" || !Number.isInteger(p.v) || p.v < 1 || p.v > 99) return null;
  if (!["a", "b"].includes(p.lado) || !lista(p.cit, 11) || !lista(p.abertos, 2)) return null;
  if (!posicao(p.chutador ?? null) || !posicao(p.infiltrador ?? null) || !DESFECHO.has(p.pede ?? null) || typeof p.contra !== "boolean") return null;
  if (!p.a || typeof p.a !== "object" || Object.keys(p.a).some((k) => !ACOES.includes(k)) || Object.values(p.a).some((v) => typeof v !== "boolean")) return null;
  if (!SETOR.has(p.setor ?? null) || !BP.has(p.bp ?? null) || !BPD.has(p.bpd ?? null) || !FIN.has(p.fin ?? null)) return null;
  const quem = p.quem ?? {};
  if (typeof quem !== "object" || Array.isArray(quem) || Object.keys(quem).some((k) => !QUEM.includes(k)) || Object.values(quem).some((x) => !Number.isInteger(x) || x < 0 || x > 10)) return null;
  return { v: p.v, lado: p.lado, cit: p.cit, abertos: p.abertos, chutador: p.chutador ?? null, infiltrador: p.infiltrador ?? null, pede: p.pede ?? null, contra: p.contra,
    a: Object.fromEntries(ACOES.map((k) => [k, !!p.a[k]])), setor: p.setor ?? null, bp: p.bp ?? null, bpd: p.bpd ?? null, fin: p.fin ?? null,
    quem: Object.fromEntries(QUEM.filter((k) => quem[k] != null).map((k) => [k, quem[k]])) };
}

export async function leJogada(env, chave) {
  if (!CHAVE.test(chave)) return { status: 400, erro: "chave inválida" };
  const linha = await env.DB.prepare("SELECT plano, n FROM jogadas WHERE chave = ?1").bind(chave).first();
  if (!linha) return { status: 404, erro: "jogada ainda não pedida" };
  return { status: 200, plano: corpoJSON(linha.plano), n: linha.n };
}

export async function guardaJogada(env, chave, txt, agora = Date.now()) {
  if (!CHAVE.test(chave)) return { status: 400, erro: "chave inválida" };
  const d = corpoJSON(txt), a = String(d?.a ?? ""), b = String(d?.b ?? ""), plano = planoValido(d?.plano);
  if (!CLUBE.test(a) || !CLUBE.test(b) || a === b || !plano) return { status: 400, erro: "jogada inválida" };
  await env.DB.prepare(`INSERT INTO jogadas (chave, clube_a, clube_b, plano, n, quando) VALUES (?1, ?2, ?3, ?4, 1, ?5)
    ON CONFLICT(chave) DO UPDATE SET n = n + 1, quando = ?5`).bind(chave, a, b, JSON.stringify(plano), agora).run();
  return { status: 200 };
}

/* a jogada pedida de novo sai da borda, sem tocar no banco */
export async function jogadaComCache(env, chave, resposta) {
  const c = borda(), url = `https://cache.cazestats.interno/jogadas/${chave}`;
  const hit = c && CHAVE.test(chave) ? await c.match(url).catch(() => null) : null;
  if (hit) return resposta(await hit.json());
  const r = await leJogada(env, chave);
  if (r.status === 200 && c) await c.put(url, new Response(JSON.stringify(r), { headers: { "cache-control": "public, max-age=86400" } })).catch(() => {});
  return resposta(r);
}

export async function limpaJogadas(env, agora = Date.now()) {
  // pedida uma vez só e esquecida há 180 dias: sai do banco (as populares ficam)
  await env.DB.prepare("DELETE FROM jogadas WHERE n < 2 AND quando < ?1").bind(agora - 180 * 864e5).run();
}
