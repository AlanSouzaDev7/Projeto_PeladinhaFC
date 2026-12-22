/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 75d5a6144c · Entre Linhas */
/* ==========================================================================
   Entre Linhas — Alemanha: cena de abertura de cada clube da Bundesliga (cadastro e GOL! em js/clubes-alemanha.js)
   Mesma linguagem dos outros países: céu em camadas, paralaxe, partículas e um personagem que viaja até formar o escudo,
   em cerca de 4,6 s. Desenhos próprios em canvas; com a foto da cidade, ela entra no lugar do fundo desenhado.
   ========================================================================== */
(() => {
  "use strict";
  const K = window.HERO_SCENES?.kit;
  if (!K?.pecas) return;
  const { clamp, lerp, span, ease, rand } = K;
  const { sky, glow, starfield, stars, waves, shimmer, sun, bird, particles, toCrest, ridge, drawRidge } = K.pecas;
  const mostra = (id) => window.IDENTIDADES_MAO?.alemanha?.mostra(id) ?? true;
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
  const casario = (ctx, w, h, y0, seed, cor, dx = 0) => { const r = rand(seed); let x = w * 0.38 + dx; while (x < w + 20) { const bw = 26 + r() * 44, bh = h * (0.06 + r() * 0.12); ctx.fillStyle = cor; ctx.fillRect(x, y0 - bh, bw, bh + h); ctx.beginPath(); ctx.moveTo(x, y0 - bh); ctx.lineTo(x + bw / 2, y0 - bh - bw * 0.4); ctx.lineTo(x + bw, y0 - bh); ctx.fill(); x += bw + 2; } };
  const luz = (ctx, x, y, z, cor) => { glow(ctx, x, y, 30 * z, cor, 0.9); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 5 * z, 0, TAU); ctx.fill(); };
  const chao = (ctx, w, h, y, cor) => { ctx.fillStyle = cor; ctx.fillRect(0, y, w, h - y); };

  /* Leverkusen — a fábrica às margens do Reno à noite; uma faísca salta das chaminés e vira o escudo da Werkself */
  reg("bayer-leverkusen", {
    T: 4.6, ring: "255,210,210", halo: "rgba(227,34,33,A)",
    init: () => ({ st: starfield(901, 70, 0.4) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#06070c"], [0.6, "#1a1218"], [1, "#4a1a1a"]]); stars(ctx, d.st, t, w, h, 0.5, 0);
        ctx.fillStyle = "#14141a"; ctx.fillRect(w * 0.5, h * 0.56, w * 0.5, h); for (let i = 0; i < 4; i++) ctx.fillRect(w * (0.56 + i * 0.1), h * 0.3, 12 * s, h * 0.3); });
      waves(ctx, t, w, h, 0.84, 2, "#0e1a2a", 0.5); shimmer(ctx, t, w, h, 0.85, 0.97, "rgba(255,120,100,A)", 50);
      for (let i = 0; i < 4; i++) glow(ctx, w * (0.56 + i * 0.1) + 6 * s, h * 0.3, 22 * s, "rgba(255,80,60,A)", 0.4 + 0.4 * Math.sin(t * 4 + i));
      const fx = w * 0.76 + 6 * s, fy = h * 0.3;
      const raio = (x, y, z) => { ctx.strokeStyle = "#fff"; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.moveTo(x + 4 * z, y - 14 * z); ctx.lineTo(x - 6 * z, y + 2 * z); ctx.lineTo(x + 4 * z, y + 2 * z); ctx.lineTo(x - 4 * z, y + 16 * z); ctx.stroke(); glow(ctx, x, y, 26 * z, "rgba(227,34,33,A)", 0.9); };
      if (t > 0.6 && t < 1.5) raio(fx, fy - 20 * s * span(t, 0.6, 1.5), s);
      viagem(ctx, t, L, s, fx, fy - 20 * s, 1.5, 4.5, raio, "rgba(227,34,33,A)");
    },
  });

  /* Freiburg — a Floresta Negra e a torre da catedral; o cuco sai do relógio de madeira e voa até o escudo */
  const cuco = (ctx, x, y, s, bate) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); const a = Math.sin(bate) * 6; ctx.fillStyle = "#6a4a2a"; ctx.beginPath(); ctx.ellipse(0, 0, 10, 7, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(9, -5, 5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-2, -2); ctx.quadraticCurveTo(-10, -14 - a, -18, -8 - a); ctx.quadraticCurveTo(-8, -2, -2, 2); ctx.fill(); ctx.fillStyle = "#e2001a"; ctx.beginPath(); ctx.moveTo(14, -5); ctx.lineTo(20, -4); ctx.lineTo(14, -2); ctx.fill(); ctx.restore(); };
  reg("freiburg", {
    T: 4.6, ring: "255,220,220", halo: "rgba(226,0,26,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.72, cy = h * 0.46;
      fundo(() => { sky(ctx, w, h, [[0, "#1a2a3a"], [0.6, "#6a8a9a"], [1, "#d8e0d0"]]); drawRidge(ctx, ridge(911, 0.62, 0.16, 9, 0.6), w, h, "#1d3b22", m.x * -3);
        for (let i = 0; i < 14; i++) { const x = w * (0.4 + i * 0.045), y = h * 0.86; ctx.fillStyle = "#12291a"; ctx.beginPath(); ctx.moveTo(x - 12 * s, y); ctx.lineTo(x, y - 60 * s); ctx.lineTo(x + 12 * s, y); ctx.fill(); } });
      ctx.fillStyle = "#6a4a2a"; ctx.beginPath(); ctx.moveTo(cx - 50 * s, cy + 70 * s); ctx.lineTo(cx - 50 * s, cy); ctx.lineTo(cx, cy - 46 * s); ctx.lineTo(cx + 50 * s, cy); ctx.lineTo(cx + 50 * s, cy + 70 * s); ctx.fill(); // a casinha do relógio
      ctx.fillStyle = "#f2ead8"; ctx.beginPath(); ctx.arc(cx, cy + 30 * s, 22 * s, 0, TAU); ctx.fill(); ctx.strokeStyle = "#111"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy + 30 * s); ctx.lineTo(cx, cy + 14 * s); ctx.moveTo(cx, cy + 30 * s); ctx.lineTo(cx + 12 * s * Math.cos(t), cy + 30 * s + 12 * s * Math.sin(t)); ctx.stroke();
      const abre = span(t, 0.4, 1.0); ctx.fillStyle = "#111"; ctx.fillRect(cx - 10 * s, cy - 18 * s, 20 * s, 16 * s);
      const sx = cx + abre * 18 * s, sy = cy - 10 * s;
      if (t < 1.4) cuco(ctx, sx, sy, s * 1.4, t * 14);
      viagem(ctx, t, L, s, sx, sy, 1.4, 4.5, (x, y, z) => cuco(ctx, x, y, z * 1.3, t * 14), "rgba(226,0,26,A)");
    },
  });

  /* Dortmund — a Muralha Amarela: a arquibancada sul inteira acena bandeiras; um cachecol amarelo voa até o escudo */
  reg("borussia-dortmund", {
    T: 4.6, ring: "255,245,180", halo: "rgba(253,225,0,A)",
    init: () => ({ p: particles(921, 220) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#050505"], [0.5, "#1a1a10"], [1, "#3a3a10"]]); glow(ctx, w * 0.7, 0, w * 0.4, "rgba(255,255,220,A)", 0.3); });
      const ac = span(t, 0.1, 1.2);
      for (const p of d.p) { const x = w * (0.38 + p.x * 0.62), y = h * (0.34 + p.y * 0.6), o = Math.sin(t * 6 + p.p + p.x * 10) * 4 * s; ctx.fillStyle = p.s > 1.2 ? "#111" : `rgba(253,225,0,${0.5 + 0.5 * ac})`; ctx.fillRect(x, y + o, 6 * s, 8 * s); }
      const cachecol = (x, y, z, k = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 5) * 0.3 + k * 2); for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? "#111" : "#fde100"; ctx.fillRect(-18 * z + i * 6 * z, -5 * z + Math.sin(t * 8 + i) * 2 * z, 6 * z, 10 * z); } ctx.restore(); };
      const sobe = span(t, 0.6, 1.5), cx = w * 0.7, cy = h * 0.6 - sobe * 60 * s;
      if (t < 1.6) cachecol(cx, cy, s * 1.3);
      viagem(ctx, t, L, s, cx, cy, 1.5, 4.5, cachecol, "rgba(253,225,0,A)");
    },
  });

  /* Bayern — as cúpulas verdes da Frauenkirche com os Alpes ao fundo, ao amanhecer; o sino toca e a luz voa até o escudo */
  reg("bayern-de-munique", {
    T: 4.6, ring: "255,225,225", halo: "rgba(220,5,45,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.7, base = h * 0.86;
      fundo(() => { sky(ctx, w, h, [[0, "#14305a"], [0.55, "#8aa8d0"], [1, "#f6d8c0"]]); drawRidge(ctx, ridge(931, 0.5, 0.2, 10, 1), w, h, "#e8eef6", m.x * -2); drawRidge(ctx, ridge(933, 0.58, 0.14, 8), w, h, "#7a8aa0", m.x * -4); casario(ctx, w, h, base, 935, "#5a3a3a", m.x * -5);
        for (const dx of [-26, 26]) { const x = cx + dx * s; ctx.fillStyle = "#8a4a3a"; ctx.fillRect(x - 16 * s, base - 200 * s, 32 * s, 200 * s); ctx.fillStyle = "#3a7a5a"; ctx.beginPath(); ctx.moveTo(x - 18 * s, base - 200 * s); ctx.quadraticCurveTo(x - 22 * s, base - 236 * s, x, base - 248 * s); ctx.quadraticCurveTo(x + 22 * s, base - 236 * s, x + 18 * s, base - 200 * s); ctx.fill(); } });
      const toca = span(t, 0.3, 1.3); glow(ctx, cx - 26 * s, base - 220 * s, 50 * s, "rgba(255,230,180,A)", toca * (0.6 + 0.4 * Math.sin(t * 12)));
      viagem(ctx, t, L, s, cx - 26 * s, base - 220 * s, 1.3, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(220,5,45,A)"), "rgba(220,5,45,A)");
    },
  });

  /* RB Leipzig — o Monumento da Batalha das Nações refletido no espelho d'água; a chama do alto desce pelo reflexo até o escudo */
  reg("rb-leipzig", {
    T: 4.6, ring: "255,220,230", halo: "rgba(221,7,65,A)",
    init: () => ({ st: starfield(941, 80, 0.45) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), cx = w * 0.7, base = h * 0.6;
      fundo(() => { sky(ctx, w, h, [[0, "#020614"], [0.6, "#0e1e3e"], [1, "#2a3a5a"]]); stars(ctx, d.st, t, w, h, 0.6, m.x * -3);
        const mon = (sinal) => { ctx.beginPath(); ctx.moveTo(cx - 80 * s, base); ctx.lineTo(cx - 56 * s, base - sinal * 80 * s); ctx.quadraticCurveTo(cx, base - sinal * 150 * s, cx + 56 * s, base - sinal * 80 * s); ctx.lineTo(cx + 80 * s, base); ctx.fill(); };
        ctx.fillStyle = "#4a4640"; mon(1); ctx.fillStyle = "rgba(74,70,64,.45)"; mon(-1); ctx.fillStyle = "#0a1428"; ctx.fillRect(0, base, w, 3); });
      waves(ctx, t, w, h, 0.62, 1.2, "rgba(20,40,80,.4)", 0.3); shimmer(ctx, t, w, h, 0.63, 0.95, "rgba(255,220,230,A)", 40);
      const acende = span(t, 0.2, 1.2); glow(ctx, cx, base - 128 * s, 50 * s, "rgba(255,200,200,A)", acende); glow(ctx, cx, base + 128 * s, 40 * s, "rgba(255,200,200,A)", acende * 0.5);
      viagem(ctx, t, L, s, cx, base - 128 * s, 1.3, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(221,7,65,A)"), "rgba(221,7,65,A)");
    },
  });

  /* Augsburgo — a Perlachturm e a prefeitura renascentista; a pinha de ouro do alto da fonte voa até o escudo */
  const pinha = (ctx, x, y, s) => { ctx.fillStyle = "#c89a3a"; ctx.beginPath(); ctx.moveTo(x, y - 14 * s); ctx.quadraticCurveTo(x + 11 * s, y, x + 6 * s, y + 10 * s); ctx.quadraticCurveTo(x, y + 14 * s, x - 6 * s, y + 10 * s); ctx.quadraticCurveTo(x - 11 * s, y, x, y - 14 * s); ctx.fill(); ctx.strokeStyle = "#7a5a1a"; ctx.lineWidth = 1.4; for (let i = -1; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x - 7 * s, y + i * 4 * s); ctx.quadraticCurveTo(x, y + i * 4 * s + 3 * s, x + 7 * s, y + i * 4 * s); ctx.stroke(); } };
  reg("augsburg", {
    T: 4.6, ring: "255,235,200", halo: "rgba(186,55,51,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.86, tx = w * 0.62;
      fundo(() => { sky(ctx, w, h, [[0, "#2a3a5a"], [0.6, "#c08a6a"], [1, "#f6d8b0"]]);
        ctx.fillStyle = "#e8d6b0"; ctx.fillRect(w * 0.7, base - 150 * s, 150 * s, 150 * s); ctx.fillStyle = "#c0a070"; for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) ctx.fillRect(w * 0.7 + 12 * s + c * 23 * s, base - 136 * s + r * 34 * s, 10 * s, 18 * s); // a prefeitura
        ctx.fillStyle = "#d8c4a0"; ctx.fillRect(tx - 14 * s, base - 230 * s, 28 * s, 230 * s); ctx.fillStyle = "#3a6a4a"; ctx.beginPath(); ctx.moveTo(tx - 16 * s, base - 230 * s); ctx.quadraticCurveTo(tx, base - 270 * s, tx + 16 * s, base - 230 * s); ctx.fill(); // a Perlachturm
        chao(ctx, w, h, base, "#8a7a6a"); });
      const px = w * 0.84, py = base - 20 * s;
      ctx.fillStyle = "#6a6a6a"; ctx.fillRect(px - 4 * s, py - 30 * s, 8 * s, 30 * s); glow(ctx, px, py - 40 * s, 30 * s, "rgba(255,220,140,A)", span(t, 0.3, 1.2));
      if (t < 1.4) pinha(ctx, px, py - 40 * s, s * 1.2);
      viagem(ctx, t, L, s, px, py - 40 * s, 1.3, 4.5, (x, y, z) => pinha(ctx, x, y, z * 1.2), "rgba(200,154,58,A)");
    },
  });

  /* Elversberg — a velha tília do Kaiser, que dá nome ao estádio; uma folha se solta com o vento e voa até o escudo */
  const folha = (ctx, x, y, s, r) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = "#4a9a3a"; ctx.beginPath(); ctx.moveTo(0, 12 * s); ctx.bezierCurveTo(-16 * s, 2 * s, -10 * s, -14 * s, 0, -8 * s); ctx.bezierCurveTo(10 * s, -14 * s, 16 * s, 2 * s, 0, 12 * s); ctx.fill(); ctx.restore(); };
  reg("elversberg", {
    T: 4.6, ring: "220,235,255", halo: "rgba(10,42,102,A)",
    init: () => ({ f: particles(951, 30) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), tx = w * 0.7, base = h * 0.86;
      fundo(() => { sky(ctx, w, h, [[0, "#1a3a6a"], [0.6, "#8ab0d0"], [1, "#e8f0e0"]]); drawRidge(ctx, ridge(953, 0.74, 0.08, 7), w, h, "#4a6a3a", m.x * -3); chao(ctx, w, h, base, "#3a5a2a");
        ctx.fillStyle = "#4a3020"; ctx.fillRect(tx - 10 * s, base - 120 * s, 20 * s, 120 * s); });
      for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? "#2f6a2a" : "#3a7a32"; ctx.beginPath(); ctx.arc(tx + Math.cos(i) * 56 * s, base - 150 * s + Math.sin(i * 2) * 30 * s, (42 + (i % 3) * 8) * s, 0, TAU); ctx.fill(); }
      for (const [i, p] of d.f.entries()) { const q = ((t * 0.2 * p.v + p.y) % 1 + 1) % 1; folha(ctx, tx + (p.x - 0.5) * 160 * s + q * 60 * s, base - 160 * s + q * 160 * s, s * 0.5, t + i); }
      const solta = span(t, 0.3, 1.5), fx = tx + 30 * s + solta * 40 * s, fy = base - 170 * s + Math.sin(solta * 6) * 10 * s;
      if (t < 1.6) folha(ctx, fx, fy, s * 1.2, t * 2);
      viagem(ctx, t, L, s, fx, fy, 1.5, 4.5, (x, y, z, k) => folha(ctx, x, y, z * 1.2, k * 5), "rgba(74,154,58,A)");
    },
  });

  /* Eintracht Frankfurt — a águia sobrevoa os arranha-céus de Frankfurt e o rio Meno e pousa no escudo */
  reg("eintracht-frankfurt", {
    T: 4.6, ring: "255,220,220", halo: "rgba(225,0,15,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.8;
      fundo(() => { sky(ctx, w, h, [[0, "#1a1a2a"], [0.55, "#7a5a6a"], [1, "#f6b07a"]]); sun(ctx, w * 0.62, base - 40 * s, 26 * s, "#ffe8c0", "rgba(255,190,120,A)");
        const r = rand(961); let x = w * 0.42; while (x < w) { const bw = 24 + r() * 30, bh = h * (0.2 + r() * 0.36); ctx.fillStyle = "#1a1a24"; ctx.fillRect(x, base - bh, bw, bh); for (let y = base - bh + 8; y < base - 6; y += 12) for (let xx = x + 4; xx < x + bw - 4; xx += 8) if (r() > 0.6) { ctx.fillStyle = "rgba(255,210,140,.7)"; ctx.fillRect(xx, y, 3, 4); } x += bw + 4; } });
      waves(ctx, t, w, h, 0.82, 1.6, "#2a2a3a", 0.5); shimmer(ctx, t, w, h, 0.83, 0.97, "rgba(255,190,120,A)", 50);
      const voa = span(t, 0, 1.7), ax = lerp(w * 1.02, w * 0.66, voa), ay = h * 0.3 + Math.sin(voa * 5) * 16 * s;
      if (t < 1.8) bird(ctx, ax, ay, s * 2.4, t * 4, "#111");
      viagem(ctx, t, L, s, ax, ay, 1.7, 4.5, (x, y, z) => bird(ctx, x, y, z * 2, t * 5, "#111"), "rgba(225,0,15,A)");
    },
  });

  /* Hoffenheim — o vilarejo nas colinas do Kraichgau, entre vinhas; o sol nasce atrás da igreja e a luz vai até o escudo */
  reg("hoffenheim", {
    T: 4.6, ring: "220,235,255", halo: "rgba(25,97,181,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.7, base = h * 0.66;
      fundo(() => { sky(ctx, w, h, [[0, "#2a4a8a"], [0.6, "#a8c0e0"], [1, "#fbe6c0"]]);
        for (let i = 0; i < 3; i++) { ctx.fillStyle = ["#6a8a3a", "#5a7a32", "#4a6a2a"][i]; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, base + i * 30 * s); ctx.quadraticCurveTo(w * (0.4 + i * 0.2), base - (40 - i * 10) * s + i * 30 * s, w, base + 20 * s + i * 30 * s); ctx.lineTo(w, h); ctx.fill(); }
        ctx.strokeStyle = "rgba(40,60,20,.5)"; ctx.lineWidth = 2; for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(w * 0.4 + i * 20 * s, h); ctx.lineTo(w * 0.5 + i * 22 * s, base + 50 * s); ctx.stroke(); } // as fileiras de vinha
        ctx.fillStyle = "#f2ead8"; ctx.fillRect(cx - 10 * s, base - 70 * s, 20 * s, 60 * s); ctx.fillRect(cx - 30 * s, base - 30 * s, 60 * s, 26 * s); ctx.fillStyle = "#8a3a2a"; ctx.beginPath(); ctx.moveTo(cx - 12 * s, base - 70 * s); ctx.lineTo(cx, base - 100 * s); ctx.lineTo(cx + 12 * s, base - 70 * s); ctx.fill(); });
      const nasce = ease.out(span(t, 0, 1.4)); sun(ctx, cx + 60 * s, base - nasce * 90 * s, 22 * s, "#fff4d0", "rgba(255,210,140,A)");
      viagem(ctx, t, L, s, cx + 60 * s, base - 90 * s, 1.4, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(25,97,181,A)"), "rgba(25,97,181,A)");
    },
  });

  /* Werder Bremen — os Músicos de Bremen sobem um no outro diante da prefeitura; o galo do alto canta e voa até o escudo */
  const animal = (ctx, x, y, s, larg, alt, cor) => { ctx.fillStyle = cor; ctx.beginPath(); ctx.ellipse(x, y, larg * s, alt * s, 0, 0, TAU); ctx.fill(); };
  reg("werder-bremen", {
    T: 4.6, ring: "220,255,230", halo: "rgba(29,144,83,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.7, base = h * 0.86;
      fundo(() => { sky(ctx, w, h, [[0, "#1a3a5a"], [0.6, "#7aa0c0"], [1, "#e8eef0"]]);
        ctx.fillStyle = "#5a4a3a"; ctx.fillRect(w * 0.46, base - 120 * s, 120 * s, 120 * s); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(w * 0.46 + i * 30 * s, base - 120 * s); ctx.lineTo(w * 0.46 + i * 30 * s + 15 * s, base - 150 * s); ctx.lineTo(w * 0.46 + (i + 1) * 30 * s, base - 120 * s); ctx.fill(); } // a prefeitura com as empenas
        chao(ctx, w, h, base, "#6a6a6a"); });
      const k = (a, b) => ease.out(span(t, a, b));
      animal(ctx, cx, base - 30 * s * k(0, 0.4), s, 40, 22, "#7a7a80"); // o burro
      if (k(0.3, 0.7) > 0) animal(ctx, cx, base - 52 * s - 20 * s * k(0.3, 0.7), s, 28, 15, "#a07a4a"); // o cachorro
      if (k(0.6, 1.0) > 0) animal(ctx, cx, base - 86 * s - 10 * s * k(0.6, 1.0), s, 18, 11, "#3a3a3a"); // o gato
      const gx = cx, gy = base - 112 * s;
      if (t > 0.9 && t < 1.6) K.pecas.rooster(ctx, gx, gy, s * 0.6, span(t, 1.1, 1.5), t, "#d0a050");
      viagem(ctx, t, L, s, gx, gy, 1.5, 4.5, (x, y, z, kk) => K.pecas.rooster(ctx, x, y, z * 0.5, 1, t, "#d0a050"), "rgba(29,144,83,A)");
    },
  });

  /* Colônia — as torres da catedral sobre o Reno; o bode Hennes salta pelos telhados até o escudo */
  const bode = (ctx, x, y, s, p) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = "#f2ece0"; ctx.beginPath(); ctx.ellipse(0, 0, 18, 10, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(18, -8, 7, 6, -0.4, 0, TAU); ctx.fill(); ctx.strokeStyle = "#8a7a5a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(18, -12); ctx.quadraticCurveTo(10, -24, 4, -16); ctx.stroke(); ctx.strokeStyle = "#f2ece0"; ctx.lineWidth = 4; for (const [px, dd] of [[-12, Math.sin(p) * 5], [-4, -Math.sin(p) * 5], [8, Math.sin(p) * 5], [14, -Math.sin(p) * 5]]) { ctx.beginPath(); ctx.moveTo(px, 6); ctx.lineTo(px + dd, 20); ctx.stroke(); } ctx.restore(); };
  reg("colonia", {
    T: 4.6, ring: "255,225,225", halo: "rgba(237,28,36,A)",
    init: () => ({ st: starfield(971, 60, 0.4) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), cx = w * 0.68, base = h * 0.8;
      fundo(() => { sky(ctx, w, h, [[0, "#0a0e1a"], [0.6, "#2a3050"], [1, "#6a5060"]]); stars(ctx, d.st, t, w, h, 0.5, 0);
        for (const dx of [-24, 24]) { const x = cx + dx * s; ctx.fillStyle = "#2a2a30"; ctx.beginPath(); ctx.moveTo(x - 16 * s, base); ctx.lineTo(x - 14 * s, base - 170 * s); ctx.lineTo(x, base - 250 * s); ctx.lineTo(x + 14 * s, base - 170 * s); ctx.lineTo(x + 16 * s, base); ctx.fill(); }
        ctx.fillRect(cx - 40 * s, base - 90 * s, 80 * s, 90 * s); });
      waves(ctx, t, w, h, 0.82, 1.6, "#1a2238", 0.5); shimmer(ctx, t, w, h, 0.83, 0.97, "rgba(255,210,170,A)", 40);
      const pula = span(t, 0, 1.6), bx = lerp(w * 0.42, w * 0.9, pula), by = base - 10 * s - Math.abs(Math.sin(pula * TAU)) * 40 * s;
      if (t < 1.7) bode(ctx, bx, by, s * 1.2, t * 12);
      viagem(ctx, t, L, s, bx, by, 1.6, 4.5, (x, y, z) => bode(ctx, x, y, z, t * 12), "rgba(237,28,36,A)");
    },
  });

  /* Mainz — o carnaval: confete e serpentinas diante da catedral; o chapéu de bobo voa até o escudo */
  const chapeu = (ctx, x, y, s) => { const c = ["#fff", "#c3141e", "#f6d300"]; [-1, 0, 1].forEach((k, i) => { ctx.fillStyle = c[i]; ctx.beginPath(); ctx.moveTo(x + k * 6 * s, y + 8 * s); ctx.quadraticCurveTo(x + k * 18 * s, y - 6 * s, x + k * 16 * s, y - 18 * s + Math.abs(k) * 4 * s); ctx.lineTo(x + k * 2 * s, y + 8 * s); ctx.fill(); ctx.fillStyle = "#f6d300"; ctx.beginPath(); ctx.arc(x + k * 16 * s, y - 18 * s + Math.abs(k) * 4 * s, 3 * s, 0, TAU); ctx.fill(); }); ctx.fillStyle = "#1d6bb5"; ctx.fillRect(x - 14 * s, y + 6 * s, 28 * s, 6 * s); };
  reg("mainz", {
    T: 4.6, ring: "255,225,225", halo: "rgba(195,20,30,A)",
    init: () => ({ c: particles(981, 120) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), cx = w * 0.72, base = h * 0.86;
      fundo(() => { sky(ctx, w, h, [[0, "#1a1030"], [0.6, "#5a3050"], [1, "#c07a6a"]]);
        ctx.fillStyle = "#8a3a2a"; ctx.fillRect(cx - 60 * s, base - 110 * s, 120 * s, 110 * s); ctx.fillRect(cx - 14 * s, base - 200 * s, 28 * s, 100 * s); ctx.beginPath(); ctx.moveTo(cx - 16 * s, base - 200 * s); ctx.lineTo(cx, base - 236 * s); ctx.lineTo(cx + 16 * s, base - 200 * s); ctx.fill(); chao(ctx, w, h, base, "#3a2a2a"); });
      for (const p of d.c) { const q = ((t * 0.25 * p.v + p.y) % 1 + 1) % 1; ctx.fillStyle = ["#fff", "#f6d300", "#1d6bb5", "#c3141e"][Math.floor(p.s * 3)]; ctx.fillRect(w * (0.4 + p.x * 0.6), h * q, 5 * s, 5 * s * (0.5 + Math.abs(Math.sin(t * 6 + p.p)))); }
      const hx = cx, hy = base - 40 * s - span(t, 0.4, 1.4) * 60 * s;
      if (t < 1.5) chapeu(ctx, hx, hy, s * 1.3);
      viagem(ctx, t, L, s, hx, hy, 1.4, 4.5, (x, y, z) => chapeu(ctx, x, y, z * 1.2), "rgba(195,20,30,A)");
    },
  });

  /* Stuttgart — a torre de TV sobre as vinhas do vale do Neckar; o cavalo do brasão galopa morro acima até o escudo */
  const cavalo = (ctx, x, y, s, p, cor = "#f2f2f2") => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = cor; ctx.beginPath(); ctx.ellipse(0, 0, 20, 9, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(14, -4); ctx.lineTo(24, -20); ctx.lineTo(32, -16); ctx.lineTo(22, 0); ctx.fill(); ctx.strokeStyle = cor; ctx.lineWidth = 4; for (const [px, dd] of [[-14, Math.sin(p) * 7], [-6, -Math.sin(p) * 7], [8, Math.sin(p) * 7], [14, -Math.sin(p) * 7]]) { ctx.beginPath(); ctx.moveTo(px, 6); ctx.lineTo(px + dd, 22); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-20, -2); ctx.quadraticCurveTo(-30, 4, -28, 14); ctx.stroke(); ctx.restore(); };
  reg("stuttgart", {
    T: 4.6, ring: "255,225,225", halo: "rgba(227,34,25,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), tx = w * 0.82;
      fundo(() => { sky(ctx, w, h, [[0, "#1a2a4a"], [0.6, "#7a9ac0"], [1, "#f2dcc0"]]);
        ctx.fillStyle = "#4a6a32"; ctx.beginPath(); ctx.moveTo(w * 0.36, h); ctx.quadraticCurveTo(w * 0.7, h * 0.56, w + 20, h * 0.5); ctx.lineTo(w + 20, h); ctx.fill();
        ctx.fillStyle = "#e8e0d0"; ctx.fillRect(tx - 4 * s, h * 0.52 - 190 * s, 8 * s, 190 * s); ctx.fillRect(tx - 12 * s, h * 0.52 - 170 * s, 24 * s, 16 * s); ctx.fillRect(tx - 1, h * 0.52 - 230 * s, 2, 40 * s); }); // a torre de TV
      ctx.strokeStyle = "rgba(30,50,20,.5)"; ctx.lineWidth = 2; for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.moveTo(w * 0.42 + i * 26 * s, h); ctx.lineTo(w * 0.56 + i * 24 * s, h * 0.66); ctx.stroke(); }
      const sobe = span(t, 0, 1.6), cx = lerp(w * 0.44, w * 0.72, sobe), cy = lerp(h * 0.9, h * 0.62, sobe);
      if (t < 1.7) cavalo(ctx, cx, cy, s * 1.2, t * 14);
      viagem(ctx, t, L, s, cx, cy, 1.6, 4.5, (x, y, z) => cavalo(ctx, x, y, z, t * 14), "rgba(227,34,25,A)");
    },
  });

  /* Hamburgo — os guindastes do porto e o telhado em onda da Elbphilharmonie; o navio apita e a luz do mastro vai até o escudo */
  reg("hamburgo", {
    T: 4.6, ring: "220,230,255", halo: "rgba(10,63,134,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.7;
      fundo(() => { sky(ctx, w, h, [[0, "#0a1a3a"], [0.6, "#4a6a9a"], [1, "#f0b080"]]);
        for (let i = 0; i < 4; i++) { const x = w * (0.44 + i * 0.13); ctx.strokeStyle = "#1a2a3a"; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x, base - 120 * s); ctx.lineTo(x + 60 * s, base - 120 * s); ctx.moveTo(x, base - 100 * s); ctx.lineTo(x + 50 * s, base - 120 * s); ctx.stroke(); } // os guindastes
        const ex = w * 0.56; ctx.fillStyle = "#6a4a3a"; ctx.fillRect(ex, base - 50 * s, 120 * s, 50 * s); ctx.fillStyle = "#cfd8e4"; ctx.beginPath(); ctx.moveTo(ex, base - 50 * s); for (let i = 0; i <= 6; i++) ctx.lineTo(ex + i * 20 * s, base - 80 * s - Math.sin(i * 1.3) * 14 * s); ctx.lineTo(ex + 120 * s, base - 50 * s); ctx.fill(); });
      waves(ctx, t, w, h, 0.72, 2, "#14243a", 0.6); shimmer(ctx, t, w, h, 0.73, 0.97, "rgba(255,190,130,A)", 60);
      const nx = lerp(w * 1.05, w * 0.74, ease.out(span(t, 0, 1.6))), ny = h * 0.8;
      ctx.fillStyle = "#0e1a2a"; ctx.beginPath(); ctx.moveTo(nx - 80 * s, ny - 10 * s); ctx.lineTo(nx + 70 * s, ny - 10 * s); ctx.lineTo(nx + 56 * s, ny + 10 * s); ctx.lineTo(nx - 70 * s, ny + 10 * s); ctx.fill(); ctx.fillRect(nx - 20 * s, ny - 30 * s, 40 * s, 20 * s); ctx.fillRect(nx - 2 * s, ny - 60 * s, 4 * s, 30 * s);
      glow(ctx, nx, ny - 60 * s, 18 * s, "rgba(255,240,200,A)", 0.9);
      viagem(ctx, t, L, s, nx, ny - 60 * s, 1.6, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(10,63,134,A)"), "rgba(10,63,134,A)");
    },
  });

  /* Paderborn — o claustro da catedral e a janela das três lebres; as lebres giram e o centro da janela voa até o escudo */
  reg("paderborn", {
    T: 4.6, ring: "220,230,255", halo: "rgba(0,80,160,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.7, cy = h * 0.44;
      fundo(() => { sky(ctx, w, h, [[0, "#141a2a"], [0.6, "#3a4a6a"], [1, "#8a8aa0"]]); ctx.fillStyle = "#6a6058"; ctx.fillRect(w * 0.44, h * 0.1, w * 0.56, h); for (let i = 0; i < 5; i++) { ctx.fillStyle = "#3a342e"; const x = w * 0.46 + i * 50 * s; ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x, h * 0.78); ctx.arc(x + 18 * s, h * 0.78, 18 * s, Math.PI, 0); ctx.lineTo(x + 36 * s, h); ctx.fill(); } });
      ctx.fillStyle = "#1a2a4a"; ctx.beginPath(); ctx.arc(cx, cy, 64 * s, 0, TAU); ctx.fill(); ctx.strokeStyle = "#d8cfb8"; ctx.lineWidth = 4 * s; ctx.stroke();
      const gira = t * 0.8, acende = span(t, 0.2, 1.2);
      for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(gira + (i * TAU) / 3); ctx.fillStyle = `rgba(232,220,190,${0.5 + 0.5 * acende})`; ctx.beginPath(); ctx.ellipse(0, 34 * s, 12 * s, 16 * s, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(-4 * s, 20 * s); ctx.lineTo(-12 * s, 0); ctx.stroke(); ctx.restore(); }
      glow(ctx, cx, cy, 70 * s, "rgba(150,190,255,A)", 0.4 * acende);
      viagem(ctx, t, L, s, cx, cy, 1.4, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(0,80,160,A)"), "rgba(0,80,160,A)");
    },
  });

  /* Schalke — a torre da mina de carvão do Ruhr; a roda gira, a lanterna do mineiro sobe do poço e voa até o escudo */
  reg("schalke-04", {
    T: 4.6, ring: "220,230,255", halo: "rgba(0,77,157,A)",
    init: () => ({ st: starfield(991, 60, 0.4) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), tx = w * 0.7, base = h * 0.86;
      fundo(() => { sky(ctx, w, h, [[0, "#04081a"], [0.6, "#14224a"], [1, "#3a3a5a"]]); stars(ctx, d.st, t, w, h, 0.5, 0); casario(ctx, w, h, base, 993, "#0a0e1c", m.x * -4); });
      ctx.strokeStyle = "#3a4a6a"; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(tx - 50 * s, base); ctx.lineTo(tx, base - 180 * s); ctx.lineTo(tx + 50 * s, base); ctx.moveTo(tx - 30 * s, base - 100 * s); ctx.lineTo(tx + 30 * s, base - 100 * s); ctx.stroke(); // a torre da mina
      const roda = (x, y, r, a) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a + i) * r, y + Math.sin(a + i) * r); ctx.stroke(); } };
      ctx.lineWidth = 3 * s; roda(tx, base - 186 * s, 26 * s, t * 3);
      const sobe = span(t, 0.2, 1.4), lx = tx, ly = base - 20 * s - sobe * 120 * s;
      const lanterna = (x, y, z) => { ctx.fillStyle = "#c8c8d0"; ctx.fillRect(x - 6 * z, y - 8 * z, 12 * z, 16 * z); glow(ctx, x, y, 26 * z, "rgba(255,220,120,A)", 0.9); ctx.fillStyle = "#ffe08a"; ctx.beginPath(); ctx.arc(x, y, 4 * z, 0, TAU); ctx.fill(); };
      if (t < 1.5) lanterna(lx, ly, s * 1.2);
      viagem(ctx, t, L, s, lx, ly, 1.4, 4.5, lanterna, "rgba(0,77,157,A)");
    },
  });

  /* Union Berlin — o estádio na floresta, que a própria torcida ajudou a construir; as velas da cantoria de Natal acendem e uma chama vai até o escudo */
  reg("union-berlin", {
    T: 4.6, ring: "255,225,200", halo: "rgba(212,1,29,A)",
    init: () => ({ v: particles(1001, 160), st: starfield(1003, 60, 0.35) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#020409"], [0.6, "#0a1420"], [1, "#1a2430"]]); stars(ctx, d.st, t, w, h, 0.6, 0);
        for (let i = 0; i < 16; i++) { const x = w * (0.36 + i * 0.042); ctx.fillStyle = "#08140c"; ctx.beginPath(); ctx.moveTo(x - 14 * s, h * 0.5); ctx.lineTo(x, h * 0.5 - (60 + (i % 3) * 20) * s); ctx.lineTo(x + 14 * s, h * 0.5); ctx.fill(); }
        ctx.fillStyle = "#1a1416"; ctx.fillRect(w * 0.36, h * 0.5, w * 0.64, h); });
      for (const p of d.v) { const on = span(t, p.x * 1.2, p.x * 1.2 + 0.3); if (on <= 0) continue; const x = w * (0.4 + p.x * 0.58), y = h * (0.56 + p.y * 0.4); glow(ctx, x, y, 8 * s, "rgba(255,200,120,A)", on * (0.6 + 0.4 * Math.sin(t * 9 + p.p))); ctx.fillStyle = "#ffe0a0"; ctx.fillRect(x - 1, y - 2, 2, 3); }
      viagem(ctx, t, L, s, w * 0.7, h * 0.6, 1.6, 4.5, (x, y, z) => { glow(ctx, x, y, 24 * z, "rgba(255,190,110,A)", 0.9); ctx.fillStyle = "#ffe8b0"; ctx.beginPath(); ctx.ellipse(x, y, 4 * z, 8 * z, 0, 0, TAU); ctx.fill(); }, "rgba(212,1,29,A)");
    },
  });

  /* Mönchengladbach — o potrinho (die Fohlen) corre pelo campo verde diante da abadia e salta até o escudo */
  reg("borussia-monchengladbach", {
    T: 4.6, ring: "220,255,230", halo: "rgba(26,145,69,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.84;
      fundo(() => { sky(ctx, w, h, [[0, "#2a4a7a"], [0.6, "#a0c0e0"], [1, "#f0f0e0"]]);
        const ax = w * 0.84; ctx.fillStyle = "#8a7a6a"; ctx.fillRect(ax - 40 * s, base - 90 * s, 80 * s, 90 * s); ctx.fillRect(ax - 12 * s, base - 150 * s, 24 * s, 60 * s); ctx.beginPath(); ctx.moveTo(ax - 14 * s, base - 150 * s); ctx.lineTo(ax, base - 180 * s); ctx.lineTo(ax + 14 * s, base - 150 * s); ctx.fill(); // a abadia (Münster)
        chao(ctx, w, h, base, "#3a8a3a"); });
      const corre = span(t, 0, 1.6), px = lerp(w * 0.42, w * 0.68, corre), py = base - 4 * s - Math.abs(Math.sin(t * 9)) * 10 * s;
      if (t < 1.7) cavalo(ctx, px, py, s * 0.95, t * 16, "#8a5a3a");
      viagem(ctx, t, L, s, px, py, 1.6, 4.5, (x, y, z) => cavalo(ctx, x, y, z * 0.8, t * 16, "#8a5a3a"), "rgba(26,145,69,A)");
    },
  });
})();
