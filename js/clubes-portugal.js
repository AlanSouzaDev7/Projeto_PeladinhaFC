/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 962d463f14 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — Portugal: cadastro, bordão e placar do GOL! de cada clube da Liga Portugal
   Mesmo contrato dos outros países (docs/identidade-clube.md). Símbolos próprios, tirados da história do clube e da cidade,
   sem copiar o escudo. Fatos e fontes: dados/identidades/liga-portugal.json. Cenas: js/hero-scenes-portugal.js.
   Clube ainda não aprovado pelo dono só aparece na prévia.
   ========================================================================== */
(() => {
  "use strict";
  const ESPN = (id) => `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png`;
  // id, nome, sigla, nome curto, cidade, fundação, estádio, apelido, cores, camisa, id na ESPN, rival, maior vitória (null: sem número confiável)
  const L = [
    ["porto", "Porto", "FCP", "Porto", "Porto", 1893, "Estádio do Dragão", "Dragões", ["#003893", "#ffffff", "#111111"], "vstripes", 437, "benfica", [19, 1, "Coimbrões", "1933"]],
    ["benfica", "Benfica", "SLB", "Benfica", "Lisboa", 1904, "Estádio da Luz", "Águias", ["#e2001a", "#ffffff", "#111111"], "solid", 1929, "sporting", [15, 0, "Lisboa FC", "1911"]],
    ["sporting", "Sporting", "SPO", "Sporting", "Lisboa", 1906, "Estádio José Alvalade", "Leões", ["#008057", "#ffffff", "#111111"], "hstripes", 2250, "benfica", [21, 0, "Mindelense", "1971"]],
    ["santa-clara", "Santa Clara", "SCL", "Santa Clara", "Ponta Delgada", 1921, "Estádio de São Miguel", "Açorianos", ["#e2001a", "#ffffff", "#111111"], "solid", 12215, "maritimo", null],
    ["gil-vicente", "Gil Vicente", "GIL", "Gil Vicente", "Barcelos", 1924, "Estádio Cidade de Barcelos", "Galos", ["#e2001a", "#0a2a6a", "#ffffff"], "solid", 3699, "braga", null],
    ["arouca", "Arouca", "ARO", "Arouca", "Arouca", 1951, "Estádio Municipal de Arouca", "Arouquenses", ["#f6d300", "#0a3a8a", "#111111"], "solid", 15784, "feirense", null],
    ["braga", "Braga", "BRG", "Braga", "Braga", 1921, "Estádio Municipal de Braga", "Arsenalistas", ["#e2001a", "#ffffff", "#111111"], "solid", 2994, "vitoria-de-guimaraes", null],
    ["academico-de-viseu", "Académico de Viseu", "VIS", "Viseu", "Viseu", 1914, "Estádio do Fontelo", "Viriatos", ["#111111", "#ffffff", "#c8a24a"], "solid", 21607, "tondela", null],
    ["alverca", "Alverca", "ALV", "Alverca", "Alverca do Ribatejo", 1939, "Complexo do FC Alverca", "Ribatejanos", ["#0a3a8a", "#ffffff", "#e2001a"], "solid", 21613, "vilafranquense", null],
    ["famalicao", "Famalicão", "FAM", "Famalicão", "Vila Nova de Famalicão", 1931, "Estádio Municipal 22 de Junho", "Famalicenses", ["#0a2a5a", "#ffffff", "#111111"], "solid", 12698, "gil-vicente", null],
    ["nacional-da-madeira", "Nacional da Madeira", "NAC", "Nacional", "Funchal", 1910, "Estádio da Madeira", "Alvinegros", ["#111111", "#ffffff", "#c8a24a"], "vstripes", 3472, "maritimo", null],
    ["moreirense", "Moreirense", "MOR", "Moreirense", "Moreira de Cónegos", 1938, "Estádio Comendador Joaquim de Almeida Freitas", "Cónegos", ["#1a7a3a", "#ffffff", "#111111"], "solid", 3696, "vitoria-de-guimaraes", null],
    ["estrela-da-amadora", "Estrela da Amadora", "EST", "Estrela", "Amadora", 1932, "Estádio José Gomes", "Tricolores", ["#e2001a", "#1a7a3a", "#ffffff"], "solid", 21610, "casa-pia", null],
    ["vitoria-de-guimaraes", "Vitória de Guimarães", "VSC", "Vitória", "Guimarães", 1922, "Estádio D. Afonso Henriques", "Conquistadores", ["#ffffff", "#111111", "#c8a24a"], "solid", 5309, "braga", null],
    ["rio-ave", "Rio Ave", "RAV", "Rio Ave", "Vila do Conde", 1939, "Estádio do Rio Ave", "Vilacondenses", ["#1a7a3a", "#ffffff", "#111111"], "vstripes", 3822, "varzim", null],
    ["casa-pia", "Casa Pia", "CPI", "Casa Pia", "Lisboa", 1920, "Estádio Pina Manique", "Gansos", ["#111111", "#ffffff", "#c8a24a"], "solid", 21581, "estrela-da-amadora", null],
    ["maritimo", "Marítimo", "MAR", "Marítimo", "Funchal", 1910, "Estádio do Marítimo", "Verde-Rubros", ["#1a7a3a", "#e2001a", "#ffffff"], "vstripes", 552, "nacional-da-madeira", null],
    ["estoril", "Estoril", "ETL", "Estoril", "Estoril", 1939, "Estádio António Coimbra da Mota", "Canarinhos", ["#f6d300", "#0a3a8a", "#111111"], "hstripes", 12216, "casa-pia", null],
  ];
  const APROVADOS = L.map((x) => x[0]); // todos aprovados pelo dono em 21/12/2026
  const mostra = (id) => !!window.PLACAR_CONFIG?.galeria || APROVADOS.includes(id);
  const CL = {};
  for (const [id, name, short, abbr, city, founded, stadium, nick, colors, kit, espn, rival, goleada] of L) {
    const c = { id, name, short, abbr, city, uf: "Portugal", pais: "Portugal", liga: "liga-portugal", founded, stadium, nick, colors, kit, espn: String(espn), rival, goleada, extra: true, idol: null, nomes: [name] };
    Object.defineProperty(c, "logo", { enumerable: true, configurable: true, get: () => (window.PLACAR_CONFIG?.escudosOficiais === true ? ESPN(espn) : undefined) });
    CL[id] = Object.freeze(c);
  }
  if (window.CLUBES_EXTRA) for (const [id, c] of Object.entries(CL)) if (!window.CLUBES_EXTRA[id]) window.CLUBES_EXTRA[id] = c;
  window.CLUBES_PORTUGAL = Object.freeze(CL);
  (window.IDENTIDADES_MAO = window.IDENTIDADES_MAO || {}).portugal = { nome: "Portugal", liga: "liga-portugal", clubes: CL, mostra };

  const MOTTO = { porto: "O dragão da Ribeira", benfica: "Voa sobre a Luz", sporting: "O rugido de Alvalade", "santa-clara": "Hortênsias dos Açores", "gil-vicente": "Canta, galo de Barcelos!",
    arouca: "A ponte suspensa", braga: "Sobe a escadaria", "academico-de-viseu": "A lança de Viriato", alverca: "O barrete do campino", famalicao: "O fio das fábricas",
    "nacional-da-madeira": "Desce o carro de cesto", moreirense: "O sino dos Cónegos", "estrela-da-amadora": "Cai a estrela", "vitoria-de-guimaraes": "Aqui nasceu Portugal",
    "rio-ave": "A nau de Vila do Conde", "casa-pia": "A torre de Belém", maritimo: "A flor-ave-do-paraíso", estoril: "Sol na praia de Estoril" };
  for (const [id, m] of Object.entries(MOTTO)) if (mostra(id)) window.SCENES?.registraMotto?.(id, m);

  const G = window.GOALBUG;
  if (!G?.registra) return;
  const fila = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  const GOL = {
    porto: { pal: ["#003893", "#fff", "#fff", "#003893"], // o dragão
      sym: `<path d="M-20 10 Q-12 -10 4 -8 L14 -18 L12 -6 Q20 -2 18 8 L10 4 Q4 14 -8 12 Q-14 20 -20 10 Z" fill="#fff"/><path d="M-6 -6 L-2 -16 L2 -8 L6 -18 L8 -6" fill="#fff"/><circle cx="10" cy="-4" r="1.6" fill="#003893"/>`,
      deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${210 + i * 34} 70 l8 -18 l8 18" stroke="#fff" stroke-width="3" fill="none"/>`) },
    benfica: { pal: ["#e2001a", "#fff", "#fff", "#e2001a"], // a águia Vitória sobre o estádio
      sym: `<path d="M0 -6 L-6 -20 L-24 -14 L-12 -4 L-22 4 L-6 2 L0 20 L6 2 L22 4 L12 -4 L24 -14 L6 -20 Z" fill="#fff"/><circle cy="-8" r="3" fill="#e2001a"/>`,
      deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M${214 + i * 44} 90 V40 M${206 + i * 44} 40 H${222 + i * 44}" stroke="#fff" stroke-width="3"/>`) },
    sporting: { pal: ["#008057", "#fff", "#fff", "#008057"], // o leão que ruge
      sym: `<circle r="18" fill="#c8a24a"/><circle r="11" fill="#f2c45a"/><circle cx="-4" cy="-3" r="1.6" fill="#111"/><circle cx="4" cy="-3" r="1.6" fill="#111"/><path d="M-4 5 Q0 9 4 5" stroke="#111" stroke-width="1.6" fill="none"/>`,
      deco: () => fila(6, (i) => `<rect class="dk" style="--k:${i % 5}" x="196" y="${12 + i * 14}" width="180" height="7" fill="#fff" opacity=".6"/>`) },
    "santa-clara": { pal: ["#e2001a", "#fff", "#fff", "#e2001a"], // a hortênsia azul dos Açores
      sym: `${[[-8, -8], [8, -8], [0, 0], [-10, 6], [10, 6], [0, -16], [0, 12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#5a8ae0"/>`).join("")}<circle r="3" fill="#fff"/>`,
      deco: () => `<ellipse class="dk" style="--k:0" cx="250" cy="70" rx="40" ry="12" fill="#2a8ac0"/><ellipse class="dk" style="--k:1" cx="330" cy="70" rx="40" ry="12" fill="#3aa06a"/>` },
    "gil-vicente": { pal: ["#0a2a6a", "#fff", "#e2001a", "#fff"], // o galo de Barcelos
      sym: `<path d="M-14 18 Q-18 -2 -4 -6 L-2 -16 Q4 -22 8 -14 L14 -12 L8 -8 Q16 0 10 12 Q2 20 -14 18 Z" fill="#111"/><path d="M-2 -18 Q2 -24 6 -18" fill="#e2001a"/>${[[-6, 4], [2, 8], [-2, 12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#f6d300"/>`).join("")}<path d="M-4 0 Q2 -2 6 2" stroke="#e2001a" stroke-width="2" fill="none"/>`,
      deco: () => fila(8, (i) => `<path class="dk pop" style="--k:${i % 5}" d="M${206 + i * 22} ${30 + (i % 3) * 18} l6 -6 l6 6 l-6 6 Z" fill="${["#e2001a", "#f6d300", "#1d6bb5"][i % 3]}"/>`) },
    arouca: { pal: ["#0a3a8a", "#fff", "#f6d300", "#0a3a8a"], // a ponte suspensa sobre o rio Paiva
      sym: `<path d="M-22 -8 Q0 14 22 -8" stroke="#fff" stroke-width="3" fill="none"/><path d="M-22 -14 V20 M22 -14 V20" stroke="#fff" stroke-width="3"/>${[-12, -4, 4, 12].map((x) => `<path d="M${x} ${-8 + 16 * (1 - (x / 22) ** 2) * 0.6} V-10" stroke="#fff" stroke-width="1"/>`).join("")}`,
      deco: () => `<path class="dk" style="--k:0" d="M196 30 L250 90 M376 30 L320 90" stroke="#fff" stroke-width="3"/>` },
    braga: { pal: ["#e2001a", "#fff", "#fff", "#e2001a"], // a escadaria em zigue-zague do Bom Jesus
      sym: `<path d="M-18 20 L-6 10 L-18 0 L-6 -10 L-18 -20 M18 20 L6 10 L18 0 L6 -10 L18 -20" stroke="#fff" stroke-width="3" fill="none"/><path d="M-4 -22 H4 V-14 H-4 Z" fill="#fff"/>`,
      deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${300 - i * 10} ${90 - i * 16} h${20 + i * 20}" stroke="#fff" stroke-width="3"/>`) },
    "academico-de-viseu": { pal: ["#111111", "#fff", "#c8a24a", "#111111"], // a lança e o escudo redondo de Viriato
      sym: `<circle cx="-4" cy="4" r="14" fill="#c8a24a"/><circle cx="-4" cy="4" r="5" fill="#111"/><path d="M14 22 L-2 -22" stroke="#fff" stroke-width="2.6"/><path d="M-2 -22 L-6 -12 L2 -14 Z" fill="#fff"/>`,
      deco: () => fila(5, (i) => `<path class="dk" style="--k:${i}" d="M${214 + i * 34} 88 L${226 + i * 34} 30" stroke="#c8a24a" stroke-width="2"/>`) },
    alverca: { pal: ["#0a3a8a", "#fff", "#e2001a", "#fff"], // o barrete verde do campino do Ribatejo
      sym: `<path d="M-16 14 Q-14 -10 6 -14 Q18 -12 14 -2 Q10 6 2 4 L-4 14 Z" fill="#1a7a3a"/><path d="M14 -2 Q18 4 14 10" stroke="#e2001a" stroke-width="3" fill="none"/><rect x="-18" y="12" width="22" height="4" fill="#e2001a"/>`,
      deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M196 ${60 + i * 8} Q286 ${40 + i * 8} 376 ${60 + i * 8}" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/>`) },
    famalicao: { pal: ["#0a2a5a", "#fff", "#fff", "#0a2a5a"], // o carretel de linha das fábricas têxteis
      sym: `<rect x="-14" y="-20" width="28" height="6" rx="2" fill="#c8a24a"/><rect x="-14" y="14" width="28" height="6" rx="2" fill="#c8a24a"/><rect x="-10" y="-14" width="20" height="28" fill="#fff"/>${[-8, -2, 4, 10].map((y) => `<path d="M-10 ${y} H10" stroke="#0a2a5a" stroke-width="1.4"/>`).join("")}`,
      deco: () => `<path class="dk" style="--k:0" d="M196 50 C240 10 300 90 376 40" stroke="#fff" stroke-width="2" fill="none"/>` },
    "nacional-da-madeira": { pal: ["#111111", "#fff", "#fff", "#111111"], // o carro de cesto do Monte
      sym: `<path d="M-18 4 Q-18 -10 -4 -10 H16 V4 Z" fill="#c89a5a"/>${[-12, -4, 4, 12].map((x) => `<path d="M${x} -10 V4" stroke="#8a5a2a" stroke-width="2"/>`).join("")}<path d="M-20 8 H22" stroke="#5a3a1a" stroke-width="3"/><path d="M-14 -10 Q-10 -20 -2 -18" stroke="#fff" stroke-width="2" fill="none"/>`,
      deco: () => `<path class="dk" style="--k:0" d="M196 20 L376 90" stroke="#fff" stroke-width="4"/>` },
    moreirense: { pal: ["#1a7a3a", "#fff", "#fff", "#1a7a3a"], // o sino da torre da igreja
      sym: `<path d="M-14 14 Q-14 -14 0 -16 Q14 -14 14 14 Z" fill="#c8a24a"/><rect x="-18" y="12" width="36" height="5" rx="2" fill="#c8a24a"/><circle cy="20" r="4" fill="#c8a24a"/><path d="M0 -16 V-22" stroke="#c8a24a" stroke-width="3"/>`,
      deco: () => fila(3, (i) => `<path class="dk" style="--k:${i}" d="M${240 + i * 10} 50 a${20 + i * 14} ${20 + i * 14} 0 0 1 ${60 - i * 4} 0" stroke="#fff" stroke-width="2" fill="none"/>`) },
    "estrela-da-amadora": { pal: ["#1a7a3a", "#fff", "#e2001a", "#fff"], // a estrela cadente
      sym: `<path d="M0 -20 L5 -6 L20 -6 L8 3 L12 18 L0 9 L-12 18 L-8 3 L-20 -6 L-5 -6 Z" fill="#fff"/>`,
      deco: () => `<path class="dk" style="--k:0" d="M376 14 L250 70" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>` },
    "vitoria-de-guimaraes": { pal: ["#111111", "#fff", "#fff", "#111111"], // a espada de D. Afonso Henriques
      sym: `<path d="M0 -22 L3 -18 V8 H-3 V-18 Z" fill="#ddd"/><path d="M-12 8 H12 V12 H-12 Z" fill="#c8a24a"/><path d="M-2 12 V20 H2 V12 Z" fill="#8a5a2a"/><circle cy="22" r="2.6" fill="#c8a24a"/>`,
      deco: () => fila(6, (i) => `<rect class="dk" style="--k:${i % 5}" x="${210 + i * 28}" y="${i % 2 ? 54 : 46}" width="18" height="${i % 2 ? 36 : 44}" fill="#fff" opacity=".7"/>`) },
    "rio-ave": { pal: ["#1a7a3a", "#fff", "#fff", "#1a7a3a"], // a nau dos estaleiros de Vila do Conde
      sym: `<path d="M-20 6 H20 L14 16 H-14 Z" fill="#8a5a2a"/><path d="M-2 6 V-20" stroke="#fff" stroke-width="2"/><path d="M-2 -18 Q12 -12 -2 -2 Z M-2 -4 Q-14 0 -2 4" fill="#fff"/><path d="M-6 -12 H2" stroke="#e2001a" stroke-width="2"/>`,
      deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M196 ${50 + i * 12} q22 -6 44 0 t44 0 t44 0 t44 0" stroke="#fff" stroke-width="2" fill="none"/>`) },
    "casa-pia": { pal: ["#111111", "#fff", "#c8a24a", "#111111"], // a Torre de Belém
      sym: `<rect x="-10" y="-6" width="20" height="26" fill="#f2ead8"/><rect x="-6" y="-18" width="12" height="12" fill="#f2ead8"/>${[-8, 0, 8].map((x) => `<circle cx="${x}" cy="-8" r="2.4" fill="#f2ead8"/>`).join("")}<path d="M-4 6 Q0 0 4 6 V12 H-4 Z" fill="#111"/>`,
      deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M196 ${60 + i * 8} q22 -5 44 0 t44 0 t44 0 t44 0" stroke="#fff" stroke-width="2" fill="none"/>`) },
    maritimo: { pal: ["#1a7a3a", "#fff", "#e2001a", "#fff"], // a estrelícia, a flor-ave-do-paraíso da Madeira
      sym: `<path d="M-18 10 Q-4 0 14 2 L-10 14 Z" fill="#1a6a8a"/><path d="M-6 4 L4 -20 L8 -4 Z" fill="#f58113"/><path d="M0 4 L14 -14 L12 2 Z" fill="#f6a313"/><path d="M4 6 L20 -4 L14 8 Z" fill="#3a5ab0"/><path d="M-14 12 L-16 22" stroke="#1a7a3a" stroke-width="3"/>`,
      deco: () => fila(10, (i) => `<circle class="dk pop" style="--k:${i % 5}" cx="${206 + (i * 37) % 170}" cy="${60 + (i * 11) % 28}" r="2.4" fill="#ffd27a"/>`) },
    estoril: { pal: ["#0a3a8a", "#fff", "#f6d300", "#0a3a8a"], // o guarda-sol da praia
      sym: `<path d="M-20 0 Q0 -24 20 0 Z" fill="#f6d300"/><path d="M-10 0 Q0 -22 10 0" stroke="#0a3a8a" stroke-width="2" fill="none"/><path d="M0 0 V22" stroke="#fff" stroke-width="2.4"/>`,
      deco: () => fila(4, (i) => `<path class="dk" style="--k:${i}" d="M196 ${50 + i * 12} q22 -6 44 0 t44 0 t44 0 t44 0" stroke="#5ab0e0" stroke-width="3" fill="none"/>`) },
  };
  for (const [id, g] of Object.entries(GOL)) if (mostra(id)) G.registra(id, { ...g, ...(CL[id].goleada ? { feito: [...CL[id].goleada, "maior vitória do clube em jogo oficial (Wikipédia)"] } : {}) });
})();
