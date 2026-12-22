/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 7e7d8f9269 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — Argentina: cena de abertura de cada clube da Liga Profesional (cadastro e GOL! em js/clubes-argentina.js)
   Mesma linguagem dos outros países: céu em camadas, paralaxe, partículas e um personagem que viaja até formar o escudo,
   em cerca de 4,6 s. Desenhos próprios em canvas; com a foto da cidade, ela entra no lugar do fundo desenhado.
   ========================================================================== */
(() => {
  "use strict";
  const K = window.HERO_SCENES?.kit;
  if (!K?.pecas) return;
  const { clamp, lerp, span, ease, rand } = K;
  const { sky, glow, starfield, stars, waves, shimmer, sun, bird, particles, toCrest, ridge, drawRidge } = K.pecas;
  const mostra = (id) => window.IDENTIDADES_MAO?.argentina?.mostra(id) ?? true;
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
  const chao = (ctx, w, h, y, cor) => { ctx.fillStyle = cor; ctx.fillRect(0, y, w, h - y); };
  const bairro = (ctx, w, h, base, seed, cor, dx = 0, janela = null) => { const r = rand(seed); let x = w * 0.38 + dx; while (x < w + 10) { const bw = 22 + r() * 30, bh = h * (0.06 + r() * 0.12); ctx.fillStyle = cor; ctx.fillRect(x, base - bh, bw, bh + h); if (janela) for (let y = base - bh + 6; y < base - 4; y += 10) for (let xx = x + 4; xx < x + bw - 4; xx += 8) if (r() > 0.6) { ctx.fillStyle = janela; ctx.fillRect(xx, y, 3, 5); } x += bw + 2; } };
  const pampa = (ctx, w, h, y, cor) => { ctx.fillStyle = cor; ctx.fillRect(0, y, w, h - y); };
  const NOITE = [[0, "#02040e"], [0.6, "#0e1a3a"], [1, "#2a2a4a"]];
  const TARDE = [[0, "#1a2a5a"], [0.55, "#d08a6a"], [1, "#fbd8a0"]];
  const DIA = [[0, "#2a5aa0"], [0.6, "#a0c8e8"], [1, "#eef2ee"]];

  /* Boca Juniors — um navio sueco entra no porto de La Boca e o clube copia as cores da bandeira dele; a bandeira azul e amarela vai até o escudo */
  const bandeiraSueca = (ctx, x, y, s, t) => { for (let i = 0; i < 8; i++) { const o = Math.sin(t * 6 + i * 0.6) * 2 * s; ctx.fillStyle = "#0a3a8a"; ctx.fillRect(x + i * 5 * s, y + o, 5 * s, 22 * s); } ctx.fillStyle = "#f6c21b"; for (let i = 0; i < 8; i++) ctx.fillRect(x + i * 5 * s, y + 8 * s + Math.sin(t * 6 + i * 0.6) * 2 * s, 5 * s, 6 * s); ctx.fillRect(x + 12 * s, y + Math.sin(t * 6 + 1.4) * 2 * s, 6 * s, 22 * s); };
  reg("boca-juniors", {
    T: 4.6, ring: "255,240,200", halo: "rgba(246,194,27,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), agua = h * 0.74;
      fundo(() => { sky(ctx, w, h, TARDE); const cores = ["#e2001a", "#1d6bb5", "#f6c21b", "#1a8a3a", "#f58113"], r = rand(1801); let x = w * 0.38; while (x < w) { const bw = 30 + r() * 20, bh = (40 + r() * 50) * s; ctx.fillStyle = cores[Math.floor(r() * 5)]; ctx.fillRect(x, agua - bh, bw, bh); x += bw + 1; } });
      waves(ctx, t, w, h, agua / h, 1.6, "#3a4a5a", 0.5); shimmer(ctx, t, w, h, agua / h + 0.01, 0.97, "rgba(255,200,140,A)", 50);
      const nx = lerp(w * 1.05, w * 0.7, ease.out(span(t, 0, 1.5))), ny = h * 0.84;
      pinta(ctx, "#2a1a14", [[nx - 70 * s, ny - 12 * s], [nx + 70 * s, ny - 12 * s], [nx + 56 * s, ny + 8 * s], [nx - 60 * s, ny + 8 * s]]); ctx.fillStyle = "#3a2a20"; ctx.fillRect(nx - 2 * s, ny - 100 * s, 4 * s, 90 * s);
      const bx = nx + 2 * s, by = ny - 100 * s;
      if (t < 1.6) bandeiraSueca(ctx, bx, by, s, t);
      viagem(ctx, t, L, s, bx + 20 * s, by + 11 * s, 1.5, 4.5, (x, y, z) => bandeiraSueca(ctx, x - 20 * z, y - 11 * z, z, t), "rgba(246,194,27,A)");
    },
  });

  /* River Plate — o Rio da Prata largo e prateado, que dá nome ao clube; a faixa vermelha atravessa o céu como uma pipa e vai até o escudo */
  reg("river-plate", {
    T: 4.6, ring: "255,230,230", halo: "rgba(226,0,26,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), agua = h * 0.62;
      fundo(() => { sky(ctx, w, h, DIA); bairro(ctx, w, h, agua, 1811, "#8a9aaa", m.x * -3); });
      waves(ctx, t, w, h, agua / h, 1.4, "#a8b4bc", 0.4); shimmer(ctx, t, w, h, agua / h + 0.01, 0.97, "rgba(255,255,255,A)", 90);
      const k = ease.inOut(span(t, 0, 1.5)), fx = lerp(w * 0.4, w * 0.72, k), fy = lerp(h * 0.7, h * 0.32, k);
      const faixa = (x, y, z) => { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5); ctx.fillStyle = "#e2001a"; ctx.beginPath(); for (let i = 0; i <= 10; i++) ctx.lineTo(-40 * z + i * 8 * z, Math.sin(t * 6 + i * 0.7) * 4 * z); for (let i = 10; i >= 0; i--) ctx.lineTo(-40 * z + i * 8 * z, 10 * z + Math.sin(t * 6 + i * 0.7) * 4 * z); ctx.fill(); ctx.restore(); };
      if (t < 1.6) faixa(fx, fy, s);
      viagem(ctx, t, L, s, fx, fy, 1.5, 4.5, (x, y, z) => faixa(x, y, z * 0.8), "rgba(226,0,26,A)");
    },
  });

  /* Racing — o Cilindro de Avellaneda acende os refletores à noite; a luz do alto desce sobre o campo celeste e vai até o escudo */
  reg("racing-club", {
    T: 4.6, ring: "220,240,255", halo: "rgba(108,192,232,A)",
    init: () => ({ st: starfield(1821, 70, 0.4) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), cx = w * 0.7, cy = h * 0.62;
      fundo(() => { sky(ctx, w, h, NOITE); stars(ctx, d.st, t, w, h, 0.6, 0); bairro(ctx, w, h, h * 0.92, 1823, "#0a0e1c", m.x * -4, "rgba(255,210,150,.5)"); });
      ctx.fillStyle = "#c8ccd4"; ctx.beginPath(); ctx.ellipse(cx, cy, 130 * s, 40 * s, 0, 0, TAU); ctx.fill(); ctx.fillRect(cx - 130 * s, cy, 260 * s, 60 * s); ctx.beginPath(); ctx.ellipse(cx, cy + 60 * s, 130 * s, 40 * s, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = "#3a8a3a"; ctx.beginPath(); ctx.ellipse(cx, cy, 100 * s, 28 * s, 0, 0, TAU); ctx.fill(); for (let i = -2; i <= 2; i++) { ctx.fillStyle = "rgba(108,192,232,.5)"; ctx.fillRect(cx + i * 30 * s - 6 * s, cy - 26 * s, 12 * s, 52 * s); }
      const acende = span(t, 0.2, 1.1); glow(ctx, cx, cy - 50 * s, 120 * s, "rgba(255,255,230,A)", acende * 0.5);
      viagem(ctx, t, L, s, cx, cy - 50 * s, 1.2, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(108,192,232,A)"), "rgba(108,192,232,A)");
    },
  });

  /* Independiente — o Rei de Copas: as taças da Libertadores acendem uma a uma na vitrine e a última vai até o escudo */
  const taca = (ctx, x, y, s) => { ctx.fillStyle = "#d8b04a"; ctx.beginPath(); ctx.moveTo(x - 12 * s, y - 16 * s); ctx.lineTo(x + 12 * s, y - 16 * s); ctx.quadraticCurveTo(x + 12 * s, y, x, y + 2 * s); ctx.quadraticCurveTo(x - 12 * s, y, x - 12 * s, y - 16 * s); ctx.fill(); ctx.fillRect(x - 2 * s, y, 4 * s, 10 * s); ctx.fillRect(x - 8 * s, y + 10 * s, 16 * s, 4 * s); };
  reg("independiente", {
    T: 4.6, ring: "255,225,225", halo: "rgba(226,0,26,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.7;
      fundo(() => { sky(ctx, w, h, [[0, "#1a0408"], [0.6, "#4a0a10"], [1, "#7a1a1a"]]); ctx.fillStyle = "#2a0a0e"; ctx.fillRect(w * 0.4, h * 0.3, w * 0.6, h * 0.5); ctx.fillStyle = "#5a2a2a"; ctx.fillRect(w * 0.4, base + 14 * s, w * 0.6, 8 * s); });
      for (let i = 0; i < 7; i++) { const on = span(t, i * 0.16, i * 0.16 + 0.2), x = w * 0.44 + i * 44 * s; glow(ctx, x, base - 4 * s, 26 * s, "rgba(255,220,140,A)", on * 0.6); ctx.globalAlpha = 0.3 + 0.7 * on; taca(ctx, x, base, s); ctx.globalAlpha = 1; }
      viagem(ctx, t, L, s, w * 0.44 + 6 * 44 * s, base - 6 * s, 1.3, 4.5, (x, y, z) => taca(ctx, x, y, z * 1.3), "rgba(226,0,26,A)");
    },
  });

  /* San Lorenzo — o padre Lorenzo Massa reunia os meninos de Boedo para jogar, e o clube nasceu; os corvos voam ao entardecer e o primeiro pousa no escudo */
  reg("san-lorenzo", {
    T: 4.6, ring: "220,230,255", halo: "rgba(10,42,90,A)",
    init: () => ({ c: particles(1831, 14) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), base = h * 0.86;
      fundo(() => { sky(ctx, w, h, [[0, "#0a1a3a"], [0.55, "#8a3a4a"], [1, "#e88a5a"]]); bairro(ctx, w, h, base, 1833, "#1a1220", m.x * -4); const cx = w * 0.8; ctx.fillStyle = "#1a1220"; ctx.fillRect(cx - 10 * s, base - 160 * s, 20 * s, 160 * s); pinta(ctx, "#1a1220", [[cx - 12 * s, base - 160 * s], [cx, base - 190 * s], [cx + 12 * s, base - 160 * s]]); });
      for (const [i, p] of d.c.entries()) { const q = span(t, p.x * 0.6, 4); bird(ctx, w * (0.4 + p.y * 0.5) + q * 60 * s, h * (0.2 + p.x * 0.3) - q * 20 * s, s * 0.8, t * 6 + i, "#0a0a0a"); }
      const voa = span(t, 0, 1.5), cx = lerp(w * 0.5, w * 0.7, voa), cy = h * 0.4 - Math.sin(voa * 4) * 10 * s;
      if (t < 1.6) bird(ctx, cx, cy, s * 1.8, t * 6, "#0a0a0a");
      viagem(ctx, t, L, s, cx, cy, 1.5, 4.5, (x, y, z) => bird(ctx, x, y, z * 1.6, t * 6, "#0a0a0a"), "rgba(10,42,90,A)");
    },
  });

  /* Estudiantes — a catedral neogótica de La Plata, a cidade planejada; o sino da torre toca e a luz da agulha vai até o escudo */
  reg("estudiantes-de-la-plata", {
    T: 4.6, ring: "255,225,225", halo: "rgba(226,0,26,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.7, base = h * 0.9;
      fundo(() => { sky(ctx, w, h, TARDE); ctx.fillStyle = "#b8806a"; ctx.fillRect(cx - 70 * s, base - 120 * s, 140 * s, 120 * s); for (const dx of [-44, 44]) { const x = cx + dx * s; ctx.fillRect(x - 14 * s, base - 220 * s, 28 * s, 100 * s); pinta(ctx, "#b8806a", [[x - 14 * s, base - 220 * s], [x, base - 270 * s], [x + 14 * s, base - 220 * s]]); } ctx.fillStyle = "#f2ead8"; ctx.beginPath(); ctx.arc(cx, base - 80 * s, 18 * s, 0, TAU); ctx.fill(); });
      const acende = span(t, 0.2, 1.2); glow(ctx, cx + 44 * s, base - 268 * s, 30 * s, "rgba(255,230,180,A)", acende);
      viagem(ctx, t, L, s, cx + 44 * s, base - 268 * s, 1.3, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(226,0,26,A)"), "rgba(226,0,26,A)");
    },
  });

  /* Gimnasia La Plata — o Lobo sai do Bosque de La Plata, onde fica o estádio, uiva para a lua e salta até o escudo */
  const lobo = (ctx, x, y, s, uiva) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = "#6a6a74"; ctx.beginPath(); ctx.ellipse(0, 0, 20, 9, 0, 0, TAU); ctx.fill(); ctx.save(); ctx.translate(16, -6); ctx.rotate(-uiva * 0.7); pinta(ctx, "#6a6a74", [[0, 0], [16, -4], [4, 6]]); pinta(ctx, "#6a6a74", [[2, -2], [4, -12], [8, -2]]); ctx.restore(); ctx.strokeStyle = "#6a6a74"; ctx.lineWidth = 4; for (const px of [-14, -6, 8, 14]) { ctx.beginPath(); ctx.moveTo(px, 6); ctx.lineTo(px, 20); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-20, 0); ctx.quadraticCurveTo(-30, 6, -30, 14); ctx.stroke(); ctx.restore(); };
  reg("gimnasia-la-plata", {
    T: 4.6, ring: "220,230,255", halo: "rgba(10,42,106,A)",
    init: () => ({ st: starfield(1841, 70, 0.4) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), base = h * 0.84;
      fundo(() => { sky(ctx, w, h, NOITE); stars(ctx, d.st, t, w, h, 0.6, 0); ctx.fillStyle = "#f2f2e0"; ctx.beginPath(); ctx.arc(w * 0.84, h * 0.2, 24 * s, 0, TAU); ctx.fill(); glow(ctx, w * 0.84, h * 0.2, 60 * s, "rgba(240,240,220,A)", 0.4); for (let i = 0; i < 12; i++) { const x = w * (0.38 + i * 0.055); ctx.fillStyle = "#0a160e"; ctx.beginPath(); ctx.arc(x, base - 60 * s, 30 * s, 0, TAU); ctx.fill(); ctx.fillRect(x - 4 * s, base - 40 * s, 8 * s, 40 * s); } chao(ctx, w, h, base, "#0a140c"); });
      const sai = span(t, 0, 1.0), lx = lerp(w * 0.5, w * 0.68, sai), ly = base - 6 * s, uiva = span(t, 1.0, 1.3) * (1 - span(t, 1.4, 1.6));
      if (t < 1.6) lobo(ctx, lx, ly, s * 1.2, uiva);
      viagem(ctx, t, L, s, lx, ly, 1.6, 4.5, (x, y, z) => lobo(ctx, x, y, z, 0), "rgba(10,42,106,A)");
    },
  });

  /* Vélez Sarsfield — o Fortín: um velho forte de madeira na planície de Liniers, de onde vem o apelido; a bandeira do forte sobe e vai até o escudo */
  reg("velez-sarsfield", {
    T: 4.6, ring: "220,230,255", halo: "rgba(10,58,138,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.82, fx = w * 0.7;
      fundo(() => { sky(ctx, w, h, DIA); pampa(ctx, w, h, base, "#8aa04a"); ctx.fillStyle = "#8a6a4a"; for (let i = 0; i < 12; i++) { ctx.fillRect(fx - 90 * s + i * 15 * s, base - 70 * s, 12 * s, 70 * s); pinta(ctx, "#8a6a4a", [[fx - 90 * s + i * 15 * s, base - 70 * s], [fx - 84 * s + i * 15 * s, base - 80 * s], [fx - 78 * s + i * 15 * s, base - 70 * s]]); } ctx.fillStyle = "#6a4a2a"; ctx.fillRect(fx + 70 * s, base - 120 * s, 30 * s, 120 * s); });
      const sobe = ease.out(span(t, 0.2, 1.3)), mx = fx + 85 * s, my = base - 120 * s - 20 * s - sobe * 40 * s; ctx.fillStyle = "#555"; ctx.fillRect(mx - 1, base - 200 * s, 2, 80 * s);
      const band = (x, y, z) => { ctx.fillStyle = "#fff"; ctx.fillRect(x, y, 30 * z, 20 * z); ctx.strokeStyle = "#0a3a8a"; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.moveTo(x + 4 * z, y + 4 * z); ctx.lineTo(x + 15 * z, y + 16 * z); ctx.lineTo(x + 26 * z, y + 4 * z); ctx.stroke(); };
      if (t < 1.4) band(mx, my, s);
      viagem(ctx, t, L, s, mx + 15 * s, my + 10 * s, 1.3, 4.5, (x, y, z) => band(x - 15 * z, y - 10 * z, z), "rgba(10,58,138,A)");
    },
  });

  /* Huracán — o balão Huracán, que cruzou os céus de Buenos Aires em 1909 e deu nome e apelido (Globo) ao clube, sobe sobre Parque Patricios até o escudo */
  const balao = (ctx, x, y, s) => { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(x, y - 30 * s); ctx.bezierCurveTo(x + 26 * s, y - 30 * s, x + 26 * s, y + 6 * s, x + 6 * s, y + 18 * s); ctx.lineTo(x - 6 * s, y + 18 * s); ctx.bezierCurveTo(x - 26 * s, y + 6 * s, x - 26 * s, y - 30 * s, x, y - 30 * s); ctx.fill(); ctx.strokeStyle = "#e2001a"; ctx.lineWidth = 2.4 * s; ctx.beginPath(); ctx.moveTo(x, y - 30 * s); ctx.lineTo(x, y + 18 * s); ctx.moveTo(x - 10 * s, y - 26 * s); ctx.quadraticCurveTo(x - 18 * s, y, x - 4 * s, y + 18 * s); ctx.moveTo(x + 10 * s, y - 26 * s); ctx.quadraticCurveTo(x + 18 * s, y, x + 4 * s, y + 18 * s); ctx.stroke(); ctx.fillStyle = "#8a5a2a"; ctx.fillRect(x - 6 * s, y + 24 * s, 12 * s, 8 * s); ctx.strokeStyle = "#8a5a2a"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 6 * s, y + 18 * s); ctx.lineTo(x - 6 * s, y + 24 * s); ctx.moveTo(x + 6 * s, y + 18 * s); ctx.lineTo(x + 6 * s, y + 24 * s); ctx.stroke(); };
  reg("huracan", {
    T: 4.6, ring: "255,225,225", halo: "rgba(226,0,26,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, DIA); bairro(ctx, w, h, h * 0.9, 1851, "#8a8070", m.x * -4); });
      const sobe = ease.inOut(span(t, 0, 1.6)), bx = w * 0.66 + Math.sin(t * 1.4) * 8 * s, by = lerp(h * 0.82, h * 0.36, sobe);
      if (t < 1.7) balao(ctx, bx, by, s * 1.2);
      viagem(ctx, t, L, s, bx, by, 1.6, 4.5, (x, y, z) => balao(ctx, x, y, z), "rgba(226,0,26,A)");
    },
  });

  /* Lanús — a pedra granada, cor do clube, brilha no fundo da noite do subúrbio e sobe até o escudo */
  const granada = (ctx, x, y, s, r = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); pinta(ctx, "#a8284a", [[-12 * s, -10 * s], [12 * s, -10 * s], [18 * s, 0], [0, 20 * s], [-18 * s, 0]]); pinta(ctx, "#d05a7a", [[-12 * s, -10 * s], [0, -10 * s], [-6 * s, 0], [-18 * s, 0]]); glow(ctx, 0, 0, 30 * s, "rgba(200,60,100,A)", 0.6); ctx.restore(); };
  reg("lanus", {
    T: 4.6, ring: "255,220,230", halo: "rgba(122,30,58,A)",
    init: () => ({ st: starfield(1861, 70, 0.45) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#0a0410"], [0.6, "#2a0a1a"], [1, "#5a1a2a"]]); stars(ctx, d.st, t, w, h, 0.6, 0); bairro(ctx, w, h, h * 0.92, 1863, "#14060c", m.x * -4, "rgba(255,200,160,.5)"); });
      const sobe = ease.out(span(t, 0, 1.3)), gx = w * 0.7, gy = lerp(h * 0.86, h * 0.44, sobe);
      if (t < 1.4) granada(ctx, gx, gy, s * 1.2, t);
      viagem(ctx, t, L, s, gx, gy, 1.3, 4.5, (x, y, z, k) => granada(ctx, x, y, z, t + k * 3), "rgba(122,30,58,A)");
    },
  });

  /* Banfield — o Taladro (furadeira): a broca gira e perfura o chão da estação de trem inglesa do bairro; de dentro sai a luz até o escudo */
  reg("banfield", {
    T: 4.6, ring: "220,255,230", halo: "rgba(26,138,58,A)",
    init: () => ({ p: particles(1871, 40) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), base = h * 0.78, bx = w * 0.7;
      fundo(() => { sky(ctx, w, h, TARDE); ctx.fillStyle = "#8a4a3a"; ctx.fillRect(w * 0.44, base - 70 * s, 220 * s, 70 * s); pinta(ctx, "#1a5a2a", [[w * 0.42, base - 70 * s], [w * 0.44 + 110 * s, base - 100 * s], [w * 0.46 + 220 * s, base - 70 * s]]); for (let i = 0; i < 5; i++) { ctx.fillStyle = "#f2ead8"; ctx.fillRect(w * 0.46 + i * 42 * s, base - 54 * s, 20 * s, 30 * s); } chao(ctx, w, h, base, "#5a5048"); });
      const desce = span(t, 0.1, 1.0), by = base - 60 * s + desce * 40 * s;
      ctx.save(); ctx.translate(bx, by); ctx.fillStyle = "#c8ccd4"; ctx.beginPath(); ctx.moveTo(-8 * s, -40 * s); ctx.lineTo(8 * s, -40 * s); ctx.lineTo(0, 10 * s); ctx.fill(); ctx.strokeStyle = "#5a6070"; ctx.lineWidth = 2 * s; for (let i = 0; i < 6; i++) { const y = -36 * s + i * 8 * s + ((t * 40) % 8) * s; ctx.beginPath(); ctx.moveTo(-8 * s * (1 - (y + 40 * s) / (50 * s)), y); ctx.lineTo(8 * s * (1 - (y + 40 * s) / (50 * s)), y + 4 * s); ctx.stroke(); } ctx.restore();
      for (const p of d.p) { const q = ((t * 1.2 * p.v + p.y) % 1 + 1) % 1; if (t < 1.3) { ctx.fillStyle = "rgba(160,140,120,.7)"; ctx.fillRect(bx + (p.x - 0.5) * 60 * s * q, base - q * 30 * s, 3, 3); } }
      glow(ctx, bx, base, 50 * s, "rgba(140,255,170,A)", span(t, 0.9, 1.2));
      viagem(ctx, t, L, s, bx, base, 1.2, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(26,138,58,A)"), "rgba(26,138,58,A)");
    },
  });

  /* Argentinos Juniors — o Semillero del Mundo, berço de Maradona: a semente brota no campinho de La Paternal, cresce e a folha nova vai até o escudo */
  reg("argentinos-juniors", {
    T: 4.6, ring: "255,225,225", halo: "rgba(226,0,26,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.82, px = w * 0.7;
      fundo(() => { sky(ctx, w, h, DIA); bairro(ctx, w, h, base, 1881, "#b8a890", m.x * -4); chao(ctx, w, h, base, "#5a8a3a"); ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 2; ctx.strokeRect(w * 0.44, base + 10 * s, w * 0.5, 60 * s); });
      const cresce = ease.out(span(t, 0, 1.4)), alt = cresce * 90 * s;
      ctx.strokeStyle = "#3a8a3a"; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(px, base); ctx.lineTo(px, base - alt); ctx.stroke();
      for (let i = 0; i < 4; i++) { const y = base - alt * (0.3 + i * 0.2), lado = i % 2 ? 1 : -1, f = clamp(cresce * 4 - i); if (f > 0) { ctx.fillStyle = "#4aa04a"; ctx.beginPath(); ctx.ellipse(px + lado * 14 * s * f, y, 14 * s * f, 6 * s * f, lado * 0.5, 0, TAU); ctx.fill(); } }
      const fy = base - alt;
      viagem(ctx, t, L, s, px, fy, 1.4, 4.5, (x, y, z) => { ctx.fillStyle = "#4aa04a"; ctx.beginPath(); ctx.ellipse(x, y, 14 * z, 7 * z, 0.5, 0, TAU); ctx.fill(); }, "rgba(226,0,26,A)");
    },
  });

  /* Rosario Central — fundado em 1889 pelos ferroviários do Central Argentine Railway: o trem a vapor chega a Rosário e a luz do farol vai até o escudo */
  reg("rosario-central", {
    T: 4.6, ring: "255,245,200", halo: "rgba(246,194,27,A)",
    init: () => ({ f: particles(1891, 40) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), trilho = h * 0.8;
      fundo(() => { sky(ctx, w, h, TARDE); bairro(ctx, w, h, trilho - 20 * s, 1893, "#3a3040", m.x * -4); ctx.fillStyle = "#3a3030"; ctx.fillRect(0, trilho, w, 6 * s); for (let x = 0; x < w; x += 20 * s) ctx.fillRect(x, trilho + 6 * s, 8 * s, 4 * s); });
      const tx = lerp(w * 1.1, w * 0.62, ease.out(span(t, 0, 1.6))), ty = trilho;
      ctx.fillStyle = "#111"; ctx.fillRect(tx - 50 * s, ty - 40 * s, 70 * s, 34 * s); ctx.fillRect(tx + 20 * s, ty - 60 * s, 30 * s, 54 * s); ctx.fillRect(tx - 40 * s, ty - 66 * s, 14 * s, 26 * s); for (const dx of [-36, -10, 16, 36]) { ctx.fillStyle = "#f6c21b"; ctx.beginPath(); ctx.arc(tx + dx * s, ty - 4 * s, 9 * s, 0, TAU); ctx.fill(); } ctx.fillStyle = "#0a2a6a"; ctx.fillRect(tx + 50 * s, ty - 30 * s, 60 * s, 24 * s);
      for (const p of d.f) { const q = ((t * 0.6 * p.v + p.y) % 1 + 1) % 1; ctx.fillStyle = `rgba(220,220,230,${0.4 * (1 - q)})`; ctx.beginPath(); ctx.arc(tx - 33 * s + q * 40 * s, ty - 70 * s - q * 60 * s, (4 + q * 14) * s, 0, TAU); ctx.fill(); }
      glow(ctx, tx - 54 * s, ty - 26 * s, 26 * s, "rgba(255,240,190,A)", 0.9);
      viagem(ctx, t, L, s, tx - 54 * s, ty - 26 * s, 1.6, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(246,194,27,A)"), "rgba(10,42,106,A)");
    },
  });

  /* Newell's Old Boys — Rosário, berço da bandeira argentina: o Monumento à Bandeira acende à beira do rio Paraná e a bandeira celeste e branca vai até o escudo */
  reg("newell-s-old-boys", {
    T: 4.6, ring: "255,225,225", halo: "rgba(226,0,26,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), mx = w * 0.7, base = h * 0.72;
      fundo(() => { sky(ctx, w, h, TARDE); ctx.fillStyle = "#d8d0c0"; ctx.fillRect(mx - 120 * s, base - 30 * s, 240 * s, 30 * s); pinta(ctx, "#d8d0c0", [[mx - 14 * s, base - 30 * s], [mx - 8 * s, base - 220 * s], [mx + 8 * s, base - 220 * s], [mx + 14 * s, base - 30 * s]]); });
      waves(ctx, t, w, h, base / h + 0.02, 2, "#5a6a7a", 0.5); shimmer(ctx, t, w, h, base / h + 0.03, 0.97, "rgba(255,210,170,A)", 50);
      const sobe = ease.out(span(t, 0.2, 1.3)), fx = mx + 8 * s, fy = base - 160 * s - sobe * 50 * s; ctx.fillStyle = "#555"; ctx.fillRect(fx - 1, base - 230 * s, 2, 60 * s);
      const band = (x, y, z) => { for (let i = 0; i < 3; i++) { ctx.fillStyle = i === 1 ? "#fff" : "#6cc0e8"; ctx.fillRect(x, y + i * 7 * z + Math.sin(t * 6) * z, 36 * z, 7 * z); } ctx.fillStyle = "#f6c21b"; ctx.beginPath(); ctx.arc(x + 18 * z, y + 10.5 * z, 2.6 * z, 0, TAU); ctx.fill(); };
      if (t < 1.4) band(fx, fy, s);
      viagem(ctx, t, L, s, fx + 18 * s, fy + 10 * s, 1.3, 4.5, (x, y, z) => band(x - 18 * z, y - 10 * z, z), "rgba(226,0,26,A)");
    },
  });

  /* Talleres — nascido nas oficinas (talleres) da ferrovia em Córdoba: as engrenagens giram na oficina e a maior delas rola até o escudo */
  const engrenagem = (ctx, x, y, r, a, cor) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); for (let i = 0; i < 10; i++) { ctx.save(); ctx.rotate((i * TAU) / 10); ctx.fillRect(-r * 0.14, -r * 1.25, r * 0.28, r * 0.4); ctx.restore(); } ctx.fillStyle = "#0a1428"; ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, TAU); ctx.fill(); ctx.restore(); };
  reg("talleres-cordoba", {
    T: 4.6, ring: "220,230,255", halo: "rgba(10,42,106,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#0a1428"], [0.6, "#1a2a4a"], [1, "#3a4a6a"]]); ctx.fillStyle = "#14203a"; ctx.fillRect(w * 0.4, h * 0.2, w * 0.6, h); for (let i = 0; i < 4; i++) { ctx.fillStyle = "rgba(255,210,150,.2)"; ctx.fillRect(w * 0.44 + i * 70 * s, h * 0.26, 40 * s, 60 * s); } });
      engrenagem(ctx, w * 0.56, h * 0.7, 30 * s, t * 1.4, "#5a6a8a"); engrenagem(ctx, w * 0.64, h * 0.52, 20 * s, -t * 2.1, "#7a8aaa");
      const gx = w * 0.76, gy = h * 0.66; engrenagem(ctx, gx, gy, 40 * s, -t, "#c8ccd4");
      viagem(ctx, t, L, s, gx, gy, 1.4, 4.5, (x, y, z) => engrenagem(ctx, x, y, 18 * z, t * 3, "#c8ccd4"), "rgba(10,42,106,A)");
    },
  });

  /* Belgrano — o Pirata: a bandeira pirata é hasteada no morro do bairro Alberdi, em Córdoba, e o chapéu de pirata voa até o escudo */
  const chapeuPirata = (ctx, x, y, s) => { ctx.fillStyle = "#111"; ctx.beginPath(); ctx.moveTo(x - 22 * s, y + 4 * s); ctx.quadraticCurveTo(x, y - 22 * s, x + 22 * s, y + 4 * s); ctx.quadraticCurveTo(x, y - 4 * s, x - 22 * s, y + 4 * s); ctx.fill(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y - 8 * s, 3.4 * s, 0, TAU); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.4 * s; ctx.beginPath(); ctx.moveTo(x - 5 * s, y - 3 * s); ctx.lineTo(x + 5 * s, y - 13 * s); ctx.moveTo(x + 5 * s, y - 3 * s); ctx.lineTo(x - 5 * s, y - 13 * s); ctx.stroke(); };
  reg("belgrano-cordoba", {
    T: 4.6, ring: "220,240,255", halo: "rgba(108,192,232,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), mx = w * 0.7, topo = h * 0.4;
      fundo(() => { sky(ctx, w, h, DIA); drawRidge(ctx, ridge(1901, 0.5, 0.16, 7), w, h, "#7a6a8a", m.x * -2); pinta(ctx, "#5a6a3a", [[w * 0.38, h], [mx, topo], [w, h * 0.7], [w, h]]); });
      ctx.fillStyle = "#555"; ctx.fillRect(mx - 1.5, topo - 100 * s, 3, 100 * s); const sobe = ease.out(span(t, 0, 1.0)), by = topo - 30 * s - sobe * 60 * s;
      for (let i = 0; i < 8; i++) { ctx.fillStyle = "#111"; ctx.fillRect(mx + i * 5 * s, by + Math.sin(t * 6 + i * 0.6) * 2 * s, 5 * s, 26 * s); } chapeuPirata(ctx, mx + 20 * s, by + 14 * s, s * 0.5);
      const voa = span(t, 1.0, 1.4), hx = mx + 20 * s, hy = by - 10 * s - voa * 20 * s;
      viagem(ctx, t, L, s, hx, hy, 1.3, 4.5, (x, y, z) => chapeuPirata(ctx, x, y, z), "rgba(108,192,232,A)");
    },
  });

  /* Instituto — La Gloria: o sol nasce sobre as serras de Córdoba e uma coroa de louros, sinal de glória, sobe até o escudo */
  const louros = (ctx, x, y, s) => { ctx.fillStyle = "#3a8a3a"; for (let i = 0; i < 7; i++) for (const l of [-1, 1]) { const a = -Math.PI / 2 + l * (0.4 + i * 0.32), px = x + Math.cos(a) * 16 * s, py = y + 6 * s + Math.sin(a) * 16 * s; ctx.save(); ctx.translate(px, py); ctx.rotate(a + l * 0.8); ctx.beginPath(); ctx.ellipse(0, 0, 5 * s, 2.4 * s, 0, 0, TAU); ctx.fill(); ctx.restore(); } };
  reg("instituto-cordoba", {
    T: 4.6, ring: "255,225,225", halo: "rgba(226,0,26,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.7;
      fundo(() => { sky(ctx, w, h, [[0, "#2a3a7a"], [0.6, "#e0a0a0"], [1, "#fbe0c0"]]); drawRidge(ctx, ridge(1911, 0.5, 0.18, 7, 0.8), w, h, "#6a5a7a", m.x * -2); drawRidge(ctx, ridge(1913, 0.62, 0.12, 9), w, h, "#4a4a5a", m.x * -4); });
      const nasce = ease.out(span(t, 0, 1.3)), sx = w * 0.7, sy = lerp(base, h * 0.36, nasce); sun(ctx, sx, sy, 26 * s, "#fff4d0", "rgba(255,200,150,A)");
      louros(ctx, sx, sy - 6 * s, s * (0.6 + 0.6 * nasce));
      viagem(ctx, t, L, s, sx, sy, 1.3, 4.5, (x, y, z) => louros(ctx, x, y, z), "rgba(226,0,26,A)");
    },
  });

  /* Unión — a Ponte Pênsil de Santa Fé, símbolo da cidade, acende as luzes sobre o rio; a luz do alto da torre vai até o escudo */
  reg("union-santa-fe", {
    T: 4.6, ring: "255,225,225", halo: "rgba(226,0,26,A)",
    init: () => ({ st: starfield(1921, 60, 0.35) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), agua = h * 0.74, t1 = w * 0.5, t2 = w * 0.92, topo = agua - 150 * s;
      fundo(() => { sky(ctx, w, h, NOITE); stars(ctx, d.st, t, w, h, 0.5, 0); for (const x of [t1, t2]) { ctx.fillStyle = "#e8e0d0"; ctx.fillRect(x - 8 * s, topo, 16 * s, agua - topo); } ctx.fillStyle = "#2a2a34"; ctx.fillRect(w * 0.38, agua - 40 * s, w * 0.62, 8 * s); });
      waves(ctx, t, w, h, agua / h, 1.4, "#0a1428", 0.4); shimmer(ctx, t, w, h, agua / h + 0.01, 0.97, "rgba(255,220,170,A)", 50);
      const acende = span(t, 0, 1.2); ctx.strokeStyle = "#e8e0d0"; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(w * 0.38, agua - 60 * s); ctx.quadraticCurveTo((w * 0.38 + t1) / 2, agua - 50 * s, t1, topo); ctx.quadraticCurveTo((t1 + t2) / 2, agua - 20 * s, t2, topo); ctx.stroke();
      for (let i = 0; i <= 12; i++) { const u = i / 12, x = lerp(t1, t2, u), y = topo + (agua - 20 * s - topo) * 4 * u * (1 - u) * 0.9; if (u < acende) glow(ctx, x, y, 8 * s, "rgba(255,220,150,A)", 0.9); }
      viagem(ctx, t, L, s, t2, topo, 1.3, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(226,0,26,A)"), "rgba(226,0,26,A)");
    },
  });

  /* Gimnasia (Mendoza) — as vinhas de Mendoza ao pé do Aconcágua, a montanha mais alta das Américas; o sol bate no pico nevado e o brilho vai até o escudo */
  reg("gimnasia-mendoza", {
    T: 4.6, ring: "240,240,240", halo: "rgba(138,138,138,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), px = w * 0.72, py = h * 0.18;
      fundo(() => { sky(ctx, w, h, [[0, "#3a5a9a"], [0.6, "#c0d0e0"], [1, "#f4ece0"]]); pinta(ctx, "#6a5a5a", [[w * 0.4, h * 0.66], [px, py], [w, h * 0.5], [w, h * 0.66]]); pinta(ctx, "#f4f6f8", [[px - 30 * s, py + 40 * s], [px, py], [px + 34 * s, py + 46 * s], [px + 10 * s, py + 36 * s]]); pampa(ctx, w, h, h * 0.66, "#6a8a3a"); });
      ctx.strokeStyle = "rgba(40,60,20,.6)"; ctx.lineWidth = 2; for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.moveTo(w * 0.4 + i * 22 * s, h); ctx.lineTo(w * 0.5 + i * 18 * s, h * 0.68); ctx.stroke(); }
      const brilha = span(t, 0.2, 1.3); glow(ctx, px, py + 4 * s, 40 * s, "rgba(255,240,220,A)", brilha);
      viagem(ctx, t, L, s, px, py + 4 * s, 1.3, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(255,255,255,A)"), "rgba(138,138,138,A)");
    },
  });

  /* Independiente Rivadavia — o condor dos Andes plana sobre Mendoza e a Cordilheira e pousa no escudo */
  reg("independiente-rivadavia", {
    T: 4.6, ring: "220,230,255", halo: "rgba(10,42,106,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, TARDE); drawRidge(ctx, ridge(1931, 0.36, 0.3, 6, 1), w, h, "#e8e4ea", m.x * -2); drawRidge(ctx, ridge(1933, 0.5, 0.2, 8, 1), w, h, "#6a5a6a", m.x * -3); bairro(ctx, w, h, h * 0.92, 1935, "#3a2a2a", m.x * -4); });
      const k = span(t, 0, 1.6), cx = lerp(w * 1.0, w * 0.68, k), cy = h * 0.34 + Math.sin(k * 3) * 14 * s;
      if (t < 1.7) bird(ctx, cx, cy, s * 3, 0.6 + Math.sin(t) * 0.2, "#111");
      viagem(ctx, t, L, s, cx, cy, 1.6, 4.5, (x, y, z) => bird(ctx, x, y, z * 2.4, 0.6, "#111"), "rgba(10,42,106,A)");
    },
  });

  /* Defensa y Justicia — as cores verde e amarela vieram de uma linha de ônibus de Florencio Varela; o ônibus passa e o halcón (falcão) sai voando dele até o escudo */
  reg("defensa-y-justicia", {
    T: 4.6, ring: "255,250,200", halo: "rgba(246,211,0,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), rua = h * 0.86;
      fundo(() => { sky(ctx, w, h, DIA); bairro(ctx, w, h, rua - 10 * s, 1941, "#b8a890", m.x * -4); chao(ctx, w, h, rua - 10 * s, "#5a5a60"); });
      const ox = lerp(w * 0.36, w * 0.7, ease.out(span(t, 0, 1.4))), oy = rua - 10 * s;
      ctx.fillStyle = "#f6d300"; ctx.fillRect(ox - 60 * s, oy - 50 * s, 120 * s, 40 * s); ctx.fillStyle = "#1a8a3a"; ctx.fillRect(ox - 60 * s, oy - 24 * s, 120 * s, 10 * s); ctx.fillStyle = "#cfe4f8"; for (let i = 0; i < 6; i++) ctx.fillRect(ox - 54 * s + i * 18 * s, oy - 46 * s, 14 * s, 14 * s); ctx.fillStyle = "#111"; for (const dx of [-36, 36]) { ctx.beginPath(); ctx.arc(ox + dx * s, oy - 8 * s, 9 * s, 0, TAU); ctx.fill(); }
      const voa = span(t, 1.0, 1.6), fx = ox + voa * 30 * s, fy = oy - 60 * s - voa * 60 * s;
      if (t > 0.9 && t < 1.7) bird(ctx, fx, fy, s * 1.6, t * 6, "#6a4a2a");
      viagem(ctx, t, L, s, fx, fy, 1.6, 4.5, (x, y, z) => bird(ctx, x, y, z * 1.4, t * 6, "#6a4a2a"), "rgba(246,211,0,A)");
    },
  });

  /* Sarmiento (Junín) — o clube leva o nome de Domingo Sarmiento, o presidente professor; o livro se abre à beira da Laguna de Gómez e uma página voa até o escudo */
  const pagina = (ctx, x, y, s, r = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = "#f8f4ec"; ctx.fillRect(-10 * s, -14 * s, 20 * s, 28 * s); ctx.strokeStyle = "#1a8a3a"; ctx.lineWidth = 1; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-7 * s, -9 * s + i * 5 * s); ctx.lineTo(7 * s, -9 * s + i * 5 * s); ctx.stroke(); } ctx.restore(); };
  reg("sarmiento-junin", {
    T: 4.6, ring: "220,255,230", halo: "rgba(26,138,58,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), agua = h * 0.66, lx = w * 0.7, ly = h * 0.82;
      fundo(() => { sky(ctx, w, h, TARDE); pampa(ctx, w, h, agua - 4 * s, "#6a8a3a"); });
      waves(ctx, t, w, h, agua / h, 1.2, "#5a7a9a", 0.3); shimmer(ctx, t, w, h, agua / h + 0.01, 0.78, "rgba(255,210,170,A)", 40); pampa(ctx, w, h, h * 0.78, "#4a6a2a");
      const abre = ease.out(span(t, 0.1, 0.9)); ctx.fillStyle = "#1a5a2a"; pinta(ctx, "#f8f4ec", [[lx, ly], [lx - 40 * s, ly - 6 * s - abre * 10 * s], [lx - 40 * s, ly - 34 * s - abre * 10 * s], [lx, ly - 28 * s]]); pinta(ctx, "#f2ece0", [[lx, ly], [lx + 40 * s, ly - 6 * s - abre * 10 * s], [lx + 40 * s, ly - 34 * s - abre * 10 * s], [lx, ly - 28 * s]]);
      const voa = span(t, 0.8, 1.4), px = lx + voa * 30 * s, py = ly - 30 * s - voa * 60 * s;
      if (t > 0.7 && t < 1.5) pagina(ctx, px, py, s, voa * 2);
      viagem(ctx, t, L, s, px, py, 1.4, 4.5, (x, y, z, k) => pagina(ctx, x, y, z, 2 + k * 4), "rgba(26,138,58,A)");
    },
  });

  /* Tigre — os canais do delta do Paraná, com os clubes de remo e as casas sobre palafitas; o barco a remo desliza e a luz da proa vai até o escudo */
  reg("tigre", {
    T: 4.6, ring: "220,230,255", halo: "rgba(10,42,138,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), agua = h * 0.7;
      fundo(() => { sky(ctx, w, h, [[0, "#2a4a8a"], [0.6, "#c0b0a0"], [1, "#f4dcb0"]]); for (let i = 0; i < 4; i++) { const x = w * 0.44 + i * 80 * s; ctx.fillStyle = ["#e8d8b0", "#c8e0d0", "#f0c8b0", "#d0d8e8"][i]; ctx.fillRect(x, agua - 60 * s, 60 * s, 46 * s); pinta(ctx, "#8a3a2a", [[x - 4 * s, agua - 60 * s], [x + 30 * s, agua - 80 * s], [x + 64 * s, agua - 60 * s]]); ctx.fillStyle = "#4a3a2a"; for (const dx of [6, 50]) ctx.fillRect(x + dx * s, agua - 14 * s, 4 * s, 20 * s); } for (let i = 0; i < 10; i++) { ctx.fillStyle = "#2a4a2a"; ctx.beginPath(); ctx.arc(w * (0.38 + i * 0.07), agua - 70 * s, 26 * s, 0, TAU); ctx.fill(); } });
      waves(ctx, t, w, h, agua / h, 1.2, "#6a5a3a", 0.3); shimmer(ctx, t, w, h, agua / h + 0.01, 0.97, "rgba(255,220,170,A)", 40);
      const bx = lerp(w * 0.4, w * 0.7, ease.out(span(t, 0, 1.6))), by = h * 0.84, rema = Math.sin(t * 6) * 0.5;
      pinta(ctx, "#c8a070", [[bx - 40 * s, by - 4 * s], [bx + 44 * s, by - 6 * s], [bx + 30 * s, by + 6 * s], [bx - 30 * s, by + 6 * s]]); ctx.strokeStyle = "#e8e0d0"; ctx.lineWidth = 2 * s; for (const l of [-1, 1]) { ctx.beginPath(); ctx.moveTo(bx, by - 4 * s); ctx.lineTo(bx + Math.cos(rema) * 40 * s * l, by + 10 * s); ctx.stroke(); }
      viagem(ctx, t, L, s, bx + 40 * s, by - 8 * s, 1.6, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(226,0,26,A)"), "rgba(10,42,138,A)");
    },
  });

  /* Platense — o Calamar: o apelido nasceu de um jogo debaixo de chuva forte, em que os jogadores pareciam lulas na lama; a lula sobe do rio da Prata até o escudo */
  const lula = (ctx, x, y, s, t) => { ctx.fillStyle = "#e8c8c0"; ctx.beginPath(); ctx.moveTo(x, y - 24 * s); ctx.quadraticCurveTo(x + 12 * s, y - 10 * s, x + 9 * s, y + 4 * s); ctx.lineTo(x - 9 * s, y + 4 * s); ctx.quadraticCurveTo(x - 12 * s, y - 10 * s, x, y - 24 * s); ctx.fill(); ctx.strokeStyle = "#e8c8c0"; ctx.lineWidth = 2.4 * s; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x - 7 * s + i * 2.8 * s, y + 4 * s); ctx.quadraticCurveTo(x - 9 * s + i * 3.6 * s + Math.sin(t * 6 + i) * 4 * s, y + 14 * s, x - 10 * s + i * 4 * s, y + 24 * s); ctx.stroke(); } ctx.fillStyle = "#5a3a1a"; ctx.beginPath(); ctx.arc(x - 3 * s, y - 4 * s, 1.6 * s, 0, TAU); ctx.arc(x + 3 * s, y - 4 * s, 1.6 * s, 0, TAU); ctx.fill(); };
  reg("platense", {
    T: 4.6, ring: "245,235,225", halo: "rgba(90,58,26,A)",
    init: () => ({ c: particles(1951, 90) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), agua = h * 0.5;
      fundo(() => { sky(ctx, w, h, [[0, "#3a4a5a"], [0.5, "#8a9aa8"], [0.5, "#6a5a40"], [1, "#3a2a1a"]]); });
      for (const p of d.c) { const q = ((t * 0.8 * p.v + p.y) % 1 + 1) % 1; ctx.strokeStyle = "rgba(200,210,230,.5)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(w * (0.38 + p.x * 0.62), q * agua); ctx.lineTo(w * (0.38 + p.x * 0.62) - 4, q * agua + 10); ctx.stroke(); }
      const sobe = ease.out(span(t, 0, 1.4)), lx = w * 0.7, ly = lerp(h * 0.9, h * 0.42, sobe);
      if (t < 1.5) lula(ctx, lx, ly, s * 1.3, t);
      viagem(ctx, t, L, s, lx, ly, 1.4, 4.5, (x, y, z) => lula(ctx, x, y, z, t), "rgba(90,58,26,A)");
    },
  });

  /* Atlético Tucumán — o Decano: a Casa Histórica de Tucumán, onde a Argentina declarou a independência em 1816; a porta se abre e a luz vai até o escudo */
  reg("atletico-tucuman", {
    T: 4.6, ring: "220,240,255", halo: "rgba(108,192,232,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.7, base = h * 0.88;
      fundo(() => { sky(ctx, w, h, DIA); drawRidge(ctx, ridge(1961, 0.5, 0.16, 7), w, h, "#4a6a4a", m.x * -2); ctx.fillStyle = "#f2ead8"; ctx.fillRect(cx - 110 * s, base - 110 * s, 220 * s, 110 * s); ctx.fillStyle = "#e0d4bc"; for (const dx of [-60, -36, 36, 60]) ctx.fillRect(cx + dx * s - 6 * s, base - 110 * s, 12 * s, 110 * s); pinta(ctx, "#e8dcc4", [[cx - 70 * s, base - 110 * s], [cx, base - 140 * s], [cx + 70 * s, base - 110 * s]]); chao(ctx, w, h, base, "#b8a890"); });
      const abre = ease.out(span(t, 0.2, 1.1)), pw = 18 * s; glow(ctx, cx, base - 40 * s, 50 * s, "rgba(255,230,180,A)", abre);
      ctx.fillStyle = "rgba(255,230,180,.85)"; ctx.fillRect(cx - pw, base - 80 * s, pw * 2, 80 * s); ctx.fillStyle = "#6a4a2a"; ctx.fillRect(cx - pw, base - 80 * s, pw * (1 - abre * 0.85), 80 * s); ctx.fillRect(cx + pw - pw * (1 - abre * 0.85), base - 80 * s, pw * (1 - abre * 0.85), 80 * s);
      viagem(ctx, t, L, s, cx, base - 40 * s, 1.2, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(108,192,232,A)"), "rgba(108,192,232,A)");
    },
  });

  /* Central Córdoba — Santiago del Estero, a Mãe de Cidades e terra da chacarera: o bombo legüero bate e o som, que se ouve a uma légua, vai até o escudo */
  reg("central-cordoba", {
    T: 4.6, ring: "240,240,240", halo: "rgba(138,138,138,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), bx = w * 0.7, by = h * 0.66;
      fundo(() => { sky(ctx, w, h, TARDE); pampa(ctx, w, h, h * 0.8, "#a08a5a"); for (let i = 0; i < 4; i++) { const x = w * (0.44 + i * 0.16); ctx.fillStyle = "#3a4a2a"; ctx.fillRect(x - 3 * s, h * 0.8 - 60 * s, 6 * s, 60 * s); ctx.beginPath(); ctx.ellipse(x, h * 0.8 - 66 * s, 40 * s, 14 * s, 0, 0, TAU); ctx.fill(); } });
      const bate = Math.abs(Math.sin(t * 7)) * (1 - span(t, 1.2, 1.5));
      ctx.fillStyle = "#8a5a2a"; ctx.fillRect(bx - 34 * s, by - 30 * s, 68 * s, 60 * s); ctx.fillStyle = "#e8d8b0"; ctx.beginPath(); ctx.ellipse(bx, by - 30 * s, 34 * s, 10 * s, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = "#e8d8b0"; ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(bx - 34 * s + i * 13 * s, by - 26 * s); ctx.lineTo(bx - 28 * s + i * 13 * s, by + 28 * s); ctx.stroke(); }
      ctx.strokeStyle = "#5a3a1a"; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(bx + 50 * s, by - 70 * s + bate * 20 * s); ctx.lineTo(bx + 10 * s, by - 34 * s + bate * 4 * s); ctx.stroke();
      for (let i = 0; i < 3; i++) { const r = (((t * 0.9 + i * 0.33) % 1 + 1) % 1) * 140 * s; ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - r / (140 * s))})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx, by - 30 * s, r, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
      viagem(ctx, t, L, s, bx, by - 30 * s, 1.4, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(255,255,255,A)"), "rgba(138,138,138,A)");
    },
  });

  /* Deportivo Riestra — o Malevo do Bajo Flores: na rua de paralelepípedos, sob o poste, o tango toca e o chapéu do malevo voa até o escudo */
  const chapeuMalevo = (ctx, x, y, s, r = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = "#2a2a2a"; ctx.beginPath(); ctx.ellipse(0, 6 * s, 22 * s, 5 * s, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-12 * s, 6 * s); ctx.quadraticCurveTo(-12 * s, -14 * s, 0, -14 * s); ctx.quadraticCurveTo(12 * s, -14 * s, 12 * s, 6 * s); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillRect(-12 * s, 0, 24 * s, 3 * s); ctx.restore(); };
  reg("deportivo-riestra", {
    T: 4.6, ring: "240,240,240", halo: "rgba(255,255,255,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), rua = h * 0.84, px = w * 0.84;
      fundo(() => { sky(ctx, w, h, NOITE); bairro(ctx, w, h, rua, 1971, "#14141c", m.x * -4, "rgba(255,210,150,.5)"); chao(ctx, w, h, rua, "#2a2a30"); for (let x = 0; x < w; x += 16 * s) for (let y = rua; y < h; y += 10 * s) { ctx.strokeStyle = "rgba(255,255,255,.08)"; ctx.strokeRect(x + ((y / (10 * s)) % 2) * 8 * s, y, 16 * s, 10 * s); } ctx.fillStyle = "#3a3a40"; ctx.fillRect(px - 2 * s, rua - 150 * s, 4 * s, 150 * s); });
      glow(ctx, px, rua - 150 * s, 60 * s, "rgba(255,220,150,A)", 0.7);
      const joga = span(t, 0.5, 1.4), hx = w * 0.66 + joga * 20 * s, hy = rua - 70 * s - Math.sin(joga * Math.PI) * 60 * s;
      if (t < 1.5) chapeuMalevo(ctx, hx, hy, s, joga * 3);
      viagem(ctx, t, L, s, hx, hy, 1.4, 4.5, (x, y, z, k) => chapeuMalevo(ctx, x, y, z, 3 + k * 2), "rgba(255,255,255,A)");
    },
  });

  /* Aldosivi — o Tiburón: a barbatana do tubarão corta o mar diante dos lobos-marinhos de pedra da Rambla de Mar del Plata e salta até o escudo */
  reg("aldosivi", {
    T: 4.6, ring: "255,250,200", halo: "rgba(26,138,58,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), mar = h * 0.62;
      fundo(() => { sky(ctx, w, h, DIA); ctx.fillStyle = "#c8b898"; ctx.fillRect(w * 0.42, mar - 30 * s, w * 0.58, 30 * s); for (const x of [w * 0.5, w * 0.9]) { pinta(ctx, "#8a8070", [[x - 20 * s, mar - 30 * s], [x - 10 * s, mar - 70 * s], [x + 4 * s, mar - 76 * s], [x + 8 * s, mar - 60 * s], [x + 20 * s, mar - 30 * s]]); } });
      waves(ctx, t, w, h, mar / h, 2.4, "#2a6a9a", 0.7); shimmer(ctx, t, w, h, mar / h + 0.01, 0.97, "rgba(255,255,255,A)", 60);
      const k = span(t, 0, 1.5), fx = lerp(w * 0.44, w * 0.7, k), fy = h * 0.8 - span(t, 1.1, 1.5) * 40 * s;
      const barbatana = (x, y, z) => pinta(ctx, "#5a6a7a", [[x - 14 * z, y], [x + 4 * z, y - 26 * z], [x + 14 * z, y]]);
      if (t < 1.6) barbatana(fx, fy, s * 1.2);
      viagem(ctx, t, L, s, fx, fy - 10 * s, 1.5, 4.5, (x, y, z) => barbatana(x, y + 10 * z, z), "rgba(26,138,58,A)");
    },
  });

  /* Estudiantes de Río Cuarto — o trigal dourado do sul de Córdoba balança ao vento; uma espiga se solta e voa até o escudo celeste */
  const espiga = (ctx, x, y, s, r = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.strokeStyle = "#c8a24a"; ctx.lineWidth = 1.6 * s; ctx.beginPath(); ctx.moveTo(0, 14 * s); ctx.lineTo(0, -14 * s); ctx.stroke(); ctx.fillStyle = "#e0b84a"; for (let i = 0; i < 5; i++) for (const l of [-1, 1]) { ctx.beginPath(); ctx.ellipse(l * 3 * s, -12 * s + i * 5 * s, 2.4 * s, 4 * s, l * 0.5, 0, TAU); ctx.fill(); } ctx.restore(); };
  reg("estudiantes-de-rio-cuarto", {
    T: 4.6, ring: "220,240,255", halo: "rgba(58,160,224,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), campo = h * 0.6;
      fundo(() => { sky(ctx, w, h, DIA); pampa(ctx, w, h, campo, "#d8b050"); });
      for (let i = 0; i < 40; i++) { const x = w * 0.38 + (i % 20) * 16 * s, y = campo + 30 * s + Math.floor(i / 20) * 50 * s; espiga(ctx, x, y, s * 0.9, Math.sin(t * 2 + i * 0.3) * 0.2); }
      const voa = span(t, 0.4, 1.4), ex = w * 0.7 + voa * 30 * s, ey = campo + 20 * s - voa * 90 * s;
      espiga(ctx, ex, ey, s * 1.3, voa * 2);
      viagem(ctx, t, L, s, ex, ey, 1.4, 4.5, (x, y, z, k) => espiga(ctx, x, y, z * 1.2, 2 + k * 3), "rgba(58,160,224,A)");
    },
  });

  /* Barracas Central — o Pasaje Lanín, a rua de Barracas cujas fachadas foram cobertas de mosaicos coloridos pelo artista Marino Santa María; um caco colorido voa até o escudo */
  reg("barracas-central", {
    T: 4.6, ring: "255,225,225", halo: "rgba(226,0,26,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.88, cores = ["#e2001a", "#1d6bb5", "#f6d300", "#1a8a3a", "#f58113"];
      fundo(() => { sky(ctx, w, h, DIA); const r = rand(1981); for (let i = 0; i < 5; i++) { const x = w * 0.4 + i * 64 * s, bh = (110 + (i % 2) * 20) * s; ctx.fillStyle = "#e8e0d0"; ctx.fillRect(x, base - bh, 60 * s, bh); for (let k = 0; k < 14; k++) { ctx.fillStyle = cores[Math.floor(r() * 5)]; pinta(ctx, ctx.fillStyle, [[x + r() * 60 * s, base - r() * bh], [x + r() * 60 * s, base - r() * bh], [x + r() * 60 * s, base - r() * bh]]); } } chao(ctx, w, h, base, "#8a8a8a"); });
      const sai = span(t, 0.4, 1.3), cx = w * 0.4 + 3 * 64 * s + 30 * s + sai * 20 * s, cy = base - 60 * s - sai * 60 * s;
      const caco = (x, y, z, r = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); pinta(ctx, "#e2001a", [[-10 * z, -6 * z], [8 * z, -10 * z], [10 * z, 8 * z], [-6 * z, 10 * z]]); ctx.restore(); };
      if (t < 1.4) caco(cx, cy, s, sai * 3);
      viagem(ctx, t, L, s, cx, cy, 1.3, 4.5, (x, y, z, k) => caco(x, y, z * 1.3, 3 + k * 4), "rgba(226,0,26,A)");
    },
  });
})();
