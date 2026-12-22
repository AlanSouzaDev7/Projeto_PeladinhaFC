/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura b24dbf5a87 · Entre Linhas */
/* ==========================================================================
   PLACAR — placar ao vivo pela API-Football (Cloudflare Worker)
   O site no GitHub Pages não pode guardar a chave da API (qualquer um veria),
   então este Worker fica no meio: guarda a chave, consulta a API-Football e
   devolve só os jogos dos 20 clubes, já no formato do site.

   Rotas:
     GET /ao-vivo            jogos de hoje dos 20 clubes: placar, situação, relógio e lances
     GET /saude              se a chave está configurada e quantas consultas restam hoje
     GET /espn/<host>/<api>  placar, resumo e agenda da ESPN com cache de borda (worker/plataforma.mjs)
     POST /busca, GET /em-alta              contagem de buscas (banco D1; reserva: Workers KV)
     POST /erro                              erro de JavaScript de um visitante (banco D1, sem dado pessoal)
     POST /escalacao, GET /escalacao/<id>    escalação compartilhada por link curto (banco D1)
     GET /dados/<nome>.json                  dados públicos do site guardados no banco D1 (cache de borda de 30 a 60 s)
     PUT /dados/<nome>.json, GET /dados/_lista   só o robô de dados (segredo ROBO_CHAVE)
     GET /jogos?clube=&contra=&temporada=&liga=  histórico dos jogos (todas as temporadas) com resumo V/E/D
     POST /jogos                                 só o robô: lote de jogos para o histórico
     GET /status                              saúde do sistema (worker/status.mjs)
     POST /visita, GET /painel                métricas anônimas e administração (worker/painel.mjs)
     POST /janela/elenco, GET /janela[/<clube>]  Mercado da torcida (worker/mercado-torcida.mjs)
     GET/POST /jogadas/<chave>                jogadas descritas no Bora pro jogo, em códigos (worker/jogadas.mjs)
     POST /torcida/voto, GET /torcida/<jogo>  voz da torcida: quem vence e Craque do jogo (worker/torcida.mjs)
     /bolao/eu, /bolao/palpite, /bolao/ranking, /bolao/liga   bolão com ranking e ligas entre amigos (worker/bolao.mjs)
     GET /agenda/<clube>.ics                  agenda do favorito: calendário de jogos para assinar (worker/agenda.mjs)
     POST /alerta, GET /gols/recentes            alertas do favorito: gol, início, intervalo, escalação, fim (Web Push)
     /conta/entrar, /conta/dados, /conta/sair, DELETE /conta   conta com Google e sincronização (worker/conta.mjs)
   Cron (wrangler.toml): a cada 30 min dispara o robô de dados do GitHub e limpa registros antigos do banco.

   Economia de consultas (o plano grátis dá ~100 por dia):
     - a lista de jogos do dia é baixada no máximo a cada LISTA_SEGUNDOS (padrão 30 min);
     - os detalhes (placar e lances) só são baixados para jogos perto do horário
       ou rolando, no máximo a cada INTERVALO_SEGUNDOS (padrão 15 s), e todos os
       visitantes recebem a mesma resposta;
     - quando o limite do dia está no fim, o Worker para de consultar até a meia-noite
       (UTC, quando a API-Football renova o limite) e o site volta para a ESPN sozinho.
   ========================================================================== */

import { entrar, entrarApp, trocaCodigo, usuarioDa, lerDados, gravarDados, sair, sairDeTodos, apagarConta, limpaSessoes } from "./conta.mjs";
import { eu, gravaApelido, gravaPalpite, ranking, criaLiga, entraLiga, saiLiga, atualizaTotais, limpaTotais } from "./bolao.mjs";
import { avisar, recentes, montaAvisos, enviaAvisos, limpaAvisos } from "./bolao-avisos.mjs";
import { guardaElenco, rankingJanela, limpaJanela } from "./mercado-torcida.mjs";
import { guardaJogada, jogadaComCache, limpaJogadas } from "./jogadas.mjs";
import { vota, resultado as resultadoTorcida, limpaVotos } from "./torcida.mjs";
import { status, batimento } from "./status.mjs";
import { protege, desbloqueia, limpaBloqueios } from "./protecao.mjs";
import { contaVisita, gravaVisitas, ehDono, painel, observa, limpaPainel, origemDoIp } from "./painel.mjs";
import { cotaAnonima } from "./cotas.mjs";
import { provaDoRobo } from "./oidc.mjs";
import { inscrever, verificaGols, enviaPushes, golsRecentes, limpaGols } from "./alertas.mjs";
import { agenda } from "./agenda.mjs";
import { rotaAssistente } from "./assistente.mjs";
import { rotaEmprestimo } from "./emprestimo.mjs";
import { guardaCompartilhado, rotaEspn, repassaEspn, contaBuscaD1, emAltaD1, registraErro, limpaAntigos, disparaRobo, roboAutorizado, gravaArquivo, listaArquivos, serveArquivo, gravaJogos, consultaJogos } from "./plataforma.mjs";

