/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura c61b652a8f · Entre Linhas */
/* ==========================================================================
   Entre Linhas — Alemanha: cadastro, bordão e placar do GOL! de cada clube da Bundesliga
   Mesmo contrato dos outros países (docs/identidade-clube.md). Símbolos próprios, tirados da história do clube e da cidade,
   sem copiar o escudo nem marca de patrocinador. Fatos e fontes: dados/identidades/bundesliga.json. Cenas: js/hero-scenes-alemanha.js.
   Clube ainda não aprovado pelo dono só aparece na prévia.
   ========================================================================== */
(() => {
  "use strict";
  const ESPN = (id) => `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png`;
  // id, nome, sigla, nome curto, cidade, fundação, estádio, apelido, cores, camisa, id na ESPN, rival, maior vitória (null: sem número confiável)
  const L = [
    ["bayer-leverkusen", "Bayer Leverkusen", "BLV", "Leverkusen", "Leverkusen", 1904, "BayArena", "Werkself", ["#e32221", "#111111", "#ffffff"], "solid", 131, "colonia", null],
    ["freiburg", "Freiburg", "SCF", "Freiburg", "Friburgo", 1904, "Europa-Park Stadion", "Breisgau-Brasilianer", ["#e2001a", "#111111", "#ffffff"], "solid", 126, "stuttgart", [6, 0, "Borussia Mönchengladbach", "2021"]],
    ["borussia-dortmund", "Borussia Dortmund", "BVB", "Dortmund", "Dortmund", 1909, "Signal Iduna Park", "Die Borussen", ["#fde100", "#111111", "#ffffff"], "solid", 124, "schalke-04", null],
    ["bayern-de-munique", "Bayern de Munique", "BAY", "Bayern", "Munique", 1900, "Allianz Arena", "Die Roten", ["#dc052d", "#ffffff", "#0066b2"], "solid", 132, "borussia-dortmund", null],
    ["rb-leipzig", "RB Leipzig", "RBL", "Leipzig", "Leipzig", 2009, "Red Bull Arena", "Die Roten Bullen", ["#dd0741", "#ffffff", "#001f47"], "solid", 11420, "union-berlin", null],
    ["augsburg", "Augsburg", "FCA", "Augsburg", "Augsburgo", 1907, "WWK Arena", "Fuggerstädter", ["#ba3733", "#46714d", "#ffffff"], "solid", 3841, "bayern-de-munique", null],
    ["elversberg", "Elversberg", "SVE", "Elversberg", "Spiesen-Elversberg", 1907, "Ursapharm-Arena", "Die Elv", ["#0a2a66", "#111111", "#ffffff"], "solid", 10388, "saarbrucken", null],
    ["eintracht-frankfurt", "Eintracht Frankfurt", "SGE", "Eintracht", "Frankfurt", 1899, "Deutsche Bank Park", "Die Adler", ["#e1000f", "#111111", "#ffffff"], "solid", 125, "offenbach", [11, 0, "SC St. Tönis", "2026"]],
    ["hoffenheim", "Hoffenheim", "TSG", "Hoffenheim", "Sinsheim", 1899, "PreZero Arena", "Die Kraichgauer", ["#1961b5", "#ffffff", "#111111"], "solid", 7911, "stuttgart", null],
    ["werder-bremen", "Werder Bremen", "SVW", "Werder", "Bremen", 1899, "Weserstadion", "Die Werderaner", ["#1d9053", "#ffffff", "#111111"], "solid", 137, "hamburgo", null],
    ["colonia", "Colônia", "KOE", "Colônia", "Colônia", 1948, "RheinEnergieStadion", "Die Geißböcke", ["#ed1c24", "#ffffff", "#111111"], "solid", 122, "borussia-monchengladbach", [13, 0, "Union Luxembourg", "1965"]],
    ["mainz", "Mainz", "MAI", "Mainz", "Mainz", 1905, "Mewa Arena", "Die Nullfünfer", ["#c3141e", "#ffffff", "#111111"], "solid", 2950, "kaiserslautern", null],
    ["stuttgart", "Stuttgart", "VFB", "Stuttgart", "Stuttgart", 1893, "MHPArena", "Die Schwaben", ["#e32219", "#ffffff", "#111111"], "solid", 134, "karlsruher", null],
    ["hamburgo", "Hamburgo", "HSV", "Hamburgo", "Hamburgo", 1887, "Volksparkstadion", "Die Rothosen", ["#0a3f86", "#ffffff", "#e30613"], "solid", 127, "werder-bremen", null],
    ["paderborn", "Paderborn", "SCP", "Paderborn", "Paderborn", 1907, "Home Deluxe Arena", "Die Ostwestfalen", ["#0050a0", "#111111", "#ffffff"], "solid", 3307, "arminia-bielefeld", null],
    ["schalke-04", "Schalke 04", "SCH", "Schalke", "Gelsenkirchen", 1904, "Veltins-Arena", "Die Knappen", ["#004d9d", "#ffffff", "#111111"], "solid", 133, "borussia-dortmund", [11, 1, "FC Teningen", "2011"]],
    ["union-berlin", "Union Berlin", "FCU", "Union", "Berlim", 1966, "An der Alten Försterei", "Die Eisernen", ["#d4011d", "#ffffff", "#f6d300"], "solid", 598, "hertha", null],
    ["borussia-monchengladbach", "Borussia Mönchengladbach", "BMG", "Gladbach", "Mönchengladbach", 1900, "Borussia-Park", "Die Fohlen", ["#111111", "#ffffff", "#1a9145"], "solid", 268, "colonia", [12, 0, "Borussia Dortmund", "1978"]],
  ];
  const APROVADOS = L.map((x) => x[0]); // todos aprovados pelo dono em 21/12/2026
  const mostra = (id) => !!window.PLACAR_CONFIG?.galeria || APROVADOS.includes(id);
  const CL = {};
  for (const [id, name, short, abbr, city, founded, stadium, nick, colors, kit, espn, rival, goleada] of L) {
    const c = { id, name, short, abbr, city, uf: "Alemanha", pais: "Alemanha", liga: "bundesliga", founded, stadium, nick, colors, kit, espn: String(espn), rival, goleada, extra: true, idol: null, nomes: [name] };
    Object.defineProperty(c, "logo", { enumerable: true, configurable: true, get: () => (window.PLACAR_CONFIG?.escudosOficiais === true ? ESPN(espn) : undefined) });
    CL[id] = Object.freeze(c);
  }
  if (window.CLUBES_EXTRA) for (const [id, c] of Object.entries(CL)) if (!window.CLUBES_EXTRA[id]) window.CLUBES_EXTRA[id] = c;
  window.CLUBES_ALEMANHA = Object.freeze(CL);
  (window.IDENTIDADES_MAO = window.IDENTIDADES_MAO || {}).alemanha = { nome: "Alemanha", liga: "bundesliga", clubes: CL, mostra };

  const MOTTO = { "bayer-leverkusen": "Faísca às margens do Reno", freiburg: "Cuco da Floresta Negra", "borussia-dortmund": "A Muralha Amarela", "bayern-de-munique": "Mia san mia",
    "rb-leipzig": "Luz do monumento", augsburg: "A pinha dos Fugger", elversberg: "A sombra da tília", "eintracht-frankfurt": "Voa, águia!", hoffenheim: "Das colinas do Kraichgau",
    "werder-bremen": "Os músicos de Bremen", colonia: "O bode da catedral", mainz: "Viva o carnaval!", stuttgart: "O cavalo de Stuttgart", hamburgo: "Apita o porto",
    paderborn: "As três lebres", "schalke-04": "Glück auf!", "union-berlin": "Eisern Union", "borussia-monchengladbach": "Corre, potrinho!" };
  for (const [id, m] of Object.entries(MOTTO)) if (mostra(id)) window.SCENES?.registraMotto?.(id, m);

  const G = window.GOALBUG;
  if (!G?.registra) return;
  const fila = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  const GOL = {
    // faísca elétrica: a Werkself, o time da fábrica às margens do Reno
    "bayer-leverkusen": { pal: ["#111111", "#fff", "#e32221", "#fff"],
      sym: `<path d="M4 -22 L-10 2 H0 L-6 22 L12 -4 H2 Z" fill="#e32221"/>`,
      deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${210 + i * 36} 20 l-8 26 h8 l-6 24" stroke="#e32221" stroke-width="3" fill="none"/>`) },
    // o cuco do relógio da Floresta Negra
    freiburg: { pal: ["#111111", "#fff", "#e2001a", "#fff"],
      sym: `<path d="M-16 20 V-4 L0 -20 L16 -4 V20 Z" fill="#5a3a1a"/><circle cy="2" r="7" fill="#111"/><path d="M-2 0 Q4 -6 10 -2 L16 -4 L10 2 Q4 6 -2 2 Z" fill="#e2001a"/>`,
      deco: () => fila(6, (i) => `<path class="dk" style="--k:${i % 5}" d="M${206 + i * 30} 90 L${218 + i * 30} 40 L${230 + i * 30} 90 Z" fill="#1d3b22"/>`) },
    // a bandeira da Muralha Amarela
    "borussia-dortmund": { pal: ["#111111", "#fde100", "#fde100", "#111111"],
      sym: `<path d="M-14 22 V-20" stroke="#fde100" stroke-width="3"/><path d="M-14 -20 Q2 -26 18 -18 Q8 -10 18 -2 Q2 -8 -14 -4 Z" fill="#fde100"/>`,
      deco: () => fila(10, (i) => `<rect class="dk" style="--k:${i % 5}" x="${200 + i * 18}" y="${30 + (i % 3) * 8}" width="14" height="60" fill="${i % 2 ? "#fde100" : "#111"}"/>`) },
    // as duas cúpulas em cebola da Frauenkirche
    "bayern-de-munique": { pal: ["#0066b2", "#fff", "#dc052d", "#fff"],
      sym: `${[-9, 9].map((x) => `<rect x="${x - 6}" y="-4" width="12" height="26" fill="#fff"/><path d="M${x - 7} -4 Q${x - 8} -16 ${x} -20 Q${x + 8} -16 ${x + 7} -4 Z" fill="#1d6b3a"/><path d="M${x} -20 V-26" stroke="#fff" stroke-width="2"/>`).join("")}`,
      deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M${200 + i * 44} 90 L${230 + i * 44} 30 L${260 + i * 44} 90 Z" fill="#fff" opacity=".7"/>`) },
    // o Monumento da Batalha das Nações refletido no lago
    "rb-leipzig": { pal: ["#001f47", "#fff", "#dd0741", "#fff"],
      sym: `<path d="M-18 20 L-12 -6 Q0 -22 12 -6 L18 20 Z" fill="#8a8478"/><path d="M-6 20 V6 H6 V20" fill="#001f47"/>`,
      deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M196 ${50 + i * 10} H376" stroke="#fff" stroke-width="2" opacity="${0.8 - i * 0.15}"/>`) },
    // a pinha (Zirbelnuss), símbolo de Augsburgo desde os romanos
    augsburg: { pal: ["#46714d", "#fff", "#ba3733", "#fff"],
      sym: `<path d="M0 -22 Q16 -4 10 14 Q0 22 -10 14 Q-16 -4 0 -22 Z" fill="#8a5a2a"/>${fila(4, (i) => `<path d="M-10 ${-8 + i * 7} Q0 ${-2 + i * 7} 10 ${-8 + i * 7}" stroke="#5a3a1a" stroke-width="2" fill="none"/>`)}`,
      deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${214 + i * 34} 60 q8 -14 0 -28 q-8 14 0 28 Z" fill="#ba3733"/>`) },
    // a folha da tília do Kaiser, que dá nome ao estádio
    elversberg: { pal: ["#111111", "#fff", "#0a2a66", "#fff"],
      sym: `<path d="M0 20 Q-20 6 -14 -10 Q-6 -22 0 -12 Q6 -22 14 -10 Q20 6 0 20 Z" fill="#3a8a3a"/><path d="M0 20 V-12" stroke="#1d5a1d" stroke-width="2"/>`,
      deco: () => fila(8, (i) => `<path class="dk pop" style="--k:${i % 5}" d="M${206 + i * 22} ${30 + (i % 3) * 18} q6 -8 12 0 q-6 8 -12 0 Z" fill="#3a8a3a"/>`) },
    // a águia, que voa sobre o estádio em dia de jogo
    "eintracht-frankfurt": { pal: ["#111111", "#fff", "#e1000f", "#fff"],
      sym: `<path d="M-22 -2 Q-12 -14 -2 -6 L0 -16 L2 -6 Q12 -14 22 -2 Q10 -2 4 6 L8 20 L0 12 L-8 20 L-4 6 Q-10 -2 -22 -2 Z" fill="#fff"/>`,
      deco: () => fila(6, (i) => `<rect class="dk" style="--k:${i % 5}" x="${206 + i * 28}" y="${40 - (i % 3) * 12}" width="20" height="${50 + (i % 3) * 12}" fill="#fff" opacity=".8"/>`) },
    // as colinas e as vinhas do Kraichgau
    hoffenheim: { pal: ["#1961b5", "#fff", "#fff", "#1961b5"],
      sym: `${[[-8, -6], [8, -6], [0, 6], [-8, 14], [8, 14], [0, -16]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#5a2a6a"/>`).join("")}`,
      deco: () => fila(3, (i) => `<path class="dk" style="--k:${i}" d="M196 ${90 - i * 6} Q${250 + i * 30} ${40 + i * 12} 376 ${80 - i * 4}" stroke="#fff" stroke-width="3" fill="none"/>`) },
    // os Músicos de Bremen: burro, cachorro, gato e galo, um em cima do outro
    "werder-bremen": { pal: ["#111111", "#fff", "#1d9053", "#fff"],
      sym: `<rect x="-14" y="8" width="28" height="12" rx="4" fill="#fff"/><rect x="-10" y="-2" width="20" height="10" rx="4" fill="#fff"/><rect x="-7" y="-10" width="14" height="8" rx="3" fill="#fff"/><path d="M-3 -10 L0 -20 L4 -14 L6 -18 V-10 Z" fill="#fff"/>`,
      deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M196 ${40 + i * 14} q22 -6 44 0 t44 0 t44 0 t44 0" stroke="#fff" stroke-width="2" fill="none"/>`) },
    // o bode Hennes, mascote viva do clube
    colonia: { pal: ["#ed1c24", "#fff", "#fff", "#ed1c24"],
      sym: `<path d="M-6 -6 Q-18 -20 -20 -4 M6 -6 Q18 -20 20 -4" stroke="#fff" stroke-width="4" fill="none"/><path d="M-8 -6 H8 L6 12 L0 22 L-6 12 Z" fill="#fff"/>`,
      deco: () => `${[0, 1].map((i) => `<path class="dk" style="--k:${i}" d="M${270 + i * 40} 90 V36 L${280 + i * 40} 6 L${290 + i * 40} 36 V90 Z" fill="#fff" opacity=".85"/>`).join("")}` },
    // o chapéu de bobo do carnaval de Mainz
    mainz: { pal: ["#c3141e", "#fff", "#fff", "#c3141e"],
      sym: `<path d="M-18 16 Q-22 -6 -8 -16 L-2 6 Z" fill="#fff"/><path d="M18 16 Q22 -6 8 -16 L2 6 Z" fill="#f6d300"/><path d="M-6 6 L0 -22 L6 6 Z" fill="#1d6bb5"/><path d="M-20 18 H20" stroke="#fff" stroke-width="4"/>${[-18, 0, 18].map((x, i) => `<circle cx="${x}" cy="${[-18, -24, -18][i]}" r="3" fill="#f6d300"/>`).join("")}`,
      deco: () => fila(10, (i) => `<rect class="dk pop" style="--k:${i % 5}" x="${206 + (i * 37) % 170}" y="${16 + (i * 23) % 70}" width="6" height="6" fill="${["#fff", "#f6d300", "#1d6bb5"][i % 3]}"/>`) },
    // o cavalo empinado do brasão de Stuttgart (Stutengarten, o jardim das éguas)
    stuttgart: { pal: ["#e32219", "#fff", "#fff", "#e32219"],
      sym: `<path d="M-14 20 L-10 4 Q-14 -6 -8 -14 Q0 -24 10 -18 L14 -10 L8 -8 L6 0 L12 20 H6 L2 6 L-4 8 L-6 20 Z" fill="#fff"/>`,
      deco: () => `<path class="dk" style="--k:0" d="M280 90 V30 H292 V90 Z" fill="#fff"/><path class="dk" style="--k:1" d="M276 30 H296 V22 H276 Z" fill="#fff"/><path class="dk" style="--k:2" d="M286 22 V4" stroke="#fff" stroke-width="2"/>` },
    // a âncora do porto de Hamburgo
    hamburgo: { pal: ["#0a3f86", "#fff", "#fff", "#0a3f86"],
      sym: `<circle cy="-16" r="4" fill="none" stroke="#fff" stroke-width="3"/><path d="M0 -12 V20 M-10 -6 H10 M-16 8 Q-14 20 0 20 Q14 20 16 8" stroke="#fff" stroke-width="3" fill="none"/>`,
      deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M${210 + i * 42} 90 V30 H${240 + i * 42} M${222 + i * 42} 30 V54" stroke="#fff" stroke-width="3" fill="none"/>`) },
    // a janela das três lebres da catedral de Paderborn: três lebres que dividem só três orelhas
    paderborn: { pal: ["#0050a0", "#fff", "#fff", "#0050a0"],
      sym: `<circle r="20" fill="none" stroke="#fff" stroke-width="2"/>${[0, 120, 240].map((a) => `<g transform="rotate(${a})"><ellipse cx="0" cy="11" rx="5" ry="7" fill="#fff"/><path d="M-2 5 L-6 -8" stroke="#fff" stroke-width="3"/></g>`).join("")}`,
      deco: () => fila(4, (i) => `<circle class="dk" style="--k:${i}" cx="${222 + i * 44}" cy="50" r="16" fill="none" stroke="#fff" stroke-width="3"/>`) },
    // a lanterna do mineiro: os Knappen do Ruhr
    "schalke-04": { pal: ["#004d9d", "#fff", "#fff", "#004d9d"],
      sym: `<path d="M-8 -16 H8 L10 14 H-10 Z" fill="#fff"/><circle cy="0" r="6" fill="#ffd23f"/><path d="M-6 -16 Q0 -26 6 -16" stroke="#fff" stroke-width="3" fill="none"/>`,
      deco: () => `<path class="dk" style="--k:0" d="M260 90 L280 20 L300 90 M266 60 H294 M270 40 H290" stroke="#fff" stroke-width="3" fill="none"/><circle class="dk" style="--k:1" cx="280" cy="16" r="12" fill="none" stroke="#fff" stroke-width="3"/>` },
    // a vela acesa da cantoria de Natal no estádio que a torcida ergueu
    "union-berlin": { pal: ["#d4011d", "#fff", "#fff", "#d4011d"],
      sym: `<rect x="-6" y="-4" width="12" height="24" fill="#fff"/><path d="M0 -6 Q-6 -14 0 -24 Q6 -14 0 -6 Z" fill="#f6d300"/>`,
      deco: () => fila(10, (i) => `<g class="dk pop" style="--k:${i % 5}"><rect x="${206 + i * 17}" y="${60 + (i % 2) * 10}" width="4" height="14" fill="#fff"/><circle cx="${208 + i * 17}" cy="${56 + (i % 2) * 10}" r="3" fill="#f6d300"/></g>`) },
    // o potrinho (die Fohlen), apelido do time jovem dos anos 1970
    "borussia-monchengladbach": { pal: ["#111111", "#fff", "#1a9145", "#fff"],
      sym: `<path d="M-16 12 Q-14 0 -4 -2 L4 -14 Q10 -20 14 -14 L10 -10 L8 2 L12 20 H8 L4 8 L-6 8 L-10 20 H-14 L-12 10 Z" fill="#fff"/>`,
      deco: () => fila(6, (i) => `<path class="dk" style="--k:${i % 5}" d="M${206 + i * 28} 88 q6 -14 12 0" stroke="#1a9145" stroke-width="3" fill="none"/>`) },
  };
  for (const [id, g] of Object.entries(GOL)) if (mostra(id)) G.registra(id, { ...g, ...(CL[id].goleada ? { feito: [...CL[id].goleada, "maior vitória do clube em jogo oficial (Wikipédia)"] } : {}) });
})();
