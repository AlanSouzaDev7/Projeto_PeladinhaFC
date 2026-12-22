/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura c701a53d8c · Entre Linhas */
/* ==========================================================================
   Entre Linhas — API do assistente do clube (usada por js/tecnico.js quando a resposta precisa de dados que o site
   não guarda, como temporadas passadas, ou de um assunto amplo).

   GET /assistente/temporada?clube=<id do site>&ano=<aaaa>
     Monta a temporada do clube a partir da ESPN (fonte oficial dos placares do site): tabela final do Brasileirão,
     todos os jogos de cada competição (Brasileirão, Copa do Brasil, Libertadores, Sul-Americana e o estadual), e os
     artilheiros e garçons do clube no Brasileirão. ANTES de responder, confere a própria conta:
       · vitórias + empates + derrotas = jogos;  pontos = 3 x vitórias + empates;
       · a tabela da ESPN e a soma dos jogos do clube dão o mesmo número de jogos, vitórias, gols pró e contra.
     O resultado vai junto em "validacao" (ok e cada checagem); o assistente só usa o que passou.

   GET /assistente/pesquisa?clube=<id>&q=<pergunta>
     Assunto amplo (história, ídolos, títulos antigos): busca no artigo do clube na Wikipédia em português e devolve
     só as frases que contêm as palavras da pergunta, com o link da fonte. Nada é inventado: sem frase relevante, vem
     vazio e o assistente diz que não sabe.

   Segurança: só fala com dois endereços fixos (site.api.espn.com e pt.wikipedia.org), clube numa lista fechada, ano e
   pergunta validados, tempo-limite e tamanho máximo nas respostas, cache para não repetir consulta.
   ========================================================================== */
import { CLUBES_OFICIAIS } from "./clubes-oficiais.mjs";

const ESPN = "https://site.api.espn.com/apis";
const WIKI = "https://pt.wikipedia.org/w/api.php";
const AGENTE = "EntreLinhas/1.0 (+https://entrelinhasfc.pages.dev)";
// id do site -> id da ESPN (os 20 da Série A)
export const ESPN_DO_CLUBE = Object.fromEntries(Object.entries(CLUBES_OFICIAIS).map(([espn, v]) => [v.clube, espn]));
const UF = { "athletico-pr": "PR", "atletico-mg": "MG", bahia: "BA", botafogo: "RJ", bragantino: "SP", chapecoense: "SC", corinthians: "SP", coritiba: "PR", cruzeiro: "MG", flamengo: "RJ", fluminense: "RJ",
  gremio: "RS", internacional: "RS", mirassol: "SP", palmeiras: "SP", remo: "PA", santos: "SP", "sao-paulo": "SP", vasco: "RJ", vitoria: "BA",
  fortaleza: "CE", juventude: "RS", novorizontino: "SP", "vila-nova": "GO" };
const ESTADUAL = { SP: ["Paulista", "bra.camp.paulista"], RJ: ["Carioca", "bra.camp.carioca"], MG: ["Mineiro", "bra.camp.mineiro"], RS: ["Gaúcho", "bra.camp.gaucho"] };
const COPAS = [["Brasileirão", "bra.1"], ["Série B", "bra.2"], ["Copa do Brasil", "bra.copa_do_brazil"], ["Libertadores", "conmebol.libertadores"], ["Sul-Americana", "conmebol.sudamericana"]];
// nome do clube para a pesquisa na Wikipédia (o artigo do clube)
const ARTIGO = { "athletico-pr": "Club Athletico Paranaense", "atletico-mg": "Clube Atlético Mineiro", bahia: "Esporte Clube Bahia", botafogo: "Botafogo de Futebol e Regatas", bragantino: "Red Bull Bragantino",
  chapecoense: "Associação Chapecoense de Futebol", corinthians: "Sport Club Corinthians Paulista", coritiba: "Coritiba Foot Ball Club", cruzeiro: "Cruzeiro Esporte Clube", flamengo: "Clube de Regatas do Flamengo",
  fluminense: "Fluminense Football Club", gremio: "Grêmio Foot-Ball Porto Alegrense", internacional: "Sport Club Internacional", mirassol: "Mirassol Futebol Clube", palmeiras: "Sociedade Esportiva Palmeiras",
  remo: "Clube do Remo", santos: "Santos Futebol Clube", "sao-paulo": "São Paulo Futebol Clube", vasco: "Club de Regatas Vasco da Gama", vitoria: "Esporte Clube Vitória",
  fortaleza: "Fortaleza Esporte Clube", juventude: "Esporte Clube Juventude", novorizontino: "Grêmio Novorizontino", "vila-nova": "Vila Nova Futebol Clube" };

