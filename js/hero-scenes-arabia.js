/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 27481ad32e · Entre Linhas */
/* ==========================================================================
   Entre Linhas — Arábia Saudita: cena de abertura de cada clube da Saudi Pro League (cadastro e GOL! em js/clubes-arabia.js)
   Mesma linguagem dos outros países: céu em camadas, paralaxe, partículas e um personagem que viaja até formar o escudo,
   em cerca de 4,6 s. Desenhos próprios em canvas; com a foto da cidade, ela entra no lugar do fundo desenhado.
   ========================================================================== */
(() => {
  "use strict";
  const K = window.HERO_SCENES?.kit;
  if (!K?.pecas) return;
  const { clamp, lerp, span, ease, rand } = K;
  const { sky, glow, starfield, stars, waves, shimmer, sun, bird, particles, toCrest, ridge, drawRidge } = K.pecas;
  const mostra = (id) => window.IDENTIDADES_MAO?.arabia?.mostra(id) ?? true;
  const reg = (id, cena) => { if (mostra(id)) K.pecas.reg(id, cena); };
  const TAU = Math.PI * 2;
  const tam = (w, h) => Math.min(h / 330, w / 560);
  function viagem(ctx, t, L, s, x0, y0, t0, t1, desenha, cor) {
    const k = ease.inOut(span(t, t0, t1));
    if (k <= 0) return;
    ctx.globalAlpha = 1 - span(t, t1 - 0.05, t1 + 0.4);
    for (let i = 9; i > 0; i--) { const [x, y] = toCrest(clamp(k - i * 0.02), x0, y0, L, 0.6); ctx.fillStyle = cor.replace("A", 0.28 * (1 - i / 10)); ctx.beginPath(); ctx.arc(x, y, (8 - i * 0.5) * s * (1 + k), 0, TAU); ctx.fill(); }
    const [x, y] = toCrest(k, x0, y0, L, 0.6);
    desenha(x, y, s * (1 + k * 0.7), k);
    ctx.globalAlpha = 1;
  }
  const luz = (ctx, x, y, z, cor) => { glow(ctx, x, y, 30 * z, cor, 0.9); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 5 * z, 0, TAU); ctx.fill(); };
  const pinta = (ctx, cor, pts) => { ctx.fillStyle = cor; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };
  const dunas = (ctx, w, h, y, cores, dx = 0) => cores.forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, y + i * 26); for (let x = 0; x <= w + 40; x += 40) ctx.lineTo(x + dx * (i + 1), y + i * 26 - Math.sin(x * 0.008 + i * 2) * 22); ctx.lineTo(w, h); ctx.fill(); });
  const palmeira = (ctx, x, y, s, t = 0, cor = "#1a3a1a") => { ctx.strokeStyle = cor; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 6 * s, y - 40 * s, x, y - 70 * s); ctx.stroke(); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.55 + Math.sin(t + i) * 0.05; ctx.beginPath(); ctx.moveTo(x, y - 70 * s); ctx.quadraticCurveTo(x + Math.cos(a) * 26 * s, y - 70 * s + Math.sin(a) * 26 * s - 8 * s, x + Math.cos(a) * 40 * s, y - 70 * s + Math.sin(a) * 40 * s + 14 * s); ctx.stroke(); } };
  const DESERTO = ["#e8c890", "#d8b070", "#c89a5a"];

  /* Al-Hilal — o crescente (hilal) nasce sobre a torre do Kingdom Centre, em Riad, e vira o escudo */
  const crescente = (ctx, x, y, s) => { const r = 16 * s; glow(ctx, x, y, 30 * s, "rgba(200,220,255,A)", 0.5); ctx.fillStyle = "#f8f4e0"; ctx.beginPath(); ctx.arc(x, y, r, 1.009, TAU - 1.009); ctx.arc(x + 0.45 * r, y, 0.85 * r, -1.473, 1.473, true); ctx.fill(); };
  reg("al-hilal", {
    T: 4.6, ring: "220,230,255", halo: "rgba(10,61,145,A)",
    init: () => ({ st: starfield(1401, 100, 0.6) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), tx = w * 0.7, base = h * 0.88;
      fundo(() => { sky(ctx, w, h, [[0, "#020818"], [0.6, "#0a1e4a"], [1, "#2a3a6a"]]); stars(ctx, d.st, t, w, h, 0.7, m.x * -3);
        const r = rand(1403); for (let x = w * 0.38; x < w; x += 34 * s) { const bh = (30 + r() * 70) * s; ctx.fillStyle = "#06091a"; ctx.fillRect(x, base - bh, 30 * s, bh); }
        pinta(ctx, "#0e1430", [[tx - 34 * s, base], [tx - 20 * s, base - 230 * s], [tx + 20 * s, base - 230 * s], [tx + 34 * s, base]]); ctx.fillStyle = "#020818"; ctx.beginPath(); ctx.moveTo(tx - 20 * s, base - 230 * s); ctx.quadraticCurveTo(tx, base - 180 * s, tx + 20 * s, base - 230 * s); ctx.fill(); });
      const sobe = ease.out(span(t, 0, 1.4)), cx = tx, cy = lerp(base - 200 * s, base - 270 * s, sobe);
      if (t < 1.5) crescente(ctx, cx, cy, s * (0.6 + 0.4 * sobe));
      viagem(ctx, t, L, s, cx, cy, 1.4, 4.5, (x, y, z) => crescente(ctx, x, y, z), "rgba(10,61,145,A)");
    },
  });

  /* Al-Nassr — o globo dourado da torre Al Faisaliah acende ao pôr do sol sobre Riad e vai até o escudo */
  reg("al-nassr", {
    T: 4.6, ring: "255,245,200", halo: "rgba(249,210,43,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), tx = w * 0.7, base = h * 0.88, gy = base - 190 * s;
      fundo(() => { sky(ctx, w, h, [[0, "#1b2a5a"], [0.55, "#e08a4a"], [1, "#f9d22b"]]); dunas(ctx, w, h, h * 0.82, ["#c89a5a"], m.x * -2);
        pinta(ctx, "#2a2a3a", [[tx - 30 * s, base], [tx - 4 * s, gy - 60 * s], [tx + 4 * s, gy - 60 * s], [tx + 30 * s, base]]); });
      const acende = span(t, 0.2, 1.2); ctx.fillStyle = `rgba(249,210,43,${0.4 + 0.6 * acende})`; ctx.beginPath(); ctx.arc(tx, gy, 14 * s, 0, TAU); ctx.fill(); glow(ctx, tx, gy, 50 * s, "rgba(249,210,43,A)", acende);
      viagem(ctx, t, L, s, tx, gy, 1.3, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(249,210,43,A)"), "rgba(27,58,138,A)");
    },
  });

  /* Al-Qadsiah — a torre d'água de Khobar, na orla do Golfo; a luz do alto se acende e vai até o escudo */
  reg("al-qadsiah", {
    T: 4.6, ring: "255,230,200", halo: "rgba(212,0,26,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), tx = w * 0.72, agua = h * 0.74;
      fundo(() => { sky(ctx, w, h, [[0, "#1a2a5a"], [0.6, "#a0b8d8"], [1, "#f8e0b0"]]);
        ctx.fillStyle = "#e8e4dc"; ctx.fillRect(tx - 6 * s, agua - 170 * s, 12 * s, 170 * s); ctx.beginPath(); ctx.ellipse(tx, agua - 180 * s, 36 * s, 22 * s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#c8d4e0"; ctx.beginPath(); ctx.ellipse(tx, agua - 186 * s, 30 * s, 8 * s, 0, 0, TAU); ctx.fill(); });
      waves(ctx, t, w, h, agua / h, 2, "#2a7aa0", 0.6); shimmer(ctx, t, w, h, agua / h + 0.01, 0.97, "rgba(255,255,255,A)", 60);
      glow(ctx, tx, agua - 200 * s, 30 * s, "rgba(255,210,120,A)", span(t, 0.3, 1.2));
      viagem(ctx, t, L, s, tx, agua - 200 * s, 1.3, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(246,211,0,A)"), "rgba(212,0,26,A)");
    },
  });

  /* Al-Ahli — Al-Balad, a velha Jidá de casas de pedra de coral e janelas de madeira (roshan); as janelas acendem e a última vai até o escudo */
  reg("al-ahli", {
    T: 4.6, ring: "220,255,230", halo: "rgba(0,122,61,A)",
    init: () => ({ st: starfield(1411, 60, 0.35) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), base = h * 0.94;
      fundo(() => { sky(ctx, w, h, [[0, "#04081a"], [0.6, "#1a2a4a"], [1, "#4a3a4a"]]); stars(ctx, d.st, t, w, h, 0.5, 0); for (let i = 0; i < 4; i++) { ctx.fillStyle = "#d8c8a8"; ctx.fillRect(w * 0.42 + i * 80 * s, base - (200 + (i % 2) * 30) * s, 76 * s, h); } });
      const acende = span(t, 0, 1.4);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = w * 0.42 + i * 80 * s + 14 * s, y = base - (170 + (i % 2) * 30) * s + j * 50 * s, on = (i * 3 + j) / 12 < acende; ctx.fillStyle = "#6a3a1a"; ctx.fillRect(x, y, 48 * s, 36 * s); if (on) { ctx.fillStyle = "rgba(255,200,120,.75)"; for (let k = 0; k < 4; k++) ctx.fillRect(x + 4 * s + k * 11 * s, y + 4 * s, 6 * s, 28 * s); } }
      const jx = w * 0.42 + 3 * 80 * s + 38 * s, jy = base - 200 * s + 2 * 50 * s + 18 * s;
      viagem(ctx, t, L, s, jx, jy, 1.4, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(255,200,120,A)"), "rgba(0,122,61,A)");
    },
  });

  /* Al-Ittihad — a fonte do Rei Fahd lança o jato mais alto do mundo sobre o Mar Vermelho; a gota do alto vai até o escudo */
  reg("al-ittihad", {
    T: 4.6, ring: "255,250,200", halo: "rgba(246,211,0,A)",
    init: () => ({ g: particles(1421, 120) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), fx = w * 0.7, agua = h * 0.82;
      fundo(() => { sky(ctx, w, h, [[0, "#06102a"], [0.6, "#2a3a6a"], [1, "#d08a5a"]]); const r = rand(1423); for (let x = w * 0.38; x < w; x += 30 * s) { const bh = (20 + r() * 50) * s; ctx.fillStyle = "#0a1020"; ctx.fillRect(x, agua - 20 * s - bh, 26 * s, bh); } });
      waves(ctx, t, w, h, agua / h, 2, "#1a3a5a", 0.5); shimmer(ctx, t, w, h, agua / h + 0.01, 0.97, "rgba(255,230,180,A)", 60);
      const alt = ease.out(span(t, 0, 1.2)) * 260 * s, topo = agua - alt;
      for (const p of d.g) { const q = ((t * 0.8 * p.v + p.y) % 1 + 1) % 1, y = lerp(agua, topo, q), x = fx + (p.x - 0.5) * 10 * s * (1 + q * 2); ctx.fillStyle = `rgba(230,245,255,${0.7 * (1 - q * 0.5)})`; ctx.fillRect(x, y, 2, 3); }
      glow(ctx, fx, topo, 30 * s, "rgba(220,240,255,A)", 0.6);
      viagem(ctx, t, L, s, fx, topo, 1.3, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(246,211,0,A)"), "rgba(246,211,0,A)");
    },
  });

  /* Al-Shabab — o Leão (Al-Layth) sobe ao Fim do Mundo, os penhascos de Tuwaiq perto de Riad, ruge ao pôr do sol e salta até o escudo */
  reg("al-shabab", {
    T: 4.6, ring: "240,240,240", halo: "rgba(200,162,74,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), lx = w * 0.7, ly = h * 0.42;
      fundo(() => { sky(ctx, w, h, [[0, "#2a1a3a"], [0.55, "#e07a4a"], [1, "#fbd08a"]]); pinta(ctx, "#8a5a3a", [[w * 0.4, h], [w * 0.48, h * 0.52], [w * 0.86, h * 0.5], [w * 0.92, h * 0.6], [w, h * 0.62], [w, h]]); dunas(ctx, w, h, h * 0.86, ["#c89a5a"], m.x * -2); });
      const ruge = span(t, 0.4, 1.0) * (1 - span(t, 1.2, 1.5));
      if (t < 1.5) K.pecas.lionHead(ctx, lx, ly, s * 0.9, ruge, "#8a5a2a", "#d8a050");
      viagem(ctx, t, L, s, lx, ly, 1.4, 4.5, (x, y, z) => K.pecas.lionHead(ctx, x, y, z * 0.8, 0, "#8a5a2a", "#d8a050"), "rgba(200,162,74,A)");
    },
  });

  /* Neom — a linha espelhada atravessa o deserto e reflete o céu; um feixe corre ao longo dela até o escudo */
  reg("neom", {
    T: 4.6, ring: "230,240,255", halo: "rgba(200,162,74,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), y0 = h * 0.5;
      fundo(() => { sky(ctx, w, h, [[0, "#1a2a5a"], [0.6, "#8ab0d8"], [1, "#f8e0c0"]]); drawRidge(ctx, ridge(1431, 0.48, 0.1, 6), w, h, "#8a6a5a", m.x * -2); dunas(ctx, w, h, h * 0.7, DESERTO, m.x * -2); });
      const g = ctx.createLinearGradient(0, y0 - 40 * s, 0, y0 + 40 * s); g.addColorStop(0, "#cfe4f8"); g.addColorStop(1, "#7a9ac0");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(w * 0.36, y0 + 30 * s); ctx.lineTo(w, y0 - 10 * s); ctx.lineTo(w, y0 + 40 * s); ctx.lineTo(w * 0.36, y0 + 54 * s); ctx.fill();
      const k = ease.inOut(span(t, 0, 1.5)), bx = lerp(w * 0.38, w * 0.74, k), by = lerp(y0 + 40 * s, y0 + 16 * s, k);
      glow(ctx, bx, by, 34 * s, "rgba(255,240,200,A)", 0.9);
      viagem(ctx, t, L, s, bx, by, 1.5, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(200,162,74,A)"), "rgba(200,162,74,A)");
    },
  });

  /* Al-Kholood — o órix-da-arábia atravessa as dunas de Ar Rass ao amanhecer e salta até o escudo */
  const orix = (ctx, x, y, s, p) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = "#f2ead8"; ctx.beginPath(); ctx.ellipse(0, 0, 18, 9, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(18, -8, 6, 5, -0.3, 0, TAU); ctx.fill(); ctx.strokeStyle = "#3a2a1a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(18, -12); ctx.lineTo(10, -34); ctx.moveTo(21, -12); ctx.lineTo(15, -34); ctx.stroke(); ctx.strokeStyle = "#f2ead8"; ctx.lineWidth = 3; for (const [px, dd] of [[-12, Math.sin(p) * 6], [-4, -Math.sin(p) * 6], [8, Math.sin(p) * 6], [14, -Math.sin(p) * 6]]) { ctx.beginPath(); ctx.moveTo(px, 6); ctx.lineTo(px + dd, 20); ctx.stroke(); } ctx.restore(); };
  reg("al-kholood", {
    T: 4.6, ring: "255,240,220", halo: "rgba(154,10,42,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#2a3a6a"], [0.6, "#e0a070"], [1, "#fbe0b0"]]); sun(ctx, w * 0.54, h * 0.66, 30 * s, "#fff2c0", "rgba(255,190,110,A)"); dunas(ctx, w, h, h * 0.7, DESERTO, m.x * -3); });
      const corre = span(t, 0, 1.6), ox = lerp(w * 0.44, w * 0.72, corre), oy = h * 0.74 - Math.abs(Math.sin(t * 8)) * 8 * s;
      if (t < 1.7) orix(ctx, ox, oy, s * 1.3, t * 12);
      viagem(ctx, t, L, s, ox, oy, 1.6, 4.5, (x, y, z) => orix(ctx, x, y, z, t * 12), "rgba(154,10,42,A)");
    },
  });

  /* Al-Ettifaq — o dhow, barco de madeira do Golfo, entra na baía de Dammam com a vela aberta e navega até o escudo */
  const dhow = (ctx, x, y, s, roll = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(roll); pinta(ctx, "#8a5a2a", [[-34 * s, -6 * s], [36 * s, -10 * s], [24 * s, 8 * s], [-26 * s, 8 * s]]); ctx.strokeStyle = "#5a3a1a"; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(0, -6 * s); ctx.lineTo(4 * s, -60 * s); ctx.stroke(); pinta(ctx, "#f2ead8", [[4 * s, -60 * s], [30 * s, -14 * s], [-18 * s, -14 * s]]); ctx.restore(); };
  reg("al-ettifaq", {
    T: 4.6, ring: "220,255,230", halo: "rgba(10,138,58,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), agua = h * 0.74;
      fundo(() => { sky(ctx, w, h, [[0, "#1a3a6a"], [0.6, "#90b8d8"], [1, "#f8e0b0"]]); const r = rand(1441); for (let x = w * 0.38; x < w; x += 30 * s) { const bh = (16 + r() * 40) * s; ctx.fillStyle = "#c8c0b0"; ctx.fillRect(x, agua - bh, 26 * s, bh); } });
      waves(ctx, t, w, h, agua / h, 2.2, "#2a7a9a", 0.6); shimmer(ctx, t, w, h, agua / h + 0.01, 0.97, "rgba(255,255,255,A)", 60);
      const bx = lerp(w * 0.44, w * 0.72, ease.out(span(t, 0, 1.6))), by = h * 0.82;
      if (t < 1.7) dhow(ctx, bx, by, s * 1.2, Math.sin(t * 2) * 0.04);
      viagem(ctx, t, L, s, bx, by - 30 * s, 1.6, 4.5, (x, y, z) => dhow(ctx, x, y + 30 * z, z, 0), "rgba(10,138,58,A)");
    },
  });

  /* Al-Diriyah — as muralhas de barro de At-Turaif, berço do primeiro Estado saudita; as ameias acendem ao anoitecer e a luz vai até o escudo */
  reg("al-diriyah", {
    T: 4.6, ring: "255,235,210", halo: "rgba(200,162,74,A)",
    init: () => ({ st: starfield(1451, 70, 0.4) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), base = h * 0.84;
      fundo(() => { sky(ctx, w, h, [[0, "#0a0e2a"], [0.6, "#4a3050"], [1, "#d08a5a"]]); stars(ctx, d.st, t, w, h, 0.5, 0);
        for (let i = 0; i < 5; i++) { const x = w * 0.42 + i * 60 * s, bh = (90 + (i % 3) * 30) * s; ctx.fillStyle = "#8a5a3a"; ctx.fillRect(x, base - bh, 56 * s, bh + h); for (let k = 0; k < 5; k++) pinta(ctx, "#8a5a3a", [[x + k * 11 * s, base - bh], [x + k * 11 * s + 5 * s, base - bh - 10 * s], [x + k * 11 * s + 10 * s, base - bh]]); } });
      const acende = span(t, 0, 1.3);
      for (let i = 0; i < 5; i++) glow(ctx, w * 0.42 + i * 60 * s + 28 * s, base - 40 * s, 24 * s, "rgba(255,190,110,A)", (i / 5 < acende ? 0.8 : 0));
      viagem(ctx, t, L, s, w * 0.42 + 4 * 60 * s + 28 * s, base - 40 * s, 1.3, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(200,162,74,A)"), "rgba(200,162,74,A)");
    },
  });

  /* Al-Khaleej — o mergulhador de pérolas de Saihat volta à superfície do Golfo com a ostra aberta; a pérola sobe até o escudo */
  const perola = (ctx, x, y, s) => { glow(ctx, x, y, 22 * s, "rgba(255,250,240,A)", 0.8); const g = ctx.createRadialGradient(x - 3 * s, y - 3 * s, 1, x, y, 9 * s); g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#c8c0d8"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 8 * s, 0, TAU); ctx.fill(); };
  reg("al-khaleej", {
    T: 4.6, ring: "250,250,240", halo: "rgba(19,75,47,A)",
    init: () => ({ b: particles(1461, 40) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), sup = h * 0.36;
      fundo(() => { sky(ctx, w, h, [[0, "#3a7ab0"], [0.3, "#a0d0e8"], [0.36, "#2a8ab0"], [1, "#0a3a5a"]]); });
      shimmer(ctx, t, w, h, 0.36, 0.42, "rgba(255,255,255,A)", 40);
      for (const p of d.b) { const q = ((t * 0.4 * p.v + p.y) % 1 + 1) % 1; ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - q)})`; ctx.beginPath(); ctx.arc(w * (0.5 + p.x * 0.4), lerp(h, sup, q), 2 + p.s * 2, 0, TAU); ctx.stroke(); }
      const sobe = ease.out(span(t, 0, 1.4)), ox = w * 0.7, oy = lerp(h * 0.9, sup + 40 * s, sobe);
      pinta(ctx, "#8a8a7a", [[ox - 22 * s, oy], [ox, oy - 14 * s], [ox + 22 * s, oy]]); pinta(ctx, "#6a6a5a", [[ox - 22 * s, oy], [ox, oy + 10 * s], [ox + 22 * s, oy]]);
      if (t < 1.5) perola(ctx, ox, oy - 4 * s, s);
      viagem(ctx, t, L, s, ox, oy - 4 * s, 1.4, 4.5, (x, y, z) => perola(ctx, x, y, z * 1.2), "rgba(19,75,47,A)");
    },
  });

  /* Al-Fayha — a torre de vigia de barro de Al Majma'ah, no planalto de Sudair; o vigia acende a lanterna e a luz laranja vai até o escudo */
  reg("al-fayha", {
    T: 4.6, ring: "255,230,200", halo: "rgba(252,112,5,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), tx = w * 0.72, base = h * 0.8;
      fundo(() => { sky(ctx, w, h, [[0, "#1a1a3a"], [0.55, "#c06a4a"], [1, "#fbb06a"]]); dunas(ctx, w, h, base, ["#b8864a", "#a87a40"], m.x * -2);
        pinta(ctx, "#9a6a3a", [[tx - 26 * s, base + 10 * s], [tx - 18 * s, base - 160 * s], [tx + 18 * s, base - 160 * s], [tx + 26 * s, base + 10 * s]]); for (let i = 0; i < 4; i++) pinta(ctx, "#9a6a3a", [[tx - 18 * s + i * 9 * s, base - 160 * s], [tx - 14 * s + i * 9 * s, base - 172 * s], [tx - 10 * s + i * 9 * s, base - 160 * s]]); ctx.fillStyle = "#2a1a10"; ctx.fillRect(tx - 5 * s, base - 140 * s, 10 * s, 14 * s); });
      glow(ctx, tx, base - 133 * s, 30 * s, "rgba(252,140,40,A)", span(t, 0.3, 1.2));
      viagem(ctx, t, L, s, tx, base - 133 * s, 1.3, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(252,112,5,A)"), "rgba(252,112,5,A)");
    },
  });

  /* Al-Faisaly — o falcoeiro solta o falcão no deserto de Harmah; ele sobe em espiral e pousa no escudo */
  reg("al-faisaly", {
    T: 4.6, ring: "255,240,200", halo: "rgba(246,163,19,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#3a5a9a"], [0.6, "#d8c0a0"], [1, "#f8e4c0"]]); dunas(ctx, w, h, h * 0.76, DESERTO, m.x * -2); });
      const fx = w * 0.62, fy = h * 0.76; ctx.fillStyle = "#f2f2f2"; ctx.fillRect(fx - 8 * s, fy - 50 * s, 16 * s, 50 * s); ctx.beginPath(); ctx.arc(fx, fy - 56 * s, 8 * s, 0, TAU); ctx.fill(); ctx.fillStyle = "#c8102e"; ctx.fillRect(fx - 9 * s, fy - 62 * s, 18 * s, 5 * s); // o falcoeiro
      const a = t * 4, r = lerp(10, 80, span(t, 0.2, 1.6)) * s, bx = fx + 40 * s + Math.cos(a) * r * 0.6, by = fy - 70 * s - span(t, 0.2, 1.6) * 90 * s + Math.sin(a) * r * 0.2;
      if (t < 1.7) bird(ctx, bx, by, s * 1.6, t * 6, "#5a3a20");
      viagem(ctx, t, L, s, bx, by, 1.6, 4.5, (x, y, z) => bird(ctx, x, y, z * 1.4, t * 6, "#5a3a20"), "rgba(246,163,19,A)");
    },
  });

  /* Al-Hazem — a caravana de camelos atravessa as dunas de Ar Rass sob o sol; o último camelo para e a luz da sela vai até o escudo */
  const camelo = (ctx, x, y, s, p) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = "#3a2a1a"; ctx.beginPath(); ctx.ellipse(0, 0, 18, 8, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(-2, -8, 8, Math.PI, 0); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = "#3a2a1a"; ctx.beginPath(); ctx.moveTo(16, -2); ctx.quadraticCurveTo(26, -10, 24, -20); ctx.stroke(); ctx.beginPath(); ctx.ellipse(27, -21, 5, 3, 0, 0, TAU); ctx.fill(); ctx.lineWidth = 3; for (const [px, dd] of [[-12, Math.sin(p) * 4], [-6, -Math.sin(p) * 4], [8, Math.sin(p) * 4], [14, -Math.sin(p) * 4]]) { ctx.beginPath(); ctx.moveTo(px, 4); ctx.lineTo(px + dd, 24); ctx.stroke(); } ctx.restore(); };
  reg("al-hazem", {
    T: 4.6, ring: "255,230,210", halo: "rgba(212,0,26,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), y = h * 0.62;
      fundo(() => { sky(ctx, w, h, [[0, "#c86a3a"], [0.5, "#f0a060"], [1, "#fbdc9a"]]); sun(ctx, w * 0.8, h * 0.3, 36 * s, "#fff4c8", "rgba(255,210,120,A)"); dunas(ctx, w, h, h * 0.66, DESERTO, 0); });
      const anda = span(t, 0, 1.6) * 120 * s;
      for (let i = 0; i < 4; i++) camelo(ctx, w * 0.4 + i * 60 * s + anda, y - (i % 2) * 4 * s, s * 0.9, t * 6 + i);
      const lx = w * 0.4 + 3 * 60 * s + anda - 2 * s, ly = y - 16 * s;
      viagem(ctx, t, L, s, lx, ly, 1.6, 4.5, (x, yy, z) => luz(ctx, x, yy, z, "rgba(255,200,120,A)"), "rgba(212,0,26,A)");
    },
  });

  /* Al-Riyadh — a porta de madeira do forte Masmak, no centro velho de Riad, se abre; a luz de dentro sai até o escudo */
  reg("al-riyadh", {
    T: 4.6, ring: "255,225,220", halo: "rgba(235,36,30,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.7, base = h * 0.9;
      fundo(() => { sky(ctx, w, h, [[0, "#1a2a5a"], [0.6, "#d0a070"], [1, "#f8dcb0"]]);
        ctx.fillStyle = "#b8865a"; ctx.fillRect(cx - 140 * s, base - 150 * s, 280 * s, 150 * s); for (const dx of [-140, 110]) { ctx.fillRect(cx + dx * s, base - 210 * s, 30 * s, 210 * s); } for (let i = 0; i < 14; i++) pinta(ctx, "#b8865a", [[cx - 140 * s + i * 20 * s, base - 150 * s], [cx - 132 * s + i * 20 * s, base - 162 * s], [cx - 124 * s + i * 20 * s, base - 150 * s]]); });
      const abre = ease.out(span(t, 0.2, 1.2)), pw = 40 * s;
      glow(ctx, cx, base - 50 * s, 60 * s, "rgba(255,210,140,A)", abre); ctx.fillStyle = "rgba(255,220,160,.8)"; ctx.fillRect(cx - pw, base - 100 * s, pw * 2, 100 * s);
      ctx.fillStyle = "#5a3a1a"; ctx.fillRect(cx - pw, base - 100 * s, pw * (1 - abre * 0.85), 100 * s); ctx.fillRect(cx + pw - pw * (1 - abre * 0.85), base - 100 * s, pw * (1 - abre * 0.85), 100 * s);
      viagem(ctx, t, L, s, cx, base - 50 * s, 1.2, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(235,36,30,A)"), "rgba(235,36,30,A)");
    },
  });

  /* Al-Taawoun — os cachos de tâmara amadurecem nas palmeiras de Buraidah, o maior mercado de tâmaras do mundo; uma tâmara dourada vai até o escudo */
  const tamara = (ctx, x, y, s) => { ctx.fillStyle = "#a0601a"; ctx.beginPath(); ctx.ellipse(x, y, 6 * s, 10 * s, 0, 0, TAU); ctx.fill(); glow(ctx, x, y, 18 * s, "rgba(246,211,0,A)", 0.5); };
  reg("al-taawoun", {
    T: 4.6, ring: "255,250,200", halo: "rgba(246,211,0,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.92;
      fundo(() => { sky(ctx, w, h, [[0, "#2a4a8a"], [0.6, "#d0c0a0"], [1, "#f8e8c0"]]); dunas(ctx, w, h, h * 0.84, ["#c89a5a"], 0); for (let i = 0; i < 5; i++) palmeira(ctx, w * (0.44 + i * 0.12), base, s * 1.6, 0); });
      const amadurece = span(t, 0, 1.3);
      for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) { ctx.fillStyle = amadurece * 5 > k ? "#a0601a" : "#c8b040"; ctx.beginPath(); ctx.ellipse(w * (0.44 + i * 0.12) + (k - 2) * 5 * s, base - 104 * s + (k % 2) * 6 * s, 3 * s, 5 * s, 0, 0, TAU); ctx.fill(); }
      const tx = w * 0.68, ty = base - 100 * s;
      viagem(ctx, t, L, s, tx, ty, 1.3, 4.5, (x, y, z) => tamara(ctx, x, y, z * 1.4), "rgba(246,211,0,A)");
    },
  });

  /* Al-Fateh — o oásis de Al-Ahsa, o maior do mundo em palmeiras; a água da fonte brilha entre as palmeiras e vai até o escudo */
  reg("al-fateh", {
    T: 4.6, ring: "220,235,255", halo: "rgba(46,104,179,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.8;
      fundo(() => { sky(ctx, w, h, [[0, "#3a6ab0"], [0.6, "#b0d0e8"], [1, "#f8ecd0"]]); ctx.fillStyle = "#c8a070"; ctx.fillRect(0, base, w, h); for (let i = 0; i < 9; i++) palmeira(ctx, w * (0.4 + i * 0.07), base + (i % 2) * 10 * s, s * (1.2 + (i % 3) * 0.2), 0, "#2a5a2a"); });
      ctx.fillStyle = "#3a8ac0"; ctx.beginPath(); ctx.ellipse(w * 0.7, base + 24 * s, 80 * s, 12 * s, 0, 0, TAU); ctx.fill(); shimmer(ctx, t, w, h, (base + 16 * s) / h, (base + 32 * s) / h, "rgba(255,255,255,A)", 30);
      const brilha = span(t, 0.3, 1.3); glow(ctx, w * 0.7, base + 24 * s, 40 * s, "rgba(200,240,255,A)", brilha);
      viagem(ctx, t, L, s, w * 0.7, base + 24 * s, 1.3, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(46,104,179,A)"), "rgba(46,104,179,A)");
    },
  });

  /* Abha — as casas pintadas de Asir, com a arte Al-Qatt, nas montanhas verdes e na névoa; um triângulo colorido da parede voa até o escudo */
  reg("abha", {
    T: 4.6, ring: "255,245,200", halo: "rgba(255,210,0,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.84;
      fundo(() => { sky(ctx, w, h, [[0, "#5a7aa0"], [0.6, "#c0d0d8"], [1, "#e8ecea"]]); drawRidge(ctx, ridge(1471, 0.46, 0.22, 7, 0.7), w, h, "#3a6a4a", m.x * -2); drawRidge(ctx, ridge(1473, 0.6, 0.16, 8), w, h, "#2a5a3a", m.x * -4);
        for (let i = 0; i < 3; i++) { const x = w * 0.5 + i * 80 * s; ctx.fillStyle = "#e8e0d0"; ctx.fillRect(x, base - 120 * s, 70 * s, 120 * s); const c = ["#e2001a", "#1d6bb5", "#f6d300", "#1a7a3a"]; for (let k = 0; k < 7; k++) pinta(ctx, c[(k + i) % 4], [[x + k * 10 * s, base - 120 * s], [x + k * 10 * s + 5 * s, base - 108 * s], [x + k * 10 * s + 10 * s, base - 120 * s]]); for (let k = 0; k < 7; k++) { ctx.fillStyle = c[(k + i + 1) % 4]; ctx.fillRect(x + k * 10 * s, base - 50 * s, 10 * s, 6 * s); } } });
      ctx.fillStyle = "rgba(240,244,244,.35)"; ctx.fillRect(0, h * 0.5 + Math.sin(t) * 6, w, 30 * s);
      const sai = span(t, 0.5, 1.4), tx = w * 0.5 + 80 * s + 35 * s, ty = base - 114 * s - sai * 30 * s;
      const tri = (x, y, z) => pinta(ctx, "#f6d300", [[x - 10 * z, y - 6 * z], [x, y + 10 * z], [x + 10 * z, y - 6 * z]]);
      if (t < 1.5) tri(tx, ty, s * 1.4);
      viagem(ctx, t, L, s, tx, ty, 1.4, 4.5, (x, y, z) => tri(x, y, z * 1.4), "rgba(255,210,0,A)");
    },
  });
})();
