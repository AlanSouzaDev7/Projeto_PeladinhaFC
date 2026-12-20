/* © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* ==========================================================================
   Entre Linhas — campeonatos de fora do Brasil: troca de país, cores de cada liga e "Ao vivo no mundo"
   As ligas vêm de js/ligas.js (só as ligadas em PLACAR_CONFIG.ligas); as páginas delas são as mesmas das outras
   competições (js/copa.js), com os dados de server/ligas_mundo.py. Aqui fica o que é só delas:
     MUNDO.C          configuração de cada liga, no formato que js/copa.js usa (nome, cores, lema, como funciona)
     MUNDO.trilho()   a faixa de países, igual em todo campeonato: um toque troca de campeonato
     MUNDO.pagina()   #/copa/mundo, os jogos de hoje de todas as ligas, com o placar direto da ESPN
     campeonato de entrada: quem quiser abre o site direto na liga preferida (fica guardado só no aparelho)
   ========================================================================== */
(() => {
  "use strict";
  const LG = window.LIGAS, esc = (t) => window.SEG.esc(t);
  const DE = { brasil: "do Brasil", inglaterra: "da Inglaterra", espanha: "da Espanha", italia: "da Itália", alemanha: "da Alemanha", franca: "da França", portugal: "de Portugal", "arabia-saudita": "da Arábia Saudita", "estados-unidos": "dos Estados Unidos", argentina: "da Argentina" };
  const CURTO = { "estados-unidos": "EUA", "arabia-saudita": "Arábia" };
  // [cor principal, fundo escuro, brilho], desempate (só onde o regulamento é conhecido), formato fora do padrão
  const JEITO = {
    "premier-league": { cores: ["#7a2fb5", "#24052f", "#3df0a0"], desempate: "saldo de gols, gols marcados e confronto direto" },
    championship: { cores: ["#1f5fbf", "#0a1c3d", "#ffcf3f"], desempate: "saldo de gols e gols marcados" },
    laliga: { cores: ["#e0412f", "#3a0a12", "#ffc933"], desempate: "confronto direto, depois saldo de gols" },
    "laliga-2": { cores: ["#1f8fb0", "#06262f", "#ffc933"], desempate: "confronto direto, depois saldo de gols" },
    "serie-a-italia": { cores: ["#1767c9", "#071d3f", "#35d0ff"], desempate: "confronto direto, depois saldo de gols (título e queda podem ter jogo extra)" },
    "serie-b-italia": { cores: ["#1c8a52", "#06281a", "#b9f25c"], desempate: "confronto direto, depois saldo de gols" },
    bundesliga: { cores: ["#d4202c", "#2a0609", "#ffffff"], desempate: "saldo de gols e gols marcados" },
    "bundesliga-2": { cores: ["#8d2430", "#1c0a0d", "#f0c14b"], desempate: "saldo de gols e gols marcados" },
    "ligue-1": { cores: ["#1b4fd8", "#08143a", "#cdfb0a"], desempate: "saldo de gols" },
    "ligue-2": { cores: ["#4a55c4", "#10132f", "#9fe8ff"], desempate: "saldo de gols" },
    "liga-portugal": { cores: ["#0f8a4b", "#04251a", "#ffcb2e"], desempate: "confronto direto, depois saldo de gols" },
    "saudi-pro-league": { cores: ["#0e8f5b", "#04261a", "#e9d9a6"] },
    mls: { cores: ["#c8242f", "#0b1a36", "#ffffff"], como: ["30 clubes em duas conferências, Leste e Oeste. Cada clube faz 34 jogos na temporada regular.", "Os 9 primeiros de cada conferência vão aos playoffs: o 8º e o 9º jogam a repescagem; a 1ª fase é melhor de 3 jogos.", "Das semifinais de conferência em diante é jogo único, até a MLS Cup.", "Não há acesso nem rebaixamento."] },
    "usl-championship": { cores: ["#1c4f9c", "#081a36", "#ffb52e"], como: ["25 clubes em duas conferências, Leste e Oeste.", "Os 8 primeiros de cada conferência vão aos playoffs, em jogo único, até a final.", "Não há acesso à MLS nem rebaixamento."] },
    "liga-argentina": { cores: ["#4aa3df", "#0b2740", "#ffd45c"], como: ["30 clubes em duas zonas de 15, com dois torneios no ano: Apertura e Clausura.", "Os 8 primeiros de cada zona vão às oitavas de final, em jogo único, até a decisão. Cada torneio tem o seu campeão.", "A tabela desta página é a do torneio em andamento (ou do último que terminou)."] },
    "primera-nacional": { cores: ["#2d6fa8", "#0a2036", "#9fd8ff"], como: ["36 clubes em duas zonas de 18.", "Os líderes das zonas decidem o título e o acesso direto numa final.", "Os seguintes disputam a segunda vaga no mata-mata chamado Reducido."] },
  };
  const ligas = LG.ativas().filter((l) => l.pais !== "brasil" && l.espn);
  const paisDe = (l) => LG.PAISES.find((p) => p.id === l.pais);
  const C = {}, porLg = {};
  for (const l of ligas) {
    const j = JEITO[l.id] || { cores: ["#3b82f6", "#0b1730", "#ffffff"] }, d = ligas.filter((x) => x.pais === l.pais);
    C[l.id] = { nome: l.nome, longo: l.nome, lema: `${l.divisao}ª divisão ${DE[l.pais]}`, cores: j.cores, tipo: "liga", mundo: true, lg: l.espn, mapa: l.mapa, pais: l.pais, paisNome: paisDe(l).nome, divisao: l.divisao,
      como: j.como || null, desempate: j.desempate, irmas: d.map((x) => [x.id, x.nome]) };
    porLg[l.espn] = l.id;
  }
  const tem = (id) => !!C[id];
  const ids = Object.keys(C);

  /* ---------- bandeiras: desenho simples do site, em círculo (nenhum logotipo de liga é usado) ---------- */
  const f = (...r) => r.map(([x, y, w, h, c]) => `<path d="M${x} ${y}h${w}v${h}h${-w}z" fill="${c}"/>`).join("");
  const BAND = {
    brasil: f([0, 0, 48, 48, "#0a9b4b"]) + '<path d="M24 7 43 24 24 41 5 24z" fill="#ffd400"/><circle cx="24" cy="24" r="8" fill="#0a2a66"/>',
    inglaterra: f([0, 0, 48, 48, "#fff"], [20, 0, 8, 48, "#d01c2a"], [0, 20, 48, 8, "#d01c2a"]),
    espanha: f([0, 0, 48, 48, "#c60b1e"], [0, 13, 48, 22, "#ffc400"]),
    italia: f([0, 0, 16, 48, "#0a8f45"], [16, 0, 16, 48, "#fff"], [32, 0, 16, 48, "#ce2b37"]),
    alemanha: f([0, 0, 48, 16, "#111"], [0, 16, 48, 16, "#dd0000"], [0, 32, 48, 16, "#ffce00"]),
    franca: f([0, 0, 16, 48, "#1b3fa0"], [16, 0, 16, 48, "#fff"], [32, 0, 16, 48, "#e1202f"]),
    portugal: f([0, 0, 19, 48, "#06683a"], [19, 0, 29, 48, "#e2231a"]) + '<circle cx="19" cy="24" r="7.5" fill="#ffd400"/><circle cx="19" cy="24" r="4" fill="#fff"/>',
    "arabia-saudita": f([0, 0, 48, 48, "#0b7a41"], [11, 29, 24, 2.4, "#fff"], [32, 26.5, 2.4, 7.4, "#fff"]) + '<path d="M12 17c4-3 6 3 10 0s6 3 10 0 3 1 5 0" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>',
    "estados-unidos": f([0, 0, 48, 48, "#fff"], ...[0, 2, 4, 6].map((i) => [0, i * 6.9, 48, 6.9, "#c8202f"]), [0, 0, 24, 27.6, "#20366b"]) + [[6, 7], [13, 7], [20, 7], [9.5, 14], [16.5, 14], [6, 21], [13, 21], [20, 21]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="#fff"/>`).join(""),
    argentina: f([0, 0, 48, 16, "#6cb4ee"], [0, 16, 48, 16, "#fff"], [0, 32, 48, 16, "#6cb4ee"]) + '<circle cx="24" cy="24" r="5" fill="#f5b82e"/>',
    mundo: '<circle cx="24" cy="24" r="24" fill="#12233f"/><path d="M2 24h44M24 2c-16 14-16 30 0 44M24 2c16 14 16 30 0 44M6 12c10 6 26 6 36 0M6 36c10-6 26-6 36 0" fill="none" stroke="#8fd0ff" stroke-width="2.4"/>',
  };
  let nb = 0;
  function bandeira(pais, n = 24) {
    const k = `bd${++nb}`;
    return `<svg class="cp-emb mu-bd" width="${n}" height="${n}" viewBox="0 0 48 48" aria-hidden="true"><clipPath id="${k}"><circle cx="24" cy="24" r="23.5"/></clipPath><g clip-path="url(#${k})">${BAND[pais] || BAND.mundo}</g><circle cx="24" cy="24" r="23" fill="none" stroke="currentColor" stroke-opacity=".28" stroke-width="2"/></svg>`;
  }
  const emblema = (id, n) => bandeira(C[id]?.pais || id, n);

  /* ---------- trilho de países: no mesmo lugar em todo campeonato ---------- */
  function trilho(ativo) {
    if (!ligas.length) return "";
    const pais = ativo === "mundo" ? "mundo" : C[ativo]?.pais || "brasil";
    const item = (id, nome, href) => `<a class="mu-p${id === pais ? " on" : ""}" href="${href}"${id === pais ? ' aria-current="true"' : ""}>${bandeira(id, 22)}<span>${esc(nome)}</span></a>`;
    const deFora = LG.PAISES.filter((p) => p.id !== "brasil" && ligas.some((l) => l.pais === p.id));
    return `<nav class="mu-trilho" aria-label="Trocar de campeonato">${item("mundo", "Ao vivo", "#/copa/mundo")}${item("brasil", "Brasil", "#/")}${deFora.map((p) => item(p.id, CURTO[p.id] || p.nome, `#/copa/${ligas.find((l) => l.pais === p.id).id}`)).join("")}</nav>`;
  }
  // divisões do país, dentro da faixa da competição (como as Séries A, B, C e D do Brasileirão)
  const divisoes = (id) => (C[id].irmas.length > 1 ? `<nav class="cpx-series mu-div" aria-label="Divisões ${esc(DE[C[id].pais])}">${C[id].irmas.map(([x, nome]) => `<a href="#/copa/${x}" class="${x === id ? "on" : ""}"${x === id ? ' aria-current="page"' : ""}>${esc(nome)}</a>`).join("")}</nav>` : "");

  /* ---------- campeonato de entrada ---------- */
  const CHAVE = "placar:liga-inicial";
  const inicial = () => { try { const v = localStorage.getItem(CHAVE); return tem(v) ? v : null; } catch { return null; } };
  const botaoInicial = (id) => { const on = inicial() === id; return `<button type="button" class="mu-ini" data-mu-inicial="${id}" aria-pressed="${on}" title="Quando você abrir o site, ele já começa neste campeonato">${on ? "★ O site abre aqui" : "☆ Abrir o site aqui"}</button>`; };
  document.addEventListener("click", (e) => {
    const b = e.target instanceof Element && e.target.closest("[data-mu-inicial]");
    if (!b) return;
    const id = b.dataset.muInicial;
    try { if (inicial() === id) localStorage.removeItem(CHAVE); else localStorage.setItem(CHAVE, id); } catch { return; }
    b.outerHTML = botaoInicial(id);
    document.querySelector(`[data-mu-inicial="${id}"]`)?.focus({ preventScroll: true });
  });
  // só na abertura do site, no endereço principal: um link para outra página sempre vale mais
  if (inicial() && /^#?\/?$/.test(location.hash) && /\/(index\.html)?$/.test(location.pathname) && performance.getEntriesByType?.("navigation")[0]?.type === "navigate") history.replaceState(null, "", `#/copa/${inicial()}`);

  /* ---------- como funciona: tirado do tamanho da liga e das vagas da tabela ---------- */
  function como(id, D) {
    const c = C[id];
    if (c.como) return c.como;
    const n = D.geral.length, r = Math.max(0, ...D.jogos.map((j) => j.rodada || 0)), o = (a, b) => (a === b ? `${a}º` : `${a}º ao ${b}º`);
    return [`${n} clubes em pontos corridos${r === 2 * (n - 1) ? `, todos contra todos em turno e returno: ${r} rodadas` : ""}.`,
      ...(D.zonas || []).map(([a, b, , nome]) => `${nome}: ${o(a, b)}.`), ...(c.desempate ? [`Desempate: ${c.desempate}.`] : [])];
  }

  /* ---------- placar do dia na ESPN ----------
     A data da consulta é a de Nova York (é assim que a ESPN separa os dias): jogo depois da meia-noite de Brasília ainda
     está no dia anterior de lá. */
  const diaEspn = () => new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10).replace(/-/g, "");
  const hojeBR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  let nomes = null; // id da ESPN -> nome do clube no site (dados/ligas/clubes.json)
  async function placarDoDia(lg) {
    if (!nomes) nomes = (await window.DADOS.carrega("ligas/clubes").catch(() => null))?.nomes || {};
    const r = await fetch(`https://site.web.api.espn.com/apis/site/v2/sports/soccer/${lg}/scoreboard?dates=${diaEspn()}`, { cache: "no-store" });
    if (!r.ok) throw new Error(`ESPN ${r.status}`);
    const sb = await window.SEG.json(r);
    return (sb.events || []).map((ev) => {
      const c = ev.competitions[0], tp = c.status?.type || {};
      const lado = (q) => { const x = c.competitors.find((y) => y.homeAway === q), g = x.score?.value ?? x.score; return { id: String(x.team.id), nome: nomes?.[x.team.id] || x.team.displayName, logo: x.team.logo, gols: tp.state === "pre" || g === "" || g == null ? null : +g }; };
      const t = new Date(Date.parse(ev.date) - 3 * 3600e3).toISOString();
      return { id: ev.id, data: t.slice(0, 10), hora: c.timeValid === false ? null : t.slice(11, 16), estado: tp.state === "post" && tp.completed === false ? "pre" : tp.state, relogio: tp.name === "STATUS_HALFTIME" ? "intervalo" : c.status?.displayClock || "", casa: lado("home"), fora: lado("away") };
    });
  }

  /* ---------- #/copa/mundo: jogos de hoje de todas as ligas ---------- */
  const estado = {}; // liga -> jogos do dia
  let filtro = "todos", relogio = null;
  const linha = (id, j) => {
    const t = (x) => `<span class="mu-t">${window.GFX.crestOutro(x.nome, x.logo, 24)}<b>${esc(x.nome)}</b><em>${x.gols ?? ""}</em></span>`;
    return `<li><a class="mu-j ${j.estado}" href="#/copa/${id}/jogo/${encodeURIComponent(j.id)}"><span class="mu-q${j.estado === "in" ? " vivo" : ""}">${j.estado === "in" ? esc(j.relogio || "ao vivo") : j.estado === "post" ? "Fim" : esc(j.hora || "a definir")}</span>${t(j.casa)}${t(j.fora)}</a></li>`;
  };
  const ORDEM = { in: 0, pre: 1, post: 2 };
  function corpo() {
    const prontos = ids.filter((id) => estado[id]), falta = ids.length - prontos.length;
    const vivos = prontos.reduce((t, id) => t + estado[id].filter((j) => j.estado === "in").length, 0);
    const temVivo = (l) => (l.some((j) => j.estado === "in") ? 1 : 0);
    const blocos = prontos.map((id) => [id, estado[id].filter((j) => filtro === "todos" || j.estado === filtro)]).filter(([, l]) => l.length).sort((a, b) => temVivo(b[1]) - temVivo(a[1]));
    const bloco = ([id, l]) => `<section class="card"><h2 class="card-h"><a href="#/copa/${id}">${emblema(id, 24)} ${esc(C[id].nome)}</a> <small>${esc(C[id].paisNome)}</small></h2>
        <ul class="mu-jogos">${[...l].sort((a, b) => ORDEM[a.estado] - ORDEM[b.estado] || (a.hora || "99").localeCompare(b.hora || "99")).map((j) => linha(id, j)).join("")}</ul></section>`;
    const nada = filtro === "in" ? "Nenhum jogo destas ligas com a bola rolando agora." : filtro === "todos" ? "Nenhum jogo destas ligas hoje. Escolha um país na faixa de cima para ver a tabela e as próximas rodadas." : "Nenhum jogo com este filtro.";
    return `<div class="chips mu-filtros" role="group" aria-label="Filtrar jogos">${[["todos", "Todos"], ["in", `Ao vivo${vivos ? ` (${vivos})` : ""}`], ["pre", "Ainda hoje"], ["post", "Encerrados"]].map(([k, t]) => `<button type="button" class="chip${k === filtro ? " on" : ""}" data-mu-f="${k}" aria-pressed="${k === filtro}">${t}</button>`).join("")}</div>
      ${blocos.length ? `<div class="mu-grade">${blocos.map(bloco).join("")}</div>` : falta ? "" : `<div class="card"><div class="empty" style="padding:36px">${nada}</div></div>`}
      ${falta ? `<p class="source" role="status">Buscando os jogos de mais ${falta} liga${falta > 1 ? "s" : ""}…</p>` : ""}`;
  }
  const pagina = () => `<div class="cp cp-mundo" data-copa="mundo">${trilho("mundo")}
      <div class="page-head"><div><div class="eyebrow">Campeonatos pelo mundo</div><h1>Jogos de hoje</h1><p>O placar vem direto da ESPN enquanto a página está aberta. Toque num jogo para o minuto a minuto, e num país para a tabela.</p></div></div>
      <div data-mu-corpo>${corpo()}</div><p class="source">Horários de Brasília · fonte: ESPN</p></div>`;
  async function monta(root) {
    const el = root.querySelector('[data-copa="mundo"]');
    if (!el) return;
    const alvo = el.querySelector("[data-mu-corpo]");
    const pinta = () => {
      if (!el.isConnected) return;
      const foco = document.activeElement?.dataset?.muF;
      alvo.innerHTML = corpo();
      if (foco) alvo.querySelector(`[data-mu-f="${foco}"]`)?.focus({ preventScroll: true });
    };
    alvo.addEventListener("click", (e) => { const b = e.target.closest("[data-mu-f]"); if (b) { filtro = b.dataset.muF; pinta(); } });
    const dia = hojeBR();
    const le = async (id) => { try { estado[id] = (await placarDoDia(C[id].lg)).filter((j) => j.data === hojeBR() || j.estado === "in"); } catch { estado[id] = estado[id] || []; } };
    // 4 ligas por vez: a lista aparece aos poucos, sem abrir 16 conexões juntas
    const lote = async (l) => { for (let i = 0; i < l.length && el.isConnected; i += 4) { await Promise.all(l.slice(i, i + 4).map(le)); pinta(); } };
    clearInterval(relogio);
    await lote(ids);
    if (!el.isConnected) return;
    relogio = setInterval(() => {
      if (!el.isConnected) return clearInterval(relogio);
      if (document.hidden) return;
      if (hojeBR() !== dia) return lote(ids);
      // só as ligas com jogo rolando ou para começar em até 10 minutos
      const ja = new Date(Date.now() - 3 * 3600e3 + 10 * 60e3).toISOString().slice(11, 16);
      const l = ids.filter((id) => (estado[id] || []).some((j) => j.estado === "in" || (j.estado === "pre" && j.hora && j.hora <= ja)));
      if (l.length) lote(l);
    }, 20000);
  }

  /* ---------- escalações do último jogo (Escalação do clube e Bora pro jogo) ----------
     entram junto das outras competições em ESCALACOES_COMP, que é onde a prancheta procura */
  const postas = new Map();
  function escalacoes(id) {
    if (!tem(id)) return Promise.resolve(false);
    if (!postas.has(id)) postas.set(id, (async () => {
      const [d] = await Promise.all([window.DADOS.carrega(`ligas/escalacoes-${id}`), window.ESCALACOES_COMP || window.DADOS.carrega("escalacoes-comp").catch(() => null)]);
      if (!d?.times) { postas.delete(id); return false; }
      window.ESCALACOES_COMP = window.ESCALACOES_COMP || { times: {} };
      Object.assign(window.ESCALACOES_COMP.times, d.times);
      return true;
    })());
    return postas.get(id);
  }
  // link direto para a prancheta (#/bora-pro-jogo/e83/e86): procura os clubes liga por liga, começando pela última aberta
  async function acheTimes(ks) {
    const falta = () => ks.some((k) => !window.ESCALACOES_COMP?.times?.[k]);
    let antes = null;
    try { antes = sessionStorage.getItem("placar:tema-bora"); } catch { /* sem armazenamento */ }
    for (const id of [...ids].sort((a, b) => (b === antes) - (a === antes))) { if (!falta()) break; await escalacoes(id).catch(() => {}); }
  }

  // clube de fora nas peças de jogo (pressão, chutes, replay): cores da ESPN, sigla e nome do site
  function clube(D, t) {
    const [a, b] = D.cores?.[t.id] || [];
    return { id: `e${t.id}`, name: t.nome, abbr: t.nome, short: t.abrev || t.nome.slice(0, 3).toUpperCase(), colors: [a || "#4b5563", b || "#ffffff", "#9aa4b2"] };
  }
  window.MUNDO = Object.freeze({ C, porLg, ids, tem, emblema, bandeira, trilho, divisoes, botaoInicial, inicial, como, diaEspn, hojeBR, pagina, monta, clube, escalacoes, acheTimes });
})();
