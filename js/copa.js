/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 3fe5b3e403 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — outras competições (#/copa/<id>[/aba][/extra])
   Libertadores, Sul-Americana, Copa do Brasil e estaduais, no mesmo desenho do Brasileirão, com a cara de cada
   torneio: cores, a miniatura da taça oficial (js/tacas.js) e uma abertura animada própria.
   Abas: visão geral, classificação, mata-mata, jogos, rankings, clubes, simulador e Bora pro jogo.
   Dados: js/competicoes/<id>.js (ou /api/competicao/<id>), gravados pelo robô; no dia de jogo, o placar é
   atualizado direto da ESPN a cada 30 s.
   ========================================================================== */
(() => {
  const { byId } = window.PD;
  const { crest, crestOutro, display, onColor } = window.GFX;
  const esc = (t) => window.SEG.esc(t);
  const reduzido = () => matchMedia("(prefers-reduced-motion: reduce)").matches || new URLSearchParams(location.search).has("estatico");

  /* ---------- as competições ---------- */
  const C = {
    libertadores: { nome: "Libertadores", longo: "Copa Libertadores", lema: "A copa do continente", cores: ["#c9a24a", "#0b0b0d", "#f1dfa6"], tipo: "copa", lg: "conmebol.libertadores",
      como: ["47 clubes da América do Sul. As três fases preliminares são mata-mata em ida e volta.", "32 clubes na fase de grupos: 8 grupos de 4, todos contra todos em ida e volta. Os 2 primeiros avançam; o 3º vai para os playoffs da Sul-Americana.",
        "Das oitavas à semifinal, mata-mata em ida e volta. Empate no placar somado vai para os pênaltis (o gol fora de casa não desempata).", "Final em jogo único, em estádio escolhido antes do torneio."] },
    "sul-americana": { nome: "Sul-Americana", longo: "Copa Sul-Americana", lema: "O caminho do continente", cores: ["#2f7bdc", "#071a3a", "#7fd3ff"], tipo: "copa", lg: "conmebol.sudamericana",
      como: ["A 1ª fase é em jogo único, entre clubes do mesmo país. Brasileiros e argentinos entram direto na fase de grupos.", "Fase de grupos: 8 grupos de 4, ida e volta. O 1º vai direto às oitavas; o 2º joga os playoffs contra um 3º colocado da Libertadores.",
        "Playoffs, oitavas, quartas e semifinal em ida e volta; empate no placar somado vai para os pênaltis.", "Final em jogo único, em estádio escolhido antes do torneio."] },
    "copa-do-brasil": { nome: "Copa do Brasil", longo: "Copa do Brasil", lema: "Mata-mata do primeiro ao último jogo", cores: ["#13a551", "#0a2a5e", "#ffd23f"], tipo: "mata", lg: "bra.copa_do_brazil", como: null },
    paulistao: { nome: "Paulistão", longo: "Campeonato Paulista", lema: "O estadual de São Paulo", cores: ["#d6202f", "#111111", "#ffffff"], tipo: "estadual", uf: "SP", lg: "bra.camp.paulista" },
    carioca: { nome: "Carioca", longo: "Campeonato Carioca", lema: "O estadual do Rio", cores: ["#2b6fd6", "#ffffff", "#0b2e6b"], tipo: "estadual", uf: "RJ", lg: "bra.camp.carioca" },
    mineiro: { nome: "Mineiro", longo: "Campeonato Mineiro", lema: "O estadual de Minas", cores: ["#d1202f", "#ffffff", "#8a0f18"], tipo: "estadual", uf: "MG", lg: "bra.camp.mineiro" },
    gauchao: { nome: "Gauchão", longo: "Campeonato Gaúcho", lema: "O estadual do Rio Grande do Sul", cores: ["#1e9e4a", "#d62828", "#f4c430"], tipo: "estadual", uf: "RS", lg: "bra.camp.gaucho" },
    // Brasileirão: a Série A é o site principal; B, C e D usam esta página, com a identidade do Brasileirão em outro tom
    "serie-b": { nome: "Série B", longo: "Brasileirão Série B", lema: "20 clubes, 38 rodadas, 4 vagas na elite", cores: ["#2f6fe4", "#0a1a3f", "#ffd23f"], tipo: "liga", serie: "B", lg: "bra.2",
      como: ["20 clubes em pontos corridos, todos contra todos em turno e returno: 38 rodadas.", "O 1º e o 2º sobem direto para a Série A. Do 3º ao 6º, playoffs em ida e volta (3º x 6º e 4º x 5º): os dois vencedores também sobem.", "Os 4 últimos caem para a Série C.", "Desempate: vitórias, saldo de gols, gols pró, confronto direto, cartões vermelhos e amarelos."] },
    "serie-c": { nome: "Série C", longo: "Brasileirão Série C", lema: "Do pontos corridos ao quadrangular do acesso", cores: ["#12a37a", "#062a22", "#c8f169"], tipo: "liga", serie: "C", lg: "bra.3",
      // 2027 é a transição da CBF: 24 clubes (serão 28 a partir de 2028), no mesmo formato
      comoDesde: { ano: 2027, como: ["1ª fase: 24 clubes em turno único, 23 rodadas.", "Os 8 primeiros vão à 2ª fase: dois grupos de 4, ida e volta. Os 2 primeiros de cada grupo sobem para a Série B.", "Os líderes dos grupos fazem a final, em ida e volta.", "Os 2 últimos da 1ª fase caem para a Série D."] },
      como: ["1ª fase: 20 clubes em turno único, 19 rodadas.", "Os 8 primeiros vão à 2ª fase: dois grupos de 4, ida e volta. Os 2 primeiros de cada grupo sobem para a Série B.", "Os líderes dos grupos fazem a final, em ida e volta.", "Os 2 últimos da 1ª fase caem para a Série D."] },
    "serie-d": { nome: "Série D", longo: "Brasileirão Série D", lema: "96 clubes de todo o país atrás de 6 vagas", cores: ["#d9472b", "#2a0d08", "#ffb547"], tipo: "liga", serie: "D", lg: "bra.4",
      como: ["1ª fase: 96 clubes em 16 grupos de 6, divididos por região, em ida e volta.", "Os 4 primeiros de cada grupo seguem para o mata-mata (ida e volta) até a final.", "Os 4 semifinalistas sobem para a Série C. Os 4 eliminados nas quartas disputam mais 2 vagas em playoffs, em ida e volta."] },
    ...(window.MUNDO?.C || {}), // ligas de fora do Brasil (js/mundo.js), só as ligadas em js/config.js
  };
  const mundo = (id) => !!C[id]?.mundo;
  const dadosDe = (id) => (mundo(id) ? window.LIGAS_DADOS?.[id] : window.COMPETICOES?.[id]);
  const temporada = (D) => esc(D?.temporada || "");
  const SERIES = ["serie-b", "serie-c", "serie-d"];
  const ESTADUAIS = ["paulistao", "carioca", "mineiro", "gauchao"];
  // ano da edição que está no site: o dos dados dela (em janeiro os estaduais já são os novos e a Libertadores ainda é a
  // que terminou). Antes de os dados chegarem, o do calendário; carrega() acerta
  const anoDe = (id) => String(dadosDe(id)?.temporada || (ESTADUAIS.includes(id) || id === "copa-do-brasil" ? new Date(Date.now() - 3 * 3600e3).getUTCFullYear() : window.PD.ano()));
  const spanAno = (id) => `<span data-cp-ano="${id}">${esc(anoDe(id))}</span>`;
  const acertaAno = (id) => document.querySelectorAll(`[data-cp-ano="${id}"]`).forEach((el) => { el.textContent = anoDe(id); });
  // identidade do Brasileirão (Série A): verde-bandeira, amarelo-ouro e azul-marinho
  const BRASILEIRAO = { nome: "Brasileirão", cores: ["#00a859", "#062a1a", "#ffd200"] };
  const familia = (id) => (id === "mundo" && window.MUNDO?.ids.length ? "mundo" : id === "estaduais" ? "estaduais" : SERIES.includes(id) ? "brasileirao" : C[id] ? id : "brasileirao");

  /* ---------- emblemas (desenhos próprios do site) ---------- */
  // Desenhos do próprio site (nenhum logo oficial é copiado): cada um parte da forma do troféu ou da ideia do torneio
  const EMB = {
    // Brasileirão: taça de alças altas sobre base em degraus, com o losango e o círculo da bandeira no bojo
    brasileirao: `<path d="M21 8h22l-1.5 15.5C40.5 32 36.5 37 32 37s-8.5-5-9.5-13.5z" fill="var(--e3,#ffd200)"/><path d="M21 11c-6 0-9 3-8.5 7.5.6 5 5.5 7.5 10.5 7.6M43 11c6 0 9 3 8.5 7.5-.6 5-5.5 7.5-10.5 7.6" fill="none" stroke="var(--e3,#ffd200)" stroke-width="2.6" stroke-linecap="round"/><path d="m32 12.5 8 7.5-8 7.5-8-7.5z" fill="var(--e1,#00a859)"/><circle cx="32" cy="20" r="3.6" fill="#0a2a66"/><path d="M29 37h6v6h-6z" fill="var(--e3,#ffd200)"/><path d="M23 43h18l2 5H21zM19 48h26v5H19z" fill="var(--e3,#ffd200)"/><path d="M19 48h26" stroke="var(--e2,#062a1a)" stroke-width="1.2" opacity=".5"/>`,
    // Libertadores: taça com a figura no alto, em ouro
    libertadores: `<circle cx="32" cy="7" r="3.4" fill="var(--e1,currentColor)"/><path d="M29 11h6l1.5 6h-9z" fill="var(--e1,currentColor)"/><path d="M20 18h24c0 10-4.6 16-12 16s-12-6-12-16z" fill="var(--e1,currentColor)"/><path d="M20 21c-5 0-7 2.5-6.4 6 .6 3.4 4 5 8 5M44 21c5 0 7 2.5 6.4 6-.6 3.4-4 5-8 5" fill="none" stroke="var(--e1,currentColor)" stroke-width="2.4"/><path d="M29.5 34h5l1 7h-7z" fill="var(--e1,currentColor)"/><path d="M22 41h20v5H22zM19 47h26v6H19z" fill="var(--e1,currentColor)"/><path d="M22 47h20" stroke="var(--e2,#0b0b0d)" stroke-width="1.4"/>`,
    // Sul-Americana: disco do continente cortado por faixas em movimento
    "sul-americana": `<circle cx="32" cy="30" r="22" fill="var(--e1,currentColor)"/><path d="M12 24c8-6 16 4 24-2s12-4 16 0M11 33c9-6 17 4 25-2s12-4 17 0M14 42c8-5 15 3 22-1s10-3 14 0" fill="none" stroke="var(--e3,#7fd3ff)" stroke-width="3" stroke-linecap="round"/>`,
    // Copa do Brasil: linhas da chave que se fecham num troféu
    "copa-do-brasil": `<path d="M4 10h9v10h7M4 30h9V20M4 34h9v10h7M4 54h9V44M20 15v10h6M20 39v10h6" fill="none" stroke="var(--e3,currentColor)" stroke-width="2.4" stroke-linejoin="round"/><path d="M26 20v12M26 44V32h4" fill="none" stroke="var(--e3,currentColor)" stroke-width="2.4"/><path d="M34 17h22c0 11-4.5 17-11 17s-11-6-11-17z" fill="var(--e1,currentColor)"/><path d="M42.5 34h5l1 6h-7zM37 40h16v5H37zM35 46h20v6H35z" fill="var(--e1,currentColor)"/><path d="m45 21 2 4.2 4.6.5-3.4 3.1.9 4.5-4.1-2.3-4.1 2.3.9-4.5-3.4-3.1 4.6-.5z" fill="var(--e3,#ffd23f)"/>`,
    estadual: `<path d="M32 4 53 11v16c0 13-9 21.5-21 26C20 48.5 11 40 11 27V11z" fill="var(--e1,currentColor)"/><path d="M32 9 48 14.5v12c0 10.5-7 17.5-16 21-9-3.5-16-10.5-16-21v-12z" fill="none" stroke="var(--e3,#fff)" stroke-width="1.6" opacity=".8"/>`,
    estaduais: `<path d="M20 8 34 4l10 6 10-2-2 14 4 10-8 6-4 12-12 4-10-8-8 0 2-12-6-8 6-8z" fill="var(--e1,currentColor)" stroke-linejoin="round"/><circle cx="32" cy="28" r="5" fill="var(--e3,#fff)"/>`,
  };
  const corDe = (id) => (C[id]?.cores || (id === "estaduais" ? C.paulistao.cores : BRASILEIRAO.cores));
  // na faixa e na abertura o texto é branco: quem tem branco como 2ª cor (Mineiro, Carioca) usa a 3ª no fundo
  const corFaixa = (id) => { const [a, b, c] = corDe(id); return b === "#ffffff" ? [a, c, b] : [a, b, c]; };
  /* emblema = a taça real de cada competição, em 3D (js/tacas.js) */
  const emblema = (id, n = 44) => {
    if (mundo(id)) return MUNDO.emblema(id, n);
    const [e1, e2, e3] = corDe(id), cores = `--e1:${e1};--e2:${e2};--e3:${e3}`;
    if (window.TACAS) return TACAS.img(C[id] || id === "estaduais" ? id : "brasileirao", n, cores);
    const desenho = EMB[C[id]?.tipo === "estadual" ? "estadual" : familia(id)] || EMB.brasileirao; // reserva, se js/tacas.js faltar
    return `<svg class="cp-emb" width="${n}" height="${n}" viewBox="0 0 64 60" aria-hidden="true" style="${cores}">${desenho}</svg>`;
  };

  /* ---------- trilho de competições (Brasileirão e as outras, no mesmo lugar) ----------
     Cada item leva o emblema nas cores do próprio torneio; o ativo se abre com o nome, preenchido com a cor dele. */
  /* para onde a faixa de competições leva: a página da competição (padrão) ou, dentro da aba Tabela, a tabela dela */
  const ALVO_COPA = (x) => (x === "brasileirao" ? "#/" : `#/copa/${x}`);
  const ALVO_TABELA = (x) => (x === "brasileirao" || x === "serie-a" ? "#/tabela" : x === "estaduais" ? "#/tabela/campeonato/paulistao" : `#/tabela/campeonato/${x}`);
  function barra(ativo = "brasileirao", alvo = ALVO_COPA) {
    const paises = window.MUNDO?.trilho(ativo, alvo === ALVO_COPA ? null : alvo) || "";
    if (mundo(ativo)) return paises;
    const f = familia(ativo), est = ESTADUAIS.includes(ativo) || ativo === "estaduais";
    const item = (href, id, nome, on) => { const [a, b, c] = corDe(id); return `<a class="cp-bar-i ${on ? "on" : ""}" href="${href}" data-cp-ir="${id}" style="--cpc:${a};--cpc2:${b};--cpc3:${c}"${on ? ' aria-current="page"' : ""}>${emblema(id, 24)}<span>${nome}</span></a>`; };
    return `${paises}<nav class="cp-bar" aria-label="Competições">
      ${item(alvo("brasileirao"), "brasileirao", "Brasileirão", f === "brasileirao")}
      ${item(alvo("libertadores"), "libertadores", "Libertadores", f === "libertadores")}
      ${item(alvo("sul-americana"), "sul-americana", "Sul-Americana", f === "sul-americana")}
      ${item(alvo("copa-do-brasil"), "copa-do-brasil", "Copa do Brasil", f === "copa-do-brasil")}
      ${item(alvo("estaduais"), "estaduais", "Estaduais", est)}
    </nav>`;
  }
  // faixa da competição: o emblema grande, o nome e a temporada sobre o campo de cor do torneio (estilo grafismo de TV)
  const SERIE_HREF = { A: "#/", B: "#/copa/serie-b", C: "#/copa/serie-c", D: "#/copa/serie-d" };
  function faixa(id, opts = {}) {
    const f = familia(id), c = C[id], [e1, e2, e3] = corFaixa(id);
    const serie = c?.serie || (f === "brasileirao" ? "A" : null);
    const nome = f === "brasileirao" ? "Brasileirão" : id === "estaduais" ? "Estaduais" : c?.tipo === "estadual" ? c.nome : c?.longo || "";
    const sub = f === "brasileirao" ? `Série ${serie} · ${C[id] ? spanAno(id) : window.PD.ano()}` : opts.sub ? esc(opts.sub) : c?.mundo ? esc(c.paisNome) : c?.tipo === "estadual" ? `${esc(c.longo)} · ${spanAno(id)}` : c ? `Temporada ${spanAno(id)}` : "";
    const series = c?.mundo ? MUNDO.divisoes(id) : f === "brasileirao" ? `<nav class="cpx-series" aria-label="Séries do Brasileirão">${["A", "B", "C", "D"].map((x) => `<a href="${SERIE_HREF[x]}" class="${x === serie ? "on" : ""}"${x === serie ? ' aria-current="page"' : ""}>Série ${x}</a>`).join("")}</nav>` : "";
    return `<section class="cpx-faixa cpx-${c?.mundo ? "mundo" : f === "brasileirao" ? `bra serie-${serie.toLowerCase()}` : f}${c?.uf ? ` uf-${c.uf.toLowerCase()}` : ""}" style="--e1:${e1};--e2:${e2};--e3:${e3}" data-cpx-faixa="${id}">
      <div class="cpx-campo" aria-hidden="true"><i></i><i></i><i></i></div>
      ${c?.mundo && !window.TACAS?.tem(id) ? `<span class="cpx-emb">${emblema(id, 84)}</span>` : c?.mundo ? `<button type="button" class="cpx-emb" data-taca="${esc(id)}" data-nome="${esc(c.longo)}" aria-label="Ver a taça em 3D" aria-haspopup="dialog">${emblema(id, 84)}<span class="taca-3d" aria-hidden="true">3D</span></button>` : `<button type="button" class="cpx-emb" data-taca="${C[id] || id === "estaduais" ? id : "brasileirao"}" data-nome="${esc(c?.longo || (id === "estaduais" ? "Estaduais" : "Brasileirão Série A"))}" aria-label="Ver a taça em 3D" aria-haspopup="dialog">${emblema(id, 84)}<span class="taca-3d" aria-hidden="true">3D</span></button>`}
      <div class="cpx-txt"><small data-cp-eyebrow>${sub}</small><h1>${esc(nome)}</h1>${opts.lema !== false && c?.lema ? `<p class="cp-lema">${esc(c.lema)}</p>` : ""}${c?.mundo ? MUNDO.botaoInicial(id) : ""}</div>
      <div class="cpx-lado"><div class="cp-topo-fase" data-cp-fase>${opts.fase || ""}</div>${series}</div>
    </section>`;
  }

  /* ---------- tema (cores do site) e abertura animada ---------- */
  function tema(id) {
    const f = familia(id);
    if (f === "mundo" || (f === "brasileirao" && !SERIES.includes(id))) return null;
    const cores = (C[id] || C.paulistao).cores;
    return { id: `comp-${id}`, colors: cores };
  }
  /* ---------- abertura animada ----------
     O emblema se desenha no centro sobre o campo de cor do torneio, o nome entra por uma máscara e tudo se recolhe para
     o lugar da faixa da competição (FLIP). Completa (1,4 s) em toda troca de competição. Um toque pula; com "reduzir
     movimento", nada. */
  let introEm = null;
  function intro(id) {
    if (reduzido() || id === "mundo") return;
    const f = ESTADUAIS.includes(id) || SERIES.includes(id) ? id : familia(id), c = C[id], [e1, e2, e3] = corFaixa(id);
    const nome = f === "brasileirao" ? "Brasileirão" : id === "estaduais" ? "Estaduais" : c?.tipo === "estadual" ? c.nome : c?.nome || "";
    const sub = f === "brasileirao" ? `Série A · ${window.PD.ano()}` : SERIES.includes(id) ? `${esc(c.longo.replace("Brasileirão ", ""))} · ${spanAno(id)}` : esc(c?.lema || "");
    document.querySelector(".cpx-intro")?.remove();
    // abertura completa em TODA troca de competição (antes, da 2ª vez na visita ela vinha curta, sem a taça girando,
    // e parecia que a animação tinha falhado ao voltar para uma competição já aberta)
    const curta = false;
    const el = document.createElement("div");
    el.className = `cpx-intro cpx-${c?.mundo ? "mundo" : familia(id) === "brasileirao" ? "bra" : familia(id)}${curta ? " curta" : ""}`;
    el.setAttribute("aria-hidden", "true");
    el.style.cssText = `--e1:${e1};--e2:${e2};--e3:${e3}`;
    el.innerHTML = `<div class="cpx-i-fundo"></div><div class="cpx-i-faixas"><i></i><i></i><i></i></div>
      <div class="cpx-i-centro"><div class="cpx-i-emb">${emblema(id, 120)}</div><div class="cpx-i-nome"><b>${esc(nome)}</b><small>${sub}</small></div></div>`;
    document.body.appendChild(el);
    const taca = C[id] || id === "estaduais" ? id : "brasileirao";
    if (!curta) requestAnimationFrame(() => window.TACAS?.gira(el.querySelector(".cpx-i-emb"), taca, { dura: 1150 })); // a taça entra girando
    clearTimeout(introEm);
    const sai = () => {
      // recolhe para a faixa da página (se ela já estiver na tela)
      const alvo = document.querySelector(".cpx-faixa .cpx-emb"), centro = el.querySelector(".cpx-i-emb");
      if (alvo && centro && !curta) {
        const a = alvo.getBoundingClientRect(), b = centro.getBoundingClientRect();
        el.style.setProperty("--dx", `${a.left + a.width / 2 - (b.left + b.width / 2)}px`);
        el.style.setProperty("--dy", `${a.top + a.height / 2 - (b.top + b.height / 2)}px`);
        el.style.setProperty("--s", `${a.width / b.width}`);
      }
      el.classList.add("sai");
      setTimeout(() => el.remove(), 420);
    };
    introEm = setTimeout(sai, curta ? 120 : 1050);
    el.addEventListener("click", () => { clearTimeout(introEm); sai(); });
  }

  /* ---------- dados ---------- */
  const prom = {};
  function carrega(id) {
    if (!C[id]) return Promise.resolve(null);
    if (dadosDe(id)) return Promise.resolve(dadosDe(id));
    if (prom[id]) return prom[id];
    prom[id] = (async () => {
      if (mundo(id)) { const [d] = await Promise.all([DADOS.carrega(`ligas/${id}`), DADOS.carrega("ligas/clubes").catch(() => null)]); if (!d) delete prom[id]; return d || null; }
      if (window.PD?.LIVE) {
        try { const r = await fetch(`/api/competicao/${id}`, { cache: "no-store" }); if (r.ok) { const d = await SEG.json(r); (window.COMPETICOES = window.COMPETICOES || {})[id] = d; return d; } } catch { /* arquivo */ }
      }
      return (await DADOS.carrega(`competicoes/${id}`)) || null;
    })();
    prom[id].then(() => acertaAno(id)).catch(() => {});
    return prom[id];
  }
  // no dia de jogo: placar direto da ESPN a cada 30 s (o arquivo do robô é de até 30 min atrás)
  let vivoTimer = null;
  function avisoGol(id, j, lado) {
    const t = lado === "casa" ? j.casa : j.fora, [e1, , e3] = corDe(id);
    const el = document.createElement("div");
    el.className = "cpx-gol";
    el.setAttribute("role", "status");
    el.style.cssText = `--e1:${e1};--e3:${e3}`;
    el.innerHTML = `${escudo(t, 36)}<div><b>Gol do ${esc(nomeT(t))}</b><small>${esc(nomeT(j.casa))} ${j.casa.gols} × ${j.fora.gols} ${esc(nomeT(j.fora))}${j.relogio ? ` · ${esc(j.relogio)}` : ""}</small></div>`;
    document.body.appendChild(el);
    setTimeout(() => el.classList.add("sai"), 5200);
    setTimeout(() => el.remove(), 5800);
  }
  function aoVivo(id, D, repinta) {
    clearInterval(vivoTimer);
    const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), dias = [hoje, new Date(Date.now() - 27 * 3600e3).toISOString().slice(0, 10)];
    if (D.aoVivo === false || !C[id].lg || !D.jogos.some((j) => dias.includes(j.data) && j.estado !== "post")) return;
    const tick = async () => {
      if (!document.querySelector(`[data-copa="${id}"]`)) return clearInterval(vivoTimer);
      try {
        // hoje e o dia de qualquer jogo que ficou "ao vivo" de véspera (sem isso ele congela até o robô regravar)
        const datas = [...new Set([mundo(id) ? MUNDO.diaEspn() : hoje.replace(/-/g, ""), ...D.jogos.filter((x) => x.estado === "in" && dias.includes(x.data) && x.data !== hoje).map((x) => x.data.replace(/-/g, ""))])];
        const sbs = await Promise.all(datas.map(async (d) => SEG.json(await fetch(`https://site.web.api.espn.com/apis/site/v2/sports/soccer/${C[id].lg}/scoreboard?dates=${d}`, { cache: "no-store" }))));
        let mudou = false;
        for (const ev of sbs.flatMap((sb) => sb.events || [])) {
          const j = D.jogos.find((x) => x.id === ev.id);
          if (!j) continue;
          const c = ev.competitions[0], tp = c.status?.type, st = tp?.state === "post" && tp.completed === false ? "pre" : tp?.state; // adiado não é encerrado
          for (const x of c.competitors || []) {
            const lado = x.homeAway === "home" ? j.casa : j.fora, g = x.score === "" || x.score == null ? null : +((x.score && x.score.value) ?? x.score);
            if (st !== "pre" && lado.gols !== g) {
              const gol = lado.gols != null && g > lado.gols;
              lado.gols = g; mudou = true;
              if (gol) avisoGol(id, j, x.homeAway === "home" ? "casa" : "fora");
            }
          }
          if (j.estado !== st) { j.estado = st; mudou = true; }
          const rel = tp?.name === "STATUS_HALFTIME" ? "intervalo" : c.status?.displayClock;
          if (st === "in" && j.relogio !== rel) { j.relogio = rel; mudou = true; }
        }
        if (mudou) repinta();
      } catch { /* tenta de novo em 30 s */ }
    };
    // jogo rolando: a cada 10 s (o placar do dia da ESPN muda em segundos); antes de começar, a cada 30 s
    const ritmo = () => (D.jogos.some((j) => dias.includes(j.data) && j.estado === "in") ? 10000 : 30000);
    let atual = ritmo();
    vivoTimer = setInterval(function volta() { tick(); const r = ritmo(); if (r !== atual) { atual = r; clearInterval(vivoTimer); vivoTimer = setInterval(volta, r); } }, atual);
    tick();
  }

  /* ---------- peças ---------- */
  const escudo = (t, n = 26) => (t.clube && byId[t.clube] ? crest(byId[t.clube], n) : crestOutro(t.nome, t.logo || window.CLUBES_MUNDO?.escudo(t.nome, t.id), n, t.cores));
  const nomeT = (t) => (t.clube && byId[t.clube] ? byId[t.clube].abbr : esc(t.nome));
  // liga de fora: o clube abre na página completa de clube do site (#/clube/<id>, js/clubes-ligas.js)
  const siteId = (id, t) => (mundo(id) ? window.LIGAS_DADOS?.clubes?.ids?.[t.id] : null);
  // clube brasileiro com página própria (Série A, os que sobem e a Série B da temporada), achado pelo id da ESPN
  let porEspnBR = null;
  const clubeBR = (t) => { porEspnBR = porEspnBR || new Map(Object.values(byId).filter((c) => !c.liga && c.espn).map((c) => [String(c.espn), c.id])); return t.clube && byId[t.clube] ? t.clube : porEspnBR.get(String(t.id)); };
  // linkCopa: a página do clube dentro da competição (as abas dela montam os endereços a partir deste)
  const linkCopa = (id, t) => (siteId(id, t) ? `#/clube/${siteId(id, t)}` : `#/copa/${id}/clube/${encodeURIComponent(t.id)}`);
  const linkT = (id, t) => (!mundo(id) && !siteId(id, t) && clubeBR(t) ? `#/clube/${clubeBR(t)}` : linkCopa(id, t));
  const WD = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const dataLonga = (iso) => `${WD[new Date(`${iso}T12:00:00-03:00`).getDay()]}, ${iso.slice(8, 10)} ${MES[+iso.slice(5, 7) - 1]}`;
  const dm = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
  /* linha de jogo no molde da lista da página inicial: quando à esquerda, os dois times um embaixo do outro, o placar
     de cada um à direita; fase e estádio numa linha miúda embaixo. O placar (ou o horário) abre o jogo; o nome, o clube. */
  function linhaJogo(id, j, opts = {}) {
    const fim = j.estado === "post", vivo = j.estado === "in", pc = j.casa.pen != null && j.fora.pen != null, comGols = fim || vivo;
    const ven = (t) => (fim && ((j.casa.gols !== j.fora.gols && t.gols === Math.max(j.casa.gols, j.fora.gols)) || (pc && t.pen === Math.max(j.casa.pen, j.fora.pen))) ? " ven" : "");
    const quando = vivo ? `<b class="vivo">${esc(j.relogio || "ao vivo")}</b>` : fim ? `${opts.data ? `<b>${dm(j.data)}</b>` : ""}<small>Fim</small>`
      : `${opts.data ? `<b>${dm(j.data)}</b>` : ""}<${opts.data ? "small" : "b"}>${j.hora || "a definir"}</${opts.data ? "small" : "b"}>`;
    const gol = (t) => `<b class="${(ven(t) + (vivo ? " vivo" : "")).trim()}">${comGols ? t.gols ?? "–" : ""}${pc ? `<small>(${t.pen})</small>` : ""}</b>`;
    const info = [mundo(id) && j.rodada ? rotulo(dadosDe(id), j.rodada) : j.faseNome, j.grupo, RESUMO.nomeEstadio(j.local)].filter(Boolean).map(esc).join(" · ");
    return `<li class="cp-j cp-j2 ${j.estado}">
      <a class="cp-j-q" href="#/copa/${id}/jogo/${encodeURIComponent(j.id)}" aria-label="Ver o jogo ${esc(j.casa.nome)} x ${esc(j.fora.nome)}">${quando}</a>
      <span class="cp-j-ts"><a class="cp-t casa${ven(j.casa)}" href="${linkT(id, j.casa)}">${escudo(j.casa)}<b>${nomeT(j.casa)}</b></a><a class="cp-t fora${ven(j.fora)}" href="${linkT(id, j.fora)}">${escudo(j.fora)}<b>${nomeT(j.fora)}</b></a></span>
      <a class="cp-meio cp-j-pl" href="#/copa/${id}/jogo/${encodeURIComponent(j.id)}" tabindex="-1" aria-hidden="true">${gol(j.casa)}${gol(j.fora)}</a>
      ${info ? `<small class="cp-j-l">${info}</small>` : ""}</li>`;
  }
  function listaPorData(id, jogos, vazio = "Sem jogos.") {
    if (!jogos.length) return `<div class="empty" style="padding:24px">${vazio}</div>`;
    let d = "", h = "";
    for (const j of jogos) {
      if (j.data !== d) { d = j.data; h += `<li class="cp-dia">${dataLonga(d)}</li>`; }
      h += linhaJogo(id, j);
    }
    return `<ul class="cp-jogos">${h}</ul>`;
  }

  /* ---------- página do jogo (#/copa/<id>/jogo/<jogo>) ----------
     No molde da partida do Brasileirão: faixa com a foto aérea do estádio (js/drone.js; fora do catálogo, um estádio
     desenhado com o nome e a cidade), placar, informações do confronto (fase, ida e volta com o agregado, quem avançou),
     lances, confronto direto (histórico do banco quando os dois são da Série A) e a campanha de cada um na competição. */
  const corTime = (t, reserva) => (t.clube && byId[t.clube] ? display(byId[t.clube]) : reserva);
  function estadioArte(j) {
    return `<div class="cpj-arte" aria-hidden="true"><svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice">
        <ellipse cx="200" cy="150" rx="190" ry="62" fill="rgb(255 255 255 / .05)"/><ellipse cx="200" cy="150" rx="160" ry="48" fill="rgb(255 255 255 / .07)"/>
        <ellipse cx="200" cy="150" rx="122" ry="34" fill="color-mix(in srgb, var(--e1) 40%, #1f7a3a)"/>
        <rect x="140" y="132" width="120" height="36" rx="3" fill="none" stroke="rgb(255 255 255 / .45)" stroke-width="1.4"/>
        <line x1="200" y1="132" x2="200" y2="168" stroke="rgb(255 255 255 / .45)" stroke-width="1.4"/><circle cx="200" cy="150" r="8" fill="none" stroke="rgb(255 255 255 / .45)" stroke-width="1.4"/>
        ${[70, 140, 260, 330].map((x) => `<g class="cpj-luz"><line x1="${x}" y1="40" x2="${x}" y2="110" stroke="rgb(255 255 255 / .25)" stroke-width="2"/><rect x="${x - 9}" y="32" width="18" height="9" rx="2" fill="#fff8d6"/></g>`).join("")}
      </svg></div>`;
  }
  function paginaJogo(id, D, jid) {
    const j = D.jogos.find((x) => String(x.id) === String(jid));
    if (!j) return `<div class="card"><div class="empty" style="padding:40px">Jogo não encontrado nesta competição. <a href="#/copa/${id}/jogos" style="color:var(--ink)">Ver todos os jogos ›</a></div></div>`;
    const c = C[id], [e1, e2, e3] = corFaixa(id), fim = j.estado === "post", vivo = j.estado === "in", comecou = fim || vivo;
    const pc = j.casa.pen != null && j.fora.pen != null;
    const drone = window.DRONE ? DRONE.html(j.local, j.local ? null : j.casa.clube, !!c.mundo) : "";
    const situacao = fim ? "Encerrado" : vivo ? `Ao vivo · ${esc(j.relogio || "")}` : "Não começou";
    // ida e volta: o confronto da chave que contém este jogo
    const conf = (D.chave || []).flatMap((f) => f.confrontos.map((x) => ({ ...x, fase: f.fase }))).find((x) => x.jogos?.map(String).includes(String(j.id)));
    const perna = conf && conf.pernas > 1 ? (conf.jogos.map(String).indexOf(String(j.id)) === 0 ? "Jogo de ida" : "Jogo de volta") : conf ? "Jogo único" : null;
    const lado = (tid) => (tid === conf?.a.id ? conf.a : conf?.b);
    const agregado = conf && conf.pernas > 1 && conf.ga != null ? `${nomeT(conf.a)} ${conf.ga} × ${conf.gb} ${nomeT(conf.b)}${conf.pen ? ` (pên. ${conf.pen[0]}–${conf.pen[1]})` : ""}` : null;
    const avancou = conf?.vencedor ? lado(conf.vencedor) : null;
    const decisao = avancou && /^final$/i.test(conf.fase) ? `${nomeT(avancou)} campeão` : avancou ? `${nomeT(avancou)} avançou` : null;
    const info = [
      ["Competição", `${esc(c.longo)} ${esc(D.temporada || "")}`],
      ["Fase", D.mundo && j.rodada ? esc(rotulo(D, j.rodada)) : `${esc(j.faseNome)}${j.grupo ? ` · ${esc(j.grupo)}` : ""}${j.rodada ? ` · ${j.rodada}ª rodada` : ""}`],
      ...(perna ? [["Formato", perna]] : []),
      ["Data", dataLonga(j.data)],
      ["Horário", j.hora ? `${esc(j.hora)} (Brasília)` : "A definir"],
      ["Estádio", esc(RESUMO.nomeEstadio(j.local) || "—")],
      ...(j.cidade ? [["Cidade", esc(j.cidade)]] : []),
      ...(agregado ? [["Placar agregado", agregado]] : []),
      ...(decisao ? [["Classificação", decisao]] : []),
      ["Situação", `<span data-cpj-sit>${situacao}</span>`],
    ];
    const lado2 = (t, cls) => `<a href="${linkT(id, t)}" class="side ${cls}">${escudo(t, 96)}<span>${nomeT(t)}</span></a>`;
    const placar = comecou ? `${j.casa.gols ?? 0} - ${j.fora.gols ?? 0}` : "vs";
    // lances: gols e cartões, do lado de quem fez
    const ico = { gol: GFX.icone("bola", 16), amarelo: '<i class="card-ico" style="background:#f5c518"></i>', vermelho: '<i class="card-ico" style="background:#e5322d"></i>' };
    const lances = (j.lances || []).filter((l) => ico[l.t]).map((l, i) => {
      const casa = l.time === j.casa.id, txt = `${ico[l.t]}<span>${esc(l.nome || "")}${l.contra ? " (contra)" : l.disputa ? " (disputa de pênaltis)" : l.pen ? " (pênalti)" : ""}</span>`;
      return `<li style="--i:${i}"><div class="ev home">${casa ? txt : ""}</div><div class="min">${esc(l.min || "")}</div><div class="ev">${casa ? "" : txt}</div></li>`;
    }).join("");
    // jogos entre os dois nesta competição e a campanha de cada um
    const entre = D.jogos.filter((x) => [x.casa.id, x.fora.id].sort().join() === [j.casa.id, j.fora.id].sort().join());
    const campanha = (t) => {
      const js = D.jogos.filter((x) => x.casa.id === t.id || x.fora.id === t.id);
      let v = 0, e = 0, d = 0;
      js.filter((x) => x.estado === "post" && x.casa.gols != null).forEach((x) => { const gp = x.casa.id === t.id ? x.casa.gols : x.fora.gols, gc = x.casa.id === t.id ? x.fora.gols : x.casa.gols; if (gp > gc) v++; else if (gp < gc) d++; else e++; });
      return `<div class="card"><div class="card-h">${escudo(t, 22)} ${nomeT(t)} na ${esc(c.nome)} <small>${v}V · ${e}E · ${d}D</small></div>${listaPorData(id, js.some((x) => x.estado !== "post") ? [...js.filter((x) => x.estado === "post").slice(-3), ...js.filter((x) => x.estado !== "post").slice(0, 3)] : js.slice(-6), "Sem jogos.")}</div>`;
    };
    const pecas = window.JOGO_LIGA?.cards({ D, j, lg: c.lg, mapa: c.mapa !== false && c.tipo !== "estadual" && id !== "serie-b" }) || { lances: "", lado: "" };
    const corC = (t, r) => (mundo(id) ? display(MUNDO.clube(D, t)) : corTime(t, r));
    // ligas e copas de fora: os mesmos quadros da partida do Brasileirão (resumo, na tabela, artilheiros, confronto direto)
    const sid = (t) => siteId(id, t);
    if (mundo(id) && window.CONFRONTO) for (const t of [j.casa, j.fora]) if (sid(t)) { const k = MUNDO.clube(D, t); CONFRONTO.registra(sid(t), { name: t.nome, abbr: t.nome, short: k.short, colors: k.colors }); }
    const parA = mundo(id) ? { home: sid(j.casa), away: sid(j.fora), espn: j.id } : { home: j.casa.clube, away: j.fora.clube, espn: j.id };
    const confrontoBanco = window.CONFRONTO && parA.home && parA.away ? CONFRONTO.card(parA) : "";
    const extras = mundo(id) ? quadrosMundo(id, D, j) : { resumo: "", lado: "" };
    return `<section class="match-hero cpj-hero${drone ? " has-drone" : ""}" data-jogo="${esc(j.id)}" data-estado="${j.estado}" style="--h1:${corC(j.casa, e1)};--a1:${corC(j.fora, e3)};--e1:${e1};--e2:${e2};--e3:${e3}">
        ${drone || estadioArte(j)}<h1 class="sr-only">${esc(j.casa.nome)} x ${esc(j.fora.nome)} — ${situacao}</h1>
        <div style="text-align:center;margin-bottom:18px"><span class="${vivo ? "pill" : "pill muted"}">${esc(c.nome)} · ${esc(j.rodada ? rotulo(D, j.rodada) : j.faseNome)}</span></div>
        <div class="scoreline">${lado2(j.casa, "h")}<div><div class="big">${placar}</div><div class="status ${vivo ? "" : "ft"}">${pc ? `pênaltis ${j.casa.pen}–${j.fora.pen}` : situacao}</div></div>${lado2(j.fora, "a")}</div>
        <div class="mh-marks" data-marks hidden></div>
        ${j.local ? `<p class="cpj-local">${esc(RESUMO.nomeEstadio(j.local))}${j.cidade ? ` · ${esc(j.cidade)}` : ""}</p>` : ""}
      </section>
      <div class="grid-2 cp-grid">
        <div>
          <div class="card"><div class="card-h">Informações do confronto</div><div class="card-b cpj-info">
            ${info.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("")}
          </div></div>
          ${extras.resumo}
          ${pecas.lances}
          ${pecas.lances && !fim ? "" : `<div class="card"><div class="card-h">Lances <small>gols e cartões · ESPN</small></div>${lances ? `<ul class="timeline">${lances}</ul>` : `<div class="empty" style="padding:22px">${comecou ? "Sem lances registrados pela fonte." : "Os lances aparecem aqui quando a bola rolar."}</div>`}</div>`}
          ${entre.length > 1 ? `<div class="card"><div class="card-h">Os dois nesta ${esc(c.nome)}</div>${listaPorData(id, entre)}</div>` : ""}
        </div>
        <div>
          ${pecas.lado}
          ${extras.lado}
          ${confrontoBanco}
          ${campanha(j.casa)}
          ${campanha(j.fora)}
        </div>
      </div>
      <p class="source"><a href="#/copa/${id}/jogos" style="color:var(--ink)">‹ Todos os jogos da ${esc(c.nome)}</a> · fonte: ${fonteDe(D)}</p>`;
  }
  /* quadros da partida do Brasileirão para os jogos das ligas e copas de fora: o resumo escrito pelas regras do site
     (js/resumo.js), os dois na tabela, os artilheiros de cada um na competição */
  function quadrosMundo(id, D, j) {
    const c = C[id], lado = { [j.casa.id]: "h", [j.fora.id]: "a" };
    const grupoDe = (t) => (D.grupos || []).find((g) => g.linhas.some((r) => r.id === t.id));
    const linhaDe = (t) => grupoDe(t)?.linhas.find((r) => r.id === t.id) || (c.tipo === "liga" ? D.geral.find((r) => r.id === t.id) : null);
    let resumo = "";
    if (window.RESUMO) {
      const gols = (j.lances || []).filter((l) => l.t === "gol").map((l) => ({ nome: l.nome, clube: lado[l.time], pen: !!l.pen, contra: !!l.contra })).filter((g) => g.clube);
      const fase = j.rodada ? rotulo(D, j.rodada) : j.faseNome;
      const r = RESUMO.partida({ home: "h", away: "a", hs: j.casa.gols, as: j.fora.gols, status: j.estado === "post" ? "ft" : j.estado === "in" ? "progress" : "ns", clock: j.relogio,
        date: j.data, time: j.hora, venue: RESUMO.nomeEstadio(j.local), gols, rotulo: `${/rodada/.test(fase) ? `${fase} da ${c.nome}` : `${c.nome} (${fase})`}` },
      { nome: (k) => (k === "h" ? j.casa.nome : j.fora.nome), tabela: (k) => { const x = linhaDe(k === "h" ? j.casa : j.fora); return x && x.j ? { pos: x.pos, p: x.p } : null; } });
      resumo = `<div class="card resumo-jogo"><div class="card-h">Resumo <small>texto automático do Entre Linhas</small></div><div class="card-b"><p>${esc(r.texto)}</p></div></div>`;
    }
    const lh = linhaDe(j.casa), la = linhaDe(j.fora);
    const g = grupoDe(j.casa), mesmoGrupo = g && g === grupoDe(j.fora);
    const naTabela = lh && la && (c.tipo === "liga" || mesmoGrupo) ? `<div class="card"><div class="card-h">Na tabela <small>${esc(mesmoGrupo && D.grupos.length > 1 ? g.nome : c.nome)}</small></div>${tabela(id, [lh, la].sort((x, y) => (x.pos || 99) - (y.pos || 99)), D.zonas?.length ? zonaLiga(D) : zonasDe(id), true)}</div>` : "";
    const art = (t) => (D.artilharia || []).filter((a) => a.time === t.id).slice(0, 3);
    const col = (t) => `<div><h3 class="cpj-art-h">${escudo(t, 20)} ${nomeT(t)}</h3>${art(t).length ? `<ul class="squad-list">${art(t).map((a) => `<li><div style="flex:1;min-width:0"><b>${esc(a.nome)}</b>${a.pen ? `<small class="sl-sub">${a.pen} de pênalti</small>` : ""}</div><b class="goals">${a.gols}</b></li>`).join("")}</ul>` : `<p class="tc-txt">Ninguém marcou ainda nesta competição.</p>`}</div>`;
    const artilheiros = art(j.casa).length || art(j.fora).length ? `<div class="card"><div class="card-h">Artilheiros dos dois times <small>${esc(c.nome)}</small></div><div class="card-b cpj-art">${col(j.casa)}${col(j.fora)}</div></div>` : "";
    // bolão: palpite de placar também nos jogos das ligas e copas de fora (o ranking separa por campeonato)
    const kick = j.hora ? Date.parse(`${j.data}T${j.hora}:00-03:00`) : "";
    const bolao = window.BOLAO?.card({ espn: j.id, home: j.casa.abrev || j.casa.nome, away: j.fora.abrev || j.fora.nome, status: j.estado === "post" ? "ft" : j.estado === "in" ? "progress" : "ns", kick }) || "";
    return { resumo, lado: `${bolao}${naTabela}${artilheiros}` };
  }
  // tabela no mesmo desenho da classificação do Brasileirão
  function tabela(id, linhas, zonas = () => "", compacta = false) {
    return `<table class="table cp-tab"><thead><tr><th>#</th><th>Clube</th><th>P</th><th>J</th>${compacta ? "" : '<th class="hide-sm">V</th><th class="hide-sm">E</th><th class="hide-sm">D</th><th class="hide-sm">GP</th><th class="hide-sm">GC</th>'}<th>SG</th></tr></thead>
      <tbody>${linhas.map((r, i) => `<tr style="--i:${Math.min(i, 20)}"><td><span class="pos ${zonas(r.pos || i + 1, linhas.length)}">${r.pos || i + 1}</span></td>
        <td class="club"><a href="${linkT(id, r)}">${escudo(r, compacta ? 24 : 28)}<span class="nm-l">${nomeT(r)}</span></a></td><td class="pts">${r.p}</td><td>${r.j}</td>
        ${compacta ? "" : [r.v, r.e, r.d, r.gp, r.gc].map((v) => `<td class="hide-sm">${v}</td>`).join("")}<td>${r.gp - r.gc > 0 ? "+" : ""}${r.gp - r.gc}</td></tr>`).join("")}</tbody></table>`;
  }
  // vaga -> classe da posição na tabela e cor da legenda
  const CLS = { acesso: "lib", queda: "rel", lib: "lib", sul: "sul", pre: "pre", conf: "conf", risco: "risco" };
  const COR = { acesso: "var(--zona-acesso)", queda: "var(--zona-queda)", lib: "var(--zona-acesso)", sul: "var(--zona-sul)", pre: "var(--zona-pre)", conf: "var(--zona-conf)", risco: "var(--zona-risco)" };
  const zonaLiga = (D) => (p) => { const z = (D?.zonas || []).find(([a, b]) => p >= a && p <= b); return z ? CLS[z[2]] || "" : ""; };
  const legendaLiga = (D) => (D?.zonas?.length ? `<div class="legend">${D.zonas.map(([a, b, cls, nome]) => `<span><i style="background:${COR[cls]}"></i>${a === b ? `${a}º` : `${a}º a ${b}º`} · ${esc(nome)}</span>`).join("")}</div>` : "");
  const zonasDe = (id) => (id === "libertadores" ? (p) => (p <= 2 ? "lib" : p === 3 ? "sul" : "") : id === "sul-americana" ? (p) => (p === 1 ? "lib" : p === 2 ? "pre" : "") : () => "");
  const legendaDe = (id) => (id === "libertadores" ? `<div class="legend"><span><i style="background:#1f6feb"></i>Avançam às oitavas</span><span><i style="background:#7a5af8"></i>Vai aos playoffs da Sul-Americana</span></div>`
    : id === "sul-americana" ? `<div class="legend"><span><i style="background:#1f6feb"></i>Direto às oitavas</span><span><i style="background:#1a9b8f"></i>Playoffs contra um 3º da Libertadores</span></div>` : "");

  // situação de cada clube na competição
  function situacao(D, tid) {
    if (D.campeao && D.campeao.id === tid) return { txt: "Campeão", cls: "camp" };
    const js = D.jogos.filter((j) => j.casa.id === tid || j.fora.id === tid);
    if (js.some((j) => j.estado !== "post")) return { txt: "Na disputa", cls: "vivo" };
    if (!js.length) return { txt: "—", cls: "" };
    const ult = js[js.length - 1];
    if (D.encerrado) return { txt: `Campanha até: ${ult.faseNome}`, cls: "fim" };
    // ainda há competição: quem não tem jogo marcado e perdeu o último confronto está fora
    const conf = D.chave.flatMap((c) => c.confrontos.map((x) => ({ ...x, fase: c.fase }))).filter((x) => x.a.id === tid || x.b.id === tid).pop();
    if (conf && conf.vencedor && conf.vencedor !== tid) return { txt: `Eliminado · ${conf.fase}`, cls: "fim" };
    return { txt: "Aguardando o próximo jogo", cls: "vivo" };
  }

  /* ---------- páginas ---------- */
  const ABAS = { copa: [["geral", "Visão geral"], ["classificacao", "Classificação"], ["chave", "Mata-mata"], ["jogos", "Jogos"], ["rankings", "Rankings"], ["titulos", "Títulos"], ["clubes", "Clubes"], ["simulador", "Simulador"], ["bora", "Bora pro jogo"]],
    mata: [["geral", "Visão geral"], ["chave", "Mata-mata"], ["jogos", "Jogos"], ["classificacao", "Classificação geral"], ["rankings", "Rankings"], ["titulos", "Títulos"], ["clubes", "Clubes"], ["simulador", "Simulador"], ["bora", "Bora pro jogo"]] };
  ABAS.estadual = ABAS.copa;
  ABAS.liga = [["geral", "Visão geral"], ["classificacao", "Classificação"], ["jogos", "Jogos"], ["rankings", "Rankings"], ["clubes", "Clubes"], ["simulador", "Simulador"], ["bora", "Bora pro jogo"]];

  function page(id, aba = "geral", extra, sub) {
    if (id === "estaduais") return paginaEstaduais();
    if (id === "mundo" && window.MUNDO?.ids.length) return MUNDO.pagina();
    const c = C[id];
    if (!c) return `<div class="empty" style="padding:120px 0"><h1 class="display">Competição não encontrada</h1><p><a href="#/" style="color:var(--ink)">Voltar ao Brasileirão</a></p></div>`;
    const abas = c.copa ? ABAS[c.tipo].filter(([k]) => k !== "titulos") : ABAS[c.tipo]; // copa de fora: sem o histórico de títulos
    if (aba !== "clube" && aba !== "jogo" && !(aba === "resumo" && c.tipo === "liga") && !abas.some(([k]) => k === aba)) aba = "geral";
    return `<div class="cp cp-${familia(id)}${c.tipo === "estadual" ? ` cp-est uf-${c.uf.toLowerCase()}` : ""}" data-copa="${id}" data-aba="${aba}" data-extra="${esc(extra || "")}" data-sub="${esc(sub || "")}">
      ${barra(id)}
      ${faixa(id)}
      ${c.tipo === "liga" ? "" : `<ol class="cp-linha" data-cp-linha aria-label="Fases da competição"></ol>`}
      <div class="club-tabs"><div class="tabs" data-tabs><span class="tab-ink"></span>
        ${abas.map(([k, l]) => `<a class="tab ${k === aba || (aba === "clube" && k === "clubes") || (aba === "jogo" && k === "jogos") || (aba === "resumo" && k === "jogos") ? "on" : ""}" href="#/copa/${id}/${k}">${l}</a>`).join("")}
      </div></div>
      <div data-cp-corpo><div class="card"><div class="empty" style="padding:40px">Carregando a competição…</div></div></div>
    </div>`;
  }

  /* ---------- aba Tabela de qualquer campeonato (#/tabela/campeonato/<id>) ----------
     A mesma página da Tabela do Brasileirão: os números do campeonato em cima, a classificação, a artilharia e a lista
     das outras tabelas ao lado. A faixa de países, a de competições e as pílulas de divisões levam sempre a outra
     TABELA, sem abertura animada: quem está olhando tabelas continua olhando tabelas. */
  function seletorTabela(id) {
    const c = C[id], f = familia(id), pil = (x, nome) => `<a class="chip${x === id || (x === "serie-a" && id === "brasileirao") ? " on" : ""}" href="${ALVO_TABELA(x)}"${x === id ? ' aria-current="page"' : ""}>${esc(nome)}</a>`;
    let itens = [];
    if (f === "brasileirao" || SERIES.includes(id)) itens = [["serie-a", "Série A"], ...SERIES.map((x) => [x, C[x].nome])];
    else if (c?.tipo === "estadual") itens = ESTADUAIS.map((x) => [x, C[x].nome]);
    else if (mundo(id)) itens = [...(c.copa && c.pais === "europa" ? [] : c.irmas || []), ...window.MUNDO.copasDe(c.pais).map((x) => [x, C[x].nome])];
    return itens.length > 1 ? `<nav class="chips tb-camps" aria-label="Outras tabelas">${itens.map(([x, nome]) => pil(x, nome)).join("")}</nav>` : "";
  }
  function paginaTabela(id) {
    const c = C[id];
    if (!c) return `<div class="empty" style="padding:120px 0"><h1 class="display">Campeonato não encontrado</h1><p><a href="#/tabela" style="color:var(--ink)">Voltar à tabela do Brasileirão</a></p></div>`;
    const sub = c.mundo ? esc(c.paisNome) : `Temporada ${spanAno(id)}`;
    return `<div class="cp cp-tb cp-${familia(id)}" data-copa="${id}" data-aba="tabela" data-extra="" data-sub="">
      ${barra(id, ALVO_TABELA)}
      <div class="page-head"><div><h1>Classificação</h1><div class="eyebrow">${esc(c.longo || c.nome)} · ${sub}</div></div></div>
      ${seletorTabela(id)}
      <div data-cp-corpo><div class="tb-espera" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><div class="grid-2 tb-camp"><div class="card tb-espera-c"></div><div class="card tb-espera-c"></div></div></div>
    </div>`;
  }
  function tabelaCampeonato(id, D) {
    const tabelas = C[id].tipo === "liga" ? tabelasLiga(id, D) : tabelasCopa(id, D);
    return `${numeros(id, D)}<div class="grid-2 tb-camp"><div>${tabelas}</div>
      <div><div class="card"><div class="card-h">Artilharia <small><a href="#/copa/${id}/rankings" style="color:var(--ink)">rankings ›</a></small></div>${artilharia(id, D, 10)}</div><div data-tb-lado></div></div></div>`;
  }

  function paginaEstaduais() {
    return `<div class="cp cp-estaduais" data-copa="estaduais">
      ${barra("estaduais")}
      ${faixa("estaduais", { sub: "Os campeonatos dos estados · janeiro a março" })}
      <div class="cp-est-grid">${ESTADUAIS.map((k) => `<a class="cp-est-card uf-${C[k].uf.toLowerCase()}" href="#/copa/${k}" style="--e1:${C[k].cores[0]};--e2:${C[k].cores[1]};--e3:${C[k].cores[2]}">
        <span class="cp-est-faixa"></span>${emblema(k, 54)}<b>${C[k].nome}</b><small>${C[k].longo}</small><em data-est="${k}">Carregando…</em></a>`).join("")}</div>
      <p class="source">Os estaduais com cobertura completa da ESPN (jogos, gols e cartões). Paranaense, Baiano, Catarinense e Paraense não têm essa cobertura.</p>
    </div>`;
  }

  /* ---------- séries do Brasileirão (pontos corridos) ---------- */
  const rotulo = (D, r) => D.rotulos?.[r] || `${r}ª rodada`;
  function rodadaAtual(D) {
    const js = D.jogos.filter((j) => j.rodada);
    if (!js.length) return null;
    if (D.mundo) { // jogo adiado de uma rodada antiga não prende a página nela: vale a rodada com mais jogos nos próximos dias
      const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), l = js.filter((j) => j.data >= hoje);
      const perto = l.length ? l.filter((j) => Date.parse(j.data) - Date.parse(l[0].data) <= 3 * 864e5) : js.slice(-1), n = {};
      for (const j of perto) n[j.rodada] = (n[j.rodada] || 0) + 1;
      return +Object.entries(n).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
    }
    const prox = js.find((j) => j.estado !== "post");
    return prox ? prox.rodada : js[js.length - 1].rodada;
  }
  const selo = (v) => (!v ? "" : v.status === "conferida" ? ` · <span class="cp-selo ok" title="Pontos e jogos de ${v.conferidos} clubes iguais nas duas fontes">${v.fonte && v.fonte !== "ge" ? `${v.conferidos} clubes conferidos` : "conferida"} com o ${esc(v.fonte || "ge")} em ${esc(v.quando)}</span>` : v.status === "divergente" ? ` · <span class="cp-selo dif" title="${esc(v.divergencias.join(" · "))}">${v.divergencias.length} diferença(s) com o ${esc(v.fonte || "ge")}: o robô confere de novo na próxima rodada</span>` : v.status === "so-ge" ? " · tabela do ge" : "");
  const fonteDe = (D) => `${esc(D.fonte || "ESPN")}${selo(D.validacao)}${D.fonteUrl ? ` · <a href="${esc(window.SEG.url(D.fonteUrl))}" target="_blank" rel="noopener noreferrer" style="color:var(--ink)">artigo da temporada</a>` : ""}`;
  /* ---------- rodada no mesmo desenho do início do Brasileirão: hora, escudos, placar e a estrela ----------
     Favoritos das ligas ficam só no aparelho (placar:favs-ligas), separados dos clubes do site */
  const ESTRELA = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/></svg>';
  const favLiga = { ler() { try { return new Set(SEG.le(localStorage.getItem("placar:favs-ligas") || "[]")); } catch { return new Set(); } },
    poe(s) { try { localStorage.setItem("placar:favs-ligas", JSON.stringify([...s].slice(-200))); } catch { /* sem armazenamento */ } } };
  const DIA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  function diaNome(iso) {
    const k = (ms) => new Date(ms - 3 * 3600e3).toISOString().slice(0, 10), agora = Date.now(), d = `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
    return iso === k(agora) ? `Hoje · ${d}` : iso === k(agora + 864e5) ? `Amanhã · ${d}` : iso === k(agora - 864e5) ? `Ontem · ${d}` : `${DIA[new Date(`${iso}T12:00:00-03:00`).getUTCDay()]} · ${d}`;
  }
  function linhaRodada(id, j, i, favs) {
    const vivo = j.estado === "in", fim = j.estado === "post", comecou = fim || (vivo && j.casa.gols != null), fav = favs.has(j.casa.id) || favs.has(j.fora.id);
    const perde = (t, o) => fim && t.gols < o.gols;
    const hora = fim ? "Fim" : vivo ? `<span>●</span> ${esc(j.relogio || "Agora")}` : esc(j.hora || "A definir");
    return `<a class="match" href="#/copa/${id}/jogo/${encodeURIComponent(j.id)}" style="--i:${i}">
      <div class="time ${vivo ? "live" : ""}">${hora}</div>
      <div class="teams"><div class="team ${perde(j.casa, j.fora) ? "loser" : ""}">${escudo(j.casa, 30)}<span>${nomeT(j.casa)}</span></div><div class="team ${perde(j.fora, j.casa) ? "loser" : ""}">${escudo(j.fora, 30)}<span>${nomeT(j.fora)}</span></div></div>
      <div class="score ${vivo ? "live" : ""}"><b>${comecou ? j.casa.gols ?? "" : ""}</b><b>${comecou ? j.fora.gols ?? "" : ""}</b></div>
      <button type="button" class="star ${fav ? "on" : ""}" data-cp-fav="${esc(j.casa.id)}" data-cp-fav2="${esc(j.fora.id)}" aria-pressed="${fav}" aria-label="Favoritar ${esc(j.casa.nome)}">${ESTRELA}</button></a>`;
  }
  function rodadaCard(id, D, r) {
    const rods = [...new Set(D.jogos.map((j) => j.rodada).filter(Boolean))].sort((a, b) => a - b), i = rods.indexOf(r), favs = favLiga.ler();
    const lista = D.jogos.filter((j) => j.rodada === r).sort((a, b) => (a.data + (a.hora || "99")).localeCompare(b.data + (b.hora || "99")));
    const f = estado.filtro[id] || "all", n = { ft: lista.filter((j) => j.estado === "post").length };
    n.ns = lista.length - n.ft;
    const vis = lista.filter((j) => f === "all" || (f === "ft" ? j.estado === "post" : f === "ns" ? j.estado !== "post" : favs.has(j.casa.id) || favs.has(j.fora.id)));
    let dia = "", k = 0, h = "";
    for (const j of vis) { if (j.data !== dia) { dia = j.data; h += `<div class="day-h">${diaNome(dia)}</div>`; } h += linhaRodada(id, j, k++, favs); }
    const tab = (v, rot, curto, q) => `<button type="button" class="tab ${f === v ? "on" : ""}" data-cp-filtro="${v}">${curto ? `<span class="l-long">${rot}</span><span class="l-short">${curto}</span>` : rot}${q != null ? ` (${q})` : ""}</button>`;
    const pais = C[id].mundo ? C[id].paisNome : "Brasil";
    return `<div class="card cp-rodada"><div class="round-nav">
        <button type="button" data-cp-fase="${rods[i - 1] ?? ""}" ${i > 0 ? "" : "disabled"} aria-label="Rodada anterior">‹</button>
        <div><b>${esc(rotulo(D, r))}</b><small>${esc(C[id].longo)} ${temporada(D)}${n.ft ? ` · <a href="#/copa/${id}/resumo/${r}">Resumo da rodada</a>` : ""}</small></div>
        <button type="button" data-cp-fase="${rods[i + 1] ?? ""}" ${i < rods.length - 1 ? "" : "disabled"} aria-label="Próxima rodada">›</button></div>
      <div class="tabs" data-tabs><span class="tab-ink"></span>${tab("all", "Todos")}${tab("ft", "Encerrados", "Fim", n.ft)}${tab("ns", "A disputar", "A jogar", n.ns)}${tab("fav", `${GFX.icone("estrela", 13)} Favoritos`)}</div>
      <div class="league-h">${emblema(id, 36)}<span class="lh-t"><b>${esc(C[id].nome)}</b><small>${mundo(id) ? MUNDO.bandeira(C[id].pais, 14) : GFX.flagBR} ${esc(pais)} · ${esc(rotulo(D, r))}</small></span><a href="#/copa/${id}/classificacao">Tabela ›</a></div>
      <div class="cp-lista-rodada">${h || `<div class="empty">Nenhuma partida neste filtro.</div>`}</div>
      <div class="source">Horários de Brasília · jogos, resultados e tabela: ${fonteDe(D)}</div></div>`;
  }
  /* ---------- resumo da rodada (#/copa/<liga>/resumo/<n>), como o #/rodada/<n> da Série A ----------
     resultados, maior goleada, jogo com mais gols, viradas (pela ordem dos gols), artilheiros da rodada e quem subiu e desceu */
  function tabelaAte(D, r) {
    const T = {};
    for (const j of D.jogos) {
      if (j.mata || !j.rodada || j.rodada > r || j.estado !== "post" || j.casa.gols == null) continue;
      for (const [a, b] of [[j.casa, j.fora], [j.fora, j.casa]]) {
        const x = (T[a.id] ||= { id: a.id, nome: a.nome, p: 0, v: 0, sg: 0, gp: 0 });
        x.gp += a.gols; x.sg += a.gols - b.gols; if (a.gols > b.gols) { x.p += 3; x.v++; } else if (a.gols === b.gols) x.p++;
      }
    }
    return Object.values(T).sort((a, b) => b.p - a.p || b.v - a.v || b.sg - a.sg || b.gp - a.gp || a.nome.localeCompare(b.nome)).map((x, i) => [x.id, i + 1]);
  }
  function viradaDe(j) {
    if (j.casa.gols === j.fora.gols) return null;
    const venc = j.casa.gols > j.fora.gols ? j.casa : j.fora, gols = (j.lances || []).filter((l) => l.t === "gol" && !l.disputa);
    if (gols.length !== j.casa.gols + j.fora.gols) return null;
    let v = 0, o = 0;
    for (const l of gols) { if (l.time === venc.id) v++; else o++; if (o > v) return venc; }
    return null;
  }
  function resumoLiga(id, D, r0) {
    const rods = [...new Set(D.jogos.map((j) => j.rodada).filter(Boolean))].sort((a, b) => a - b), r = rods.includes(+r0) ? +r0 : rodadaAtual(D), i = rods.indexOf(r);
    const js = D.jogos.filter((j) => j.rodada === r), fim = js.filter((j) => j.estado === "post" && j.casa.gols != null);
    const total = fim.reduce((s, j) => s + j.casa.gols + j.fora.gols, 0), saldo = (j) => Math.abs(j.casa.gols - j.fora.gols);
    const placar = (j) => `<a href="#/copa/${id}/jogo/${encodeURIComponent(j.id)}">${nomeT(j.casa)} ${j.casa.gols} x ${j.fora.gols} ${nomeT(j.fora)}</a>`;
    const goleada = [...fim].sort((a, b) => saldo(b) - saldo(a))[0], maisGols = [...fim].sort((a, b) => b.casa.gols + b.fora.gols - (a.casa.gols + a.fora.gols))[0];
    const viradas = fim.map((j) => [j, viradaDe(j)]).filter(([, v]) => v);
    const art = {};
    for (const j of fim) for (const l of j.lances || []) if (l.t === "gol" && !l.contra && !l.disputa && l.nome) { const t = l.time === j.casa.id ? j.casa : j.fora; (art[l.atleta || l.nome] ||= { nome: l.nome, t, n: 0 }).n++; }
    const top = Object.values(art).sort((a, b) => b.n - a.n || a.nome.localeCompare(b.nome)).slice(0, 8);
    const antes = new Map(tabelaAte(D, r - 1)), depois = tabelaAte(D, r), nomeDe = Object.fromEntries(D.geral.map((x) => [x.id, x]));
    const mov = depois.map(([t, p]) => [nomeDe[t], antes.get(t) ? antes.get(t) - p : 0, p]).filter(([x, d]) => x && d);
    const sobe = mov.filter(([, d]) => d > 0).sort((a, b) => b[1] - a[1]).slice(0, 4), desce = mov.filter(([, d]) => d < 0).sort((a, b) => a[1] - b[1]).slice(0, 4);
    const item = (rot, v) => `<li><b>${rot}</b> ${v}</li>`;
    const dest = [goleada && saldo(goleada) >= 2 ? item("Maior goleada:", placar(goleada)) : "", maisGols && maisGols.casa.gols + maisGols.fora.gols >= 4 ? item("Jogo com mais gols:", placar(maisGols)) : "",
      ...viradas.map(([j, v]) => item(`Virada do ${nomeT(v)}:`, placar(j)))].filter(Boolean);
    const linhaMov = ([x, d, p]) => `<li>${escudo(x, 22)} <b>${nomeT(x)}</b> <small>${GFX.icone(d > 0 ? "sobe" : "desce", 12)} ${Math.abs(d)} · agora ${p}º</small></li>`;
    return `<div class="card"><div class="round-nav">
        <button type="button" data-cp-resumo="${rods[i - 1] ?? ""}" ${i > 0 ? "" : "disabled"} aria-label="Rodada anterior">‹</button>
        <div><b>Resumo · ${esc(rotulo(D, r))}</b><small>${esc(C[id].longo)} ${temporada(D)} · <a href="#/copa/${id}/jogos">ver os jogos</a></small></div>
        <button type="button" data-cp-resumo="${rods[i + 1] ?? ""}" ${i < rods.length - 1 ? "" : "disabled"} aria-label="Próxima rodada">›</button></div></div>
      <div class="grid-2 cp-grid"><div>
        <section class="card"><div class="card-h">Resultados <small>${fim.length} de ${js.length} jogos encerrados${fim.length ? ` · ${total} gols` : ""}</small></div>${listaPorData(id, js)}</section>
      </div><div>
        <section class="card"><div class="card-h">Destaques</div><div class="card-b">${dest.length ? `<ul class="rd-dest">${dest.join("")}</ul>` : `<p class="st-txt">${fim.length ? "Rodada sem goleada, virada ou jogo de muitos gols." : "Os destaques aparecem com os primeiros jogos encerrados."}</p>`}</div></section>
        ${top.length ? `<section class="card"><div class="card-h">Artilheiros da rodada</div><ul class="squad-list">${top.map((a) => `<li>${escudo(a.t, 22)}<div style="flex:1"><b>${esc(a.nome)}</b><small class="sl-sub">${nomeT(a.t)}</small></div><b class="goals">${a.n}</b></li>`).join("")}</ul></section>` : ""}
        ${sobe.length || desce.length ? `<section class="card"><div class="card-h">Sobe e desce na tabela</div><div class="card-b rd-mov"><ul class="cp-mov">${sobe.map(linhaMov).join("")}</ul><ul class="cp-mov">${desce.map(linhaMov).join("")}</ul></div></section>` : ""}
      </div></div>`;
  }
  function geralLiga(id, D) {
    const rods = new Set(D.jogos.map((j) => j.rodada).filter(Boolean)), r = rods.has(+estado.fase[id]) ? +estado.fase[id] : rodadaAtual(D);
    const tab = D.grupos[0]?.linhas || D.geral, varias = D.mundo && D.grupos.length > 1;
    // jogos de hoje primeiro (a rodada pode se espalhar por quatro dias)
    const campeao = D.mundo && D.encerrado && D.campeao ? `<div class="card cp-camp"><div class="cp-camp-in">${escudo(D.campeao, 84)}<div><small>Campeão ${temporada(D)}${id === "liga-argentina" ? " (Clausura)" : ""}</small><b>${nomeT(D.campeao)}</b></div>${emblema(id, 64)}</div></div>` : "";
    const semJogos = !D.jogos.length;
    return `<div class="grid-2 cp-grid">
      <div>
        ${campeao}${r ? rodadaCard(id, D, r) : ""}
        <div class="card"><div class="card-h">${esc(D.grupos[0]?.nome && D.grupos[0].nome !== "Classificação" ? D.grupos[0].nome : "Classificação")} <small><a href="#/copa/${id}/classificacao" style="color:var(--ink)">completa ›</a></small></div>${tabela(id, tab, zonaLiga(D), true)}${legendaLiga(D)}</div>
        ${varias ? D.grupos.slice(1).map((g) => `<div class="card"><div class="card-h">${esc(g.nome)}</div>${tabela(id, g.linhas, zonaLiga(g), true)}</div>`).join("") : ""}
        ${semJogos ? `<div class="card cp-aviso"><div class="card-h">Sem placar ao vivo nesta série</div><p>A ESPN não cobre a ${esc(C[id].nome)} de ${temporada(D)}. Classificação e artilharia vêm da Wikipédia, que os editores atualizam depois de cada rodada. Com a chave paga da API-Football no robô, os jogos e o placar ao vivo entram aqui.</p></div>` : ""}
      </div>
      <div>
        <div class="card"><div class="card-h">Artilharia <small><a href="#/copa/${id}/rankings" style="color:var(--ink)">rankings ›</a></small></div>${artilharia(id, D, 10)}</div>
        <div class="card"><div class="card-h">Como funciona</div><ul class="cp-como">${como(id, D)}</ul></div>
        <div class="card"><div class="card-h">Notícias da ${esc(C[id].nome)}</div>${D.noticias?.length ? `<ul class="cp-news">${D.noticias.map((n) => `<li><a href="${esc(window.SEG.url(n.link))}" target="_blank" rel="noopener noreferrer"><b>${esc(n.title)}</b><small>${esc(n.source || "")}</small></a></li>`).join("")}</ul>` : `<div class="empty" style="padding:20px">Sem manchetes nos últimos dias.</div>`}
          <div class="source">Só título, veículo, data e link · Google Notícias</div></div>
      </div></div><p class="source">Fonte: ${fonteDe(D)}</p>`;
  }
  function jogosLiga(id, D, filtro) {
    const rods = [...new Set(D.jogos.map((j) => j.rodada).filter(Boolean))].sort((a, b) => a - b);
    if (!rods.length) return `<div class="card"><div class="empty" style="padding:40px">Sem jogos desta série nas fontes gratuitas. ${esc(C[id].longo)}: classificação e artilharia na visão geral.</div></div>`;
    const r = rods.includes(+filtro) ? +filtro : rodadaAtual(D);
    return rodadaCard(id, D, r);
  }
  /* números da competição no mesmo desenho dos cartões da classificação do Brasileirão: gols, melhor ataque,
     melhor defesa, cartões e o artilheiro, calculados dos jogos e da tabela que o robô atualiza (ESPN, conferida com o ge) */
  function numeros(id, D) {
    const L = (D.geral || []).filter((r) => r.j);
    if (L.length < 2) return "";
    const post = D.jogos.filter((j) => j.estado === "post"), jogosN = post.length || Math.round(L.reduce((a, r) => a + r.j, 0) / 2);
    const gols = post.length ? post.reduce((a, j) => a + (j.casa.gols || 0) + (j.fora.gols || 0), 0) : L.reduce((a, r) => a + (r.gp || 0), 0);
    const minJ = Math.max(1, Math.ceil(Math.max(...L.map((r) => r.j)) * 0.5)), reg = L.filter((r) => r.j >= minJ);
    const top = (k, lista = L) => [...lista].sort((a, b) => (b[k] ?? 0) - (a[k] ?? 0) || b.j - a.j)[0];
    const att = top("gp"), def = [...reg].sort((a, b) => a.gc / a.j - b.gc / b.j || b.j - a.j)[0];
    const temCartao = L.some((r) => r.ca > 0), yel = temCartao && top("ca"), red = temCartao && top("cv");
    const art = D.artilharia?.[0];
    const seta = `<svg viewBox="0 0 24 24" width="14" height="14"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const tile = (i, rot, valor, sub, r, href = `#/copa/${id}/rankings`, mais = "Ver ranking") => `<a class="kpi kpi-link" href="${href}" style="--i:${i}">
        <i class="kpi-sheet" aria-hidden="true"></i><i class="kpi-sheet" aria-hidden="true"></i>
        <small>${rot}</small><b>${valor}</b><em>${r ? `<span style="display:inline-flex;align-items:center;gap:6px">${escudo(r, 22)}${sub}</span>` : sub}</em>
        <span class="kpi-more">${mais} ${seta}</span></a>`;
    return `<div class="kpis league-kpis cp-numeros">
      ${tile(0, "Gols", gols, `${jogosN ? (gols / jogosN).toFixed(2).replace(".", ",") : "0"} por jogo · ${jogosN} jogos`)}
      ${tile(1, "Melhor ataque", att.gp, nomeT(att), att)}
      ${tile(2, "Melhor defesa", def.gc, `${nomeT(def)} · ${def.j} jogos`, def)}
      ${yel ? tile(3, "Mais amarelos", yel.ca, nomeT(yel), yel) : ""}
      ${red && red.cv ? tile(4, "Mais vermelhos", red.cv, nomeT(red), red) : ""}
      ${art ? tile(5, "Artilheiro", art.gols, `${esc(art.nome)} · ${art.clube && byId[art.clube] ? byId[art.clube].abbr : esc(art.timeNome || "")}`, { clube: art.clube, nome: art.timeNome, logo: art.logo }, `#/copa/${id}/rankings`, "Ver artilharia") : ""}
      ${D.jogos.length ? tile(6, "Simulador", "Final", "simule os jogos que faltam e veja quem avança", null, `#/copa/${id}/simulador`, "Simular") : ""}
    </div>`;
  }
  function classificacaoLiga(id, D) { return numeros(id, D) + tabelasLiga(id, D); }
  function tabelasLiga(id, D) {
    return D.grupos.map((g, i) => `<div class="card"><div class="card-h">${esc(g.nome)} <small>${g.linhas.length} clubes</small></div>${tabela(id, g.linhas, g.zonas ? zonaLiga(g) : i === 0 || id === "serie-d" ? zonaLiga(D) : () => "")}${g.linhas.some((r) => r.pun) ? `<p class="source">Punição em pontos: ${g.linhas.filter((r) => r.pun).map((r) => `${nomeT(r)} (−${Math.abs(r.pun)})`).join(", ")}.</p>` : ""}${i === 0 ? legendaLiga(D) : ""}</div>`).join("")
      + (D.grupos.length ? "" : `<div class="card"><div class="card-h">Classificação</div>${tabela(id, D.geral, zonaLiga(D))}${legendaLiga(D)}</div>`)
      + `<p class="source">Fonte: ${fonteDe(D)}</p>`;
  }

  /* ---------- abas ---------- */
  function linhaDoTempo(D) {
    const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
    return D.fases.map((f) => {
      const st = D.encerrado || f.fim < hoje ? "feita" : f.rotulo === D.faseAtual ? "atual" : f.ini > hoje ? "futura" : "atual";
      return `<li class="cp-f ${st}" title="${esc(f.rotulo)}${f.detalhe ? ` · ${esc(f.detalhe)}` : ""}"><i></i><b>${esc(f.rotulo)}</b><small>${f.ini ? `${dm(f.ini)}${f.fim && f.fim !== f.ini ? ` a ${dm(f.fim)}` : ""}` : ""}</small></li>`;
    }).join("");
  }
  function como(id, D) {
    const c = C[id];
    if (c.mundo && !c.copa) return MUNDO.como(id, D).map((t) => `<li>${esc(t)}</li>`).join("");
    const regra = c.comoDesde && +D.temporada >= c.comoDesde.ano ? c.comoDesde.como : c.como;
    if (regra) return regra.map((t) => `<li>${esc(t)}</li>`).join("");
    // Copa do Brasil e estaduais: o formato sai dos próprios jogos da temporada
    return D.fases.map((f) => `<li><b>${esc(f.rotulo)}</b>: ${f.mata ? (f.idaVolta ? "mata-mata em ida e volta" : "mata-mata em jogo único") : "fase de pontos corridos"}${f.jogos ? ` · ${f.jogos} jogo${f.jogos > 1 ? "s" : ""}` : ""}</li>`).join("")
      + (c.copa ? `<li>Empate no placar (ou no placar somado) vai para a prorrogação ou direto aos pênaltis, conforme o regulamento de cada fase.</li>`
        : c.tipo === "mata" ? `<li>Empate no placar (ou no placar somado) vai para os pênaltis. Os grandes clubes entram nas fases seguintes, conforme o ranking e as vagas da Libertadores.</li>` : "");
  }

  function geral(id, D) {
    const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
    const prox = D.jogos.filter((j) => j.estado !== "post").slice(0, 10);
    const ult = D.jogos.filter((j) => j.estado === "post").slice(-8).reverse();
    const br = D.geral.filter((r) => r.clube && byId[r.clube]);
    const atual = D.chave.find((c) => c.fase === D.faseAtual) || D.chave[D.chave.length - 1];
    const camp = D.campeao ? `<div class="card cp-camp"><div class="cp-camp-in">${escudo(D.campeao, 84)}<div><small>${D.rotuloCampeao || "Campeão"} ${esc(D.temporada)}</small><b>${nomeT(D.campeao)}</b></div><button type="button" class="cp-taca" data-taca="${esc(D.id)}" data-nome="${esc(C[D.id]?.longo || D.nome)}" aria-label="Ver a taça em 3D" aria-haspopup="dialog">${emblema(D.id, 84)}</button></div></div>` : "";
    return `<div class="grid-2 cp-grid">
      <div>
        ${camp}
        <div class="card"><div class="card-h">${prox.length ? "Próximos jogos" : "Últimos resultados"} <small>${prox.length ? (prox[0].data === hoje ? "hoje" : dataLonga(prox[0].data)) : D.encerrado ? "competição encerrada" : ""}</small></div>${listaPorData(id, prox.length ? prox : ult)}</div>
        ${prox.length && ult.length ? `<div class="card"><div class="card-h">Últimos resultados</div>${listaPorData(id, ult.slice(0, 6))}</div>` : ""}
        ${atual ? `<div class="card"><div class="card-h">${esc(atual.fase)} <small><a href="#/copa/${id}/chave" style="color:var(--ink)">ver o mata-mata ›</a></small></div><div class="cp-chave-g">${atual.confrontos.map((x) => confronto(id, x)).join("")}</div></div>` : ""}
      </div>
      <div>
        <div class="card"><div class="card-h">Artilharia <small><a href="#/copa/${id}/rankings" style="color:var(--ink)">rankings ›</a></small></div>${artilharia(id, D, 10)}</div>
        ${br.length ? `<div class="card"><div class="card-h">Brasileiros na competição <small>${br.length}</small></div><ul class="cp-br">${br.map((r) => { const s = situacao(D, r.id); return `<li><a href="${linkT(id, r)}">${escudo(r, 30)}<b>${nomeT(r)}</b><small class="cp-sit ${s.cls}">${esc(s.txt)}</small></a></li>`; }).join("")}</ul></div>` : ""}
        <div class="card"><div class="card-h">Como funciona</div><ul class="cp-como">${como(id, D)}</ul></div>
        <div class="card"><div class="card-h">Notícias da competição</div>${D.noticias?.length ? `<ul class="cp-news">${D.noticias.map((n) => `<li><a href="${esc(window.SEG.url(n.link))}" target="_blank" rel="noopener noreferrer"><b>${esc(n.title)}</b><small>${esc(n.source || "")}${n.ts ? ` · ${dm(new Date(n.ts * 1000 - 3 * 3600e3).toISOString().slice(0, 10))}` : ""}</small></a></li>`).join("")}</ul>` : `<div class="empty" style="padding:20px">Sem manchetes nos últimos dias.</div>`}
          <div class="source">Só título, veículo, data e link · Google Notícias</div></div>
      </div></div>`;
  }
  const COM_ARTE = new Set(["libertadores", "sul-americana", "copa-do-brasil"]); // arte da artilharia (js/arte-artilharia.js)
  const botaoArte = (id) => (COM_ARTE.has(id) && window.COMPARTILHAR && window.ARTE_ARTILHARIA ? `<div class="cp-wrap">${COMPARTILHAR.botao("artilharia", id)}</div>` : "");
  function artilharia(id, D, n) {
    const L = D.artilharia.slice(0, n);
    if (!L.length) return `<div class="empty" style="padding:20px">Ainda sem gols.</div>`;
    // no molde de "destaques": posição, rosto (foto da ESPN, com o escudo no canto), nome e clube, gols num selo
    const rosto = (a) => {
      const cor = a.clube && byId[a.clube] ? display(byId[a.clube]) : "var(--surface-3)", ini = String(a.nome || "").split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("");
      const urls = a.atleta ? GFX.fotosJogador(a.clube, String(a.atleta)) : [];
      const esc2 = escudo({ clube: a.clube, nome: a.timeNome, logo: a.logo }, 18);
      // sem as cores do clube (os de fora), o fundo é o escudo grande; a foto, quando a fonte tem, fica por cima
      return a.clube && byId[a.clube] ? `<span class="art-rosto" style="--club:${cor};color:#fff"><b>${esc(ini)}</b>${GFX.imgReserva(urls, "")}<i>${esc2}</i></span>`
        : `<span class="art-rosto art-esc"><b>${escudo({ clube: a.clube, nome: a.timeNome, logo: a.logo }, 26)}</b>${GFX.imgReserva(urls, "")}</span>`;
    };
    const selo = (a) => (a.clube && byId[a.clube] ? `--club:${display(byId[a.clube])};--club-on:${onColor(display(byId[a.clube]))}` : "--club:var(--accent);--club-on:#fff");
    return `<ul class="squad-list cp-art art-lista">${L.map((a, i) => `<li><span class="n">${i + 1}</span>${rosto(a)}<div class="art-nm"><b>${esc(a.nome)}</b><small>${esc(a.clube && byId[a.clube] ? byId[a.clube].name : a.timeNome || "")}${a.jogos ? ` · ${a.jogos} jogo${a.jogos > 1 ? "s" : ""} com gol` : ""}${a.pen ? ` · ${a.pen} de pênalti` : ""}</small></div><b class="goals art-g" style="${selo(a)}" title="${a.gols} gols">${a.gols}</b></li>`).join("")}</ul>${botaoArte(id)}`;
  }
  function confronto(id, x) {
    const lado = (t, g, p) => `<a class="cp-c-t ${x.vencedor === t.id ? "ven" : x.vencedor ? "per" : ""}" href="${linkT(id, t)}">${escudo(t, 24)}<b>${nomeT(t)}</b><span>${g ?? ""}${p != null ? `<small>(${p})</small>` : ""}</span></a>`;
    return `<div class="cp-c">${lado(x.a, x.ga, x.pen ? x.pen[0] : null)}${lado(x.b, x.gb, x.pen ? x.pen[1] : null)}<small class="cp-c-q">${x.pernas > 1 ? "ida e volta" : "jogo único"}${x.vencedor ? "" : x.ga != null ? " · em andamento" : ` · ${dm(x.data)}`}</small></div>`;
  }
  function chave(id, D) {
    if (!D.chave.length) return `<div class="card"><div class="empty" style="padding:40px">O mata-mata ainda não começou.</div></div>`;
    // a chave começa onde os confrontos caem pela metade até a final (8, 4, 2, 1); as fases anteriores ficam em listas
    let ini = D.chave.length - 1;
    while (ini > 0 && D.chave[ini - 1].confrontos.length === D.chave[ini].confrontos.length * 2 && D.chave[ini - 1].confrontos.length <= 8) ini--;
    const finais = D.chave.slice(ini).map((c) => ({ ...c, confrontos: [...c.confrontos] })), antes = D.chave.slice(0, ini);
    // ordem de cada coluna pelo caminho até a final: os dois confrontos que levam ao mesmo jogo ficam juntos
    for (let k = finais.length - 2; k >= 0; k--) {
      const prox = finais[k + 1].confrontos, col = finais[k].confrontos, usados = new Set(), nova = [];
      for (const x of prox) for (const t of [x.a.id, x.b.id]) {
        const i = col.findIndex((c, n) => !usados.has(n) && (c.vencedor === t || (!c.vencedor && (c.a.id === t || c.b.id === t))));
        if (i >= 0) { usados.add(i); nova.push(col[i]); }
      }
      col.forEach((c, n) => { if (!usados.has(n)) nova.push(c); });
      finais[k].confrontos = nova;
    }
    return `<div class="card cp-bracket-card"><div class="card-h">Mata-mata <small>placar somado · entre parênteses, os pênaltis</small></div>
        <div class="cp-bracket">${finais.map((c) => `<section class="cp-col ${c.fase === D.faseAtual ? "atual" : ""}"><h4>${esc(c.fase)}</h4><div class="cp-col-in">${c.confrontos.map((x) => confronto(id, x)).join("")}</div></section>`).join("")}</div></div>
      ${antes.map((c) => `<details class="card cp-antes"${c.fase === D.faseAtual ? " open" : ""}><summary class="card-h">${esc(c.fase)} <small>${c.confrontos.length} confrontos</small></summary><div class="cp-chave-g">${c.confrontos.map((x) => confronto(id, x)).join("")}</div></details>`).join("")}`;
  }
  function classificacao(id, D) { return numeros(id, D) + tabelasCopa(id, D); }
  function tabelasCopa(id, D) {
    const grupos = D.grupos.length ? `<div class="cp-grupos">${D.grupos.map((g) => `<div class="card cp-grupo"><div class="card-h">${esc(g.nome)}</div>${tabela(id, g.linhas, D.zonas?.length ? zonaLiga(D) : zonasDe(id), true)}</div>`).join("")}</div>${D.zonas?.length ? legendaLiga(D) : legendaDe(id)}` : "";
    const lin = D.geral.filter((r) => r.j);
    return `${grupos}<div class="card"><div class="card-h">Classificação geral <small>todos os jogos da competição · 3 pontos por vitória</small></div>${tabela(id, lin, () => "")}
      <div class="source">Soma de todas as fases, para comparar a campanha de todos os clubes. Desempate: pontos, vitórias, saldo e gols pró. Fonte: ESPN${selo(D.validacao)}</div></div>`;
  }
  function jogos(id, D, filtro) {
    const fases = [...new Set(D.jogos.map((j) => j.faseNome))];
    const f = fases.includes(filtro) ? filtro : D.faseAtual && fases.includes(D.faseAtual) ? D.faseAtual : "Todas";
    const lista = D.jogos.filter((j) => f === "Todas" || j.faseNome === f);
    return `<div class="card"><div class="card-h">Jogos <small>${lista.length}</small></div>
      <div class="chips cp-chips">${["Todas", ...fases].map((x) => `<button type="button" class="chip ${x === f ? "on" : ""}" data-cp-fase="${esc(x)}">${esc(x)}</button>`).join("")}</div>
      ${listaPorData(id, lista)}<div class="source">Horários de Brasília · fonte: ESPN${D.updated ? ` · atualizado em ${esc(D.updated)}` : ""}</div></div>`;
  }
  /* ---------- ranking de títulos (aba Títulos) ----------
     window.TITULOS vem do robô (server/titulos.py): a base é a tabela de títulos por clube da Wikipédia, e o campeão
     de cada temporada entra na hora em que a competição é encerrada. */
  const normT = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\b(fc|ec|sc|clube|club|futebol|esporte|de|da|do)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
  function timeDoRanking(c, D) {
    // o clube do site (escudo, cores e link) pelo id gravado pelo monitor ou pelo nome; senão, o escudo da ESPN da competição
    const n = normT(c.nome);
    const nosso = (c.clube && byId[c.clube]) || Object.values(byId).find((x) => !x.liga && [x.name, x.abbr, x.id.replace(/-/g, " ")].some((v) => normT(v) === n));
    if (nosso) return { id: nosso.id, clube: nosso.id, nome: nosso.name, logo: null };
    const daComp = [...(D.geral || []), ...(D.participantes || [])].find((x) => normT(x.nome) === n);
    return { id: daComp?.id || n, clube: null, nome: c.nome, logo: daComp?.logo || null };
  }
  function titulos(id, D) {
    const T = window.TITULOS?.comps?.[id];
    if (!T) return `<div class="card"><div class="empty" style="padding:40px">${window.TITULOS || estado.titulosFalhou ? "Ranking de títulos indisponível agora. O robô atualiza a cada rodada." : "Carregando o ranking de títulos…"}</div></div>`;
    const ano = +D.temporada, camp = D.encerrado && D.campeao ? normT(D.campeao.nome) : null;
    const lista = T.clubes.map((c) => ({ ...c, t: timeDoRanking(c, D), novo: camp && c.anos?.includes(ano) && normT(c.nome) === camp }));
    const max = lista[0]?.titulos || 1, top = lista.slice(0, 3);
    const total = lista.reduce((s, c) => s + c.titulos, 0);
    const nomeR = (c) => (c.t.clube ? `<a href="#/clube/${c.t.clube}">${esc(c.t.nome)}</a>` : esc(c.t.nome));
    const novo = lista.find((c) => c.novo);
    const podio = [top[1], top[0], top[2]].filter(Boolean).map((c) => `<div class="tt-deg${c === top[0] ? " um" : ""}${c.novo ? " novo" : ""}" style="--h:${Math.round(40 + 60 * (c.titulos / max))}%">
        ${escudo(c.t, c === top[0] ? 76 : 60)}<b class="tt-n">${c.titulos}</b><span>${nomeR(c)}</span><i>${c.pos}º</i></div>`).join("");
    return `<div class="grid-2 cp-grid tt">
      <div>
        ${novo ? `<div class="card tt-novo"><div class="tt-novo-in">${escudo(novo.t, 64)}<div><small>Campeão ${ano} · ranking atualizado</small><b>${nomeR(novo)} chega a ${novo.titulos} título${novo.titulos > 1 ? "s" : ""}</b></div><span class="tt-mais" aria-hidden="true">+1</span></div></div>` : ""}
        <div class="card"><div class="card-h">Pódio de títulos <small>${esc(c0(id))}</small></div><div class="tt-podio">${podio}</div></div>
        <div class="card"><div class="card-h">Ranking completo <small>${lista.length} campeões · ${total} edições</small></div>
          <ol class="tt-lista">${lista.map((c, i) => `<li class="${c.novo ? "novo" : ""}" style="--i:${Math.min(i, 20)}">
            <span class="tt-pos">${c.pos}º</span>${escudo(c.t, 28)}<div class="tt-cl"><b>${nomeR(c)}</b><small>${(c.anos || []).map((a) => `<em${a === ano && c.novo ? ' class="ult"' : ""}>${a}</em>`).join(" ")}</small></div>
            <span class="tt-barra"><i style="--w:${(c.titulos / max) * 100}%"></i></span><b class="tt-q">${c.titulos}</b></li>`).join("")}</ol>
        </div>
      </div>
      <div>
        <div class="card"><div class="card-h">Como o ranking é feito</div><ul class="cp-como">
          <li>A base é a tabela de títulos por clube da Wikipédia, relida pelo robô uma vez por semana.</li>
          <li>Quando a competição termina, o campeão entra na hora: o robô confere a cada rodada e soma o título assim que a final acaba.</li>
          <li>Empate em títulos: fica na frente quem foi campeão mais recentemente.</li></ul>
          <div class="source">Fonte: <a href="${esc(window.SEG.url(T.pagina))}" target="_blank" rel="noopener noreferrer" style="color:var(--ink)">Wikipédia</a> · robô do Entre Linhas${window.TITULOS?.atualizado ? ` · atualizado em ${esc(window.TITULOS.atualizado)}` : ""}</div></div>
        ${(T.monitor || []).length ? `<div class="card"><div class="card-h">Somados pelo robô</div><ul class="cp-como">${T.monitor.map((m) => `<li><b>${m.ano}</b> · ${esc(m.nome)} <small>(${esc(m.quando || "")})</small></li>`).join("")}</ul></div>` : ""}
      </div>
    </div>`;
  }
  const c0 = (id) => C[id]?.longo || id;
  function rankings(id, D) {
    const L = D.geral.filter((r) => r.j);
    const semCartoes = !D.jogos.length;
    const R0 = [["Mais gols", (r) => r.gp, (a, b) => b.gp - a.gp, "gols marcados"], ["Melhor ataque", (r) => (r.gp / r.j).toFixed(2).replace(".", ","), (a, b) => b.gp / b.j - a.gp / a.j || b.gp - a.gp, "gols por jogo"],
      ["Melhor defesa", (r) => (r.gc / r.j).toFixed(2).replace(".", ","), (a, b) => a.gc / a.j - b.gc / b.j || b.j - a.j, "sofridos por jogo"], ["Mais amarelos", (r) => r.ca, (a, b) => b.ca - a.ca || a.j - b.j, "cartões amarelos"],
      ["Mais vermelhos", (r) => r.cv, (a, b) => b.cv - a.cv || b.ca - a.ca, "cartões vermelhos"]];
    const R = semCartoes ? R0.slice(0, 3) : R0;
    const bloco = ([t, v, s, un]) => {
      const top = [...L].sort(s).slice(0, 10), mx = Math.max(...top.map((r) => +String(v(r)).replace(",", "."))) || 1;
      return `<div class="card cp-rank"><div class="card-h">${t} <small>${un}</small></div><ol class="rank-list">${top.map((r, i) => `<li class="rank-row" style="--c1:var(--accent)"><span class="rk-pos">${i + 1}</span><a class="rk-club" href="${linkT(id, r)}">${escudo(r, 30)}<span><b>${nomeT(r)}</b><small>${r.j} jogos</small></span></a><span class="rk-bar"><i style="width:${Math.max(3, (+String(v(r)).replace(",", ".") / mx) * 100)}%"></i></span><b class="rk-val">${v(r)}</b></li>`).join("")}</ol></div>`;
    };
    return `<div class="card"><div class="card-h">Artilharia <small>top 20</small></div>${artilharia(id, D, 20)}</div><div class="cp-ranks">${R.map(bloco).join("")}</div>
      <div class="source">Melhor defesa: menos gols sofridos por jogo. ${semCartoes ? `Cartões indisponíveis nesta série (sem súmula nas fontes gratuitas). Fonte: ${fonteDe(D)}` : "Gols e cartões contados jogo a jogo (ESPN)."}</div>`;
  }
  function clubes(id, D) {
    const L = [...(D.participantes?.length ? D.participantes.map((p) => D.geral.find((r) => r.nome === p.nome) || p) : D.geral)].sort((a, b) => nomeT(a).localeCompare(nomeT(b), "pt-BR"));
    return `<div class="card"><div class="card-h">Clubes participantes <small>${L.length}</small></div><ul class="cp-clubes">${L.map((r) => { const s = situacao(D, r.id); return `<li><a href="${linkT(id, r)}">${escudo(r, 40)}<b>${nomeT(r)}</b><small class="cp-sit ${s.cls}">${esc(s.txt)}</small></a></li>`; }).join("")}</ul></div>`;
  }
  const H = { escudo: (...a) => escudo(...a), nomeT: (t) => nomeT(t), linkT: (...a) => linkCopa(...a), linhaJogo: (...a) => linhaJogo(...a), listaPorData: (...a) => listaPorData(...a), tabela: (...a) => tabela(...a), zonaLiga: (D) => zonaLiga(D), legendaLiga: (D) => legendaLiga(D), fonteDe: (D) => fonteDe(D), dm: (d) => dm(d) };
  function clube(id, D, tid, sub) {
    const r = D.geral.find((x) => x.id === tid) || (D.participantes || []).find((x) => x.id === tid);
    if (!r) return `<div class="card"><div class="empty" style="padding:40px">Clube não encontrado nesta competição.</div></div>`;
    const js = D.jogos.filter((j) => j.casa.id === tid || j.fora.id === tid), s = situacao(D, tid);
    const art = D.artilharia.filter((a) => a.time === tid || a.timeNome === r.nome);
    const k = (v, l) => `<div class="kpi"><small>${l}</small><b>${v}</b></div>`;
    // pontos corridos com jogos na fonte: as abas da Série A (js/clube-liga.js); copas e ligas sem jogos seguem numa tela só
    const comAbas = C[id].tipo === "liga" && js.length && D.geral.includes(r) && window.CLUBE_LIGA;
    const abasCl = comAbas ? `${CLUBE_LIGA.abas(H, id, r, sub)}<div data-cl-corpo>${CLUBE_LIGA.corpo(H, id, D, r, sub, { falhou: estado.escalFalhou })}</div>` : "";
    // clube das Séries A ou B (ou que sobe para elas): o topo ganha a cena de abertura, o placar do GOL! e o bordão,
    // com a mesma identidade da página do clube (js/clubes-acesso.js e js/hero-scenes-acesso.js)
    const quem = mundo(id) ? { id: r.id } : r, cl = window.CLUBES_ACESSO?.deTime(quem) || window.CLUBES_MUNDO?.deTime(quem), cena = cl && window.HERO_SCENES?.has(cl.id) && window.GOALBUG?.has(cl.id);
    if (cena) {
      const cor = display(cl), divisao = cl.mundo ? cl.divisao : cl.extra ? `Série ${cl.serie} em ${window.CLUBES_ACESSO.temporada}` : "Série A";
      const ft = window.HERO_SCENES?.foto?.(cl.id), credito = ft ? `<a class="hero-credit" href="${esc(window.SEG.url(ft.pagina))}" target="_blank" rel="noopener noreferrer" title="${esc(ft.nome)} — foto no ${esc(ft.fonte || "Wikimedia Commons")}">Foto: ${esc(ft.autor)} · ${esc(ft.licenca)} · ${esc(ft.fonte || "Wikimedia Commons")}</a>` : "";
      const gol = cl.goleada ? `<span title="Maior goleada da história do clube, segundo a Wikipédia">Maior goleada: ${cl.goleada[0]} a ${cl.goleada[1]} no ${esc(cl.goleada[2])}${cl.goleada[3] ? ` (${cl.goleada[3]})` : ""}</span>` : "";
      return `<section class="hero hero--gb hero--canvas cp-cl-hero" data-short="${esc(cl.short)}" style="--c1:${cor};--on-c1:${onColor(cor)}">
        <canvas class="hero-canvas" data-hero-scene="${esc(cl.id)}" aria-hidden="true"></canvas>
        <div class="hero-inner"><div class="hero-text">
          <a class="back-link" href="#/copa/${id}/clubes">‹ Clubes</a>
          <div class="eyebrow">${esc(cl.nick)}${cl.founded && cl.founded !== "—" ? ` · desde ${cl.founded}` : ""}</div>
          <h1>${esc(cl.name)}</h1>
          <div class="facts">${cl.city ? `<span>${esc(cl.city)}${cl.uf ? ` · ${esc(cl.uf)}` : ""}</span>` : ""}${cl.stadium ? `<span>${esc(cl.stadium)}</span>` : ""}<span>${esc(divisao)}</span>${gol}<span class="cp-sit ${s.cls}">${esc(s.txt)}</span></div>
          ${r.clube && byId[r.clube] ? `<a class="cp-cl-link" href="#/clube/${r.clube}">Página do clube ›</a>` : ""}
        </div>
        <div class="hero-gb">${GOALBUG.html(cl, SCENES.motto(cl.id), { atraso: HERO_SCENES.crestTime(cl.id) - 0.75 })}</div></div>${credito}
      </section>
      ${abasCl || `      <div class="kpis">${k(r.j ?? "—", "Jogos")}${k(r.j != null ? `${r.v}-${r.e}-${r.d}` : "—", "V-E-D")}${k(r.j != null ? `${r.gp}:${r.gc}` : "—", "Gols pró : contra")}${D.jogos.length ? k(`${r.ca ?? 0} · ${r.cv ?? 0}`, "Amarelos · vermelhos") : ""}</div>
      <div class="grid-2 cp-grid"><div class="card"><div class="card-h">Jogos na competição</div>${listaPorData(id, js)}</div>
        <div class="card"><div class="card-h">Artilheiros do clube</div>${art.length ? `<ul class="squad-list">${art.map((a, i) => `<li><span class="n">${i + 1}º</span><div style="flex:1"><b>${esc(a.nome)}</b></div><b class="goals">${a.gols}</b></li>`).join("")}</ul>` : `<div class="empty" style="padding:22px">Sem gols do clube nesta competição.</div>`}</div></div>`}`;
    }
    return `<div class="card cp-cl-topo"><a class="back-link" href="#/copa/${id}/clubes">‹ Clubes</a><div class="cp-cl-in">${escudo(r, 84)}<div><h2>${nomeT(r)}</h2><small class="cp-sit ${s.cls}">${esc(s.txt)}</small>
        ${r.clube && byId[r.clube] ? `<a class="cp-cl-link" href="#/clube/${r.clube}">Página do clube ›</a>` : ""}</div></div></div>
      ${abasCl || `<div class="kpis">${k(r.j ?? "—", "Jogos")}${k(r.j != null ? `${r.v}-${r.e}-${r.d}` : "—", "V-E-D")}${k(r.j != null ? `${r.gp}:${r.gc}` : "—", "Gols pró : contra")}${D.jogos.length ? k(`${r.ca} · ${r.cv}`, "Amarelos · vermelhos") : k(esc(r.uf || "—"), "Estado")}</div>
      <div class="grid-2 cp-grid"><div class="card"><div class="card-h">Jogos na competição</div>${listaPorData(id, js)}</div>
        <div class="card"><div class="card-h">Artilheiros do clube</div>${art.length ? `<ul class="squad-list">${art.map((a, i) => `<li><span class="n">${i + 1}º</span><div style="flex:1"><b>${esc(a.nome)}</b></div><b class="goals">${a.gols}</b></li>`).join("")}</ul>` : `<div class="empty" style="padding:20px">Sem gols registrados.</div>`}</div></div>`}`;
  }

  // simulador: placar dos jogos que faltam; grupos recalculados e quem avança no mata-mata
  const simKey = (id) => `placar:copa-sim-${id}`;
  const simLer = (id) => { try { return SEG.le(localStorage.getItem(simKey(id)) || "{}"); } catch { return {}; } };
  const simGravar = (id, p) => { try { localStorage.setItem(simKey(id), JSON.stringify(p)); } catch { /* ok */ } };
  function tabelaSim(js, palp) {
    const T = {};
    for (const j of js) {
      for (const t of [j.casa, j.fora]) T[t.id] = T[t.id] || { ...t, p: 0, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 };
      const pl = j.estado === "post" ? [j.casa.gols, j.fora.gols] : palp[j.id];
      if (!pl || pl[0] == null || pl[1] == null) continue;
      for (const [me, op, a, b] of [[j.casa, j.fora, pl[0], pl[1]], [j.fora, j.casa, pl[1], pl[0]]]) {
        const r = T[me.id]; r.j++; r.gp += a; r.gc += b;
        if (a > b) { r.v++; r.p += 3; } else if (a === b) { r.e++; r.p++; } else r.d++;
      }
    }
    return Object.values(T).sort((a, b) => b.p - a.p || b.v - a.v || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp).map((r, i) => ({ ...r, pos: i + 1 }));
  }
  function simulador(id, D) {
    const palp = simLer(id), falta = D.jogos.filter((j) => j.estado !== "post");
    if (!falta.length) return `<div class="card"><div class="empty" style="padding:40px">Não há jogos por disputar: a competição ${D.encerrado ? "terminou" : "aguarda a definição dos próximos jogos"}. O simulador volta quando houver jogos marcados.</div></div>`;
    const linhas = falta.map((j) => {
      const pl = palp[j.id] || [];
      return `<li class="sim-j" data-cp-sim="${j.id}"><span class="sim-when">${dataLonga(j.data)} · ${j.rodada ? `${j.rodada}ª rodada` : esc(j.faseNome)}${j.grupo ? ` · ${esc(j.grupo)}` : ""}</span>
        <span class="sim-t h"><b>${nomeT(j.casa)}</b>${escudo(j.casa, 34)}</span>
        <span class="sim-placar"><input type="number" inputmode="numeric" min="0" max="19" placeholder="–" value="${pl[0] ?? ""}" data-lado="0" aria-label="Gols de ${esc(j.casa.nome)}"><i>×</i><input type="number" inputmode="numeric" min="0" max="19" placeholder="–" value="${pl[1] ?? ""}" data-lado="1" aria-label="Gols de ${esc(j.fora.nome)}"></span>
        <span class="sim-t a">${escudo(j.fora, 34)}<b>${nomeT(j.fora)}</b></span></li>`;
    }).join("");
    return `<div class="sim-grid"><div class="card"><div class="card-h">Jogos que faltam <small>${falta.length}</small></div>
        <div class="sim-atalhos"><button type="button" class="chip" data-cp-sim-auto="casa">Mandantes vencem</button><button type="button" class="chip" data-cp-sim-auto="limpa">Limpar</button></div>
        <ol class="sim-list">${linhas}</ol><p class="sim-nota">Dê o placar e veja os grupos e o mata-mata mudarem. Os placares ficam guardados só neste aparelho.</p></div>
      <div class="card" data-cp-sim-res>${simResultado(id, D, palp)}</div></div>`;
  }
  function simResultado(id, D, palp) {
    if (C[id].tipo === "liga") return `<div class="card-h">Como ficaria</div>${tabela(id, tabelaSim(D.jogos.filter((j) => j.faseNome === "Pontos corridos" || j.rodada), palp), zonaLiga(D), true)}${legendaLiga(D)}`;
    const grupos = [...new Set(D.jogos.filter((j) => j.grupo && !j.mata).map((j) => j.grupo))];
    const gHTML = grupos.filter((g) => D.jogos.some((j) => j.grupo === g && j.estado !== "post")).map((g) => `<h4 class="cp-sim-h">${esc(g)}</h4>${tabela(id, tabelaSim(D.jogos.filter((j) => j.grupo === g && !j.mata), palp), zonasDe(id), true)}`).join("");
    // mata-mata: confrontos com jogo por disputar, somando o que já foi jogado e o simulado
    const conf = D.chave.flatMap((c) => c.confrontos.map((x) => ({ ...x, fase: c.fase }))).filter((x) => x.jogos.some((jid) => D.jogos.find((j) => j.id === jid)?.estado !== "post"));
    const cHTML = conf.map((x) => {
      let ga = 0, gb = 0, ok = true;
      for (const jid of x.jogos) {
        const j = D.jogos.find((y) => y.id === jid), pl = j.estado === "post" ? [j.casa.gols, j.fora.gols] : palp[jid];
        if (!pl || pl[0] == null || pl[1] == null) { ok = false; continue; }
        if (j.casa.id === x.a.id) { ga += +pl[0]; gb += +pl[1]; } else { ga += +pl[1]; gb += +pl[0]; }
      }
      const v = ok ? (ga > gb ? x.a : gb > ga ? x.b : null) : null;
      return `<div class="cp-c"><span class="cp-c-t ${v === x.a ? "ven" : ""}">${escudo(x.a, 24)}<b>${nomeT(x.a)}</b><span>${ok ? ga : "–"}</span></span><span class="cp-c-t ${v === x.b ? "ven" : ""}">${escudo(x.b, 24)}<b>${nomeT(x.b)}</b><span>${ok ? gb : "–"}</span></span>
        <small class="cp-c-q">${esc(x.fase)} · ${!ok ? "dê o placar" : v ? `avança: ${nomeT(v)}` : "empate no placar somado: pênaltis"}</small></div>`;
    }).join("");
    return `<div class="card-h">Como ficaria</div>${gHTML || ""}${cHTML ? `<h4 class="cp-sim-h">Mata-mata</h4><div class="cp-chave-g">${cHTML}</div>` : ""}${!gHTML && !cHTML ? `<div class="empty" style="padding:20px">Dê o placar dos jogos ao lado.</div>` : ""}`;
  }
  // Bora pro jogo no clima da competição: os clubes brasileiros que estão nela
  /* Bora pro jogo no clima da competição: todos os clubes com escalação (Série A com o elenco completo; os outros com
     o time do último jogo, da súmula da ESPN, em js/escalacoes-comp.js), escolhidos no seletor do site */
  const boraId = (t) => (t.clube && byId[t.clube] ? t.clube : window.ESCALACOES_COMP?.times?.[t.id] ? `e${t.id}` : null);
  const boraNome = (t) => (t.clube && byId[t.clube] ? byId[t.clube].name : t.nome);
  function boraClubes(D) {
    const vistos = new Map();
    for (const t of [...(D.geral || []), ...(D.participantes || [])]) { const b = boraId(t); if (b && !vistos.has(b)) vistos.set(b, t); }
    return vistos;
  }
  function bora(id, D) {
    if (!window.ESCALACOES_COMP && window.DADOS && !estado.escalFalhou) return `<div class="card"><div class="empty" style="padding:40px" data-cp-bora-carrega>Carregando as escalações dos clubes…</div></div>`;
    const cl = boraClubes(D);
    if (cl.size < 2) return `<div class="card"><div class="empty" style="padding:40px">Ainda não há escalações de dois clubes desta competição: a prancheta abre assim que as súmulas dos jogos saírem.</div></div>`;
    const comBora = D.jogos.filter((j) => boraId(j.casa) && boraId(j.fora));
    const prox = comBora.filter((j) => j.estado !== "post").slice(0, 6), ult = comBora.filter((j) => j.estado === "post").slice(-6).reverse();
    const par = estado.bora[id] || (prox[0] || ult[0] ? { a: boraId((prox[0] || ult[0]).casa), b: boraId((prox[0] || ult[0]).fora) } : { a: [...cl.keys()][0], b: [...cl.keys()][1] });
    estado.bora[id] = par;
    const ta = cl.get(par.a), tb = cl.get(par.b);
    const seta = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const bt = (lado, t) => `<button type="button" class="cp-bora-bt" data-cp-bora-escolhe="${lado}" aria-label="Trocar o clube ${lado === "a" ? "mandante" : "visitante"}: ${esc(boraNome(t))}">${escudo(t, 28)}<span>${esc(boraNome(t))}</span>${seta}</button>`;
    const btn = (j) => `<a class="chip cp-bora-j" href="#/bora-pro-jogo/${boraId(j.casa)}/${boraId(j.fora)}" data-cp-tema="${id}">${escudo(j.casa, 22)} ${nomeT(j.casa)} x ${nomeT(j.fora)} ${escudo(j.fora, 22)} <small>${esc(j.faseNome || "")}</small></a>`;
    return `<div class="card cp-bora"><div class="card-h">Bora pro jogo <small>no clima da ${esc(C[id].nome)} · ${cl.size} clubes</small></div>
      <p>Monte a escalação dos dois times na prancheta, com o tema da competição. ${mundo(id) ? "Cada clube entra com o time do último jogo (súmula da ESPN)." : "Clubes da Série A com o elenco completo; os outros, com o time do último jogo (súmula da ESPN)."}</p>
      <div class="cp-bora-sel">${bt("a", ta)}<span>×</span>${bt("b", tb)}<a class="cp-bora-ir" href="#/bora-pro-jogo/${par.a}/${par.b}" data-cp-tema="${id}">Montar o jogo ›</a></div>
      ${prox.length ? `<h4 class="cp-sim-h">Próximos duelos</h4><div class="cp-bora-lista">${prox.map(btn).join("")}</div>` : ""}
      ${ult.length ? `<h4 class="cp-sim-h">Duelos que já aconteceram</h4><div class="cp-bora-lista">${ult.map(btn).join("")}</div>` : ""}</div>`;
  }


  /* ---------- montar ---------- */
  const estado = { fase: {}, bora: {}, filtro: {} };
  // barra rolável: o item ativo (competição, fase atual) aparece no meio, sem mexer na rolagem da página
  const centraliza = (barra, item) => { if (barra && item) barra.scrollLeft = Math.max(0, item.offsetLeft - barra.clientWidth / 2 + item.clientWidth / 2); };
  // no quadro seguinte: ler offsetLeft logo depois de montar a página obrigava o navegador a fazer o layout inteiro na hora
  function ajustaBarras(root) { requestAnimationFrame(() => root.querySelectorAll(".cp-bar, .cl-series, .mu-trilho").forEach((b) => centraliza(b, b.querySelector(".cp-bar-i.on, a.on")))); }
  /* clubes de uma divisão para o menu por liga (js/ligas.js): [{ busca, html }], em ordem alfabética */
  async function clubesDe(id) {
    const D = await carrega(id);
    if (!D) throw new Error("lista indisponível");
    const pos = new Map((D.grupos[0]?.linhas?.length && C[id].tipo === "liga" && D.grupos.length === 1 ? D.grupos[0].linhas : []).map((r) => [r.id, r.pos]));
    return (D.participantes?.length ? D.participantes : D.grupos[0]?.linhas || D.geral).slice().sort((a, b) => nomeT(a).localeCompare(nomeT(b), "pt-BR"))
      .map((t) => ({ busca: `${t.nome} ${t.abrev || ""} ${t.cidade || ""} ${t.uf || ""}`, html: `<a href="${linkT(id, t)}">${escudo(t, 56)}<b data-ac-nome>${nomeT(t)}</b><small>${pos.get(t.id) ? `${pos.get(t.id)}º` : ""}${esc([t.uf, t.cidade].filter(Boolean).join(" · "))}</small></a>` }));
  }
  const fonteClubes = (id) => `<p class="source">${fonteDe(dadosDe(id))}. Escudos: ESPN e Wikimedia Commons (só imagens livres); sem imagem livre, o escudo é desenhado pelo site com as iniciais.</p>`;
  // a abertura em tela cheia cobre a página: o conteúdo pesado (tabelas, chave, jogos) espera ela sair, para a
  // animação não disputar a CPU com a montagem (no máximo 1,8 s; sem abertura, segue na hora)
  const introLivre = () => new Promise((ok) => {
    const livre = () => !document.querySelector(".cpx-intro:not(.sai)");
    if (livre()) return ok();
    const mo = new MutationObserver(() => { if (livre()) { mo.disconnect(); clearTimeout(t); ok(); } });
    const t = setTimeout(() => { mo.disconnect(); ok(); }, 1800);
    mo.observe(document.body, { childList: true, subtree: false, attributes: true, attributeFilter: ["class"], attributeOldValue: false });
    document.querySelectorAll(".cpx-intro").forEach((el) => mo.observe(el, { attributes: true, attributeFilter: ["class"] }));
  });
  async function mount(root) {
    ajustaBarras(root);
    const el = root.querySelector("[data-copa]");
    if (!el) return;
    const id = el.dataset.copa;
    if (id === "mundo") return MUNDO.monta(root);
    if (id === "estaduais") {
      for (const k of ESTADUAIS) carrega(k).then((D) => {
        const em = root.querySelector(`[data-est="${k}"]`);
        if (!em || !D) return;
        em.innerHTML = D.campeao ? `${D.rotuloCampeao || "Campeão"}: ${nomeT(D.campeao)}` : D.encerrado ? "Encerrado" : `Fase atual: ${esc(D.faseAtual || "—")}`;
      });
      return;
    }
    const D = await carrega(id);
    await introLivre();
    if (!el.isConnected) return;
    const corpo = el.querySelector("[data-cp-corpo]");
    if (!D) { corpo.innerHTML = `<div class="card"><div class="empty" style="padding:40px">Dados da competição indisponíveis agora.</div></div>`; return; }
    const nClubes = D.participantes?.length || D.geral.length;
    const fasePill = el.querySelector("[data-cp-fase]");
    if (fasePill) fasePill.innerHTML = `<span class="cp-fase-pill${D.encerrado ? " fim" : ""}">${D.encerrado ? (D.campeao ? `${D.rotuloCampeao || "Campeão"}: ${nomeT(D.campeao)}` : "Encerrado") : `<i></i>${esc(C[id].tipo === "liga" && D.jogos.length ? rotulo(D, rodadaAtual(D)) : D.faseAtual || "")}`}</span><small>${D.jogos.length ? `${D.jogos.length} jogos · ` : ""}${nClubes} clubes</small>`;
    const linha = el.querySelector("[data-cp-linha]");
    if (linha) linha.innerHTML = linhaDoTempo(D);
    if (linha) centraliza(linha, linha.querySelector(".cp-f.atual") || [...linha.querySelectorAll(".cp-f.feita")].pop());
    const pinta = () => {
      const aba = el.dataset.aba;
      const liga = C[id].tipo === "liga";
      const heroVelho = aba === "clube" ? corpo.querySelector(".cp-cl-hero") : null;
      if (aba === "jogo") {
        // jogo ao vivo: só o placar muda; narração, gráficos e escalações continuam na tela
        const topo = corpo.querySelector(".cpj-hero"), j = D.jogos.find((x) => String(x.id) === decodeURIComponent(el.dataset.extra));
        if (topo && j && topo.dataset.jogo === String(j.id) && topo.dataset.estado === j.estado) {
          const novo = document.createElement("template");
          novo.innerHTML = paginaJogo(id, D, decodeURIComponent(el.dataset.extra));
          for (const q of [".cpj-hero .scoreline", "[data-cpj-sit]"]) { const a = corpo.querySelector(q), b = novo.content.querySelector(q); if (a && b && a.innerHTML !== b.innerHTML) a.replaceWith(b); }
          return;
        }
        // jogo ao vivo atualiza a cada 10-30 s: a foto do estádio não refaz a tomada (o drone guarda o jogo por 90 s)
        corpo.innerHTML = paginaJogo(id, D, decodeURIComponent(el.dataset.extra));
        window.DRONE?.mount(corpo);
        window.CONFRONTO?.mount(corpo);
        window.JOGO_LIGA?.monta(corpo);
        window.BOLAO?.mount(corpo);
        window.LIVE?.mount(corpo);
        return;
      }
      // só a primeira pintura entra com animação; as do ao vivo trocam os números sem mexer na página
      if (aba === "tabela") { corpo.dataset.vez = String(+(corpo.dataset.vez || 0) + 1); corpo.innerHTML = tabelaCampeonato(id, D); window.TABELA_LADO?.(corpo.querySelector("[data-tb-lado]"), id); return; }
      corpo.innerHTML = liga && aba === "resumo" ? resumoLiga(id, D, decodeURIComponent(el.dataset.extra)) : liga && aba === "geral" ? geralLiga(id, D) : liga && aba === "classificacao" ? classificacaoLiga(id, D) : liga && aba === "jogos" ? jogosLiga(id, D, estado.fase[id])
        : aba === "classificacao" ? classificacao(id, D) : aba === "chave" ? chave(id, D) : aba === "jogos" ? jogos(id, D, estado.fase[id]) : aba === "rankings" ? rankings(id, D) : aba === "titulos" ? titulos(id, D)
        : aba === "clubes" ? clubes(id, D) : aba === "clube" ? clube(id, D, decodeURIComponent(el.dataset.extra), el.dataset.sub) : aba === "simulador" ? simulador(id, D) : aba === "bora" ? bora(id, D) : geral(id, D);
      corpo.querySelector(".cp-col.atual")?.scrollIntoView?.({ block: "nearest", inline: "center" });
      // página de clube com cena (Séries A e B): monta a cena e o placar do GOL! (no redesenho do placar ao vivo, o topo
      // que já está na tela continua, sem tocar a abertura de novo)
      if (aba === "clube") {
        const novo = corpo.querySelector(".cp-cl-hero");
        if (novo && heroVelho && heroVelho.dataset.short === novo.dataset.short) novo.replaceWith(heroVelho);
        window.HERO_SCENES?.mount(corpo); window.GOALBUG?.mount(corpo);
      }
      // abas do clube: a escalação e o elenco chegam só quando a aba abre
      if (aba === "clube" && window.CLUBE_LIGA?.precisa(el.dataset.sub) && corpo.querySelector("[data-cl-corpo]")) {
        const campo = CLUBE_LIGA.precisa(el.dataset.sub) === "campo";
        const semElenco = mundo(id) && !campo && !window.LIGAS_DADOS?.[`elencos-${id}`] && !estado[`el-${id}`];
        if (semElenco) {
          estado[`el-${id}`] = true;
          DADOS.carrega(`ligas/elencos-${id}`).catch(() => null).then(() => { if (el.isConnected && el.dataset.aba === "clube") pinta(); });
        } else if (mundo(id) && campo && !estado[`es-${id}`]) {
          estado[`es-${id}`] = true;
          Promise.all([MUNDO.escalacoes(id), DADOS.carrega("squads"), window.MODULOS.carrega(["heatmap", "nota", "jogador", "campo", "escolhe-clube", "lineup"])])
            .catch(() => { estado[`es-${id}`] = false; }).then(() => { if (el.isConnected && el.dataset.aba === "clube") pinta(); });
        } else if (!mundo(id) && !estado.escalFalhou && (!window.ESCALACOES_COMP || (campo && !window.LINEUP))) {
          Promise.all([window.ESCALACOES_COMP || DADOS.carrega("escalacoes-comp"), DADOS.carrega("squads")]).then(([d]) => { if (!d) estado.escalFalhou = true; return campo ? window.MODULOS.carrega(["heatmap", "nota", "jogador", "campo", "escolhe-clube", "lineup"]) : null; })
            .catch(() => { estado.escalFalhou = true; }).then(() => { if (el.isConnected && el.dataset.aba === "clube") pinta(); });
        }
      }
      // ranking de títulos: baixado só quando a aba abre
      // (uma tentativa por visita: sem o arquivo, a aba avisa em vez de pedir de novo a cada redesenho)
      if (aba === "bora" && mundo(id) && !estado[`es-${id}`]) {
        estado[`es-${id}`] = true;
        MUNDO.escalacoes(id).catch(() => false).then(() => { if (el.isConnected && el.dataset.aba === "bora") pinta(); });
      } else if (aba === "bora" && !window.ESCALACOES_COMP && window.DADOS && !estado.escalPedido) {
        estado.escalPedido = true;
        DADOS.carrega("escalacoes-comp").then((d) => { if (!d) estado.escalFalhou = true; if (el.isConnected && el.dataset.aba === "bora") pinta(); }).catch(() => { estado.escalFalhou = true; pinta(); });
      }
      if (aba === "titulos" && !window.TITULOS && window.DADOS && !estado.titulosPedido) {
        estado.titulosPedido = true;
        DADOS.carrega("titulos").then((d) => { if (!d) estado.titulosFalhou = true; if (el.isConnected && el.dataset.aba === "titulos") pinta(); });
      }
    };
    pinta();
    aoVivo(id, D, () => { if (!corpo.querySelector("input:focus")) pinta(); });
    corpo.addEventListener("click", (e) => {
      // aba do clube: troca só o conteúdo, sem refazer a cena de abertura; o endereço acompanha (voltar e compartilhar funcionam)
      const ab = e.target.closest("[data-cl-aba]");
      if (ab && !e.defaultPrevented && !e.button && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
        e.preventDefault();
        const y = scrollY;
        el.dataset.sub = ab.dataset.clAba;
        history.pushState(null, "", ab.getAttribute("href"));
        pinta(); scrollTo(0, y);
        const on = corpo.querySelector(".cl-abas .tab.on");
        centraliza(corpo.querySelector(".cl-abas .tabs"), on); on?.focus({ preventScroll: true });
        return;
      }
      const fv = e.target.closest("[data-cp-fav]");
      if (fv) {
        e.preventDefault();
        const s = favLiga.ler(), on = s.has(fv.dataset.cpFav) || s.has(fv.dataset.cpFav2);
        for (const k of [fv.dataset.cpFav, ...(on ? [fv.dataset.cpFav2] : [])]) on ? s.delete(k) : s.add(k);
        favLiga.poe(s); pinta(); return;
      }
      const rs = e.target.closest("[data-cp-resumo]");
      if (rs && rs.dataset.cpResumo) { location.hash = `#/copa/${id}/resumo/${rs.dataset.cpResumo}`; return; }
      const fl = e.target.closest("[data-cp-filtro]");
      if (fl) { estado.filtro[id] = fl.dataset.cpFiltro; pinta(); return; }
      const f = e.target.closest("[data-cp-fase]");
      if (f) { if (f.dataset.cpFase === "") return; estado.fase[id] = f.dataset.cpFase; pinta(); return; }
      const auto = e.target.closest("[data-cp-sim-auto]");
      if (auto) {
        const palp = simLer(id);
        D.jogos.filter((j) => j.estado !== "post").forEach((j) => { if (auto.dataset.cpSimAuto === "limpa") delete palp[j.id]; else if (!palp[j.id]) palp[j.id] = [1, 0]; });
        simGravar(id, palp); pinta(); return;
      }
      const t = e.target.closest("[data-cp-tema]");
      if (t) { try { sessionStorage.setItem("placar:tema-bora", t.dataset.cpTema); } catch { /* ok */ } }
    });
    corpo.addEventListener("input", (e) => {
      const li = e.target.closest("[data-cp-sim]");
      if (!li) return;
      const palp = simLer(id), [a, b] = li.querySelectorAll("input"), n = (i) => (i.value === "" ? null : Math.max(0, Math.min(19, Math.floor(+i.value))));
      const pl = [n(a), n(b)];
      if (pl[0] == null && pl[1] == null) delete palp[li.dataset.cpSim]; else palp[li.dataset.cpSim] = pl;
      simGravar(id, palp);
      corpo.querySelector("[data-cp-sim-res]").innerHTML = simResultado(id, D, palp);
    });
    corpo.addEventListener("click", (e) => {
      const bt = e.target.closest("[data-cp-bora-escolhe]");
      if (!bt || !window.ESCOLHE_CLUBE) return;
      const lado = bt.dataset.cpBoraEscolhe, par = estado.bora[id], cl = boraClubes(D);
      const itens = [...cl].map(([b, t]) => ({ id: b, nome: boraNome(t), sub: b.startsWith("e") ? `último jogo x ${window.ESCALACOES_COMP.times[t.id].vs}` : "elenco completo da Série A", grupo: C[id].nome, escudo: escudo(t, 30), busca: `${boraNome(t)} ${t.abrev || ""}` }));
      ESCOLHE_CLUBE.abre({ titulo: lado === "a" ? "Clube mandante" : "Clube visitante", itens, atual: par[lado], desativado: (x) => x === par[lado === "a" ? "b" : "a"],
        aoEscolher: (x) => { par[lado] = x; pinta(); } });
    });
  }
  const titulo = (id, aba, extra) => {
    if (id === "estaduais") return "Estaduais — Entre Linhas";
    if (id === "mundo") return "Jogos de hoje pelo mundo — Entre Linhas";
    const c = C[id];
    if (!c) return "Competição — Entre Linhas";
    const D = dadosDe(id), t = aba === "clube" && D ? D.geral.find((r) => r.id === decodeURIComponent(extra || "")) : null;
    const j = aba === "jogo" && D ? D.jogos.find((x) => String(x.id) === decodeURIComponent(extra || "")) : null;
    if (j) return `${j.casa.abrev || j.casa.nome} x ${j.fora.abrev || j.fora.nome} · ${c.nome} — Entre Linhas`;
    return `${t ? `${t.nome} na ` : ""}${c.longo} — Entre Linhas`;
  };

  /* as outras séries chegam antes do toque: baixadas com a página parada (e na hora em que o dedo ou o mouse encosta no
     link), para a troca já entrar com o conteúdo pronto */
  const economia = () => navigator.connection?.saveData;
  const antes = (e) => { const a = e.target instanceof Element && e.target.closest("a[href^='#/copa/']"), id = a && a.getAttribute("href").split("/")[2]; if (C[id]) carrega(id); };
  document.addEventListener("pointerdown", antes, { passive: true });
  document.addEventListener("mouseover", (e) => { if (!economia()) antes(e); }, { passive: true });
  addEventListener("load", () => setTimeout(async () => {
    if (economia()) return;
    for (const id of SERIES) { await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 4000 }) : setTimeout(r, 400))); await carrega(id).catch(() => {}); }
  }, 1500), { once: true });
  /* tabela e estatísticas do clube de uma liga de fora, para a página completa de clube (js/app.js) */
  function tabelaClube(lid, tid) {
    const D = dadosDe(lid);
    if (!D) return "";
    const g = D.grupos.find((x) => x.linhas.some((r) => r.id === tid)) || { linhas: D.geral, zonas: D.zonas }, z = g.zonas ? g : D;
    const sid = window.LIGAS_DADOS?.clubes?.ids?.[tid];
    const html = tabela(lid, g.linhas, zonaLiga(z)).replace(new RegExp(`<tr (style="[^"]*")>(?=(?:(?!</tr>)[^])*?/clube/${sid || tid}")`), '<tr class="eu" $1>');
    return `<div class="card-h">${esc(g.nome && g.nome !== "Classificação" ? g.nome : "Classificação")} <small>${esc(C[lid].nome)} ${temporada(D)}</small></div>${html}${legendaLiga(z)}`;
  }
  function estatisticasClube(lid, tid) {
    const D = dadosDe(lid), r = D?.geral.find((x) => x.id === tid);
    return r && window.CLUBE_LIGA ? CLUBE_LIGA.corpo(H, lid, D, r, "estatisticas") : "";
  }
  window.COPA = { C, ESTADUAIS, SERIES, page, mount, tabela: paginaTabela, seletorTabela, ALVO_TABELA, tabelaClube, estatisticasClube, barra, faixa, tema, intro, familia, titulo, carrega, emblema, clubesDe, fonteClubes };
})();