// consulta externa com tempo-limite e teto de tamanho; erro vira null (o assistente segue com o que tem)
async function busca(url, { fetcher = fetch, ms = 9000, max = 4e6, wiki = false } = {}) {
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const t = ctrl ? setTimeout(() => ctrl.abort(), ms) : null;
  try {
    // a Wikipédia pede um agente identificado; a ESPN recusa (403) agentes que não são de navegador
    const r = await fetcher(url, { headers: wiki ? { "user-agent": AGENTE, accept: "application/json" } : { accept: "application/json" }, signal: ctrl?.signal });
    if (!r.ok) return null;
    const txt = await r.text();
    if (txt.length > max) return null;
    return JSON.parse(txt);
  } catch { return null; } finally { if (t) clearTimeout(t); }
}

/* ---------- temporada de um clube ---------- */
function jogosDaAgenda(js, espnId, comp) {
  const out = [];
  for (const e of js?.events || []) {
    const c = e.competitions?.[0];
    if (!c?.status?.type?.completed) continue;
    const eu = c.competitors?.find((x) => String(x.team?.id) === espnId), ele = c.competitors?.find((x) => String(x.team?.id) !== espnId);
    if (!eu || !ele) continue;
    const gf = Number(eu.score?.value ?? eu.score), ga = Number(ele.score?.value ?? ele.score);
    if (!Number.isFinite(gf) || !Number.isFinite(ga)) continue;
    out.push({ data: String(e.date).slice(0, 10), comp, casa: eu.homeAway === "home", adv: ele.team?.displayName || "?", gf, ga, pen: eu.shootoutScore != null ? [eu.shootoutScore, ele.shootoutScore] : null });
  }
  return out.sort((a, b) => a.data.localeCompare(b.data));
}
function resumo(js) {
  const v = js.filter((j) => j.gf > j.ga).length, e = js.filter((j) => j.gf === j.ga).length, d = js.length - v - e;
  const gp = js.reduce((s, j) => s + j.gf, 0), gc = js.reduce((s, j) => s + j.ga, 0);
  const casa = js.filter((j) => j.casa), fora = js.filter((j) => !j.casa);
  const ap = (l) => (l.length ? Math.round((1000 * l.reduce((s, j) => s + (j.gf > j.ga ? 3 : j.gf === j.ga ? 1 : 0), 0)) / (3 * l.length)) / 10 : null);
  const maiorV = js.filter((j) => j.gf > j.ga).sort((a, b) => (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf)[0] || null;
  const maiorD = js.filter((j) => j.gf < j.ga).sort((a, b) => (b.ga - b.gf) - (a.ga - a.gf) || b.ga - a.ga)[0] || null;
  return { jogos: js.length, v, e, d, gp, gc, aprov: ap(js), aprovCasa: ap(casa), aprovFora: ap(fora), jogosCasa: casa.length, jogosFora: fora.length, maiorVitoria: maiorV, maiorDerrota: maiorD, ultimo: js.at(-1) || null };
}
const stat = (entrada, nome) => entrada?.stats?.find((x) => x.name === nome)?.value;

export async function temporada(clube, ano, { fetcher = fetch, agora = new Date() } = {}) {
  const espnId = ESPN_DO_CLUBE[clube];
  const anoN = Number(ano);
  if (!espnId) return { erro: "clube fora da lista", status: 400 };
  if (!Number.isInteger(anoN) || anoN < 2015 || anoN > agora.getUTCFullYear()) return { erro: "ano inválido", status: 400 };
  const est = ESTADUAL[UF[clube]];
  const comps = [...COPAS, ...(est ? [est] : [])];
  const [tab, ros, ...agendas] = await Promise.all([
    busca(`${ESPN}/v2/sports/soccer/bra.1/standings?season=${anoN}`, { fetcher }),
    busca(`${ESPN}/site/v2/sports/soccer/bra.1/teams/${espnId}/roster?season=${anoN}`, { fetcher }),
    ...comps.map(([, lg]) => busca(`${ESPN}/site/v2/sports/soccer/${lg}/teams/${espnId}/schedule?season=${anoN}`, { fetcher })),
  ]);
  const competicoes = {};
  comps.forEach(([nome], i) => { const js = jogosDaAgenda(agendas[i], espnId, nome); if (js.length) competicoes[nome] = { ...resumo(js), lista: js.map(({ data, casa, adv, gf, ga, pen }) => ({ data, casa, adv, gf, ga, pen })) }; });
  // tabela final do Brasileirão
  const entradas = tab?.children?.[0]?.standings?.entries || [];
  const minha = entradas.find((x) => String(x.team?.id) === espnId);
  const ordem = [...entradas].sort((a, b) => (stat(a, "rank") ?? 99) - (stat(b, "rank") ?? 99));
  const tabela = minha ? {
    pos: stat(minha, "rank"), pontos: stat(minha, "points"), jogos: stat(minha, "gamesPlayed"), v: stat(minha, "wins"), e: stat(minha, "ties"), d: stat(minha, "losses"),
    gp: stat(minha, "pointsFor"), gc: stat(minha, "pointsAgainst"), total: entradas.length,
    campeao: ordem[0]?.team?.displayName || null, pontosCampeao: stat(ordem[0], "points") ?? null,
    melhorAtaque: [...entradas].sort((a, b) => stat(b, "pointsFor") - stat(a, "pointsFor")).findIndex((x) => x === minha) + 1,
    melhorDefesa: [...entradas].sort((a, b) => stat(a, "pointsAgainst") - stat(b, "pointsAgainst")).findIndex((x) => x === minha) + 1,
  } : null;
  // artilheiros e garçons do clube no Brasileirão (números da temporada de cada jogador)
  const jogadores = (ros?.athletes || []).map((a) => {
    const cats = a.statistics?.splits?.categories || [], v = (n) => Number(cats.flatMap((c) => c.stats || []).find((x) => x.name === n)?.value) || 0;
    return { nome: a.displayName, gols: v("totalGoals"), assist: v("goalAssists"), jogos: v("appearances") };
  }).filter((p) => p.jogos > 0);
  const artilheiros = [...jogadores].sort((a, b) => b.gols - a.gols || a.jogos - b.jogos).filter((p) => p.gols > 0).slice(0, 5);
  const garcons = [...jogadores].sort((a, b) => b.assist - a.assist || a.jogos - b.jogos).filter((p) => p.assist > 0).slice(0, 3);

  // validação: a conta tem de fechar antes de ir para a conversa
  const checagens = [];
  const confere = (nome, ok, detalhe) => checagens.push({ nome, ok: !!ok, detalhe });
  for (const [nome, c] of Object.entries(competicoes)) confere(`${nome}: vitórias + empates + derrotas = jogos`, c.v + c.e + c.d === c.jogos, `${c.v}+${c.e}+${c.d} = ${c.jogos}`);
  if (tabela) {
    // pontos = 3V + E (pode ser um pouco menos se houve punição com perda de pontos)
    const conta = 3 * tabela.v + tabela.e;
    confere("tabela: pontos = 3 x vitórias + empates", tabela.pontos === conta || (tabela.pontos < conta && conta - tabela.pontos <= 12), `${tabela.pontos} pontos, ${tabela.v}V ${tabela.e}E (conta: ${conta})`);
    const br = competicoes["Brasileirão"];
    if (br && tabela.jogos === br.jogos) {
      confere("tabela x jogos: vitórias", tabela.v === br.v, `${tabela.v} na tabela, ${br.v} nos jogos`);
      confere("tabela x jogos: gols pró", tabela.gp === br.gp, `${tabela.gp} na tabela, ${br.gp} nos jogos`);
      confere("tabela x jogos: gols contra", tabela.gc === br.gc, `${tabela.gc} na tabela, ${br.gc} nos jogos`);
    } else if (br) confere("tabela x jogos: mesmo número de jogos", false, `${tabela.jogos} na tabela, ${br.jogos} nos jogos (temporada em andamento ou jogo faltando)`);
  }
  const falhas = checagens.filter((c) => !c.ok);
  if (!tabela && !Object.keys(competicoes).length) return { erro: "sem dados dessa temporada na fonte", status: 404 };
  return { clube, ano: anoN, fonte: "ESPN", tabela, competicoes, artilheiros, garcons, validacao: { ok: !falhas.length, checagens } };
}

/* ---------- pesquisa em assunto amplo (artigo do clube na Wikipédia) ---------- */
const VAZIAS = new Set("a o as os de da do das dos e em no na nos nas um uma uns umas que qual quais quem quando onde como por para pelo pela com sem ao aos foi ser era tem teve ja mais muito time clube historia sobre me diga conte fale".split(" "));
const normal = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export async function pesquisa(clube, q, { fetcher = fetch } = {}) {
  const titulo = ARTIGO[clube];
  const pergunta = String(q || "").replace(/[<>{}\\]/g, " ").trim().slice(0, 200);
  if (!titulo) return { erro: "clube fora da lista", status: 400 };
  if (pergunta.length < 3) return { erro: "pergunta curta demais", status: 400 };
  const palavras = [...new Set(normal(pergunta).split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !VAZIAS.has(w)))].slice(0, 8);
  if (!palavras.length) return { frases: [], fonte: null };
  const url = `${WIKI}?action=query&prop=extracts&explaintext=1&redirects=1&format=json&formatversion=2&titles=${encodeURIComponent(titulo)}`;
  const j = await busca(url, { fetcher, max: 3e6, wiki: true });
  const pagina = j?.query?.pages?.[0];
  const texto = String(pagina?.extract || "");
  if (!texto) return { frases: [], fonte: null };
  // frases do artigo com mais palavras da pergunta (ano conta em dobro: "em 1966" tem de bater)
  // tira os títulos de seção ("== Títulos ==") antes de separar as frases
  const frases = texto.replace(/={2,}[^=\n]+={2,}/g, " ").replace(/\n+/g, " ").split(/(?<=[.!?])\s+(?=[A-ZÀ-Ú0-9])/).filter((f) => f.length >= 40 && f.length <= 420);
  // o nome do clube está em quase toda frase do artigo: não conta como palavra da pergunta
  const doClube = new Set(normal(`${titulo} ${clube}`).split(/[^a-z0-9]+/));
  const chave = palavras.filter((w) => !doClube.has(w));
  const querAno = /\b(quando|que ano|qual ano|em que ano|desde quando)\b/.test(normal(pergunta));
  const raiz = (w) => (/^\d+$/.test(w) || w.length <= 5 ? w : w.slice(0, Math.max(5, w.length - 3)));
  const nota = (f) => { const n = normal(f); return chave.reduce((s, w) => s + (n.includes(raiz(w)) ? (/^\d{4}$/.test(w) ? 2 : 1) : 0), 0) + (querAno && /\b(1[89]|20)\d\d\b/.test(f) ? 1 : 0); };
  if (!chave.length) return { frases: [], fonte: null };
  const minimo = Math.min(2, chave.length);
  // só as frases com a nota máxima (no máximo 2): a que responde, não o parágrafo inteiro
  const notas = frases.map((f, i) => ({ f, i, n: nota(f) })).filter((x) => x.n >= minimo);
  const max = Math.max(0, ...notas.map((x) => x.n));
  const boas = notas.filter((x) => x.n === max).sort((a, b) => a.i - b.i).slice(0, 2);
  // confiança: a frase cobre quase todas as palavras da pergunta? "quantos" pede um número; "quem" pede um nome próprio
  // além do clube. Confiança baixa: o assistente apresenta como "o trecho mais próximo", nunca como a resposta.
  const pq = normal(pergunta), cobre = chave.length ? Math.min(1, max / chave.length) : 0;
  const temNumero = (f) => /\b\d+\b|\b(um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze)\b/.test(normal(f));
  const temNome = (f) => (f.match(/(?<!^|[.!?]\s)\b[A-ZÀ-Ú][a-zà-ú]+(?:\s[A-ZÀ-Ú][a-zà-ú]+)+/g) || []).some((n) => !normal(titulo).includes(normal(n)) && !/^(Copa|Campeonato|Libertadores|Taça|Supercopa|Recopa|Brasil|Mineir|Estádio)/.test(n));
  let confianca = cobre >= 0.75 ? "alta" : "baixa";
  if (/\b(quantos|quantas)\b/.test(pq) && !boas.some((x) => temNumero(x.f))) confianca = "baixa";
  if (/\bquem\b/.test(pq) && !boas.some((x) => temNome(x.f))) confianca = "baixa";
  return { frases: boas.map((x) => x.f), confianca, fonte: `https://pt.wikipedia.org/wiki/${encodeURIComponent((pagina.title || titulo).replace(/ /g, "_"))}`, titulo: pagina.title || titulo };
}

