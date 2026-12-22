/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 5ac76c0872 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — Itália: cena de abertura de cada clube da Serie A (cadastro e GOL! em js/clubes-italia.js)
   Mesma linguagem dos outros países: céu em camadas, paralaxe, partículas e um personagem que viaja até formar o escudo,
   em cerca de 4,6 s. Desenhos próprios em canvas, sem foto e sem copiar o escudo de ninguém.
   ========================================================================== */
(() => {
  "use strict";
  const K = window.HERO_SCENES?.kit;
  if (!K?.pecas) return;
  const { clamp, lerp, span, ease, rand } = K;
  const { sky, glow, starfield, stars, waves, shimmer, sun, bird, particles, toCrest, ridge, drawRidge , reserva} = K.pecas;
  const mostra = (id) => window.IDENTIDADES_MAO?.italia?.mostra(id) ?? true;
  const reg = (id, cena) => { if (mostra(id)) K.pecas.reg(id, cena); };
  const TAU = Math.PI * 2, fim = (t, a = 4.6, b = 5.1) => 1 - span(t, a, b);
  const tam = (w, h) => Math.min(h / 330, w / 560);
  function viagem(ctx, t, L, s, x0, y0, t0, t1, desenha, cor) {
    const k = ease.inOut(span(t, t0, t1));
    if (k <= 0) return;
    ctx.globalAlpha = fim(t, t1 - 0.05, t1 + 0.4);
    for (let i = 9; i > 0; i--) { const [x, y] = toCrest(clamp(k - i * 0.02), x0, y0, L, 0.6); ctx.fillStyle = cor.replace("A", 0.28 * (1 - i / 10)); ctx.beginPath(); ctx.arc(x, y, (8 - i * 0.5) * s * (1 + k), 0, TAU); ctx.fill(); }
    const [x, y] = toCrest(k, x0, y0, L, 0.6);
    desenha(x, y, s * (1 + k * 0.7), k);
    ctx.globalAlpha = 1;
  }
  const casario = (ctx, w, h, y0, seed, cor, dx = 0) => { const r = rand(seed); let x = -20 + dx; while (x < w + 20) { const bw = 30 + r() * 50, bh = h * (0.06 + r() * 0.14); ctx.fillStyle = cor; ctx.fillRect(x, y0 - bh, bw, bh + h); x += bw + 2; } };
  const luz = (ctx, x, y, z, cor) => { glow(ctx, x, y, 30 * z, cor, 0.9); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 5 * z, 0, TAU); ctx.fill(); };

  /* Lazio — a águia voa sobre Roma antes do jogo, como no Olímpico, e pousa no escudo */
  reg("lazio", {
    T: 4.6, ring: "220,240,255", halo: "rgba(135,216,247,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#0a2a52"], [0.6, "#6fb6e0"], [1, "#f6e8c8"]]); drawRidge(ctx, ridge(701, 0.7, 0.08, 8), w, h, "#2f4a3a", m.x * -4); casario(ctx, w, h, h * 0.9, 703, "#3a3a3a", m.x * -6); });
      const voa = span(t, 0.1, 1.8), ax = lerp(w * 0.98, w * 0.66, voa), ay = h * 0.4 + Math.sin(voa * 6) * 14 * s;
      if (t < 1.9) bird(ctx, ax, ay, s * 2.2, t * 4, "#0b1a33");
      viagem(ctx, t, L, s, ax, ay, 1.8, 4.5, (x, y, z) => bird(ctx, x, y, z * 2, t * 5, "#0b1a33"), "rgba(135,216,247,A)");
    },
  });

  /* Inter — meia-noite em Milão: o relógio do L'Orologio bate e uma estrela do céu "da cor da noite" desce até o escudo */
  reg("inter-de-milao", {
    T: 4.6, ring: "200,220,255", halo: "rgba(0,104,168,A)",
    init: () => ({ st: starfield(711, 140, 0.6) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), cx = w * 0.7, cy = h * 0.42;
      fundo(() => { sky(ctx, w, h, [[0, "#000308"], [0.55, "#062a5e"], [1, "#2a6ab0"]]); stars(ctx, d.st, t, w, h, 0.8, m.x * -3); glow(ctx, w * 0.5, h, w * 0.5, "rgba(120,170,230,A)", 0.35); casario(ctx, w, h, h * 0.92, 713, "#02060f", 0); });
      ctx.fillStyle = "#0a1a3a"; ctx.beginPath(); ctx.arc(cx, cy, 60 * s, 0, TAU); ctx.fill(); ctx.strokeStyle = "#d4a84f"; ctx.lineWidth = 3 * s; ctx.stroke();
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ctx.fillStyle = "#d4a84f"; ctx.fillRect(cx + Math.cos(a) * 50 * s - 2, cy + Math.sin(a) * 50 * s - 2, 4, 4); }
      const vira = ease.out(span(t, 0.2, 1.3)), am = -Math.PI / 2 + (1 - vira) * 0.6;
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(am) * 44 * s, cy + Math.sin(am) * 44 * s); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 30 * s); ctx.stroke();
      glow(ctx, cx, cy, 110 * s, "rgba(0,104,168,A)", 0.5 * span(t, 1.2, 1.5) * (1 - span(t, 1.5, 2.5)));
      viagem(ctx, t, L, s, w * 0.84, h * 0.12, 1.5, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(160,200,255,A)"), "rgba(0,104,168,A)");
    },
  });

  /* Milan — as agulhas do Duomo acendem em vermelho sobre a praça; a chama do alto voa até o escudo */
  reg("milan", {
    T: 4.6, ring: "255,210,210", halo: "rgba(251,9,11,A)",
    init: () => ({ ch: particles(721, 60) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), dx = w * 0.66, base = h * 0.86;
      fundo(() => { sky(ctx, w, h, [[0, "#0a0102"], [0.5, "#3a0709"], [1, "#a8281c"]]); glow(ctx, w * 0.2, h * 0.24, 40 * tam(w, h), "rgba(255,230,200,A)", 0.7); ctx.fillStyle = "#f4ead8"; ctx.beginPath(); ctx.arc(w * 0.2, h * 0.24, 14 * tam(w, h), 0, TAU); ctx.fill(); });
      const acende = span(t, 0.2, 1.6);
      reserva(ctx, d, () => { // a fachada desenhada é a reserva: com a foto, as brasas sobem do Duomo de verdade
      ctx.fillStyle = "#1a0405"; ctx.fillRect(dx - 110 * s, base - 90 * s, 220 * s, 90 * s); // a fachada do Duomo
      for (let i = -6; i <= 6; i++) { const x = dx + i * 18 * s, alt = (60 + (6 - Math.abs(i)) * 12) * s; ctx.fillStyle = "#1a0405"; ctx.beginPath(); ctx.moveTo(x - 4 * s, base - 90 * s); ctx.lineTo(x, base - 90 * s - alt); ctx.lineTo(x + 4 * s, base - 90 * s); ctx.fill(); glow(ctx, x, base - 90 * s - alt, 12 * s, "rgba(251,9,11,A)", acende * (0.5 + 0.5 * Math.sin(t * 6 + i))); }
      });
      for (const p of d.ch) { const q = ((t * 0.4 * p.v + p.y) % 1 + 1) % 1; ctx.fillStyle = `rgba(255,${80 + p.s * 60},40,${0.6 * (1 - q) * acende})`; ctx.fillRect(dx + (p.x - 0.5) * 220 * s, base - 90 * s - q * h * 0.5, 2, 2); }
      viagem(ctx, t, L, s, dx, base - 252 * s, 1.6, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(251,9,11,A)"), "rgba(251,9,11,A)");
    },
  });

  /* Roma — o pôr do sol atravessa os arcos do Coliseu; o raio que passa pelo arco do meio sobe até o escudo */
  reg("roma", {
    T: 4.6, ring: "255,220,160", halo: "rgba(240,188,66,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.68, cy = h * 0.82;
      fundo(() => sky(ctx, w, h, [[0, "#2a0a14"], [0.5, "#8e1f2f"], [1, "#f0bc42"]]));
      sun(ctx, cx, cy - 70 * s, 40 * s, "#ffe0a0", "rgba(255,190,90,A)");
      ctx.fillStyle = "#3a1a10"; ctx.beginPath(); ctx.moveTo(cx - 150 * s, cy); ctx.lineTo(cx - 140 * s, cy - 130 * s); ctx.quadraticCurveTo(cx, cy - 150 * s, cx + 140 * s, cy - 110 * s); ctx.lineTo(cx + 150 * s, cy); ctx.fill(); // o Coliseu
      ctx.fillStyle = "#ffcf7a"; for (let r = 0; r < 3; r++) for (let i = -5; i <= 5; i++) { const x = cx + i * 24 * s, y = cy - 20 * s - r * 38 * s; ctx.beginPath(); ctx.moveTo(x - 7 * s, y); ctx.lineTo(x - 7 * s, y - 16 * s); ctx.arc(x, y - 16 * s, 7 * s, Math.PI, 0); ctx.lineTo(x + 7 * s, y); ctx.fill(); }
      viagem(ctx, t, L, s, cx, cy - 74 * s, 1.4, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(240,188,66,A)"), "rgba(240,188,66,A)");
    },
  });

  /* Como — o funicular sobe de Como a Brunate, sobre o lago; o vagão chega ao alto e voa até o escudo */
  reg("como", {
    T: 4.6, ring: "220,235,255", halo: "rgba(0,61,165,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#0a2a5a"], [0.6, "#5a9ad0"], [1, "#e8f0f6"]]); drawRidge(ctx, ridge(751, 0.5, 0.26, 6), w, h, "#2a4a3a", m.x * -4); });
      waves(ctx, t, w, h, 0.84, 2, "#2a5a8a", 0.5); shimmer(ctx, t, w, h, 0.85, 0.97, "rgba(255,255,255,A)", 40);
      const x0 = w * 0.5, y0 = h * 0.84, x1 = w * 0.84, y1 = h * 0.3;
      ctx.strokeStyle = "#3a3a3a"; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); // o trilho
      const k = ease.inOut(span(t, 0.1, 1.8)), vx = lerp(x0, x1, k), vy = lerp(y0, y1, k), ang = Math.atan2(y1 - y0, x1 - x0);
      const vagao = (x, y, z) => { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = "#003da5"; ctx.fillRect(-20 * z, -16 * z, 40 * z, 16 * z); ctx.fillStyle = "#cfe6ff"; for (let i = 0; i < 3; i++) ctx.fillRect((-15 + i * 11) * z, -13 * z, 7 * z, 7 * z); ctx.restore(); };
      if (t < 1.9) vagao(vx, vy, s);
      viagem(ctx, t, L, s, vx, vy, 1.8, 4.5, (x, y, z) => vagao(x, y, z), "rgba(0,61,165,A)");
    },
  });

  /* Juventus — a zebra (Bianconeri) atravessa a planície ao entardecer, diante dos Alpes, e salta até o escudo */
  const zebra = (ctx, x, y, s, p) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); const perna = Math.sin(p) * 6;
    ctx.fillStyle = "#f2f2f2"; ctx.beginPath(); ctx.ellipse(0, 0, 22, 11, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(14, -6); ctx.lineTo(24, -22); ctx.lineTo(32, -20); ctx.lineTo(22, -2); ctx.fill();
    ctx.strokeStyle = "#f2f2f2"; ctx.lineWidth = 4; for (const [px, d] of [[-14, perna], [-6, -perna], [10, perna], [16, -perna]]) { ctx.beginPath(); ctx.moveTo(px, 6); ctx.lineTo(px + d, 24); ctx.stroke(); }
    ctx.strokeStyle = "#111"; ctx.lineWidth = 3; for (let i = -16; i <= 14; i += 7) { ctx.beginPath(); ctx.moveTo(i, -10); ctx.quadraticCurveTo(i + 3, 0, i, 10); ctx.stroke(); }
    ctx.restore();
  };
  reg("juventus", {
    T: 4.6, ring: "255,240,200", halo: "rgba(212,175,55,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#1c1a24"], [0.5, "#7a6a74"], [1, "#f0c25a"]]); sun(ctx, w * 0.86, h * 0.62, 26 * tam(w, h), "#fff0c0", "rgba(255,200,90,A)"); drawRidge(ctx, ridge(761, 0.6, 0.2, 9), w, h, "#4a4656", m.x * -3); ctx.fillStyle = "#8a7434"; ctx.fillRect(0, h * 0.84, w, h); });
      const corre = ease.inOut(span(t, 0, 1.8)), zx = lerp(w * 0.42, w * 0.7, corre), zy = h * 0.8 - Math.abs(Math.sin(t * 8)) * 6 * s;
      if (t < 1.9) zebra(ctx, zx, zy, s * 1.4, t * 12);
      viagem(ctx, t, L, s, zx, zy, 1.8, 4.5, (x, y, z) => zebra(ctx, x, y, z, t * 12), "rgba(212,175,55,A)");
    },
  });

  /* Frosinone — o canário amarelo (Canarini) canta nas colinas da Ciociaria e voa até o escudo */
  const canario = (ctx, x, y, s, bate) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); const a = Math.sin(bate) * 8; ctx.fillStyle = "#ffd200"; ctx.beginPath(); ctx.ellipse(0, 0, 10, 7, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(9, -5, 5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-2, -2); ctx.quadraticCurveTo(-10, -14 - a, -18, -8 - a); ctx.quadraticCurveTo(-8, -2, -2, 2); ctx.fill(); ctx.fillStyle = "#e08a1a"; ctx.beginPath(); ctx.moveTo(14, -5); ctx.lineTo(19, -4); ctx.lineTo(14, -2); ctx.fill(); ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(10, -6, 1.4, 0, TAU); ctx.fill(); ctx.restore(); };
  reg("frosinone", {
    T: 4.6, ring: "255,250,200", halo: "rgba(255,210,0,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#1a3a7a"], [0.6, "#7ab0e0"], [1, "#fff0c0"]]); drawRidge(ctx, ridge(771, 0.66, 0.16, 7), w, h, "#4a6a3a", m.x * -3); drawRidge(ctx, ridge(773, 0.8, 0.1, 9), w, h, "#3a5a2a", m.x * -7); });
      const pula = span(t, 0.2, 1.6), cx = lerp(w * 0.6, w * 0.7, pula), cy = h * 0.6 - Math.abs(Math.sin(pula * 9)) * 30 * s;
      if (t < 1.7) canario(ctx, cx, cy, s * 1.8, t * 16);
      viagem(ctx, t, L, s, cx, cy, 1.6, 4.5, (x, y, z) => canario(ctx, x, y, z * 1.6, t * 16), "rgba(255,210,0,A)");
    },
  });

  /* Bologna — as duas torres sobre os telhados vermelhos e os pórticos; a luz da torre mais alta voa até o escudo */
  reg("bologna", {
    T: 4.6, ring: "255,210,200", halo: "rgba(162,28,38,A)",
    init: () => ({ st: starfield(781, 60, 0.4) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), tx = w * 0.68, base = h * 0.86;
      fundo(() => {
        sky(ctx, w, h, [[0, "#0a0d1a"], [0.6, "#1a2f48"], [1, "#a24a3a"]]); stars(ctx, d.st, t, w, h, 0.5, 0); casario(ctx, w, h, base, 783, "#3a1410", m.x * -4);
        ctx.fillStyle = "#4a1a14"; ctx.fillRect(tx - 10 * s, base - 260 * s, 20 * s, 260 * s); ctx.save(); ctx.translate(tx + 34 * s, base); ctx.rotate(0.06); ctx.fillRect(-11 * s, -150 * s, 22 * s, 150 * s); ctx.restore(); // Asinelli e Garisenda
      });
      const acende = span(t, 0.3, 1.4); glow(ctx, tx, base - 264 * s, 60 * s, "rgba(255,200,140,A)", acende);
      viagem(ctx, t, L, s, tx, base - 264 * s, 1.4, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(255,180,140,A)"), "rgba(162,28,38,A)");
    },
  });

  /* Atalanta — a maçã de ouro do mito da corredora Atalanta rola da Città Alta de Bérgamo e voa até o escudo */
  const maca = (ctx, x, y, s) => { const g = ctx.createRadialGradient(x - 4 * s, y - 4 * s, 1, x, y, 12 * s); g.addColorStop(0, "#fff2a0"); g.addColorStop(1, "#c89a10"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 11 * s, 0, TAU); ctx.fill(); ctx.fillStyle = "#3a8a3a"; ctx.beginPath(); ctx.ellipse(x + 5 * s, y - 12 * s, 6 * s, 3 * s, -0.4, 0, TAU); ctx.fill(); };
  reg("atalanta", {
    T: 4.6, ring: "255,240,180", halo: "rgba(30,113,184,A)",
    init: () => ({ st: starfield(791, 70, 0.4) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => {
        sky(ctx, w, h, [[0, "#040a18"], [0.7, "#1e3a6a"], [1, "#3a5a8a"]]); stars(ctx, d.st, t, w, h, 0.5, 0);
        ctx.fillStyle = "#101828"; ctx.beginPath(); ctx.moveTo(w * 0.45, h); ctx.quadraticCurveTo(w * 0.75, h * 0.3, w + 20, h * 0.5); ctx.lineTo(w + 20, h); ctx.fill(); // a colina
        casario(ctx, w, h, h * 0.48, 793, "#1a2438", 0); ctx.fillStyle = "#101828"; ctx.fillRect(0, h * 0.48, w * 0.6, h);
      });
      const rola = span(t, 0.2, 1.5), mx = lerp(w * 0.86, w * 0.62, rola), my = lerp(h * 0.46, h * 0.78, rola);
      if (t < 1.6) maca(ctx, mx, my, s);
      viagem(ctx, t, L, s, mx, my, 1.5, 4.5, (x, y, z) => maca(ctx, x, y, z), "rgba(242,194,48,A)");
    },
  });

  /* Napoli — o Vesúvio sobre a baía ao anoitecer; o vulcão solta uma brasa que voa até o escudo */
  reg("napoli", {
    T: 4.6, ring: "220,240,255", halo: "rgba(18,160,215,A)",
    init: () => ({ fu: particles(801, 40) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), vx = w * 0.7, topo = h * 0.36;
      fundo(() => {
        sky(ctx, w, h, [[0, "#0a1a3a"], [0.6, "#3a6aa0"], [1, "#f2a86a"]]);
        ctx.fillStyle = "#2a2a3a"; ctx.beginPath(); ctx.moveTo(w * 0.42, h * 0.7); ctx.lineTo(vx - 24 * s, topo); ctx.lineTo(vx + 24 * s, topo); ctx.lineTo(w * 1.0, h * 0.7); ctx.fill(); // o Vesúvio
      });
      waves(ctx, t, w, h, 0.72, 2.6, "#1a4a7a", 0.7); shimmer(ctx, t, w, h, 0.73, 0.96, "rgba(255,210,150,A)", 60);
      for (const p of d.fu) { const q = ((t * 0.15 * p.v + p.y) % 1 + 1) % 1; ctx.fillStyle = `rgba(200,200,210,${0.35 * (1 - q)})`; ctx.beginPath(); ctx.arc(vx + q * 60 * s + (p.x - 0.5) * 30 * s, topo - q * 120 * s, (6 + q * 20) * s, 0, TAU); ctx.fill(); }
      glow(ctx, vx, topo, 50 * s, "rgba(255,120,60,A)", 0.5 + 0.3 * Math.sin(t * 5));
      viagem(ctx, t, L, s, vx, topo, 1.4, 4.5, (x, y, z) => { glow(ctx, x, y, 26 * z, "rgba(255,140,70,A)", 0.9); ctx.fillStyle = "#ffcf8a"; ctx.beginPath(); ctx.arc(x, y, 6 * z, 0, TAU); ctx.fill(); }, "rgba(18,160,215,A)");
    },
  });

  /* Torino — a basílica de Superga no alto da colina, sobre Turim; a luz da cúpula sobe até o escudo */
  reg("torino", {
    T: 4.6, ring: "255,220,200", halo: "rgba(138,30,3,A)",
    init: () => ({ st: starfield(811, 80, 0.45) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), bx = w * 0.7, by = h * 0.46;
      fundo(() => {
        sky(ctx, w, h, [[0, "#12040a"], [0.6, "#3a0e10"], [1, "#8a3a20"]]); stars(ctx, d.st, t, w, h, 0.5, m.x * -3);
        ctx.fillStyle = "#1a0a08"; ctx.beginPath(); ctx.moveTo(w * 0.4, h); ctx.quadraticCurveTo(bx, by - 10 * s, w + 20, h * 0.62); ctx.lineTo(w + 20, h); ctx.fill(); // a colina
        ctx.fillStyle = "#2a120c"; ctx.fillRect(bx - 40 * s, by - 20 * s, 80 * s, 26 * s); ctx.beginPath(); ctx.arc(bx, by - 20 * s, 22 * s, Math.PI, 0); ctx.fill(); ctx.fillRect(bx - 3 * s, by - 58 * s, 6 * s, 18 * s); // a basílica
      });
      const acende = span(t, 0.3, 1.4); glow(ctx, bx, by - 30 * s, 80 * s, "rgba(255,190,140,A)", 0.6 * acende);
      viagem(ctx, t, L, s, bx, by - 60 * s, 1.4, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(255,180,140,A)"), "rgba(138,30,3,A)");
    },
  });

  /* Monza — o carro vermelho dá a volta no autódromo e cruza a linha diante da bandeira quadriculada, rumo ao escudo */
  const carro = (ctx, x, y, s) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = "#e30613"; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-20, -8); ctx.lineTo(4, -10); ctx.lineTo(18, -4); ctx.lineTo(28, -2); ctx.lineTo(28, 2); ctx.lineTo(-26, 2); ctx.fill(); ctx.fillStyle = "#111"; for (const x0 of [-16, 16]) { ctx.beginPath(); ctx.arc(x0, 3, 6, 0, TAU); ctx.fill(); } ctx.fillRect(-26, -12, 6, 4); ctx.restore(); };
  reg("monza", {
    T: 4.6, ring: "255,220,220", halo: "rgba(227,6,19,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h);
      fundo(() => {
        sky(ctx, w, h, [[0, "#3a6aa0"], [0.6, "#9cc0e0"], [1, "#e8eef4"]]); drawRidge(ctx, ridge(821, 0.68, 0.06, 12), w, h, "#2f5a34", m.x * -3);
        ctx.fillStyle = "#4a4a50"; ctx.fillRect(0, h * 0.76, w, 40 * tam(w, h)); ctx.fillStyle = "#fff"; for (let x = 0; x < w; x += 40) ctx.fillRect(x, h * 0.76 + 18 * tam(w, h), 20, 3); // a pista
        const fx = w * 0.84; ctx.fillStyle = "#222"; ctx.fillRect(fx, h * 0.46, 3, h * 0.3); for (let i = 0; i < 12; i++) { ctx.fillStyle = (i + Math.floor(i / 4)) % 2 ? "#fff" : "#111"; ctx.fillRect(fx + 3 + (i % 4) * 9, h * 0.46 + Math.floor(i / 4) * 9, 9, 9); }
      });
      const k = ease.inOut(span(t, 0, 1.6)), cx = lerp(w * 0.3, w * 0.8, k), cy = h * 0.76 + 14 * s;
      for (let i = 1; i < 6; i++) { ctx.fillStyle = `rgba(255,255,255,${0.15 * (6 - i) / 6})`; ctx.fillRect(cx - 30 * s - i * 20 * s, cy - 6 * s, 18 * s, 2); }
      if (t < 1.7) carro(ctx, cx, cy, s * 1.4);
      viagem(ctx, t, L, s, cx, cy, 1.6, 4.5, (x, y, z) => carro(ctx, x, y, z), "rgba(227,6,19,A)");
    },
  });

  /* Cagliari — os flamingos rosados levantam voo dos lagos salgados de Cagliari; o primeiro vai até o escudo */
  const flamingo = (ctx, x, y, s, bate) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); const a = Math.sin(bate) * 8; ctx.fillStyle = "#f28fa8"; ctx.beginPath(); ctx.ellipse(0, 0, 12, 5, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-4, -2); ctx.quadraticCurveTo(-12, -14 - a, -22, -6 - a); ctx.quadraticCurveTo(-10, 0, -4, 2); ctx.moveTo(4, -2); ctx.quadraticCurveTo(12, -14 - a, 22, -6 - a); ctx.quadraticCurveTo(10, 0, 4, 2); ctx.fill(); ctx.strokeStyle = "#f28fa8"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(28, -2); ctx.moveTo(-12, 0); ctx.lineTo(-26, 2); ctx.stroke(); ctx.fillStyle = "#111"; ctx.fillRect(28, -3, 4, 2); ctx.restore(); };
  reg("cagliari", {
    T: 4.6, ring: "255,220,230", halo: "rgba(242,143,168,A)",
    init: () => ({ fl: particles(831, 7) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#1a2a5a"], [0.5, "#d07a8a"], [1, "#ffd8b0"]]); drawRidge(ctx, ridge(833, 0.66, 0.08, 7), w, h, "#3a2a3a", m.x * -3); });
      waves(ctx, t, w, h, 0.72, 1.6, "#c8a0b0", 0.4); shimmer(ctx, t, w, h, 0.73, 0.95, "rgba(255,230,240,A)", 50);
      for (const [i, p] of d.fl.entries()) { const q = span(t, 0.1 + i * 0.12, 3.2); if (q > 0 && q < 1) flamingo(ctx, lerp(w * (0.5 + p.x * 0.4), w * 1.1, q), lerp(h * 0.74, h * (0.2 + p.y * 0.2), Math.min(1, q * 2)), s, t * 9 + i); }
      viagem(ctx, t, L, s, w * 0.66, h * 0.4, 1.5, 4.5, (x, y, z) => flamingo(ctx, x, y, z, t * 9), "rgba(242,143,168,A)");
    },
  });

  /* Genoa — a Lanterna, o farol do porto de Gênova, acende ao anoitecer; o facho percorre o mar e leva o escudo */
  reg("genoa", {
    T: 4.6, ring: "255,230,220", halo: "rgba(165,27,43,A)",
    init: () => ({ st: starfield(841, 70, 0.45) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), lx = w * 0.76, base = h * 0.8, topo = base - 170 * s;
      fundo(() => {
        sky(ctx, w, h, [[0, "#040a1a"], [0.6, "#1a2a4a"], [1, "#6a3a3a"]]); stars(ctx, d.st, t, w, h, 0.5, 0); casario(ctx, w, h, base, 843, "#0a0f1c", m.x * -4);
        ctx.fillStyle = "#e8e0d0"; ctx.fillRect(lx - 14 * s, base - 90 * s, 28 * s, 90 * s); ctx.fillRect(lx - 11 * s, topo + 20 * s, 22 * s, 64 * s); ctx.fillRect(lx - 8 * s, topo, 16 * s, 20 * s); // a Lanterna em dois blocos
      });
      waves(ctx, t, w, h, 0.86, 2.4, "#0a1a2a", 0.6);
      const a = Math.PI + 0.3 + Math.sin(t * 1.4) * 0.6;
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(255,240,180,.18)"; ctx.beginPath(); ctx.moveTo(lx, topo + 8 * s); ctx.lineTo(lx + Math.cos(a - 0.07) * w, topo + Math.sin(a - 0.07) * w * 0.3); ctx.lineTo(lx + Math.cos(a + 0.07) * w, topo + Math.sin(a + 0.07) * w * 0.3); ctx.fill(); ctx.restore();
      glow(ctx, lx, topo + 8 * s, 40 * s, "rgba(255,240,180,A)", 0.9);
      viagem(ctx, t, L, s, lx, topo + 8 * s, 1.5, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(255,240,180,A)"), "rgba(165,27,43,A)");
    },
  });

  /* Sassuolo — o forno da fábrica de cerâmica acende; o azulejo verde sai esmaltado e voa até o escudo */
  const azulejo = (ctx, x, y, s, r) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = "#f2f2ea"; ctx.fillRect(-12 * s, -12 * s, 24 * s, 24 * s); ctx.fillStyle = "#00a752"; ctx.beginPath(); ctx.moveTo(-12 * s, 0); ctx.quadraticCurveTo(0, -12 * s, 12 * s, 0); ctx.quadraticCurveTo(0, 12 * s, -12 * s, 0); ctx.fill(); ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(0, 0, 3 * s, 0, TAU); ctx.fill(); ctx.restore(); };
  reg("sassuolo", {
    T: 4.6, ring: "220,255,230", halo: "rgba(0,167,82,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), fx = w * 0.68, fy = h * 0.7;
      fundo(() => { sky(ctx, w, h, [[0, "#050a06"], [0.6, "#0e2a16"], [1, "#1a3a20"]]); ctx.fillStyle = "#121a14"; ctx.fillRect(w * 0.5, h * 0.4, w * 0.5, h); ctx.fillRect(w * 0.88, h * 0.18, 18, h * 0.3); }); // a fábrica e a chaminé
      const acende = span(t, 0.2, 1.2);
      ctx.fillStyle = "#2a1a10"; ctx.fillRect(fx - 60 * s, fy - 50 * s, 120 * s, 60 * s); ctx.fillStyle = `rgba(255,${120 + acende * 80},40,${0.4 + 0.6 * acende})`; ctx.fillRect(fx - 40 * s, fy - 36 * s, 80 * s, 34 * s); // a boca do forno
      glow(ctx, fx, fy - 20 * s, 120 * s, "rgba(255,150,60,A)", 0.4 * acende);
      const sai = ease.out(span(t, 0.9, 1.6)), ax = fx, ay = fy - 20 * s - sai * 30 * s;
      if (t < 1.7) azulejo(ctx, ax, ay, s, 0);
      viagem(ctx, t, L, s, ax, ay, 1.6, 4.5, (x, y, z, k) => azulejo(ctx, x, y, z, k * 3), "rgba(0,167,82,A)");
    },
  });

  /* Lecce — a fachada barroca da basílica de Santa Croce; a rosácea acende e o centro dela voa até o escudo */
  reg("lecce", {
    T: 4.6, ring: "255,245,200", halo: "rgba(251,226,0,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), rx = w * 0.7, ry = h * 0.42;
      fundo(() => {
        sky(ctx, w, h, [[0, "#1a0e1a"], [0.6, "#6a3a3a"], [1, "#e8b07a"]]);
        ctx.fillStyle = "#d8b87a"; ctx.fillRect(rx - 130 * s, h * 0.2, 260 * s, h); for (let i = -3; i <= 3; i++) { ctx.fillStyle = "#b8945a"; ctx.fillRect(rx + i * 38 * s - 4 * s, h * 0.24, 8 * s, h); } // a fachada de pedra de Lecce
      });
      const acende = span(t, 0.2, 1.4);
      ctx.fillStyle = "#6a4a2a"; ctx.beginPath(); ctx.arc(rx, ry, 56 * s, 0, TAU); ctx.fill();
      for (let i = 0; i < 16; i++) { ctx.save(); ctx.translate(rx, ry); ctx.rotate((i / 16) * TAU + t * 0.2); ctx.fillStyle = `rgba(251,226,0,${0.3 + 0.6 * acende})`; ctx.beginPath(); ctx.ellipse(0, -34 * s, 7 * s, 16 * s, 0, 0, TAU); ctx.fill(); ctx.restore(); }
      glow(ctx, rx, ry, 80 * s, "rgba(251,226,0,A)", 0.5 * acende);
      viagem(ctx, t, L, s, rx, ry, 1.4, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(251,226,0,A)"), "rgba(215,25,32,A)");
    },
  });

  /* Fiorentina — Florença ao pôr do sol: a cúpula de Brunelleschi brilha sobre o Arno e a lanterna do alto voa até o escudo */
  reg("fiorentina", {
    T: 4.6, ring: "235,220,255", halo: "rgba(89,44,130,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.7, base = h * 0.76;
      fundo(() => {
        sky(ctx, w, h, [[0, "#2a1440"], [0.55, "#8a4a7a"], [1, "#f2b07a"]]); casario(ctx, w, h, base, 851, "#3a2030", m.x * -4);
        ctx.fillStyle = "#a8563a"; ctx.beginPath(); ctx.moveTo(cx - 70 * s, base - 60 * s); ctx.quadraticCurveTo(cx - 64 * s, base - 170 * s, cx, base - 180 * s); ctx.quadraticCurveTo(cx + 64 * s, base - 170 * s, cx + 70 * s, base - 60 * s); ctx.fill(); // a cúpula
        ctx.strokeStyle = "#f2e6d0"; ctx.lineWidth = 2; for (const k of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(cx + k * 120 * s, base - 60 * s); ctx.quadraticCurveTo(cx + k * 90 * s, base - 160 * s, cx, base - 180 * s); ctx.stroke(); }
        ctx.fillStyle = "#e8dcc4"; ctx.fillRect(cx - 80 * s, base - 60 * s, 160 * s, 60 * s); ctx.fillRect(cx - 6 * s, base - 200 * s, 12 * s, 20 * s);
      });
      waves(ctx, t, w, h, 0.86, 1.6, "#4a3a5a", 0.4); shimmer(ctx, t, w, h, 0.87, 0.97, "rgba(255,210,170,A)", 40);
      glow(ctx, cx, base - 196 * s, 50 * s, "rgba(255,220,170,A)", span(t, 0.3, 1.3));
      viagem(ctx, t, L, s, cx, base - 200 * s, 1.4, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(200,160,255,A)"), "rgba(89,44,130,A)");
    },
  });

  /* Udinese — o castelo de Údine no alto da colina, com os Alpes ao fundo; o anjo de ouro do topo voa até o escudo */
  reg("udinese", {
    T: 4.6, ring: "240,240,240", halo: "rgba(166,166,166,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.7, cy = h * 0.5;
      fundo(() => {
        sky(ctx, w, h, [[0, "#1a2a3a"], [0.6, "#7a9ab0"], [1, "#e8eef2"]]); drawRidge(ctx, ridge(861, 0.44, 0.22, 7), w, h, "#c8d4dc", m.x * -2); drawRidge(ctx, ridge(863, 0.5, 0.14, 9), w, h, "#5a6a74", m.x * -4);
        ctx.fillStyle = "#2a3a2a"; ctx.beginPath(); ctx.moveTo(w * 0.42, h); ctx.quadraticCurveTo(cx, cy + 20 * s, w + 20, h * 0.7); ctx.lineTo(w + 20, h); ctx.fill();
        ctx.fillStyle = "#e8e0d0"; ctx.fillRect(cx - 50 * s, cy - 10 * s, 100 * s, 34 * s); ctx.fillRect(cx - 4 * s, cy - 40 * s, 8 * s, 30 * s); // o castelo
      });
      const brilho = span(t, 0.3, 1.3); glow(ctx, cx, cy - 46 * s, 40 * s, "rgba(255,220,120,A)", brilho);
      const anjo = (x, y, z) => { ctx.fillStyle = "#e8c45a"; ctx.beginPath(); ctx.moveTo(x, y - 8 * z); ctx.lineTo(x - 4 * z, y + 10 * z); ctx.lineTo(x + 4 * z, y + 10 * z); ctx.fill(); ctx.beginPath(); ctx.arc(x, y - 10 * z, 3 * z, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(x, y - 4 * z); ctx.quadraticCurveTo(x - 14 * z, y - 14 * z, x - 16 * z, y); ctx.lineTo(x, y); ctx.moveTo(x, y - 4 * z); ctx.quadraticCurveTo(x + 14 * z, y - 14 * z, x + 16 * z, y); ctx.lineTo(x, y); ctx.fill(); };
      if (t < 1.5) anjo(cx, cy - 50 * s, s);
      viagem(ctx, t, L, s, cx, cy - 50 * s, 1.4, 4.5, (x, y, z) => anjo(x, y, z), "rgba(255,220,120,A)");
    },
  });

  /* Venezia — a gôndola desliza pelo canal à noite, entre os palácios; a lanterna da proa leva o escudo */
  reg("venezia", {
    T: 4.6, ring: "255,220,180", halo: "rgba(244,122,32,A)",
    init: () => ({ st: starfield(871, 70, 0.4) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => {
        sky(ctx, w, h, [[0, "#04060e"], [0.6, "#1a1a2e"], [1, "#3a2a2a"]]); stars(ctx, d.st, t, w, h, 0.5, 0);
        const r = rand(873); let x = w * 0.4; while (x < w + 20) { const bw = 50 + r() * 40, bh = h * (0.3 + r() * 0.2); ctx.fillStyle = "#1a1418"; ctx.fillRect(x, h * 0.72 - bh, bw, bh); for (let yy = h * 0.72 - bh + 12; yy < h * 0.7; yy += 22) for (let xx = x + 8; xx < x + bw - 8; xx += 16) { ctx.fillStyle = r() > 0.5 ? "rgba(255,190,110,.55)" : "rgba(0,0,0,0)"; ctx.beginPath(); ctx.arc(xx + 3, yy, 3, Math.PI, 0); ctx.fillRect(xx, yy, 6, 8); ctx.fill(); } x += bw + 4; } // palácios com janelas em arco
      });
      waves(ctx, t, w, h, 0.74, 2, "#1e3e40", 0.5); shimmer(ctx, t, w, h, 0.75, 0.96, "rgba(255,190,110,A)", 90);
      const gx = lerp(w * 0.44, w * 0.68, ease.inOut(span(t, 0, 2))), gy = h * 0.8;
      ctx.fillStyle = "#0a0a0a"; ctx.beginPath(); ctx.moveTo(gx - 70 * s, gy - 10 * s); ctx.quadraticCurveTo(gx, gy + 12 * s, gx + 70 * s, gy - 14 * s); ctx.lineTo(gx + 64 * s, gy - 6 * s); ctx.quadraticCurveTo(gx, gy + 18 * s, gx - 64 * s, gy - 4 * s); ctx.fill(); // a gôndola
      ctx.fillRect(gx + 66 * s, gy - 26 * s, 4 * s, 14 * s); ctx.strokeStyle = "#0a0a0a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx - 40 * s, gy - 40 * s); ctx.lineTo(gx - 20 * s, gy + 10 * s); ctx.stroke();
      glow(ctx, gx + 68 * s, gy - 28 * s, 26 * s, "rgba(244,122,32,A)", 0.9);
      viagem(ctx, t, L, s, gx + 68 * s, gy - 28 * s, 1.8, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(244,122,32,A)"), "rgba(244,122,32,A)");
    },
  });

  /* Parma — o campo de violetas diante do Batistério de Parma; uma violeta sobe com o vento até o escudo */
  const violeta = (ctx, x, y, s, r) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); for (let i = 0; i < 5; i++) { ctx.save(); ctx.rotate((i / 5) * TAU); ctx.fillStyle = "#7a3fb0"; ctx.beginPath(); ctx.ellipse(0, -6 * s, 4 * s, 6 * s, 0, 0, TAU); ctx.fill(); ctx.restore(); } ctx.fillStyle = "#ffd200"; ctx.beginPath(); ctx.arc(0, 0, 2.6 * s, 0, TAU); ctx.fill(); ctx.restore(); };
  reg("parma", {
    T: 4.6, ring: "240,225,255", halo: "rgba(122,63,176,A)",
    init: () => ({ vi: particles(881, 40) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), bx = w * 0.82, by = h * 0.7;
      fundo(() => {
        sky(ctx, w, h, [[0, "#3a6aa0"], [0.6, "#b0c8e0"], [1, "#f6eadc"]]);
        ctx.fillStyle = "#e6c8b0"; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; ctx.lineTo(bx + Math.cos(a) * 50 * s, by - 60 * s + Math.sin(a) * 14 * s); } ctx.fill(); ctx.fillRect(bx - 48 * s, by - 60 * s, 96 * s, 70 * s); // o Batistério octogonal
        ctx.fillStyle = "#2f6a34"; ctx.fillRect(0, h * 0.8, w, h);
      });
      for (const p of d.vi) violeta(ctx, w * (0.42 + p.x * 0.58), h * (0.82 + p.y * 0.15), s * 0.7, Math.sin(t + p.p) * 0.2);
      const sobe = span(t, 0.4, 1.5), x0 = w * 0.64, y0 = h * 0.84 - sobe * 60 * s;
      if (t < 1.6) violeta(ctx, x0, y0, s * 1.3, t);
      viagem(ctx, t, L, s, x0, y0, 1.5, 4.5, (x, y, z, k) => violeta(ctx, x, y, z * 1.3, k * 4), "rgba(122,63,176,A)");
    },
  });
})();
