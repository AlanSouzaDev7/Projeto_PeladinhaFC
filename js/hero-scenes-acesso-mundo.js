/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 8c51c37053 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — cenas compostas das segundas divisões de fora (Championship, LaLiga 2, Serie B, 2. Bundesliga,
   Ligue 2, USL Championship e Primera Nacional). Cadastro e escolhas de cada clube: js/clubes-acesso-mundo.js.
   Cada clube combina um marco da sua cidade (torre, ponte, porto, castelo...), um personagem (ave, luz, bandeira...)
   e um céu, nas cores do clube; a combinação é única. Mesma linguagem das cenas feitas à mão: céu em camadas,
   paralaxe, partículas e o personagem que viaja até formar o escudo em cerca de 4,6 s.
   ========================================================================== */
(() => {
  "use strict";
  const K = window.HERO_SCENES?.kit;
  if (!K?.pecas) return;
  const { clamp, lerp, span, ease, rand } = K;
  const { sky, glow, starfield, stars, waves, shimmer, sun, bird, particles, toCrest, ridge, drawRidge } = K.pecas;
  const TAU = Math.PI * 2;
  let tela1 = null; const nada = () => (tela1 ||= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d")); // desenha no vazio (só a conta)
  const tam = (w, h) => Math.min(h / 330, w / 560);
  const hex = (c) => { const v = c.replace("#", ""); const f = v.length === 3 ? v.split("").map((x) => x + x).join("") : v; return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)); };
  const rgba = (c, a) => `rgba(${hex(c).join(",")},${a})`;
  const comA = (c) => `rgba(${hex(c).join(",")},A)`;
  const escurece = (c, k) => `rgb(${hex(c).map((v) => Math.round(v * (1 - k))).join(",")})`;
  const pinta = (ctx, cor, pts) => { ctx.fillStyle = cor; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };
  const luz = (ctx, x, y, z, cor) => { glow(ctx, x, y, 30 * z, cor, 0.9); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 5 * z, 0, TAU); ctx.fill(); };
  function viagem(ctx, t, L, s, x0, y0, t0, t1, desenha, cor) {
    const k = ease.inOut(span(t, t0, t1));
    if (k <= 0) return;
    ctx.globalAlpha = 1 - span(t, t1 - 0.05, t1 + 0.4);
    for (let i = 9; i > 0; i--) { const [x, y] = toCrest(clamp(k - i * 0.02), x0, y0, L, 0.6); ctx.fillStyle = cor.replace("A", 0.28 * (1 - i / 10)); ctx.beginPath(); ctx.arc(x, y, (8 - i * 0.5) * s * (1 + k), 0, TAU); ctx.fill(); }
    const [x, y] = toCrest(k, x0, y0, L, 0.6);
    desenha(x, y, s * (1 + k * 0.7), k);
    ctx.globalAlpha = 1;
  }
  const casas = (ctx, w, h, base, seed, cor, dx, janela, alto = 0.14) => { const r = rand(seed); let x = w * 0.38 + dx; while (x < w + 10) { const bw = 22 + r() * 34, bh = h * (0.05 + r() * alto); ctx.fillStyle = cor; ctx.fillRect(x, base - bh, bw, bh + h); if (janela) for (let y = base - bh + 6; y < base - 4; y += 10) for (let xx = x + 4; xx < x + bw - 4; xx += 8) if (r() > 0.62) { ctx.fillStyle = janela; ctx.fillRect(xx, y, 3, 5); } x += bw + 2; } };

  /* céus: o tom de baixo puxa a cor do clube */
  const CEUS = {
    noite: (c) => [[0, "#02040e"], [0.6, "#0e1a3a"], [1, escurece(c, 0.55)]],
    tarde: (c) => [[0, "#1a2a5a"], [0.5, "#c07a6a"], [1, "#fbd8a0"]],
    dia: (c) => [[0, "#2a5aa0"], [0.6, "#a0c8e8"], [1, "#eef2ee"]],
    aurora: (c) => [[0, "#2a2a6a"], [0.55, escurece(c, 0.2)], [1, "#fbe0c0"]],
    neblina: (c) => [[0, "#5a6a7a"], [0.6, "#b0bcc4"], [1, "#e4e8ea"]],
  };
  const escuro = (ceu) => ceu === "noite";

  /* marcos: desenham o fundo e devolvem o ponto de onde o personagem sai */
  const MARCOS = {
    torre(ctx, w, h, s, c, seed, m) { const x = w * 0.7, b = h * 0.88; casas(ctx, w, h, b, seed, "#2a2630", m * -4, null); pinta(ctx, "#3a3440", [[x - 16 * s, b], [x - 16 * s, b - 150 * s], [x, b - 230 * s], [x + 16 * s, b - 150 * s], [x + 16 * s, b]]); return [x, b - 170 * s]; },
    catedral(ctx, w, h, s, c, seed, m) { const x = w * 0.7, b = h * 0.9; ctx.fillStyle = "#4a4038"; ctx.fillRect(x - 60 * s, b - 110 * s, 120 * s, 110 * s); for (const d of [-40, 40]) pinta(ctx, "#4a4038", [[x + d * s - 14 * s, b - 110 * s], [x + d * s - 14 * s, b - 200 * s], [x + d * s, b - 250 * s], [x + d * s + 14 * s, b - 200 * s], [x + d * s + 14 * s, b - 110 * s]]); ctx.fillStyle = rgba(c, 0.8); ctx.beginPath(); ctx.arc(x, b - 70 * s, 14 * s, 0, TAU); ctx.fill(); return [x, b - 70 * s]; },
    ponte(ctx, w, h, s, c, seed, m, t) { const b = h * 0.74; casas(ctx, w, h, b - 30 * s, seed, "#3a3a48", m * -4, null); waves(ctx, t, w, h, b / h, 1.6, "#2a3a5a", 0.5); ctx.strokeStyle = "#5a5a66"; ctx.lineWidth = 7 * s; ctx.beginPath(); ctx.moveTo(w * 0.42, b - 40 * s); ctx.lineTo(w, b - 40 * s); ctx.stroke(); ctx.lineWidth = 5 * s; for (let i = 0; i < 3; i++) { const x0 = w * (0.44 + i * 0.19); ctx.beginPath(); ctx.moveTo(x0, b); ctx.quadraticCurveTo(x0 + w * 0.095, b - 80 * s, x0 + w * 0.19, b); ctx.stroke(); } return [w * 0.72, b - 50 * s]; },
    porto(ctx, w, h, s, c, seed, m, t) { const b = h * 0.72; for (let i = 0; i < 3; i++) { const x = w * (0.46 + i * 0.16); ctx.strokeStyle = "#2a3040"; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(x, b); ctx.lineTo(x, b - 110 * s); ctx.lineTo(x + 56 * s, b - 110 * s); ctx.moveTo(x, b - 90 * s); ctx.lineTo(x + 46 * s, b - 110 * s); ctx.stroke(); } waves(ctx, t, w, h, b / h, 2, "#1a2a40", 0.6); const nx = w * 0.72, ny = h * 0.84; pinta(ctx, "#1a1e2a", [[nx - 70 * s, ny - 8 * s], [nx + 60 * s, ny - 8 * s], [nx + 50 * s, ny + 8 * s], [nx - 60 * s, ny + 8 * s]]); ctx.fillStyle = rgba(c, 0.9); ctx.fillRect(nx - 40 * s, ny - 22 * s, 70 * s, 14 * s); return [nx, ny - 30 * s]; },
    castelo(ctx, w, h, s, c, seed, m) { const x = w * 0.72, y = h * 0.5; pinta(ctx, "#3a4a32", [[w * 0.38, h], [x - 100 * s, y + 20 * s], [x + 100 * s, y + 10 * s], [w, h * 0.7], [w, h]]); ctx.fillStyle = "#6a6058"; ctx.fillRect(x - 70 * s, y - 40 * s, 140 * s, 60 * s); for (let i = 0; i < 8; i++) ctx.fillRect(x - 70 * s + i * 19 * s, y - 50 * s, 10 * s, 10 * s); ctx.fillRect(x - 18 * s, y - 100 * s, 36 * s, 60 * s); for (let i = 0; i < 3; i++) ctx.fillRect(x - 18 * s + i * 13 * s, y - 110 * s, 9 * s, 10 * s); return [x, y - 112 * s]; },
    montanha(ctx, w, h, s, c, seed, m) { drawRidge(ctx, ridge(seed, 0.36, 0.3, 6, 1), w, h, "#eef2f6", m * -2); drawRidge(ctx, ridge(seed + 2, 0.5, 0.2, 8, 0.9), w, h, "#5a6a7a", m * -3); casas(ctx, w, h, h * 0.92, seed + 4, "#2a3040", m * -4, null, 0.08); return [w * 0.72, h * 0.3]; },
    farol(ctx, w, h, s, c, seed, m, t) { const x = w * 0.76, b = h * 0.78; pinta(ctx, "#3a3a3a", [[w * 0.62, h], [x - 40 * s, b], [x + 60 * s, b], [w, h]]); pinta(ctx, "#f2f2f2", [[x - 14 * s, b], [x - 9 * s, b - 160 * s], [x + 9 * s, b - 160 * s], [x + 14 * s, b]]); for (let i = 0; i < 3; i++) { ctx.fillStyle = rgba(c, 1); ctx.fillRect(x - 13 * s + i * 1.5 * s, b - 40 * s - i * 50 * s, 26 * s - i * 3 * s, 14 * s); } waves(ctx, t, w, h, 0.84, 2.4, "#1a3050", 0.6); const a = Math.PI + 0.3 + Math.sin(t * 1.4) * 0.5; ctx.fillStyle = "rgba(255,240,180,.16)"; ctx.beginPath(); ctx.moveTo(x, b - 170 * s); ctx.lineTo(x + Math.cos(a - 0.06) * w, b - 170 * s + Math.sin(a - 0.06) * w * 0.3); ctx.lineTo(x + Math.cos(a + 0.06) * w, b - 170 * s + Math.sin(a + 0.06) * w * 0.3); ctx.fill(); return [x, b - 170 * s]; },
    moinho(ctx, w, h, s, c, seed, m, t) { const x = w * 0.72, b = h * 0.86; ctx.fillStyle = "#4a7a3a"; ctx.fillRect(0, b, w, h - b); pinta(ctx, "#e8e0d0", [[x - 24 * s, b], [x - 14 * s, b - 120 * s], [x + 14 * s, b - 120 * s], [x + 24 * s, b]]); ctx.save(); ctx.translate(x, b - 120 * s); ctx.rotate(t * 1.2); ctx.fillStyle = "#6a4a2a"; for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillRect(-4 * s, 0, 8 * s, 70 * s); } ctx.restore(); return [x, b - 120 * s]; },
    cidade(ctx, w, h, s, c, seed, m) { const b = h * 0.9, r = rand(seed); let x = w * 0.38 + m * -4; while (x < w) { const bw = 20 + r() * 30, bh = h * (0.12 + r() * 0.45); ctx.fillStyle = "#14182a"; ctx.fillRect(x, b - bh, bw, bh + h); for (let y = b - bh + 6; y < b - 4; y += 9) for (let xx = x + 4; xx < x + bw - 4; xx += 7) if (r() > 0.6) { ctx.fillStyle = "rgba(255,215,150,.6)"; ctx.fillRect(xx, y, 3, 4); } x += bw + 3; } return [w * 0.72, h * 0.34]; },
    campo(ctx, w, h, s, c, seed, m) { for (let i = 0; i < 3; i++) { ctx.fillStyle = ["#7a9a4a", "#6a8a3a", "#5a7a32"][i]; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, h * (0.62 + i * 0.1)); ctx.quadraticCurveTo(w * (0.5 + i * 0.1), h * (0.5 + i * 0.1), w, h * (0.64 + i * 0.1)); ctx.lineTo(w, h); ctx.fill(); } const x = w * 0.72, b = h * 0.66; ctx.fillStyle = "#e8e0d0"; ctx.fillRect(x - 30 * s, b - 30 * s, 60 * s, 30 * s); pinta(ctx, rgba(c, 1), [[x - 34 * s, b - 30 * s], [x, b - 54 * s], [x + 34 * s, b - 30 * s]]); return [x, b - 54 * s]; },
    muralha(ctx, w, h, s, c, seed, m) { const b = h * 0.86; ctx.fillStyle = "#8a7a62"; ctx.fillRect(w * 0.4, b - 80 * s, w * 0.6, 80 * s + h); for (let i = 0; i < 20; i++) ctx.fillRect(w * 0.4 + i * 16 * s, b - 92 * s, 9 * s, 12 * s); for (const x of [w * 0.56, w * 0.86]) { ctx.fillRect(x - 20 * s, b - 140 * s, 40 * s, 140 * s); for (let i = 0; i < 4; i++) ctx.fillRect(x - 20 * s + i * 11 * s, b - 152 * s, 7 * s, 12 * s); } ctx.fillStyle = "#2a2018"; ctx.beginPath(); ctx.arc(w * 0.71, b, 24 * s, Math.PI, 0); ctx.fill(); return [w * 0.71, b - 30 * s]; },
    praia(ctx, w, h, s, c, seed, m, t) { waves(ctx, t, w, h, 0.62, 2.4, "#2a8ac0", 0.7); shimmer(ctx, t, w, h, 0.63, 0.78, "rgba(255,255,255,A)", 60); ctx.fillStyle = "#ecd8a8"; ctx.fillRect(0, h * 0.8, w, h); for (let i = 0; i < 4; i++) { const x = w * (0.46 + i * 0.14), b = h * 0.84; ctx.strokeStyle = "#2a4a2a"; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(x, b); ctx.quadraticCurveTo(x + 8 * s, b - 50 * s, x + 2 * s, b - 90 * s); ctx.stroke(); for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(x + 2 * s, b - 90 * s); ctx.quadraticCurveTo(x + (k - 2) * 14 * s, b - 100 * s, x + (k - 2) * 22 * s, b - 76 * s); ctx.stroke(); } } return [w * 0.72, h * 0.62]; },
    fabrica(ctx, w, h, s, c, seed, m, t) { const b = h * 0.86; ctx.fillStyle = "#2a2a32"; ctx.fillRect(w * 0.44, b - 70 * s, w * 0.56, 70 * s + h); for (let i = 0; i < 6; i++) pinta(ctx, "#2a2a32", [[w * 0.44 + i * 50 * s, b - 70 * s], [w * 0.44 + (i + 1) * 50 * s, b - 70 * s], [w * 0.44 + (i + 1) * 50 * s, b - 96 * s]]); for (let i = 0; i < 3; i++) { const x = w * (0.56 + i * 0.13); ctx.fillRect(x - 7 * s, b - 200 * s, 14 * s, 130 * s); for (let k = 0; k < 4; k++) { const q = ((t * 0.3 + k * 0.25 + i * 0.1) % 1 + 1) % 1; ctx.fillStyle = `rgba(200,200,210,${0.35 * (1 - q)})`; ctx.beginPath(); ctx.arc(x + q * 40 * s, b - 210 * s - q * 60 * s, (8 + q * 18) * s, 0, TAU); ctx.fill(); } ctx.fillStyle = "#2a2a32"; } return [w * 0.69, b - 205 * s]; },
    rio(ctx, w, h, s, c, seed, m, t) { const b = h * 0.68; casas(ctx, w, h, b, seed, "#3a3040", m * -4, "rgba(255,210,150,.5)"); waves(ctx, t, w, h, b / h, 1.4, "#2a3a5a", 0.4); shimmer(ctx, t, w, h, b / h + 0.01, 0.97, "rgba(255,210,170,A)", 50); const x = lerp(w * 0.5, w * 0.72, ease.out(span(t, 0, 1.6))), y = h * 0.84; pinta(ctx, "#2a2a34", [[x - 50 * s, y - 6 * s], [x + 50 * s, y - 6 * s], [x + 40 * s, y + 6 * s], [x - 40 * s, y + 6 * s]]); ctx.fillStyle = rgba(c, 1); ctx.fillRect(x - 20 * s, y - 18 * s, 40 * s, 12 * s); return [x, y - 24 * s]; },
    cupula(ctx, w, h, s, c, seed, m) { const x = w * 0.7, b = h * 0.88; casas(ctx, w, h, b, seed, "#3a3038", m * -4, null); ctx.fillStyle = "#d8d0c0"; ctx.fillRect(x - 60 * s, b - 80 * s, 120 * s, 80 * s); ctx.fillRect(x - 36 * s, b - 110 * s, 72 * s, 30 * s); ctx.fillStyle = escurece(c, 0.1); ctx.beginPath(); ctx.arc(x, b - 110 * s, 36 * s, Math.PI, 0); ctx.fill(); ctx.fillStyle = "#d8d0c0"; ctx.fillRect(x - 3 * s, b - 166 * s, 6 * s, 20 * s); return [x, b - 168 * s]; },
    arco(ctx, w, h, s, c, seed, m) { const x = w * 0.7, b = h * 0.88; casas(ctx, w, h, b, seed, "#3a3438", m * -4, null); ctx.fillStyle = "#d8ccb4"; ctx.fillRect(x - 70 * s, b - 150 * s, 140 * s, 150 * s); ctx.fillStyle = "rgba(20,20,30,.9)"; ctx.beginPath(); ctx.moveTo(x - 30 * s, b); ctx.lineTo(x - 30 * s, b - 70 * s); ctx.arc(x, b - 70 * s, 30 * s, Math.PI, 0); ctx.lineTo(x + 30 * s, b); ctx.fill(); ctx.fillStyle = rgba(c, 1); ctx.fillRect(x - 70 * s, b - 140 * s, 140 * s, 10 * s); return [x, b - 160 * s]; },
    deserto(ctx, w, h, s, c, seed, m) { pinta(ctx, "#b8704a", [[w * 0.44, h * 0.8], [w * 0.5, h * 0.5], [w * 0.62, h * 0.5], [w * 0.66, h * 0.8]]); pinta(ctx, "#a8603a", [[w * 0.76, h * 0.8], [w * 0.8, h * 0.44], [w * 0.94, h * 0.44], [w, h * 0.8]]); ctx.fillStyle = "#d8a070"; ctx.fillRect(0, h * 0.8, w, h); for (let i = 0; i < 3; i++) { const x = w * (0.5 + i * 0.16); ctx.fillStyle = "#3a6a3a"; ctx.fillRect(x - 4 * s, h * 0.8 - 50 * s, 8 * s, 50 * s); ctx.fillRect(x - 14 * s, h * 0.8 - 36 * s, 10 * s, 5 * s); ctx.fillRect(x - 14 * s, h * 0.8 - 46 * s, 5 * s, 12 * s); } return [w * 0.72, h * 0.4]; },
    vulcao(ctx, w, h, s, c, seed, m, t) { const x = w * 0.72, topo = h * 0.32; pinta(ctx, "#3a3036", [[w * 0.42, h * 0.78], [x - 24 * s, topo], [x + 24 * s, topo], [w, h * 0.78]]); waves(ctx, t, w, h, 0.78, 2.4, "#1a3a5a", 0.6); for (let i = 0; i < 4; i++) { const q = ((t * 0.2 + i * 0.25) % 1 + 1) % 1; ctx.fillStyle = `rgba(200,200,210,${0.3 * (1 - q)})`; ctx.beginPath(); ctx.arc(x + q * 50 * s, topo - q * 100 * s, (8 + q * 22) * s, 0, TAU); ctx.fill(); } return [x, topo]; },
  };
  const NOME_MARCO = { torre: "torre da igreja", catedral: "catedral", ponte: "ponte em arcos sobre o rio", porto: "porto com guindastes", castelo: "castelo no morro", montanha: "montanhas nevadas", farol: "farol", moinho: "moinho de vento", cidade: "arranha-céus", campo: "colinas do campo", muralha: "muralhas antigas", praia: "praia de palmeiras", fabrica: "chaminés da indústria", rio: "barco no rio", cupula: "cúpula", arco: "arco monumental", deserto: "deserto e mesas", vulcao: "vulcão" };

  /* personagens: desenhados no ponto (x, y), tamanho z, na cor do clube — com volume (facetas, gradiente, brilho e
     sombra própria), para entrar na foto da cidade como uma peça de verdade e não como um recorte chapado */
  const clareia = (c, k) => `rgb(${hex(c).map((v) => Math.round(v + (255 - v) * k)).join(",")})`;
  const grad = (ctx, x0, y0, x1, y1, pares) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); pares.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const esfera = (ctx, x, y, r, base) => { const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r); g.addColorStop(0, clareia(base, 0.75)); g.addColorStop(0.55, base); g.addColorStop(1, escurece(base, 0.55)); return g; };
  const brilho = (ctx, x, y, r) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(255,255,255,.85)"); g.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
  const PERS = {
    // ave: o desenho da casa, com o corpo na cor do clube e um brilho nas asas
    ave: (ctx, x, y, z, c, t) => { bird(ctx, x, y, z * 1.6, t * 6, escurece(c, 0.25)); brilho(ctx, x - 4 * z, y - 6 * z, 9 * z); },
    // luz: núcleo, halo e quatro raios finos girando devagar (como numa lente)
    luz: (ctx, x, y, z, c, t) => {
      luz(ctx, x, y, z, comA(c));
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.6); ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1.2 * z;
      for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(-22 * z, 0); ctx.lineTo(22 * z, 0); ctx.stroke(); }
      ctx.restore();
    },
    // bandeira: o pano ondula em colunas, cada uma mais clara ou mais escura conforme a dobra pega a luz
    bandeira: (ctx, x, y, z, c, t, c2) => {
      ctx.fillStyle = "#c9c9cf"; ctx.fillRect(x - 23 * z, y - 14 * z, 2 * z, 32 * z);
      for (let i = 0; i < 12; i++) {
        const fase = t * 6 + i * 0.55, o = Math.sin(fase) * 2.2 * z, luzK = Math.cos(fase) * 0.22, base = i % 6 < 3 ? c : c2;
        ctx.fillStyle = luzK > 0 ? clareia(base, luzK) : escurece(base, -luzK); ctx.fillRect(x - 21 * z + i * 3.6 * z, y - 12 * z + o, 3.8 * z, 20 * z);
      }
    },
    // estrela: cinco pontas facetadas (lado da luz claro, lado da sombra escuro), como uma peça de metal
    estrela: (ctx, x, y, z, c, t) => {
      glow(ctx, x, y, 28 * z, comA(c), 0.75);
      const giro = Math.sin(t * 2) * 0.18, pts = [];
      for (let i = 0; i < 10; i++) { const r = (i % 2 ? 6 : 15) * z, a = -Math.PI / 2 + (i * Math.PI) / 5 + giro; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
      for (let i = 0; i < 10; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % 10]; ctx.fillStyle = i % 2 ? escurece(c, 0.35) : clareia(c, 0.5); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ax, ay); ctx.lineTo(bx, by); ctx.closePath(); ctx.fill(); }
      brilho(ctx, x - 3 * z, y - 5 * z, 6 * z);
    },
    // folha: com nervura e degradê, girando no vento
    folha: (ctx, x, y, z, c, t) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2); ctx.scale(Math.cos(t * 3) * 0.35 + 0.75, 1);
      ctx.fillStyle = grad(ctx, -12 * z, -10 * z, 12 * z, 12 * z, [[0, clareia(c, 0.35)], [1, escurece(c, 0.35)]]);
      ctx.beginPath(); ctx.moveTo(0, 12 * z); ctx.bezierCurveTo(-14 * z, 2 * z, -9 * z, -12 * z, 0, -14 * z); ctx.bezierCurveTo(9 * z, -12 * z, 14 * z, 2 * z, 0, 12 * z); ctx.fill();
      ctx.strokeStyle = clareia(c, 0.6); ctx.lineWidth = 1 * z; ctx.beginPath(); ctx.moveTo(0, 12 * z); ctx.lineTo(0, -12 * z); ctx.stroke(); ctx.restore();
    },
    // barco: casco em degradê, vela enfunada na cor do clube, balançando na água
    barco: (ctx, x, y, z, c, t, c2) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2.4) * 0.06);
      ctx.fillStyle = grad(ctx, 0, 0, 0, 9 * z, [[0, "#4a4a56"], [1, "#16161c"]]); pinta(ctx, ctx.fillStyle, [[-22 * z, 0], [22 * z, 0], [16 * z, 9 * z], [-16 * z, 9 * z]]);
      ctx.strokeStyle = "#8a8a92"; ctx.lineWidth = 1.6 * z; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -32 * z); ctx.stroke();
      ctx.fillStyle = grad(ctx, 0, -30 * z, 18 * z, 0, [[0, clareia(c, 0.45)], [1, escurece(c, 0.2)]]);
      ctx.beginPath(); ctx.moveTo(1.5 * z, -30 * z); ctx.quadraticCurveTo(20 * z, -16 * z, 18 * z, -3 * z); ctx.lineTo(1.5 * z, -3 * z); ctx.fill();
      ctx.fillStyle = grad(ctx, -14 * z, -22 * z, 0, 0, [[0, clareia(c2 || c, 0.5)], [1, escurece(c2 || c, 0.25)]]);
      ctx.beginPath(); ctx.moveTo(-1.5 * z, -24 * z); ctx.quadraticCurveTo(-14 * z, -12 * z, -13 * z, -3 * z); ctx.lineTo(-1.5 * z, -3 * z); ctx.fill(); ctx.restore();
    },
    // peixe: corpo em degradê com escamas que brilham, rabo e olho
    peixe: (ctx, x, y, z, c, t) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 3) * 0.4);
      ctx.fillStyle = grad(ctx, 0, -9 * z, 0, 8 * z, [[0, clareia(c, 0.45)], [0.6, c], [1, escurece(c, 0.45)]]);
      ctx.beginPath(); ctx.moveTo(-16 * z, 0); ctx.quadraticCurveTo(-2 * z, -10 * z, 12 * z, -2 * z); ctx.lineTo(21 * z, -9 * z); ctx.lineTo(19 * z, 0); ctx.lineTo(21 * z, 9 * z); ctx.lineTo(12 * z, 2 * z); ctx.quadraticCurveTo(-2 * z, 10 * z, -16 * z, 0); ctx.fill();
      ctx.strokeStyle = `rgba(255,255,255,${0.25 + 0.2 * Math.sin(t * 8)})`; ctx.lineWidth = 0.8 * z;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-4 * z + i * 4 * z, 0, 3.5 * z, -1, 1); ctx.stroke(); }
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-10 * z, -2 * z, 2 * z, 0, TAU); ctx.fill(); ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(-10.4 * z, -2 * z, 1 * z, 0, TAU); ctx.fill(); ctx.restore();
    },
    // raio: com bisel (metade clara, metade escura) e o clarão
    raio: (ctx, x, y, z, c) => {
      glow(ctx, x, y, 30 * z, comA(c), 0.85);
      const P = [[4, -16], [-7, 2], [2, 2], [-4, 16], [9, -4], [0, -4], [6, -16]].map(([a, b]) => [x + a * z, y + b * z]);
      pinta(ctx, clareia(c, 0.7), P); pinta(ctx, escurece(c, 0.1), [P[0], P[1], P[2], [x + 0.5 * z, y + 1 * z]]);
      ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 1 * z; ctx.beginPath(); P.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.stroke();
    },
    // chama: três línguas de fogo sobrepostas, da cor do clube ao amarelo do centro, tremulando
    chama: (ctx, x, y, z, c, t) => {
      glow(ctx, x, y, 30 * z, comA(c), 0.85);
      const lingua = (esc, cor, fase) => { const tr = Math.sin(t * 14 + fase) * 2 * z; ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(x + tr, y - 18 * z * esc); ctx.bezierCurveTo(x + 11 * z * esc, y - 4 * z * esc, x + 9 * z * esc, y + 9 * z * esc, x, y + 10 * z * esc); ctx.bezierCurveTo(x - 9 * z * esc, y + 9 * z * esc, x - 11 * z * esc, y - 4 * z * esc, x + tr, y - 18 * z * esc); ctx.fill(); };
      lingua(1, c, 0); lingua(0.72, "#ff9a2a", 1.3); lingua(0.44, "#ffe9a0", 2.1);
    },
    // balão: gomos nas duas cores do clube, sombreados como uma esfera, e o cesto
    balao: (ctx, x, y, z, c, t, c2) => {
      const by = y - 8 * z + Math.sin(t * 2) * 2 * z;
      ctx.save(); ctx.beginPath(); ctx.ellipse(x, by, 16 * z, 20 * z, 0, 0, TAU); ctx.clip();
      for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? c : c2 || clareia(c, 0.6); ctx.fillRect(x - 16 * z + i * 5.4 * z, by - 20 * z, 5.6 * z, 40 * z); }
      const g = ctx.createRadialGradient(x - 6 * z, by - 8 * z, 2 * z, x, by, 22 * z); g.addColorStop(0, "rgba(255,255,255,.45)"); g.addColorStop(0.6, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(0,0,0,.45)");
      ctx.fillStyle = g; ctx.fillRect(x - 16 * z, by - 20 * z, 32 * z, 40 * z); ctx.restore();
      ctx.strokeStyle = "#8a6a4a"; ctx.lineWidth = 0.8 * z; ctx.beginPath(); ctx.moveTo(x - 9 * z, by + 15 * z); ctx.lineTo(x - 4 * z, by + 24 * z); ctx.moveTo(x + 9 * z, by + 15 * z); ctx.lineTo(x + 4 * z, by + 24 * z); ctx.stroke();
      ctx.fillStyle = grad(ctx, 0, by + 24 * z, 0, by + 30 * z, [[0, "#a07040"], [1, "#5a3a1a"]]); ctx.fillRect(x - 5 * z, by + 24 * z, 10 * z, 6 * z);
    },
    // bola: esfera sombreada com os gomos pretos girando e o brilho da luz
    bola: (ctx, x, y, z, c, t) => {
      glow(ctx, x, y, 26 * z, comA(c), 0.55);
      const r = 11 * z; ctx.fillStyle = esfera(ctx, x, y, r, "#f4f4f4"); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip(); ctx.fillStyle = "#1a1a1e";
      for (let i = 0; i < 6; i++) { const a = (i * TAU) / 5 + t * 1.5, d = i === 5 ? 0 : r * 0.72, px = x + Math.cos(a) * d * (i === 5 ? 0 : 1), py = y + Math.sin(a) * d * 0.9, rr = r * (i === 5 ? 0.34 : 0.26) * (0.6 + 0.4 * Math.cos(a - t)); ctx.beginPath(); for (let k = 0; k < 5; k++) { const b = (k * TAU) / 5 + t; ctx.lineTo(px + Math.cos(b) * rr, py + Math.sin(b) * rr); } ctx.closePath(); ctx.fill(); }
      ctx.restore(); brilho(ctx, x - r * 0.35, y - r * 0.4, r * 0.45);
    },
  };
  const NOME_PERS = { ave: "ave em voo", luz: "luz", bandeira: "bandeira do clube", estrela: "estrela", folha: "folha ao vento", barco: "barco a vela", peixe: "peixe saltando", raio: "raio", chama: "chama", balao: "balão", bola: "bola" };
  const NOME_CEU = { noite: "noite estrelada", tarde: "pôr do sol", dia: "céu claro", aurora: "amanhecer", neblina: "névoa" };
  window.CENA_COMPOSTA = Object.freeze({ MARCOS: Object.keys(MARCOS), PERS: Object.keys(PERS), CEUS: Object.keys(CEUS), NOME_MARCO, NOME_PERS, NOME_CEU });

  function compoe(c) {
    const { ceu, marco, pers } = c.cena, [c1, c2] = c.colors, seed = [...c.id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % 9000;
    const cor = c1.toLowerCase() === "#111111" || c1.toLowerCase() === "#ffffff" ? c2 : c1, cor2 = cor === c1 ? c2 : c1;
    return {
      T: 4.6, ring: hex(cor).map((v) => Math.round(v + (255 - v) * 0.6)).join(","), halo: comA(cor), composta: true, chave: `${ceu}|${marco}|${pers}|${cor}`,
      init: () => ({ st: starfield(seed, 80, 0.5) }),
      draw({ t, ctx, w, h, L, m, d, fundo }) {
        const s = tam(w, h); let foco = [w * 0.72, h * 0.4];
        const temFoto = fundo(() => { sky(ctx, w, h, CEUS[ceu](cor)); if (escuro(ceu)) stars(ctx, d.st, t, w, h, 0.6, m.x * -3); if (ceu === "tarde" || ceu === "aurora") sun(ctx, w * 0.5, h * 0.62, 26 * s, "#fff0c0", "rgba(255,190,120,A)"); });
        // o marco desenhado é a cidade de reserva: some na medida em que a foto real da cidade entra (antes ficava por
        // cima dela, prédios e cúpulas falsos na frente dos verdadeiros); o ponto de onde o personagem sai continua o dele
        const aM = temFoto ? 1 - (d.fotoEnt ?? 0) : 1;
        if (aM > 0.01) { ctx.save(); ctx.globalAlpha = aM; foco = MARCOS[marco](ctx, w, h, s, cor, seed, m.x, t) || foco; ctx.restore(); }
        else foco = MARCOS[marco](nada(), w, h, s, cor, seed, m.x, t) || foco;
        const [fx, fy] = foco, sobe = ease.out(span(t, 0.2, 1.3)), py = fy - sobe * 26 * s;
        glow(ctx, fx, fy, 50 * s, comA(cor), 0.4 * sobe);
        if (t < 1.5) PERS[pers](ctx, fx, py, s * (0.5 + 0.7 * sobe), cor, t, cor2);
        viagem(ctx, t, L, s, fx, py, 1.4, 4.5, (x, y, z) => PERS[pers](ctx, x, y, z, cor, t, cor2), comA(cor));
      },
    };
  }
  for (const M of Object.values(window.IDENTIDADES_MAO || {})) if (M.composta) for (const c of Object.values(M.clubes)) if (M.mostra(c.id)) K.pecas.reg(c.id, compoe(c));
})();
