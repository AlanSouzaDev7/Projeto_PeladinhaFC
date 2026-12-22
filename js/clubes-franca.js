/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 03675c12e0 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — França: cadastro, bordão e placar do GOL! de cada clube da Ligue 1
   Mesmo contrato dos outros países (docs/identidade-clube.md). Símbolos próprios, tirados da história do clube e da cidade,
   sem copiar o escudo. Fatos e fontes: dados/identidades/ligue-1.json. Cenas: js/hero-scenes-franca.js.
   Clube ainda não aprovado pelo dono só aparece na prévia.
   ========================================================================== */
(() => {
  "use strict";
  const ESPN = (id) => `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png`;
  // id, nome, sigla, nome curto, cidade, fundação, estádio, apelido, cores, camisa, id na ESPN, rival, maior vitória (null: sem número confiável)
  const L = [
    ["psg", "PSG", "PSG", "PSG", "Paris", 1970, "Parc des Princes", "Les Parisiens", ["#004170", "#da291c", "#ffffff"], "solid", 160, "olympique-de-marselha", [10, 0, "Côte Chaude", "1994"]],
    ["olympique-de-marselha", "Olympique de Marselha", "OMA", "Marselha", "Marselha", 1899, "Stade Vélodrome", "Les Phocéens", ["#2faee0", "#ffffff", "#0a2a4a"], "solid", 176, "psg", null],
    ["paris-fc", "Paris FC", "PFC", "Paris FC", "Paris", 1969, "Stade Jean-Bouin", "Les Parisiens", ["#0b1e3f", "#4a9fd8", "#ffffff"], "solid", 6851, "red-star", null],
    ["lyon", "Lyon", "OLY", "Lyon", "Lyon", 1950, "Groupama Stadium", "Les Gones", ["#1d3f8f", "#ffffff", "#da291c"], "solid", 167, "saint-etienne", [10, 0, "Ajaccio", "1954"]],
    ["monaco", "Monaco", "ASM", "Monaco", "Mônaco", 1924, "Stade Louis II", "Les Monégasques", ["#e2001a", "#ffffff", "#c8a24a"], "solid", 174, "nice", null],
    ["rennes", "Rennes", "REN", "Rennes", "Rennes", 1901, "Roazhon Park", "Les Rouge et Noir", ["#e13327", "#111111", "#ffffff"], "solid", 169, "nantes", null],
    ["lille", "Lille", "LIL", "Lille", "Lille", 1944, "Stade Pierre-Mauroy", "Les Dogues", ["#e01e13", "#1b2a5e", "#ffffff"], "solid", 166, "lens", null],
    ["lorient", "Lorient", "LOR", "Lorient", "Lorient", 1926, "Stade du Moustoir", "Les Merlus", ["#f58113", "#111111", "#ffffff"], "solid", 273, "brest", null],
    ["brest", "Brest", "BST", "Brest", "Brest", 1903, "Stade Francis-Le Blé", "Les Pirates", ["#e2001a", "#ffffff", "#111111"], "solid", 6997, "lorient", null],
    ["lens", "Lens", "RCL", "Lens", "Lens", 1906, "Stade Bollaert-Delelis", "Sang et Or", ["#fcd116", "#e2001a", "#111111"], "solid", 175, "lille", null],
    ["nice", "Nice", "NIC", "Nice", "Nice", 1904, "Allianz Riviera", "Les Aiglons", ["#e2001a", "#111111", "#ffffff"], "vstripes", 2502, "monaco", null],
    ["toulouse", "Toulouse", "TFC", "Toulouse", "Toulouse", 1970, "Stadium de Toulouse", "Les Violets", ["#5b2d8e", "#ffffff", "#111111"], "solid", 179, "bordeaux", null],
    ["le-mans", "Le Mans", "LEM", "Le Mans", "Le Mans", 1985, "Stade Marie-Marvingt", "Les Manceaux", ["#e2001a", "#f6d300", "#111111"], "solid", 2697, "angers", null],
    ["troyes", "Troyes", "TRO", "Troyes", "Troyes", 1986, "Stade de l'Aube", "Les Aubois", ["#0a4a9a", "#ffffff", "#111111"], "solid", 170, "reims", null],
    ["estrasburgo", "Estrasburgo", "STR", "Estrasburgo", "Estrasburgo", 1906, "Stade de la Meinau", "Le Racing", ["#009fe3", "#ffffff", "#111111"], "solid", 180, "metz", [10, 0, "Valenciennes", "1938"]],
    ["auxerre", "Auxerre", "AJA", "Auxerre", "Auxerre", 1905, "Stade de l'Abbé-Deschamps", "Les Auxerrois", ["#ffffff", "#0a3a8a", "#111111"], "solid", 172, "dijon", null],
    ["angers", "Angers", "ANG", "Angers", "Angers", 1919, "Stade Raymond-Kopa", "Le SCO", ["#111111", "#ffffff", "#c8a24a"], "vstripes", 7868, "le-mans", null],
    ["le-havre", "Le Havre", "HAC", "Le Havre", "Le Havre", 1884, "Stade Océane", "Les Ciel et Marine", ["#5aa9e6", "#0a2a5a", "#ffffff"], "solid", 3236, "caen", null],
  ];
  const APROVADOS = L.map((x) => x[0]); // todos aprovados pelo dono em 21/12/2026
  const mostra = (id) => !!window.PLACAR_CONFIG?.galeria || APROVADOS.includes(id);
  const CL = {};
  for (const [id, name, short, abbr, city, founded, stadium, nick, colors, kit, espn, rival, goleada] of L) {
    const c = { id, name, short, abbr, city, uf: "França", pais: "França", liga: "ligue-1", founded, stadium, nick, colors, kit, espn: String(espn), rival, goleada, extra: true, idol: null, nomes: [name] };
    Object.defineProperty(c, "logo", { enumerable: true, configurable: true, get: () => (window.PLACAR_CONFIG?.escudosOficiais === true ? ESPN(espn) : undefined) });
    CL[id] = Object.freeze(c);
  }
  if (window.CLUBES_EXTRA) for (const [id, c] of Object.entries(CL)) if (!window.CLUBES_EXTRA[id]) window.CLUBES_EXTRA[id] = c;
  window.CLUBES_FRANCA = Object.freeze(CL);
  (window.IDENTIDADES_MAO = window.IDENTIDADES_MAO || {}).franca = { nome: "França", liga: "ligue-1", clubes: CL, mostra };

  const MOTTO = { psg: "A torre acende", "olympique-de-marselha": "Sob a Boa Mãe", "paris-fc": "Barco no Sena", lyon: "Festa das Luzes", monaco: "A coroa do principado",
    rennes: "O arminho da Bretanha", lille: "Late, dogue!", lorient: "Rede cheia de merlus", brest: "Pompom vermelho, marinheiro!", lens: "Sangue e ouro dos terris",
    nice: "Cadeira azul na Promenade", toulouse: "Contagem para o espaço", "le-mans": "Faróis nas 24 Horas", troyes: "O gato da ruela", estrasburgo: "Volta, cegonha!",
    auxerre: "Descendo o Yonne", angers: "As torres listradas", "le-havre": "A lanterna de concreto" };
  for (const [id, m] of Object.entries(MOTTO)) if (mostra(id)) window.SCENES?.registraMotto?.(id, m);

  const G = window.GOALBUG;
  if (!G?.registra) return;
  const fila = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  const GOL = {
    psg: { pal: ["#004170", "#fff", "#da291c", "#fff"], // a Torre Eiffel
      sym: `<path d="M-16 22 Q-6 4 -4 -8 L-2 -24 H2 L4 -8 Q6 4 16 22 H8 Q0 10 -8 22 Z" fill="#fff"/><path d="M-8 4 H8 M-5 -8 H5" stroke="#004170" stroke-width="2"/>`,
      deco: () => fila(12, (i) => `<circle class="dk pop" style="--k:${i % 5}" cx="${206 + (i * 41) % 170}" cy="${14 + (i * 29) % 74}" r="2" fill="#fff"/>`) },
    "olympique-de-marselha": { pal: ["#0a2a4a", "#fff", "#2faee0", "#0a2a4a"], // a Boa Mãe dourada no alto da basílica
      sym: `<path d="M-10 22 V0 H10 V22 Z" fill="#e8e0d0"/><path d="M-4 0 V-12 Q0 -16 4 -12 V0 Z" fill="#d8b04a"/><circle cy="-16" r="3.4" fill="#d8b04a"/>`,
      deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${212 + i * 34} 86 V60 l8 -16 l8 16 V86" stroke="#fff" stroke-width="2" fill="none"/>`) },
    "paris-fc": { pal: ["#0b1e3f", "#fff", "#4a9fd8", "#0b1e3f"], // o lampião da ponte sobre o Sena
      sym: `<path d="M0 22 V-6" stroke="#d8b04a" stroke-width="3"/>${[-10, 0, 10].map((x) => `<circle cx="${x}" cy="-12" r="5" fill="#fff3c0"/>`).join("")}<path d="M-12 -6 H12" stroke="#d8b04a" stroke-width="2"/>`,
      deco: () => `<path class="dk" style="--k:0" d="M196 70 Q286 30 376 70" stroke="#fff" stroke-width="4" fill="none"/>${fila(4, (i) => `<path class="dk" style="--k:${i + 1}" d="M196 ${80 + i * 4} q22 -4 44 0 t44 0 t44 0 t44 0" stroke="#4a9fd8" stroke-width="2" fill="none"/>`)}` },
    lyon: { pal: ["#1d3f8f", "#fff", "#da291c", "#fff"], // a basílica de Fourvière iluminada na Festa das Luzes
      sym: `<path d="M-18 22 V2 H18 V22 Z" fill="#f2ead8"/><path d="M-18 2 V-10 H-12 V2 M12 2 V-10 H18 V2" fill="#f2ead8"/><path d="M-8 2 Q0 -14 8 2" fill="#f2ead8"/><rect x="-14" y="8" width="28" height="4" fill="#da291c"/>`,
      deco: () => fila(10, (i) => `<rect class="dk pop" style="--k:${i % 5}" x="${206 + i * 17}" y="${62 + (i % 2) * 8}" width="6" height="8" rx="1" fill="#ffd27a"/>`) },
    monaco: { pal: ["#e2001a", "#fff", "#fff", "#e2001a"], // a coroa do principado
      sym: `<path d="M-18 14 L-16 -10 L-8 2 L0 -16 L8 2 L16 -10 L18 14 Z" fill="#c8a24a"/><rect x="-18" y="14" width="36" height="6" fill="#c8a24a"/>${[-16, 0, 16].map((x, i) => `<circle cx="${x}" cy="${[-12, -18, -12][i]}" r="3" fill="#fff"/>`).join("")}`,
      deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${208 + i * 34} 78 h24 l-4 8 h-16 Z M${220 + i * 34} 78 V54 l10 20" fill="#fff" stroke="#fff" stroke-width="1.5"/>`) },
    rennes: { pal: ["#111111", "#fff", "#e13327", "#fff"], // o arminho da bandeira da Bretanha
      sym: `<path d="M0 -20 L-4 -8 L-12 -12 L-6 0 L-14 4 L-4 6 L-8 20 L0 10 L8 20 L4 6 L14 4 L6 0 L12 -12 L4 -8 Z" fill="#fff"/>`,
      deco: () => fila(9, (i) => `<rect class="dk" style="--k:${i % 5}" x="196" y="${10 + i * 9}" width="180" height="${i % 2 ? 0 : 5}" fill="#fff" opacity=".5"/>`) },
    lille: { pal: ["#1b2a5e", "#fff", "#e01e13", "#fff"], // o dogue, o cão de guarda
      sym: `<path d="M-14 -6 Q-16 -20 -6 -16 L6 -16 Q16 -20 14 -6 Q18 10 6 18 Q0 22 -6 18 Q-18 10 -14 -6 Z" fill="#fff"/><circle cx="-5" cy="-2" r="2.4" fill="#1b2a5e"/><circle cx="5" cy="-2" r="2.4" fill="#1b2a5e"/><ellipse cy="10" rx="5" ry="3.4" fill="#1b2a5e"/>`,
      deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${210 + i * 34} 88 V56 l10 -10 l10 10 V88" fill="#fff" opacity=".8"/>`) },
    lorient: { pal: ["#111111", "#fff", "#f58113", "#111111"], // o merlu, o peixe do porto
      sym: `<path d="M-20 0 Q-6 -12 12 -4 L20 -12 L18 0 L20 12 L12 4 Q-6 12 -20 0 Z" fill="#f58113"/><circle cx="-12" cy="-2" r="2" fill="#111"/>`,
      deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M196 ${30 + i * 16} h180" stroke="#fff" stroke-width="1.4" stroke-dasharray="4 6"/>`) },
    brest: { pal: ["#e2001a", "#fff", "#fff", "#e2001a"], // o chapéu de marinheiro com pompom vermelho
      sym: `<ellipse cy="6" rx="20" ry="7" fill="#fff"/><path d="M-14 6 Q-14 -10 0 -10 Q14 -10 14 6 Z" fill="#fff"/><rect x="-14" y="2" width="28" height="4" fill="#0a2a5a"/><circle cy="-14" r="5" fill="#e2001a" stroke="#fff" stroke-width="1.4"/>`,
      deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M196 ${40 + i * 14} q22 -6 44 0 t44 0 t44 0 t44 0" stroke="#fff" stroke-width="2" fill="none"/>`) },
    lens: { pal: ["#e2001a", "#fcd116", "#fcd116", "#e2001a"], // os dois terris, montanhas de rejeito das minas
      sym: `<path d="M-22 20 L-8 -12 L6 20 Z" fill="#fcd116"/><path d="M-2 20 L10 -4 L22 20 Z" fill="#111"/>`,
      deco: () => `<path class="dk" style="--k:0" d="M220 90 L270 20 L320 90 Z" fill="#fcd116" opacity=".6"/><path class="dk" style="--k:1" d="M290 90 L330 40 L370 90 Z" fill="#fcd116" opacity=".4"/>` },
    nice: { pal: ["#111111", "#fff", "#e2001a", "#fff"], // a cadeira azul da Promenade des Anglais
      sym: `<path d="M-12 -18 Q-10 0 -12 4 H12 L14 -6 Q10 -2 -4 -4 L-8 -18 Z" fill="#1d6bb5"/><path d="M-12 4 L-16 20 M12 4 L16 20 M-12 4 L12 4" stroke="#ddd" stroke-width="2.4"/>`,
      deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M196 ${46 + i * 12} q22 -6 44 0 t44 0 t44 0 t44 0" stroke="#5ab0e0" stroke-width="3" fill="none"/>`) },
    toulouse: { pal: ["#5b2d8e", "#fff", "#fff", "#5b2d8e"], // o foguete da Cidade do Espaço
      sym: `<path d="M0 -22 Q8 -12 8 6 H-8 Q-8 -12 0 -22 Z" fill="#fff"/><path d="M-8 2 L-14 14 L-8 10 Z M8 2 L14 14 L8 10 Z" fill="#fff"/><path d="M-4 10 Q0 22 4 10 Z" fill="#ffb04a"/><circle cy="-6" r="3" fill="#5b2d8e"/>`,
      deco: () => fila(10, (i) => `<circle class="dk pop" style="--k:${i % 5}" cx="${206 + (i * 37) % 170}" cy="${14 + (i * 31) % 72}" r="${1.4 + (i % 2)}" fill="#fff"/>`) },
    "le-mans": { pal: ["#111111", "#f6d300", "#e2001a", "#fff"], // o relógio das 24 Horas
      sym: `<circle r="19" fill="none" stroke="#f6d300" stroke-width="3"/><text y="6" text-anchor="middle" font-size="16" font-weight="900" fill="#fff" font-family="system-ui">24</text>`,
      deco: () => fila(6, (i) => `<path class="dk" style="--k:${i % 5}" d="M196 ${30 + i * 10} H${376 - i * 18}" stroke="${i % 2 ? "#e2001a" : "#f6d300"}" stroke-width="2"/>`) },
    troyes: { pal: ["#0a4a9a", "#fff", "#fff", "#0a4a9a"], // o gato da Ruelle des Chats
      sym: `<path d="M-12 20 Q-16 4 -8 -4 L-10 -18 L-2 -10 H2 L10 -18 L8 -4 Q16 4 12 20 Z" fill="#fff"/><path d="M12 16 Q24 10 18 -2" stroke="#fff" stroke-width="3" fill="none"/>`,
      deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${208 + i * 34} 88 V50 H${232 + i * 34} V88 M${208 + i * 34} 62 H${232 + i * 34} M${220 + i * 34} 50 V88" stroke="#fff" stroke-width="2" fill="none"/>`) },
    estrasburgo: { pal: ["#009fe3", "#111111", "#fff", "#111111"], // a cegonha da Alsácia
      sym: `<path d="M-18 0 Q-4 -8 8 -4 L22 -8 L10 0 Q0 6 -18 0 Z" fill="#fff"/><path d="M-18 0 Q-8 6 -2 2" fill="#111"/><path d="M8 -4 Q12 -14 16 -16" stroke="#fff" stroke-width="3" fill="none"/><path d="M16 -16 L24 -14" stroke="#e2001a" stroke-width="2.4"/><path d="M-2 4 V20 M2 4 V20" stroke="#e2001a" stroke-width="1.6"/>`,
      deco: () => `<path class="dk" style="--k:0" d="M290 90 V30 L298 4 L306 30 V90 Z" fill="#fff" opacity=".8"/>` },
    auxerre: { pal: ["#0a3a8a", "#fff", "#fff", "#0a3a8a"], // a barcaça no rio Yonne
      sym: `<path d="M-22 4 H22 L16 14 H-16 Z" fill="#fff"/><rect x="-8" y="-6" width="16" height="10" fill="#fff"/><rect x="-4" y="-3" width="4" height="4" fill="#0a3a8a"/>`,
      deco: () => `<path class="dk" style="--k:0" d="M260 70 V30 L268 14 L276 30 V70 Z" fill="#fff" opacity=".8"/>${fila(3, (i) => `<path class="dk" style="--k:${i + 1}" d="M196 ${76 + i * 5} q22 -4 44 0 t44 0 t44 0 t44 0" stroke="#fff" stroke-width="2" fill="none"/>`)}` },
    angers: { pal: ["#111111", "#fff", "#fff", "#111111"], // a torre listrada do castelo de Angers
      sym: `<path d="M-12 22 L-10 -14 H10 L12 22 Z" fill="#fff"/>${[-8, 0, 8, 16].map((y) => `<rect x="-11" y="${y - 4}" width="22" height="3" fill="#111"/>`).join("")}<path d="M-12 -14 V-20 H-6 V-16 H-2 V-20 H2 V-16 H6 V-20 H12 V-14 Z" fill="#fff"/>`,
      deco: () => fila(5, (i) => `<rect class="dk" style="--k:${i}" x="${208 + i * 34}" y="40" width="20" height="50" fill="#fff" opacity=".7"/>`) },
    "le-havre": { pal: ["#0a2a5a", "#fff", "#5aa9e6", "#0a2a5a"], // a torre-lanterna da igreja de Saint-Joseph
      sym: `<path d="M-8 22 V-6 L-4 -22 H4 L8 -6 V22 Z" fill="#e8e4dc"/>${[-14, -6, 2, 10].map((y) => `<rect x="-6" y="${y}" width="12" height="3" fill="#ffd27a"/>`).join("")}`,
      deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M196 ${46 + i * 12} q22 -6 44 0 t44 0 t44 0 t44 0" stroke="#5aa9e6" stroke-width="2" fill="none"/>`) },
  };
  for (const [id, g] of Object.entries(GOL)) if (mostra(id)) G.registra(id, { ...g, ...(CL[id].goleada ? { feito: [...CL[id].goleada, "maior vitória do clube em jogo oficial (Wikipédia)"] } : {}) });
})();
