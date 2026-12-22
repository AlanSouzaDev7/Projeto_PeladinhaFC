/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura d2236e87a2 · Entre Linhas */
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
  const DE = { brasil: "do Brasil", inglaterra: "da Inglaterra", espanha: "da Espanha", italia: "da Itália", alemanha: "da Alemanha", franca: "da França", portugal: "de Portugal", "arabia-saudita": "da Arábia Saudita", "estados-unidos": "dos Estados Unidos", europa: "da Europa", argentina: "da Argentina" };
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
  // número de cada liga na ESPN (o placar do dia de todas vem numa consulta só, separado por este número)
  const NUM = { "premier-league": "700", championship: "3914", laliga: "740", "laliga-2": "3921", "serie-a-italia": "730", "serie-b-italia": "3931", bundesliga: "720", "bundesliga-2": "3927",
    "ligue-1": "710", "ligue-2": "3926", "liga-portugal": "715", "saudi-pro-league": "21231", mls: "770", "usl-championship": "4002", "liga-argentina": "745", "primera-nacional": "3903" };
  const ligas = LG.ativas().filter((l) => l.pais !== "brasil" && l.espn);
  const paisDe = (l) => LG.PAISES.find((p) => p.id === l.pais);
  const C = {}, porLg = {};
  for (const l of ligas) {
    const j = JEITO[l.id] || { cores: ["#3b82f6", "#0b1730", "#ffffff"] }, d = ligas.filter((x) => x.pais === l.pais);
    C[l.id] = { nome: l.nome, longo: l.nome, lema: `${l.divisao}ª divisão ${DE[l.pais]}`, cores: j.cores, tipo: "liga", mundo: true, lg: l.espn, mapa: l.mapa, pais: l.pais, paisNome: paisDe(l).nome, divisao: l.divisao,
      como: j.como || null, desempate: j.desempate, irmas: d.map((x) => [x.id, x.nome]) };
    porLg[l.espn] = l.id;
  }
  /* ---------- copas e torneios de cada país, e os continentais ----------
     Os dados vêm de server/ligas_mundo.py (COPAS), no mesmo formato das copas do Brasil: fases, grupos, chaveamento.
     Uma copa só aparece se o país dela tem liga ligada no site; as da UEFA (e o Intercontinental) ficam em "Europa", com
     qualquer liga europeia ligada; as da Concacaf ficam com os Estados Unidos. [nome, país no site, tipo, código da ESPN,
     número da competição na ESPN (para o placar do dia de todas numa consulta só), cores, lema] */
  const COPAS = {
    "fa-cup": ["FA Cup", "inglaterra", "mata", "eng.fa", "3918", ["#c8102e", "#2a0610", "#f2d27a"], "A copa mais antiga do mundo"],
    "copa-da-liga-inglesa": ["Copa da Liga Inglesa", "inglaterra", "mata", "eng.league_cup", "3920", ["#0f6b47", "#03221a", "#9df0c2"], "Os 92 clubes profissionais da Inglaterra"],
    "efl-trophy": ["EFL Trophy", "inglaterra", "copa", "eng.trophy", "18481", ["#6c3bb8", "#1d0b36", "#d8c2ff"], "A copa das 3ª e 4ª divisões"],
    "community-shield": ["Community Shield", "inglaterra", "mata", "eng.charity", "5329", ["#1f4fa3", "#0a1a3a", "#e9eef7"], "Campeão inglês x campeão da FA Cup"],
    "copa-do-rei": ["Copa do Rei", "espanha", "mata", "esp.copa_del_rey", "3951", ["#b5121b", "#300508", "#f6c945"], "A copa da Espanha"],
    "supercopa-da-espanha": ["Supercopa da Espanha", "espanha", "mata", "esp.super_cup", "8102", ["#e0a823", "#3a2604", "#fff3c4"], "Os campeões da temporada, em quadrangular"],
    "copa-da-italia": ["Copa da Itália", "italia", "mata", "ita.coppa_italia", "3956", ["#0b6e3c", "#032313", "#ffffff"], "A copa da Itália"],
    "supercopa-italiana": ["Supercopa Italiana", "italia", "mata", "ita.super_cup", "8103", ["#2848a8", "#0a1538", "#e8ecf8"], "Os campeões da temporada"],
    "copa-da-alemanha": ["Copa da Alemanha", "alemanha", "mata", "ger.dfb_pokal", "3954", ["#a8131f", "#2c0408", "#f5d76e"], "A copa da Alemanha, final em Berlim"],
    "supercopa-da-alemanha": ["Supercopa da Alemanha", "alemanha", "mata", "ger.super_cup", "8101", ["#30343c", "#0f1114", "#ffce00"], "Campeão alemão x campeão da copa"],
    "playoff-bundesliga": ["Playoff da Bundesliga", "alemanha", "mata", "ger.playoff.relegation", "8304", ["#7c2a30", "#22090b", "#ffd2d6"], "16º da Bundesliga x 3º da 2. Bundesliga"],
    "playoff-2-bundesliga": ["Playoff da 2. Bundesliga", "alemanha", "mata", "ger.2.promotion.relegation", "19871", ["#6a3a2a", "#1e0f0a", "#ffd9c4"], "16º da 2. Bundesliga x 3º da 3. Liga"],
    "copa-da-franca": ["Copa da França", "franca", "mata", "fra.coupe_de_france", "3952", ["#1d3f9e", "#081436", "#ff5a5f"], "A copa aberta a clubes amadores de toda a França"],
    "supercopa-da-franca": ["Supercopa da França", "franca", "mata", "fra.super_cup", "8357", ["#2b5bd7", "#0b1a44", "#ffffff"], "Campeão francês x campeão da copa"],
    "playoff-ligue-1": ["Playoff da Ligue 1", "franca", "mata", "fra.1.promotion.relegation", "20159", ["#3a4fb0", "#0e1438", "#cfd8ff"], "A vaga na elite francesa"],
    "taca-de-portugal": ["Taça de Portugal", "portugal", "mata", "por.taca.portugal", "20922", ["#c8102e", "#320610", "#2fa55b"], "A copa de Portugal, final no Jamor"],
    "playoff-liga-portugal": ["Playoff da Liga Portugal", "portugal", "mata", "por.1.promotion.relegation", "20186", ["#13704a", "#04231a", "#ffd34d"], "A vaga na Liga Portugal"],
    "copa-do-rei-saudita": ["Copa do Rei Saudita", "arabia-saudita", "mata", "ksa.kings.cup", "22057", ["#0b6b44", "#032116", "#e9d9a6"], "A copa da Arábia Saudita"],
    "us-open-cup": ["US Open Cup", "estados-unidos", "mata", "usa.open", "5337", ["#b3202b", "#0c1a38", "#ffffff"], "A copa aberta dos Estados Unidos, desde 1914"],
    "leagues-cup": ["Leagues Cup", "estados-unidos", "copa", "concacaf.leagues.cup", "19425", ["#1b2b6b", "#070d26", "#21c4a5"], "MLS x Liga MX"],
    "concacaf-champions-cup": ["Concacaf Champions Cup", "estados-unidos", "mata", "concacaf.champions", "5699", ["#0d3b66", "#041526", "#f4d35e"], "Os campeões da América do Norte, Central e Caribe"],
    "copa-argentina": ["Copa Argentina", "argentina", "mata", "arg.copa", "8107", ["#3f8fd2", "#0b2440", "#ffffff"], "Clubes de todas as divisões, em jogo único"],
    "supercopa-argentina": ["Supercopa Argentina", "argentina", "mata", "arg.supercopa", "8346", ["#2a6aa8", "#0a1f36", "#f5c542"], "Campeão da liga x campeão da Copa Argentina"],
    "trofeu-dos-campeoes": ["Troféu dos Campeões", "argentina", "mata", "arg.trofeo_de_la_campeones", "19705", ["#5a8fc7", "#0f2438", "#ffe08a"], "Os campeões do ano argentino"],
    "supercopa-internacional": ["Supercopa Internacional", "argentina", "mata", "arg.supercopa.internacional", "23348", ["#4778b8", "#0e2036", "#d7e6ff"], "Campeão do ano x campeão do Troféu dos Campeões"],
    "champions-league": ["Champions League", "europa", "copa", "uefa.champions", "775", ["#13235e", "#050a22", "#8fb8ff"], "A elite da Europa"],
    "europa-league": ["Europa League", "europa", "copa", "uefa.europa", "776", ["#d9661f", "#2b1206", "#ffd1a8"], "A segunda copa da Europa"],
    "conference-league": ["Conference League", "europa", "copa", "uefa.europa.conf", "20296", ["#0f9d58", "#032a17", "#b9f5d4"], "A terceira copa da Europa"],
    "supercopa-da-uefa": ["Supercopa da UEFA", "europa", "mata", "uefa.super_cup", "5462", ["#1f3c88", "#081333", "#e3c565"], "Campeão da Champions x campeão da Europa League"],
    "pre-champions": ["Qualificatória da Champions", "europa", "mata", "uefa.champions_qual", "19874", ["#2a3a78", "#0a1030", "#bcd0ff"], "O caminho até a fase de liga"],
    "pre-europa-league": ["Qualificatória da Europa League", "europa", "mata", "uefa.europa_qual", "19887", ["#b0571f", "#2a1206", "#ffd9bd"], "O caminho até a fase de liga"],
    "pre-conference": ["Qualificatória da Conference", "europa", "mata", "uefa.europa.conf_qual", "20221", ["#18834e", "#052616", "#c6f2da"], "O caminho até a fase de liga"],
    "intercontinental-fifa": ["Copa Intercontinental", "europa", "mata", "fifa.intercontinental_cup", "22902", ["#8a6a1f", "#241a05", "#f7e3a1"], "Os campeões dos continentes"],
  };
  const EUROPA = ["inglaterra", "espanha", "italia", "alemanha", "franca", "portugal"];
  const paisesLigados = new Set(ligas.map((l) => l.pais));
  const nomePais = (p) => (p === "europa" ? "Europa" : LG.PAISES.find((x) => x.id === p)?.nome || p);
  for (const [id, [nome, pais, tipo, lg, num, cores, lema]] of Object.entries(COPAS)) {
    if (pais === "europa" ? !EUROPA.some((p) => paisesLigados.has(p)) : !paisesLigados.has(pais)) continue;
    const d = ligas.filter((x) => (pais === "europa" ? EUROPA.includes(x.pais) : x.pais === pais));
    C[id] = { nome, longo: nome, lema, cores, tipo, mundo: true, copa: true, lg, num, pais, paisNome: nomePais(pais), irmas: pais === "europa" ? [] : d.map((x) => [x.id, x.nome]),
      ligasDoPais: d.map((x) => x.id) };
    porLg[lg] = id;
  }
  for (const l of ligas) C[l.id].num = NUM[l.id];
  const copasDe = (pais) => Object.keys(C).filter((k) => C[k].copa && C[k].pais === pais);
  const tem = (id) => !!C[id];
  const ids = Object.keys(C).filter((k) => !C[k].copa); // só as ligas (lista lateral, escalações, prancheta)
  const copas = Object.keys(C).filter((k) => C[k].copa);
  const todos = Object.keys(C);
  const porNum = Object.fromEntries(todos.filter((k) => C[k].num).map((k) => [C[k].num, k]));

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
    europa: f([0, 0, 48, 48, "#123a9c"]) + Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `<circle cx="${(24 + 13 * Math.cos(a)).toFixed(1)}" cy="${(24 + 13 * Math.sin(a)).toFixed(1)}" r="2.2" fill="#ffd400"/>`; }).join(""),
    mundo: '<circle cx="24" cy="24" r="24" fill="#12233f"/><path d="M2 24h44M24 2c-16 14-16 30 0 44M24 2c16 14 16 30 0 44M6 12c10 6 26 6 36 0M6 36c10-6 26-6 36 0" fill="none" stroke="#8fd0ff" stroke-width="2.4"/>',
  };
  let nb = 0;
  /* bandeiras oficiais (assets/bandeiras, do pacote flag-icons, licença MIT): o desenho real de cada país, recortado em
     círculo; sem arquivo (o "Ao vivo", o mundo), fica o desenho do site */
  const ARQ_BAND = { brasil: "svg", inglaterra: "svg", espanha: "webp", italia: "svg", alemanha: "svg", franca: "svg", portugal: "svg", "arabia-saudita": "svg", "estados-unidos": "svg", argentina: "svg", europa: "svg" };
  const desenhoBand = (pais) => (ARQ_BAND[pais] ? `<image href="assets/bandeiras/${pais}.${ARQ_BAND[pais]}" width="48" height="48" preserveAspectRatio="xMidYMid slice"/>` : BAND[pais] || BAND.mundo);
  function bandeira(pais, n = 24) {
    const k = `bd${++nb}`;
    return `<svg class="cp-emb mu-bd" width="${n}" height="${n}" viewBox="0 0 48 48" aria-hidden="true"><clipPath id="${k}"><circle cx="24" cy="24" r="23.5"/></clipPath><g clip-path="url(#${k})">${desenhoBand(pais)}</g><circle cx="24" cy="24" r="23" fill="none" stroke="currentColor" stroke-opacity=".28" stroke-width="2"/></svg>`;
  }
  /* copa: uma taça desenhada pelo site nas cores da competição, com a bandeira do país (ou da Europa) no pé. Supercopa
     de jogo único leva um escudo em vez da taça; playoff, duas setas (sobe e desce). Nenhum logotipo oficial. */
  function emblemaCopa(id, n = 24) {
    const c = C[id], [a, b, e] = c.cores, k = `cc${++nb}`;
    const forma = /^playoff/.test(id) ? `<path d="M17 30V15l-5 5M17 15l5 5M31 18v15l-5-5M31 33l5-5" fill="none" stroke="${e}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`
      : /super|shield|trofeu|intercontinental/.test(id) ? `<path d="M24 9 35 13v8c0 7-4.6 11.5-11 14-6.4-2.5-11-7-11-14v-8z" fill="${e}"/><path d="M24 14v16" stroke="${a}" stroke-width="2.2" opacity=".55"/>`
      : `<path d="M16 10h16l-1 9c-.6 5.3-3.4 8.6-7 8.6s-6.4-3.3-7-8.6z" fill="${e}"/><path d="M16 12.5c-4 0-5.6 2-5.2 4.6.4 3 3.4 4.6 6.6 4.8M32 12.5c4 0 5.6 2 5.2 4.6-.4 3-3.4 4.6-6.6 4.8" fill="none" stroke="${e}" stroke-width="2.2"/><path d="M22 27.5h4v4.5h-4zM18 32h12l1.5 4h-15z" fill="${e}"/>`;
    return `<svg class="cp-emb mu-bd mu-copa" width="${n}" height="${n}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23.5" fill="${a}"/><circle cx="24" cy="24" r="23.5" fill="url(#${k}g)"/>`
      + `<defs><radialGradient id="${k}g" cx=".3" cy=".25" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="${b}" stop-opacity=".55"/></radialGradient><clipPath id="${k}"><circle cx="36.5" cy="37.5" r="8"/></clipPath></defs>`
      + `${forma}<g clip-path="url(#${k})"><g transform="translate(28.5 29.5) scale(.3333)">${desenhoBand(c.pais)}</g></g><circle cx="36.5" cy="37.5" r="8" fill="none" stroke="#fff" stroke-width="1.4"/><circle cx="24" cy="24" r="23" fill="none" stroke="rgb(255 255 255 / .35)"/></svg>`;
  }
  // com a taça modelada (js/tacas.js), a competição aparece pela taça dela; sem, pelo desenho da copa ou pela bandeira
  const emblema = (id, n) => (C[id] && window.TACAS?.tem(id) ? TACAS.img(id, n) : C[id]?.copa ? emblemaCopa(id, n) : bandeira(C[id]?.pais || id, n));

  /* ---------- trilho de países: no mesmo lugar em todo campeonato ---------- */
  // alvo: para onde cada país leva (por padrão, a página da competição; na aba Tabela, a tabela dela e sem "Ao vivo")
  function trilho(ativo, alvo = null) {
    if (!ligas.length) return "";
    const pais = ativo === "mundo" ? "mundo" : C[ativo]?.pais || "brasil", vai = alvo || ((x) => (x === "brasileirao" ? "#/" : `#/copa/${x}`));
    const item = (id, nome, href) => `<a class="mu-p${id === pais ? " on" : ""}" href="${href}"${id === pais ? ' aria-current="true"' : ""}>${bandeira(id, 22)}<span>${esc(nome)}</span></a>`;
    const deFora = LG.PAISES.filter((p) => p.id !== "brasil" && ligas.some((l) => l.pais === p.id));
    const europa = C["champions-league"] ? item("europa", "Europa", vai("champions-league")) : "";
    return `<nav class="mu-trilho" aria-label="${alvo ? "Tabela de outro país" : "Trocar de campeonato"}">${alvo ? "" : item("mundo", "Ao vivo", "#/copa/mundo")}${item("brasil", "Brasil", vai("brasileirao"))}${europa}${deFora.map((p) => item(p.id, CURTO[p.id] || p.nome, vai(ligas.find((l) => l.pais === p.id).id))).join("")}</nav>`;
  }
  // divisões do país, dentro da faixa da competição (como as Séries A, B, C e D do Brasileirão)
  // divisões do país e as copas dele, dentro da faixa da competição (como as Séries A, B, C e D do Brasileirão)
  const pilula = (id, x, nome) => `<a href="#/copa/${x}" class="${x === id ? "on" : ""}"${x === id ? ' aria-current="page"' : ""}>${esc(nome)}</a>`;
  const divisoes = (id) => {
    const c = C[id], copas = copasDe(c.pais);
    return (c.irmas.length > 1 || (c.copa && c.irmas.length) ? `<nav class="cpx-series mu-div" aria-label="Divisões ${esc(DE[c.pais] || "")}">${c.irmas.map(([x, nome]) => pilula(id, x, nome)).join("")}</nav>` : "")
      + (copas.length ? `<nav class="cpx-series mu-div mu-copas" aria-label="Copas e torneios ${esc(DE[c.pais] || "")}">${copas.map((x) => pilula(id, x, C[x].nome)).join("")}</nav>` : "");
  };

  /* ---------- campeonato de entrada ---------- */
  const CHAVE = "placar:liga-inicial";
  const inicial = () => { try { const v = localStorage.getItem(CHAVE); return tem(v) ? v : null; } catch { return null; } };
  const botaoInicial = (id) => { const on = inicial() === id; return `<button type="button" class="mu-ini" data-mu-inicial="${id}" aria-pressed="${on}" title="Quando você abrir o site, ele já começa neste campeonato">${on ? `${GFX.icone("estrela", 13)} O site abre aqui` : `${GFX.icone("estrela-vazia", 13)} Abrir o site aqui`}</button>`; };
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
  const jogoDoPlacar = (ev) => {
    const c = ev.competitions[0], tp = c.status?.type || {};
    const lado = (q) => { const x = c.competitors.find((y) => y.homeAway === q), g = x.score?.value ?? x.score; return { id: String(x.team.id), nome: nomes?.[x.team.id] || x.team.displayName, logo: x.team.logo, gols: tp.state === "pre" || g === "" || g == null ? null : +g }; };
    const t = new Date(Date.parse(ev.date) - 3 * 3600e3).toISOString();
    return { id: ev.id, data: t.slice(0, 10), hora: c.timeValid === false ? null : t.slice(11, 16), estado: tp.state === "post" && tp.completed === false ? "pre" : tp.state, relogio: tp.name === "STATUS_HALFTIME" ? "intervalo" : c.status?.displayClock || "", casa: lado("home"), fora: lado("away") };
  };
  const espn = async (cam) => {
    if (!nomes) nomes = (await window.DADOS.carrega("ligas/clubes").catch(() => null))?.nomes || {};
    const r = await fetch(`https://site.web.api.espn.com/apis/site/v2/sports/soccer/${cam}`, { cache: "no-store" });
    if (!r.ok) throw new Error(`ESPN ${r.status}`);
    return (await window.SEG.json(r)).events || [];
  };
  async function placarDoDia(lg) { return (await espn(`${lg}/scoreboard?dates=${diaEspn()}`)).map(jogoDoPlacar); }
  /* todas as ligas e copas do site numa consulta só: o placar "de todo o futebol" da ESPN traz o número da competição em
     cada jogo (uid "...~l:700~..."). Antes eram 16 consultas por rodada da página, e com as copas seriam quase 50. */
  async function placarDeTodos() {
    const out = Object.fromEntries(todos.map((k) => [k, []]));
    for (const ev of await espn(`all/scoreboard?dates=${diaEspn()}&limit=1000`)) {
      const k = porNum[/~l:(\d+)/.exec(ev.uid || "")?.[1]];
      if (k) out[k].push(jogoDoPlacar(ev));
    }
    return out;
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
    const prontos = todos.filter((id) => estado[id]), falta = todos.length - prontos.length;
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
    // uma consulta para tudo; se ela falhar, liga por liga (4 por vez), como era antes
    const le = async (id) => { try { estado[id] = (await placarDoDia(C[id].lg)).filter((j) => j.data === hojeBR() || j.estado === "in"); } catch { estado[id] = estado[id] || []; } };
    const lote = async (l) => { for (let i = 0; i < l.length && el.isConnected; i += 4) { await Promise.all(l.slice(i, i + 4).map(le)); pinta(); } };
    const tudo = async () => {
      try {
        const r = await placarDeTodos();
        for (const id of todos) estado[id] = r[id].filter((j) => j.data === hojeBR() || j.estado === "in");
        pinta();
      } catch { await lote(ids); for (const id of copas) estado[id] = estado[id] || []; pinta(); }
    };
    clearInterval(relogio);
    await tudo();
    if (!el.isConnected) return;
    relogio = setInterval(() => {
      if (!el.isConnected) return clearInterval(relogio);
      if (document.hidden) return;
      if (hojeBR() !== dia) return tudo();
      // só quando há jogo rolando ou para começar em até 10 minutos
      const ja = new Date(Date.now() - 3 * 3600e3 + 10 * 60e3).toISOString().slice(11, 16);
      if (todos.some((id) => (estado[id] || []).some((j) => j.estado === "in" || (j.estado === "pre" && j.hora && j.hora <= ja)))) tudo();
    }, 20000);
  }

  /* ---------- escalações do último jogo (Escalação do clube e Bora pro jogo) ----------
     entram junto das outras competições em ESCALACOES_COMP, que é onde a prancheta procura */
  const postas = new Map();
  function escalacoes(id) {
    if (!tem(id)) return Promise.resolve(false);
    // copa: os times dela jogam as ligas do país (ou, nas da Europa, as ligas europeias do site)
    if (C[id].copa) return Promise.all(C[id].ligasDoPais.map((l) => escalacoes(l).catch(() => false))).then((r) => r.some(Boolean));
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
  window.MUNDO = Object.freeze({ C, porLg, ids, copas, todos, copasDe, tem, emblema, bandeira, trilho, divisoes, botaoInicial, inicial, como, diaEspn, hojeBR, pagina, monta, clube, escalacoes, acheTimes });
})();
