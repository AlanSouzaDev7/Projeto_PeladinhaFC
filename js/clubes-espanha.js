/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura db265d6334 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — Espanha: cadastro, bordão e placar do GOL! de cada clube da LaLiga
   Mesmo contrato dos clubes do Brasil e da Inglaterra (docs/identidade-clube.md). Os símbolos são desenhos próprios,
   tirados da história do clube e da cidade, sem copiar o escudo. Fatos e fontes: dados/identidades/laliga.json.
   Cenas de abertura: js/hero-scenes-espanha.js. Clube ainda não aprovado pelo dono só aparece na prévia.
   ========================================================================== */
(() => {
  "use strict";
  const ESPN = (id) => `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png`;
  // id, nome, sigla, nome curto, cidade, fundação, estádio, apelido, cores, camisa, id na ESPN, rival, maior vitória (null: sem número confiável)
  const L = [
    ["barcelona", "Barcelona", "BAR", "Barcelona", "Barcelona", 1899, "Spotify Camp Nou", "Blaugrana", ["#a50044", "#004d98", "#edbb00"], "vstripes", 83, "real-madrid", null],
    ["real-madrid", "Real Madrid", "RMA", "Real Madrid", "Madri", 1902, "Santiago Bernabéu", "Merengues", ["#ffffff", "#00529f", "#febe10"], "solid", 86, "barcelona", [11, 1, "Barcelona", "1943"]],
    ["atletico-de-madrid", "Atlético de Madrid", "ATM", "Atlético", "Madri", 1903, "Metropolitano", "Colchoneros", ["#cb3524", "#ffffff", "#272e61"], "vstripes", 1068, "real-madrid", null],
    ["betis", "Betis", "BET", "Betis", "Sevilha", 1907, "Estadio La Cartuja", "Verdiblancos", ["#00954c", "#ffffff", "#ffcc00"], "vstripes", 244, "sevilla", [7, 0, "Zaragoza", "1959"]],
    ["sevilla", "Sevilla", "SEV", "Sevilla", "Sevilha", 1890, "Ramón Sánchez-Pizjuán", "Nervionenses", ["#ffffff", "#d71920", "#111111"], "solid", 243, "betis", null],
    ["villarreal", "Villarreal", "VLR", "Villarreal", "Vila-real", 1923, "Estadio de la Cerámica", "Submarino Amarelo", ["#ffe114", "#005187", "#ffffff"], "solid", 102, "valencia", null],
    ["real-sociedad", "Real Sociedad", "RSO", "Real Sociedad", "San Sebastián", 1909, "Anoeta", "Txuri-Urdin", ["#0067b1", "#ffffff", "#ffd100"], "vstripes", 89, "athletic-bilbao", null],
    ["athletic-bilbao", "Athletic Bilbao", "ATH", "Athletic", "Bilbau", 1898, "San Mamés", "Leões", ["#ee2523", "#ffffff", "#111111"], "vstripes", 93, "real-sociedad", [12, 1, "Barcelona", "1931"]],
    ["alaves", "Alavés", "ALA", "Alavés", "Vitoria-Gasteiz", 1921, "Mendizorroza", "Babazorros", ["#0761af", "#ffffff", "#111111"], "vstripes", 96, "athletic-bilbao", null],
    ["espanyol", "Espanyol", "ESY", "Espanyol", "Barcelona", 1900, "RCDE Stadium", "Periquitos", ["#007fc8", "#ffffff", "#e8212b"], "vstripes", 88, "barcelona", null],
    ["rayo-vallecano", "Rayo Vallecano", "RAY", "Rayo", "Madri", 1924, "Estadio de Vallecas", "Franjirrojos", ["#e53027", "#ffffff", "#111111"], "sash", 101, "getafe", [10, 0, "Constel·lació Esportiva", "2000"]],
    ["racing-de-santander", "Racing de Santander", "RAC", "Racing", "Santander", 1913, "El Sardinero", "Racinguistas", ["#00a94f", "#ffffff", "#111111"], "solid", 87, "athletic-bilbao", [9, 0, "Alavés", "1933"]],
    ["deportivo-la-coruna", "Deportivo La Coruña", "DEP", "Deportivo", "Corunha", 1906, "Riazor", "Herculinos", ["#1b5faa", "#ffffff", "#111111"], "vstripes", 90, "celta-de-vigo", null],
    ["osasuna", "Osasuna", "OSA", "Osasuna", "Pamplona", 1920, "El Sadar", "Rojillos", ["#d91a21", "#0a346f", "#ffffff"], "solid", 97, "real-sociedad", [6, 0, "Betis", "1937"]],
    ["valencia", "Valencia", "VCF", "Valencia", "Valência", 1919, "Mestalla", "Ches", ["#ffffff", "#111111", "#ee3524"], "solid", 94, "levante", [8, 0, "Sporting de Gijón", "1953"]],
    ["getafe", "Getafe", "GET", "Getafe", "Getafe", 1983, "Coliseum", "Azulones", ["#005999", "#ffffff", "#c8102e"], "solid", 2922, "rayo-vallecano", [9, 1, "Atlético Arona", "1986"]],
    ["celta-de-vigo", "Celta de Vigo", "CEL", "Celta", "Vigo", 1923, "Balaídos", "Celestes", ["#8ac3ee", "#ffffff", "#e5254e"], "solid", 85, "deportivo-la-coruna", [10, 1, "Gimnàstic", "1949"]],
    ["levante", "Levante", "LEV", "Levante", "Valência", 1909, "Ciutat de València", "Granotes", ["#b4053f", "#004d98", "#ffffff"], "vstripes", 1538, "valencia", [6, 0, "Ciudad de Murcia", "2006"]],
    ["elche", "Elche", "ELC", "Elche", "Elche", 1923, "Martínez Valero", "Franjiverdes", ["#ffffff", "#05642c", "#111111"], "band", 3751, "hercules", [8, 1, "Sevilla", "1963"]],
    ["malaga", "Málaga", "MCF", "Málaga", "Málaga", 1948, "La Rosaleda", "Boquerones", ["#67a3dd", "#ffffff", "#111111"], "vstripes", 99, "granada", null],
  ];
  // só os aprovados pelo dono (dados/identidades/aprovacoes.json) aparecem no site; na prévia (galeria ligada), todos
  const APROVADOS = ["barcelona", "real-madrid", "atletico-de-madrid", "betis", "sevilla", "villarreal", "real-sociedad", "athletic-bilbao", "alaves", "espanyol", "rayo-vallecano",
    "racing-de-santander", "deportivo-la-coruna", "osasuna", "valencia", "getafe", "celta-de-vigo", "levante", "elche", "malaga"]; // aprovados pelo dono em 20/12/2026
  const mostra = (id) => !!window.PLACAR_CONFIG?.galeria || APROVADOS.includes(id);
  const CL = {};
  for (const [id, name, short, abbr, city, founded, stadium, nick, colors, kit, espn, rival, goleada] of L) {
    const c = { id, name, short, abbr, city, uf: "Espanha", pais: "Espanha", liga: "laliga", founded, stadium, nick, colors, kit, espn: String(espn), rival, goleada, extra: true, idol: null, nomes: [name] };
    Object.defineProperty(c, "logo", { enumerable: true, configurable: true, get: () => (window.PLACAR_CONFIG?.escudosOficiais === true ? ESPN(espn) : undefined) });
    CL[id] = Object.freeze(c);
  }
  if (window.CLUBES_EXTRA) for (const [id, c] of Object.entries(CL)) if (!window.CLUBES_EXTRA[id]) window.CLUBES_EXTRA[id] = c;
  window.CLUBES_ESPANHA = Object.freeze(CL);
  (window.IDENTIDADES_MAO = window.IDENTIDADES_MAO || {}).espanha = { nome: "Espanha", liga: "laliga", clubes: CL, mostra };

  /* ---------- bordão ---------- */
  const MOTTO = { barcelona: "Més que un club", "real-madrid": "Festa na Cibeles", "atletico-de-madrid": "Coração colchonero", betis: "Viva o Betis, mesmo perdendo", sevilla: "Sete vezes Europa",
    villarreal: "Submarino à vista!", "real-sociedad": "Ondas da Concha", "athletic-bilbao": "Os leões de San Mamés", alaves: "Glorioso de Vitoria", espanyol: "Voa, periquito!",
    "rayo-vallecano": "Raio de Vallecas", "racing-de-santander": "Vento do Cantábrico", "deportivo-la-coruna": "Luz da Torre de Hércules", osasuna: "Lenço vermelho de Pamplona",
    valencia: "Fogo das Fallas", getafe: "Decola, Getafe!", "celta-de-vigo": "Céu azul da ria de Vigo", levante: "Salto das granotes", elche: "Sombra do palmeiral", malaga: "Boquerones do Mediterrâneo" };
  for (const [id, m] of Object.entries(MOTTO)) if (mostra(id)) window.SCENES?.registraMotto?.(id, m);

  /* ---------- placar do GOL! ---------- */
  const G = window.GOALBUG;
  if (!G?.registra) return;
  const { diag } = G.pecas;
  const fila = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  const GOL = {
    // cacos de cerâmica do trencadís de Gaudí, montando um mosaico
    barcelona: { pal: ["#004d98", "#fff", "#a50044", "#fff"],
      sym: `<path d="M-20 -6 L-8 -18 L0 -8 Z" fill="#edbb00"/><path d="M0 -8 L12 -20 L20 -4 Z" fill="#fff"/><path d="M-20 -6 L0 -8 L-6 8 Z" fill="#fff"/><path d="M0 -8 L20 -4 L8 12 Z" fill="#edbb00"/><path d="M-6 8 L8 12 L0 22 L-16 14 Z" fill="#fff"/>`,
      deco: () => fila(9, (i) => `<path class="dk" style="--k:${i % 5}" d="M${206 + (i % 5) * 34} ${i > 4 ? 66 : 30} l14 -10 l12 14 l-10 14 Z" fill="${i % 2 ? "#edbb00" : "#fff"}"/>`) },
    // o jato d'água da fonte de Cibeles, onde Madri festeja
    "real-madrid": { pal: ["#00529f", "#fff", "#fff", "#00529f"],
      sym: `<path d="M0 20 V-6" stroke="#00529f" stroke-width="3.4"/><path d="M0 -6 Q-12 -22 -18 -6 M0 -6 Q12 -22 18 -6 M0 -6 Q-4 -24 0 -24 Q4 -24 0 -6" stroke="#00529f" stroke-width="2.6" fill="none"/><path d="M-16 20 H16 L12 14 H-12 Z" fill="#febe10"/>`,
      deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${214 + i * 36} 86 Q${206 + i * 36} 40 ${222 + i * 36} 18" stroke="#00529f" stroke-width="4" fill="none" opacity=".8"/>`) },
    // o rolo de tecido listrado dos colchões (Colchoneros)
    "atletico-de-madrid": { pal: ["#272e61", "#fff", "#cb3524", "#fff"],
      sym: `<rect x="-18" y="-14" width="30" height="28" rx="3" fill="#fff"/>${[-12, -4, 4].map((x) => `<rect x="${x}" y="-14" width="4" height="28" fill="#cb3524"/>`).join("")}<circle cx="15" cy="0" r="8" fill="#fff"/><circle cx="15" cy="0" r="3" fill="#cb3524"/>`,
      deco: () => fila(6, (i) => `<rect class="dk" style="--k:${i % 5}" x="${206 + i * 28}" y="14" width="14" height="76" fill="#fff"/>`) },
    // a laranja das laranjeiras de Sevilha, à beira do Guadalquivir
    betis: { pal: ["#00954c", "#fff", "#fff", "#00954c"],
      sym: `<circle cx="0" cy="4" r="15" fill="#ff8c1a"/><path d="M0 -11 Q-2 -18 -8 -21 Q2 -21 4 -12" fill="#00954c"/><path d="M2 -11 Q10 -20 18 -16 Q10 -10 2 -11 Z" fill="#00954c"/>`,
      deco: () => fila(5, (i) => `<g class="dk" style="--k:${i}"><circle cx="${214 + i * 36}" cy="${58 - (i % 2) * 20}" r="9" fill="#ff8c1a"/><path d="M${214 + i * 36} ${49 - (i % 2) * 20} q6 -8 12 -6" stroke="#fff" stroke-width="3" fill="none"/></g>`) },
    // o Giraldillo, o cata-vento no alto da Giralda
    sevilla: { pal: ["#d71920", "#fff", "#fff", "#d71920"],
      sym: `<path d="M-3 22 V4 H3 V22 Z" fill="#d71920"/><path d="M-8 4 H8 L5 -2 H-5 Z" fill="#d71920"/><path d="M0 -2 V-14" stroke="#d71920" stroke-width="2.4"/><path d="M0 -14 L-12 -20 L-10 -12 Z" fill="#d71920"/><circle cx="0" cy="-17" r="3" fill="#d71920"/><path d="M0 -14 L14 -10 L2 -6 Z" fill="#d71920"/>`,
      deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M${210 + i * 44} 90 V${44 - i * 6} l12 -12 l12 12 V90 Z" fill="#fff"/>`) },
    // o periscópio do Submarino Amarelo
    villarreal: { pal: ["#005187", "#ffe114", "#ffe114", "#005187"],
      sym: `<ellipse cx="0" cy="8" rx="20" ry="8" fill="#005187"/><rect x="-6" y="-6" width="12" height="10" rx="2" fill="#005187"/><path d="M2 -6 V-18 H12" stroke="#005187" stroke-width="3" fill="none"/>${[-10, 0, 10].map((x) => `<circle cx="${x}" cy="8" r="2.4" fill="#ffe114"/>`).join("")}`,
      deco: () => fila(7, (i) => `<circle class="dk" style="--k:${i % 5}" cx="${210 + i * 26}" cy="${74 - (i % 3) * 18}" r="${4 + (i % 3) * 3}" fill="none" stroke="#ffe114" stroke-width="2.6"/>`) },
    // a concha, a baía de San Sebastián
    "real-sociedad": { pal: ["#0067b1", "#fff", "#fff", "#0067b1"],
      sym: `<path d="M0 18 L-19 -4 Q0 -24 19 -4 Z" fill="#0067b1"/>${[-12, -6, 0, 6, 12].map((x) => `<path d="M0 18 L${x} -10" stroke="#fff" stroke-width="1.6"/>`).join("")}<path d="M-6 18 H6 L4 22 H-4 Z" fill="#0067b1"/>`,
      deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M196 ${36 + i * 14} q22 -12 44 0 t44 0 t44 0 t44 0" stroke="#fff" stroke-width="3.4" fill="none"/>`) },
    // o arco iluminado de San Mamés, a Catedral
    "athletic-bilbao": { pal: ["#ee2523", "#fff", "#fff", "#ee2523"],
      sym: `<path d="M-22 18 Q0 -36 22 18" stroke="#ee2523" stroke-width="4.4" fill="none"/>${[-14, -7, 0, 7, 14].map((x) => `<path d="M${x} 18 V${Math.round(-12 + Math.abs(x) * 1.3)}" stroke="#ee2523" stroke-width="1.6"/>`).join("")}<path d="M-22 18 H22" stroke="#ee2523" stroke-width="3"/>`,
      deco: () => `<path class="dk" style="--k:0" d="M198 86 Q286 -20 374 86" stroke="#fff" stroke-width="5" fill="none"/>${fila(7, (i) => `<path class="dk" style="--k:${(i % 4) + 1}" d="M${222 + i * 22} 86 V${Math.round(30 + Math.abs(i - 3) * 12)}" stroke="#fff" stroke-width="2.4"/>`)}` },
    // a vagem de fava, dos babazorros de Álava
    alaves: { pal: ["#0761af", "#fff", "#fff", "#0761af"],
      sym: `<path d="M-20 10 Q-18 -14 14 -16 Q22 -14 18 -6 Q4 -2 -20 10 Z" fill="#3f8f3a"/>${[-10, -1, 8].map((x, i) => `<ellipse cx="${x}" cy="${-4 - i * 3}" rx="4.6" ry="3.4" fill="#0761af"/>`).join("")}`,
      deco: () => fila(6, (i) => `<ellipse class="dk" style="--k:${i % 5}" cx="${212 + i * 30}" cy="${54 + (i % 2 ? 14 : -10)}" rx="10" ry="7" fill="#fff"/>`) },
    // o periquito (Periquitos), dos jardins de Sarrià
    espanyol: { pal: ["#007fc8", "#fff", "#fff", "#007fc8"],
      sym: `<path d="M-14 16 Q-18 0 -6 -10 Q4 -18 12 -12 Q16 -8 12 -4 Q18 2 10 10 Q2 18 -14 16 Z" fill="#007fc8"/><path d="M12 -12 L20 -10 L13 -6" fill="#e8212b"/><circle cx="6" cy="-9" r="2" fill="#fff"/><path d="M-14 16 L-22 22 M-12 14 L-18 22" stroke="#007fc8" stroke-width="2.4"/>`,
      deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${208 + i * 36} ${60 - (i % 2) * 22} q10 -14 22 0 q-10 6 -22 0 Z" fill="#fff"/>`) },
    // o raio de Vallecas
    "rayo-vallecano": { pal: ["#111111", "#fff", "#fff", "#111111"],
      sym: `<path d="M6 -22 L-12 4 H-1 L-6 22 L14 -6 H3 Z" fill="#e53027"/>`,
      deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M${226 + i * 40} 10 L${208 + i * 40} 52 H${220 + i * 40} L${212 + i * 40} 90 L${238 + i * 40} 40 H${226 + i * 40} Z" fill="#e53027"/>`) },
    // o veleiro na baía de Santander
    "racing-de-santander": { pal: ["#00a94f", "#fff", "#fff", "#00a94f"],
      sym: `<path d="M-2 -22 V12 L-18 12 Z" fill="#00a94f"/><path d="M2 -18 V12 H16 Z" fill="#00a94f"/><path d="M-20 15 H20 L14 22 H-14 Z" fill="#111"/>`,
      deco: () => fila(4, (i) => `<g class="dk" style="--k:${i}"><path d="M${214 + i * 42} 78 V${44 - (i % 2) * 8} L${200 + i * 42} 78 Z" fill="#fff"/><path d="M${198 + i * 42} 82 H${232 + i * 42}" stroke="#fff" stroke-width="3"/></g>`) },
    // a Torre de Hércules, o farol romano da Corunha
    "deportivo-la-coruna": { pal: ["#1b5faa", "#fff", "#fff", "#1b5faa"],
      sym: `<path d="M-9 22 L-7 -10 H7 L9 22 Z" fill="#1b5faa"/><path d="M-5 -10 V-18 H5 V-10" fill="#1b5faa"/><path d="M-3 -18 L0 -24 L3 -18" fill="#1b5faa"/>${[-2, 6, 14].map((y) => `<rect x="-3" y="${y}" width="6" height="4" fill="#fff"/>`).join("")}`,
      deco: () => `${fila(3, (i) => `<path class="dk" style="--k:${i}" d="M286 30 L${376} ${14 + i * 22}" stroke="#fff" stroke-width="${6 - i * 1.6}" opacity=".8"/>`)}<path class="dk" style="--k:3" d="M276 90 L278 40 H294 L296 90 Z" fill="#fff"/>` },
    // o lenço vermelho de San Fermín, em Pamplona
    osasuna: { pal: ["#0a346f", "#fff", "#fff", "#d91a21"],
      sym: `<path d="M-20 -14 H20 L0 20 Z" fill="#d91a21"/><path d="M-8 -14 Q0 -6 8 -14" stroke="#fff" stroke-width="2" fill="none"/><circle cx="0" cy="-10" r="3.2" fill="#fff"/>`,
      deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${204 + i * 36} 30 h30 l-15 30 Z" fill="#d91a21"/>`) },
    // a chama das Fallas de Valência
    valencia: { pal: ["#111111", "#fff", "#fff", "#111111"],
      sym: `<path d="M0 22 Q-18 10 -10 -6 Q-6 2 -2 0 Q-6 -14 4 -24 Q4 -10 12 -6 Q20 8 0 22 Z" fill="#ee3524"/><path d="M0 18 Q-8 10 -2 2 Q2 8 6 4 Q10 12 0 18 Z" fill="#ffb02e"/>`,
      deco: () => fila(6, (i) => `<path class="dk" style="--k:${i % 5}" d="M${212 + i * 30} 88 Q${200 + i * 30} 60 ${214 + i * 30} ${40 + (i % 2) * 12} Q${226 + i * 30} 60 ${212 + i * 30} 88 Z" fill="${i % 2 ? "#ffb02e" : "#ee3524"}"/>`) },
    // o biplano do aeródromo de Getafe, o primeiro da Espanha
    getafe: { pal: ["#005999", "#fff", "#fff", "#005999"],
      sym: `<path d="M-20 -8 H20 M-20 8 H20" stroke="#005999" stroke-width="3.4"/><path d="M-12 -8 V8 M12 -8 V8" stroke="#005999" stroke-width="1.6"/><ellipse cx="0" cy="0" rx="14" ry="4" fill="#005999"/><path d="M14 -6 V6" stroke="#c8102e" stroke-width="2.6"/><path d="M-14 0 L-20 -6 V4 Z" fill="#005999"/>`,
      deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M200 ${30 + i * 16} H${372 - i * 30}" stroke="#fff" stroke-width="2.4" stroke-dasharray="10 8"/>`) },
    // o trisquel, o desenho celta de três pernas
    "celta-de-vigo": { pal: ["#e5254e", "#fff", "#8ac3ee", "#111111"],
      sym: `${[0, 120, 240].map((a) => `<path d="M0 0 Q12 -2 12 -12 Q12 -20 4 -20" stroke="#111" stroke-width="3.4" fill="none" transform="rotate(${a})"/>`).join("")}<circle r="3" fill="#111"/>`,
      deco: () => fila(5, (i) => `<g class="dk" style="--k:${i}" transform="translate(${214 + i * 36} ${50 + (i % 2) * 14})">${[0, 120, 240].map((a) => `<path d="M0 0 Q7 -1 7 -7" stroke="#fff" stroke-width="2.4" fill="none" transform="rotate(${a})"/>`).join("")}</g>`) },
    // a rã das hortas de Valência (Granotes)
    levante: { pal: ["#004d98", "#fff", "#fff", "#b4053f"],
      sym: `<ellipse cx="0" cy="4" rx="14" ry="10" fill="#3fa34d"/><circle cx="-7" cy="-7" r="5" fill="#3fa34d"/><circle cx="7" cy="-7" r="5" fill="#3fa34d"/><circle cx="-7" cy="-8" r="2" fill="#111"/><circle cx="7" cy="-8" r="2" fill="#111"/><path d="M-14 10 L-22 18 M14 10 L22 18" stroke="#3fa34d" stroke-width="3.4"/>`,
      deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${204 + i * 36} 76 q18 -40 36 0" stroke="#fff" stroke-width="3" fill="none" stroke-dasharray="4 5"/>`) },
    // a palmeira do Palmeral de Elche
    elche: { pal: ["#05642c", "#fff", "#fff", "#05642c"],
      sym: `<path d="M-1 22 Q-3 4 0 -10 Q3 4 1 22 Z" fill="#7a5530"/>${[-70, -35, 0, 35, 70, 110, -110].map((a) => `<path d="M0 -10 q8 -6 16 2" stroke="#05642c" stroke-width="3.4" fill="none" transform="rotate(${a} 0 -10)"/>`).join("")}`,
      deco: () => fila(5, (i) => `<g class="dk" style="--k:${i}"><path d="M${214 + i * 36} 90 V${50 - (i % 2) * 10}" stroke="#fff" stroke-width="3"/>${[-50, 0, 50].map((a) => `<path d="M${214 + i * 36} ${50 - (i % 2) * 10} q8 -6 14 2" stroke="#fff" stroke-width="2.6" fill="none" transform="rotate(${a} ${214 + i * 36} ${50 - (i % 2) * 10})"/>`).join("")}</g>`) },
    // o boquerón, a anchova do Mediterrâneo
    malaga: { pal: ["#1b4f8a", "#fff", "#fff", "#1b4f8a"],
      sym: `<path d="M-20 0 Q-6 -12 12 -4 L22 -12 L20 0 L22 12 L12 4 Q-6 12 -20 0 Z" fill="#9fb7cf"/><path d="M-16 0 Q0 -4 12 0" stroke="#1b4f8a" stroke-width="1.6"/><circle cx="-12" cy="-2" r="1.8" fill="#1b4f8a"/>`,
      deco: () => fila(6, (i) => `<path class="dk" style="--k:${i % 5}" d="M${206 + i * 28} ${44 + (i % 3) * 14} q10 -8 20 0 l6 -5 v10 l-6 -5 q-10 8 -20 0 Z" fill="#fff"/>`) },
  };
  for (const [id, g] of Object.entries(GOL)) if (mostra(id)) G.registra(id, { ...g, ...(CL[id].goleada ? { feito: [...CL[id].goleada, "maior vitória do clube em jogo oficial (Wikipédia)"] } : {}) });
  void diag;
})();