const BASE = "https://v3.football.api-sports.io";

// nome que a API-Football usa (sem acento, minúsculo) -> clube do site
const CLUBES = {
  "athletico-pr": ["athletico paranaense", "atletico paranaense", "athletico pr", "atletico pr"],
  "atletico-mg": ["atletico mineiro", "atletico mg"],
  bahia: ["bahia", "ec bahia"],
  botafogo: ["botafogo", "botafogo rj"],
  bragantino: ["red bull bragantino", "rb bragantino", "bragantino"],
  chapecoense: ["chapecoense", "chapecoense sc"],
  corinthians: ["corinthians"],
  coritiba: ["coritiba"],
  cruzeiro: ["cruzeiro"],
  flamengo: ["flamengo", "flamengo rj"],
  fluminense: ["fluminense"],
  gremio: ["gremio"],
  internacional: ["internacional"],
  mirassol: ["mirassol"],
  palmeiras: ["palmeiras"],
  remo: ["remo", "clube do remo"],
  santos: ["santos"],
  "sao-paulo": ["sao paulo"],
  vasco: ["vasco da gama", "vasco"],
  vitoria: ["vitoria"],
  fortaleza: ["fortaleza ec", "fortaleza"],
  juventude: ["juventude"],
  novorizontino: ["novorizontino", "gremio novorizontino"],
  "vila-nova": ["vila nova"],
};
const norm = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const NOME = Object.fromEntries(Object.entries(CLUBES).flatMap(([id, ns]) => ns.map((n) => [n, id])));
export const clubOf = (name) => NOME[norm(name)] || null;

// só futebol masculino profissional do Brasil (evita Santos Laguna, Vitória de Guimarães, sub-20, feminino...)
const ok = (f) => f.league?.country === "Brazil" && !/women|femin|u\d\d|sub.?\d\d|youth/i.test(f.league?.name || "");

