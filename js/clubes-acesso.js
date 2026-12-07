/* © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Autor: Alan Evangelista de Souza Martins. Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* ==========================================================================
   Entre Linhas — clubes da Série B e os que sobem para a Série A (temporada 2027)
   Mesma identidade dos 20 da Série A: cores, sigla, bordão, o placar do GOL! (faixa, base, símbolo do mascote no
   lugar do "O" e a arte da faixa) e a cena de abertura em canvas (js/hero-scenes-acesso.js).
   Dados conferidos na Wikipédia em português (fundação, estádio, apelidos e mascote) e nos sites oficiais (cores);
   listas de 2027 conferidas no ge (03/12/2026): sobem Novorizontino, Juventude, Fortaleza e Vila Nova; a Série B 2027
   tem os 4 que caíram da A (que já têm identidade em js/goal-bug.js e js/hero-scenes-clubes.js), 12 que ficaram e
   Maringá, Ferroviária, Santa Cruz e Inter de Limeira, que sobem da Série C.
   As animações ficam só nas Séries A e B: quem cai para a C deixa de ter cena (serie: null).
   Escudo oficial só com PLACAR_CONFIG.escudosOficiais = true (como os da Série A); sem a opção, o escudo desenhado.
   ========================================================================== */
(() => {
  "use strict";
  const ESPN = (id) => (id ? `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png` : null);
  // id, nome, sigla (3 letras), nome curto, cidade, UF, fundação, estádio, apelido, cores, camisa, id ESPN, divisão em 2027, outros nomes
  const L = [
    ["novorizontino", "Grêmio Novorizontino", "NOV", "Novorizontino", "Novo Horizonte", "SP", 2010, "Jorjão (Jorge Ismael de Biasi)", "Tigre do Vale", ["#ffd200", "#111111", "#ffffff"], "solid", 18127, "A", ["Novorizontino", "Grêmio Novorizontino", "Furia Novorizontino"]],
    ["juventude", "Juventude", "JUV", "Juventude", "Caxias do Sul", "RS", 1913, "Alfredo Jaconi", "Papo", ["#00843d", "#ffffff", "#0b3d1f"], "vstripes", 6270, "A", ["Juventude", "EC Juventude"]],
    ["vila-nova", "Vila Nova", "VIL", "Vila Nova", "Goiânia", "GO", 1943, "Onésio Brasileiro Alvarenga", "Tigrão", ["#d2001f", "#ffffff", "#5a000d"], "solid", 9973, "A", ["Vila Nova", "Vila Nova-GO"]],
    ["fortaleza", "Fortaleza", "FOR", "Fortaleza", "Fortaleza", "CE", 1918, "Arena Castelão", "Leão do Pici", ["#d2232a", "#0b3c8c", "#ffffff"], "hoops", 6272, "A", ["Fortaleza", "Fortaleza EC"]],
    ["criciuma", "Criciúma", "CRI", "Criciúma", "Criciúma", "SC", 1947, "Heriberto Hülse", "Tigre", ["#f6c400", "#111111", "#ffffff"], "solid", 9971, "B", ["Criciúma", "Criciuma"]],
    ["atletico-go", "Atlético Goianiense", "ACG", "Atlético-GO", "Goiânia", "GO", 1937, "Antônio Accioly", "Dragão", ["#c8102e", "#111111", "#ffffff"], "vstripes", 10357, "B", ["Atlético Goianiense", "Atlético-GO", "Atletico Goianiense"]],
    ["crb", "CRB", "CRB", "CRB", "Maceió", "AL", 1912, "Rei Pelé", "Galo da Pajuçara", ["#d2001f", "#ffffff", "#7a0012"], "hoops", 9970, "B", ["CRB", "Clube de Regatas Brasil"]],
    ["goias", "Goiás", "GOI", "Goiás", "Goiânia", "GO", 1943, "Serrinha (Hailé Pinheiro)", "Verdão da Serra", ["#00843d", "#ffffff", "#00502a"], "solid", 3395, "B", ["Goiás", "Goias"]],
    ["sport", "Sport", "SPT", "Sport", "Recife", "PE", 1905, "Ilha do Retiro", "Leão da Ilha", ["#d2001f", "#111111", "#d9b14a"], "hoops", 7635, "B", ["Sport", "Sport Recife", "Sport Club do Recife"]],
    ["operario-pr", "Operário Ferroviário", "OPE", "Operário-PR", "Ponta Grossa", "PR", 1912, "Germano Krüger", "Fantasma", ["#111111", "#ffffff", "#8a8a8a"], "vstripes", 18187, "B", ["Operário PR", "Operário-PR", "Operário Ferroviário"]],
    ["sao-bernardo", "São Bernardo", "SBE", "São Bernardo", "São Bernardo do Campo", "SP", 2004, "Primeiro de Maio", "Tigre do ABC", ["#ffd200", "#111111", "#ffffff"], "band", 11268, "B", ["São Bernardo", "Sao Bernardo", "São Bernardo FC"]],
    ["botafogo-sp", "Botafogo-SP", "BSP", "Botafogo-SP", "Ribeirão Preto", "SP", 1918, "Santa Cruz", "Pantera", ["#d2001f", "#ffffff", "#111111"], "tri", 10281, "B", ["Botafogo-SP", "Botafogo SP", "Botafogo (Ribeirão Preto)"]],
    ["athletic", "Athletic Club", "ATH", "Athletic", "São João del-Rei", "MG", 1909, "Joaquim Portugal", "Esquadrão de Aço", ["#111111", "#ffffff", "#9a9a9a"], "vstripes", 20851, "B", ["Athletic", "Athletic Club"]],
    ["cuiaba", "Cuiabá", "CUI", "Cuiabá", "Cuiabá", "MT", 2001, "Arena Pantanal", "Dourado", ["#00843d", "#ffd200", "#00502a"], "solid", 17313, "B", ["Cuiabá", "Cuiaba"]],
    ["nautico", "Náutico", "NAU", "Náutico", "Recife", "PE", 1901, "Aflitos", "Timbu", ["#d2001f", "#ffffff", "#7a0012"], "vstripes", 7633, "B", ["Náutico", "Nautico"]],
    ["ceara", "Ceará", "CEA", "Ceará", "Fortaleza", "CE", 1914, "Arena Castelão", "Vozão", ["#111111", "#ffffff", "#7a7a7a"], "vstripes", 9969, "B", ["Ceará", "Ceara"]],
    ["maringa", "Maringá", "MAR", "Maringá", "Maringá", "PR", 2010, "Willie Davids", "Dogão", ["#111111", "#00843d", "#ffffff"], "band", 17715, "B", ["Maringá", "Maringa", "Maringá FC"]],
    ["santa-cruz", "Santa Cruz", "STC", "Santa Cruz", "Recife", "PE", 1914, "Arruda", "Cobra Coral", ["#d2001f", "#111111", "#ffffff"], "band", 4929, "B", ["Santa Cruz", "Santa Cruz-PE"]],
    ["ferroviaria", "Ferroviária", "FER", "Ferroviária", "Araraquara", "SP", 1950, "Fonte Luminosa", "Locomotiva", ["#7a1c2b", "#ffffff", "#3d0b14"], "solid", 17326, "B", ["Ferroviária", "Ferroviaria"]],
    ["inter-limeira", "Inter de Limeira", "INT", "Inter de Limeira", "Limeira", "SP", 1913, "Limeirão (Major José Levy Sobrinho)", "Leão da Paulista", ["#111111", "#ffffff", "#f39200"], "vstripes", null, "B", ["Inter de Limeira", "Internacional de Limeira"]],
  ];
  const CLUBES = {};
  for (const [id, name, short, abbr, city, uf, founded, stadium, nick, colors, kit, espn, serie, nomes] of L) {
    const c = { id, name, short, abbr, city, uf, founded, stadium, nick, colors, kit, espn: espn ? String(espn) : null, serie, nomes, extra: true, idol: null };
    // escudo oficial (ESPN) só com a opção ligada, igual aos clubes da Série A (js/data.js)
    Object.defineProperty(c, "logo", { enumerable: true, configurable: true, get: () => (window.PLACAR_CONFIG?.escudosOficiais === true ? ESPN(espn) || undefined : undefined) });
    CLUBES[id] = Object.freeze(c);
  }
  // os que caíram da Série A para a B em 2027 continuam com a identidade de sempre (estão em js/data.js até a virada)
  const CAIRAM_DA_A = ["botafogo", "internacional", "remo", "chapecoense"];
  // os que caíram da Série B para a C: sem cena (as animações ficam só nas Séries A e B)
  const CAIRAM_DA_B = ["Avaí", "Londrina", "América Mineiro", "América-MG", "Ponte Preta"];

  /* ---------- nome de qualquer fonte (ESPN, Wikipédia) -> id do clube ---------- */
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const PELO_NOME = {};
  for (const c of Object.values(CLUBES)) for (const n of [c.name, c.abbr, ...c.nomes]) PELO_NOME[norm(n)] = c.id;
  const PELA_ESPN = Object.fromEntries(Object.values(CLUBES).filter((c) => c.espn).map((c) => [c.espn, c.id]));
  // time de uma competição ({id ESPN, nome}) -> clube com cena (Série A, B ou quem sobe); null para os demais
  function deTime(t) {
    if (!t) return null;
    if (t.clube && window.PD?.byId?.[t.clube]) return window.PD.byId[t.clube];
    const id = PELA_ESPN[String(t.id)] || PELO_NOME[norm(t.nome)];
    return id ? CLUBES[id] : null;
  }

  window.CLUBES_EXTRA = CLUBES;
  window.CLUBES_ACESSO = Object.freeze({ deTime, norm, CAIRAM_DA_A, CAIRAM_DA_B, temporada: 2027,
    sobemParaA: ["novorizontino", "juventude", "fortaleza", "vila-nova"], sobemParaB: ["maringa", "ferroviaria", "santa-cruz", "inter-limeira"] });

  /* ---------- bordões ---------- */
  const MOTTO = {
    novorizontino: "Tigre do Vale", juventude: "Vamos, Papo!", "vila-nova": "Tigrão colorado", fortaleza: "Leão do Pici",
    criciuma: "Tigre carvoeiro", "atletico-go": "Dragão!", crb: "Galo da Pajuçara", goias: "Verdão da Serra",
    sport: "Cazá, cazá!", "operario-pr": "O Fantasma de Vila Oficinas", "sao-bernardo": "Tigre do ABC", "botafogo-sp": "Pantera da Mogiana",
    athletic: "Esquadrão de Aço", cuiaba: "Vai, Dourado!", nautico: "Timbu!", ceara: "Vozão!",
    maringa: "Dogão tricolor", "santa-cruz": "A Cobra Coral", ferroviaria: "A Locomotiva", "inter-limeira": "Leão da Paulista",
  };
  if (window.SCENES?.registraMotto) for (const [id, m] of Object.entries(MOTTO)) SCENES.registraMotto(id, m);

  /* ---------- placar do GOL!: faixa da sigla, base da arte, cor do texto e o símbolo do mascote no lugar do "O" ----------
     Desenhos próprios em SVG (caixa de -22 a 22), a partir dos mascotes que os clubes usam (Wikipédia e sites oficiais). */
  const G = window.GOALBUG;
  if (!G?.registra) return;
  const { star, vstripes, hstripes, diag, waves } = G.pecas;
  const tigre = (pelo, listra, olho = "#111") => `<path d="M-19 -15 L-12 -8 Q0 -12 12 -8 L19 -15 L20 0 Q20 13 9 18 L0 21 L-9 18 Q-20 13 -20 0 Z" fill="${pelo}"/>
      <path d="M-14 -3 L-6 -1 M14 -3 L6 -1 M-19 6 L-10 5 M19 6 L10 5 M-17 12 L-9 9 M17 12 L9 9 M0 -11 V-5 M-5 -10 L-3 -5 M5 -10 L3 -5" stroke="${listra}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M-9 1 L-4 3 L-9 5 Z M9 1 L4 3 L9 5 Z" fill="${olho}"/><path d="M-4 11 H4 L0 15 Z" fill="${listra}"/>`;
  const leao = (juba, cara, olho) => `<circle r="20" fill="${juba}"/>${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<path d="M${(Math.cos(a) * 16).toFixed(1)} ${(Math.sin(a) * 16).toFixed(1)} L${(Math.cos(a + 0.26) * 23).toFixed(1)} ${(Math.sin(a + 0.26) * 23).toFixed(1)} L${(Math.cos(a + 0.52) * 16).toFixed(1)} ${(Math.sin(a + 0.52) * 16).toFixed(1)} Z" fill="${juba}"/>`; }).join("")}
      <path d="M-11 -9 Q0 -14 11 -9 L12 4 Q10 14 0 16 Q-10 14 -12 4 Z" fill="${cara}"/><path d="M-7 -2 L-3 -1 M7 -2 L3 -1" stroke="${olho}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M-4 5 H4 L0 9 Z" fill="${olho}"/><path d="M0 9 V12 M-5 12 Q0 15 5 12" stroke="${olho}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
  const ave = (corpo, asa, crista, bico = "#f5b400") => `<path d="M-16 6 Q-14 -10 2 -12 Q14 -12 16 -2 L22 0 L16 3 Q12 14 -2 15 Q-14 15 -16 6 Z" fill="${corpo}"/>
      <path d="M-12 4 Q-4 -2 6 2 Q-2 10 -12 4 Z" fill="${asa}"/><path d="M2 -12 Q4 -20 10 -18 Q8 -14 12 -12 Z" fill="${crista}"/><circle cx="8" cy="-4" r="2.2" fill="#111"/><path d="M16 -2 L22 0 L16 3 Z" fill="${bico}"/>`;
  const SYM = {
    novorizontino: tigre("#ffd200", "#111"),
    "vila-nova": tigre("#fff", "#d2001f", "#d2001f"),
    criciuma: tigre("#f6c400", "#111") + `<path d="M-20 -19 H20" stroke="#fff" stroke-width="2.4" stroke-dasharray="3 3"/>`,
    "sao-bernardo": `<circle r="21" fill="none" stroke="#ffd200" stroke-width="5" stroke-dasharray="5.5 3"/>` + `<g transform="scale(.78)">${tigre("#ffd200", "#111")}</g>`,
    juventude: ave("#00843d", "#0b3d1f", "#7ad36b"),
    crb: ave("#ffffff", "#d2001f", "#d2001f"),
    goias: `<path d="M0 -21 L17 -8 L11 17 L-11 17 L-17 -8 Z" fill="#00843d"/><path d="M0 -21 L6 -8 L0 17 L-6 -8 Z M-17 -8 H17" fill="#5fd18a" stroke="#fff" stroke-width="1.2"/><path d="M-11 17 L-6 -8 M11 17 L6 -8" stroke="#fff" stroke-width="1" opacity=".6"/>`,
    fortaleza: leao("#0b3c8c", "#d2232a", "#fff"),
    sport: leao("#d9b14a", "#d2001f", "#111"),
    "inter-limeira": leao("#111", "#fff", "#111") + `<circle cx="14" cy="-14" r="4.5" fill="#f39200"/>`,
    "atletico-go": `<path d="M-20 8 Q-18 -10 -2 -14 L8 -22 L8 -13 Q18 -10 20 -2 L12 0 L20 6 L8 8 Q2 18 -10 16 Q-18 14 -20 8 Z" fill="#c8102e"/><path d="M-4 -16 L-10 -22 L-2 -17" fill="#111"/><circle cx="6" cy="-5" r="2.4" fill="#ffd200"/><path d="M-14 6 Q-6 2 2 8" stroke="#111" stroke-width="2.2" fill="none"/><path d="M20 -2 Q26 -6 24 2 Q28 4 22 6" fill="#ff9a1f"/>`,
    "operario-pr": `<path d="M-15 20 V-4 Q-15 -20 0 -20 Q15 -20 15 -4 V20 L10 15 L5 20 L0 15 L-5 20 L-10 15 Z" fill="#fff"/><ellipse cx="-6" cy="-5" rx="3.2" ry="4.4" fill="#111"/><ellipse cx="6" cy="-5" rx="3.2" ry="4.4" fill="#111"/><ellipse cy="6" rx="4" ry="3" fill="#111"/>`,
    "botafogo-sp": `<path d="M-18 -14 L-10 -8 Q0 -11 10 -8 L18 -14 L18 2 Q16 14 0 19 Q-16 14 -18 2 Z" fill="#111"/><path d="M-10 0 L-4 2 L-10 4 Z M10 0 L4 2 L10 4 Z" fill="#7cf06a"/><path d="M-3 10 H3 L0 13 Z" fill="#d2001f"/><path d="M-18 -14 L-13 -6 M18 -14 L13 -6" stroke="#d2001f" stroke-width="2"/>`,
    athletic: `<path d="M0 -21 L18 -14 V2 C18 12 10 18 0 21 C-10 18 -18 12 -18 2 V-14 Z" fill="#fff"/><path d="M0 -21 V21 M-18 -4 H18" stroke="#111" stroke-width="3"/><path d="M-6 -12 L6 -12 L4 -2 L-4 -2 Z" fill="#111"/><path d="M-8 -14 Q0 -24 8 -14" stroke="#111" stroke-width="2.4" fill="none"/>`,
    cuiaba: `<path d="M-20 0 Q-8 -14 10 -8 L20 -16 L18 0 L20 16 L10 8 Q-8 14 -20 0 Z" fill="#ffd200"/><path d="M-6 -10 Q0 -18 6 -11" fill="#00843d"/><circle cx="-12" cy="-2" r="2.2" fill="#111"/><path d="M-4 -6 Q2 0 -4 6 M2 -7 Q8 0 2 7" stroke="#e0a800" stroke-width="1.6" fill="none"/>`,
    nautico: `<g stroke-linecap="round"><path d="M-17 17 L17 -17 M17 17 L-17 -17" stroke="#fff" stroke-width="4"/><path d="M11 -11 L17 -17 L20 -20" stroke="#fff" stroke-width="8"/><path d="M-11 -11 L-17 -17 L-20 -20" stroke="#fff" stroke-width="8"/></g><circle r="5.5" fill="#d2001f" stroke="#fff" stroke-width="2"/>`,
    ceara: `<path d="M-14 -8 H14 L11 -18 H-11 Z" fill="#111"/><rect x="-16" y="-9" width="32" height="4" rx="2" fill="#111"/><circle cy="4" r="11" fill="#fff"/><path d="M-9 8 Q-4 4 0 8 Q4 4 9 8 Q4 11 0 9 Q-4 11 -9 8 Z" fill="#111"/><circle cx="-4" cy="1" r="1.6" fill="#111"/><circle cx="4" cy="1" r="1.6" fill="#111"/>`,
    maringa: `<path d="M-14 -14 L-20 4 L-12 2 Z M14 -14 L20 4 L12 2 Z" fill="#111"/><path d="M-13 -10 Q0 -16 13 -10 L14 6 Q10 18 0 19 Q-10 18 -14 6 Z" fill="#fff"/><circle cx="-5" cy="-2" r="2.2" fill="#111"/><circle cx="5" cy="-2" r="2.2" fill="#111"/><ellipse cy="7" rx="4.5" ry="3.4" fill="#111"/><path d="M0 10 V14 M-4 14 Q0 17 4 14" stroke="#111" stroke-width="1.6" fill="none"/><path d="M-14 -14 L-12 2" stroke="#00843d" stroke-width="2.2"/>`,
    "santa-cruz": `<path d="M-16 16 C-24 4 -6 0 -6 -6 C-6 -14 10 -16 14 -8" stroke="#111" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M-16 16 C-24 4 -6 0 -6 -6 C-6 -14 10 -16 14 -8" stroke="#d2001f" stroke-width="9" fill="none" stroke-dasharray="5 7" stroke-linecap="butt"/><path d="M-16 16 C-24 4 -6 0 -6 -6 C-6 -14 10 -16 14 -8" stroke="#fff" stroke-width="9" fill="none" stroke-dasharray="1.6 10.4" stroke-dashoffset="-5.5"/><path d="M12 -12 L22 -10 L14 -4 Z" fill="#111"/><circle cx="16" cy="-9" r="1.4" fill="#fff"/>`,
    ferroviaria: `<rect x="-16" y="-10" width="32" height="22" rx="4" fill="#7a1c2b" stroke="#fff" stroke-width="2"/><rect x="-11" y="-20" width="22" height="11" rx="3" fill="#fff"/><circle cy="1" r="6" fill="#fff8d0" stroke="#fff" stroke-width="1.5"/><path d="M-16 14 H16 M-20 19 H20" stroke="#fff" stroke-width="2.6"/><circle cx="-10" cy="16" r="3" fill="#111"/><circle cx="10" cy="16" r="3" fill="#111"/>`,
  };
  const PAL = {
    novorizontino: ["#111", "#ffd200", "#ffd200", "#111"], juventude: ["#fff", "#00843d", "#00843d", "#fff"],
    "vila-nova": ["#fff", "#d2001f", "#d2001f", "#fff"], fortaleza: ["#fff", "#0b3c8c", "#d2232a", "#fff"],
    criciuma: ["#111", "#f6c400", "#f6c400", "#111"], "atletico-go": ["#111", "#fff", "#c8102e", "#fff"],
    crb: ["#fff", "#d2001f", "#d2001f", "#fff"], goias: ["#fff", "#00843d", "#00843d", "#fff"],
    sport: ["#111", "#d9b14a", "#d2001f", "#fff"], "operario-pr": ["#fff", "#111", "#111", "#fff"],
    "sao-bernardo": ["#111", "#ffd200", "#ffd200", "#111"], "botafogo-sp": ["#111", "#fff", "#d2001f", "#fff"],
    athletic: ["#fff", "#111", "#111", "#fff"], cuiaba: ["#ffd200", "#00502a", "#00843d", "#ffd200"],
    nautico: ["#fff", "#d2001f", "#d2001f", "#fff"], ceara: ["#fff", "#111", "#111", "#fff"],
    maringa: ["#00843d", "#fff", "#111", "#fff"], "santa-cruz": ["#111", "#fff", "#d2001f", "#fff"],
    ferroviaria: ["#fff", "#7a1c2b", "#7a1c2b", "#fff"], "inter-limeira": ["#fff", "#111", "#111", "#f39200"],
  };
  const pop = (x, y, s) => `<g class="dk pop" style="--k:5"><g transform="translate(${x} ${y}) scale(${s})">`;
  const DECO = {
    novorizontino: () => diag(["#111", "#ffd200", "#111", "#ffd200", "#111"], 16),
    juventude: () => vstripes(["#00843d", "#fff"], 13) + `${pop(318, 40, 0.9)}${Array.from({ length: 5 }, (_, i) => `<circle cx="${(i - 2) * 9}" cy="${Math.abs(i - 2) * 4}" r="5" fill="#5b1f6b"/>`).join("")}<path d="M0 -6 V-16" stroke="#0b3d1f" stroke-width="2"/></g></g>`,
    "vila-nova": () => `${[0, 1, 2].map((i) => `<path class="dk" style="--k:${i}" d="M${240 + i * 26} 84 L${300 + i * 26} -4" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`).join("")}`,
    fortaleza: () => hstripes(["#d2232a", "#0b3c8c", "#fff", "#d2232a", "#0b3c8c", "#fff"]),
    criciuma: () => hstripes(["#111", "#f6c400", "#fff", "#111", "#f6c400", "#fff"]).replace(/x="200"/g, 'x="260"') + `${pop(232, 52, 1)}<rect x="-14" y="-6" width="28" height="12" rx="2" fill="#111"/><circle cx="-8" cy="9" r="4" fill="#333"/><circle cx="8" cy="9" r="4" fill="#333"/></g></g>`,
    "atletico-go": () => vstripes(["#c8102e", "#111"], 13) + `${pop(320, 40, 1)}<path d="M-18 6 Q-6 -16 16 -8 Q4 -4 6 8 Q-6 2 -18 6 Z" fill="#ff9a1f" opacity=".9"/></g></g>`,
    crb: () => hstripes(["#d2001f", "#fff", "#d2001f", "#fff", "#d2001f", "#fff"]) + waves("#0aa5a0", 64, 0.8, 6),
    goias: () => `${[0, 1, 2, 3].map((i) => `<path class="dk" style="--k:${i}" d="M${220 + i * 38} 80 L${240 + i * 38} 20 L${260 + i * 38} 80 Z" fill="${i % 2 ? "#5fd18a" : "#fff"}" opacity=".85"/>`).join("")}`,
    sport: () => hstripes(["#111", "#d2001f", "#111", "#d2001f", "#111", "#d2001f"]) + `${pop(320, 38, 1)}${star(0, 0, 12, "#d9b14a")}</g></g>`,
    "operario-pr": () => vstripes(["#111", "#fff"], 12) + `<path class="dk" style="--k:6" d="M200 66 H372 M200 72 H372" stroke="#8a8a8a" stroke-width="2" stroke-dasharray="6 4"/>`,
    "sao-bernardo": () => diag(["#111", "#ffd200", "#111", "#ffd200", "#111", "#ffd200"], 13),
    "botafogo-sp": () => diag(["#d2001f", "#fff", "#111", "#d2001f", "#fff"], 18),
    athletic: () => vstripes(["#fff", "#111"], 12) + `${pop(318, 40, 1)}<path d="M0 -18 L14 -12 V0 C14 9 7 14 0 17 C-7 14 -14 9 -14 0 V-12 Z" fill="#9a9a9a" stroke="#fff" stroke-width="2"/></g></g>`,
    cuiaba: () => waves("#ffd200", 46, 0.5, 0) + waves("#00843d", 56, 0.9, 1) + waves("#ffd200", 66, 1, 2),
    nautico: () => vstripes(["#d2001f", "#fff"], 14) + waves("#fff", 66, 0.7, 6),
    ceara: () => vstripes(["#111", "#fff"], 11),
    maringa: () => diag(["#111", "#00843d", "#fff", "#111", "#00843d"], 18),
    "santa-cruz": () => hstripes(["#fff", "#d2001f", "#111", "#fff", "#d2001f", "#111"]),
    ferroviaria: () => `<path class="dk" style="--k:0" d="M200 62 H372" stroke="#fff" stroke-width="3"/><path class="dk" style="--k:1" d="M200 72 H372" stroke="#fff" stroke-width="3"/>${Array.from({ length: 9 }, (_, i) => `<rect class="dk" style="--k:${2 + (i % 4)}" x="${206 + i * 19}" y="58" width="5" height="18" fill="#fff" opacity=".8"/>`).join("")}`,
    "inter-limeira": () => vstripes(["#111", "#fff"], 13) + `${pop(320, 40, 1)}<circle r="13" fill="#f39200"/><path d="M0 -13 Q5 -20 10 -17" stroke="#2f7d32" stroke-width="3" fill="none"/></g></g>`,
  };
  for (const id of Object.keys(CLUBES)) G.registra(id, { pal: PAL[id], sym: SYM[id], deco: DECO[id] });
})();