/* ---------- rotas, com cache ---------- */
export async function rotaAssistente(req, env, cors, { fetcher = fetch } = {}) {
  const url = new URL(req.url), p = url.pathname;
  const json = (o, status = 200, ttl = 0) => new Response(JSON.stringify(o), { status, headers: { ...cors, "content-type": "application/json; charset=utf-8", "cache-control": ttl ? `public, max-age=${ttl}` : "no-store" } });
  if (req.method !== "GET") return json({ erro: "método não permitido" }, 405);
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const chave = new Request(url.toString());
  if (cache) { const hit = await cache.match(chave); if (hit) return new Response(hit.body, { status: hit.status, headers: { ...cors, "content-type": "application/json; charset=utf-8", "cache-control": hit.headers.get("cache-control") || "no-store", "x-cache": "HIT" } }); }
  let r, ttl;
  if (p === "/assistente/temporada") {
    const ano = url.searchParams.get("ano"), clube = url.searchParams.get("clube");
    if (!/^\d{4}$/.test(ano || "") || !/^[a-z-]{3,20}$/.test(clube || "")) return json({ erro: "parâmetros inválidos" }, 400);
    r = await temporada(clube, ano, { fetcher });
    ttl = Number(ano) < new Date().getUTCFullYear() ? 7 * 86400 : 3600; // temporada encerrada não muda
  } else if (p === "/assistente/pesquisa") {
    const clube = url.searchParams.get("clube"), q = url.searchParams.get("q");
    if (!/^[a-z-]{3,20}$/.test(clube || "") || !q || q.length > 200) return json({ erro: "parâmetros inválidos" }, 400);
    r = await pesquisa(clube, q, { fetcher });
    ttl = 86400;
  } else return json({ erro: "rota desconhecida" }, 404);
  if (r?.erro) return json({ erro: r.erro }, r.status || 400);
  const resp = json(r, 200, ttl);
  if (cache) await cache.put(chave, resp.clone());
  return resp;
}
