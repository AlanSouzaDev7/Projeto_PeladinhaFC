/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 6f453e2ff8 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — clubes das ligas de fora como clubes do site (#/clube/<id>, a mesma página do Flamengo ou do Cruzeiro)
   De onde vem cada coisa:
     dados/ligas/clubes.json          id do site de cada clube (estável) e a liga dele
     dados/ligas/site-<liga>.json     ficha, calendário, elenco e último time, no formato dos dados da Série A (server/ligas_mundo.py)
     js/identidades-mundo.js          fundação, cidade, estádio, apelido, cores oficiais e maior goleada (Wikidata e Wikipédia)
   A identidade (cena de abertura, GOL!, bordão) é a mesma linguagem dos outros clubes (js/clubes-mundo.js); quem já tem
   cena feita à mão (os 6 primeiros da Inglaterra) fica com a dela.
   CLUBES_LIGAS.prepara(id) carrega o que falta e devolve o clube; CLUBES_LIGAS.injeta() devolve os dados dos clubes de fora
   aos arquivos da Série A quando eles são relidos (calendário, elencos).
   ========================================================================== */
(() => {
  "use strict";
  const { byId } = window.PD;
  const ID = () => window.IDENTIDADES_MUNDO?.clubes || {};
  const guarda = { form: {}, squads: {}, last: {} };
  let indice = null;
  const ligas = {};
  // ligas com identidade feita à mão: os arquivos do país vêm junto (só os clubes aprovados aparecem fora da prévia)
  const MAO = { "premier-league": ["clubes-inglaterra", "hero-scenes-inglaterra"], laliga: ["clubes-espanha", "hero-scenes-espanha"], "serie-a-italia": ["clubes-italia", "hero-scenes-italia"], "bundesliga": ["clubes-alemanha", "hero-scenes-alemanha"], "ligue-1": ["clubes-franca", "hero-scenes-franca"], "liga-portugal": ["clubes-portugal", "hero-scenes-portugal"], "saudi-pro-league": ["clubes-arabia", "hero-scenes-arabia"], "mls": ["clubes-eua", "hero-scenes-eua"], "liga-argentina": ["clubes-argentina", "hero-scenes-argentina"], "championship": ["clubes-acesso-mundo", "hero-scenes-acesso-mundo"], "laliga-2": ["clubes-acesso-mundo", "hero-scenes-acesso-mundo"], "serie-b-italia": ["clubes-acesso-mundo", "hero-scenes-acesso-mundo"], "bundesliga-2": ["clubes-acesso-mundo", "hero-scenes-acesso-mundo"], "ligue-2": ["clubes-acesso-mundo", "hero-scenes-acesso-mundo"], "usl-championship": ["clubes-acesso-mundo", "hero-scenes-acesso-mundo"], "primera-nacional": ["clubes-acesso-mundo", "hero-scenes-acesso-mundo"] };
  const pede = (n) => window.DADOS.carrega(n).catch(() => null);
  const carregaIndice = () => (indice ||= pede("ligas/clubes").then((d) => { if (!d?.liga) indice = null; return d; }));

  function injeta() {
    if (window.CLUB_FORM) { window.CLUB_FORM.clubs = window.CLUB_FORM.clubs || {}; Object.assign(window.CLUB_FORM.clubs, guarda.form); }
    else if (Object.keys(guarda.form).length) window.CLUB_FORM = { clubs: { ...guarda.form } };
    if (window.SQUADS) Object.assign(window.SQUADS, guarda.squads); else window.SQUADS = { ...guarda.squads };
    if (window.SQUADS_LAST) Object.assign(window.SQUADS_LAST, guarda.last); else window.SQUADS_LAST = { ...guarda.last };
  }
  const OK = (h) => typeof h === "string" && /^#[0-9a-f]{6}$/i.test(h);
  function monta(x, lid) {
    if (byId[x.id] && !byId[x.id].liga) return; // nunca toma o lugar de um clube brasileiro
    const K = window.CLUBES_MUNDO_KIT, w = ID()[x.espn] || {}, C = window.MUNDO?.C[lid] || {};
    let cores = (w.cores || []).filter(OK);
    if (cores.length < 2) cores = [...cores, ...x.colors.filter(OK)].filter((v, i, l) => l.indexOf(v) === i);
    // a cor principal precisa aparecer no fundo escuro: branco vai para segundo lugar
    if (K && cores.length > 1 && K.lum(cores[0]) > 0.8) cores = [cores[1], cores[0], ...cores.slice(2)];
    const c = {
      id: x.id, name: x.name, short: x.short, abbr: x.abbr, city: w.cidade || "", uf: C.paisNome || "", pais: C.paisNome || "", founded: w.fundado || "—",
      stadium: w.estadio || x.stadium || "", nick: w.apelido || x.name, oficial: w.oficial, colors: [cores[0] || "#4b5563", cores[1] || "#ffffff", "#111111"], kit: "solid",
      espn: x.espn, liga: lid, extra: true, mundo: true, idol: null, rival: null, goleada: w.goleada || null, divisao: C.nome, comps: [lid], nomes: [x.name, w.oficial].filter(Boolean),
    };
    // identidade feita à mão e aprovada pelo dono (js/clubes-inglaterra.js): ficha, cores, rival e maior goleada vêm dela
    const mao = Object.values(window.IDENTIDADES_MAO || {}).filter((p) => p.mostra(x.id)).map((p) => p.clubes[x.id]).find(Boolean) || null;
    if (mao) for (const k of ["city", "founded", "stadium", "nick", "colors", "kit", "rival", "goleada", "short"]) if (mao[k] != null) c[k] = mao[k];
    if (K) c.mascote = K.mascote({ nome: x.name, apelido: w.apelido, oficial: w.oficial });
    Object.defineProperty(c, "logo", { enumerable: true, configurable: true, get: () => (window.PLACAR_CONFIG?.escudosOficiais === true ? x.logo || undefined : undefined) });
    byId[c.id] = c;
    if (!window.GOALBUG?.has?.(c.id)) K?.marca(c);
    K?.cena(c, w);
  }
  function carregaLiga(lid) {
    return (ligas[lid] ||= Promise.all([pede(`ligas/site-${lid}`), window.COPA?.carrega(lid)]).then(([d]) => {
      if (!d?.cadastro) { delete ligas[lid]; return null; }
      for (const x of Object.values(d.cadastro)) monta(x, lid);
      Object.assign(guarda.form, d.form); Object.assign(guarda.squads, d.squads); Object.assign(guarda.last, d.last);
      injeta();
      return d;
    }));
  }
  /* clube de fora pelo id do site: carrega o índice, a liga e a identidade; null se não é clube de nenhuma liga ligada */
  async function prepara(id) {
    if (byId[id]?.liga && ligas[byId[id].liga]) { await ligas[byId[id].liga]; return byId[id]; }
    const ix = await carregaIndice(), lid = ix?.liga?.[id];
    if (!lid || !window.MUNDO?.tem(lid)) return null;
    // os 6 primeiros da Inglaterra têm cena, GOL! e bordão feitos à mão (aprovados em 20/12/2026)
    const mao = MAO[lid] || [];
    await Promise.all([window.MODULOS?.carrega(["identidades-mundo", ...mao]).catch(() => null), window.DADOS.carrega("club-form").catch(() => null), window.DADOS.carrega("squads").catch(() => null)]);
    // manchetes do clube (robôs de notícias, server/noticias_clubes.py): pequenas, vêm junto; sem elas vale a da liga
    // estatísticas do elenco (súmulas do clube), departamento médico (server/dm_mundo.py) e ídolo: arquivos pequenos, juntos
    const talvez = (nome) => window.DADOS.carrega(nome).catch(() => null);
    await Promise.all([carregaLiga(lid), talvez(`ligas/noticias-${lid}`), talvez(`ligas/dm-${lid}`), talvez(`ligas/idolos-${lid}`), talvez(`escalacoes-jogos/${id}`), talvez(`pessoas/${id}`)]);
    return byId[id] || null;
  }
  // a tabela da liga do clube no formato da Série A (state.standings): o grupo dele, quando a liga tem conferências ou zonas
  function tabela(lid, sid) {
    const D = window.LIGAS_DADOS?.[lid], ix = window.LIGAS_DADOS?.clubes?.ids || {};
    if (!D) return [];
    const g = D.grupos.find((x) => x.linhas.some((r) => ix[r.id] === sid)) || D.grupos[0] || { linhas: D.geral };
    return g.linhas.map((r, i) => ({ id: ix[r.id] || `x${r.id}`, p: r.p, j: r.j, w: r.v, d: r.e, l: r.d, gf: r.gp, ga: r.gc, sg: r.gp - r.gc, pct: window.PD.aprov(r.p, r.j), ca: r.ca || 0, cv: r.cv || 0, pos: r.pos || i + 1 }));
  }
  const zonas = (lid, sid) => { const D = window.LIGAS_DADOS?.[lid], ix = window.LIGAS_DADOS?.clubes?.ids || {}; return (D?.grupos.find((x) => x.linhas.some((r) => ix[r.id] === sid)) || {}).zonas || D?.zonas || []; };
  const vaga = (lid, sid, pos) => (zonas(lid, sid).find(([a, b]) => pos >= a && pos <= b) || [])[3] || "Meio da tabela";
  const daLiga = (id) => byId[id]?.liga || null;
  window.CLUBES_LIGAS = Object.freeze({ prepara, injeta, tabela, zonas, vaga, daLiga, carregaIndice });
})();
