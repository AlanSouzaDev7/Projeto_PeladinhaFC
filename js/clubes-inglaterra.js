/* © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* ==========================================================================
   Entre Linhas — Inglaterra: cadastro, bordão e placar do GOL! de cada clube (Fase 6)
   Mesmo contrato dos clubes do Brasil (docs/identidade-clube.md). Os símbolos são desenhos próprios, tirados da história do
   clube e da cidade, sem copiar o escudo. Fatos e fontes: dados/identidades/premier-league.json.
   Cenas de abertura: js/hero-scenes-inglaterra.js. Só entra nas páginas quando o dono aprovar o lote
   (dados/identidades/aprovacoes.json) e a liga for ligada em js/config.js; até lá, só a galeria da prévia carrega.
   ========================================================================== */
(() => {
  "use strict";
  const ESPN = (id) => `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png`;
  // id, nome, sigla, nome curto, cidade, fundação, estádio, apelido, cores, camisa, id na ESPN, rival, maior goleada
  const L = [
    ["arsenal", "Arsenal", "ARS", "Arsenal", "Londres", 1886, "Emirates Stadium", "Gunners", ["#db0007", "#ffffff", "#023474"], "solid", 359, "tottenham", [12, 0, "Loughborough", "1900"]],
    ["liverpool", "Liverpool", "LIV", "Liverpool", "Liverpool", 1892, "Anfield", "Reds", ["#c8102e", "#ffffff", "#f6eb61"], "solid", 364, "manchester-united", [11, 0, "Strømsgodset", "1974"]],
    ["manchester-city", "Manchester City", "MCI", "Man City", "Manchester", 1894, "Etihad Stadium", "Citizens", ["#6cabdd", "#ffffff", "#1c2c5b"], "solid", 382, "manchester-united", [12, 0, "Liverpool Stanley", "1890"]],
    ["manchester-united", "Manchester United", "MUN", "Man United", "Manchester", 1878, "Old Trafford", "Red Devils", ["#da291c", "#111111", "#fbe122"], "solid", 360, "liverpool", [10, 0, "Anderlecht", "1956"]],
    ["chelsea", "Chelsea", "CHE", "Chelsea", "Londres", 1905, "Stamford Bridge", "Blues", ["#034694", "#ffffff", "#dba111"], "solid", 363, "tottenham", [13, 0, "Jeunesse Hautcharage", "1971"]],
    ["tottenham", "Tottenham Hotspur", "TOT", "Tottenham", "Londres", 1882, "Tottenham Hotspur Stadium", "Spurs", ["#ffffff", "#132257", "#a7adb8"], "solid", 367, "arsenal", [13, 2, "Crewe Alexandra", "1960"]],
  ];
  const CL = {};
  for (const [id, name, short, abbr, city, founded, stadium, nick, colors, kit, espn, rival, goleada] of L) {
    const c = { id, name, short, abbr, city, uf: "Inglaterra", pais: "Inglaterra", liga: "premier-league", founded, stadium, nick, colors, kit, espn: String(espn), rival, goleada, extra: true, idol: null, nomes: [name, abbr] };
    Object.defineProperty(c, "logo", { enumerable: true, configurable: true, get: () => (window.PLACAR_CONFIG?.escudosOficiais === true ? ESPN(espn) : undefined) });
    CL[id] = Object.freeze(c);
  }
  if (window.CLUBES_EXTRA) Object.assign(window.CLUBES_EXTRA, CL);
  window.CLUBES_INGLATERRA = Object.freeze(CL);

  /* ---------- bordão ---------- */
  const MOTTO = { arsenal: "Fogo, Gunners!", liverpool: "Os Reds do Mersey", "manchester-city": "Lua azul de Manchester", "manchester-united": "Diabos Vermelhos", chelsea: "O leão azul de Londres", tottenham: "O galo do norte de Londres" };
  for (const [id, m] of Object.entries(MOTTO)) window.SCENES?.registraMotto?.(id, m);

  /* ---------- placar do GOL! ---------- */
  const G = window.GOALBUG;
  if (!G?.registra) return;
  const { diag } = G.pecas, pop = (x, y, s) => `<g class="dk pop" style="--k:5"><g transform="translate(${x} ${y}) scale(${s})">`;
  const raio = (n, r1, r2) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return `M${(Math.cos(a) * r1).toFixed(1)} ${(Math.sin(a) * r1).toFixed(1)} L${(Math.cos(a) * r2).toFixed(1)} ${(Math.sin(a) * r2).toFixed(1)}`; }).join(" ");
  const ESTRELAS = [[-20.4, -13.4], [-19.1, -3.2], [-13.1, -4.4], [-3, -5.1], [5, -7.8], [9.3, -15.7], [15.5, -14.3], [20.4, -8.4], [16.8, -4.1], [11.7, 1.3], [14.4, 13.8], [7.4, 13.2], [5, 3.7], [-6.4, 2.7], [-7, 13.9], [-15.1, 13.2]]; // o leão da cena, do rabo à pata de trás
  const GOL = {
    // o canhão do arsenal real de Woolwich, onde os fundadores trabalhavam
    arsenal: { pal: ["#fff", "#db0007", "#db0007", "#fff"],
      sym: `<path d="M-20 -6 L14 -13 L16 -5 L-15 6 Z" fill="#fff"/><rect x="13" y="-15" width="6" height="12" rx="1.5" fill="#fff" transform="rotate(-11 16 -9)"/><circle cx="-4" cy="9" r="10" fill="none" stroke="#fff" stroke-width="3.4"/><path d="${raio(8, 2, 9)}" transform="translate(-4 9)" stroke="#fff" stroke-width="1.8"/><circle cx="-4" cy="9" r="2.6" fill="#db0007"/>`,
      deco: () => `${[0, 1, 2, 3].map((i) => `<circle class="dk" style="--k:${i}" cx="${214 + i * 34}" cy="${(58 - Math.sin((i + 0.6) * 0.8) * 30).toFixed(1)}" r="${4 + i * 1.6}" fill="#fff" opacity="${0.45 + i * 0.16}"/>`).join("")}${pop(346, 34, 1)}<path d="${raio(10, 7, 18)}" stroke="#ffd166" stroke-width="3.4" stroke-linecap="round"/></g></g>` },
    // o biguá, ave do estuário do Mersey, levantando voo
    liverpool: { pal: ["#f6eb61", "#7a0012", "#c8102e", "#fff"],
      sym: `<path d="M-20 12 Q-12 6 -8 -2 Q-18 -8 -19 -18 Q-6 -16 0 -4 Q6 -14 18 -17 Q16 -5 6 0 Q10 6 8 12 L12 18 L2 14 L-4 19 L-3 12 Q-12 10 -20 12 Z" fill="#fff"/><path d="M4 -3 Q8 -12 13 -11 L18 -13 L14 -8 Q12 -2 8 2 Z" fill="#fff"/><circle cx="12" cy="-9.5" r="1.2" fill="#c8102e"/>`,
      deco: () => Array.from({ length: 7 }, (_, i) => `<path class="dk" style="--k:${i}" d="M${206 + i * 24} 76 q4 -12 0 -20 q-4 -9 2 -18" stroke="${i % 2 ? "#f6eb61" : "#fff"}" stroke-width="7" fill="none" stroke-linecap="round"/>`).join("") },
    // a abelha operária, símbolo da cidade de Manchester
    "manchester-city": { pal: ["#1c2c5b", "#fff", "#6cabdd", "#1c2c5b"],
      sym: `<ellipse cx="-9" cy="-9" rx="10" ry="6" fill="#fff" opacity=".9" transform="rotate(35 -9 -9)"/><ellipse cx="9" cy="-9" rx="10" ry="6" fill="#fff" opacity=".9" transform="rotate(-35 9 -9)"/><ellipse cy="4" rx="9" ry="14" fill="#ffc629"/><path d="M-8 -1 H8 M-9 5 H9 M-7 11 H7" stroke="#1c2c5b" stroke-width="3.6"/><circle cy="-12" r="6" fill="#1c2c5b"/><path d="M-3 -17 L-7 -22 M3 -17 L7 -22" stroke="#1c2c5b" stroke-width="2" stroke-linecap="round"/>`,
      deco: () => Array.from({ length: 9 }, (_, i) => { const x = 216 + (i % 5) * 33 + (i > 4 ? 16 : 0), y = i > 4 ? 60 : 32; return `<path class="dk" style="--k:${i % 5}" d="M${x} ${y - 17} l15 8.5 v17 l-15 8.5 l-15 -8.5 v-17 Z" fill="${i % 3 ? "none" : "#fff"}" fill-opacity=".35" stroke="#fff" stroke-width="3"/>`; }).join("") },
    // o tridente e as chaminés das fiações
    "manchester-united": { pal: ["#111", "#fbe122", "#da291c", "#fff"],
      sym: `<path d="M0 21 V-4" stroke="#fbe122" stroke-width="4.4" stroke-linecap="round"/><path d="M-13 -18 V-9 Q-13 1 0 1 Q13 1 13 -9 V-18 M0 1 V-21" stroke="#fbe122" stroke-width="4.4" fill="none" stroke-linecap="round"/><path d="M-17 -14 L-13 -22 L-9 -14 Z M17 -14 L13 -22 L9 -14 Z M-4.5 -15 L0 -24 L4.5 -15 Z" fill="#fbe122"/>`,
      deco: () => [0, 1, 2, 3].map((i) => `<path class="dk" style="--k:${i}" d="M${214 + i * 40} 84 V${46 - (i % 2) * 12} h13 V84 Z" fill="#111"/><path class="dk" style="--k:${i + 2}" d="M${220 + i * 40} ${40 - (i % 2) * 12} q10 -12 2 -24" stroke="#fbe122" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>`).join("") },
    // a constelação do leão sobre as pontes do Tâmisa
    chelsea: { pal: ["#dba111", "#03214a", "#034694", "#fff"],
      sym: `<path d="M${ESTRELAS.slice(2).map((p) => p.join(" ")).join(" L")} Z" fill="#dba111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><path d="M${ESTRELAS.slice(0, 3).map((p) => p.join(" ")).join(" L")}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>${ESTRELAS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.9" fill="#fff"/>`).join("")}`,
      deco: () => `<path class="dk" style="--k:0" d="M200 70 H372" stroke="#fff" stroke-width="4"/>${[0, 1, 2].map((i) => `<path class="dk" style="--k:${i + 1}" d="M${200 + i * 62} 68 Q${231 + i * 62} 6 ${262 + i * 62} 68" stroke="#dba111" stroke-width="3" fill="none"/><path class="dk" style="--k:${i + 2}" d="M${216 + i * 62} 68 V42 M${231 + i * 62} 68 V37 M${246 + i * 62} 68 V42" stroke="#fff" stroke-width="1.8" opacity=".7"/>`).join("")}` },
    // o galo e a roseta da espora
    tottenham: { pal: ["#fff", "#132257", "#132257", "#fff"],
      sym: `<path d="M-19 -4 Q-21 -17 -11 -19 Q-9 -7 -1 -3 Q3 -7 4 -14 Q1 -19 6 -21 L9 -18 L12 -22 L14 -17 Q18 -13 14 -10 L19 -7 L13 -6 Q14 8 2 12 L3 19 H-2 L-3 12 Q-16 10 -19 -4 Z" fill="#fff"/><circle cx="11" cy="-13" r="1.5" fill="#132257"/>`,
      deco: () => `${diag(["#fff", "#132257", "#a7adb8", "#132257"], 15)}${pop(330, 40, 1)}<circle r="6" fill="none" stroke="#fff" stroke-width="3"/><path d="${raio(8, 8, 17)}" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g></g>` },
  };
  for (const [id, g] of Object.entries(GOL)) G.registra(id, { ...g, feito: [...CL[id].goleada, "maior vitória do clube em jogo oficial (Wikipédia)"] });
})();
