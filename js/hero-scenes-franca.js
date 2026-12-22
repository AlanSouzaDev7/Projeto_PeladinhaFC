/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 7592f3d245 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — França: cena de abertura de cada clube da Ligue 1 (cadastro e GOL! em js/clubes-franca.js)
   Mesma linguagem dos outros países: céu em camadas, paralaxe, partículas e um personagem que viaja até formar o escudo,
   em cerca de 4,6 s. Desenhos próprios em canvas; com a foto da cidade, ela entra no lugar do fundo desenhado.
   ========================================================================== */
(() => {
  "use strict";
  const K = window.HERO_SCENES?.kit;
  if (!K?.pecas) return;
  const { clamp, lerp, span, ease, rand } = K;
  const { sky, glow, starfield, stars, waves, shimmer, sun, bird, particles, toCrest, ridge, drawRidge } = K.pecas;
  const mostra = (id) => window.IDENTIDADES_MAO?.franca?.mostra(id) ?? true;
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
  const casario = (ctx, w, h, y0, seed, cor, dx = 0, janelas = null) => { const r = rand(seed); let x = w * 0.38 + dx; while (x < w + 20) { const bw = 26 + r() * 44, bh = h * (0.06 + r() * 0.14); ctx.fillStyle = cor; ctx.fillRect(x, y0 - bh, bw, bh + h); if (janelas) for (let y = y0 - bh + 8; y < y0 - 6; y += 12) for (let xx = x + 5; xx < x + bw - 5; xx += 9) if (r() > 0.55) { ctx.fillStyle = janelas; ctx.fillRect(xx, y, 3, 5); } x += bw + 2; } };
  const luz = (ctx, x, y, z, cor) => { glow(ctx, x, y, 30 * z, cor, 0.9); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 5 * z, 0, TAU); ctx.fill(); };
  const chao = (ctx, w, h, y, cor) => { ctx.fillStyle = cor; ctx.fillRect(0, y, w, h - y); };
  const pinta = (ctx, cor, pts) => { ctx.fillStyle = cor; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };

  /* PSG — a Torre Eiffel à noite começa a cintilar; a luz do farol do topo vai até o escudo */
  reg("psg", {
    T: 4.6, ring: "220,230,255", halo: "rgba(0,65,112,A)",
    init: () => ({ p: particles(1101, 90), st: starfield(1103, 60, 0.4) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), cx = w * 0.7, base = h * 0.9, topo = base - 280 * s;
      fundo(() => { sky(ctx, w, h, [[0, "#020818"], [0.6, "#0e1e40"], [1, "#2a2a4a"]]); stars(ctx, d.st, t, w, h, 0.6, 0); casario(ctx, w, h, base, 1105, "#070b18", m.x * -4, "rgba(255,210,140,.6)");
        pinta(ctx, "#3a2a1a", [[cx - 70 * s, base], [cx - 10 * s, topo + 60 * s], [cx - 4 * s, topo], [cx + 4 * s, topo], [cx + 10 * s, topo + 60 * s], [cx + 70 * s, base], [cx + 40 * s, base], [cx, base - 60 * s], [cx - 40 * s, base]]); });
      const cint = span(t, 0.4, 1.0);
      for (const p of d.p) { const y = lerp(base, topo, p.y), lw = lerp(70, 6, p.y) * s; const x = cx + (p.x - 0.5) * 2 * lw * 0.8; ctx.fillStyle = `rgba(255,240,200,${cint * (Math.sin(t * 20 + p.p * 9) > 0.3 ? 1 : 0.2)})`; ctx.fillRect(x, y, 2, 2); }
      glow(ctx, cx, topo, 30 * s, "rgba(255,230,180,A)", 0.4 + 0.5 * cint);
      viagem(ctx, t, L, s, cx, topo, 1.3, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(218,41,28,A)"), "rgba(0,65,112,A)");
    },
  });

  /* Marselha — a basílica Notre-Dame de la Garde no alto, sobre o Vieux-Port; a Boa Mãe dourada brilha e sua luz vai até o escudo */
  reg("olympique-de-marselha", {
    T: 4.6, ring: "220,240,255", halo: "rgba(47,174,224,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.72, topo = h * 0.3;
      fundo(() => { sky(ctx, w, h, [[0, "#1a4a8a"], [0.6, "#8ac0e8"], [1, "#f8e4c0"]]);
        pinta(ctx, "#b89a7a", [[w * 0.4, h * 0.8], [cx - 30 * s, topo + 50 * s], [cx + 30 * s, topo + 50 * s], [w, h * 0.7], [w, h], [w * 0.4, h]]);
        ctx.fillStyle = "#e8dcc8"; ctx.fillRect(cx - 30 * s, topo + 10 * s, 60 * s, 40 * s); ctx.fillRect(cx - 8 * s, topo - 40 * s, 16 * s, 50 * s); });
      waves(ctx, t, w, h, 0.82, 2, "#1a6aa0", 0.5); shimmer(ctx, t, w, h, 0.83, 0.97, "rgba(255,255,255,A)", 60);
      for (let i = 0; i < 6; i++) { const x = w * (0.44 + i * 0.09); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, h * 0.84); ctx.lineTo(x, h * 0.84 - 40 * s); ctx.stroke(); } // os mastros do Vieux-Port
      const brilha = span(t, 0.2, 1.2); ctx.fillStyle = "#d8b04a"; ctx.fillRect(cx - 3 * s, topo - 54 * s, 6 * s, 14 * s); glow(ctx, cx, topo - 50 * s, 40 * s, "rgba(255,210,120,A)", brilha);
      viagem(ctx, t, L, s, cx, topo - 50 * s, 1.3, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(216,176,74,A)"), "rgba(47,174,224,A)");
    },
  });

  /* Paris FC — um barco desce o Sena sob as pontes, entre os lampiões; o lampião da proa leva o escudo */
  reg("paris-fc", {
    T: 4.6, ring: "220,235,255", halo: "rgba(74,159,216,A)",
    init: () => ({ st: starfield(1111, 60, 0.35) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), agua = h * 0.72;
      fundo(() => { sky(ctx, w, h, [[0, "#050a1a"], [0.6, "#1a2a4a"], [1, "#4a3a4a"]]); stars(ctx, d.st, t, w, h, 0.5, 0); casario(ctx, w, h, agua - 40 * s, 1113, "#141826", m.x * -4, "rgba(255,200,130,.6)");
        ctx.fillStyle = "#3a3a44"; ctx.beginPath(); ctx.moveTo(w * 0.44, agua - 40 * s); ctx.lineTo(w, agua - 40 * s); ctx.lineTo(w, agua - 20 * s); for (let i = 3; i >= 0; i--) { const x = w * 0.46 + i * 0.14 * w; ctx.lineTo(x + 0.06 * w, agua - 20 * s); ctx.quadraticCurveTo(x + 0.03 * w, agua - 50 * s, x, agua - 20 * s); } ctx.lineTo(w * 0.44, agua - 20 * s); ctx.fill(); // a ponte em arcos
        for (let i = 0; i < 6; i++) glow(ctx, w * (0.46 + i * 0.1), agua - 50 * s, 10 * s, "rgba(255,220,150,A)", 0.9); });
      waves(ctx, t, w, h, 0.74, 1.6, "#0e1626", 0.5); shimmer(ctx, t, w, h, 0.75, 0.97, "rgba(255,210,150,A)", 60);
      const bx = lerp(w * 1.05, w * 0.7, ease.out(span(t, 0, 1.7))), by = h * 0.84;
      pinta(ctx, "#1a1e2a", [[bx - 70 * s, by - 8 * s], [bx + 60 * s, by - 8 * s], [bx + 50 * s, by + 8 * s], [bx - 64 * s, by + 8 * s]]); ctx.fillStyle = "#2a3040"; ctx.fillRect(bx - 50 * s, by - 22 * s, 90 * s, 14 * s); ctx.fillStyle = "#ffd27a"; for (let i = 0; i < 8; i++) ctx.fillRect(bx - 46 * s + i * 11 * s, by - 18 * s, 6 * s, 5 * s);
      viagem(ctx, t, L, s, bx + 56 * s, by - 14 * s, 1.7, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(74,159,216,A)"), "rgba(74,159,216,A)");
    },
  });

  /* Lyon — a Festa das Luzes: a basílica de Fourvière troca de cor no alto da colina e as velas acendem nas janelas; a luz da basílica vai até o escudo */
  reg("lyon", {
    T: 4.6, ring: "230,230,255", halo: "rgba(29,63,143,A)",
    init: () => ({ v: particles(1121, 120) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), cx = w * 0.72, topo = h * 0.36;
      fundo(() => { sky(ctx, w, h, [[0, "#04061a"], [0.6, "#12183a"], [1, "#2a2040"]]);
        pinta(ctx, "#0c0e1c", [[w * 0.36, h], [w * 0.5, h * 0.56], [cx, topo + 40 * s], [w, h * 0.5], [w, h]]); });
      const cor = ["#da291c", "#1d3f8f", "#f6d300", "#ffffff"][Math.floor(t * 1.4) % 4], acende = span(t, 0.2, 0.9);
      ctx.globalAlpha = 0.3 + 0.7 * acende; ctx.fillStyle = cor; ctx.fillRect(cx - 44 * s, topo, 88 * s, 40 * s); ctx.fillRect(cx - 44 * s, topo - 30 * s, 14 * s, 30 * s); ctx.fillRect(cx + 30 * s, topo - 30 * s, 14 * s, 30 * s); ctx.globalAlpha = 1;
      glow(ctx, cx, topo, 90 * s, cor === "#ffffff" ? "rgba(255,255,255,A)" : "rgba(200,200,255,A)", 0.3 * acende);
      for (const p of d.v) { const on = span(t, p.x * 1.4, p.x * 1.4 + 0.2); if (on <= 0) continue; const x = w * (0.4 + p.x * 0.6), y = h * (0.6 + p.y * 0.36); glow(ctx, x, y, 6 * s, "rgba(255,200,110,A)", on * (0.7 + 0.3 * Math.sin(t * 9 + p.p))); }
      viagem(ctx, t, L, s, cx, topo - 10 * s, 1.5, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(218,41,28,A)"), "rgba(29,63,143,A)");
    },
  });

  /* Mônaco — o porto de Monte Carlo ao entardecer, com os iates e o palácio na rocha; a coroa de ouro sobe do palácio até o escudo */
  const coroa = (ctx, x, y, s) => { pinta(ctx, "#d8b04a", [[x - 16 * s, y + 8 * s], [x - 14 * s, y - 10 * s], [x - 7 * s, y], [x, y - 14 * s], [x + 7 * s, y], [x + 14 * s, y - 10 * s], [x + 16 * s, y + 8 * s]]); ctx.fillStyle = "#e2001a"; ctx.beginPath(); ctx.arc(x, y + 2 * s, 3 * s, 0, TAU); ctx.fill(); };
  reg("monaco", {
    T: 4.6, ring: "255,230,200", halo: "rgba(226,0,26,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), px = w * 0.76, py = h * 0.5;
      fundo(() => { sky(ctx, w, h, [[0, "#2a1a3a"], [0.55, "#c06a6a"], [1, "#f8c890"]]); drawRidge(ctx, ridge(1131, 0.4, 0.24, 6), w, h, "#5a4a5a", m.x * -3);
        pinta(ctx, "#8a6a5a", [[w * 0.6, h * 0.76], [w * 0.66, py], [w * 0.92, py - 10 * s], [w, h * 0.66], [w, h * 0.76]]); ctx.fillStyle = "#f2dcc0"; ctx.fillRect(px - 50 * s, py - 30 * s, 100 * s, 30 * s); });
      waves(ctx, t, w, h, 0.78, 1.6, "#3a4a7a", 0.5); shimmer(ctx, t, w, h, 0.79, 0.97, "rgba(255,210,170,A)", 60);
      for (let i = 0; i < 5; i++) { const x = w * (0.42 + i * 0.07), y = h * 0.84 + Math.sin(t * 2 + i) * 2; pinta(ctx, "#f2f2f2", [[x - 18 * s, y], [x + 18 * s, y], [x + 14 * s, y + 6 * s], [x - 14 * s, y + 6 * s]]); ctx.fillStyle = "#f2f2f2"; ctx.fillRect(x - 8 * s, y - 6 * s, 14 * s, 6 * s); }
      const sobe = span(t, 0.3, 1.4), cy = py - 40 * s - sobe * 30 * s;
      if (t < 1.5) coroa(ctx, px, cy, s * 1.3);
      viagem(ctx, t, L, s, px, cy, 1.4, 4.5, (x, y, z) => coroa(ctx, x, y, z * 1.2), "rgba(216,176,74,A)");
    },
  });

  /* Rennes — as casas de enxaimel coloridas da velha Rennes; a bandeira bretã tremula e o arminho dela vai até o escudo */
  const arminho = (ctx, x, y, s) => { ctx.fillStyle = "#111"; ctx.beginPath(); ctx.moveTo(x, y - 12 * s); ctx.lineTo(x - 4 * s, y - 2 * s); ctx.lineTo(x - 10 * s, y - 4 * s); ctx.lineTo(x - 4 * s, y + 4 * s); ctx.lineTo(x - 6 * s, y + 12 * s); ctx.lineTo(x, y + 6 * s); ctx.lineTo(x + 6 * s, y + 12 * s); ctx.lineTo(x + 4 * s, y + 4 * s); ctx.lineTo(x + 10 * s, y - 4 * s); ctx.lineTo(x + 4 * s, y - 2 * s); ctx.fill(); };
  reg("rennes", {
    T: 4.6, ring: "255,225,220", halo: "rgba(225,51,39,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.88;
      fundo(() => { sky(ctx, w, h, [[0, "#2a3a5a"], [0.6, "#90a8c8"], [1, "#e8e0d0"]]);
        const cores = ["#d8a060", "#e8c890", "#c86a4a", "#9ab0a0", "#e0b080"]; for (let i = 0; i < 6; i++) { const x = w * 0.4 + i * 60 * s, bh = (120 + (i % 3) * 20) * s; ctx.fillStyle = cores[i % 5]; ctx.fillRect(x, base - bh, 56 * s, bh); ctx.strokeStyle = "#4a2a1a"; ctx.lineWidth = 3 * s; ctx.strokeRect(x, base - bh, 56 * s, bh); ctx.beginPath(); ctx.moveTo(x, base - bh); ctx.lineTo(x + 56 * s, base - bh / 2); ctx.moveTo(x + 56 * s, base - bh); ctx.lineTo(x, base - bh / 2); ctx.stroke(); pinta(ctx, "#4a3a3a", [[x - 4 * s, base - bh], [x + 28 * s, base - bh - 30 * s], [x + 60 * s, base - bh]]); } });
      const fx = w * 0.78, fy = h * 0.24; ctx.fillStyle = "#555"; ctx.fillRect(fx - 2, fy, 3, 80 * s);
      for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? "#fff" : "#111"; const o = Math.sin(t * 5 + i * 0.4) * 4 * s; ctx.fillRect(fx, fy + i * 5 * s + o * 0.2, 70 * s, 5 * s); } ctx.fillStyle = "#fff"; ctx.fillRect(fx, fy, 26 * s, 22 * s); arminho(ctx, fx + 13 * s, fy + 11 * s, s * 0.7);
      viagem(ctx, t, L, s, fx + 13 * s, fy + 11 * s, 1.2, 4.5, (x, y, z) => { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 14 * z, 0, TAU); ctx.fill(); arminho(ctx, x, y, z); }, "rgba(225,51,39,A)");
    },
  });

  /* Lille — a Grand Place e a Vieille Bourse; o dogue, o cão de guarda, atravessa a praça e salta até o escudo */
  const dogue = (ctx, x, y, s, p) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = "#c89a6a"; ctx.beginPath(); ctx.ellipse(0, 0, 18, 10, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(18, -8, 9, 0, TAU); ctx.fill(); ctx.fillStyle = "#3a2a1a"; ctx.beginPath(); ctx.ellipse(25, -6, 4, 3, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = "#c89a6a"; ctx.lineWidth = 5; for (const [px, dd] of [[-12, Math.sin(p) * 5], [-4, -Math.sin(p) * 5], [8, Math.sin(p) * 5], [14, -Math.sin(p) * 5]]) { ctx.beginPath(); ctx.moveTo(px, 6); ctx.lineTo(px + dd, 18); ctx.stroke(); } ctx.restore(); };
  reg("lille", {
    T: 4.6, ring: "255,225,220", halo: "rgba(224,30,19,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.84;
      fundo(() => { sky(ctx, w, h, [[0, "#1a2a4a"], [0.6, "#7a90b0"], [1, "#e8dcc8"]]);
        for (let i = 0; i < 7; i++) { const x = w * 0.42 + i * 44 * s; ctx.fillStyle = i % 2 ? "#c8a070" : "#b8805a"; ctx.fillRect(x, base - 130 * s, 42 * s, 130 * s); pinta(ctx, "#8a5a3a", [[x, base - 130 * s], [x + 4 * s, base - 150 * s], [x + 12 * s, base - 150 * s], [x + 12 * s, base - 160 * s], [x + 30 * s, base - 160 * s], [x + 30 * s, base - 150 * s], [x + 38 * s, base - 150 * s], [x + 42 * s, base - 130 * s]]); }
        chao(ctx, w, h, base, "#8a8070"); });
      const corre = span(t, 0, 1.6), dx = lerp(w * 0.42, w * 0.72, corre), dy = base + 4 * s - Math.abs(Math.sin(t * 8)) * 6 * s;
      if (t < 1.7) dogue(ctx, dx, dy, s * 1.2, t * 12);
      viagem(ctx, t, L, s, dx, dy, 1.6, 4.5, (x, y, z) => dogue(ctx, x, y, z, t * 12), "rgba(224,30,19,A)");
    },
  });

  /* Lorient — o barco pesqueiro volta ao porto ao amanhecer; a rede sobe cheia de merlus e um deles salta até o escudo */
  const merlu = (ctx, x, y, s, r = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = "#c8ccd4"; ctx.beginPath(); ctx.moveTo(-18 * s, 0); ctx.quadraticCurveTo(-4 * s, -9 * s, 12 * s, -3 * s); ctx.lineTo(20 * s, -9 * s); ctx.lineTo(18 * s, 0); ctx.lineTo(20 * s, 9 * s); ctx.lineTo(12 * s, 3 * s); ctx.quadraticCurveTo(-4 * s, 9 * s, -18 * s, 0); ctx.fill(); ctx.fillStyle = "#f58113"; ctx.fillRect(-4 * s, -2 * s, 10 * s, 2 * s); ctx.restore(); };
  reg("lorient", {
    T: 4.6, ring: "255,230,200", halo: "rgba(245,129,19,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), bx = w * 0.7, by = h * 0.8;
      fundo(() => { sky(ctx, w, h, [[0, "#1a2a4a"], [0.55, "#e0906a"], [1, "#fbd8a0"]]); sun(ctx, w * 0.5, h * 0.7, 30 * s, "#fff0c0", "rgba(255,180,100,A)"); });
      waves(ctx, t, w, h, 0.74, 2.4, "#2a3a5a", 0.6); shimmer(ctx, t, w, h, 0.75, 0.97, "rgba(255,190,120,A)", 60);
      pinta(ctx, "#1a1a24", [[bx - 60 * s, by - 10 * s], [bx + 70 * s, by - 16 * s], [bx + 50 * s, by + 10 * s], [bx - 50 * s, by + 10 * s]]); ctx.fillStyle = "#f2f2f2"; ctx.fillRect(bx - 30 * s, by - 34 * s, 30 * s, 24 * s); ctx.strokeStyle = "#1a1a24"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx + 20 * s, by - 10 * s); ctx.lineTo(bx + 30 * s, by - 80 * s); ctx.lineTo(bx + 60 * s, by - 40 * s); ctx.stroke();
      const rede = span(t, 0.2, 1.2); ctx.strokeStyle = "rgba(200,200,200,.7)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(bx + 60 * s, by - 40 * s + (1 - rede) * 40 * s, 16 * s, 0, Math.PI); ctx.stroke();
      const mx = bx + 60 * s, my = by - 40 * s - span(t, 1.0, 1.5) * 30 * s;
      if (t > 0.8 && t < 1.6) merlu(ctx, mx, my, s, -0.6);
      viagem(ctx, t, L, s, mx, my, 1.5, 4.5, (x, y, z, k) => merlu(ctx, x, y, z, -0.6 + k * 0.6), "rgba(245,129,19,A)");
    },
  });

  /* Brest — a ponte levadiça de Recouvrance sobre o rio Penfeld; um marinheiro joga o chapéu de pompom vermelho, que voa até o escudo */
  const bachi = (ctx, x, y, s) => { ctx.fillStyle = "#f2f2f2"; ctx.beginPath(); ctx.ellipse(x, y + 4 * s, 16 * s, 5 * s, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(x, y + 4 * s, 11 * s, Math.PI, 0); ctx.fill(); ctx.fillStyle = "#0a2a5a"; ctx.fillRect(x - 11 * s, y, 22 * s, 3 * s); ctx.fillStyle = "#e2001a"; ctx.beginPath(); ctx.arc(x, y - 9 * s, 4.5 * s, 0, TAU); ctx.fill(); };
  reg("brest", {
    T: 4.6, ring: "255,225,225", halo: "rgba(226,0,26,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), agua = h * 0.78;
      fundo(() => { sky(ctx, w, h, [[0, "#3a4a6a"], [0.6, "#a0b0c8"], [1, "#e8e8e8"]]);
        for (const x of [w * 0.5, w * 0.9]) { ctx.fillStyle = "#5a6470"; ctx.fillRect(x - 14 * s, agua - 170 * s, 28 * s, 170 * s); }
        ctx.fillStyle = "#3a4450"; ctx.fillRect(w * 0.5, agua - 120 * s, w * 0.4, 14 * s); }); // o tabuleiro da ponte levadiça
      waves(ctx, t, w, h, agua / h, 1.8, "#3a5a7a", 0.5); shimmer(ctx, t, w, h, agua / h + 0.01, 0.97, "rgba(255,255,255,A)", 40);
      const joga = span(t, 0.5, 1.4), hx = w * 0.7, hy = agua - 20 * s - Math.sin(joga * Math.PI) * 80 * s;
      if (t < 1.5) bachi(ctx, hx, hy, s * 1.2);
      viagem(ctx, t, L, s, hx, hy, 1.4, 4.5, (x, y, z) => bachi(ctx, x, y, z), "rgba(226,0,26,A)");
    },
  });

  /* Lens — os dois terris, as montanhas pretas das antigas minas, ao pôr do sol; o sol desce entre eles e vira o escudo sangue e ouro */
  reg("lens", {
    T: 4.6, ring: "255,240,180", halo: "rgba(252,209,22,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.88;
      fundo(() => { sky(ctx, w, h, [[0, "#3a0a0a"], [0.55, "#c0301a"], [1, "#fcd116"]]); chao(ctx, w, h, base, "#2a1a10"); });
      const desce = ease.inOut(span(t, 0, 1.5)), sx = w * 0.72, sy = lerp(h * 0.3, base - 90 * s, desce);
      sun(ctx, sx, sy, 34 * s, "#fff2a0", "rgba(252,209,22,A)");
      pinta(ctx, "#140c08", [[w * 0.5, base], [w * 0.62, base - 150 * s], [w * 0.72, base]]); pinta(ctx, "#140c08", [[w * 0.7, base], [w * 0.82, base - 140 * s], [w * 0.95, base]]);
      viagem(ctx, t, L, s, sx, sy, 1.5, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(226,0,26,A)"), "rgba(252,209,22,A)");
    },
  });

  /* Nice — a Promenade des Anglais e a Baía dos Anjos; o vento leva uma das cadeiras azuis da orla até o escudo */
  const cadeira = (ctx, x, y, s, r = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = "#1d6bb5"; ctx.beginPath(); ctx.moveTo(-10 * s, -16 * s); ctx.lineTo(-6 * s, 2 * s); ctx.lineTo(12 * s, 2 * s); ctx.lineTo(12 * s, 6 * s); ctx.lineTo(-10 * s, 6 * s); ctx.lineTo(-14 * s, -16 * s); ctx.fill(); ctx.strokeStyle = "#ccc"; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(-8 * s, 6 * s); ctx.lineTo(-12 * s, 18 * s); ctx.moveTo(10 * s, 6 * s); ctx.lineTo(14 * s, 18 * s); ctx.stroke(); ctx.restore(); };
  reg("nice", {
    T: 4.6, ring: "220,240,255", halo: "rgba(29,107,181,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), orla = h * 0.7;
      fundo(() => { sky(ctx, w, h, [[0, "#1a5aa0"], [0.6, "#8ac8f0"], [1, "#fbe8c8"]]); drawRidge(ctx, ridge(1141, 0.5, 0.14, 6), w, h, "#6a7a6a", m.x * -3); casario(ctx, w, h, h * 0.58, 1143, "#e8d0b0", m.x * -4);
        ctx.fillStyle = "#d8c8a8"; ctx.fillRect(0, orla - 8 * s, w, 14 * s); for (let i = 0; i < 12; i++) { ctx.fillStyle = "#2a6a2a"; ctx.fillRect(w * 0.4 + i * 30 * s, orla - 60 * s, 4 * s, 52 * s); ctx.beginPath(); ctx.arc(w * 0.4 + i * 30 * s + 2 * s, orla - 62 * s, 12 * s, 0, TAU); ctx.fill(); } });
      waves(ctx, t, w, h, 0.76, 2, "#2a8ad0", 0.6); shimmer(ctx, t, w, h, 0.77, 0.97, "rgba(255,255,255,A)", 70);
      for (let i = 0; i < 6; i++) cadeira(ctx, w * (0.46 + i * 0.08), orla - 4 * s, s * 0.8);
      const voa = span(t, 0.4, 1.4), cx = w * 0.62 + voa * 40 * s, cy = orla - 4 * s - voa * 70 * s;
      cadeira(ctx, cx, cy, s, voa * 2);
      viagem(ctx, t, L, s, cx, cy, 1.4, 4.5, (x, y, z, k) => cadeira(ctx, x, y, z, 2 + k * 4), "rgba(29,107,181,A)");
    },
  });

  /* Toulouse — a Cidade Rosa, capital da aeronáutica e do espaço: o foguete decola sobre os telhados de tijolo e vai até o escudo */
  const foguete = (ctx, x, y, s, fogo) => { pinta(ctx, "#f2f2f2", [[x, y - 24 * s], [x + 8 * s, y - 10 * s], [x + 8 * s, y + 10 * s], [x - 8 * s, y + 10 * s], [x - 8 * s, y - 10 * s]]); pinta(ctx, "#5b2d8e", [[x - 8 * s, y + 2 * s], [x - 14 * s, y + 14 * s], [x - 8 * s, y + 10 * s]]); pinta(ctx, "#5b2d8e", [[x + 8 * s, y + 2 * s], [x + 14 * s, y + 14 * s], [x + 8 * s, y + 10 * s]]); glow(ctx, x, y + 16 * s, 20 * s * fogo, "rgba(255,170,80,A)", 0.9); };
  reg("toulouse", {
    T: 4.6, ring: "235,220,255", halo: "rgba(91,45,142,A)",
    init: () => ({ st: starfield(1151, 90, 0.6), fu: particles(1153, 40) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), base = h * 0.86;
      fundo(() => { sky(ctx, w, h, [[0, "#0a0620"], [0.6, "#3a1a5a"], [1, "#c06a6a"]]); stars(ctx, d.st, t, w, h, 0.7, 0); casario(ctx, w, h, base, 1155, "#8a4a3a", m.x * -4); });
      const sobe = ease.inOut(span(t, 0.3, 1.6)), fx = w * 0.7, fy = base - 40 * s - sobe * 140 * s;
      for (const p of d.fu) { const q = ((t * 0.6 * p.v + p.y) % 1 + 1) % 1; ctx.fillStyle = `rgba(230,230,240,${0.3 * (1 - q) * span(t, 0.2, 0.6)})`; ctx.beginPath(); ctx.arc(fx + (p.x - 0.5) * 50 * s, base - 30 * s - q * 20 * s, (6 + q * 16) * s, 0, TAU); ctx.fill(); }
      if (t < 1.7) foguete(ctx, fx, fy, s * 1.3, 0.6 + 0.4 * Math.sin(t * 30));
      viagem(ctx, t, L, s, fx, fy, 1.6, 4.5, (x, y, z) => foguete(ctx, x, y, z, 1), "rgba(91,45,142,A)");
    },
  });

  /* Le Mans — a corrida das 24 Horas atravessa a noite: os faróis riscam a pista e o carro que lidera leva a luz até o escudo */
  reg("le-mans", {
    T: 4.6, ring: "255,245,200", halo: "rgba(246,211,0,A)",
    init: () => ({ st: starfield(1161, 70, 0.4) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), pista = h * 0.74;
      fundo(() => { sky(ctx, w, h, [[0, "#04061a"], [0.55, "#2a1e4a"], [1, "#a04a3a"]]); stars(ctx, d.st, t, w, h, 0.6, 0); drawRidge(ctx, ridge(1163, 0.66, 0.06, 8), w, h, "#140c1c", 0); for (let i = 0; i < 8; i++) glow(ctx, w * (0.42 + i * 0.075), h * 0.62, 18 * tam(w, h), "rgba(255,220,160,A)", 0.5);
        ctx.fillStyle = "#1a1a1e"; ctx.beginPath(); ctx.moveTo(0, h); ctx.quadraticCurveTo(w * 0.6, pista - 40 * s, w, pista); ctx.lineTo(w, pista + 30 * s); ctx.quadraticCurveTo(w * 0.6, pista, 0, h); ctx.fill(); });
      for (let i = 0; i < 5; i++) { const k = ((t * 0.5 + i * 0.2) % 1); const x = lerp(w * 0.3, w * 1.05, k), y = lerp(h * 0.98, pista + 10 * s, k); ctx.strokeStyle = i % 2 ? "rgba(255,80,60,.7)" : "rgba(255,240,200,.8)"; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 60 * s, y + 10 * s); ctx.stroke(); }
      const k = ease.out(span(t, 0, 1.6)), cx = lerp(w * 0.4, w * 0.74, k), cy = lerp(h * 0.94, pista + 16 * s, k);
      glow(ctx, cx, cy, 30 * s, "rgba(255,240,180,A)", 0.9);
      viagem(ctx, t, L, s, cx, cy, 1.6, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(246,211,0,A)"), "rgba(226,0,26,A)");
    },
  });

  /* Troyes — a Ruelle des Chats, a ruela tão estreita que os gatos pulam de um telhado ao outro; o gato atravessa e salta até o escudo */
  const gato = (ctx, x, y, s, p) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = "#1a1a1a"; ctx.beginPath(); ctx.ellipse(0, 0, 14, 7, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(14, -6, 6, 0, TAU); ctx.fill(); pinta(ctx, "#1a1a1a", [[10, -10], [12, -18], [15, -11]]); pinta(ctx, "#1a1a1a", [[15, -11], [19, -18], [19, -9]]); ctx.strokeStyle = "#1a1a1a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14, -2); ctx.quadraticCurveTo(-26, -6, -22, -18); ctx.stroke(); for (const [px, dd] of [[-8, Math.sin(p) * 4], [8, -Math.sin(p) * 4]]) { ctx.beginPath(); ctx.moveTo(px, 4); ctx.lineTo(px + dd, 14); ctx.stroke(); } ctx.fillStyle = "#f6d300"; ctx.fillRect(15, -8, 2, 2); ctx.restore(); };
  reg("troyes", {
    T: 4.6, ring: "220,230,255", halo: "rgba(10,74,154,A)",
    init: () => ({ st: starfield(1171, 50, 0.3) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#0a1230"], [0.6, "#2a3a6a"], [1, "#6a6a8a"]]); stars(ctx, d.st, t, w, h, 0.5, 0);
        for (const [x0, lado] of [[w * 0.46, 1], [w * 0.84, -1]]) { ctx.fillStyle = "#c8a070"; ctx.fillRect(x0 - 70 * s, h * 0.3, 140 * s, h); ctx.strokeStyle = "#4a2a1a"; ctx.lineWidth = 4 * s; for (let y = h * 0.3; y < h; y += 40 * s) { ctx.strokeRect(x0 - 70 * s, y, 140 * s, 40 * s); ctx.beginPath(); ctx.moveTo(x0 - 70 * s, y); ctx.lineTo(x0 + 70 * s, y + 40 * s); ctx.stroke(); } pinta(ctx, "#4a3030", [[x0 - 80 * s, h * 0.3], [x0 + lado * 20 * s, h * 0.14], [x0 + 80 * s, h * 0.3]]); } });
      const pula = span(t, 0.2, 1.4), gx = lerp(w * 0.5, w * 0.8, pula), gy = h * 0.28 - Math.sin(pula * Math.PI) * 50 * s;
      if (t < 1.5) gato(ctx, gx, gy, s * 1.3, t * 10);
      viagem(ctx, t, L, s, gx, gy, 1.4, 4.5, (x, y, z) => gato(ctx, x, y, z, t * 10), "rgba(10,74,154,A)");
    },
  });

  /* Estrasburgo — a catedral de uma torre só sobre as casas da Petite France; a cegonha da Alsácia voa do ninho até o escudo */
  const cegonha = (ctx, x, y, s, bate) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); const a = Math.sin(bate) * 10; ctx.fillStyle = "#f2f2f2"; ctx.beginPath(); ctx.ellipse(0, 0, 16, 6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#111"; ctx.beginPath(); ctx.moveTo(-6, -2); ctx.quadraticCurveTo(-20, -18 - a, -34, -8 - a); ctx.quadraticCurveTo(-18, -2, -6, 2); ctx.moveTo(6, -2); ctx.quadraticCurveTo(20, -18 - a, 34, -8 - a); ctx.quadraticCurveTo(18, -2, 6, 2); ctx.fill(); ctx.strokeStyle = "#f2f2f2"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(14, -2); ctx.lineTo(26, -6); ctx.stroke(); ctx.strokeStyle = "#e2001a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(26, -6); ctx.lineTo(36, -6); ctx.moveTo(-14, 2); ctx.lineTo(-26, 6); ctx.stroke(); ctx.restore(); };
  reg("estrasburgo", {
    T: 4.6, ring: "220,240,255", halo: "rgba(0,159,227,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.84, base = h * 0.86;
      fundo(() => { sky(ctx, w, h, [[0, "#2a4a7a"], [0.6, "#a0c0e0"], [1, "#f4e4d0"]]);
        pinta(ctx, "#b06a5a", [[cx - 40 * s, base], [cx - 40 * s, base - 120 * s], [cx - 10 * s, base - 160 * s], [cx - 10 * s, base - 240 * s], [cx, base - 290 * s], [cx + 10 * s, base - 240 * s], [cx + 10 * s, base - 160 * s], [cx + 40 * s, base - 120 * s], [cx + 40 * s, base]]);
        casario(ctx, w, h, base, 1181, "#e8d0b0", m.x * -4); });
      const nx = w * 0.56, ny = base - 110 * s; ctx.fillStyle = "#5a3a1a"; ctx.fillRect(nx - 18 * s, ny, 36 * s, 8 * s);
      const voa = span(t, 0.3, 1.5), sx = nx + voa * 40 * s, sy = ny - 6 * s - voa * 50 * s;
      cegonha(ctx, sx, sy, s * 1.1, t * (voa > 0 ? 7 : 0));
      viagem(ctx, t, L, s, sx, sy, 1.5, 4.5, (x, y, z) => cegonha(ctx, x, y, z * 0.9, t * 7), "rgba(0,159,227,A)");
    },
  });

  /* Auxerre — a catedral de Saint-Étienne refletida no rio Yonne; a barcaça desce o rio e a luz da cabine vai até o escudo */
  reg("auxerre", {
    T: 4.6, ring: "220,235,255", halo: "rgba(10,58,138,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.7, agua = h * 0.66;
      fundo(() => { sky(ctx, w, h, [[0, "#1a2a5a"], [0.6, "#d08a7a"], [1, "#fbd8b0"]]);
        const cat = (sg, a) => { ctx.fillStyle = a; ctx.fillRect(cx - 60 * s, agua - sg * 90 * s, 120 * s, sg * 90 * s); ctx.fillRect(cx + 20 * s, agua - sg * 170 * s, 30 * s, sg * 80 * s); pinta(ctx, a, [[cx - 60 * s, agua - sg * 90 * s], [cx - 10 * s, agua - sg * 120 * s], [cx + 20 * s, agua - sg * 90 * s]]); };
        cat(1, "#b89a7a"); cat(-1, "rgba(184,154,122,.35)"); casario(ctx, w, h, agua, 1191, "#8a6a5a", m.x * -3); });
      waves(ctx, t, w, h, agua / h + 0.02, 1.2, "rgba(30,40,70,.4)", 0.3); shimmer(ctx, t, w, h, agua / h + 0.02, 0.97, "rgba(255,210,170,A)", 40);
      const bx = lerp(w * 0.4, w * 0.62, ease.out(span(t, 0, 1.7))), by = h * 0.84;
      pinta(ctx, "#2a2a34", [[bx - 70 * s, by - 6 * s], [bx + 70 * s, by - 6 * s], [bx + 60 * s, by + 8 * s], [bx - 60 * s, by + 8 * s]]); ctx.fillStyle = "#e8e0d0"; ctx.fillRect(bx + 30 * s, by - 26 * s, 26 * s, 20 * s); ctx.fillStyle = "#ffd27a"; ctx.fillRect(bx + 36 * s, by - 22 * s, 8 * s, 6 * s);
      viagem(ctx, t, L, s, bx + 40 * s, by - 19 * s, 1.7, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(10,58,138,A)"), "rgba(10,58,138,A)");
    },
  });

  /* Angers — as torres listradas do castelo de Angers, de xisto e calcário; a bandeira do alto se solta e vai até o escudo */
  reg("angers", {
    T: 4.6, ring: "240,240,240", halo: "rgba(200,162,74,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.84;
      fundo(() => { sky(ctx, w, h, [[0, "#2a3a5a"], [0.6, "#a0b0c8"], [1, "#e8e0d0"]]); chao(ctx, w, h, base, "#3a5a2a");
        ctx.fillStyle = "#2a2a30"; ctx.fillRect(w * 0.42, base - 110 * s, w * 0.58, 110 * s);
        for (let i = 0; i < 5; i++) { const x = w * 0.46 + i * 70 * s; for (let y = 0; y < 8; y++) { ctx.fillStyle = y % 2 ? "#d8d0c0" : "#2a2a30"; ctx.fillRect(x - 22 * s, base - 160 * s + y * 20 * s, 44 * s, 20 * s); } } });
      const fx = w * 0.46 + 140 * s, fy = base - 170 * s; ctx.fillStyle = "#555"; ctx.fillRect(fx - 1, fy - 40 * s, 2, 40 * s);
      const solta = span(t, 0.6, 1.4), bxx = fx + solta * 40 * s, byy = fy - 34 * s - solta * 30 * s;
      const band = (x, y, z) => { for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? "#fff" : "#111"; ctx.fillRect(x, y + i * 4 * z + Math.sin(t * 8 + i) * z, 30 * z, 4 * z); } };
      if (t < 1.5) band(bxx, byy, s);
      viagem(ctx, t, L, s, bxx + 15 * s, byy + 8 * s, 1.4, 4.5, (x, y, z) => band(x - 15 * z, y - 8 * z, z), "rgba(200,162,74,A)");
    },
  });

  /* Le Havre — a cidade de concreto reconstruída por Auguste Perret; a torre-lanterna da igreja de Saint-Joseph acende sobre o porto e vai até o escudo */
  reg("le-havre", {
    T: 4.6, ring: "220,240,255", halo: "rgba(90,169,230,A)",
    init: () => ({ st: starfield(1201, 60, 0.4) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), tx = w * 0.7, base = h * 0.74;
      fundo(() => { sky(ctx, w, h, [[0, "#06102a"], [0.6, "#1a3a6a"], [1, "#5a7aa0"]]); stars(ctx, d.st, t, w, h, 0.5, 0);
        const r = rand(1203); for (let x = w * 0.4; x < w; x += 46 * s) { const bh = (50 + r() * 40) * s; ctx.fillStyle = "#2a3040"; ctx.fillRect(x, base - bh, 42 * s, bh); }
        pinta(ctx, "#3a4050", [[tx - 16 * s, base], [tx - 16 * s, base - 150 * s], [tx - 8 * s, base - 230 * s], [tx + 8 * s, base - 230 * s], [tx + 16 * s, base - 150 * s], [tx + 16 * s, base]]); });
      waves(ctx, t, w, h, 0.78, 2, "#0e1a30", 0.5); shimmer(ctx, t, w, h, 0.79, 0.97, "rgba(160,210,255,A)", 50);
      const acende = span(t, 0.2, 1.2); for (let i = 0; i < 8; i++) { ctx.fillStyle = `rgba(255,${200 + i * 5},140,${acende * (i / 8 < acende ? 1 : 0.2)})`; ctx.fillRect(tx - 6 * s, base - 70 * s - i * 18 * s, 12 * s, 6 * s); }
      glow(ctx, tx, base - 200 * s, 50 * s, "rgba(160,210,255,A)", 0.5 * acende);
      viagem(ctx, t, L, s, tx, base - 210 * s, 1.3, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(90,169,230,A)"), "rgba(90,169,230,A)");
    },
  });
})();
