/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura ec8f2ac7e5 · Entre Linhas */
/* ==========================================================================
   PLACAR — dados ao vivo
   Se a API (server/placar_api.py) estiver rodando, o site troca os dados
   gravados nos arquivos pelos atualizados: tabela, jogos, elencos e
   últimas escalações. Também liga o "Minuto a minuto" e as notícias.
   Sem a API, nada muda: o site usa os dados dos arquivos.
   ========================================================================== */
(() => {
  // quantas atualizações ao vivo já saíram (js/app.js confere ao ficar pronto: se perdeu alguma, sincroniza)
  window.PD_LIVE_N = 0;
  window.addEventListener("placar:data", () => { window.PD_LIVE_N++; });
  const API = "/api";
  const PD = window.PD;
  // no app Android (js/app-nativo.js): não há API local, o placar vem da ESPN a cada 5 s e tudo para em segundo plano
  const APP = !!window.PLACAR_APP;
  PD.pausado = false; // o app liga quando vai para segundo plano (nenhuma consulta enquanto isso)
  const parado = () => document.hidden || PD.pausado;
  // arquivos de dados que o index.html carrega antes de tudo (squads, player-stats, departamento-medico, live-data):
  // limpos antes de qualquer uso. Os demais chegam por js/dados.js, que já limpa.
  ["LIVE_DATA", "PLAYER_STATS", "SQUADS", "SQUADS_LAST", "SQUADS_META", "DM"].forEach((k) => { if (window[k] && window.SEG) window.SEG.limpa(window[k]); });

  function apply(s) {
    PD.REAL.table = s.standings; PD.defineSerieA(s.standings); PD.defineAno(s.temporada);
    if (s.scorers) PD.REAL.scorers = s.scorers;
    PD.REAL.updated = s.updated;
    PD.REAL.source = "ESPN";
    for (const k of Object.keys(PD.FIXTURES)) delete PD.FIXTURES[k];
    Object.assign(PD.FIXTURES, s.fixtures);
    PD.ROUND = s.round;
    PD.ROUNDS = Object.keys(PD.FIXTURES).map(Number).sort((a, b) => a - b);
    if (s.squads) window.SQUADS = s.squads;
    if (s.last) window.SQUADS_LAST = s.last;
    if (s.players) window.PLAYER_STATS = s.players;
    if (s.form) window.CLUB_FORM = s.form;
    window.CLUBES_LIGAS?.injeta(); // clubes das ligas de fora (js/clubes-ligas.js)
    if (s.arbitragem) window.ARBITRAGEM = s.arbitragem;
    if (s.dm) window.DM = s.dm;
    PD.LIVE = true;
  }

  /* sem a API: dados gravados a cada 30 min pelo GitHub Actions (js/live-data.js) */
  function applySnapshot(d) {
    if (!d || !d.standings) return;
    PD.REAL.table = d.standings; PD.defineSerieA(d.standings); PD.defineAno(d.temporada);
    if (d.scorers) PD.REAL.scorers = d.scorers;
    PD.REAL.updated = d.updated;
    PD.REAL.source = "ESPN";
    if (d.fixtures) {
      for (const k of Object.keys(PD.FIXTURES)) delete PD.FIXTURES[k];
      Object.assign(PD.FIXTURES, d.fixtures);
    }
    PD.ROUNDS = Object.keys(PD.FIXTURES).map(Number).sort((a, b) => a - b);
    PD.ROUND = d.round || PD.ROUND;
    if (d.arbitragem) window.ARBITRAGEM = d.arbitragem;
  }

  // a API em Python só existe no computador de quem desenvolve (server/placar_api.py)
  const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);
  async function fetchState(timeout = 2500) {
    if (APP || !LOCAL) return null; // o app e o site publicado não têm servidor local: sem pedido perdido (404)
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), timeout);
    try {
      const r = await fetch(`${API}/state`, { signal: ctl.signal, cache: "no-store" });
      return r.ok ? await SEG.json(r) : null;
    } catch { return null; } finally { clearTimeout(t); }
  }

  /* ---------------- ESPN direto do navegador ----------------
     Usado sem a API (GitHub Pages): placar ao vivo e jogos das próximas rodadas. */
  // site.web.api libera o acesso a qualquer navegador; site.api bloqueia (CORS) navegadores de computador
  const ESPN_SB = ["https://site.web.api.espn.com", "https://site.api.espn.com"].map((h) => `${h}/apis/site/v2/sports/soccer/bra.1/scoreboard`);
  const ESPN_CLUB = { 3458: "athletico-pr", 7632: "atletico-mg", 9967: "bahia", 6086: "botafogo", 6079: "bragantino", 9318: "chapecoense", 874: "corinthians", 3456: "coritiba", 2022: "cruzeiro", 819: "flamengo", 3445: "fluminense", 6273: "gremio", 1936: "internacional", 9169: "mirassol", 2029: "palmeiras", 4936: "remo", 2674: "santos", 2026: "sao-paulo", 3454: "vasco", 3457: "vitoria",
    6272: "fortaleza", 6270: "juventude", 18127: "novorizontino", 9973: "vila-nova" };
  const LAST_ROUND = 38;
  // jogo adiado chega da ESPN como "post" sem estar completo, com 0 a 0: não é resultado, volta a ser jogo por vir
  const estadoJogo = (t) => (t?.state === "post" && t.completed === false ? "pre" : t?.state);
  const kickOf = (g) => (g[4] && g[5] ? new Date(`${g[4]}T${g[5]}:00-03:00`).getTime() : null);
  const allGames = () => Object.values(PD.FIXTURES).flat();

  async function scoreboard(q = "") {
    for (const url of ESPN_SB) {
      try { return await SEG.json(await fetch(`${url}${q}`, { cache: "no-store" })); } catch { /* tenta o próximo endereço */ }
    }
    return null;
  }
  const sides = (ev) => {
    const s = {};
    ev.competitions[0].competitors.forEach((c) => (s[c.homeAway] = c));
    return { s, h: ESPN_CLUB[s.home?.team.id], a: ESPN_CLUB[s.away?.team.id] };
  };
  // situações do jogo em que o relógio da ESPN fica parado (ex.: "45'+7'" durante o intervalo)
  const STATUS_PT = { STATUS_HALFTIME: "Intervalo", STATUS_END_OF_REGULATION: "Fim do tempo normal", STATUS_OVERTIME: "Prorrogação", STATUS_HALFTIME_ET: "Intervalo da prorrogação",
    STATUS_END_OF_EXTRATIME: "Fim da prorrogação", STATUS_SHOOTOUT: "Pênaltis", STATUS_DELAYED: "Paralisado", STATUS_SUSPENDED: "Suspenso", STATUS_ABANDONED: "Abandonado", STATUS_POSTPONED: "Adiado" };
  const clockOf = (st) => STATUS_PT[st?.type?.name] || st?.displayClock;
  const liveOf = (ev) => {
    const st = ev.competitions[0].status;
    return { state: st.type.state, clock: clockOf(st), detail: st.type.shortDetail, live: st.type.state === "in" };
  };
  // data e hora de Brasília (UTC-3) a partir do horário da ESPN
  const brt = (iso) => new Date(new Date(iso).getTime() - 3 * 3600e3).toISOString();

  /* ---------------- API-Football (opcional, pelo Worker) ----------------
     Com o endereço do Worker em js/config.js, placar e lances vêm primeiro da API-Football, que costuma
     registrar o lance antes. A ESPN continua de reserva: Worker fora do ar, limite do plano esgotado
     ou jogo que a API-Football não trouxe. */
  const CFG = window.PLACAR_CONFIG || {};
  const PROXY = String(CFG.aoVivo || "").replace(/\/+$/, "");
  const PROXY_MS = Math.max(5, +CFG.intervalo || 15) * 1000;
  let proxyHit = null;
  function proxyGames() {
    if (!PROXY) return Promise.resolve(null);
    // placar e minuto a minuto pedem juntos: uma consulta serve os dois
    if (proxyHit && Date.now() - proxyHit.t < 4000) return proxyHit.p;
    const p = (async () => {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
      try {
        const r = await fetch(`${PROXY}/ao-vivo`, { cache: "no-store", signal: ctl.signal });
        if (!r.ok) return null;
        const d = await SEG.json(r);
        if (!d || !Array.isArray(d.games) || d.esgotado) return null;
        setTimeout(() => window.dispatchEvent(new Event("placar:proxy"))); // o minuto a minuto aproveita a mesma resposta
        return d;
      } catch { return null; } finally { clearTimeout(t); }
    })();
    proxyHit = { t: Date.now(), p };
    return p;
  }

  /* rodada em andamento: a primeira que ainda tem jogo por terminar (jogo adiado não segura a rodada) */
  function currentRound() {
    const rounds = Object.keys(PD.FIXTURES).map(Number).sort((a, b) => a - b);
    const done = (g) => (g[8] && g[8].state === "post") || (g[2] != null && !(g[8] && g[8].state === "in"));
    return rounds.find((r) => PD.FIXTURES[r].some((g) => g[9] !== "adiado" && !done(g))) || rounds[rounds.length - 1];
  }

  /* próximas rodadas: a ESPN não informa o número da rodada, então os jogos futuros são agrupados pela data
     (mesma regra da API: rodada nova depois de mais de 3 dias sem jogo ou quando um time voltaria a jogar;
     blocos pequenos entram na rodada seguinte e, se o time já joga nela, viram "adiado") */
  async function addUpcoming() {
    const last = Math.max(...Object.keys(PD.FIXTURES).map(Number));
    if (last >= LAST_ROUND) return;
    const base = await scoreboard();
    const today = brt(new Date().toISOString()).slice(0, 10);
    const days = [...new Set((base?.leagues?.[0]?.calendar || []).map((c) => c.slice(0, 10)).filter((d) => d >= today))];
    const known = new Set(allGames().map((g) => `${g[0]}|${g[1]}`));
    const boards = await Promise.all(days.map((d) => scoreboard(`?dates=${d.replace(/-/g, "")}`)));
    const games = [];
    boards.forEach((sb) => (sb?.events || []).forEach((ev) => {
      const { s, h, a } = sides(ev), lv = liveOf(ev), t = brt(ev.date);
      if (!h || !a || known.has(`${h}|${a}`)) return;
      known.add(`${h}|${a}`);
      const sc = lv.state === "in" || lv.state === "post";
      const hora = lv.state === "pre" && ev.competitions[0].timeValid === false ? null : t.slice(11, 16); // null = "A definir"
      games.push([h, a, sc ? +s.home.score : null, sc ? +s.away.score : null, t.slice(0, 10), hora, ev.competitions[0].venue?.fullName || null, ev.id, lv]);
    }));
    games.sort((x, y) => (x[4] + x[5]).localeCompare(y[4] + y[5]));
    const blocks = [];
    let cur = null;
    for (const g of games) {
      const day = new Date(`${g[4]}T00:00:00Z`).getTime();
      if (!cur || day - cur.last > 3 * 864e5 || ((cur.teams.has(g[0]) || cur.teams.has(g[1])) && day !== cur.last)) blocks.push((cur = { games: [], teams: new Set(), last: day }));
      cur.games.push(g); cur.teams.add(g[0]).add(g[1]); cur.last = day;
    }
    let rd = last + 1;
    blocks.forEach((b, i) => {
      const next = blocks[i + 1];
      if (b.games.length < 5 && next) {
        b.games.forEach((g) => { if (next.teams.has(g[0]) || next.teams.has(g[1])) g[9] = "adiado"; });
        next.games.unshift(...b.games);
        return;
      }
      if (rd <= LAST_ROUND) PD.FIXTURES[rd++] = b.games;
    });
    PD.ROUNDS = Object.keys(PD.FIXTURES).map(Number).sort((a, b) => a - b);
    PD.ROUND = currentRound();
  }

  /* o site espera isto antes de desenhar a primeira tela; sem a API, busca as próximas rodadas na ESPN (no máximo 4 s) */
  const timeout = (p, ms) => Promise.race([p, new Promise((res) => setTimeout(res, ms))]);
  window.PD_BOOT = location.protocol.startsWith("http")
    ? fetchState().then((s) => {
        if (s) return apply(s);
        applySnapshot(window.LIVE_DATA);
        return timeout(addUpcoming().then(() => (PD.ROUND = currentRound())).catch(() => {}), 4000);
      })
    : Promise.resolve();

  /* atualização em segundo plano a cada minuto */
  setInterval(async () => {
    if (!PD.LIVE) return;
    const s = await fetchState(8000);
    if (s) { lembrar(); apply(s); window.dispatchEvent(new Event("placar:data")); }
  }, 60000);

  /* ---------------- Placar em tempo real ----------------
     Funciona com ou sem a API: enquanto houver jogo perto do horário ou em andamento (de qualquer rodada,
     inclusive adiados), o navegador consulta o placar da ESPN (a cada 1 s com bola rolando; ritmo em "Ritmo do placar") e atualiza a página. */
  // jogo que precisa de placar ao vivo: começa em até 15 min, está rolando ou acabou há pouco sem resultado final
  const needsLive = (g, now) => {
    const k = kickOf(g), st = g[8] && g[8].state;
    if (st === "post") return false;
    if (st === "in") return true;
    // sem horário marcado (só a data): o dia inteiro, até a ESPN informar a situação. Antes esses jogos nunca
    // entravam no placar em tempo real e o resultado só aparecia com o vigia, mais de 2 h depois.
    if (!k) return !!g[4] && g[2] == null && g[4] === brt(new Date(now).toISOString()).slice(0, 10);
    return now > k - 15 * 60e3 && now < k + 3 * 3600e3;
  };

  // placar de um dia na ESPN: atualiza os jogos encontrados; true = algo mudou
  async function espnDia(day, games, skip = new Set()) {
    const sb = await scoreboard(`?dates=${day}`);
    return sb ? espnAplica(sb, games, skip) : false;
  }
  function espnAplica(sb, games, skip = new Set()) {
    let changed = false;
    for (const ev of sb.events || []) {
      const comp = ev.competitions[0], { s: side, h, a } = sides(ev);
      const g = games.find((x) => x[0] === h && x[1] === a);
      if (!g || skip.has(g)) continue;
      while (g.length < 9) g.push(null);
      const st = estadoJogo(comp.status.type);
      const before = JSON.stringify(g);
      g[7] = ev.id;
      if (st === "in" || st === "post") { g[2] = +side.home.score; g[3] = +side.away.score; }
      g[8] = { state: st, clock: clockOf(comp.status), detail: comp.status.type.shortDetail, live: st === "in", gols: golsESPN(comp) };
      if (JSON.stringify(g) !== before) changed = true;
    }
    return changed;
  }

  async function pollScores() {
    lembrar();
    const games = allGames(), now = Date.now();
    const need = games.filter((g) => needsLive(g, now));
    if (!need.length) return false;
    let changed = false;
    // 1) API-Football pelo Worker: os jogos que ela trouxer não são sobrescritos pela ESPN
    // Worker e ESPN são consultados ao mesmo tempo (antes, a ESPN só era chamada depois da resposta do Worker)
    const espnDias = [...new Set(need.map((g) => g[4].replace(/-/g, "")))];
    const boardsP = Promise.all(espnDias.map((d) => scoreboard(`?dates=${d}`)));
    const covered = new Set(), px = await proxyGames();
    for (const p of px?.games || []) {
      const g = games.find((x) => x[0] === p.home && x[1] === p.away);
      if (!g) continue;
      covered.add(g);
      while (g.length < 9) g.push(null);
      const before = JSON.stringify(g);
      if (p.state === "in" || p.state === "post") { g[2] = p.hs; g[3] = p.as; }
      g[8] = { state: p.state, clock: p.clock, detail: p.detail, live: p.state === "in", src: "API-Football", gols: golsProxy(p) };
      if (JSON.stringify(g) !== before) changed = true;
    }
    // 2) ESPN para o que faltou
    const boards = await boardsP;
    boards.forEach((sb) => { if (sb && espnAplica(sb, games, covered)) changed = true; });
    if (changed) {
      if (!PD.LIVE) PD.ROUND = currentRound(); // rodada terminou: passa para a próxima
      window.dispatchEvent(new Event("placar:data"));
    }
    return { proxy: covered.size > 0, next: px?.proximo };
  }
  /* ---------------- Tabela e artilharia em tempo real ----------------
     A tabela da ESPN (e a gravada pelo GitHub Actions) só conta jogos encerrados, e com alguns minutos de atraso.
     Para cada jogo, guarda quantos jogos cada clube tinha na tabela antes dele (enquanto ele não acabou, a tabela
     com certeza não o conta). Com a bola rolando, ou encerrado e ainda fora da tabela, o placar entra na conta.
     A artilharia faz o mesmo com os gols dos jogos que ainda não estão nas súmulas gravadas. */
  // quem marcou, pelo placar da ESPN: [id ESPN, nome, clube, gol contra, pênalti]
  function golsESPN(comp) {
    return (comp.details || []).filter((d) => d.scoringPlay).map((d) => {
      const a = (d.athletesInvolved || [])[0] || {};
      return [a.id || null, a.displayName || "", ESPN_CLUB[d.team && d.team.id] || null, !!d.ownGoal, !!d.penaltyKick];
    });
  }
  function golsProxy(p) {
    const out = [];
    for (const e of p.events || []) {
      const lado = e.for || e.side;
      if (["goal", "penalty-goal", "own-goal"].includes(e.kind)) out.push([null, e.player || "", p[lado] || null, e.kind === "own-goal", e.kind === "penalty-goal"]);
      if (e.kind === "var-cancel") { const i = out.map((x) => x[2]).lastIndexOf(p[e.side]); if (i >= 0) out.splice(i, 1); }
    }
    return out;
  }
  const keyOf = (g) => g[7] || `${g[0]}|${g[1]}|${g[4]}`;
  const antes = {};
  function lembrar() {
    const J = Object.fromEntries((PD.REAL.table || []).map((r) => [r[0], r[2]]));
    for (const g of allGames()) {
      const k = keyOf(g), st = g[8] && g[8].state;
      if (antes[k] || st === "post" || (!g[8] && g[2] != null)) continue; // já encerrado: pode já estar na tabela
      antes[k] = { [g[0]]: J[g[0]], [g[1]]: J[g[1]] };
    }
  }
  function tabelaAoVivo() {
    const base = PD.REAL.table || [];
    const rows = base.map((r) => r.slice()), by = Object.fromEntries(rows.map((r) => [r[0], r]));
    const vivo = {};
    for (const g of allGames()) {
      const st = g[8] && g[8].state, a0 = antes[keyOf(g)];
      if (!(st === "in" || st === "post") || g[2] == null || !a0) continue;
      for (const [me, op, gf, ga] of [[g[0], g[1], g[2], g[3]], [g[1], g[0], g[3], g[2]]]) {
        const r = by[me];
        if (!r || a0[me] == null || r[2] > a0[me]) continue; // a tabela já contou este jogo
        r[1] += gf > ga ? 3 : gf === ga ? 1 : 0; r[2]++; r[3] += +(gf > ga); r[4] += +(gf === ga); r[5] += +(gf < ga); r[6] += gf; r[7] += ga;
        vivo[me] = { gf, ga, op, clock: g[8].clock, fim: st === "post", casa: me === g[0] };
      }
    }
    if (!Object.keys(vivo).length) return null;
    // critérios da CBF: pontos, vitórias, saldo, gols pró (o resto do desempate segue a ordem da tabela oficial)
    rows.sort((x, y) => y[1] - x[1] || y[3] - x[3] || (y[6] - y[7]) - (x[6] - x[7]) || y[6] - x[6]);
    const pos0 = Object.fromEntries(base.map((r, i) => [r[0], i]));
    return { rows, vivo, mov: Object.fromEntries(rows.map((r, i) => [r[0], pos0[r[0]] - i])) };
  }
  const palavras = (x) => (x || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/).filter(Boolean).join(" ");
  function artilhariaAoVivo() {
    const S = window.PLAYER_STATS;
    if (!S || !S.golsClubes) return null;
    const contados = new Set(S.sumulas || []), clubs = {};
    // 4ª coluna (quando há): gols que a artilharia do ge já conta e as súmulas ainda não (server/artilharia.py)
    for (const [cid, rows] of Object.entries(S.golsClubes)) clubs[cid] = rows.map(([aid, name, g, extra]) => ({ aid, name, g, vivo: 0, cid, extra: extra || 0 }));
    for (const g of allGames()) {
      const st = g[8] && g[8].state;
      if (!(st === "in" || st === "post") || !g[8].gols || contados.has(g[7])) continue;
      for (const [aid, nome, cid, og] of g[8].gols) {
        if (og || !cid) continue; // gol contra não entra na artilharia
        const L = (clubs[cid] = clubs[cid] || []), w = palavras(nome);
        let p = (aid && L.find((x) => x.aid === aid)) || (w && L.find((x) => { const v = palavras(x.name); return v === w || v.includes(w) || w.includes(v); }));
        if (!p) L.push((p = { aid: aid || nome, name: nome, g: 0, vivo: 0, cid }));
        if (p.extra > 0) p.extra--; else p.g++; // gol que o ge já contou não entra duas vezes
        p.vivo++;
        if (st === "in") p.rolando = true;
        // contra quem marcou e em que jogos (a ficha soma isso às súmulas gravadas)
        const op = cid === g[0] ? g[1] : g[0];
        (p.adv = p.adv || {})[op] = (p.adv[op] || 0) + 1;
        (p.jogos = p.jogos || new Set()).add(keyOf(g));
        if (g[4] && (!p.ultimo || g[4] > p.ultimo)) p.ultimo = g[4];
      }
    }
    for (const L of Object.values(clubs)) L.sort((a, b) => b.g - a.g); // estável: empate mantém a ordem das súmulas
    // artilharia geral: soma os clubes de cada jogador; ele aparece pelo clube onde mais marcou
    const tot = {}, of = {};
    (S.artilheiros || []).forEach((x) => { if (x.id) of[x.id] = x.pos; });
    for (const L of Object.values(clubs)) for (const p of L) {
      const t = (tot[p.aid] = tot[p.aid] || { name: p.name, cid: p.cid, g: 0, top: 0, vivo: 0, rolando: false, adv: {}, porClube: {}, jogosGol: 0, ultimo: null });
      t.g += p.g; t.vivo += p.vivo; t.rolando = t.rolando || !!p.rolando;
      if (p.vivo) {
        for (const [op, n] of Object.entries(p.adv || {})) t.adv[op] = (t.adv[op] || 0) + n;
        t.porClube[p.cid] = { gols: p.vivo, jogos: p.jogos ? p.jogos.size : 0 };
        t.jogosGol += p.jogos ? p.jogos.size : 0;
        if (p.ultimo && (!t.ultimo || p.ultimo > t.ultimo)) t.ultimo = p.ultimo;
      }
      if (p.g > t.top) Object.assign(t, { top: p.g, cid: p.cid, name: p.name });
    }
    const geral = Object.entries(tot).sort(([ia, a], [ib, b]) => b.g - a.g || (of[ia] || 99) - (of[ib] || 99)).slice(0, 10)
      .map(([aid, t]) => [t.name, t.cid, t.g, t.vivo, t.rolando, aid]);
    const posDe = Object.fromEntries(geral.map((x, i) => [x[5], i + 1]));
    return { geral, clubs, posDe, tot };
  }
  /* tabela da ESPN direto do navegador durante a rodada (a gravada pelo GitHub Actions é de até 30 min atrás) */
  const ESPN_TABLE = "https://site.web.api.espn.com/apis/v2/sports/soccer/bra.1/standings";
  let tabelaEm = 0;
  async function tabelaFresca() {
    const now = Date.now();
    const rodada = allGames().some((g) => { const k = kickOf(g); return k && now > k - 15 * 60e3 && now < k + 5 * 3600e3; });
    if (!rodada || now - tabelaEm < 120e3 || !PD.REAL.table) return false;
    tabelaEm = now;
    try {
      const d = await SEG.json(await fetch(ESPN_TABLE, { cache: "no-store" }));
      const old = Object.fromEntries(PD.REAL.table.map((r) => [r[0], r]));
      const rows = d.children[0].standings.entries.map((e) => {
        const cid = ESPN_CLUB[e.team.id], s = Object.fromEntries(e.stats.map((x) => [x.name, x.value])), o = old[cid];
        return cid && o && [+s.rank || 99, [cid, +s.points, +s.gamesPlayed, +s.wins, +s.ties, +s.losses, +s.pointsFor, +s.pointsAgainst, o[8], o[9], o[10]]];
      }).filter(Boolean).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      if (rows.length !== PD.REAL.table.length) return false;
      const mudou = JSON.stringify(rows) !== JSON.stringify(PD.REAL.table);
      lembrar(); // o "antes" dos jogos ainda não registrados sai da tabela anterior
      PD.REAL.table = rows;
      return mudou;
    } catch { return false; }
  }
  PD.aoVivoTabela = tabelaAoVivo;
  PD.aoVivoArtilharia = artilhariaAoVivo;

  /* ---------------- Vigia: dados que ficaram para trás ----------------
     A aba pode ficar aberta por horas (computador dormindo, aba em segundo plano, sem internet): o jogo ficava
     "ao vivo, 63'" para sempre e o jogo seguinte nunca ganhava resultado. O vigia confere a coerência dos dados
     a cada 2 min e sempre que a aba volta a aparecer, a internet volta ou a página sai do cache do navegador:
       - jogo "ao vivo" ou "a disputar" que começou há mais de 2h15 (um jogo dura ~2 h com intervalo e acréscimos);
       - arquivo gravado (js/live-data.js) com mais de 40 min: relê a versão publicada pelo robô.
     O que estiver velho é corrigido na hora pela ESPN (o placar do dia daquele jogo) e o problema fica registrado
     em PD.vigia (o que foi visto, o que foi corrigido e quando). */
  const VELHO_JOGO = 135 * 60e3, VELHO_ARQUIVO = 40 * 60e3, RODA = 120e3;
  const ordemSt = (g) => (g[8]?.state === "post" ? 2 : g[8]?.state === "in" ? 1 : g[2] != null && !g[8] ? 2 : 0);
  const quandoGravado = (u) => { const m = /(\d{2})\/(\d{2})\/(\d{4})\D+(\d{2}):(\d{2})/.exec(u || ""); return m ? new Date(`${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}:00-03:00`).getTime() : 0; };
  const vigia = (PD.vigia = { rodadas: 0, ultima: null, problemas: [], corrigidos: 0, arquivo: null });
  function parados(now = Date.now()) {
    return allGames().filter((g) => {
      const k = kickOf(g);
      return k && ordemSt(g) < 2 && now > k + VELHO_JOGO && now < k + 4 * 864e5;
    });
  }
  // relê js/live-data.js (só sem a API) e junta: o placar mais adiantado vence (encerrado > ao vivo > a disputar)
  let relendo = null;
  function relerArquivo() {
    if (relendo) return relendo;
    const velho = window.LIVE_DATA;
    relendo = DADOS.carrega("live-data", { fresco: true }).then((d) => (d && d !== velho ? juntar(d) : false))
      .finally(() => setTimeout(() => (relendo = null), 1000));
    return relendo;
  }
  function juntar(d) {
    if (!d || !d.standings || quandoGravado(d.updated) <= quandoGravado(PD.REAL.updated)) return false;
    lembrar();
    let mudou = false;
    const meus = new Map(allGames().map((g) => [`${g[0]}|${g[1]}`, g]));
    for (const [rd, lista] of Object.entries(d.fixtures || {})) {
      for (const n of lista) {
        const g = meus.get(`${n[0]}|${n[1]}`);
        if (!g) { (PD.FIXTURES[rd] = PD.FIXTURES[rd] || []).push(n); mudou = true; continue; }
        if (ordemSt(n) >= ordemSt(g) && JSON.stringify(n) !== JSON.stringify(g)) { g.splice(0, g.length, ...n); mudou = true; }
      }
    }
    PD.REAL.table = d.standings; PD.defineSerieA(d.standings); PD.defineAno(d.temporada);
    if (d.scorers) PD.REAL.scorers = d.scorers;
    PD.REAL.updated = d.updated;
    if (d.arbitragem) window.ARBITRAGEM = d.arbitragem;
    PD.ROUNDS = Object.keys(PD.FIXTURES).map(Number).sort((a, b) => a - b);
    return true;
  }
  let vigiando = null, vigiaEm = 0, relidoEm = 0;
  function vigiar(motivo = "rotina") {
    if (vigiando) return vigiando;
    vigiando = (async () => {
      await window.PD_BOOT;
      const now = Date.now();
      vigiaEm = now;
      vigia.rodadas++;
      vigia.ultima = new Date(now).toISOString();
      let mudou = false;
      // 1) arquivo gravado velho: relê o publicado
      // (no máximo a cada 10 min: com o robô do GitHub atrasado, não baixa o mesmo arquivo de novo a cada rodada)
      if (!PD.LIVE && now - quandoGravado(PD.REAL.updated) > VELHO_ARQUIVO && now - relidoEm > 10 * 60e3) {
        relidoEm = now;
        const novo = await relerArquivo();
        vigia.arquivo = { gravado: PD.REAL.updated, relido: vigia.ultima, novo };
        mudou ||= novo;
      }
      // 2) jogos parados no tempo: placar do dia na ESPN
      const lista = parados(now);
      if (lista.length) {
        const nomes = lista.map((g) => `${g[0]} x ${g[1]} (${g[8]?.state || "sem placar"}${g[8]?.clock ? ` ${g[8].clock}` : ""})`);
        vigia.problemas.push({ quando: vigia.ultima, motivo, jogos: nomes });
        if (vigia.problemas.length > 20) vigia.problemas.shift();
        const games = allGames();
        for (const day of new Set(lista.map((g) => g[4].replace(/-/g, "")))) if (await espnDia(day, games)) mudou = true;
        const resolvidos = lista.filter((g) => ordemSt(g) === 2).length;
        vigia.corrigidos += resolvidos;
        console.info(`[vigia] ${lista.length} jogo(s) parado(s) no tempo (${motivo}): ${nomes.join(", ")} · ${resolvidos} corrigido(s)`);
      }
      if (mudou) {
        lembrar();
        if (!PD.LIVE) PD.ROUND = currentRound();
        window.dispatchEvent(new Event("placar:data"));
      }
      return mudou;
    })().finally(() => (vigiando = null));
    return vigiando;
  }
  PD.vigiar = vigiar;
  // a cada 2 min; e na hora em que a aba volta (o computador acordou), a internet voltou ou a página saiu do cache
  setInterval(() => { if (!PD.pausado) vigiar("rotina"); }, RODA);
  const voltou = (m) => () => { if (document.visibilityState !== "hidden" && Date.now() - vigiaEm > 5000) vigiar(m); };
  document.addEventListener("visibilitychange", voltou("aba voltou"));
  window.addEventListener("placar:volta", voltou("app voltou"));
  addEventListener("online", voltou("internet voltou"));
  addEventListener("focus", voltou("janela em foco"));
  addEventListener("pageshow", (e) => e.persisted && vigiar("página restaurada"));
  window.PD_BOOT?.then(() => vigiar("abertura"));

  /* Ritmo do placar em tempo real. Antes: a cada 12 s, e com a aba em segundo plano o navegador espaçava
     para 1 vez por minuto (o gol aparecia, em média, 6 s depois de estar na ESPN, e até 1 min com a aba escondida).
     Agora, com bola rolando, consulta a cada 0,8 s: a ESPN guarda o placar por 1 a 2 s (Cache-Control: max-age=1-2),
     então o placar novo aparece em menos de 1 s depois de chegar lá. A resposta do dia tem uns 4 KB (comprimida).
       - aba escondida: a cada 3 s (o som do gol continua tocando na hora);
       - economia de dados ligada ou internet 2G/3G: a cada 4 s;
       - nos 15 min antes do apito (ou jogo sem horário no dia): a cada 5 s;
       - nenhum jogo perto: a cada 1 min.
     O relógio roda num Worker (js/relogio.js): com a aba em segundo plano, o navegador espaça os timers da página
     para 1 vez por minuto, mas não os de um Worker. */
  const RITMO = APP
    ? { vivo: 5000, escondido: 60000, economia: 8000, antes: 15000, parado: 60000 } // app: modo reserva, sem Worker
    : { vivo: 800, escondido: 3000, economia: 4000, antes: 5000, parado: 60000 };
  const economia = () => { const c = navigator.connection; return !!(c && (c.saveData || /(^|-)(2g|3g)$/.test(c.effectiveType || ""))); };
  function ritmo(r) {
    if (!r) return RITMO.parado;
    const vivo = allGames().some((g) => g[8] && g[8].state === "in");
    const base = !vivo ? RITMO.antes : document.hidden ? RITMO.escondido : economia() ? RITMO.economia : RITMO.vivo;
    // com o Worker: consulta logo depois que ele tiver placar novo (a ESPN segue no ritmo acima como reserva)
    return r.proxy && r.next != null ? Math.min(base, Math.max(1000, r.next + 300)) : base;
  }
  const espera = (() => {
    let w = null, n = 0;
    const pend = new Map();
    try {
      w = new Worker("js/relogio.js");
      w.onmessage = (e) => { const f = pend.get(e.data); pend.delete(e.data); f && f(); };
      w.onerror = () => { w = null; pend.forEach((f) => f()); pend.clear(); };
    } catch { w = null; }
    return (ms) => new Promise((res) => {
      if (!w) return setTimeout(res, ms);
      const id = ++n; pend.set(id, res); w.postMessage({ id, ms });
    });
  })();
  let acorda = null;
  PD.ritmo = { RITMO, consultas: 0, ultima: null, intervalo: null };
  (async function loop() {
    await window.PD_BOOT;
    for (;;) {
      // app em segundo plano: nenhuma consulta até voltar (placar:volta acorda o laço)
      while (PD.pausado) await new Promise((res) => (acorda = res));
      lembrar();
      const t0 = Date.now();
      const r = await pollScores().catch(() => false);
      PD.ritmo.consultas++; PD.ritmo.ultima = t0;
      if (await tabelaFresca()) window.dispatchEvent(new Event("placar:data"));
      const ms = ritmo(r);
      PD.ritmo.intervalo = ms;
      // a aba voltou a aparecer: não espera o resto do intervalo (que pode ser de 1 min)
      await Promise.race([espera(Math.max(0, ms - (Date.now() - t0))), new Promise((res) => (acorda = res))]);
      acorda = null;
    }
  })();
  document.addEventListener("visibilitychange", () => { if (!document.hidden && acorda) acorda(); });
  window.addEventListener("placar:volta", () => { if (acorda) acorda(); });

  /* ---------------- Minuto a minuto ---------------- */
  const ic = (n) => (window.GFX?.icone ? GFX.icone(n, 16) : "•");
  const ICO = { get goal() { return ic("bola"); }, get "yellow-card"() { return ic("amarelo"); }, get "red-card"() { return ic("vermelho"); }, get substitution() { return ic("troca"); }, get status() { return ic("relogio"); }, get panorama() { return ic("grafico"); } };
  const streams = new Set();

  function lineHTML(l) {
    return `<li class="mam-l ${l.type}"><span class="mam-min">${SEG.esc(l.min || "")}</span><span class="mam-ico">${ICO[l.type] || "•"}</span><p>${SEG.esc(l.text)}</p></li>`;
  }

  // resumo do jogo no topo da partida, como nos apps de resultado: quem marcou, em que minuto, e quem foi expulso
  const esc = SEG.esc;
  function paintMarks(n) {
    const box = document.querySelector(".match-hero [data-marks]");
    if (!box || !n || !n.marks) return;
    const ico = { gol: "⚽", pen: "⚽", og: "⚽", red: "🟥" };
    const tag = { pen: " (pên.)", og: " (contra)" };
    const col = (s) => n.marks.filter((x) => x.s === s).map((x) => `<li class="${x.k}"><span class="mk-i" aria-hidden="true">${ico[x.k]}</span><span>${esc(x.p || "—")}${tag[x.k] || ""}</span><b>${esc(x.m || "")}</b></li>`).join("");
    const h = col("h"), a = col("a");
    box.innerHTML = h || a ? `<ul class="mk h" aria-label="Lances do mandante">${h}</ul><span class="mk-sep" aria-hidden="true"></span><ul class="mk a" aria-label="Lances do visitante">${a}</ul>` : "";
    box.hidden = !(h || a);
  }
  function head(n) {
    const live = n.state === "in";
    return `<div class="mam-head"><span class="${live ? "pill" : "pill muted"}">${live ? `Ao vivo · ${SEG.esc(n.clock || "")}` : n.state === "post" ? "Encerrado" : "Ainda não começou"}</span>
      <b>${SEG.esc(n.home.name)} ${SEG.esc(n.home.score)} x ${SEG.esc(n.away.score)} ${SEG.esc(n.away.name)}</b></div>`;
  }

  /* narração própria a partir dos lances da súmula da ESPN (a mesma regra da API em Python) */
  async function narrate(eid, liga, nomes = {}) {
    let d = null;
    for (const lg of liga ? [liga] : ["bra.1", "bra.copa_do_brazil", "conmebol.libertadores", "conmebol.sudamericana"]) {
      try {
        const r = await SEG.json(await fetch(`https://site.web.api.espn.com/apis/site/v2/sports/soccer/${lg}/summary?event=${eid}`, { cache: "no-store" }));
        if (r.header) { d = r; break; }
      } catch { /* tenta a próxima competição */ }
    }
    if (!d) return null;
    const comp = d.header.competitions[0];
    const home = comp.competitors.find((c) => c.homeAway === "home"), away = comp.competitors.find((c) => c.homeAway === "away");
    if (nomes.h) home.team.displayName = nomes.h; // o nome usado no site (a ESPN escreve em inglês)
    if (nomes.a) away.team.displayName = nomes.a;
    const tname = Object.fromEntries(comp.competitors.map((c) => [c.team.id, c.team.displayName]));
    const score = { [home.team.id]: 0, [away.team.id]: 0 };
    const placar = () => `${tname[home.team.id]} ${score[home.team.id]} x ${score[away.team.id]} ${tname[away.team.id]}`;
    const lines = [], marks = [];
    const sideOf = (tid) => (tid === home.team.id ? "h" : tid === away.team.id ? "a" : null);
    (d.keyEvents || []).forEach((k, i) => {
      const typ = k.type?.type || "", clock = k.clock?.displayValue || "", tid = k.team?.id, team = tname[tid] || "";
      const ps = (k.participants || []).map((p) => p.athlete.displayName);
      let text = null, kind = typ;
      if (typ === "kickoff") [text, kind] = ["Rola a bola! Começa a partida.", "status"];
      else if (typ === "halftime") [text, kind] = [`Fim do primeiro tempo. ${placar()}.`, "status"];
      else if (typ === "start-2nd-half") [text, kind] = ["Bola rolando para o segundo tempo.", "status"];
      else if (["end-regular-time", "full-time", "end-of-game"].includes(typ)) [text, kind] = [`Fim de jogo! ${placar()}.`, "status"];
      else if (k.scoringPlay && tid in score) {
        score[tid]++;
        marks.push({ s: sideOf(tid), p: ps[0] || "", m: clock, k: typ === "own-goal" ? "og" : typ.includes("penalty") ? "pen" : "gol" });
        if (typ === "own-goal") text = `GOL do ${team}! ${ps[0] || "O adversário"} manda contra o próprio gol. ${placar()}.`;
        else if (typ.includes("penalty")) text = `GOL do ${team}! ${ps[0] || ""} cobra o pênalti e marca. ${placar()}.`;
        else text = `GOL do ${team}! ${ps[0] || ""} marca${typ.includes("header") ? " de cabeça" : ""}${ps[1] ? `, com assistência de ${ps[1]}` : ""}. ${placar()}.`;
        kind = "goal";
      } else if (typ === "yellow-card") text = `Cartão amarelo para ${ps[0] || "jogador"} (${team}).`;
      else if (typ === "red-card" || typ === "second-yellow-card") { [text, kind] = [`Expulso! ${ps[0] || "Jogador"} (${team}) recebe o vermelho e deixa o ${team} com um a menos.`, "red-card"]; marks.push({ s: sideOf(tid), p: ps[0] || "", m: clock, k: "red" }); }
      else if (typ === "substitution" && ps.length >= 2) text = `Substituição no ${team}: entra ${ps[0]}, sai ${ps[1]}.`;
      else if (typ === "start-delay") [text, kind] = ["Jogo paralisado.", "status"];
      else if (typ === "end-delay") [text, kind] = ["Partida reiniciada.", "status"];
      else if (typ === "penalty---missed" || typ === "penalty-missed") text = `Perdeu! ${ps[0] || "O batedor"} (${team}) desperdiça o pênalti.`;
      // a ESPN às vezes repete o mesmo lance (ex.: "Jogo paralisado" duas vezes no mesmo minuto)
      const last = lines[lines.length - 1];
      if (text && !(last && last.text === text && last.min === clock)) lines.push({ id: `${eid}-${i}`, min: clock, type: kind, text });
    });
    const st = comp.status;
    return { state: st.type.state, clock: clockOf(st), detail: st.type.shortDetail,
      home: { name: home.team.displayName, score: +home.score || 0 }, away: { name: away.team.displayName, score: +away.score || 0 }, lines, marks };
  }

  /* narração própria a partir dos lances da API-Football (já organizados pelo Worker) */
  function narrateProxy(p) {
    const nome = (c) => PD.byId[c]?.name || c;
    const N = { home: nome(p.home), away: nome(p.away) }, sc = { home: 0, away: 0 };
    const placar = () => `${N.home} ${sc.home} x ${sc.away} ${N.away}`;
    const lines = [], marks = [];
    const S = { home: "h", away: "a" };
    for (const e of p.events || []) {
      const team = N[e.side] || "";
      if (["goal", "penalty-goal", "own-goal"].includes(e.kind)) marks.push({ s: S[e.for || e.side], p: e.player || "", m: e.min, k: e.kind === "own-goal" ? "og" : e.kind === "penalty-goal" ? "pen" : "gol", id: `${e.elapsed}-${e.extra}-${e.player}` });
      if (e.kind === "var-cancel") { const i = marks.map((x) => x.s).lastIndexOf(S[e.side]); if (i >= 0) marks.splice(i, 1); }
      if (e.kind === "red") marks.push({ s: S[e.side], p: e.player || "", m: e.min, k: "red" });
      let text = null, type = "status";
      if (e.kind === "kickoff") text = "Rola a bola! Começa a partida.";
      else if (e.kind === "halftime") text = `Fim do primeiro tempo. ${placar()}.`;
      else if (e.kind === "second-half") text = "Bola rolando para o segundo tempo.";
      else if (e.kind === "full-time") text = `Fim de jogo! ${placar()}.`;
      else if (e.kind === "goal" || e.kind === "penalty-goal" || e.kind === "own-goal") {
        sc[e.for || e.side]++; type = "goal";
        const quem = N[e.for || e.side];
        text = e.kind === "own-goal" ? `GOL do ${quem}! ${e.player || "O adversário"} manda contra o próprio gol. ${placar()}.`
          : e.kind === "penalty-goal" ? `GOL do ${quem}! ${e.player} cobra o pênalti e marca. ${placar()}.`
          : `GOL do ${quem}! ${e.player} marca${e.assist ? `, com assistência de ${e.assist}` : ""}. ${placar()}.`;
      } else if (e.kind === "var-cancel") {
        if (sc[e.side] > 0) sc[e.side]--;
        text = `O VAR anula o gol do ${team}. ${placar()}.`;
      } else if (e.kind === "missed-penalty") { type = "missed"; text = `Perdeu! ${e.player || "O batedor"} (${team}) desperdiça o pênalti.`; }
      else if (e.kind === "yellow") { type = "yellow-card"; text = `Cartão amarelo para ${e.player || "jogador"} (${team}).`; }
      else if (e.kind === "red") { type = "red-card"; text = `Expulso! ${e.player || "Jogador"} (${team}) recebe o vermelho e deixa o ${team} com um a menos.`; }
      else if (e.kind === "sub") { type = "substitution"; text = `Substituição no ${team}: entra ${e.assist || "?"}, sai ${e.player || "?"}.`; }
      // id pelo conteúdo: lance registrado com atraso não duplica os outros
      if (text) lines.push({ id: `af-${e.kind}-${e.elapsed}-${e.extra}-${e.side || ""}-${e.player || ""}`, min: e.min, type, text });
    }
    return { state: p.state, clock: p.clock, detail: p.detail, source: "API-Football",
      home: { name: N.home, score: p.hs ?? 0 }, away: { name: N.away, score: p.as ?? 0 }, lines, marks };
  }

  /* sem a API local: API-Football (se configurada e se trouxe o jogo) ou ESPN */
  async function loadMam(id, h, a, lg, nomes) {
    if (lg) { const n = await narrate(id, lg, nomes).catch(() => null); return n && Object.assign(n, { source: "ESPN" }); }
    const px = await proxyGames();
    const p = px?.games.find((g) => g.home === h && g.away === a && g.events);
    if (p) return narrateProxy(p);
    if (!id) return null;
    const n = await narrate(id).catch(() => null);
    return n && Object.assign(n, { source: "ESPN" });
  }

  async function mountMam(el) {
    const id = el.dataset.mam, { h, a, lg } = el.dataset, nomes = { h: el.dataset.nh, a: el.dataset.na }, LOCAL = PD.LIVE && !lg; // a API local só narra a Série A e as copas
    const list = el.querySelector(".mam-list"), top = el.querySelector(".mam-top"), src = el.querySelector(".mam-src");
    let n;
    if (LOCAL) {
      try { n = await SEG.json(await fetch(`${API}/minuto-a-minuto/${id}`, { cache: "no-store" })); } catch { n = null; }
    } else {
      n = await loadMam(id, h, a, lg, nomes);
    }
    if (!n && !id) { list.innerHTML = `<li class="mam-empty">A narração começa com a bola rolando.</li>`; return; }
    if (!n || !n.lines) { list.innerHTML = `<li class="mam-empty">Narração indisponível agora.</li>`; return; }
    let fonte = n.source;
    if (src && fonte) src.textContent = `lances: ${fonte} · narração: Entre Linhas`;
    top.innerHTML = head(n);
    paintMarks(n);
    const seen = new Set();
    const add = (lines, fresh) => lines.forEach((l) => {
      if (seen.has(l.id)) return;
      seen.add(l.id);
      list.insertAdjacentHTML("afterbegin", lineHTML(l));
      if (fresh) list.firstElementChild.classList.add("fresh");
    });
    list.innerHTML = n.lines.length ? "" : `<li class="mam-empty">${n.state === "pre" ? "A narração começa com a bola rolando." : "Sem lances registrados."}</li>`;
    add(n.lines.filter((l) => l.type !== "panorama"), false);
    // página aberta antes do apito: sem a API local, já fica esperando a bola rolar (a partir de 15 min antes)
    const kick = +el.dataset.kick || 0, soon = n.state === "pre" && kick && Date.now() > kick - 15 * 60e3;
    if (n.state !== "in" && !(soon && !LOCAL)) return;
    if (!LOCAL) {
      // sem a API: com o Worker, atualiza junto com cada resposta dele; com a ESPN, a cada 4 s
      let busy = false;
      const tick = async () => {
        if (!el.isConnected) return stop();
        if (busy) return;
        busy = true;
        const p = await loadMam(id, h, a, lg, nomes).finally(() => (busy = false));
        if (!p) return;
        top.innerHTML = head(p);
        paintMarks(p);
        if (p.source !== fonte) {
          // trocou de fonte no meio do jogo (ex.: limite da API-Football): redesenha a lista inteira
          fonte = p.source; seen.clear(); list.innerHTML = "";
          if (src) src.textContent = `lances: ${fonte} · narração: Entre Linhas`;
          add(p.lines, false);
        }
        const empty = list.querySelector(".mam-empty"); if (empty) empty.remove();
        add(p.lines, true);
        if (p.state === "post") stop();
      };
      // ESPN: a cada 4 s com a página à vista (antes 20 s) e na hora em que o placar muda (gol visto no placar do dia)
      const timer = setInterval(() => { if (!parado()) tick(); }, APP ? 5000 : 4000);
      const stop = () => { clearInterval(timer); window.removeEventListener("placar:proxy", tick); window.removeEventListener("placar:data", tick); };
      if (PROXY) window.addEventListener("placar:proxy", tick);
      window.addEventListener("placar:data", tick);
      streams.add({ close: stop });
      return;
    }
    // ao vivo: cada lance novo chega pelo canal de eventos do servidor
    const es = new EventSource(`${API}/minuto-a-minuto/${id}/stream`);
    streams.add(es);
    es.onmessage = (e) => {
      const p = SEG.le(e.data);
      top.innerHTML = head(p);
      paintMarks(p);
      const empty = list.querySelector(".mam-empty"); if (empty) empty.remove();
      add(p.lines, true);
      if (p.state === "post") es.close();
    };
  }

  /* ---------------- Notícias ---------------- */
  async function mountNews(el) {
    const club = el.dataset.news;
    try {
      const r = PD.LIVE ? await SEG.json(await fetch(`${API}/news?club=${club}`, { cache: "no-store" })) : { items: window.LIVE_DATA?.news?.[club] || [] };
      const items = (r.items || []).slice(0, 6);
      if (!items.length) { el.querySelector("ul").innerHTML = `<li class="mam-empty">Nenhuma notícia nas últimas horas.</li>`; return; }
      const ago = (ts) => { const m = Math.round((Date.now() / 1000 - ts) / 60); return m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.round(m / 60)} h` : `há ${Math.round(m / 1440)} d`; };
      el.querySelector("ul").innerHTML = items.map((x) => `<li><a href="${SEG.esc(SEG.url(x.link))}" target="_blank" rel="noopener noreferrer"><b>${SEG.esc(x.title)}</b><small>${SEG.esc(x.source)} · ${ago(x.ts)}${x.tag && x.tag !== "clube" ? ` · ${SEG.esc(x.tag)}` : ""}</small></a></li>`).join("");
    } catch {
      el.remove();
    }
  }

  /* ---------------- Retrospecto (últimos 5 e próximos 5) direto da ESPN ----------------
     Sem a API, a página do clube busca a agenda atualizada das 4 competições (mesma regra da API). */
  // também estaduais e supercopas (a ESPN não cobre Paranaense, Baiano, Catarinense nem Paraense)
  const LEAGUES = { "bra.1": "Brasileirão", "bra.2": "Série B", "bra.copa_do_brazil": "Copa do Brasil", "conmebol.libertadores": "Libertadores", "conmebol.sudamericana": "Sul-Americana",
    "conmebol.recopa": "Recopa", "bra.supercopa_do_brazil": "Supercopa", "bra.camp.carioca": "Carioca", "bra.camp.paulista": "Paulistão", "bra.camp.mineiro": "Mineiro", "bra.camp.gaucho": "Gauchão" };
  const STAGE_PT = { Semifinals: "Semifinal", Final: "Final", Finals: "Final", Quarterfinals: "Quartas de final", "Round of 16": "Oitavas de final", "Group Stage": "Fase de grupos", "Knockout Round Playoffs": "Playoffs" };
  const ESPN_ID = Object.fromEntries(Object.entries(ESPN_CLUB).map(([k, v]) => [v, k]));
  const scoreOf = (c) => (c.score && typeof c.score === "object" ? [+c.score.value, c.score.shootoutScore] : [c.score === "" || c.score == null ? null : +c.score, null]);

  async function fetchForm(cid) {
    const espn = ESPN_ID[cid], past = [], next = [];
    const anos = [...new Set([PD.ano(), new Date().getFullYear()])]; // em janeiro: a temporada do site e os estaduais do ano novo
    const urls = Object.keys(LEAGUES).flatMap((lg) => anos.flatMap((ano) => ["", "&fixture=true"].map((fx) => [lg, `https://site.web.api.espn.com/apis/site/v2/sports/soccer/${lg}/teams/${espn}/schedule?season=${ano}${fx}`])));
    const res = await Promise.all(urls.map(([lg, u]) => fetch(u, { cache: "no-store" }).then(SEG.json).then((d) => [lg, d]).catch(() => [lg, null])));
    if (res.every(([, d]) => !d)) return null;
    for (const [lg, d] of res) {
      for (const ev of d?.events || []) {
        const comp = ev.competitions[0], me = comp.competitors.find((c) => c.team.id === espn), op = comp.competitors.find((c) => c.team.id !== espn);
        if (!me || !op) continue;
        const t = brt(ev.date), st = estadoJogo(comp.status.type), adiado = st !== comp.status.type.state;
        const e = { id: ev.id, lg, date: t.slice(0, 10), time: t.slice(11, 16), comp: LEAGUES[lg], stage: lg === "bra.1" ? "" : STAGE_PT[ev.seasonType?.name] || "",
          home: me.homeAway === "home", opp: op.team.displayName, oppId: ESPN_CLUB[op.team.id] || null, oppLogo: op.team.logos?.[0]?.href, state: st, venue: comp.venue?.fullName };
        if (adiado || (st === "pre" && comp.timeValid === false)) e.time = null; // horário ainda não definido
        if (st === "in") Object.assign(e, { gf: scoreOf(me)[0], ga: scoreOf(op)[0], clock: clockOf(comp.status) });
        if (st === "post") {
          const [gf, pf] = scoreOf(me), [ga, pa] = scoreOf(op);
          Object.assign(e, { gf, ga, res: gf > ga ? "V" : gf < ga ? "D" : "E" });
          if (pf != null && pa != null) e.pen = [+pf, +pa];
        }
        (st === "post" ? past : next).push(e);
      }
    }
    const uniq = (xs) => [...new Map(xs.map((x) => [x.id, x])).values()];
    const key = (x) => x.date + (x.time || "99:99");
    const P = uniq(past).sort((a, b) => key(a).localeCompare(key(b))), N = uniq(next).sort((a, b) => key(a).localeCompare(key(b)));
    return { last: P.slice(-5).reverse(), next: N.slice(0, 5), all: [...P, ...N] };
  }

  // guarda por 5 min: a página do clube é redesenhada a cada lance ao vivo e não precisa baixar tudo de novo
  const formCache = new Map();
  const cachedForm = (cid) => {
    const hit = formCache.get(cid);
    if (hit && Date.now() - hit.t < 5 * 60e3) return hit.p;
    const p = fetchForm(cid).catch(() => null);
    formCache.set(cid, { t: Date.now(), p });
    return p;
  };

  /* ---------------- Estatísticas rápidas de um jogo (calendário do clube) ----------------
     Com a API: /api/jogo. Sem ela: o resumo da ESPN direto do navegador (mesma leitura da API).
     Guardadas por 1 min (jogo rolando) ou pela visita inteira (encerrado). */
  const STATS_JOGO = [["possessionPct", "Posse de bola", "%"], ["totalShots", "Finalizações", ""], ["shotsOnTarget", "Finalizações no gol", ""],
    ["wonCorners", "Escanteios", ""], ["foulsCommitted", "Faltas", ""], ["offsides", "Impedimentos", ""], ["saves", "Defesas do goleiro", ""],
    ["passPct", "Passes certos", "%"], ["yellowCards", "Cartões amarelos", ""], ["redCards", "Cartões vermelhos", ""]];
  const GOL_TIPOS = new Set(["goal", "penalty---scored", "own-goal", "goal---header", "goal---free-kick", "goal---volley"]);
  const txt = (x, n = 60) => String(x || "").replace(/[<>]/g, "").slice(0, n);
  function lerResumo(d, eid, lg) {
    const comp = d.header?.competitions?.[0] || {}, lados = {};
    (comp.competitors || []).forEach((c) => (lados[c.homeAway] = c));
    const st = comp.status?.type || {}, times = {};
    for (const t of d.boxscore?.teams || []) {
      const side = t.team?.id === lados.home?.team?.id ? "home" : "away";
      times[side] = Object.fromEntries((t.statistics || []).map((x) => [x.name, x.displayValue]));
    }
    const num = (v, u) => { const f = parseFloat(v); if (!Number.isFinite(f)) return null; return u === "%" ? Math.round(f <= 1 ? f * 100 : f) : Math.trunc(f); };
    const stats = [];
    for (const [k, rot, u] of STATS_JOGO) { const h = num(times.home?.[k], u), a = num(times.away?.[k], u); if (h != null && a != null) stats.push([rot, h, a, u]); }
    const ida = { [lados.home?.team?.id]: "home", [lados.away?.team?.id]: "away" }, gols = [], vermelhos = [];
    for (const k of d.keyEvents || []) {
      const tipo = k.type?.type || "", q = (k.athletesInvolved || k.participants || [{}])[0] || {};
      const it = { min: txt(k.clock?.displayValue, 10), nome: txt((q.athlete || q).displayName, 40), lado: ida[k.team?.id] || null };
      if (GOL_TIPOS.has(tipo) || (k.scoringPlay && tipo.includes("goal"))) gols.push({ ...it, pen: tipo.includes("penalty"), contra: tipo === "own-goal" });
      else if (tipo === "red-card") vermelhos.push(it);
    }
    const info = d.gameInfo || {}, v = info.venue || {}, sc = (c) => scoreOf(c || {})[0];
    return { event: eid, lg, state: st.state, clock: st.state === "in" ? clockOf(comp.status) : null,
      home: { club: ESPN_CLUB[lados.home?.team?.id] || null, nome: txt(lados.home?.team?.displayName), gols: sc(lados.home) },
      away: { club: ESPN_CLUB[lados.away?.team?.id] || null, nome: txt(lados.away?.team?.displayName), gols: sc(lados.away) },
      estadio: txt(v.fullName, 80) || null, cidade: txt(v.address?.city, 40) || null, publico: info.attendance || null,
      arbitro: txt(info.officials?.[0]?.displayName) || null, stats, gols, vermelhos, fonte: "ESPN" };
  }
  const jogoCache = new Map();
  function jogo(eid, lg) {
    if (!/^\d{4,12}$/.test(String(eid)) || !(LEAGUES[lg] || window.MUNDO?.porLg[lg])) return Promise.resolve(null);
    const k = `${eid}|${lg}`, hit = jogoCache.get(k);
    if (hit && (hit.fim || Date.now() - hit.t < 60e3)) return hit.p;
    const p = (async () => {
      if (PD.LIVE && LEAGUES[lg]) { const r = await fetch(`${API}/jogo?event=${eid}&lg=${encodeURIComponent(lg)}`, { cache: "no-store" }); if (r.ok) return SEG.json(r); }
      const d = await SEG.json(await fetch(`https://site.web.api.espn.com/apis/site/v2/sports/soccer/${lg}/summary?event=${eid}`, { cache: "no-store" }));
      return lerResumo(d, String(eid), lg);
    })().catch(() => null);
    const reg = { t: Date.now(), p, fim: false };
    jogoCache.set(k, reg);
    p.then((r) => { if (r && r.state === "post") reg.fim = true; if (!r) jogoCache.delete(k); });
    return p;
  }

  window.LIVE = {
    form: cachedForm,
    jogo,
    mount(root) {
      streams.forEach((s) => s.close()); streams.clear();
      root.querySelectorAll("[data-mam]").forEach(mountMam);
      root.querySelectorAll("[data-news]").forEach(mountNews);
    },
    on: () => !!PD.LIVE,
    // Worker da API-Football configurado em js/config.js
    proxy: () => !!PROXY,
    // notícias: pela API ou pelas manchetes gravadas pelo GitHub Actions
    hasNews: () => !!PD.LIVE || !!window.LIVE_DATA?.news,
  };
})();
