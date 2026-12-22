/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 4f23d525cc · Entre Linhas */
/* ==========================================================================
   Entre Linhas — Arábia Saudita: cadastro, bordão e placar do GOL! de cada clube da Saudi Pro League
   Mesmo contrato dos outros países (docs/identidade-clube.md). Símbolos próprios, tirados da história do clube e da cidade,
   sem copiar o escudo. Fatos e fontes: dados/identidades/saudi-pro-league.json. Cenas: js/hero-scenes-arabia.js.
   Clube ainda não aprovado pelo dono só aparece na prévia.
   ========================================================================== */
(() => {
  "use strict";
  const ESPN = (id) => `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png`;
  // id, nome, sigla, nome curto, cidade, fundação, estádio, apelido, cores, camisa, id na ESPN, rival, maior vitória (null: sem número confiável)
  const L = [
    ["al-hilal", "Al-Hilal", "HIL", "Al-Hilal", "Riad", 1957, "Kingdom Arena", "Al-Za'eem", ["#0a3d91", "#ffffff", "#111111"], "solid", 929, "al-nassr", null],
    ["al-nassr", "Al-Nassr", "NAS", "Al-Nassr", "Riad", 1955, "Al-Awwal Park", "Al-Alamy", ["#f9d22b", "#1b3a8a", "#ffffff"], "solid", 817, "al-hilal", null],
    ["al-qadsiah", "Al-Qadsiah", "QAD", "Al-Qadsiah", "Khobar", 1967, "Prince Mohammed bin Fahd", "Bayt Al-Shabab", ["#d4001a", "#f6d300", "#111111"], "solid", 22022, "al-ettifaq", null],
    ["al-ahli", "Al-Ahli", "AHL", "Al-Ahli", "Jidá", 1937, "Prince Abdullah Al-Faisal", "Al-Malaki", ["#007a3d", "#ffffff", "#111111"], "solid", 8346, "al-ittihad", null],
    ["al-ittihad", "Al-Ittihad", "ITT", "Al-Ittihad", "Jidá", 1927, "King Abdullah Sports City", "Al-Ameed", ["#f6d300", "#111111", "#ffffff"], "vstripes", 2276, "al-ahli", null],
    ["al-shabab", "Al-Shabab", "SHB", "Al-Shabab", "Riad", 1947, "Al-Shabab Club Stadium", "Al-Layth", ["#ffffff", "#111111", "#7a7a7a"], "solid", 793, "al-hilal", null],
    ["neom", "Neom", "NEO", "Neom", "Tabuk", 1965, "King Khalid Sport City", "Neom", ["#1a2a4a", "#c8a24a", "#ffffff"], "solid", 130899, "al-hazem", null],
    ["al-kholood", "Al-Kholood", "KHO", "Al-Kholood", "Ar Rass", 1970, "Al-Hazm Club Stadium", "Al-Kholood", ["#0a3a1a", "#9a0a2a", "#ffffff"], "solid", 22028, "al-hazem", null],
    ["al-ettifaq", "Al-Ettifaq", "ETT", "Al-Ettifaq", "Dammam", 1945, "Al-Ettifaq Club Stadium", "Fares Al-Dahna", ["#0a8a3a", "#d4001a", "#ffffff"], "solid", 8363, "al-qadsiah", null],
    ["al-diriyah", "Al-Diriyah", "DIR", "Al-Diriyah", "Diriyah", 1976, "Al-Awwal Park", "Al-Diriyah", ["#5a3a2a", "#c8a24a", "#ffffff"], "solid", 131746, "al-riyadh", null],
    ["al-khaleej", "Al-Khaleej", "KHA", "Al-Khaleej", "Saihat", 1945, "Prince Mohammed bin Fahd", "Al-Danah", ["#134b2f", "#f6d300", "#ffffff"], "solid", 21829, "al-qadsiah", null],
    ["al-fayha", "Al-Fayha", "FAY", "Al-Fayha", "Al Majma'ah", 1953, "Al Majma'a Sport City", "Al-Burtuqali", ["#fc7005", "#283279", "#ffffff"], "solid", 21827, "al-faisaly", null],
    ["al-faisaly", "Al-Faisaly", "FAS", "Al-Faisaly", "Harmah", 1954, "Al Majma'a Sport City", "Annabi", ["#111111", "#f6a313", "#ffffff"], "solid", 21446, "al-fayha", null],
    ["al-hazem", "Al-Hazem", "HAZ", "Al-Hazem", "Ar Rass", 1957, "Al-Hazm Club Stadium", "Al-Hazem", ["#d4001a", "#111111", "#ffffff"], "solid", 21964, "al-kholood", null],
    ["al-riyadh", "Al-Riyadh", "RIY", "Al-Riyadh", "Riad", 1953, "Prince Faisal bin Fahd", "Madrasat Al-Wosta", ["#eb241e", "#34383a", "#ffffff"], "solid", 21965, "al-shabab", null],
    ["al-taawoun", "Al-Taawoun", "TAA", "Al-Taawoun", "Buraidah", 1956, "Al-Taawoun Club Stadium", "Sukkari Al-Qassim", ["#f6d300", "#042b69", "#ffffff"], "solid", 18459, "al-raed", null],
    ["al-fateh", "Al-Fateh", "FAT", "Al-Fateh", "Al-Ahsa", 1958, "Al-Fateh Club Stadium", "Al-Namouthaji", ["#2e68b3", "#72ad6b", "#ffffff"], "solid", 13033, "hajer", null],
    ["abha", "Abha", "ABH", "Abha", "Abha", 1966, "Prince Sultan bin Abdulaziz", "Al-Ghazal", ["#003974", "#ffd200", "#ffffff"], "solid", 21833, "damac", null],
  ];
  const APROVADOS = L.map((x) => x[0]); // todos aprovados pelo dono em 21/12/2026
  const mostra = (id) => !!window.PLACAR_CONFIG?.galeria || APROVADOS.includes(id);
  const CL = {};
  for (const [id, name, short, abbr, city, founded, stadium, nick, colors, kit, espn, rival, goleada] of L) {
    const c = { id, name, short, abbr, city, uf: "Arábia Saudita", pais: "Arábia Saudita", liga: "saudi-pro-league", founded, stadium, nick, colors, kit, espn: String(espn), rival, goleada, extra: true, idol: null, nomes: [name] };
    Object.defineProperty(c, "logo", { enumerable: true, configurable: true, get: () => (window.PLACAR_CONFIG?.escudosOficiais === true ? ESPN(espn) : undefined) });
    CL[id] = Object.freeze(c);
  }
  if (window.CLUBES_EXTRA) for (const [id, c] of Object.entries(CL)) if (!window.CLUBES_EXTRA[id]) window.CLUBES_EXTRA[id] = c;
  window.CLUBES_ARABIA = Object.freeze(CL);
  (window.IDENTIDADES_MAO = window.IDENTIDADES_MAO || {}).arabia = { nome: "Arábia Saudita", liga: "saudi-pro-league", clubes: CL, mostra };

  const MOTTO = { "al-hilal": "Surge o crescente", "al-nassr": "O globo dourado de Riad", "al-qadsiah": "A torre d'água de Khobar", "al-ahli": "As janelas de Al-Balad", "al-ittihad": "O jato da fonte de Jidá",
    "al-shabab": "O leão do penhasco", neom: "A linha espelhada", "al-kholood": "O órix do deserto", "al-ettifaq": "O dhow do Golfo", "al-diriyah": "As muralhas de barro",
    "al-khaleej": "A pérola de Saihat", "al-fayha": "A torre de vigia", "al-faisaly": "O voo do falcão", "al-hazem": "A caravana de camelos", "al-riyadh": "A porta do forte Masmak",
    "al-taawoun": "As tâmaras de Buraidah", "al-fateh": "O oásis de Al-Ahsa", abha: "As casas pintadas de Asir" };
  for (const [id, m] of Object.entries(MOTTO)) if (mostra(id)) window.SCENES?.registraMotto?.(id, m);

  const G = window.GOALBUG;
  if (!G?.registra) return;
  const fila = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  const dunas = (cor) => fila(3, (i) => `<path class="dk" style="--k:${i}" d="M196 ${90 - i * 8} Q${240 + i * 40} ${60 - i * 6} ${290 + i * 30} ${84 - i * 8} T376 ${80 - i * 6} V90 Z" fill="${cor}" opacity="${0.5 - i * 0.1}"/>`);
  const GOL = {
    "al-hilal": { pal: ["#0a3d91", "#fff", "#fff", "#0a3d91"], sym: `<path d="M6 -20 A20 20 0 1 0 6 20 A15 15 0 1 1 6 -20 Z" fill="#fff"/>`, deco: () => fila(10, (i) => `<circle class="dk pop" style="--k:${i % 5}" cx="${206 + (i * 41) % 170}" cy="${14 + (i * 29) % 72}" r="1.8" fill="#fff"/>`) },
    "al-nassr": { pal: ["#1b3a8a", "#fff", "#f9d22b", "#1b3a8a"], sym: `<path d="M-10 22 L-4 -6 H4 L10 22 Z" fill="#fff"/><circle cy="-12" r="8" fill="#f9d22b"/>`, deco: () => dunas("#f9d22b") },
    "al-qadsiah": { pal: ["#d4001a", "#fff", "#f6d300", "#111111"], sym: `<path d="M-3 22 V-2 H3 V22 Z" fill="#fff"/><ellipse cy="-8" rx="14" ry="10" fill="#fff"/><path d="M-14 -8 H14" stroke="#d4001a" stroke-width="2"/>`, deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M196 ${50 + i * 12} q22 -6 44 0 t44 0 t44 0 t44 0" stroke="#fff" stroke-width="2" fill="none"/>`) },
    "al-ahli": { pal: ["#007a3d", "#fff", "#fff", "#007a3d"], sym: `<rect x="-14" y="-20" width="28" height="40" rx="2" fill="#8a5a2a"/>${fila(4, (i) => `<path d="M-12 ${-16 + i * 9} H12" stroke="#d8b07a" stroke-width="2"/>`)}${fila(3, (i) => `<path d="M${-8 + i * 8} -18 V18" stroke="#d8b07a" stroke-width="1.4"/>`)}`, deco: () => fila(5, (i) => `<rect class="dk" style="--k:${i}" x="${208 + i * 34}" y="36" width="22" height="50" fill="#fff" opacity=".7"/>`) },
    "al-ittihad": { pal: ["#111111", "#f6d300", "#f6d300", "#111111"], sym: `<path d="M-4 22 L-2 -20 Q0 -24 2 -20 L4 22 Z" fill="#fff"/><path d="M0 -20 Q-14 -10 -10 6 M0 -20 Q14 -10 10 6" stroke="#fff" stroke-width="2" fill="none"/>`, deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M196 ${54 + i * 10} q22 -6 44 0 t44 0 t44 0 t44 0" stroke="#f6d300" stroke-width="2" fill="none"/>`) },
    "al-shabab": { pal: ["#111111", "#fff", "#fff", "#111111"], sym: `<path d="M-16 18 Q-20 -4 -6 -14 Q4 -22 14 -12 Q20 -2 12 6 Q16 14 8 20 Z" fill="#c8a24a"/><circle cx="6" cy="-8" r="2" fill="#111"/><path d="M-14 -10 Q-22 -2 -18 10" stroke="#8a5a2a" stroke-width="4" fill="none"/>`, deco: () => `<path class="dk" style="--k:0" d="M196 40 H300 L320 90 H196 Z" fill="#c8a24a" opacity=".5"/>` },
    neom: { pal: ["#1a2a4a", "#fff", "#c8a24a", "#111111"], sym: `<rect x="-20" y="-6" width="40" height="5" fill="#cfe0f0"/><rect x="-20" y="2" width="40" height="5" fill="#cfe0f0"/><path d="M-20 -1 H20" stroke="#c8a24a" stroke-width="1.4"/>`, deco: () => `<path class="dk" style="--k:0" d="M196 60 H376 M196 68 H376" stroke="#cfe0f0" stroke-width="4"/>` },
    "al-kholood": { pal: ["#0a3a1a", "#fff", "#9a0a2a", "#fff"], sym: `<ellipse cx="2" cy="6" rx="14" ry="8" fill="#f2ead8"/><path d="M12 0 L16 -10 L20 0 Z" fill="#f2ead8"/><path d="M14 -10 L8 -24 M18 -10 L22 -24" stroke="#5a3a1a" stroke-width="2"/><path d="M-8 14 V22 M10 14 V22" stroke="#f2ead8" stroke-width="2.4"/>`, deco: () => dunas("#e8c890") },
    "al-ettifaq": { pal: ["#0a8a3a", "#fff", "#d4001a", "#fff"], sym: `<path d="M-20 6 Q0 14 20 4 L16 12 H-14 Z" fill="#8a5a2a"/><path d="M0 6 V-20" stroke="#5a3a1a" stroke-width="2"/><path d="M0 -20 L14 2 H0 Z" fill="#f2ead8"/>`, deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M196 ${50 + i * 12} q22 -6 44 0 t44 0 t44 0 t44 0" stroke="#fff" stroke-width="2" fill="none"/>`) },
    "al-diriyah": { pal: ["#5a3a2a", "#fff", "#c8a24a", "#111111"], sym: `<rect x="-16" y="-4" width="32" height="24" fill="#c89a6a"/>${fila(4, (i) => `<path d="M${-16 + i * 8} -4 L${-12 + i * 8} -12 L${-8 + i * 8} -4 Z" fill="#c89a6a"/>`)}<rect x="-4" y="8" width="8" height="12" fill="#5a3a2a"/>`, deco: () => fila(8, (i) => `<path class="dk" style="--k:${i % 5}" d="M${200 + i * 22} 60 l6 -10 l6 10 Z" fill="#c89a6a"/>`) },
    "al-khaleej": { pal: ["#134b2f", "#fff", "#f6d300", "#134b2f"], sym: `<path d="M-18 4 Q0 -22 18 4 Q0 14 -18 4 Z" fill="#8a8a7a"/><circle cy="0" r="6" fill="#f8f4ec"/>`, deco: () => fila(8, (i) => `<circle class="dk pop" style="--k:${i % 5}" cx="${210 + i * 20}" cy="${40 + (i % 3) * 14}" r="3" fill="#f8f4ec"/>`) },
    "al-fayha": { pal: ["#283279", "#fff", "#fc7005", "#111111"], sym: `<path d="M-10 22 L-8 -12 H8 L10 22 Z" fill="#c89a6a"/><path d="M-10 -12 L-6 -20 L-2 -12 L2 -20 L6 -12 L10 -20 V-12 Z" fill="#c89a6a"/><rect x="-3" y="-6" width="6" height="8" fill="#283279"/>`, deco: () => dunas("#fc7005") },
    "al-faisaly": { pal: ["#111111", "#f6a313", "#f6a313", "#111111"], sym: `<path d="M-20 -4 Q-8 -16 0 -6 Q8 -16 20 -4 Q8 -2 4 6 L6 20 L0 12 L-6 20 L-4 6 Q-8 -2 -20 -4 Z" fill="#8a6a4a"/><circle cx="0" cy="-8" r="2" fill="#f6a313"/>`, deco: () => dunas("#f6a313") },
    "al-hazem": { pal: ["#d4001a", "#fff", "#fff", "#d4001a"], sym: `<path d="M-18 4 Q-16 -6 -8 -4 Q-4 -14 2 -6 Q6 -2 10 -6 L14 -16 L18 -12 L14 -4 Q14 6 8 8 V20 M-12 6 V20" fill="#c89a6a" stroke="#c89a6a" stroke-width="3"/>`, deco: () => dunas("#e8c890") },
    "al-riyadh": { pal: ["#eb241e", "#fff", "#fff", "#eb241e"], sym: `<rect x="-14" y="-18" width="28" height="38" fill="#c89a6a"/><path d="M-10 -14 H10 V18 H-10 Z" fill="#6a4a2a"/>${fila(3, (i) => `<path d="M-10 ${-6 + i * 10} H10" stroke="#3a2a1a" stroke-width="1.6"/>`)}`, deco: () => fila(5, (i) => `<rect class="dk" style="--k:${i}" x="${208 + i * 34}" y="${40 + (i % 2) * 8}" width="24" height="${50 - (i % 2) * 8}" fill="#c89a6a" opacity=".6"/>`) },
    "al-taawoun": { pal: ["#042b69", "#fff", "#f6d300", "#042b69"], sym: `${[[-6, -10], [4, -10], [-10, 0], [0, 0], [10, 0], [-6, 10], [4, 10]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="6" fill="#8a4a1a"/>`).join("")}<path d="M0 -14 V-22" stroke="#5a8a2a" stroke-width="2"/>`, deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${214 + i * 34} 90 V50 M${214 + i * 34} 50 q-12 -6 -18 4 M${214 + i * 34} 50 q12 -6 18 4" stroke="#5a8a2a" stroke-width="3" fill="none"/>`) },
    "al-fateh": { pal: ["#2e68b3", "#fff", "#fff", "#2e68b3"], sym: `<path d="M0 22 Q-2 0 0 -8" stroke="#8a5a2a" stroke-width="3" fill="none"/>${fila(5, (i) => `<path d="M0 -8 Q${-18 + i * 9} ${-20 + Math.abs(i - 2) * 4} ${-22 + i * 11} ${-6 + Math.abs(i - 2) * 4}" stroke="#3a8a3a" stroke-width="3" fill="none"/>`)}`, deco: () => `<ellipse class="dk" style="--k:0" cx="286" cy="80" rx="70" ry="8" fill="#5ab0e0"/>` },
    abha: { pal: ["#003974", "#fff", "#ffd200", "#003974"], sym: `<rect x="-16" y="-16" width="32" height="32" fill="#fff"/>${fila(4, (i) => `<path d="M${-16 + i * 8} -16 L${-12 + i * 8} -8 L${-8 + i * 8} -16 Z" fill="${["#e2001a", "#1d6bb5", "#f6d300", "#1a7a3a"][i]}"/>`)}${fila(4, (i) => `<rect x="${-16 + i * 8}" y="4" width="8" height="4" fill="${["#1a7a3a", "#f6d300", "#e2001a", "#1d6bb5"][i]}"/>`)}`, deco: () => fila(3, (i) => `<path class="dk" style="--k:${i}" d="M196 ${90 - i * 10} L${250 + i * 30} ${30 + i * 10} L${320 + i * 20} ${90 - i * 10}" fill="#2a6a3a" opacity="${0.6 - i * 0.15}"/>`) },
  };
  for (const [id, g] of Object.entries(GOL)) if (mostra(id)) G.registra(id, { ...g, ...(CL[id].goleada ? { feito: [...CL[id].goleada, "maior vitória do clube em jogo oficial (Wikipédia)"] } : {}) });
})();