const AO_VIVO = new Set(["1H", "HT", "2H", "ET", "BT", "P", "SUSP", "INT", "LIVE"]);
const FIM = new Set(["FT", "AET", "PEN", "AWD", "WO", "ABD"]);
const RELOGIO = { HT: "Intervalo", BT: "Intervalo da prorrogação", P: "Pênaltis", SUSP: "Suspenso", INT: "Paralisado", PST: "Adiado", CANC: "Cancelado", ABD: "Abandonado" };
const PASSOU_INTERVALO = new Set(["HT", "2H", "ET", "BT", "P", "FT", "AET", "PEN"]);
const minuto = (el, ex) => (el == null ? "" : `${el}'${ex ? `+${ex}'` : ""}`);

/* lances da API-Football -> lances do site, em ordem, com início, intervalo, 2º tempo e fim */
function lances(f, short) {
  const lado = (t) => (t?.id === f.teams.home.id ? "home" : t?.id === f.teams.away.id ? "away" : null);
  const out = [];
  for (const e of f.events || []) {
    const side = lado(e.team), d = e.detail || "";
    let kind = null;
    if (e.type === "Goal") kind = d === "Own Goal" ? "own-goal" : d === "Penalty" ? "penalty-goal" : d === "Missed Penalty" ? "missed-penalty" : "goal";
    else if (e.type === "Card") kind = /yellow/i.test(d) && !/second/i.test(d) ? "yellow" : "red";
    else if (e.type === "subst") kind = "sub";
    else if (e.type === "Var" && /goal (cancel|disallow)/i.test(d)) kind = "var-cancel";
    if (!kind || !side) continue;
    // na substituição a API-Football põe quem sai em "player" e quem entra em "assist"
    out.push({ kind, side, elapsed: e.time?.elapsed ?? 0, extra: e.time?.extra || 0, min: minuto(e.time?.elapsed, e.time?.extra), player: e.player?.name || "", assist: e.assist?.name || "" });
  }
  // gol contra: a API às vezes credita o time do jogador, às vezes o beneficiado; fica a versão que bate com o placar
  const conta = (contraDoTime) => {
    const g = { home: 0, away: 0 }, outro = (s) => (s === "home" ? "away" : "home");
    for (const x of out) {
      if (x.kind === "goal" || x.kind === "penalty-goal") g[x.side]++;
      else if (x.kind === "own-goal") g[contraDoTime ? outro(x.side) : x.side]++;
      else if (x.kind === "var-cancel" && g[x.side] > 0) g[x.side]--;
    }
    return g.home === (f.goals.home ?? 0) && g.away === (f.goals.away ?? 0);
  };
  const contraDoTime = conta(true) || !conta(false);
  for (const x of out) {
    if (x.kind === "own-goal") x.for = contraDoTime ? (x.side === "home" ? "away" : "home") : x.side;
    else if (x.kind === "goal" || x.kind === "penalty-goal") x.for = x.side;
  }

  if (!AO_VIVO.has(short) && !FIM.has(short)) return [];
  out.push({ kind: "kickoff", elapsed: 0, extra: -1, min: "1'" });
  if (PASSOU_INTERVALO.has(short)) out.push({ kind: "halftime", elapsed: 45, extra: 98, min: "45'" });
  if (PASSOU_INTERVALO.has(short) && short !== "HT") out.push({ kind: "second-half", elapsed: 45, extra: 99, min: "46'" });
  if (FIM.has(short)) out.push({ kind: "full-time", elapsed: 999, extra: 0, min: minuto(f.fixture.status.elapsed, f.fixture.status.extra) });
  return out.sort((a, b) => a.elapsed - b.elapsed || a.extra - b.extra);
}

/* um jogo da API-Football -> jogo do site (null se não for entre dois dos 20 clubes) */
export function normalize(f) {
  if (!ok(f)) return null;
  const home = clubOf(f.teams.home.name), away = clubOf(f.teams.away.name);
  if (!home || !away) return null;
  const s = f.fixture.status, short = s.short;
  const state = AO_VIVO.has(short) ? "in" : FIM.has(short) ? "post" : "pre";
  return {
    id: f.fixture.id, home, away,
    hs: state === "pre" ? null : f.goals.home ?? 0, as: state === "pre" ? null : f.goals.away ?? 0,
    state, status: short, detail: short,
    clock: RELOGIO[short] || (state === "in" ? minuto(s.elapsed, s.extra) : null),
    kickoff: f.fixture.timestamp * 1000,
    events: f.events ? lances(f, short) : null,
  };
}

/* ---------------- consultas à API-Football ---------------- */
const mem = new Map(); // memória do Worker: uma consulta serve todos os visitantes
let bloqueadoAte = 0, restantes = null;

function guardado(key, ms, fn) {
  const hit = mem.get(key);
  if (hit && Date.now() - hit.t < ms) return hit.p;
  // a memória desta instância vale só para ela; o cache compartilhado da Cloudflare vale para todas (E7):
  // em escala, várias instâncias não gastam a cota da API-Football cada uma por conta própria
  const p = guardaCompartilhado(`af:${key}`, Math.round(ms / 1000), fn);
  mem.set(key, { t: Date.now(), p });
  p.catch(() => mem.delete(key));
  return p;
}
const meiaNoiteUTC = () => { const d = new Date(); d.setUTCHours(24, 0, 0, 0); return d.getTime(); };

async function api(path, env) {
  if (Date.now() < bloqueadoAte) throw new Error("limite do dia");
  const r = await fetch(`${BASE}${path}`, { headers: { "x-apisports-key": env.API_FOOTBALL_KEY } });
  const rest = r.headers.get("x-ratelimit-requests-remaining");
  if (rest != null) {
    restantes = +rest;
    if (restantes <= (+env.RESERVA || 2)) bloqueadoAte = meiaNoiteUTC();
  }
  const d = await r.json();
  const err = d.errors && (Array.isArray(d.errors) ? d.errors.join(" ") : Object.values(d.errors).join(" "));
  if (err) {
    if (/limit|requests/i.test(err)) bloqueadoAte = meiaNoiteUTC();
    throw new Error(err);
  }
  return d.response || [];
}

const dataBRT = (ms) => new Date(ms - 3 * 3600e3).toISOString().slice(0, 10);

export async function aoVivo(env, now = Date.now()) {
  const lista = +env.LISTA_SEGUNDOS || 1800, intervalo = +env.INTERVALO_SEGUNDOS || 15;
  // depois da meia-noite, o jogo que começou tarde ainda está na lista de ontem
  const dias = [dataBRT(now)];
  if (new Date(now - 3 * 3600e3).getUTCHours() < 3) dias.unshift(dataBRT(now - 864e5));
  const brutos = (await Promise.all(dias.map((d) => guardado(`lista-${d}`, lista * 1000, () => api(`/fixtures?date=${d}&timezone=America/Sao_Paulo`, env))))).flat();
  const jogos = [...new Map(brutos.map(normalize).filter(Boolean).map((g) => [g.id, g])).values()];
  // detalhes só dos jogos que podem estar rolando (de 15 min antes até 3 h depois do início)
  const ativos = jogos.filter((g) => now > g.kickoff - 15 * 60e3 && now < g.kickoff + 3 * 3600e3 && g.status !== "PST" && g.status !== "CANC");
  let proximo = null;
  if (ativos.length) {
    const ids = ativos.map((g) => g.id).sort((a, b) => a - b);
    const det = [];
    for (let i = 0; i < ids.length; i += 20) {
      const key = `det-${ids.slice(i, i + 20).join("-")}`;
      det.push(...(await guardado(key, intervalo * 1000, () => api(`/fixtures?ids=${ids.slice(i, i + 20).join("-")}`, env))));
      // quando este dado vence: o site consulta logo depois, sem somar a espera dele com a do Worker
      const fresh = mem.get(key) ? mem.get(key).t + intervalo * 1000 - Date.now() : 0;
      proximo = Math.max(0, Math.min(proximo ?? fresh, fresh));
    }
    for (const f of det) {
      const g = normalize(f);
      const i = g ? jogos.findIndex((x) => x.id === g.id) : -1;
      if (i >= 0) jogos[i] = g;
    }
  }
  // proximo: em quantos ms o Worker terá placar novo (null = nenhum jogo rolando)
  return { source: "API-Football", updated: new Date(now).toISOString(), proximo, restantes, games: jogos };
}

/* ---------------- Em alta: o que mais se busca no site ----------------
   POST /busca {"t":"c"|"j","id":...} conta uma busca; GET /em-alta devolve os mais buscados nas últimas 24 h.
   Só contagens por clube/jogador, nada de quem buscou. Guardado no Workers KV (binding BUSCAS, opcional: sem ele,
   as rotas respondem 503 e o site mostra "Em destaque"). Para não gastar o limite de gravações do KV, cada instância
   junta as contagens na memória e grava no máximo uma vez por minuto, por hora (chave h:AAAAMMDDHH).
   A lista é guardada por 5 min no cache da Cloudflare: muita gente abrindo a busca não vira muita leitura no KV. */
const BUSCA_OK = /^(c:[a-z-]{2,20}|j:\d{1,12}(-[a-z-]{2,20})?)$/;
let pendente = {}, gravadoEm = 0;
const horaUTC = (t = Date.now()) => new Date(t).toISOString().slice(0, 13).replace(/[-T]/g, "");
async function gravaBuscas(env) {
  if (!env.BUSCAS || Date.now() - gravadoEm < 60e3 || !Object.keys(pendente).length) return;
  gravadoEm = Date.now();
  const k = `h:${horaUTC()}`, soma = pendente;
  pendente = {};
  const atual = (await env.BUSCAS.get(k, "json")) || {};
  for (const [id, n] of Object.entries(soma)) atual[id] = (atual[id] || 0) + n;
  await env.BUSCAS.put(k, JSON.stringify(atual), { expirationTtl: 2 * 86400 });
}
async function emAlta(env) {
  const agora = Date.now(), peso = {};
  const horas = Array.from({ length: 24 }, (_, i) => horaUTC(agora - i * 3600e3));
  const dados = await Promise.all(horas.map((h) => env.BUSCAS.get(`h:${h}`, "json")));
  dados.forEach((b, i) => { for (const [k, v] of Object.entries(b || {})) peso[k] = (peso[k] || 0) + v * 0.5 ** (i / 6); }); // meia-vida de 6 h
  for (const [k, v] of Object.entries(pendente)) peso[k] = (peso[k] || 0) + v;
  const itens = Object.entries(peso).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({ t: k[0], id: k.slice(2), peso: +v.toFixed(2) }));
  return { updated: new Date(agora).toISOString(), horas: 24, itens };
}
export const _busca = { BUSCA_OK, horaUTC, reset: () => { pendente = {}; gravadoEm = 0; } };

