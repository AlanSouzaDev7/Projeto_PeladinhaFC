/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura e89b1c4425 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — perfis de quem joga e de quem treina em todas as ligas (window.PERFIS)
   · Jogador de fora (#/jogador/<código da ESPN>-<clube>): a "API" de cada jogador é a consulta que a página faz na
     hora em que abre, direto na ESPN (ficha, temporada por competição, jogos, próximo jogo e notícias), guardada no
     aparelho por 30 min. Antes de mostrar, confere: o clube que a ESPN informa tem de ser o do elenco do site, e o
     ano de nascimento tem de bater com o Wikidata (dados/pessoas/<clube>.json); cada conferência aparece num selo.
   · Técnico (#/tecnico/<nome>, #/tecnico/<a>/comparar/<b>): ficha, tempo no cargo, números no clube atual desde a
     chegada (jogos da liga no site), carreira de técnico e de jogador (Wikidata) e comparação lado a lado.
   Nada é inventado: sem o dado, a linha some ou diz que a fonte não informa.
   ========================================================================== */
(() => {
  "use strict";
  const esc = (t) => window.SEG.esc(t);
  const ESPN = "https://site.web.api.espn.com/apis/common/v3/sports/soccer/all/athletes/";
  const POS = { Forward: "Atacante", Midfielder: "Meio-campista", Defender: "Defensor", Goalkeeper: "Goleiro", F: "Atacante", M: "Meio-campista", D: "Defensor", G: "Goleiro" };
  const PAIS = { Norway: "Noruega", England: "Inglaterra", Spain: "Espanha", France: "França", Germany: "Alemanha", Italy: "Itália", Portugal: "Portugal", Brazil: "Brasil", Argentina: "Argentina",
    Netherlands: "Holanda", Belgium: "Bélgica", Croatia: "Croácia", Uruguay: "Uruguai", Colombia: "Colômbia", "United States": "Estados Unidos", Mexico: "México", Scotland: "Escócia", Wales: "País de Gales",
    Ireland: "Irlanda", "Northern Ireland": "Irlanda do Norte", Denmark: "Dinamarca", Sweden: "Suécia", Switzerland: "Suíça", Austria: "Áustria", Poland: "Polônia", Japan: "Japão", "South Korea": "Coreia do Sul",
    Senegal: "Senegal", Nigeria: "Nigéria", Ghana: "Gana", Morocco: "Marrocos", Egypt: "Egito", "Ivory Coast": "Costa do Marfim", Cameroon: "Camarões", Algeria: "Argélia", Serbia: "Sérvia", Turkey: "Turquia",
    Greece: "Grécia", Ukraine: "Ucrânia", Czechia: "República Tcheca", "Czech Republic": "República Tcheca", Ecuador: "Equador", Paraguay: "Paraguai", Chile: "Chile", Peru: "Peru", Venezuela: "Venezuela",
    "Saudi Arabia": "Arábia Saudita", Canada: "Canadá", Australia: "Austrália", Hungary: "Hungria", Slovakia: "Eslováquia", Slovenia: "Eslovênia", Romania: "Romênia", Norway_: "Noruega" };
  const pais = (p) => PAIS[p] || p || "";
  const dm = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "");
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const slug = (s) => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const escudoEspn = (tid, n = 26) => (tid ? `<img class="crest" src="https://a.espncdn.com/i/teamlogos/soccer/500/${encodeURIComponent(tid)}.png" width="${n}" height="${n}" alt="" loading="lazy" decoding="async">` : "");
  const ini = (n) => String(n || "").split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase();

  /* ---------- dados ---------- */
  const busca = () => window.DADOS.carrega("busca").catch(() => null);
  const pessoasDe = (cid) => window.DADOS.carrega(`pessoas/${cid}`).catch(() => null); // um arquivo pequeno por clube
  const tecnicosMundo = () => window.DADOS.carrega("tecnicos-mundo").catch(() => null);
  const mem = new Map();
  // pede à ESPN com tempo-limite (12 s) e guarda 30 min no aparelho: milhões de visitas não viram milhões de pedidos
  async function espn(url) {
    if (mem.has(url)) return mem.get(url);
    const k = `perfil:${url}`;
    try { const g = JSON.parse(sessionStorage.getItem(k) || "null"); if (g && Date.now() - g.t < 30 * 60e3) { mem.set(url, g.d); return g.d; } } catch { /* sem cache */ }
    const ctrl = new AbortController(), tm = setTimeout(() => ctrl.abort(), 12000);
    try {
      const r = await fetch(url, { signal: ctrl.signal, cache: "default" });
      const d = r.ok ? await window.SEG.json(r) : null;
      mem.set(url, d);
      try { if (d) sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), d: enxuga(url, d) })); } catch { /* aparelho sem espaço: só na memória */ }
      return d;
    } catch { return null; } finally { clearTimeout(tm); }
  }
  // o que a página usa (o resto da resposta da ESPN não vai para o aparelho)
  function enxuga(url, d) {
    if (/\/overview$/.test(url)) return { statistics: d.statistics, nextGame: d.nextGame, news: (d.news || []).slice(0, 6) };
    if (/\/gamelog$/.test(url)) return { labels: d.labels, names: d.names, events: Object.fromEntries(Object.entries(d.events || {}).map(([k, e]) => [k, { gameDate: e.gameDate, score: e.score, atVs: e.atVs, gameResult: e.gameResult, opponent: { id: e.opponent?.id, displayName: e.opponent?.displayName }, leagueName: e.leagueName }])), seasonTypes: d.seasonTypes };
    return { athlete: d.athlete || d };
  }
  const cm = (alt) => { const m = /(\d+)'\s*(\d+)/.exec(alt || ""); return m ? Math.round(+m[1] * 30.48 + +m[2] * 2.54) : null; };
  const kg = (p) => { const m = /(\d+)/.exec(p || ""); return m ? Math.round(+m[1] * 0.4536) : null; };

  /* ======================================================================
     JOGADOR DE FORA
     ====================================================================== */
  const ABAS_J = [["geral", "Visão geral"], ["ultimos", "Últimos jogos"], ["comparar", "Comparar"]];
  const eFora = (id) => /^\d+-[a-z0-9-]+$/.test(String(id || ""));
  function paginaJogador(key, aba = "geral", extra = "") {
    if (!ABAS_J.some(([k]) => k === aba)) aba = "geral";
    return `<div class="jg jg-fora" data-jogador-fora="${esc(key)}" data-aba="${aba}" data-extra="${esc(extra)}">
      <section class="jg-topo com-linha"><div class="jg-linha" aria-hidden="true"></div>
        <div class="jg-topo-av" data-jg-av><span class="jg-av sem" style="width:132px;height:132px"></span></div>
        <div class="jg-topo-txt"><div class="eyebrow" data-jg-eyebrow>Jogador</div><h1 data-jg-nome>Carregando…</h1><div data-jg-clube></div><div data-jg-selos class="pf-selos"></div></div>
        <div class="jg-topo-kpis" data-jg-kpis><span class="jg-load">Carregando a temporada…</span></div>
      </section>
      <div class="club-tabs"><div class="tabs" data-tabs><span class="tab-ink"></span>
        ${ABAS_J.map(([k, l]) => `<a class="tab ${k === aba ? "on" : ""}" href="#/jogador/${esc(key)}/${k}">${l}</a>`).join("")}</div></div>
      <div data-jg-corpo><div class="card"><div class="empty" style="padding:40px">Buscando os números na ESPN…</div></div></div>
    </div>`;
  }
  // soma da temporada a partir das divisões por competição: [rótulo, índice] no formato da ESPN
  function totais(ov) {
    const st = ov?.statistics, nm = st?.names || [], sp = st?.splits || [];
    const i = (n) => nm.indexOf(n), soma = (n) => sp.reduce((t, s) => t + (+s.stats?.[i(n)] || 0), 0);
    return { tit: soma("starts"), g: soma("totalGoals"), a: soma("goalAssists"), ch: soma("totalShots"), alvo: soma("shotsOnTarget"), ca: soma("yellowCards"), cv: soma("redCards"), fc: soma("foulsCommitted"), fs: soma("foulsSuffered"), imp: soma("offsides"), comps: sp, nomes: nm };
  }
  const jogosDoLog = (gl) => Object.entries(gl?.events || {}).map(([id, e]) => ({ id, ...e })).sort((a, b) => String(b.gameDate).localeCompare(String(a.gameDate)));
  function statDoJogo(gl, id) {
    for (const t of gl?.seasonTypes || []) for (const c of t.categories || []) for (const e of c.events || []) if (e.eventId === id) return Object.fromEntries((gl.names || []).map((n, k) => [n, +e.stats[k] || 0]));
    return {};
  }
  async function dadosJogador(key) {
    const [aid, ...r] = key.split("-"), cid = r.join("-");
    const [ix, pm, bio, ov, gl] = await Promise.all([busca(), pessoasDe(cid), espn(ESPN + aid), espn(`${ESPN}${aid}/overview`), espn(`${ESPN}${aid}/gamelog`)]);
    const lin = ix?.j.find((x) => x[0] === aid && x[2] === cid), clube = ix?.c.find((x) => x[0] === cid) || null;
    const a = bio?.athlete || null, wd = pm?.jogadores?.[key] || null;
    // conferências: o clube da ESPN é o do elenco do site; o nascimento do Wikidata bate com a idade da ESPN
    const nascEspn = a?.displayDOB ? +String(a.displayDOB).split("/").pop() : null;
    const selos = [
      a ? [String(a.team?.id || "") === String(clube?.[3] || "") || norm(a.team?.displayName) === norm(clube?.[1]), "clube conferido com o elenco do site"] : null,
      wd?.nascido && nascEspn ? [Math.abs(wd.nascido - nascEspn) <= 0, "nascimento conferido com o Wikidata"] : null,
    ].filter(Boolean);
    return { aid, cid, lin, clube, a, ov, gl, foto: wd?.foto || null, selos };
  }
  function avatarFora(D, n = 132) {
    const nome = D.a?.displayName || D.lin?.[1] || "";
    if (D.foto?.url) return `<span class="jg-av" style="width:${n}px;height:${n}px"><img class="foto-p" src="${esc(D.foto.url)}" alt="Foto de ${esc(nome)}" decoding="async" referrerpolicy="no-referrer"></span>`;
    return `<span class="jg-av sem" style="width:${n}px;height:${n}px;background:var(--surface-3);color:var(--text)"><b style="font-size:${Math.round(n * 0.34)}px">${esc(D.lin?.[4] ?? ini(nome))}</b></span>`;
  }
  async function montaJogador(el) {
    const key = el.dataset.jogadorFora, aba = el.dataset.aba, D = await dadosJogador(key);
    if (!el.isConnected) return;
    const corpo = el.querySelector("[data-jg-corpo]"), nome = D.a?.displayName || D.lin?.[1];
    if (!nome) { el.querySelector("[data-jg-nome]").textContent = "Jogador não encontrado"; corpo.innerHTML = `<div class="card"><div class="empty" style="padding:40px">Ele pode ter saído do elenco. <a href="#/" style="color:var(--ink)">Voltar ao placar</a></div></div>`; return; }
    document.title = `${nome} — Entre Linhas`;
    const pos = POS[D.a?.position?.displayName] || POS[D.lin?.[3]] || "Jogador", num = D.a?.displayJersey?.replace("#", "") || D.lin?.[4];
    el.querySelector("[data-jg-nome]").textContent = nome;
    el.querySelector("[data-jg-eyebrow]").textContent = [num ? `Camisa ${num}` : "", pos, D.a?.age ? `${D.a.age} anos` : "", pais(D.a?.citizenship)].filter(Boolean).join(" · ");
    el.querySelector("[data-jg-av]").innerHTML = avatarFora(D);
    el.querySelector("[data-jg-clube]").innerHTML = D.clube ? `<a class="jg-clube" href="#/clube/${esc(D.clube[0])}">${escudoEspn(D.clube[3])}<span>${esc(D.clube[1])}</span></a>` : "";
    el.querySelector("[data-jg-selos]").innerHTML = D.selos.map(([ok, txt]) => `<span class="pf-selo${ok ? " ok" : " nao"}">${ok ? GFX.icone("certo", 12) : "!"} ${ok ? txt : txt.replace("conferido", "diferente")}</span>`).join("")
      + (D.foto ? `<span class="pf-cred">Foto: ${esc(D.foto.autor)} · ${esc(D.foto.licenca)} · <a href="${esc(D.foto.pagina)}" target="_blank" rel="noopener">Wikimedia Commons</a></span>` : "");
    const T = totais(D.ov), jogos = jogosDoLog(D.gl);
    const k = (v, l, s = "") => `<div class="jg-k"><b>${v}</b><small>${l}</small>${s ? `<em>${s}</em>` : ""}</div>`;
    el.querySelector("[data-jg-kpis]").innerHTML = D.ov ? k(T.tit, "como titular", `todas as competições${jogos.length ? ` · ${jogos.length} jogos na liga` : ""}`) + k(T.g, "gols") + k(T.a, "assistências") + k(T.ch, "finalizações", `${T.alvo} no alvo`) : `<span class="jg-load">A ESPN não respondeu agora.</span>`;
    corpo.innerHTML = aba === "ultimos" ? ultimosFora(D, jogos) : aba === "comparar" ? await compararFora(D, T, el.dataset.extra) : geralFora(D, T, jogos);
    ligaComparar(el, key);
  }
  function geralFora(D, T, jogos) {
    const a = D.a || {}, alt = cm(a.displayHeight), peso = kg(a.displayWeight);
    const ficha = [["Nome", a.fullName || a.displayName], ["Nascimento", a.displayDOB ? a.displayDOB.split("/").map((x) => x.padStart(2, "0")).join("/") : ""], ["Nacionalidade", pais(a.citizenship)],
      ["Posição", POS[a.position?.displayName] || ""], ["Altura", alt ? `${(alt / 100).toFixed(2).replace(".", ",")} m` : ""], ["Peso", peso ? `${peso} kg` : ""], ["Clube", D.clube?.[1] || a.team?.displayName]].filter(([, v]) => v);
    const i = (n) => T.nomes.indexOf(n);
    const comp = T.comps.length ? `<div class="card"><div class="card-h">Temporada por competição <small>ESPN</small></div><div class="table-wrap"><table class="table pf-tab"><thead><tr><th>Competição</th><th>Titular</th><th>Gols</th><th>Assist.</th><th>Chutes</th><th>No alvo</th><th>Amar.</th><th>Verm.</th></tr></thead><tbody>
      ${T.comps.map((s) => `<tr><td>${esc(String(s.displayName).replace(/^\d{4}(-\d{2})?\s+/, ""))}</td>${["starts", "totalGoals", "goalAssists", "totalShots", "shotsOnTarget", "yellowCards", "redCards"].map((n) => `<td>${s.stats?.[i(n)] ?? "–"}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div>` : "";
    const prox = D.ov?.nextGame, px = prox?.competitions?.[0] || prox;
    const proximo = prox ? `<div class="card"><div class="card-h">Próximo jogo</div><div class="card-b">${esc(px?.name || prox.name || prox.shortName || "")}${prox.date ? ` · ${dm(String(prox.date).slice(0, 10))}` : ""}</div></div>` : "";
    const news = (D.ov?.news || []).filter((n) => n.headline && n.links?.web?.href).slice(0, 5);
    const noticias = news.length ? `<div class="card"><div class="card-h">Notícias <small>ESPN</small></div><ul class="cp-news">${news.map((n) => `<li><a href="${esc(window.SEG.url(n.links.web.href))}" target="_blank" rel="noopener noreferrer"><b>${esc(n.headline)}</b><small>ESPN${n.published ? ` · ${dm(String(n.published).slice(0, 10))}` : ""}</small></a></li>`).join("")}</ul></div>` : "";
    const ult = jogos.slice(0, 5);
    return `<div class="grid-2"><div>${comp}${ult.length ? `<div class="card"><div class="card-h">Últimos jogos <small><a href="#/jogador/${esc(D.aid)}-${esc(D.cid)}/ultimos" style="color:var(--ink)">todos ›</a></small></div>${tabelaJogos(D, ult)}</div>` : ""}</div>
      <div><div class="card"><div class="card-h">Ficha</div><dl class="pf-ficha">${ficha.map(([l, v]) => `<dt>${l}</dt><dd>${esc(v)}</dd>`).join("")}</dl></div>${proximo}${noticias}</div></div>
      <p class="source">Ficha, números e notícias: ESPN, consultada agora · elenco do site: ESPN · foto e nascimento: Wikidata e Wikimedia Commons</p>`;
  }
  function tabelaJogos(D, js) {
    return `<ul class="pf-jogos">${js.map((e) => { const s = statDoJogo(D.gl, e.id); return `<li><span class="pf-r r-${esc(e.gameResult || "")}">${{ W: "V", D: "E", L: "D" }[e.gameResult] || "–"}</span><span class="pf-d">${dm(String(e.gameDate).slice(0, 10))}</span>${escudoEspn(e.opponent?.id, 20)}<b>${e.atVs === "@" ? "fora · " : ""}${esc(e.opponent?.displayName || "")}</b><span class="pf-pl">${esc(e.score || "")}</span><span class="pf-st">${s.totalGoals ? `${s.totalGoals} G ` : ""}${s.goalAssists ? `${s.goalAssists} A ` : ""}${s.totalShots ? `${s.totalShots} ch.` : ""}</span></li>`; }).join("")}</ul>`;
  }
  const ultimosFora = (D, jogos) => (jogos.length ? `<div class="card"><div class="card-h">Jogos da temporada <small>${jogos.length} · ESPN</small></div>${tabelaJogos(D, jogos)}</div>` : `<div class="card"><div class="empty" style="padding:40px">A ESPN ainda não tem jogos dele na temporada.</div></div>`);
  async function compararFora(D, T, extra) {
    const campo = `<div class="card"><div class="card-h">Comparar com outro jogador</div><div class="card-b"><input class="pf-cmp" data-pf-cmp type="search" placeholder="Nome do jogador (qualquer liga)" autocomplete="off" aria-label="Jogador para comparar"><div class="pf-cmp-res" data-pf-cmp-res></div></div></div>`;
    if (!extra || !eFora(extra)) return campo;
    const O = await dadosJogador(extra), T2 = totais(O.ov), j1 = jogosDoLog(D.gl).length, j2 = jogosDoLog(O.gl).length;
    const n1 = D.a?.displayName || D.lin?.[1], n2 = O.a?.displayName || O.lin?.[1];
    const lin = (r, a, b) => `<tr><td>${a}</td><th>${r}</th><td>${b}</td></tr>`;
    return `${campo}<div class="card"><div class="card-h">${esc(n1)} x ${esc(n2)} <small>temporada, todas as competições · ESPN</small></div><table class="table pf-cmp-tab"><tbody>
      ${lin("Jogos", j1, j2)}${lin("Titular", T.tit, T2.tit)}${lin("Gols", T.g, T2.g)}${lin("Assistências", T.a, T2.a)}${lin("Finalizações", T.ch, T2.ch)}${lin("No alvo", T.alvo, T2.alvo)}${lin("Faltas sofridas", T.fs, T2.fs)}${lin("Amarelos", T.ca, T2.ca)}${lin("Vermelhos", T.cv, T2.cv)}
      </tbody></table></div>`;
  }
  function ligaComparar(el, key) {
    const inp = el.querySelector("[data-pf-cmp]"), box = el.querySelector("[data-pf-cmp-res]");
    if (!inp) return;
    inp.addEventListener("input", async () => {
      const q = norm(inp.value.trim()); if (q.length < 2) { box.innerHTML = ""; return; }
      const ix = await busca(); if (!ix) return;
      const r = ix.j.filter((x) => norm(x[1]).split(/\s+/).some((w) => w.startsWith(q)) && `${x[0]}-${x[2]}` !== key).slice(0, 8);
      box.innerHTML = r.map((x) => `<a href="#/jogador/${esc(key)}/comparar/${esc(`${x[0]}-${x[2]}`)}">${esc(x[1])} <small>${esc(ix.c.find((c) => c[0] === x[2])?.[1] || "")}</small></a>`).join("");
    });
  }

  /* ======================================================================
     TÉCNICO
     ====================================================================== */
  async function tecnicos() {
    const [ix, pm] = await Promise.all([busca(), tecnicosMundo()]);
    const br = window.TECNICOS || (await window.DADOS.carrega("tecnicos").catch(() => null)) || {};
    const lista = new Map();
    for (const [cid, t] of Object.entries(br)) if (t?.nome) lista.set(slug(t.nome), { ...t, clube: cid, br: true });
    for (const [cid, t] of Object.entries(pm?.tecnicos || {})) if (t?.nome && !lista.has(slug(t.nome))) lista.set(slug(t.nome), { ...t, clube: cid });
    return { lista, ix };
  }
  const nomeClube = (ix, cid) => window.PD?.byId?.[cid]?.name || ix?.c.find((x) => x[0] === cid)?.[1] || cid;
  const ligaDe = (ix, cid) => ix?.c.find((x) => x[0] === cid)?.[2] || null;
  const tidDe = (ix, cid) => ix?.c.find((x) => x[0] === cid)?.[3] || null;
  function paginaTecnico(id, aba = "", extra = "") {
    return `<div class="jg pf-tec" data-tecnico="${esc(id)}" data-aba="${esc(aba || "geral")}" data-extra="${esc(extra || "")}">
      <section class="jg-topo com-linha"><div class="jg-linha" aria-hidden="true"></div>
        <div class="jg-topo-av" data-tc-av><span class="jg-av sem" style="width:132px;height:132px"></span></div>
        <div class="jg-topo-txt"><div class="eyebrow" data-tc-eyebrow>Técnico</div><h1 data-tc-nome>Carregando…</h1><div data-tc-clube></div><div data-tc-selos class="pf-selos"></div></div>
        <div class="jg-topo-kpis" data-tc-kpis></div>
      </section>
      <div data-tc-corpo><div class="card"><div class="empty" style="padding:40px">Carregando o técnico…</div></div></div></div>`;
  }
  // jogos do clube desde a chegada do técnico, com os resultados do site (Brasileirão ou a liga de fora)
  async function numerosNoClube(ix, t) {
    const out = { j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, fonte: "" };
    if (window.PD?.byId?.[t.clube] && !ligaDe(ix, t.clube)) {
      // clube do Brasil: o calendário completo do clube (dados/club-form.json: Brasileirão, copas e estaduais, ESPN)
      const CF = window.CLUB_FORM || (await window.DADOS.carrega("club-form").catch(() => null));
      const comps = new Set();
      for (const m of CF?.clubs?.[t.clube]?.all || []) {
        if (m.state !== "post" || m.gf == null || m.ga == null || (t.desde && m.date && m.date < t.desde)) continue;
        out.j++; out.gp += +m.gf; out.gc += +m.ga; m.gf > m.ga ? out.v++ : m.gf === m.ga ? out.e++ : out.d++;
        if (m.comp) comps.add(m.comp);
      }
      out.fonte = `todas as competições (ESPN)${comps.size ? `: ${[...comps].slice(0, 4).join(", ")}${comps.size > 4 ? "…" : ""}` : ""}`;
      out.todas = true;
      return out;
    }
    const lg = ligaDe(ix, t.clube), tid = tidDe(ix, t.clube);
    if (!lg || !tid) return out;
    const L = await window.DADOS.carrega(`ligas/${lg}`).catch(() => null);
    for (const j of L?.jogos || []) {
      if (j.estado !== "post" || (t.desde && j.data && j.data < t.desde)) continue;
      const lado = String(j.casa?.id) === String(tid) ? "casa" : String(j.fora?.id) === String(tid) ? "fora" : null;
      if (!lado) continue;
      const pr = +j[lado].gols, co = +j[lado === "casa" ? "fora" : "casa"].gols;
      if (Number.isNaN(pr) || Number.isNaN(co)) continue;
      out.j++; out.gp += pr; out.gc += co; pr > co ? out.v++ : pr === co ? out.e++ : out.d++;
    }
    out.fonte = `${window.MUNDO?.C?.[lg]?.nome || lg} (ESPN)`;
    return out;
  }
  const aprov = (n) => (n.j ? Math.round(((n.v * 3 + n.e) / (n.j * 3)) * 100) : null);
  const tempo = (desde) => { if (!desde) return ""; const d = (Date.now() - new Date(`${desde}T12:00:00Z`)) / 864e5; return d > 400 ? `${(d / 365).toFixed(1).replace(".", ",")} anos no cargo` : `${Math.round(d)} dias no cargo`; };
  /* conferência do técnico com a imprensa: o robô de notícias de cada clube de fora (server/noticias_clubes.py) marca
     como fato quando DOIS veículos conferidos, de grupos diferentes, dão a mesma notícia de técnico em até 72 h. Fato
     de técnico nos últimos 14 dias aparece aqui: a página não troca o técnico sozinha (o Wikidata confere na rodada
     seguinte), mas avisa o torcedor com as manchetes. */
  async function avisoDeTroca(el, ix, t) {
    const lg = ligaDe(ix, t.clube);
    if (!lg) return;
    const N = await window.DADOS.carrega(`ligas/noticias-${lg}`).catch(() => null);
    // só manchete que cita o próprio técnico: "Ipswich demite Gary O'Neil… goleada para o Brighton" não vale para o técnico do Brighton
    const limpo = (x) => ` ${String(x || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;
    const sob = limpo(t.nome).trim().split(" ").filter((w) => w.length >= 3).pop();
    const f = sob && (N?.clubes?.[t.clube]?.fatos || []).find((x) => x.tipo === "tecnico" && Date.now() / 1000 - x.ts < 14 * 86400 && limpo(x.titulo).includes(` ${sob} `));
    if (!f || !el.isConnected) return;
    const quando = new Date(f.ts * 1000).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
    el.querySelector("[data-tc-selos]")?.insertAdjacentHTML("afterend", `<p class="pf-aviso" role="status">${GFX.icone("alerta", 14)} Em ${quando}, ${f.fontes} veículos conferidos noticiaram assunto de técnico no clube (${esc((f.veiculos || []).slice(0, 3).join(", "))}): <a href="${esc(window.SEG.url(f.link))}" target="_blank" rel="noopener noreferrer">${esc(f.titulo)}</a>. Se houve troca, esta página muda quando a fonte confirmar.</p>`);
  }
  async function montaTecnico(el) {
    const { lista, ix } = await tecnicos();
    if (!el.isConnected) return;
    const t = lista.get(el.dataset.tecnico), corpo = el.querySelector("[data-tc-corpo]");
    if (!t) { el.querySelector("[data-tc-nome]").textContent = "Técnico não encontrado"; corpo.innerHTML = `<div class="card"><div class="empty" style="padding:40px">Ele pode ter deixado o clube. Procure pelo nome na busca, na aba Técnicos.</div></div>`; return; }
    document.title = `${t.nome}, técnico — Entre Linhas`;
    const foto = t.foto?.url || t.foto?.src || (typeof t.foto === "string" ? t.foto : null); // fora: url (Commons); Brasil: src (js/tecnicos.js)
    el.querySelector("[data-tc-av]").innerHTML = foto ? `<span class="jg-av" style="width:132px;height:132px"><img class="foto-p" src="${esc(foto)}" alt="Foto de ${esc(t.nome)}" decoding="async" referrerpolicy="no-referrer"></span>` : `<span class="jg-av sem" style="width:132px;height:132px;background:var(--surface-3);color:var(--text)"><b style="font-size:44px">${esc(ini(t.nome))}</b></span>`;
    el.querySelector("[data-tc-nome]").textContent = t.nome;
    const idade = t.nascido ? new Date().getFullYear() - t.nascido : null;
    el.querySelector("[data-tc-eyebrow]").textContent = ["Técnico", t.interino ? "interino" : "", idade ? `${idade} anos` : "", t.pais || ""].filter(Boolean).join(" · ");
    const tid = tidDe(ix, t.clube), crestBR = window.PD?.byId?.[t.clube] && window.GFX ? GFX.crest(window.PD.byId[t.clube], 26) : escudoEspn(tid);
    el.querySelector("[data-tc-clube]").innerHTML = `<a class="jg-clube" href="#/clube/${esc(t.clube)}">${crestBR}<span>${esc(nomeClube(ix, t.clube))}</span></a>`;
    el.querySelector("[data-tc-selos]").innerHTML = [t.fonte ? `<span class="pf-selo ok">${GFX.icone("certo", 12)} fonte: <a href="${esc(window.SEG.url(t.fonte))}" target="_blank" rel="noopener">${/wikidata/.test(t.fonte) ? "Wikidata" : /wikipedia/.test(t.fonte) ? "Wikipédia" : "site oficial"}</a>${t.lido ? ` · lido em ${dm(t.lido)}` : ""}</span>` : "",
      t.foto?.autor ? `<span class="pf-cred">Foto: ${esc(t.foto.autor)} · ${esc(t.foto.licenca)}</span>` : ""].join("");
    avisoDeTroca(el, ix, t); // a imprensa noticiou troca no comando? (robôs de notícias, dois veículos conferidos)
    const n = await numerosNoClube(ix, t);
    if (!el.isConnected) return;
    const k = (v, l, s = "") => `<div class="jg-k"><b>${v}</b><small>${l}</small>${s ? `<em>${s}</em>` : ""}</div>`;
    el.querySelector("[data-tc-kpis]").innerHTML = (n.j ? k(n.j, "jogos no clube", tempo(t.desde)) + k(`${aprov(n)}%`, "aproveitamento", `${n.v}V ${n.e}E ${n.d}D`) + k(`${n.gp}-${n.gc}`, "gols pró e contra", n.j ? `${(n.gp / n.j).toFixed(2).replace(".", ",")} por jogo` : "") : k(tempo(t.desde) || "–", "no cargo"));
    if (el.dataset.aba === "comparar" && el.dataset.extra) { corpo.innerHTML = await comparaTecnicos(t, lista.get(el.dataset.extra), ix, n); return; }
    // a carreira dos técnicos de fora vem do arquivo do clube (dados/pessoas/<clube>.json); clube do Brasil não tem esse arquivo
    const car = t.carreira || (ligaDe(ix, t.clube) ? (await pessoasDe(t.clube))?.tecnico?.carreira : null) || {};
    if (!el.isConnected) return;
    const linha = ([cl, a, b]) => `<li><b>${esc(cl)}</b><span>${a || "?"}${b ? `–${b}` : a ? "–hoje" : ""}</span></li>`;
    corpo.innerHTML = `<div class="grid-2"><div>
        <div class="card"><div class="card-h">No ${esc(nomeClube(ix, t.clube))} <small>${n.fonte ? `desde ${t.desde ? dm(t.desde) : "o começo da temporada"} · ${esc(n.fonte)}` : ""}</small></div><div class="card-b">${n.j ? `<div class="pf-barra"><i class="v" style="flex:${n.v}"></i><i class="e" style="flex:${n.e}"></i><i class="d" style="flex:${n.d}"></i></div><p>${n.v} vitórias, ${n.e} empates e ${n.d} derrotas em ${n.j} jogos ${n.todas ? "no clube" : "da liga"} desde a chegada; ${n.gp} gols marcados e ${n.gc} sofridos.</p>` : `<p>Ainda sem jogos da liga no site desde a chegada.</p>`}</div></div>
        ${(car.tecnico || []).length ? `<div class="card"><div class="card-h">Carreira de técnico <small>Wikidata</small></div><ul class="pf-car">${car.tecnico.map(linha).join("")}</ul></div>` : ""}
        ${(car.jogador || []).length ? `<div class="card"><div class="card-h">Carreira de jogador <small>Wikidata</small></div><ul class="pf-car">${car.jogador.map(linha).join("")}</ul></div>` : ""}
      </div><div>
        <div class="card"><div class="card-h">Comparar com outro técnico</div><div class="card-b"><input class="pf-cmp" data-tc-cmp type="search" placeholder="Nome do técnico (qualquer liga)" autocomplete="off" aria-label="Técnico para comparar"><div class="pf-cmp-res" data-tc-cmp-res></div></div></div>
        <div class="card"><div class="card-h">Ficha</div><dl class="pf-ficha">${[["Nome", t.nome], ["Nascimento", t.nascido], ["Nacionalidade", t.pais], ["Clube", nomeClube(ix, t.clube)], ["No cargo desde", t.desde ? dm(t.desde) : ""], ["Interino", t.interino ? "sim" : ""]].filter(([, v]) => v).map(([l, v]) => `<dt>${l}</dt><dd>${esc(v)}</dd>`).join("")}</dl></div>
      </div></div><p class="source">Técnico e carreira: ${t.br ? "Wikipédia, conferida com o site oficial do clube (robô server/tecnicos_api.py)" : "Wikidata"} · números: jogos do site (ESPN)</p>`;
    const inp = corpo.querySelector("[data-tc-cmp]"), box = corpo.querySelector("[data-tc-cmp-res]");
    inp?.addEventListener("input", () => {
      const q = norm(inp.value.trim()); if (q.length < 2) { box.innerHTML = ""; return; }
      box.innerHTML = [...lista.entries()].filter(([s, x]) => s !== el.dataset.tecnico && norm(x.nome).split(/\s+/).some((w) => w.startsWith(q))).slice(0, 8)
        .map(([s, x]) => `<a href="#/tecnico/${esc(el.dataset.tecnico)}/comparar/${esc(s)}">${esc(x.nome)} <small>${esc(nomeClube(ix, x.clube))}</small></a>`).join("");
    });
  }
  async function comparaTecnicos(a, b, ix, na) {
    if (!b) return `<div class="card"><div class="empty" style="padding:40px">Técnico para comparar não encontrado.</div></div>`;
    const nb = await numerosNoClube(ix, b), ano = new Date().getFullYear();
    const lin = (r, x, y) => `<tr><td>${x ?? "–"}</td><th>${r}</th><td>${y ?? "–"}</td></tr>`;
    const nc = (t) => (t.carreira?.tecnico || []).length || t.clubes || "–";
    return `<div class="card"><div class="card-h">${esc(a.nome)} x ${esc(b.nome)} <small>no clube atual, desde a chegada · jogos da liga no site</small></div><table class="table pf-cmp-tab"><tbody>
      ${lin("Clube", esc(nomeClube(ix, a.clube)), esc(nomeClube(ix, b.clube)))}${lin("Idade", a.nascido ? ano - a.nascido : null, b.nascido ? ano - b.nascido : null)}${lin("Nacionalidade", esc(a.pais || ""), esc(b.pais || ""))}
      ${lin("No cargo", tempo(a.desde) || "–", tempo(b.desde) || "–")}${lin("Jogos", na.j, nb.j)}${lin("Vitórias", na.v, nb.v)}${lin("Empates", na.e, nb.e)}${lin("Derrotas", na.d, nb.d)}
      ${lin("Aproveitamento", aprov(na) != null ? `${aprov(na)}%` : null, aprov(nb) != null ? `${aprov(nb)}%` : null)}${lin("Gols por jogo", na.j ? (na.gp / na.j).toFixed(2).replace(".", ",") : null, nb.j ? (nb.gp / nb.j).toFixed(2).replace(".", ",") : null)}
      ${lin("Sofridos por jogo", na.j ? (na.gc / na.j).toFixed(2).replace(".", ",") : null, nb.j ? (nb.gc / nb.j).toFixed(2).replace(".", ",") : null)}${lin("Clubes treinados", nc(a), nc(b))}
      </tbody></table><div class="source">Ligas diferentes têm níveis diferentes: compare o aproveitamento com cuidado.</div></div>
      <p><a href="#/tecnico/${esc(slug(a.nome))}" style="color:var(--ink)">‹ Voltar ao perfil de ${esc(a.nome)}</a></p>`;
  }

  async function mount(root) {
    const j = root.querySelector("[data-jogador-fora]"); if (j) await montaJogador(j);
    const t = root.querySelector("[data-tecnico]"); if (t) await montaTecnico(t);
  }
  window.PERFIS = Object.freeze({ eFora, paginaJogador, paginaTecnico, mount, slug });
})();
