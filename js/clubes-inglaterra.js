/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 4baa5d0902 · Entre Linhas */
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
    ["bournemouth", "Bournemouth", "BOU", "Bournemouth", "Bournemouth", 1899, "Vitality Stadium", "Cherries", ["#da291c", "#111111", "#ffffff"], "vstripes", 349, "southampton", [11, 0, "Margate", "1971"]],
    ["aston-villa", "Aston Villa", "AVL", "Aston Villa", "Birmingham", 1874, "Villa Park", "Villans", ["#670e36", "#95bfe5", "#fee505"], "solid", 362, "birmingham-city", [13, 0, "Wednesbury Old Athletic", "1886"]],
    ["brentford", "Brentford", "BRE", "Brentford", "Londres", 1889, "Gtech Community Stadium", "Bees", ["#e30613", "#ffffff", "#111111"], "vstripes", 337, "fulham", [9, 0, "Wrexham", "1963"]],
    ["brighton", "Brighton & Hove Albion", "BHA", "Brighton", "Brighton", 1901, "Amex Stadium", "Seagulls", ["#0057b8", "#ffffff", "#ffcd00"], "vstripes", 331, "crystal-palace", [10, 1, "Wisbech Town", "1965"]],
    ["coventry-city", "Coventry City", "COV", "Coventry", "Coventry", 1883, "Coventry Building Society Arena", "Sky Blues", ["#59cbe8", "#ffffff", "#0b2b5c"], "solid", 388, "leicester-city", [9, 0, "Bristol City", "1934"]],
    ["crystal-palace", "Crystal Palace", "CRY", "Crystal Palace", "Londres", 1905, "Selhurst Park", "Eagles", ["#1b458f", "#c4122e", "#a7a5a6"], "vstripes", 384, "brighton", [9, 0, "Barrow", "1959"]],
    ["everton", "Everton", "EVE", "Everton", "Liverpool", 1878, "Hill Dickinson Stadium", "Toffees", ["#003399", "#ffffff", "#f5c518"], "solid", 368, "liverpool", [11, 2, "Derby County", "1890"]],
    ["fulham", "Fulham", "FUL", "Fulham", "Londres", 1879, "Craven Cottage", "Cottagers", ["#ffffff", "#111111", "#cc0000"], "solid", 370, "chelsea", [10, 1, "Ipswich Town", "1963"]],
    ["hull-city", "Hull City", "HUL", "Hull City", "Hull", 1904, "MKM Stadium", "Tigers", ["#f5a12d", "#111111", "#ffffff"], "solid", 306, "leeds", [11, 1, "Carlisle United", "1939"]],
    ["ipswich-town", "Ipswich Town", "IPS", "Ipswich", "Ipswich", 1878, "Portman Road", "Tractor Boys", ["#0044a9", "#ffffff", "#de2c37"], "solid", 373, "norwich-city", [10, 0, "Floriana", "1962"]],
    ["leeds", "Leeds United", "LEE", "Leeds", "Leeds", 1919, "Elland Road", "Peacocks", ["#ffffff", "#1d428a", "#ffcd00"], "solid", 357, "manchester-united", [10, 0, "Lyn", "1969"]],
    ["newcastle", "Newcastle United", "NEW", "Newcastle", "Newcastle", 1881, "St James' Park", "Magpies", ["#241f20", "#ffffff", "#41b6e6"], "vstripes", 361, "sunderland", [13, 0, "Newport County", "1946"]],
    ["nottingham-forest", "Nottingham Forest", "NFO", "Nott'm Forest", "Nottingham", 1865, "City Ground", "Tricky Trees", ["#dd0000", "#ffffff", "#1a1a1a"], "solid", 393, "derby-county", [14, 0, "Clapton", "1891"]],
    ["sunderland", "Sunderland", "SUN", "Sunderland", "Sunderland", 1879, "Stadium of Light", "Black Cats", ["#eb172b", "#ffffff", "#211e1e"], "vstripes", 366, "newcastle", [11, 1, "Fairfield", "1895"]],
  ];
  // só os aprovados pelo dono (dados/identidades/aprovacoes.json) aparecem no site; na prévia (galeria ligada), todos
  const APROVADOS = ["arsenal", "liverpool", "manchester-city", "manchester-united", "chelsea", "tottenham", // lote 1 (20/12/2026)
    "bournemouth", "aston-villa", "brentford", "brighton", "coventry-city", "crystal-palace", "everton", "fulham", "hull-city", "ipswich-town", "leeds", "newcastle", "nottingham-forest", "sunderland"]; // lote 2 (20/12/2026)
  const mostra = (id) => !!window.PLACAR_CONFIG?.galeria || APROVADOS.includes(id);
  window.CLUBES_INGLATERRA_MOSTRA = mostra;
  const CL = {};
  for (const [id, name, short, abbr, city, founded, stadium, nick, colors, kit, espn, rival, goleada] of L) {
    const c = { id, name, short, abbr, city, uf: "Inglaterra", pais: "Inglaterra", liga: "premier-league", founded, stadium, nick, colors, kit, espn: String(espn), rival, goleada, extra: true, idol: null, nomes: [name, abbr] };
    Object.defineProperty(c, "logo", { enumerable: true, configurable: true, get: () => (window.PLACAR_CONFIG?.escudosOficiais === true ? ESPN(espn) : undefined) });
    CL[id] = Object.freeze(c);
  }
  if (window.CLUBES_EXTRA) Object.assign(window.CLUBES_EXTRA, CL);
  window.CLUBES_INGLATERRA = Object.freeze(CL);
  (window.IDENTIDADES_MAO = window.IDENTIDADES_MAO || {}).inglaterra = { nome: "Inglaterra", liga: "premier-league", clubes: CL, mostra };

  /* ---------- bordão ---------- */
  const MOTTO = { arsenal: "Fogo, Gunners!", liverpool: "Os Reds do Mersey", "manchester-city": "Lua azul de Manchester", "manchester-united": "Diabos Vermelhos", chelsea: "O leão azul de Londres", tottenham: "O galo do norte de Londres", bournemouth: "Cerejas da costa sul", "aston-villa": "Up the Villa!", brentford: "Zumbido do Tâmisa", brighton: "Voa, gaivota!", "coventry-city": "Céu azul de Coventry",
    "crystal-palace": "Palácio de cristal, águia no ar", everton: "Doce como caramelo", fulham: "O chalé do rio", "hull-city": "Rugido do Humber", "ipswich-town": "Trator ligado!",
    leeds: "Marching on Together", newcastle: "Asas sobre o Tyne", "nottingham-forest": "Flecha de Sherwood", sunderland: "Gatos pretos do Wear" };
  for (const [id, m] of Object.entries(MOTTO)) if (mostra(id)) window.SCENES?.registraMotto?.(id, m);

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
    // duas cerejas no galho, como o pomar ao lado do velho Dean Court
    bournemouth: { pal: ["#da291c", "#fff", "#111111", "#fff"],
      sym: `<path d="M0 -20 Q4 -8 -9 4 M0 -20 Q2 -6 10 6" stroke="#fff" stroke-width="2.6" fill="none"/><path d="M0 -20 Q10 -23 15 -16 Q6 -14 0 -20 Z" fill="#fff"/><circle cx="-9" cy="10" r="9" fill="#fff"/><circle cx="10" cy="11" r="9" fill="#fff"/>`,
      deco: () => [0, 1, 2, 3, 4].map((i) => `<g class="dk" style="--k:${i}"><circle cx="${210 + i * 36}" cy="${62 - (i % 2) * 18}" r="7" fill="#fff"/><path d="M${210 + i * 36} ${55 - (i % 2) * 18} q4 -10 10 -12" stroke="#fff" stroke-width="2.4" fill="none"/></g>`).join("") },
    // o taco de críquete: o clube nasceu de jogadores de críquete da capela de Villa Cross
    "aston-villa": { pal: ["#670e36", "#fff", "#95bfe5", "#3a0a1f"],
      sym: `<path d="M-6 20 L-2 -6 L6 -6 L2 20 Z" fill="#fff"/><rect x="-4" y="-20" width="5" height="15" rx="2" fill="#fff" transform="rotate(8 -2 -12)"/><circle cx="14" cy="-10" r="6" fill="none" stroke="#fff" stroke-width="2.8"/>`,
      deco: () => [0, 1, 2].map((i) => `<g class="dk" style="--k:${i}"><path d="M${214 + i * 54} 84 V36 M${226 + i * 54} 84 V36 M${238 + i * 54} 84 V36" stroke="#fff" stroke-width="4"/><path d="M${211 + i * 54} 33 H${241 + i * 54}" stroke="#fee505" stroke-width="3"/></g>`).join("") },
    // o favo de mel, casa das abelhas (Bees)
    brentford: { pal: ["#e30613", "#fff", "#111111", "#fff"],
      sym: `${[[0, -11], [-10, -5], [10, -5], [-10, 7], [10, 7], [0, 13], [0, 1]].map(([x, y]) => `<path d="M${x - 5} ${y} l2.5 -5 h5 l2.5 5 l-2.5 5 h-5 Z" fill="${x || y !== 1 ? "#fff" : "#e30613"}" stroke="#fff" stroke-width="1.4"/>`).join("")}`,
      deco: () => Array.from({ length: 8 }, (_, i) => `<path class="dk" style="--k:${i % 5}" d="M${208 + (i % 4) * 40 + (i > 3 ? 20 : 0)} ${i > 3 ? 66 : 38} l8 -14 h16 l8 14 l-8 14 h-16 Z" fill="none" stroke="#fff" stroke-width="3"/>`).join("") },
    // a gaivota de asas abertas sobre o mar
    brighton: { pal: ["#0057b8", "#fff", "#fff", "#0057b8"],
      sym: `<path d="M-22 -2 Q-12 -14 -1 -4 Q0 -2 1 -4 Q12 -14 22 -2 Q12 -7 3 2 L0 8 L-3 2 Q-12 -7 -22 -2 Z" fill="#0057b8"/><path d="M-1 6 L0 12 L1 6" stroke="#ffcd00" stroke-width="2.4"/>`,
      deco: () => [0, 1, 2, 3].map((i) => `<path class="dk" style="--k:${i}" d="M196 ${46 + i * 12} q22 -10 44 0 t44 0 t44 0 t44 0" stroke="#0057b8" stroke-width="3" fill="none" opacity="${1 - i * 0.2}"/>`).join("") },
    // as três torres, a cidade das três agulhas
    "coventry-city": { pal: ["#0b2b5c", "#fff", "#59cbe8", "#0b2b5c"],
      sym: `<path d="M-15 20 V-2 L-12 -21 L-9 -2 V20 Z M-3 20 V-6 L0 -24 L3 -6 V20 Z M9 20 V-2 L12 -19 L15 -2 V20 Z" fill="#0b2b5c"/>`,
      deco: () => [0, 1, 2, 3, 4].map((i) => `<path class="dk" style="--k:${i}" d="M${210 + i * 34} 84 V${58 - (i % 3) * 8} L${216 + i * 34} ${28 - (i % 3) * 8} L${222 + i * 34} ${58 - (i % 3) * 8} V84 Z" fill="#fff"/>`).join("") },
    // o arco de vidro e ferro do Palácio de Cristal de 1851
    "crystal-palace": { pal: ["#1b458f", "#fff", "#c4122e", "#fff"],
      sym: `<path d="M-21 18 V2 Q-21 -20 0 -20 Q21 -20 21 2 V18 Z" fill="none" stroke="#fff" stroke-width="3"/><path d="M-21 2 H21 M-10 18 V-17 M0 18 V-20 M10 18 V-17 M-21 10 H21" stroke="#fff" stroke-width="1.8"/>`,
      deco: () => `${[0, 1, 2].map((i) => `<path class="dk" style="--k:${i}" d="M${204 + i * 58} 84 V54 Q${204 + i * 58} 24 ${230 + i * 58} 24 Q${256 + i * 58} 24 ${256 + i * 58} 54 V84" fill="none" stroke="#fff" stroke-width="3.4"/>`).join("")}${[0, 1, 2, 3].map((i) => `<circle class="dk pop" style="--k:${i + 2}" cx="${222 + i * 44}" cy="${18 + (i % 2) * 8}" r="3" fill="#a7a5a6"/>`).join("")}` },
    // o caramelo embrulhado, da loja de Mother Noblett perto do estádio
    everton: { pal: ["#003399", "#fff", "#f5c518", "#003399"],
      sym: `<path d="M-10 -8 Q0 -14 10 -8 Q14 0 10 8 Q0 14 -10 8 Q-14 0 -10 -8 Z" fill="#003399"/><path d="M-10 -8 L-21 -15 L-19 -2 L-23 8 L-10 8 M10 -8 L21 -15 L19 -2 L23 8 L10 8" fill="#003399"/><path d="M-5 -3 Q0 -7 5 -3" stroke="#f5c518" stroke-width="2" fill="none"/>`,
      deco: () => [0, 1, 2, 3].map((i) => `<g class="dk" style="--k:${i}" transform="translate(${222 + i * 44} ${48 + (i % 2) * 16}) rotate(${i * 25})"><rect x="-10" y="-7" width="20" height="14" rx="6" fill="#fff"/><path d="M-10 0 l-8 -7 v14 Z M10 0 l8 -7 v14 Z" fill="#fff"/></g>`).join("") },
    // o chalé à beira do Tâmisa (Craven Cottage)
    fulham: { pal: ["#111111", "#fff", "#fff", "#111111"],
      sym: `<path d="M-19 20 V-2 L0 -19 L19 -2 V20 Z" fill="#111111"/><path d="M-7 20 V7 H7 V20" fill="#fff"/><path d="M8 -12 V-20 H13 V-7" fill="#111111"/><rect x="-14" y="1" width="6" height="6" fill="#fff"/><rect x="8" y="1" width="6" height="6" fill="#fff"/>`,
      deco: () => `${[0, 1, 2].map((i) => `<path class="dk" style="--k:${i}" d="M${200 + i * 60} 74 q30 8 60 0" stroke="#cc0000" stroke-width="3" fill="none"/>`).join("")}${[0, 1].map((i) => `<path class="dk pop" style="--k:${i + 3}" d="M${236 + i * 70} 62 h40 l-6 8 h-28 Z M${246 + i * 70} 62 l-12 -10 M${256 + i * 70} 62 l-12 -10 M${266 + i * 70} 62 l-12 -10" stroke="#111" stroke-width="2.4" fill="#111"/>`).join("")}` },
    // a pegada do tigre, para os Tigers do Humber
    "hull-city": { pal: ["#111111", "#f5a12d", "#f5a12d", "#111111"],
      sym: `<ellipse cx="0" cy="8" rx="11" ry="9" fill="#111111"/>${[[-13, -6], [-5, -14], [5, -14], [13, -6]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4.6" ry="6" fill="#111111"/>`).join("")}`,
      deco: () => Array.from({ length: 6 }, (_, i) => `<path class="dk" style="--k:${i % 5}" d="M${204 + i * 30} 12 q10 36 -4 76" stroke="#f5a12d" stroke-width="7" fill="none"/>`).join("") },
    // o trator dos campos de Suffolk (Tractor Boys)
    "ipswich-town": { pal: ["#0044a9", "#fff", "#fff", "#0044a9"],
      sym: `<path d="M-18 6 V-6 H-4 V-16 H8 L12 -2 H18 V6 Z" fill="#0044a9"/><circle cx="-10" cy="10" r="9" fill="#0044a9"/><circle cx="-10" cy="10" r="3.5" fill="#fff"/><circle cx="13" cy="13" r="6" fill="#0044a9"/><circle cx="13" cy="13" r="2.4" fill="#fff"/><rect x="-1" y="-13" width="6" height="7" fill="#fff"/>`,
      deco: () => [0, 1, 2, 3, 4].map((i) => `<path class="dk" style="--k:${i}" d="M196 ${30 + i * 13} Q285 ${20 + i * 15} 376 ${30 + i * 13}" stroke="#fff" stroke-width="3" fill="none" opacity=".9"/>`).join("") },
    // a pena do pavão (Peacocks, do pub The Old Peacock, vizinho de Elland Road)
    leeds: { pal: ["#1d428a", "#fff", "#fff", "#1d428a"],
      sym: `<path d="M0 22 Q-3 0 0 -22 Q3 0 0 22 Z" fill="#1d428a"/><ellipse cx="0" cy="-10" rx="9" ry="12" fill="#1d428a"/><ellipse cx="0" cy="-10" rx="5" ry="7" fill="#ffcd00"/><circle cx="0" cy="-10" r="2.6" fill="#1d428a"/>`,
      deco: () => Array.from({ length: 7 }, (_, i) => { const a = -60 + i * 20; return `<g class="dk" style="--k:${i % 5}" transform="translate(290 96) rotate(${a})"><path d="M0 0 V-70" stroke="#ffcd00" stroke-width="2.4"/><ellipse cx="0" cy="-74" rx="7" ry="10" fill="#fff"/><circle cx="0" cy="-74" r="3.4" fill="#1d428a"/></g>`; }).join("") },
    // o arco de aço da ponte do Tyne
    newcastle: { pal: ["#fff", "#241f20", "#241f20", "#fff"],
      sym: `<path d="M-22 14 Q0 -30 22 14" stroke="#fff" stroke-width="3.6" fill="none"/><path d="M-22 6 H22" stroke="#fff" stroke-width="3"/>${[-12, -6, 0, 6, 12].map((x) => `<path d="M${x} 6 V${Math.round(-6 + Math.abs(x) * 0.9)}" stroke="#fff" stroke-width="1.6"/>`).join("")}`,
      deco: () => `${[0, 1, 2, 3].map((i) => `<path class="dk" style="--k:${i}" d="M${208 + i * 42} 90 V10" stroke="#241f20" stroke-width="14"/>`).join("")}<path class="dk" style="--k:4" d="M198 74 Q286 4 374 74" stroke="#41b6e6" stroke-width="4" fill="none"/>` },
    // o arco e a flecha de Robin Hood, da floresta de Sherwood
    "nottingham-forest": { pal: ["#dd0000", "#fff", "#fff", "#dd0000"],
      sym: `<path d="M-14 -20 Q8 0 -14 20" stroke="#dd0000" stroke-width="3.4" fill="none"/><path d="M-14 -20 V20" stroke="#dd0000" stroke-width="1.2"/><path d="M-16 0 H20" stroke="#dd0000" stroke-width="2.6"/><path d="M20 0 l-8 -5 v10 Z" fill="#dd0000"/><path d="M-16 0 l-5 -4 M-16 0 l-5 4" stroke="#dd0000" stroke-width="2"/>`,
      deco: () => [0, 1, 2, 3, 4].map((i) => `<path class="dk" style="--k:${i}" d="M${212 + i * 36} 88 l-14 0 l14 -24 l-10 0 l10 -18 l-7 0 l7 -16 l7 16 l-7 0 l10 18 l-10 0 l14 24 Z" fill="#fff"/>`).join("") },
    // o guindaste dos estaleiros do rio Wear
    sunderland: { pal: ["#eb172b", "#fff", "#211e1e", "#fff"],
      sym: `<path d="M-12 20 V-16 M-12 -16 L18 -8 M-12 -16 L-18 -6 M-12 -2 L18 -8" stroke="#fff" stroke-width="3" fill="none"/><path d="M14 -8 V6" stroke="#fff" stroke-width="1.6"/><path d="M10 6 h8 v4 h-8 Z" fill="#fff"/><path d="M-20 20 H0" stroke="#fff" stroke-width="3"/>`,
      deco: () => `${[0, 1, 2].map((i) => `<path class="dk" style="--k:${i}" d="M${214 + i * 58} 90 V30 L${250 + i * 58} 40 M${214 + i * 58} 30 L${206 + i * 58} 44" stroke="#fff" stroke-width="4" fill="none"/>`).join("")}<path class="dk" style="--k:3" d="M200 82 H372" stroke="#fff" stroke-width="3"/>` },
  };
  for (const [id, g] of Object.entries(GOL)) if (mostra(id)) G.registra(id, { ...g, feito: [...CL[id].goleada, "maior vitória do clube em jogo oficial (Wikipédia)"] });
})();
