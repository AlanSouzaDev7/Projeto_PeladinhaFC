/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 14f6181080 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — clubes da Série B e os que sobem para a Série A (temporada 2027)
   Este arquivo é o cadastro, usado em todas as páginas. A identidade animada vem com as páginas que a mostram: bordão e
   placar do GOL! em js/clubes-acesso-gol.js. São os mesmos itens dos 20 da Série A (faixa, base, símbolo do mascote no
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
  // os clubes da Série B da temporada ganham página própria (#/clube/<id>), como os que sobem: campanha da Série B,
  // jogos, elenco e a Janela. Ficam marcados com serie "B" para não entrarem nas listas da Série A.
  if (window.PD?.byId) for (const c of Object.values(CLUBES)) if (c.serie === "B" && !window.PD.byId[c.id]) window.PD.byId[c.id] = c;
  window.CLUBES_ACESSO = Object.freeze({ deTime, norm, CAIRAM_DA_A, CAIRAM_DA_B, temporada: 2027,
    sobemParaA: ["novorizontino", "juventude", "fortaleza", "vila-nova"], sobemParaB: ["maringa", "ferroviaria", "santa-cruz", "inter-limeira"] });
})();
