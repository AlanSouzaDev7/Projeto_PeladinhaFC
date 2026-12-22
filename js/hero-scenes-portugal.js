/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 0fb5bf4876 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — Portugal: cena de abertura de cada clube da Liga Portugal (cadastro e GOL! em js/clubes-portugal.js)
   Mesma linguagem dos outros países: céu em camadas, paralaxe, partículas e um personagem que viaja até formar o escudo,
   em cerca de 4,6 s. Desenhos próprios em canvas; com a foto da cidade, ela entra no lugar do fundo desenhado.
   ========================================================================== */
(() => {
  "use strict";
  const K = window.HERO_SCENES?.kit;
  if (!K?.pecas) return;
  const { clamp, lerp, span, ease, rand } = K;
  const { sky, glow, starfield, stars, waves, shimmer, sun, bird, particles, toCrest, ridge, drawRidge } = K.pecas;
  const mostra = (id) => window.IDENTIDADES_MAO?.portugal?.mostra(id) ?? true;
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
  const casario = (ctx, w, h, y0, seed, cores, dx = 0) => { const r = rand(seed); let x = w * 0.38 + dx; while (x < w + 20) { const bw = 24 + r() * 36, bh = h * (0.06 + r() * 0.12); ctx.fillStyle = cores[Math.floor(r() * cores.length)]; ctx.fillRect(x, y0 - bh, bw, bh + h); ctx.fillStyle = "#a04a2a"; ctx.beginPath(); ctx.moveTo(x - 2, y0 - bh); ctx.lineTo(x + bw / 2, y0 - bh - 10); ctx.lineTo(x + bw + 2, y0 - bh); ctx.fill(); x += bw + 1; } };
  const luz = (ctx, x, y, z, cor) => { glow(ctx, x, y, 30 * z, cor, 0.9); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 5 * z, 0, TAU); ctx.fill(); };
  const chao = (ctx, w, h, y, cor) => { ctx.fillStyle = cor; ctx.fillRect(0, y, w, h - y); };
  const pinta = (ctx, cor, pts) => { ctx.fillStyle = cor; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };
  const CASAS = ["#e8c890", "#d8a070", "#f2e4c8", "#c8d8e0", "#e0b0a0"];

  /* Porto — a Ribeira e a ponte Dom Luís I sobre o Douro; o dragão sobe do rio, cospe fogo e voa até o escudo */
  const dragao = (ctx, x, y, s, bate) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); const a = Math.sin(bate) * 10; ctx.fillStyle = "#1d4fb5"; ctx.beginPath(); ctx.ellipse(0, 0, 18, 8, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(-14, -26 - a); ctx.lineTo(6, -6); ctx.fill(); ctx.beginPath(); ctx.moveTo(14, -4); ctx.quadraticCurveTo(22, -14, 30, -10); ctx.lineTo(24, -2); ctx.fill(); ctx.strokeStyle = "#1d4fb5"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-16, 2); ctx.quadraticCurveTo(-30, 10, -34, 0); ctx.stroke(); ctx.restore(); };
  reg("porto", {
    T: 4.6, ring: "220,230,255", halo: "rgba(0,56,147,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), agua = h * 0.76;
      fundo(() => { sky(ctx, w, h, [[0, "#1a2a5a"], [0.55, "#c08a7a"], [1, "#f8d0a0"]]); casario(ctx, w, h, agua - 10 * s, 1301, CASAS, m.x * -4);
        ctx.strokeStyle = "#3a3a44"; ctx.lineWidth = 6 * s; ctx.beginPath(); ctx.moveTo(w * 0.44, agua - 120 * s); ctx.lineTo(w, agua - 120 * s); ctx.stroke(); ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(w * 0.5, agua); ctx.quadraticCurveTo(w * 0.74, agua - 220 * s, w * 0.98, agua); ctx.stroke(); }); // a ponte de ferro em arco
      waves(ctx, t, w, h, agua / h, 2, "#2a3a5a", 0.5); shimmer(ctx, t, w, h, agua / h + 0.01, 0.97, "rgba(255,200,150,A)", 60);
      const sobe = ease.out(span(t, 0, 1.4)), dx = w * 0.72, dy = lerp(h * 0.9, h * 0.44, sobe);
      if (t > 0.9 && t < 1.6) glow(ctx, dx + 36 * s, dy - 10 * s, 26 * s, "rgba(255,150,60,A)", span(t, 0.9, 1.2));
      if (t < 1.6) dragao(ctx, dx, dy, s * 1.6, t * 8);
      viagem(ctx, t, L, s, dx, dy, 1.5, 4.5, (x, y, z) => dragao(ctx, x, y, z * 1.3, t * 8), "rgba(0,56,147,A)");
    },
  });

  /* Benfica — a águia sobrevoa o Estádio da Luz em círculos antes do jogo e pousa no escudo */
  reg("benfica", {
    T: 4.6, ring: "255,225,225", halo: "rgba(226,0,26,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.7, cy = h * 0.8;
      fundo(() => { sky(ctx, w, h, [[0, "#0a1230"], [0.6, "#3a3a6a"], [1, "#a06a7a"]]);
        ctx.fillStyle = "#c8ccd4"; ctx.beginPath(); ctx.ellipse(cx, cy, 150 * s, 40 * s, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = "#e2001a"; ctx.fillRect(cx - 150 * s, cy - 6 * s, 300 * s, 10 * s);
        for (const dx of [-140, 140]) { ctx.fillStyle = "#ddd"; ctx.fillRect(cx + dx * s - 2, cy - 110 * s, 4, 110 * s); } });
      for (const dx of [-140, 140]) glow(ctx, cx + dx * s, cy - 110 * s, 50 * s, "rgba(255,255,230,A)", 0.7);
      const a = t * 2.4, r = lerp(160, 60, span(t, 0, 1.6)) * s, ax = cx + Math.cos(a) * r, ay = h * 0.4 + Math.sin(a) * r * 0.3;
      if (t < 1.7) bird(ctx, ax, ay, s * 2.4, t * 4, "#2a2018");
      viagem(ctx, t, L, s, ax, ay, 1.6, 4.5, (x, y, z) => bird(ctx, x, y, z * 2, t * 5, "#2a2018"), "rgba(226,0,26,A)");
    },
  });

  /* Sporting — o leão ruge diante do casario de Lisboa e do Tejo ao pôr do sol, e salta até o escudo */
  reg("sporting", {
    T: 4.6, ring: "220,255,235", halo: "rgba(0,128,87,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), lx = w * 0.72, ly = h * 0.56;
      fundo(() => { sky(ctx, w, h, [[0, "#1a2a4a"], [0.55, "#d08a5a"], [1, "#fbd0a0"]]); casario(ctx, w, h, h * 0.78, 1311, CASAS, m.x * -4); });
      waves(ctx, t, w, h, 0.8, 2, "#3a5a7a", 0.5); shimmer(ctx, t, w, h, 0.81, 0.97, "rgba(255,200,140,A)", 50);
      const ruge = span(t, 0.4, 1.0) * (1 - span(t, 1.2, 1.5));
      if (t < 1.5) K.pecas.lionHead(ctx, lx, ly, s * 1.1, ruge, "#b8862a", "#e8b04a");
      viagem(ctx, t, L, s, lx, ly, 1.4, 4.5, (x, y, z) => K.pecas.lionHead(ctx, x, y, z * 0.9, 0, "#b8862a", "#e8b04a"), "rgba(0,128,87,A)");
    },
  });

  /* Santa Clara — a lagoa das Sete Cidades, uma azul e outra verde, na cratera do vulcão; as hortênsias azuis florescem e uma vai até o escudo */
  const hortensia = (ctx, x, y, s) => { for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? "#6a8ae8" : "#8aa8f0"; ctx.beginPath(); ctx.arc(x + Math.cos(i * 0.7) * 8 * s * (i / 9), y + Math.sin(i * 0.7) * 8 * s * (i / 9), 5 * s, 0, TAU); ctx.fill(); } };
  reg("santa-clara", {
    T: 4.6, ring: "220,230,255", halo: "rgba(226,0,26,A)",
    init: () => ({ f: particles(1321, 30) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#3a6aa0"], [0.6, "#b0d0e8"], [1, "#f0f4f0"]]);
        pinta(ctx, "#3a7a3a", [[w * 0.36, h], [w * 0.4, h * 0.5], [w * 0.6, h * 0.42], [w * 0.9, h * 0.46], [w, h * 0.6], [w, h]]);
        ctx.fillStyle = "#2a6ab0"; ctx.beginPath(); ctx.ellipse(w * 0.6, h * 0.62, 70 * s, 22 * s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#2a8a5a"; ctx.beginPath(); ctx.ellipse(w * 0.8, h * 0.6, 70 * s, 22 * s, 0, 0, TAU); ctx.fill(); });
      const floresce = span(t, 0, 1.4);
      for (const p of d.f) if (p.x < floresce) hortensia(ctx, w * (0.4 + p.x * 0.6), h * (0.78 + p.y * 0.18), s * 0.8);
      const hx = w * 0.7, hy = h * 0.82;
      viagem(ctx, t, L, s, hx, hy, 1.4, 4.5, (x, y, z) => hortensia(ctx, x, y, z * 1.4), "rgba(106,138,232,A)");
    },
  });

  /* Gil Vicente — o galo de Barcelos, pintado à mão, canta na feira da cidade e voa até o escudo */
  reg("gil-vicente", {
    T: 4.6, ring: "255,225,225", halo: "rgba(226,0,26,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), gx = w * 0.72, gy = h * 0.66;
      fundo(() => { sky(ctx, w, h, [[0, "#2a4a8a"], [0.6, "#a0c0e0"], [1, "#fbecd0"]]); casario(ctx, w, h, h * 0.84, 1331, CASAS, m.x * -4); chao(ctx, w, h, h * 0.84, "#9a8a7a");
        for (let i = 0; i < 5; i++) { const x = w * (0.44 + i * 0.1); pinta(ctx, i % 2 ? "#e2001a" : "#f2f2f2", [[x - 20 * s, h * 0.84 - 40 * s], [x, h * 0.84 - 60 * s], [x + 20 * s, h * 0.84 - 40 * s]]); ctx.fillStyle = "#6a4a2a"; ctx.fillRect(x - 18 * s, h * 0.84 - 40 * s, 36 * s, 40 * s); } }); // as bancas da feira
      const canta = span(t, 0.4, 1.2) * (1 - span(t, 1.3, 1.5));
      if (t < 1.5) K.pecas.rooster(ctx, gx, gy, s * 1.1, canta, t, "#111", "#e2001a");
      viagem(ctx, t, L, s, gx, gy, 1.4, 4.5, (x, y, z) => K.pecas.rooster(ctx, x, y, z * 0.9, 0, t, "#111", "#e2001a"), "rgba(226,0,26,A)");
    },
  });

  /* Arouca — a ponte suspensa 516 Arouca atravessa o vale do rio Paiva; quem caminha nela acena e a luz do meio vai até o escudo */
  reg("arouca", {
    T: 4.6, ring: "255,250,200", halo: "rgba(246,211,0,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), x0 = w * 0.42, x1 = w * 0.98, y0 = h * 0.4;
      fundo(() => { sky(ctx, w, h, [[0, "#3a6aa0"], [0.6, "#b0d0e8"], [1, "#e8f0e0"]]);
        pinta(ctx, "#3a5a2a", [[x0 - 40 * s, h], [x0 - 40 * s, y0], [x0 + 20 * s, y0 + 10 * s], [w * 0.66, h]]); pinta(ctx, "#2f4f22", [[x1 + 20 * s, h], [x1 + 20 * s, y0], [x1 - 30 * s, y0 + 10 * s], [w * 0.74, h]]); });
      waves(ctx, t, w, h, 0.92, 1.2, "#3a7a9a", 0.6);
      const meio = (x0 + x1) / 2, flecha = 50 * s;
      ctx.strokeStyle = "#8a8a8a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(meio, y0 + flecha * 2, x1, y0); ctx.stroke();
      ctx.lineWidth = 4 * s; ctx.strokeStyle = "#6a6a6a"; ctx.beginPath(); ctx.moveTo(x0, y0 + 6 * s); ctx.quadraticCurveTo(meio, y0 + flecha * 2 + 6 * s, x1, y0 + 6 * s); ctx.stroke();
      const k = span(t, 0, 1.4), px = lerp(x0, meio, k), py = y0 + 6 * s + flecha * 2 * (1 - ((px - meio) / (x1 - meio)) ** 2) * 0.5 - 10 * s;
      ctx.fillStyle = "#f6d300"; ctx.fillRect(px - 3 * s, py - 10 * s, 6 * s, 10 * s); ctx.beginPath(); ctx.arc(px, py - 13 * s, 3 * s, 0, TAU); ctx.fill();
      viagem(ctx, t, L, s, px, py - 12 * s, 1.4, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(246,211,0,A)"), "rgba(10,58,138,A)");
    },
  });

  /* Braga — a escadaria em zigue-zague do Bom Jesus do Monte; uma luz sobe degrau por degrau até a igreja e de lá ao escudo */
  reg("braga", {
    T: 4.6, ring: "255,225,225", halo: "rgba(226,0,26,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.72, base = h * 0.92, topo = h * 0.3;
      fundo(() => { sky(ctx, w, h, [[0, "#1a2a4a"], [0.6, "#90a8c0"], [1, "#e8e0d0"]]); pinta(ctx, "#2f5a2a", [[w * 0.36, h], [cx - 120 * s, topo], [cx + 120 * s, topo], [w, h]]);
        ctx.fillStyle = "#f2ead8"; ctx.fillRect(cx - 40 * s, topo - 40 * s, 80 * s, 40 * s); for (const dx of [-30, 30]) { ctx.fillRect(cx + dx * s - 8 * s, topo - 80 * s, 16 * s, 40 * s); } });
      ctx.strokeStyle = "#e8e0d0"; ctx.lineWidth = 6 * s; ctx.beginPath(); const n = 8, pts = [];
      for (let i = 0; i <= n; i++) { const x = cx + (i % 2 ? 50 : -50) * s, y = lerp(base, topo, i / n); pts.push([x, y]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
      const k = span(t, 0, 1.6) * n, i = Math.min(n - 1, Math.floor(k)), f = k - i, lx = lerp(pts[i][0], pts[i + 1][0], f), ly = lerp(pts[i][1], pts[i + 1][1], f);
      if (t < 1.7) luz(ctx, lx, ly, s, "rgba(255,230,180,A)");
      viagem(ctx, t, L, s, lx, ly, 1.6, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(226,0,26,A)"), "rgba(226,0,26,A)");
    },
  });

  /* Académico de Viseu — a estátua de Viriato, o guerreiro lusitano, diante da Sé; ele ergue a lança e a ponta dela brilha até o escudo */
  reg("academico-de-viseu", {
    T: 4.6, ring: "255,240,200", halo: "rgba(200,162,74,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), vx = w * 0.7, base = h * 0.86;
      fundo(() => { sky(ctx, w, h, [[0, "#1a1a2a"], [0.6, "#6a6a80"], [1, "#d8c8b0"]]); ctx.fillStyle = "#8a8070"; ctx.fillRect(w * 0.78, base - 170 * s, 90 * s, 170 * s); ctx.fillRect(w * 0.78, base - 210 * s, 26 * s, 40 * s); ctx.fillRect(w * 0.78 + 64 * s, base - 210 * s, 26 * s, 40 * s); chao(ctx, w, h, base, "#5a5048"); }); // a Sé de duas torres
      ctx.fillStyle = "#5a5a5a"; ctx.fillRect(vx - 30 * s, base - 50 * s, 60 * s, 50 * s); // o pedestal
      ctx.fillStyle = "#3a4a3a"; ctx.fillRect(vx - 10 * s, base - 120 * s, 20 * s, 70 * s); ctx.beginPath(); ctx.arc(vx, base - 128 * s, 9 * s, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(vx - 16 * s, base - 90 * s, 14 * s, 0, TAU); ctx.fill();
      const ergue = ease.out(span(t, 0.2, 1.1)), ang = lerp(0.6, -0.2, ergue), px = vx + 10 * s + Math.sin(ang) * 80 * s, py = base - 110 * s - Math.cos(ang) * 80 * s;
      ctx.strokeStyle = "#3a4a3a"; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(vx + 10 * s, base - 100 * s); ctx.lineTo(px, py); ctx.stroke();
      glow(ctx, px, py, 24 * s, "rgba(255,220,150,A)", ergue);
      viagem(ctx, t, L, s, px, py, 1.2, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(200,162,74,A)"), "rgba(200,162,74,A)");
    },
  });

  /* Alverca — a lezíria do Ribatejo: o campino a cavalo conduz o gado à beira do Tejo e atira o barrete verde até o escudo */
  const barrete = (ctx, x, y, s) => { pinta(ctx, "#1a7a3a", [[x - 12 * s, y + 8 * s], [x - 10 * s, y - 6 * s], [x + 6 * s, y - 12 * s], [x + 14 * s, y - 4 * s], [x + 4 * s, y], [x - 2 * s, y + 8 * s]]); ctx.fillStyle = "#e2001a"; ctx.fillRect(x - 13 * s, y + 6 * s, 16 * s, 3 * s); ctx.beginPath(); ctx.arc(x + 14 * s, y - 2 * s, 3 * s, 0, TAU); ctx.fill(); };
  reg("alverca", {
    T: 4.6, ring: "220,230,255", halo: "rgba(10,58,138,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.82;
      fundo(() => { sky(ctx, w, h, [[0, "#3a5a9a"], [0.6, "#b0c8e0"], [1, "#f6e8c8"]]); chao(ctx, w, h, base, "#8aa04a"); ctx.fillStyle = "#5a8aa0"; ctx.fillRect(0, base - 8 * s, w, 8 * s); });
      for (let i = 0; i < 4; i++) K.pecas.bull(ctx, w * (0.5 + i * 0.1) + Math.sin(t * 2 + i) * 4 * s, base + 16 * s, s * 0.45, t * 3 + i, false, "#2a2018");
      const cx = lerp(w * 0.44, w * 0.68, span(t, 0, 1.4)), cy = base - 6 * s;
      ctx.fillStyle = "#6a4a2a"; ctx.beginPath(); ctx.ellipse(cx, cy, 22 * s, 10 * s, 0, 0, TAU); ctx.fill(); ctx.fillRect(cx + 14 * s, cy - 22 * s, 8 * s, 16 * s); ctx.fillStyle = "#f2f2f2"; ctx.fillRect(cx - 4 * s, cy - 30 * s, 8 * s, 18 * s); ctx.fillStyle = "#e2001a"; ctx.fillRect(cx - 4 * s, cy - 22 * s, 8 * s, 4 * s);
      const joga = span(t, 1.0, 1.6), bx = cx, by = cy - 36 * s - joga * 30 * s;
      if (t < 1.7) barrete(ctx, bx, by, s);
      viagem(ctx, t, L, s, bx, by, 1.6, 4.5, (x, y, z) => barrete(ctx, x, y, z * 1.2), "rgba(26,122,58,A)");
    },
  });

  /* Famalicão — o tear da fábrica têxtil do vale do Ave trabalha e o fio desenrola do carretel até o escudo */
  reg("famalicao", {
    T: 4.6, ring: "220,230,255", halo: "rgba(10,42,90,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.7, cy = h * 0.56;
      fundo(() => { sky(ctx, w, h, [[0, "#141a2a"], [0.6, "#3a4a6a"], [1, "#8a8aa0"]]); ctx.fillStyle = "#3a3a44"; ctx.fillRect(w * 0.42, h * 0.3, w * 0.58, h); for (let i = 0; i < 6; i++) { pinta(ctx, "#2a2a34", [[w * 0.42 + i * 50 * s, h * 0.3], [w * 0.42 + i * 50 * s + 50 * s, h * 0.3], [w * 0.42 + i * 50 * s + 50 * s, h * 0.2]]); } });
      ctx.fillStyle = "#c8a24a"; ctx.fillRect(cx - 24 * s, cy - 40 * s, 48 * s, 8 * s); ctx.fillRect(cx - 24 * s, cy + 32 * s, 48 * s, 8 * s); ctx.fillStyle = "#f2f2f2"; ctx.fillRect(cx - 18 * s, cy - 32 * s, 36 * s, 64 * s);
      ctx.strokeStyle = "#c8ccd8"; ctx.lineWidth = 1; for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(w * 0.44, h * 0.7 + i * 4 * s); ctx.lineTo(w * 0.62, h * 0.7 + i * 4 * s + Math.sin(t * 10 + i) * 2); ctx.stroke(); }
      const k = span(t, 0.3, 1.5), fx = lerp(cx + 18 * s, cx + 60 * s, k), fy = lerp(cy, cy - 80 * s, k);
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx + 18 * s, cy); ctx.quadraticCurveTo(cx + 50 * s, cy + 20 * s, fx, fy); ctx.stroke();
      viagem(ctx, t, L, s, fx, fy, 1.5, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(255,255,255,A)"), "rgba(10,42,90,A)");
    },
  });

  /* Nacional — o carro de cesto desce as ruas íngremes do Monte, no Funchal, guiado pelos carreiros, e voa até o escudo */
  const cesto = (ctx, x, y, s, r) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = "#c89a5a"; ctx.beginPath(); ctx.moveTo(-18 * s, 4 * s); ctx.quadraticCurveTo(-18 * s, -10 * s, -4 * s, -10 * s); ctx.lineTo(16 * s, -10 * s); ctx.lineTo(16 * s, 4 * s); ctx.fill(); ctx.strokeStyle = "#8a5a2a"; ctx.lineWidth = 1.4; for (let i = -12; i < 16; i += 6) { ctx.beginPath(); ctx.moveTo(i * s, -10 * s); ctx.lineTo(i * s, 4 * s); ctx.stroke(); } ctx.fillStyle = "#5a3a1a"; ctx.fillRect(-20 * s, 4 * s, 40 * s, 3 * s); ctx.restore(); };
  reg("nacional-da-madeira", {
    T: 4.6, ring: "240,240,240", halo: "rgba(200,162,74,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), x0 = w * 0.96, y0 = h * 0.3, x1 = w * 0.5, y1 = h * 0.86, ang = Math.atan2(y1 - y0, x1 - x0) + Math.PI;
      fundo(() => { sky(ctx, w, h, [[0, "#2a5aa0"], [0.6, "#a0c8e8"], [1, "#f0f0e8"]]); pinta(ctx, "#3a6a3a", [[w * 0.4, h], [w, h * 0.2], [w, h]]); ctx.strokeStyle = "#7a7a7a"; ctx.lineWidth = 16 * s; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); });
      const k = span(t, 0, 1.4) ** 2, cx = lerp(x0, x1 + 60 * s, k), cy = lerp(y0, y1 - 20 * s, k) - 8 * s;
      if (t < 1.5) cesto(ctx, cx, cy, s * 1.2, ang - Math.PI);
      viagem(ctx, t, L, s, cx, cy, 1.4, 4.5, (x, y, z) => cesto(ctx, x, y, z, 0), "rgba(200,162,74,A)");
    },
  });

  /* Moreirense — a torre da igreja de Moreira de Cónegos ao amanhecer; o sino toca, as ondas do som se espalham e a última vai até o escudo */
  reg("moreirense", {
    T: 4.6, ring: "220,255,230", halo: "rgba(26,122,58,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), tx = w * 0.72, base = h * 0.86;
      fundo(() => { sky(ctx, w, h, [[0, "#2a3a6a"], [0.6, "#e0a080"], [1, "#fbe0b0"]]); drawRidge(ctx, ridge(1341, 0.7, 0.1, 7), w, h, "#3a6a3a", m.x * -3);
        ctx.fillStyle = "#f2ead8"; ctx.fillRect(tx - 18 * s, base - 170 * s, 36 * s, 170 * s); pinta(ctx, "#f2ead8", [[tx - 20 * s, base - 170 * s], [tx, base - 200 * s], [tx + 20 * s, base - 170 * s]]); ctx.fillStyle = "#2a2a2a"; ctx.fillRect(tx - 10 * s, base - 150 * s, 20 * s, 24 * s); });
      const bal = Math.sin(t * 8) * 0.4 * (1 - span(t, 1.2, 1.6)); ctx.save(); ctx.translate(tx, base - 150 * s); ctx.rotate(bal); pinta(ctx, "#c8a24a", [[-8 * s, 20 * s], [-6 * s, 4 * s], [0, 0], [6 * s, 4 * s], [8 * s, 20 * s]]); ctx.restore();
      for (let i = 0; i < 4; i++) { const r = (((t * 0.8 + i * 0.25) % 1 + 1) % 1) * 120 * s; ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - r / (120 * s))})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(tx, base - 140 * s, r, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
      viagem(ctx, t, L, s, tx, base - 140 * s, 1.4, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(200,162,74,A)"), "rgba(26,122,58,A)");
    },
  });

  /* Estrela da Amadora — uma estrela cadente atravessa o céu sobre os prédios da Amadora e pousa no escudo */
  const estrela = (ctx, x, y, s) => { ctx.fillStyle = "#fff"; ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = (i % 2 ? 5 : 13) * s, a = -Math.PI / 2 + (i * Math.PI) / 5; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.fill(); glow(ctx, x, y, 26 * s, "rgba(255,240,200,A)", 0.8); };
  reg("estrela-da-amadora", {
    T: 4.6, ring: "255,240,240", halo: "rgba(226,0,26,A)",
    init: () => ({ st: starfield(1351, 110, 0.6) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#02040e"], [0.6, "#0e1a3a"], [1, "#2a2a4a"]]); stars(ctx, d.st, t, w, h, 0.7, m.x * -3); const r = rand(1353); for (let x = w * 0.38; x < w; x += 40 * s) { const bh = (40 + r() * 80) * s; ctx.fillStyle = "#0a0e1a"; ctx.fillRect(x, h * 0.9 - bh, 36 * s, bh + h); for (let y = h * 0.9 - bh + 6; y < h * 0.88; y += 10) if (r() > 0.6) { ctx.fillStyle = "rgba(255,210,140,.6)"; ctx.fillRect(x + 6 + r() * 20, y, 3, 4); } } });
      const k = ease.inOut(span(t, 0, 1.4)), ex = lerp(w * 1.02, w * 0.68, k), ey = lerp(h * 0.06, h * 0.36, k);
      ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + 80 * s, ey - 40 * s); ctx.stroke();
      if (t < 1.5) estrela(ctx, ex, ey, s);
      viagem(ctx, t, L, s, ex, ey, 1.4, 4.5, (x, y, z) => estrela(ctx, x, y, z), "rgba(226,0,26,A)");
    },
  });

  /* Vitória de Guimarães — o castelo onde nasceu Portugal; a espada de D. Afonso Henriques sobe da muralha e vai até o escudo */
  const espada = (ctx, x, y, s) => { pinta(ctx, "#e8e8ec", [[x, y - 24 * s], [x + 3 * s, y - 20 * s], [x + 3 * s, y + 6 * s], [x - 3 * s, y + 6 * s], [x - 3 * s, y - 20 * s]]); ctx.fillStyle = "#c8a24a"; ctx.fillRect(x - 12 * s, y + 6 * s, 24 * s, 4 * s); ctx.fillStyle = "#6a4a2a"; ctx.fillRect(x - 2 * s, y + 10 * s, 4 * s, 10 * s); };
  reg("vitoria-de-guimaraes", {
    T: 4.6, ring: "245,240,230", halo: "rgba(200,162,74,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.72, base = h * 0.62;
      fundo(() => { sky(ctx, w, h, [[0, "#1a2a4a"], [0.6, "#c0a080"], [1, "#f6dcb0"]]); pinta(ctx, "#4a5a3a", [[w * 0.36, h], [w * 0.5, base + 20 * s], [w, base], [w, h]]);
        ctx.fillStyle = "#8a8070"; ctx.fillRect(cx - 90 * s, base - 70 * s, 180 * s, 70 * s); for (let i = 0; i < 10; i++) ctx.fillRect(cx - 90 * s + i * 19 * s, base - 80 * s, 10 * s, 10 * s); ctx.fillRect(cx - 20 * s, base - 140 * s, 40 * s, 70 * s); for (let i = 0; i < 3; i++) ctx.fillRect(cx - 20 * s + i * 15 * s, base - 150 * s, 10 * s, 10 * s); });
      const sobe = ease.out(span(t, 0.2, 1.3)), ex = cx, ey = base - 150 * s - sobe * 40 * s;
      glow(ctx, ex, ey, 40 * s, "rgba(255,230,170,A)", sobe);
      if (t < 1.4) espada(ctx, ex, ey, s * 1.2);
      viagem(ctx, t, L, s, ex, ey, 1.3, 4.5, (x, y, z) => espada(ctx, x, y, z), "rgba(200,162,74,A)");
    },
  });

  /* Rio Ave — a nau quinhentista de Vila do Conde, réplica dos navios construídos nos estaleiros da cidade, sai pela foz do rio Ave e navega até o escudo */
  reg("rio-ave", {
    T: 4.6, ring: "220,255,230", halo: "rgba(26,122,58,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#2a4a8a"], [0.6, "#a0c0e0"], [1, "#f4e8d0"]]); casario(ctx, w, h, h * 0.7, 1361, CASAS, m.x * -4); });
      waves(ctx, t, w, h, 0.72, 2.4, "#2a5a7a", 0.6); shimmer(ctx, t, w, h, 0.73, 0.97, "rgba(255,255,255,A)", 60);
      const nx = lerp(w * 0.5, w * 0.72, ease.out(span(t, 0, 1.6))), ny = h * 0.78;
      if (t < 1.7) K.pecas.caravel(ctx, nx, ny, s * 1.3, Math.sin(t * 2) * 0.05);
      viagem(ctx, t, L, s, nx, ny - 30 * s, 1.6, 4.5, (x, y, z) => K.pecas.caravel(ctx, x, y + 30 * z, z, 0), "rgba(26,122,58,A)");
    },
  });

  /* Casa Pia — a Torre de Belém à beira do Tejo, perto de onde nasceu a Casa Pia; a luz da torre vai até o escudo */
  reg("casa-pia", {
    T: 4.6, ring: "245,240,230", halo: "rgba(200,162,74,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), tx = w * 0.72, agua = h * 0.78;
      fundo(() => { sky(ctx, w, h, [[0, "#2a3a6a"], [0.55, "#d09a7a"], [1, "#fbdcb0"]]);
        ctx.fillStyle = "#f2ead8"; ctx.fillRect(tx - 50 * s, agua - 60 * s, 100 * s, 60 * s); ctx.fillRect(tx - 24 * s, agua - 150 * s, 48 * s, 90 * s); for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(tx - 48 * s + i * 24 * s, agua - 62 * s, 5 * s, 0, TAU); ctx.fill(); } for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(tx - 20 * s + i * 20 * s, agua - 152 * s, 5 * s, 0, TAU); ctx.fill(); } ctx.fillStyle = "#8a7a6a"; ctx.fillRect(tx - 6 * s, agua - 120 * s, 12 * s, 18 * s); });
      waves(ctx, t, w, h, agua / h, 1.8, "#3a5a7a", 0.5); shimmer(ctx, t, w, h, agua / h + 0.01, 0.97, "rgba(255,210,160,A)", 50);
      const acende = span(t, 0.3, 1.2); glow(ctx, tx, agua - 140 * s, 40 * s, "rgba(255,220,160,A)", acende);
      viagem(ctx, t, L, s, tx, agua - 140 * s, 1.3, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(200,162,74,A)"), "rgba(200,162,74,A)");
    },
  });

  /* Marítimo — o anfiteatro do Funchal se ilumina à noite sobre a baía; a estrelícia, flor da Madeira, se abre e voa até o escudo */
  const estrelicia = (ctx, x, y, s) => { pinta(ctx, "#1a6a8a", [[x - 16 * s, y + 6 * s], [x + 14 * s, y + 2 * s], [x - 6 * s, y + 12 * s]]); pinta(ctx, "#f58113", [[x - 4 * s, y + 4 * s], [x + 6 * s, y - 18 * s], [x + 8 * s, y - 2 * s]]); pinta(ctx, "#f6a313", [[x + 2 * s, y + 4 * s], [x + 16 * s, y - 12 * s], [x + 12 * s, y + 4 * s]]); pinta(ctx, "#3a5ab0", [[x + 4 * s, y + 6 * s], [x + 20 * s, y - 2 * s], [x + 14 * s, y + 8 * s]]); };
  reg("maritimo", {
    T: 4.6, ring: "220,255,230", halo: "rgba(26,122,58,A)",
    init: () => ({ l: particles(1371, 140) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#02060e"], [0.6, "#0a1a2e"], [1, "#1a2a3a"]]); pinta(ctx, "#081008", [[w * 0.36, h * 0.76], [w * 0.6, h * 0.3], [w, h * 0.2], [w, h * 0.76]]); });
      const acende = span(t, 0, 1.2);
      for (const p of d.l) { const x = w * (0.42 + p.x * 0.58), y = lerp(h * 0.74, h * 0.3, p.y * (x - w * 0.36) / (w * 0.64)); if (p.x * 1.2 < acende) { ctx.fillStyle = "rgba(255,210,140,.9)"; ctx.fillRect(x, y, 2, 2); } }
      waves(ctx, t, w, h, 0.78, 1.6, "#0a1a2a", 0.5); shimmer(ctx, t, w, h, 0.79, 0.97, "rgba(255,200,130,A)", 60);
      const fx = w * 0.7, fy = h * 0.6 - span(t, 0.5, 1.4) * 30 * s;
      if (t < 1.5) estrelicia(ctx, fx, fy, s * 1.3);
      viagem(ctx, t, L, s, fx, fy, 1.4, 4.5, (x, y, z) => estrelicia(ctx, x, y, z * 1.2), "rgba(26,122,58,A)");
    },
  });

  /* Estoril — a praia e o casino da linha de Cascais ao sol; o guarda-sol amarelo e azul voa com a brisa até o escudo */
  const guardasol = (ctx, x, y, s, r = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? "#0a3a8a" : "#f6d300"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 22 * s, Math.PI + (i * Math.PI) / 6, Math.PI + ((i + 1) * Math.PI) / 6); ctx.fill(); } ctx.strokeStyle = "#f2f2f2"; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 26 * s); ctx.stroke(); ctx.restore(); };
  reg("estoril", {
    T: 4.6, ring: "255,250,200", halo: "rgba(246,211,0,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), areia = h * 0.8;
      fundo(() => { sky(ctx, w, h, [[0, "#2a6ab0"], [0.6, "#a0d0f0"], [1, "#fbf0d0"]]); sun(ctx, w * 0.9, h * 0.2, 24 * s, "#fffbe0", "rgba(255,230,150,A)"); casario(ctx, w, h, h * 0.62, 1381, ["#f2ead8", "#f8f0e0", "#e8d8c0"], m.x * -4); });
      waves(ctx, t, w, h, 0.64, 2.4, "#2a8ac8", 0.7); shimmer(ctx, t, w, h, 0.65, 0.78, "rgba(255,255,255,A)", 70);
      chao(ctx, w, h, areia, "#ecd8a8");
      for (let i = 0; i < 4; i++) guardasol(ctx, w * (0.46 + i * 0.12), areia - 6 * s, s * 0.7);
      const voa = span(t, 0.4, 1.4), gx = w * 0.7 + voa * 30 * s, gy = areia - 10 * s - voa * 80 * s;
      guardasol(ctx, gx, gy, s, voa * 1.4);
      viagem(ctx, t, L, s, gx, gy, 1.4, 4.5, (x, y, z, k) => guardasol(ctx, x, y, z * 0.9, 1.4 + k * 4), "rgba(246,211,0,A)");
    },
  });
})();
