/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 03274320a5 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — Itália: cadastro, bordão e placar do GOL! de cada clube da Serie A
   Mesmo contrato dos outros países (docs/identidade-clube.md). Símbolos próprios, tirados da história do clube e da cidade,
   sem copiar o escudo. Fatos e fontes: dados/identidades/serie-a-italia.json. Cenas: js/hero-scenes-italia.js.
   Clube ainda não aprovado pelo dono só aparece na prévia.
   ========================================================================== */
(() => {
  "use strict";
  const ESPN = (id) => `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png`;
  // id, nome, sigla, nome curto, cidade, fundação, estádio, apelido, cores, camisa, id na ESPN, rival, maior vitória (null: sem número confiável)
  const L = [
    ["lazio", "Lazio", "LAZ", "Lazio", "Roma", 1900, "Stadio Olimpico", "Biancocelesti", ["#87d8f7", "#ffffff", "#002d62"], "solid", 112, "roma", [13, 1, "Pro Roma", "1912"]],
    ["inter-de-milao", "Inter de Milão", "INE", "Inter", "Milão", 1908, "San Siro", "Nerazzurri", ["#0068a8", "#111111", "#d4a84f"], "vstripes", 110, "milan", [16, 0, "ACIVI Vicenza", "1915"]],
    ["milan", "Milan", "MIL", "Milan", "Milão", 1899, "San Siro", "Rossoneri", ["#fb090b", "#111111", "#ffffff"], "vstripes", 103, "inter-de-milao", [13, 0, "Audax Modena", "1914–15"]],
    ["roma", "Roma", "ROM", "Roma", "Roma", 1927, "Stadio Olimpico", "Giallorossi", ["#8e1f2f", "#f0bc42", "#ffffff"], "solid", 104, "lazio", null],
    ["como", "Como", "CMO", "Como", "Como", 1907, "Giuseppe Sinigaglia", "Lariani", ["#003da5", "#ffffff", "#0a1f44"], "solid", 2572, "varese", null],
    ["juventus", "Juventus", "JVT", "Juventus", "Turim", 1897, "Allianz Stadium", "Bianconeri", ["#111111", "#ffffff", "#d4af37"], "vstripes", 111, "torino", null],
    ["frosinone", "Frosinone", "FRO", "Frosinone", "Frosinone", 1906, "Stadio Benito Stirpe", "Canarini", ["#ffd200", "#003d7c", "#ffffff"], "solid", 4057, "latina", null],
    ["bologna", "Bologna", "BLG", "Bologna", "Bolonha", 1909, "Renato Dall'Ara", "Rossoblù", ["#a21c26", "#1a2f48", "#ffffff"], "vstripes", 107, "fiorentina", null],
    ["atalanta", "Atalanta", "ATA", "Atalanta", "Bérgamo", 1907, "New Balance Arena", "La Dea", ["#1e71b8", "#111111", "#ffffff"], "vstripes", 105, "brescia", null],
    ["napoli", "Napoli", "NAP", "Napoli", "Nápoles", 1926, "Diego Armando Maradona", "Partenopei", ["#12a0d7", "#ffffff", "#003c82"], "solid", 114, "roma", [8, 1, "Pro Patria", "1955"]],
    ["torino", "Torino", "TOR", "Torino", "Turim", 1906, "Olimpico Grande Torino", "Granata", ["#8a1e03", "#ffffff", "#111111"], "solid", 239, "juventus", null],
    ["monza", "Monza", "MZA", "Monza", "Monza", 1912, "U-Power Stadium", "Biancorossi", ["#e30613", "#ffffff", "#111111"], "solid", 4007, "como", null],
    ["cagliari", "Cagliari", "CAG", "Cagliari", "Cagliari", 1920, "Unipol Domus", "Isolani", ["#a50b1f", "#002350", "#ffffff"], "solid", 2925, "napoli", [7, 0, "Pistoiese", "1948"]],
    ["genoa", "Genoa", "GEN", "Genoa", "Gênova", 1893, "Luigi Ferraris", "Grifone", ["#a51b2b", "#002b5c", "#ffffff"], "solid", 3263, "sampdoria", null],
    ["sassuolo", "Sassuolo", "SAS", "Sassuolo", "Sassuolo", 1920, "Mapei Stadium", "Neroverdi", ["#00a752", "#111111", "#ffffff"], "vstripes", 3997, "reggiana", null],
    ["lecce", "Lecce", "LCE", "Lecce", "Lecce", 1908, "Via del Mare", "Salentini", ["#fbe200", "#d71920", "#ffffff"], "vstripes", 113, "bari", null],
    ["fiorentina", "Fiorentina", "FIO", "Fiorentina", "Florença", 1926, "Artemio Franchi", "Viola", ["#592c82", "#ffffff", "#d4a84f"], "solid", 109, "juventus", [8, 0, "Modena", "1941–42"]],
    ["udinese", "Udinese", "UDI", "Udinese", "Údine", 1896, "Stadio Friuli", "Friulani", ["#111111", "#ffffff", "#a6a6a6"], "vstripes", 118, "triestina", null],
    ["venezia", "Venezia", "VEZ", "Venezia", "Veneza", 1907, "Pier Luigi Penzo", "Lagunari", ["#f47a20", "#111111", "#0a7d3c"], "solid", 17530, "padova", null],
    ["parma", "Parma", "PMA", "Parma", "Parma", 1913, "Ennio Tardini", "Crociati", ["#ffffff", "#111111", "#ffd200"], "solid", 115, "reggiana", [12, 0, "Carrarese", "1943"]],
  ];
  const APROVADOS = L.map((x) => x[0]); // todos aprovados pelo dono em 21/12/2026
  const mostra = (id) => !!window.PLACAR_CONFIG?.galeria || APROVADOS.includes(id);
  const CL = {};
  for (const [id, name, short, abbr, city, founded, stadium, nick, colors, kit, espn, rival, goleada] of L) {
    const c = { id, name, short, abbr, city, uf: "Itália", pais: "Itália", liga: "serie-a-italia", founded, stadium, nick, colors, kit, espn: String(espn), rival, goleada, extra: true, idol: null, nomes: [name] };
    Object.defineProperty(c, "logo", { enumerable: true, configurable: true, get: () => (window.PLACAR_CONFIG?.escudosOficiais === true ? ESPN(espn) : undefined) });
    CL[id] = Object.freeze(c);
  }
  if (window.CLUBES_EXTRA) for (const [id, c] of Object.entries(CL)) if (!window.CLUBES_EXTRA[id]) window.CLUBES_EXTRA[id] = c;
  window.CLUBES_ITALIA = Object.freeze(CL);
  (window.IDENTIDADES_MAO = window.IDENTIDADES_MAO || {}).italia = { nome: "Itália", liga: "serie-a-italia", clubes: CL, mostra };

  const MOTTO = { lazio: "Voa, águia de Roma!", "inter-de-milao": "Da cor da noite", milan: "Vermelho do diabo", roma: "A luz do Coliseu", como: "Sobe o funicular!", juventus: "Fino alla fine",
    frosinone: "Canta, canarino!", bologna: "As duas torres", atalanta: "A maçã de ouro da Dea", napoli: "O fogo do Vesúvio", torino: "Do alto de Superga", monza: "A toda velocidade",
    cagliari: "Asas da Sardenha", genoa: "O farol da Lanterna", sassuolo: "Forno aceso, neroverdi", lecce: "Barroco do Salento", fiorentina: "A cúpula de Florença",
    udinese: "O anjo do castelo", venezia: "Remos da laguna", parma: "A violeta de Parma" };
  for (const [id, m] of Object.entries(MOTTO)) if (mostra(id)) window.SCENES?.registraMotto?.(id, m);

  const G = window.GOALBUG;
  if (!G?.registra) return;
  const fila = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  const GOL = {
    // a asa aberta da águia que voa no Olímpico
    lazio: { pal: ["#002d62", "#fff", "#87d8f7", "#002d62"],
      sym: `<path d="M-20 12 Q-14 -10 8 -18 Q2 -10 4 -6 Q12 -14 20 -12 Q12 -4 6 0 Q14 0 18 6 Q6 6 -2 8 Q-10 14 -20 12 Z" fill="#002d62"/>`,
      deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${206 + i * 36} 70 q14 -30 30 -40" stroke="#fff" stroke-width="3" fill="none"/>`) },
    // o relógio do restaurante L'Orologio, onde o clube foi fundado, numa noite estrelada
    "inter-de-milao": { pal: ["#111111", "#fff", "#0068a8", "#fff"],
      sym: `<circle r="19" fill="none" stroke="#fff" stroke-width="3"/>${fila(12, (i) => { const a = (i / 12) * Math.PI * 2; return `<circle cx="${(Math.cos(a) * 15).toFixed(1)}" cy="${(Math.sin(a) * 15).toFixed(1)}" r="1.4" fill="#fff"/>`; })}<path d="M0 0 V-11 M0 0 L8 4" stroke="#d4a84f" stroke-width="2.6" stroke-linecap="round"/>`,
      deco: () => fila(10, (i) => `<circle class="dk pop" style="--k:${i % 5}" cx="${206 + (i * 37) % 170}" cy="${16 + (i * 23) % 70}" r="${1.6 + (i % 3)}" fill="#fff"/>`) },
    // os chifres do diabo rossonero
    milan: { pal: ["#111111", "#fff", "#fb090b", "#fff"],
      sym: `<path d="M-14 16 Q-22 -4 -12 -20 Q-10 -6 -4 2 Z" fill="#fff"/><path d="M14 16 Q22 -4 12 -20 Q10 -6 4 2 Z" fill="#fff"/><path d="M-6 18 Q0 8 6 18" stroke="#fff" stroke-width="3" fill="none"/>`,
      deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${210 + i * 36} 88 V${44 - (i % 2) * 10} l6 -14 l6 14 V88" fill="#fb090b"/>`) },
    // os arcos do Coliseu
    roma: { pal: ["#8e1f2f", "#f0bc42", "#f0bc42", "#8e1f2f"],
      sym: `<path d="M-22 20 V-14 Q0 -22 22 -14 V20 Z" fill="#8e1f2f"/>${[-14, -4, 6].map((x) => `<path d="M${x} 20 V8 Q${x + 4} 2 ${x + 8} 8 V20 Z" fill="#f0bc42"/><path d="M${x} -2 V-8 Q${x + 4} -12 ${x + 8} -8 V-2 Z" fill="#f0bc42"/>`).join("")}`,
      deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${206 + i * 34} 88 V62 Q${220 + i * 34} 46 ${234 + i * 34} 62 V88" stroke="#f0bc42" stroke-width="4" fill="none"/>`) },
    // o vagão do funicular de Brunate, sobre o lago
    como: { pal: ["#003da5", "#fff", "#fff", "#003da5"],
      sym: `<path d="M-20 14 L20 -10" stroke="#003da5" stroke-width="2.4"/><path d="M-10 -2 L10 -14 L16 -4 L-4 8 Z" fill="#003da5"/><rect x="-4" y="-8" width="5" height="4" fill="#fff" transform="rotate(-31 -2 -6)"/><rect x="4" y="-12" width="5" height="4" fill="#fff" transform="rotate(-31 6 -10)"/>`,
      deco: () => `<path class="dk" style="--k:0" d="M200 88 L372 18" stroke="#fff" stroke-width="3"/>${fila(4, (i) => `<path class="dk" style="--k:${i + 1}" d="M196 ${66 + i * 8} q22 -6 44 0 t44 0 t44 0 t44 0" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/>`)}` },
    // as listras da zebra (Bianconeri)
    juventus: { pal: ["#fff", "#111111", "#111111", "#fff"],
      sym: `<path d="M-14 20 Q-18 -2 -6 -16 Q4 -24 14 -16 Q18 -6 10 2 Q16 10 10 20 Z" fill="#fff"/>${[-10, -2, 6].map((x) => `<path d="M${x} -14 Q${x + 4} 0 ${x} 18" stroke="#111" stroke-width="3" fill="none"/>`).join("")}<circle cx="6" cy="-10" r="1.8" fill="#111"/>`,
      deco: () => fila(8, (i) => `<path class="dk" style="--k:${i % 5}" d="M${204 + i * 22} 12 q12 38 -2 78" stroke="#111" stroke-width="9" fill="none"/>`) },
    // o canário (Canarini) da Ciociaria
    frosinone: { pal: ["#003d7c", "#fff", "#ffd200", "#003d7c"],
      sym: `<path d="M-16 14 Q-20 -2 -6 -8 Q-4 -18 6 -16 Q12 -14 12 -8 L20 -6 L12 -2 Q14 10 2 14 Q-6 18 -16 14 Z" fill="#003d7c"/><circle cx="5" cy="-11" r="1.8" fill="#ffd200"/>`,
      deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${208 + i * 36} 58 q8 -12 18 -4 q-4 10 -18 4 Z" fill="#fff"/>`) },
    // as duas torres de Bolonha, Asinelli e Garisenda
    bologna: { pal: ["#1a2f48", "#fff", "#a21c26", "#fff"],
      sym: `<path d="M-10 22 V-22 H-2 V22 Z" fill="#fff"/><path d="M3 22 L5 -8 H11 L13 22 Z" fill="#fff" transform="rotate(4 8 22)"/>`,
      deco: () => fila(7, (i) => `<path class="dk" style="--k:${i % 5}" d="M${204 + i * 24} 88 V66 Q${214 + i * 24} 54 ${224 + i * 24} 66 V88" stroke="#fff" stroke-width="3" fill="none"/>`) },
    // a maçã de ouro do mito de Atalanta
    atalanta: { pal: ["#111111", "#fff", "#1e71b8", "#fff"],
      sym: `<path d="M0 -8 Q-16 -16 -18 2 Q-16 20 0 18 Q16 20 18 2 Q16 -16 0 -8 Z" fill="#f2c230"/><path d="M0 -8 Q2 -16 6 -20" stroke="#5a3a1a" stroke-width="2.4" fill="none"/><path d="M4 -16 Q12 -20 14 -12 Q8 -10 4 -16 Z" fill="#3a8a3a"/>`,
      deco: () => fila(5, (i) => `<circle class="dk pop" style="--k:${i}" cx="${214 + i * 36}" cy="${48 + (i % 2) * 16}" r="8" fill="#f2c230"/>`) },
    // o Vesúvio fumegando sobre a baía
    napoli: { pal: ["#003c82", "#fff", "#fff", "#003c82"],
      sym: `<path d="M-22 20 L-6 -8 H6 L22 20 Z" fill="#003c82"/><path d="M-4 -8 Q-8 -16 -2 -20 Q4 -24 6 -16 Q10 -20 12 -14" stroke="#12a0d7" stroke-width="3" fill="none"/>`,
      deco: () => `<path class="dk" style="--k:0" d="M240 90 L286 30 H300 L346 90 Z" fill="#fff"/>${fila(4, (i) => `<circle class="dk" style="--k:${i + 1}" cx="${292 + i * 10}" cy="${22 - i * 6}" r="${6 + i * 3}" fill="#fff" opacity="${0.8 - i * 0.15}"/>`)}` },
    // a cúpula da basílica de Superga, no alto da colina
    torino: { pal: ["#8a1e03", "#fff", "#fff", "#8a1e03"],
      sym: `<path d="M-14 20 V2 H14 V20 Z" fill="#8a1e03"/><path d="M-12 2 Q0 -20 12 2 Z" fill="#8a1e03"/><path d="M0 -12 V-22" stroke="#8a1e03" stroke-width="2.4"/>${[-8, 0, 8].map((x) => `<rect x="${x - 2}" y="8" width="4" height="8" fill="#fff"/>`).join("")}`,
      deco: () => `<path class="dk" style="--k:0" d="M196 90 Q286 20 376 90 Z" fill="#fff" opacity=".35"/><path class="dk" style="--k:1" d="M270 60 V44 Q286 24 302 44 V60 Z" fill="#fff"/>` },
    // a bandeira quadriculada do autódromo de Monza
    monza: { pal: ["#e30613", "#fff", "#fff", "#e30613"],
      sym: `<path d="M-16 22 V-20" stroke="#e30613" stroke-width="3"/>${fila(12, (i) => `<rect x="${-14 + (i % 4) * 8}" y="${-20 + Math.floor(i / 4) * 8}" width="8" height="8" fill="${(i + Math.floor(i / 4)) % 2 ? "#fff" : "#111"}"/>`)}`,
      deco: () => fila(6, (i) => `<path class="dk" style="--k:${i % 5}" d="M196 ${30 + i * 10} H${376 - i * 20}" stroke="#fff" stroke-width="2" opacity="${0.9 - i * 0.12}"/>`) },
    // o flamingo rosa dos lagos de Cagliari
    cagliari: { pal: ["#002350", "#fff", "#fff", "#a50b1f"],
      sym: `<path d="M-4 22 V4 M2 22 V6" stroke="#e86a8a" stroke-width="2"/><ellipse cx="0" cy="2" rx="10" ry="6" fill="#f28fa8"/><path d="M8 0 Q16 -6 10 -14 Q6 -20 10 -22 Q14 -20 14 -16" stroke="#f28fa8" stroke-width="3" fill="none"/><path d="M14 -16 L18 -12" stroke="#111" stroke-width="2.4"/>`,
      deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${210 + i * 36} 60 q10 -10 22 -4 q-6 8 -22 4 Z" fill="#f28fa8"/>`) },
    // a Lanterna, o farol do porto de Gênova
    genoa: { pal: ["#002b5c", "#fff", "#a51b2b", "#fff"],
      sym: `<path d="M-8 22 L-6 2 H6 L8 22 Z M-6 2 L-5 -12 H5 L6 2 Z" fill="#fff"/><path d="M-4 -12 V-18 H4 V-12" fill="#fff"/><circle cy="-15" r="2.2" fill="#ffd23f"/><path d="M-8 -2 H8" stroke="#002b5c" stroke-width="1.6"/>`,
      deco: () => `${fila(2, (i) => `<path class="dk" style="--k:${i}" d="M290 30 L376 ${18 + i * 24}" stroke="#fff" stroke-width="${5 - i * 2}" opacity=".7"/>`)}<path class="dk" style="--k:2" d="M282 90 L284 40 H296 L298 90 Z" fill="#fff"/>` },
    // o azulejo esmaltado das fábricas de cerâmica de Sassuolo
    sassuolo: { pal: ["#111111", "#fff", "#00a752", "#fff"],
      sym: `<rect x="-18" y="-18" width="36" height="36" rx="3" fill="#fff"/><path d="M-18 0 Q0 -18 18 0 Q0 18 -18 0 Z" fill="#00a752"/><circle r="5" fill="#111"/>`,
      deco: () => fila(8, (i) => `<rect class="dk" style="--k:${i % 5}" x="${206 + (i % 4) * 42}" y="${i > 3 ? 54 : 18}" width="34" height="30" rx="2" fill="none" stroke="#00a752" stroke-width="3"/>`) },
    // a rosácea da basílica barroca de Santa Croce
    lecce: { pal: ["#d71920", "#fff", "#fbe200", "#d71920"],
      sym: `<circle r="19" fill="#d71920"/>${fila(12, (i) => `<path d="M0 0 L0 -17" stroke="#fbe200" stroke-width="2" transform="rotate(${i * 30})"/>`)}<circle r="6" fill="#fbe200"/>`,
      deco: () => fila(4, (i) => `<circle class="dk" style="--k:${i}" cx="${222 + i * 44}" cy="50" r="16" fill="none" stroke="#fff" stroke-width="3"/>`) },
    // a cúpula de Brunelleschi, no alto de Florença
    fiorentina: { pal: ["#592c82", "#fff", "#fff", "#592c82"],
      sym: `<path d="M-18 20 V8 H18 V20 Z" fill="#592c82"/><path d="M-16 8 Q-14 -14 0 -16 Q14 -14 16 8 Z" fill="#c4553a"/><path d="M-8 8 Q-6 -10 0 -16 M8 8 Q6 -10 0 -16" stroke="#fff" stroke-width="1.4" fill="none"/><path d="M-3 -16 H3 V-22 H-3 Z" fill="#592c82"/>`,
      deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${206 + i * 34} 88 V64 Q${220 + i * 34} 50 ${234 + i * 34} 64 V88" stroke="#fff" stroke-width="3" fill="none"/>`) },
    // o anjo de ouro no alto do castelo de Údine
    udinese: { pal: ["#111111", "#fff", "#fff", "#111111"],
      sym: `<path d="M0 -14 L-4 20 H4 Z" fill="#111"/><circle cx="0" cy="-16" r="4" fill="#111"/><path d="M-2 -8 Q-18 -18 -20 -2 Q-10 -6 -2 -2 Z M2 -8 Q18 -18 20 -2 Q10 -6 2 -2 Z" fill="#111"/>`,
      deco: () => `<path class="dk" style="--k:0" d="M196 90 Q260 40 300 40 Q340 40 376 90 Z" fill="#fff" opacity=".4"/><path class="dk" style="--k:1" d="M280 42 V26 H312 V42 Z" fill="#fff"/>` },
    // o ferro de proa da gôndola
    venezia: { pal: ["#111111", "#f47a20", "#f47a20", "#111111"],
      sym: `<path d="M-4 22 V-14 Q-4 -22 4 -22 H10 V-18 H4 Q2 -18 2 -14 V22 Z" fill="#111"/>${[-8, -2, 4, 10].map((y) => `<path d="M2 ${y} H12" stroke="#111" stroke-width="3"/>`).join("")}`,
      deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M196 ${40 + i * 14} q22 -6 44 0 t44 0 t44 0 t44 0" stroke="#0a7d3c" stroke-width="3" fill="none"/>`) },
    // a violeta de Parma, a flor da cidade
    parma: { pal: ["#111111", "#ffd200", "#ffd200", "#111111"],
      sym: `${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-10" rx="7" ry="10" fill="#7a3fb0" transform="rotate(${a})"/>`).join("")}<circle r="5" fill="#ffd200"/>`,
      deco: () => fila(6, (i) => `<g class="dk" style="--k:${i % 5}" transform="translate(${212 + i * 30} ${50 + (i % 2) * 16})">${[0, 90, 180, 270].map((a) => `<ellipse cx="0" cy="-5" rx="3.4" ry="5" fill="#7a3fb0" transform="rotate(${a})"/>`).join("")}</g>`) },
  };
  for (const [id, g] of Object.entries(GOL)) if (mostra(id)) G.registra(id, { ...g, ...(CL[id].goleada ? { feito: [...CL[id].goleada, "maior vitória do clube em jogo oficial (Wikipédia)"] } : {}) });
})();