/* ---------------- Worker ---------------- */
const app = {
  async fetch(req, env) {
    const cors = { "access-control-allow-origin": env.ORIGEM || "*", "access-control-allow-methods": "GET, POST, PUT, DELETE, OPTIONS", "access-control-allow-headers": "authorization, content-type", "content-type": "application/json; charset=utf-8", "cache-control": "no-store",
      "vary": "Origin", "x-content-type-options": "nosniff", "x-frame-options": "DENY", "referrer-policy": "no-referrer",
      "content-security-policy": "default-src 'none'; frame-ancestors 'none'", "cross-origin-resource-policy": "cross-origin" };
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: cors });
    if (req.url.length > 512) return json({ erro: "endereço longo demais" }, 414);
    const path = new URL(req.url).pathname.replace(/\/+$/, "");
    // rotas que gravam sem login: limite por origem e teto global por hora (worker/cotas.mjs, contra o esgotamento do banco)
    const cota = async (rota) => cotaAnonima(env, rota, await origemDoIp(env, req.headers.get("cf-connecting-ip") || ""));
    // a única escrita: contar uma busca (corpo de até 200 bytes, só ids de clube ou jogador)
    if (req.method === "POST" && path === "/erro") {
      if (!env.DB) return json({ erro: "banco não configurado" }, 503);
      const txt = await req.text();
      if (!txt || txt.length > 600) return json({ erro: "corpo inválido" }, 400);
      let d;
      try { d = JSON.parse(txt); } catch { return json({ erro: "corpo inválido" }, 400); }
      const c = await cota("erro");
      if (!c.ok) return new Response(null, { status: 204, headers: cors }); // registro de erro é descartável: some em silêncio
      return (await registraErro(env, d)) ? json({ ok: true }) : json({ erro: "erro inválido" }, 400);
    }
    // escalação compartilhada pelo banco: desativada (o site compartilha pelo próprio endereço; a rota só servia de
    // porta para gravar JSON livre sem login)
    if (path === "/escalacao" || path.startsWith("/escalacao/")) return json({ erro: "rota desativada" }, 410);
    if (req.method === "POST" && path === "/busca") {
      if (env.DB) {
        if (+(req.headers.get("content-length") || 0) > 200) return json({ erro: "corpo inválido" }, 400);
        const corpo = await req.text(); // o tamanho real (envio fatiado não manda content-length)
        if (!corpo || corpo.length > 200) return json({ erro: "corpo inválido" }, 400);
        let d;
        try { d = JSON.parse(corpo); } catch { return json({ erro: "corpo inválido" }, 400); }
        const k = `${d && d.t}:${d && d.id}`;
        if (!BUSCA_OK.test(k)) return json({ erro: "busca inválida" }, 400);
        const c = await cota("busca");
        if (!c.ok) return json({ ok: true }); // contagem do "Em alta" é descartável
        await contaBuscaD1(env, k, horaUTC());
        return json({ ok: true });
      }
      if (!env.BUSCAS) return json({ erro: "contagem de buscas não configurada" }, 503);
      if (+(req.headers.get("content-length") || 0) > 200) return json({ erro: "corpo inválido" }, 400);
      const txt = await req.text();
      if (!txt || txt.length > 200) return json({ erro: "corpo inválido" }, 400);
      let d;
      try { d = JSON.parse(txt); } catch { return json({ erro: "corpo inválido" }, 400); }
      const k = `${d && d.t}:${d && d.id}`;
      if (!BUSCA_OK.test(k)) return json({ erro: "busca inválida" }, 400);
      pendente[k] = Math.min(1e6, (pendente[k] || 0) + 1);
      await gravaBuscas(env);
      return json({ ok: true });
    }
    // conta opcional (Entrar com Google) e sincronização do que o torcedor salva
    if (path === "/conta/entrar" || path === "/conta/dados" || path === "/conta/sair" || path === "/conta" || path === "/conta/entrar-app" || path === "/conta/troca" || path === "/conta/sair-todos") {
      if (!env.DB) return json({ erro: "banco não configurado" }, 503);
      // app Android: entrar no navegador e voltar com um código de uso único (worker/conta.mjs)
      if (path === "/conta/entrar-app" && req.method === "POST") {
        const r = await entrarApp(env, await req.text());
        return r.erro ? json({ erro: r.erro }, r.status) : json({ ok: true, codigo: r.codigo });
      }
      if (path === "/conta/troca" && req.method === "POST") {
        const r = await trocaCodigo(env, await req.text());
        return r.erro ? json({ erro: r.erro }, r.status) : json({ ok: true, sessao: r.sessao, nome: r.nome, foto: r.foto });
      }
      if (path === "/conta/entrar" && req.method === "POST") {
        if (+(req.headers.get("content-length") || 0) > 8192) return json({ erro: "pedido grande demais" }, 413);
        const r = await entrar(env, await req.text());
        return r.erro ? json({ erro: r.erro }, r.status) : json({ ok: true, sessao: r.sessao, nome: r.nome, foto: r.foto });
      }
      const sessao = await usuarioDa(env, req);
      if (!sessao) return json({ erro: "entre de novo na conta" }, 401);
      if (path === "/conta/dados" && req.method === "GET") return json({ itens: await lerDados(env, sessao.id) });
      if (path === "/conta/dados" && req.method === "PUT") {
        const r = await gravarDados(env, sessao.id, await req.text());
        return r.erro ? json({ erro: r.erro }, r.status) : json({ ok: true, gravados: r.gravados });
      }
      if (path === "/conta/sair" && req.method === "POST") { await sair(env, sessao); return json({ ok: true }); }
      if (path === "/conta/sair-todos" && req.method === "POST") { await sairDeTodos(env, sessao.id); return json({ ok: true }); }
      if (path === "/conta" && req.method === "DELETE") { await apagarConta(env, sessao.id); return json({ ok: true }); }
      return json({ erro: "método não permitido" }, 405);
    }
    // métricas anônimas (tipo de página e dia; sem cookie, sem IP) e administração (worker/painel.mjs)
    if (path === "/visita" && req.method === "POST") {
      if (!env.DB) return new Response(null, { status: 204, headers: cors });
      if (+(req.headers.get("content-length") || 0) > 200) return json({ erro: "pedido grande demais" }, 413);
      contaVisita(await req.text(), req);
      await gravaVisitas(env).catch(() => {});
      return new Response(null, { status: 204, headers: cors });
    }
    if (path === "/painel" || path === "/painel/eu" || path === "/painel/desbloquear") {
      if (!env.DB) return json({ erro: "banco não configurado" }, 503);
      const sessao = await usuarioDa(env, req);
      if (!sessao) return json({ erro: "Entre com a conta Google do dono." }, 401);
      if (path === "/painel/eu") return json({ codigo: sessao.id, dono: ehDono(env, sessao.id) });
      if (!ehDono(env, sessao.id)) return json({ erro: "Esta conta não é a do dono do Entre Linhas." }, 403);
      if (path === "/painel/desbloquear" && req.method === "POST") { const r = await desbloqueia(env, await req.text()); return r.erro ? json({ erro: r.erro }, r.status) : json({ ok: true, origem: r.origem }); }
      await gravaVisitas(env, true).catch(() => {});
      return json(await painel(env));
    }
    // saúde do sistema: quando cada parte trabalhou pela última vez (página #/status do site)
    if (path === "/status" && (req.method === "GET" || req.method === "HEAD")) {
      if (!env.DB) return json({ geral: "fora", itens: [], erro: "banco não configurado" }, 503);
      return new Response(JSON.stringify(await status(env)), { headers: { ...cors, "cache-control": "public, max-age=30" } });
    }
    // Mercado da torcida: elencos da Janela compartilhados (worker/mercado-torcida.mjs)
    if (path === "/janela/elenco" && req.method === "POST") {
      if (!env.DB) return json({ erro: "banco não configurado" }, 503);
      if (+(req.headers.get("content-length") || 0) > 4096) return json({ erro: "pedido grande demais" }, 413);
      const c = await cota("janela");
      if (!c.ok) return json({ erro: c.erro }, c.status);
      const r = await guardaElenco(env, (await req.text()).slice(0, 4097), req.headers.get("cf-connecting-ip") || "");
      return r.erro ? json({ erro: r.erro }, r.status) : json({ ok: true });
    }
    const jn = /^\/janela(?:\/([a-z-]{2,30}))?$/.exec(path);
    if (jn && req.method === "GET") {
      if (!env.DB) return json({ erro: "banco não configurado" }, 503);
      const r = await rankingJanela(env, jn[1] || "");
      return r.erro ? json({ erro: r.erro }, r.status) : new Response(JSON.stringify({ ok: true, ...r, status: undefined }), { headers: { ...cors, "cache-control": "public, max-age=300" } });
    }
    // jogadas descritas no Bora pro jogo: o plano em códigos, reaproveitado por quem pedir igual (worker/jogadas.mjs)
    const jg = /^\/jogadas\/([0-9a-f]{32})$/.exec(path);
    if (jg && req.method === "GET") {
      if (!env.DB) return json({ erro: "banco não configurado" }, 503);
      return jogadaComCache(env, jg[1], (r) => (r.erro ? json({ erro: r.erro }, r.status) : new Response(JSON.stringify({ ok: true, plano: r.plano, n: r.n }), { headers: { ...cors, "cache-control": "public, max-age=3600" } })));
    }
    if (jg && req.method === "POST") {
      if (!env.DB) return json({ erro: "banco não configurado" }, 503);
      if (+(req.headers.get("content-length") || 0) > 2048) return json({ erro: "pedido grande demais" }, 413);
      const c = await cota("jogada");
      if (!c.ok) return json({ erro: c.erro }, c.status);
      const r = await guardaJogada(env, jg[1], (await req.text()).slice(0, 2049));
      return r.erro ? json({ erro: r.erro }, r.status) : json({ ok: true });
    }
    // voz da torcida: "quem vence?" e Craque do jogo (worker/torcida.mjs)
    if (path === "/torcida/voto" && req.method === "POST") {
      if (!env.DB) return json({ erro: "banco não configurado" }, 503);
      if (+(req.headers.get("content-length") || 0) > 1024) return json({ erro: "pedido grande demais" }, 413);
      const c = await cota("voto");
      if (!c.ok) return json({ erro: c.erro }, c.status);
      const r = await vota(env, await req.text(), req.headers.get("cf-connecting-ip") || "");
      return r.erro ? json({ erro: r.erro }, r.status) : json({ ok: true, ...r, status: undefined });
    }
    const tc = /^\/torcida\/(\d{1,12})$/.exec(path);
    if (tc && req.method === "GET") {
      if (!env.DB) return json({ erro: "banco não configurado" }, 503);
      const r = await resultadoTorcida(env, tc[1]);
      return r.erro ? json({ erro: r.erro }, r.status) : new Response(JSON.stringify({ ok: true, ...r, status: undefined }), { headers: { ...cors, "cache-control": "public, max-age=20" } });
    }
    // bolão: palpites de placar, ranking geral e ligas entre amigos (worker/bolao.mjs). O ranking é público; o resto pede a conta.
    if (path.startsWith("/bolao/")) {
      if (!env.DB) return json({ erro: "banco não configurado" }, 503);
      if (+(req.headers.get("content-length") || 0) > 2048) return json({ erro: "pedido grande demais" }, 413);
      const sessao = await usuarioDa(env, req);
      const responde = (r) => (r.erro ? json({ erro: r.erro }, r.status) : json({ ok: true, ...r, status: undefined }));
      if (path === "/bolao/ranking" && req.method === "GET") { const q = new URL(req.url).searchParams; return responde(await ranking(env, sessao?.id, q.get("liga") || "", q.get("jogos") || "", q.get("comp") || "")); }
      // o service worker do aparelho busca os avisos do bolão (sem sessão: o endereço de push identifica o aparelho)
      if (path === "/bolao/avisos/recentes" && req.method === "POST") return responde(await recentes(env, await req.text()));
      if (!sessao) return json({ erro: "Entre com Google para participar do bolão." }, 401);
      if (path === "/bolao/eu" && req.method === "GET") return responde(await eu(env, sessao.id));
      if (path === "/bolao/apelido" && req.method === "PUT") return responde(await gravaApelido(env, sessao.id, await req.text()));
      if (path === "/bolao/palpite" && req.method === "PUT") return responde(await gravaPalpite(env, sessao.id, await req.text()));
      if (path === "/bolao/liga" && req.method === "POST") return responde(await criaLiga(env, sessao.id, await req.text()));
      if (path === "/bolao/liga/entrar" && req.method === "POST") return responde(await entraLiga(env, sessao.id, await req.text()));
      if (path === "/bolao/liga/sair" && req.method === "POST") return responde(await saiLiga(env, sessao.id, await req.text()));
      if (path === "/bolao/avisar" && req.method === "POST") return responde(await avisar(env, sessao.id, await req.text()));
      return json({ erro: "não encontrado" }, 404);
    }
    // alerta de gol: o navegador se inscreve (POST /alerta) e o service worker lê os gols recentes (GET /gols/recentes)
    if (path === "/alerta" && req.method === "POST") {
      if (!env.DB) return json({ erro: "banco não configurado" }, 503);
      if (+(req.headers.get("content-length") || 0) > 4096) return json({ erro: "inscrição grande demais" }, 413);
      const c = await cota("alerta");
      if (!c.ok) return json({ erro: c.erro }, c.status);
      const r = await inscrever(env, await req.text());
      return r.erro ? json({ erro: r.erro }, r.status) : json({ ok: true, clubes: r.clubes, tipos: r.tipos });
    }
    if (path === "/gols/recentes" && (req.method === "GET" || req.method === "HEAD")) {
      if (!env.DB) return json({ erro: "banco não configurado", gols: [] }, 503);
      return new Response(JSON.stringify({ gols: await golsRecentes(env) }), { headers: { ...cors, "cache-control": "public, max-age=10" } });
    }
    if (path === "/alerta/chave") return json({ chave: env.VAPID_PUBLICA || null });
    // agenda do favorito: calendário que o Google Agenda / iPhone assinam e atualizam sozinhos (worker/agenda.mjs)
    const ag = /^\/agenda\/([a-z-]{2,30})\.ics$/.exec(path);
    if (ag && (req.method === "GET" || req.method === "HEAD")) {
      if (!env.DB) return json({ erro: "banco não configurado" }, 503);
      const { "content-type": _ct, "cache-control": _cc, ...corsSo } = cors;
      return agenda(env, ag[1], corsSo);
    }
    // histórico dos jogos: o robô grava (POST, com a chave) e qualquer um consulta (GET)
    if (path === "/jogos") {
      if (!env.DB) return json({ erro: "banco não configurado" }, 503);
      if (req.method === "POST") {
        if (!roboAutorizado(req, env) || !(await provaDoRobo(req, env))) return json({ erro: "não autorizado" }, 401);
        const r = await gravaJogos(env, req);
        return r.erro ? json({ erro: r.erro }, r.status) : json({ ok: true, gravados: r.gravados });
      }
      if (req.method === "GET" || req.method === "HEAD") return consultaJogos(env, new URL(req.url), cors);
    }
    // dados do site no banco: o robô grava (PUT, com a chave) e qualquer um lê (GET)
    if (path.startsWith("/dados/")) {
      if (!env.DB) return json({ erro: "banco não configurado" }, 503);
      const nome = path.slice("/dados/".length).replace(/\.json$/, "");
      if (req.method === "PUT") {
        // chave do robô E prova do GitHub (worker/oidc.mjs): a chave vazada sozinha não grava nada
        if (!roboAutorizado(req, env) || !(await provaDoRobo(req, env))) return json({ erro: "não autorizado" }, 401);
        const r = await gravaArquivo(env, nome, req);
        return r.erro ? json({ erro: r.erro }, r.status) : json({ ok: true, hash: r.hash });
      }
      if (nome === "_lista") return roboAutorizado(req, env) && (await provaDoRobo(req, env)) ? json(await listaArquivos(env)) : json({ erro: "não autorizado" }, 401);
      if (req.method === "GET" || req.method === "HEAD") return serveArquivo(env, nome, req, cors);
    }
    // mesa de empréstimos da janela (worker/emprestimo.mjs): a negociação é um POST sem login e sem gravação,
    // por isso entra antes da trava abaixo (que recusa todo método que não seja leitura)
    if (path.startsWith("/emprestimo/")) return rotaEmprestimo(req, env, cors);
    // fora isso, só leitura: qualquer outro método é recusado
    if (req.method !== "GET" && req.method !== "HEAD") return new Response(null, { status: 405, headers: { ...cors, allow: "GET, HEAD, POST, OPTIONS" } });
    const espn = path.startsWith("/espn/") ? rotaEspn(path, new URL(req.url).search) : null;
    if (path.startsWith("/espn/")) return espn ? repassaEspn(espn, cors) : json({ erro: "caminho da ESPN não permitido" }, 400);
    if (path === "/em-alta") {
      if (!env.BUSCAS && !env.DB) return json({ erro: "contagem de buscas não configurada", itens: [] }, 503);
      const cache = typeof caches !== "undefined" ? caches.default : null, chave = new Request(new URL("/em-alta", req.url).toString());
      const hit = cache && (await cache.match(chave));
      if (hit) return hit;
      const dados = env.DB
        ? { updated: new Date().toISOString(), horas: 24, itens: await emAltaD1(env, Array.from({ length: 24 }, (_, i) => horaUTC(Date.now() - i * 3600e3))) }
        : await emAlta(env);
      const r = new Response(JSON.stringify(dados), { headers: { ...cors, "cache-control": "public, max-age=300" } });
      if (cache) await cache.put(chave, r.clone());
      return r;
    }
    // API do assistente do clube: temporadas passadas (ESPN, com a conta conferida) e pesquisa em assunto amplo (Wikipédia)
    if (path === "/assistente/temporada" || path === "/assistente/pesquisa") return rotaAssistente(req, env, cors);
    if (path === "/saude") return json({ ok: !!env.API_FOOTBALL_KEY, restantes, esgotado: Date.now() < bloqueadoAte });
    if (path !== "/ao-vivo") return json({ erro: "rota desconhecida" }, 404);
    if (!env.API_FOOTBALL_KEY) return json({ erro: "chave API_FOOTBALL_KEY não configurada", games: [] }, 503);
    if (Date.now() < bloqueadoAte) return json({ esgotado: true, games: [] }, 503);
    try {
      return json(await aoVivo(env));
    } catch (e) {
      // o detalhe fica no registro do Worker; quem acessa recebe uma mensagem genérica
      console.error("ao-vivo:", e && e.message);
      return json({ erro: "fonte indisponível", esgotado: Date.now() < bloqueadoAte, games: [] }, 503);
    }
  },
  // gatilho de cron (wrangler.toml, [triggers]): agendador confiável do robô de dados (ponto 6) e limpeza do banco
  async scheduled(evento, env, ctx) {
    if (evento.cron === "* * * * *") {
      // a cada minuto: placares da ESPN -> gols novos -> avisos aos inscritos (alerta de gol do favorito)
      if (env.DB) ctx.waitUntil(verificaGols(env).then(() => enviaPushes(env)).catch((e) => console.error("alertas:", e && e.message)));
      // avisos do bolão: monta a cada 5 minutos (só banco) e envia um pouco por minuto
      const min = new Date(evento.scheduledTime || Date.now()).getUTCMinutes();
      if (env.DB) ctx.waitUntil((min % 5 === 0 ? montaAvisos(env) : Promise.resolve(0)).then(() => enviaAvisos(env)).catch((e) => console.error("bolão:", e && e.message)));
      if (env.DB && min % 5 === 0) ctx.waitUntil(batimento(env).catch(() => {})); // a página de status vê que o agendador está vivo
      if (env.DB && min % 5 === 2) ctx.waitUntil(atualizaTotais(env).catch((e) => console.error("bolão totais:", e && e.message))); // totais do bolão dos jogos que acabaram
      return;
    }
    ctx.waitUntil(disparaRobo(env).then((r) => console.log("robô:", r)));
    if (env.DB) ctx.waitUntil(Promise.all([limpaAntigos(env), limpaGols(env), limpaSessoes(env), limpaAvisos(env), limpaVotos(env), limpaJanela(env), limpaJogadas(env), limpaPainel(env), limpaBloqueios(env), limpaTotais(env)]));
  },
};

/* limite real do corpo das escritas: conta os bytes que chegam (o cabeçalho content-length pode faltar, num envio em
   partes) e para no limite. O maior corpo legítimo do site é a sincronização da conta (600 KB); o robô, autenticado,
   envia os arquivos de dados e fica de fora. Devolve o pedido com o corpo já lido, ou null se passou do limite. */
export const CORPO_MAX = 700_000;
export async function limitaCorpo(req, max = CORPO_MAX) {
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS" || !req.body) return req;
  if (+(req.headers.get("content-length") || 0) > max) return null;
  const leitor = req.body.getReader(), partes = [];
  let total = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) { await leitor.cancel().catch(() => {}); return null; }
    partes.push(value);
  }
  const corpo = new Uint8Array(total);
  let i = 0;
  for (const x of partes) { corpo.set(x, i); i += x.byteLength; }
  return new Request(req, { body: corpo });
}

/* cada resposta passa pelo observador (worker/painel.mjs): tráfego da API por minuto e eventos de segurança */
export default {
  async fetch(req, env, ctx) {
    // proteção contra abuso (worker/protecao.mjs): origem bloqueada ou acima do limite nem chega ao roteador
    const base = { "access-control-allow-origin": env.ORIGEM || "*", "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" };
    const recusa = await protege(env, req, base, roboAutorizado).catch(() => null);
    const lido = recusa || roboAutorizado(req, env) ? req : await limitaCorpo(req).catch(() => null);
    const resp = recusa || (lido ? await app.fetch(lido, env) : new Response(JSON.stringify({ erro: "pedido grande demais" }), { status: 413, headers: base }));
    const obs = observa(env, req, resp).catch(() => {});
    if (ctx?.waitUntil) ctx.waitUntil(obs); else await obs;
    return resp;
  },
  scheduled: (evento, env, ctx) => app.scheduled(evento, env, ctx),
};
