/* © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* ==========================================================================
   Entre Linhas — Inglaterra: cena de abertura de cada clube (cadastro e GOL! em js/clubes-inglaterra.js)
   Mesma linguagem da Série A (js/hero-scenes-clubes.js): céu em camadas, paralaxe, partículas e um personagem que viaja
   até formar o escudo, em 4,5 a 4,8 s. Desenhos próprios em canvas, sem foto e sem copiar o escudo de ninguém.
   ========================================================================== */
(() => {
  "use strict";
  const K = window.HERO_SCENES?.kit;
  if (!K?.pecas) return;
  const { clamp, lerp, span, ease, rand } = K;
  const { sky, glow, starfield, stars, waves, shimmer, sun, bird, rooster, particles, raios, nevoa, toCrest, reg } = K.pecas;
  const TAU = Math.PI * 2, fim = (t, a = 4.6, b = 5.1) => 1 - span(t, a, b);
  const tam = (w, h) => Math.min(h / 330, w / 560); // a cena acompanha a faixa; só a chegada acompanha o escudo (L.cs)
  const bloco = (ctx, x, y, w, h, cor) => { ctx.fillStyle = cor; ctx.fillRect(x, y, w, h); };
  const mistura = (k) => (a, b) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(",")})`;
  function janelas(ctx, x, y, w, h, seed, cor, passo = 12) {
    const r = rand(seed); ctx.fillStyle = cor;
    for (let yy = y + 8; yy < y + h - 6; yy += passo + 3) for (let xx = x + 6; xx < x + w - 6; xx += passo) if (r() > 0.45) ctx.fillRect(xx, yy, 3.4, 5);
  }

  /* ======================================================================
     Arsenal — a noite em Woolwich: o canhão do antigo arsenal real acende o pavio e dispara a bola que vira o escudo
     ====================================================================== */
  function canhao(ctx, x, y, s, recuo, ang) {
    ctx.save(); ctx.translate(x - recuo * 26 * s, y); ctx.scale(s, s);
    ctx.save(); ctx.rotate(ang); // cano, com os anéis de reforço
    const ferro = ctx.createLinearGradient(0, -13, 0, 13); ferro.addColorStop(0, "#b08a6a"); ferro.addColorStop(0.35, "#5c4434"); ferro.addColorStop(1, "#1d1410");
    ctx.fillStyle = ferro; ctx.beginPath(); ctx.moveTo(-40, -13); ctx.lineTo(62, -9); ctx.lineTo(62, 9); ctx.lineTo(-40, 13); ctx.quadraticCurveTo(-52, 0, -40, -13); ctx.fill();
    ctx.fillStyle = "#c9a24a"; ctx.fillRect(56, -12, 9, 24); ctx.fillRect(8, -12, 6, 24); ctx.fillRect(-26, -14, 6, 28); ctx.beginPath(); ctx.arc(-52, 0, 5, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "#8a4a22"; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-4, 8); ctx.lineTo(-74, 34); ctx.stroke(); // carreta
    ctx.save(); ctx.translate(0, 16); ctx.rotate(-recuo * 1.4); // roda de raios
    ctx.strokeStyle = "#b5692f"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); ctx.stroke(); ctx.lineWidth = 3.4;
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 23, Math.sin(a) * 23); ctx.stroke(); }
    ctx.fillStyle = "#c9a24a"; ctx.beginPath(); ctx.arc(0, 0, 5, 0, TAU); ctx.fill();
    ctx.restore(); ctx.restore();
  }
  reg("arsenal", {
    T: 4.6, ring: "255,220,190", halo: "rgba(255,70,40,A)",
    init: () => ({ st: starfield(211, 90, 0.45), br: particles(213, 80) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), clarao = span(t, 1.5, 1.75) * (1 - span(t, 1.75, 3));
      fundo(() => {
        sky(ctx, w, h, [[0, "#0b0306"], [0.55, "#3a0509"], [1, "#8a1010"]]); stars(ctx, d.st, t, w, h, 0.5, m.x * -4);
        const r = rand(5); let x = -20 + m.x * -8, i = 0; // oficinas de tijolo à beira do Tâmisa
        while (x < w + 20) {
          const bw = 70 + r() * 70, bh = h * (0.16 + r() * 0.12), y = h * 0.7 - bh;
          bloco(ctx, x, y, bw, bh + 6, "#1a0507"); ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + bw / 2, y - 20); ctx.lineTo(x + bw + 4, y); ctx.fill();
          janelas(ctx, x, y, bw, bh, 20 + i++, "rgba(255,180,90,.5)", 14); x += bw + 10;
        }
      });
      waves(ctx, t, w, h, 0.7, 3, "#240407", 0.8); shimmer(ctx, t, w, h, 0.72, 0.9, "rgba(255,130,70,A)", 60);
      const cx = w * 0.42, cy = h * 0.7 - 20 * s, ang = -0.5, bx = cx + Math.cos(ang) * 64 * s, by = cy + Math.sin(ang) * 64 * s;
      if (t < 1.5) { // o pavio queima
        const p = span(t, 0.3, 1.5), fx = cx - Math.cos(ang) * (70 - p * 24) * s, fy = cy - Math.sin(ang) * (70 - p * 24) * s - 12 * s;
        glow(ctx, fx, fy, 34 * s, "rgba(255,210,90,A)", 0.9); ctx.fillStyle = "#ffe9a8";
        for (let i = 0; i < 6; i++) { const a = t * 20 + i * 1.1; ctx.fillRect(fx + Math.cos(a) * 9 * s, fy + Math.sin(a) * 9 * s, 2.4, 2.4); }
      }
      canhao(ctx, cx, cy, s, clarao, ang);
      if (clarao > 0.01) {
        glow(ctx, bx, by, 190 * s, "rgba(255,190,90,A)", clarao);
        // a fumaça sai da boca do cano em tufos que crescem e se desfazem
        for (let i = 0; i < 16; i++) { const q = span(t, 1.5 + (i % 5) * 0.06, 3.1), a = ang + Math.sin(i * 2.4) * 0.55, dd = (10 + (i % 6) * 15 + q * (30 + (i % 4) * 22)) * s; ctx.fillStyle = `rgba(240,222,210,${0.2 * (1 - q)})`; ctx.beginPath(); ctx.arc(bx + Math.cos(a) * dd, by + Math.sin(a) * dd - q * 26 * s, (9 + (i % 3) * 5 + q * 24) * s, 0, TAU); ctx.fill(); }
      }
      for (const p of d.br) { const q = (t * 0.18 * p.v + p.y) % 1; ctx.fillStyle = `rgba(255,${90 + p.s * 70},50,${0.5 * (1 - q) * span(t, 1.5, 2.2)})`; ctx.fillRect(p.x * w, h * (1 - q), 2, 2); }
      const k = ease.inOut(span(t, 1.55, 4.5));
      if (k > 0) { // a bala em brasa, com o rastro
        ctx.globalAlpha = fim(t, 4.5, 4.9);
        for (let i = 14; i > 0; i--) { const [x, y] = toCrest(clamp(k - i * 0.014), bx, by, L, 0.75); ctx.fillStyle = `rgba(255,${200 - i * 11},${90 - i * 5},${0.4 * (1 - i / 15)})`; ctx.beginPath(); ctx.arc(x, y, (13 - i * 0.6) * s * (1 + k * 0.5), 0, TAU); ctx.fill(); }
        const [x, y] = toCrest(k, bx, by, L, 0.75); glow(ctx, x, y, 60 * s, "rgba(255,170,80,A)", 0.7);
        ctx.fillStyle = "#1b0c08"; ctx.beginPath(); ctx.arc(x, y, 12 * s * (1 + k * 0.6), 0, TAU); ctx.fill(); ctx.strokeStyle = "#ff8a3c"; ctx.lineWidth = 2; ctx.stroke();
        ctx.globalAlpha = 1;
      }
    },
  });

  /* ======================================================================
     Liverpool — o cais do Mersey sob a tempestade; as faixas se erguem, o céu fica dourado e o biguá levanta voo
     ====================================================================== */
  reg("liverpool", {
    T: 4.8, ring: "255,236,150", halo: "rgba(255,210,90,A)",
    init: () => ({ ch: particles(221, 150), fx: Array.from({ length: 26 }, (_, i) => ({ i, x: i / 25, p: i * 0.7, y: (i % 3) * 0.02 })) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const ouro = ease.inOut(span(t, 1.4, 3.6)), mix = mistura(ouro), s = tam(w, h);
      fundo(() => {
        sky(ctx, w, h, [[0, mix([14, 16, 26], [120, 20, 30])], [0.55, mix([40, 42, 58], [226, 110, 50])], [0.78, mix([62, 62, 76], [255, 205, 96])], [1, mix([30, 32, 44], [150, 40, 30])]]);
        if (ouro > 0.02) sun(ctx, w * 0.6, h * lerp(0.72, 0.5, ouro), 30 * s, `rgba(255,246,206,${ouro})`, "rgba(255,200,90,A)");
        // o cais: um prédio de duas torres com relógio e cúpulas, e os armazéns
        const bx = w * 0.38 + m.x * -8, c = mix([10, 10, 16], [58, 12, 16]);
        bloco(ctx, bx, h * 0.44, 120 * s, h * 0.28, c);
        for (const dx of [4, 84]) {
          bloco(ctx, bx + dx * s, h * 0.44 - 70 * s, 32 * s, 74 * s, c); bloco(ctx, bx + (dx + 7) * s, h * 0.44 - 96 * s, 18 * s, 28 * s, c);
          ctx.beginPath(); ctx.arc(bx + (dx + 16) * s, h * 0.44 - 96 * s, 9 * s, Math.PI, 0); ctx.fill();
          ctx.fillStyle = "rgba(255,235,180,.85)"; ctx.beginPath(); ctx.arc(bx + (dx + 16) * s, h * 0.44 - 46 * s, 7 * s, 0, TAU); ctx.fill();
        }
        janelas(ctx, bx, h * 0.44, 120 * s, h * 0.26, 8, "rgba(255,215,130,.55)", 13);
        bloco(ctx, bx + 128 * s, h * 0.56, 110 * s, h * 0.16, c); bloco(ctx, bx - 150 * s, h * 0.58, 142 * s, h * 0.14, c); janelas(ctx, bx - 150 * s, h * 0.58, 142 * s, h * 0.12, 9, "rgba(255,215,130,.4)", 15);
      });
      waves(ctx, t, w, h, 0.7, 4 + 4 * (1 - ouro), ouro > 0.5 ? "#7a1a20" : "#1a1c2a", 1.1); shimmer(ctx, t, w, h, 0.72, 0.84, "rgba(255,214,120,A)", Math.round(70 * ouro));
      const chuva = 1 - span(t, 1.6, 3);
      if (chuva > 0) { ctx.strokeStyle = `rgba(190,205,235,${0.32 * chuva})`; ctx.lineWidth = 1.2; ctx.beginPath(); for (const p of d.ch) { const y = ((p.y + t * (1 + p.v)) % 1) * h, x = (((p.x * 1.2 - t * 0.06) % 1.2 + 1.2) % 1.2 - 0.1) * w; ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 18); } ctx.stroke(); }
      const sobe = ease.out(span(t, 0.5, 2.2)), vao = w / 25; // faixas da torcida erguidas na margem
      ctx.lineCap = "round"; ctx.lineWidth = 11 * s;
      for (const f of d.fx) { const x = f.x * w, y = h * (1 - 0.19 * sobe + f.y) + Math.sin(t * 2.2 + f.p) * 5; ctx.strokeStyle = f.i % 4 === 1 ? "#f6eb61" : f.i % 2 ? "#fff" : "#c8102e"; ctx.beginPath(); ctx.moveTo(x - vao * 0.6, y); ctx.quadraticCurveTo(x, y + 12 * s + Math.sin(t * 3 + f.p) * 4, x + vao * 0.6, y - 2); ctx.stroke(); }
      const k = ease.inOut(span(t, 2, 4.7)), [x, y] = toCrest(k, w * 0.38 + 20 * s, h * 0.44 - 112 * s, L, 0.35);
      ctx.globalAlpha = fim(t); if (k > 0) glow(ctx, x, y, 70 * s * k + 1, "rgba(255,220,120,A)", 0.5 * k);
      bird(ctx, x, y, lerp(0.7 * s, L.cs / 62, k), t * 7, ouro > 0.4 ? "#3a0408" : "#0a0a10", 0.25 * (1 - k), 4); ctx.globalAlpha = 1;
    },
  });

  /* ======================================================================
     Manchester City — chove em Manchester; a nuvem abre, a lua azul sobe sobre o canal e as abelhas operárias voam até ela
     ====================================================================== */
  function abelha(ctx, x, y, s, bate, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    const a = 0.5 + 0.5 * Math.abs(Math.sin(bate));
    ctx.fillStyle = "rgba(230,244,255,.75)"; for (const l of [-1, 1]) { ctx.beginPath(); ctx.ellipse(l * 7, -6, 8 * a + 2, 4.5, l * -0.6, 0, TAU); ctx.fill(); }
    ctx.fillStyle = "#ffc629"; ctx.beginPath(); ctx.ellipse(0, 3, 5, 8.5, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#14203f"; ctx.lineWidth = 2; for (const yy of [0, 4, 8]) { ctx.beginPath(); ctx.moveTo(-4.4, yy); ctx.lineTo(4.4, yy); ctx.stroke(); }
    ctx.fillStyle = "#14203f"; ctx.beginPath(); ctx.arc(0, -6.5, 3.6, 0, TAU); ctx.fill();
    ctx.restore();
  }
  reg("manchester-city", {
    T: 4.7, ring: "210,235,255", halo: "rgba(120,190,240,A)",
    init: () => ({ ch: particles(231, 170), st: starfield(233, 110, 0.55), ab: Array.from({ length: 22 }, (_, i) => ({ a: (i / 22) * TAU, r: 0.75 + (i % 4) * 0.14, at: (i % 7) * 0.07, p: i * 1.3, x: (i * 0.37) % 1 })) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const abre = ease.inOut(span(t, 0.8, 2.6)), s = tam(w, h), k = ease.inOut(span(t, 1.6, 4.5));
      const lx = lerp(w * 0.5, L.cx, k), ly = lerp(h * 0.84, L.cy, k) - Math.sin(k * Math.PI) * h * 0.06, lr = lerp(h * 0.25, L.cs * 0.6, ease.inOut(span(t, 3.1, 4.6)));
      fundo(() => { sky(ctx, w, h, [[0, "#050a1c"], [0.6, mistura(abre)([26, 34, 56], [24, 60, 112])], [1, "#12203f"]]); stars(ctx, d.st, t, w, h, 0.8 * abre, m.x * -5); });
      glow(ctx, lx, ly, lr * 2.6, "rgba(120,190,245,A)", 0.55 * abre);
      ctx.globalAlpha = abre * fim(t, 4.5, 5); // a lua
      const g = ctx.createRadialGradient(lx - lr * 0.3, ly - lr * 0.3, lr * 0.1, lx, ly, lr); g.addColorStop(0, "#e4f3ff"); g.addColorStop(0.6, "#9ccbee"); g.addColorStop(1, "#5d9fd6");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, lr, 0, TAU); ctx.fill();
      ctx.fillStyle = "rgba(60,120,175,.28)"; for (const [a, b, r] of [[-0.3, 0.15, 0.2], [0.28, -0.28, 0.15], [0.12, 0.42, 0.12], [-0.45, -0.3, 0.1]]) { ctx.beginPath(); ctx.arc(lx + a * lr, ly + b * lr, r * lr, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
      // cidade das fiações: telhados em serra e chaminés apagadas; no canal, uma barcaça
      const bx = m.x * -10; ctx.fillStyle = "#070d1f";
      for (let x = -20; x < w + 40; x += 46 * s) { ctx.beginPath(); ctx.moveTo(x + bx, h * 0.72); ctx.lineTo(x + bx, h * 0.6); ctx.lineTo(x + bx + 47 * s, h * 0.65); ctx.lineTo(x + bx + 47 * s, h * 0.72); ctx.fill(); }
      for (const f of [0.08, 0.3, 0.62, 0.9]) { bloco(ctx, f * w + bx, h * 0.4, 13 * s, h * 0.3, "#070d1f"); bloco(ctx, f * w + bx - 2 * s, h * 0.4, 17 * s, 5 * s, "#0d1630"); }
      waves(ctx, t, w, h, 0.7, 3, "#0a1530", 0.8); shimmer(ctx, t, w, h, 0.72, 0.9, "rgba(150,205,250,A)", Math.round(80 * abre));
      const px = ((t * 16 * s + w * 0.4) % (w + 200)) - 100, py = h * 0.755;
      ctx.fillStyle = "#1c2c5b"; ctx.beginPath(); ctx.moveTo(px - 58 * s, py); ctx.lineTo(px + 64 * s, py); ctx.lineTo(px + 50 * s, py + 16 * s); ctx.lineTo(px - 50 * s, py + 16 * s); ctx.fill();
      bloco(ctx, px - 40 * s, py - 18 * s, 44 * s, 18 * s, "#6cabdd"); ctx.fillStyle = "#fff6cf"; for (const q of [0, 1, 2]) ctx.fillRect(px + (-34 + q * 13) * s, py - 13 * s, 7 * s, 6 * s);
      const chuva = 1 - span(t, 1, 2.6);
      if (chuva > 0) { ctx.strokeStyle = `rgba(170,205,240,${0.4 * chuva})`; ctx.lineWidth = 1.1; ctx.beginPath(); for (const p of d.ch) { const y = ((p.y + t * (1.1 + p.v)) % 1) * h, x = p.x * w; ctx.moveTo(x, y); ctx.lineTo(x - 2, y + 15); } ctx.stroke(); }
      for (const b of d.ab) {
        const q = ease.inOut(span(t, 1.8 + b.at, 4 + b.at)); if (!q) continue;
        const ang = b.a + t * 1.1, raio = b.r * lerp(h * 0.5, L.cs * 0.8, ease.inOut(span(t, 2.8, 4.7))), x = lerp(b.x * w, L.cx + Math.cos(ang) * raio, q), y = lerp(h * 0.95, L.cy + Math.sin(ang) * raio * 0.75, q) + Math.sin(t * 5 + b.p) * 4;
        ctx.globalAlpha = clamp(q * 4) * fim(t, 5.2, 6.2); abelha(ctx, x, y, lerp(1.25, 0.8, span(t, 3, 4.8)) * s, t * 30 + b.p, Math.sin(t * 2 + b.p) * 0.5);
      }
      ctx.globalAlpha = 1;
    },
  });

  /* ======================================================================
     Manchester United — o entardecer das chaminés: o diabo vermelho salta pelos telhados e arremessa o tridente em chamas
     ====================================================================== */
  function tridente(ctx, x, y, s, rot, cor) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.strokeStyle = cor; ctx.fillStyle = cor; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(44, 0); ctx.moveTo(40, -13); ctx.lineTo(30, -13); ctx.quadraticCurveTo(18, -13, 18, 0); ctx.quadraticCurveTo(18, 13, 30, 13); ctx.lineTo(40, 13); ctx.stroke();
    for (const yy of [-13, 0, 13]) { const b = yy ? 38 : 44; ctx.beginPath(); ctx.moveTo(b, yy - 5); ctx.lineTo(b + 12, yy); ctx.lineTo(b, yy + 5); ctx.fill(); }
    ctx.restore();
  }
  function diabo(ctx, x, y, s, corre, braco, arma) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const g = Math.sin(corre); ctx.strokeStyle = "#1a0303"; ctx.fillStyle = "#1a0303"; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(12 * g + 4, 18); ctx.lineTo(16 * g, 32); ctx.moveTo(0, 4); ctx.lineTo(-12 * g + 4, 18); ctx.lineTo(-18 * g - 2, 31); ctx.stroke(); // pernas
    ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(5, -18); ctx.stroke(); // tronco
    ctx.beginPath(); ctx.arc(9, -31, 9, 0, TAU); ctx.fill(); // cabeça e chifres
    ctx.beginPath(); ctx.moveTo(1, -35); ctx.quadraticCurveTo(-4, -46, 2, -51); ctx.quadraticCurveTo(2, -43, 8, -39); ctx.moveTo(12, -39); ctx.quadraticCurveTo(18, -44, 17, -52); ctx.quadraticCurveTo(25, -43, 17, -34); ctx.fill();
    ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-2, 2); ctx.bezierCurveTo(-24, 8, -26, -14 + g * 5, -40, -8 + g * 6); ctx.stroke(); // rabo em ponta de flecha
    ctx.beginPath(); ctx.moveTo(-40, -16 + g * 6); ctx.lineTo(-52, -8 + g * 6); ctx.lineTo(-39, -1 + g * 6); ctx.fill();
    const ax = 5 + Math.cos(braco) * 24, ay = -16 + Math.sin(braco) * 24; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(5, -16); ctx.lineTo(ax, ay); ctx.stroke();
    if (arma) tridente(ctx, ax, ay, 0.8, -0.35, "#fbe122");
    ctx.restore();
  }
  reg("manchester-united", {
    T: 4.5, ring: "255,225,90", halo: "rgba(255,90,40,A)",
    init: () => ({ br: particles(241, 120) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), telhado = (i) => h * (0.66 - 0.05 * Math.sin(i * 1.7));
      fundo(() => { sky(ctx, w, h, [[0, "#1a0204"], [0.5, "#7a0d0d"], [0.8, "#e0481c"], [1, "#ffb13a"]]); sun(ctx, w * 0.56, h * 0.52, 60 * s, "#ffe27a", "rgba(255,150,50,A)"); });
      [0.06, 0.2, 0.37, 0.52, 0.7, 0.88].forEach((f, i) => { // chaminés e a fumaça vermelha
        const x = f * w + m.x * -12, top = h * (0.28 + (i % 3) * 0.08), lg = 15 * s;
        for (let j = 0; j < 7; j++) { const q = (t * 0.16 + j / 7 + i * 0.13) % 1; ctx.fillStyle = `rgba(${Math.round(150 - q * 60)},${Math.round(22 + q * 20)},${Math.round(20 + q * 14)},${0.42 * (1 - q)})`; ctx.beginPath(); ctx.arc(x + lg / 2 + q * 90 * s, top - q * 110 * s, (9 + q * 34) * s, 0, TAU); ctx.fill(); }
        ctx.fillStyle = "#220306"; ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + 2 * s, top); ctx.lineTo(x + lg - 2 * s, top); ctx.lineTo(x + lg, h); ctx.fill(); ctx.fillRect(x - 2 * s, top, lg + 4 * s, 6 * s);
      });
      for (let i = 0; i < 7; i++) { // telhados
        const x = (i / 7) * w, y = telhado(i); bloco(ctx, x, y, w / 7 + 1, h, "#150204"); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w / 14, y - 16 * s); ctx.lineTo(x + w / 7, y); ctx.fill();
        janelas(ctx, x, y + 4, w / 7, h * 0.22, 60 + i, "rgba(255,190,80,.45)", 17);
      }
      for (const p of d.br) { const q = (t * 0.2 * p.v + p.y) % 1; ctx.fillStyle = `rgba(255,${Math.round(130 + p.s * 60)},40,${0.6 * (1 - q)})`; ctx.fillRect(p.x * w, h * (1 - q * 0.9), 2, 2); }
      const corre = span(t, 0.2, 2.5), pulo = Math.abs(Math.sin(corre * Math.PI * 4)), dx = lerp(0.26, 0.545, corre) * w, dy = h * 0.61 - 42 * s - pulo * 46 * s, lanca = span(t, 2.25, 2.6);
      ctx.globalAlpha = span(t, 0.2, 0.5); diabo(ctx, dx, dy, 1.35 * s, t * 11 * (1 - span(t, 2.4, 2.7)), lerp(-2.4, -0.3, ease.out(lanca)), lanca < 0.6); ctx.globalAlpha = 1;
      const k = ease.inOut(span(t, 2.45, 4.4));
      if (k > 0) { // o tridente voa com a cauda de fogo
        const ax = dx + 38 * s, ay = dy - 32 * s, em = (q) => toCrest(clamp(q), ax, ay, L, 0.35), [x, y] = em(k), [x0, y0] = em(k - 0.02);
        ctx.globalAlpha = fim(t, 4.4, 4.8);
        for (let i = 1; i < 14; i++) { const [qx, qy] = em(k - i * 0.016); ctx.fillStyle = `rgba(255,${190 - i * 11},40,${0.42 * (1 - i / 14)})`; ctx.beginPath(); ctx.arc(qx, qy + Math.sin(t * 20 + i) * 3, (13 - i * 0.7) * s, 0, TAU); ctx.fill(); }
        glow(ctx, x, y, 70 * s, "rgba(255,200,80,A)", 0.6); tridente(ctx, x, y, lerp(1.1 * s, L.cs / 95, k), Math.atan2(y - y0, x - x0 || 1), "#fbe122"); ctx.globalAlpha = 1;
      }
    },
  });

  /* ======================================================================
     Chelsea — a noite azul sobre o Tâmisa: as luzes da ponte acendem, as estrelas se ligam num leão dourado e ele ruge
     ====================================================================== */
  const LEAO = [[-1.6, -0.85], [-1.5, -0.25], [-1.05, -0.32], [-0.3, -0.36], [0.3, -0.52], [0.62, -0.98], [1.08, -0.9], [1.45, -0.55], [1.18, -0.3], [0.8, 0.02], [1.0, 0.75], [0.48, 0.72], [0.3, 0.16], [-0.55, 0.1], [-0.6, 0.76], [-1.2, 0.72]];
  const LIGA = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [9, 12], [12, 11], [12, 13], [13, 14], [13, 15], [15, 2], [4, 9], [5, 9]];
  const CORPO = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
  reg("chelsea", {
    T: 4.8, ring: "200,220,255", halo: "rgba(70,130,255,A)",
    init: () => ({ st: starfield(251, 200, 0.6) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), acende = span(t, 0.2, 2);
      fundo(() => {
        sky(ctx, w, h, [[0, "#010a24"], [0.6, "#03286a"], [1, "#0b4bb0"]]); stars(ctx, d.st, t, w, h, 0.85, m.x * -5);
        const r = rand(14), bx = m.x * -6; ctx.fillStyle = "#021540";
        for (let x = -10; x < w + 20;) { const bw = 24 + r() * 46, bh = h * (0.05 + r() * 0.13); ctx.fillRect(x + bx, h * 0.68 - bh, bw, bh + 4); x += bw + 3; }
        bloco(ctx, w * 0.86 + bx, h * 0.34, 20 * s, h * 0.35, "#021540"); ctx.fillStyle = "#ffe9a8"; ctx.beginPath(); ctx.arc(w * 0.86 + 10 * s + bx, h * 0.39, 7 * s, 0, TAU); ctx.fill(); // torre do relógio
      });
      waves(ctx, t, w, h, 0.7, 3, "#021238", 0.7); shimmer(ctx, t, w, h, 0.72, 0.9, "rgba(255,225,150,A)", Math.round(90 * acende));
      // ponte pênsil: duas torres, os cabos em curva e as luzes acendendo da esquerda para a direita
      const yb = h * 0.68, T1 = w * 0.34, T2 = w * 0.62, vao = T2 - T1, at = 96 * s, fimP = w * 0.8;
      ctx.strokeStyle = "#0a2c70"; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(-10, yb); ctx.lineTo(fimP, yb); ctx.stroke();
      for (const x of [T1, T2]) { bloco(ctx, x - 5 * s, yb - at, 10 * s, at + 26 * s, "#0a2c70"); bloco(ctx, x - 8 * s, yb - at, 16 * s, 5 * s, "#123c8c"); }
      const cabo = (x) => yb - at + Math.sin((((x - T1) % vao + vao) % vao / vao) * Math.PI) * at * 0.88;
      ctx.lineWidth = 1.6; ctx.strokeStyle = "rgba(120,160,230,.6)"; ctx.beginPath(); ctx.moveTo(0, cabo(0)); for (let x = 6; x <= fimP; x += 6) ctx.lineTo(x, cabo(x)); ctx.stroke();
      for (let i = 0; i <= 34; i++) { if (acende * 40 <= i) break; const x = (i / 34) * fimP; ctx.fillStyle = `rgba(255,232,170,${0.65 + 0.35 * Math.sin(t * 3 + i)})`; ctx.beginPath(); ctx.arc(x, cabo(x), 2.4 * s, 0, TAU); ctx.fill(); }
      // a constelação do leão se desenha, ganha corpo e vai até o escudo
      const liga = span(t, 1, 2.9), k = ease.inOut(span(t, 3.1, 4.7)), [x0, y0] = toCrest(k, w * 0.48, h * 0.33, L, 0.12), e = lerp(78 * s, L.cs * 0.4, k), P = LEAO.map(([a, b]) => [x0 + a * e, y0 + b * e]);
      ctx.globalAlpha = fim(t); ctx.strokeStyle = "rgba(150,195,255,.85)"; ctx.lineWidth = 2;
      LIGA.forEach(([a, b], i) => { const q = clamp(liga * LIGA.length - i); if (!q) return; ctx.beginPath(); ctx.moveTo(P[a][0], P[a][1]); ctx.lineTo(lerp(P[a][0], P[b][0], q), lerp(P[a][1], P[b][1], q)); ctx.stroke(); });
      P.forEach(([x, y], i) => { const a = clamp(span(t, 0.6, 2.4) * 16 - i); if (!a) return; glow(ctx, x, y, 16 * s, "rgba(255,225,140,A)", 0.8 * a); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 2.8 * s * a, 0, TAU); ctx.fill(); });
      const ruge = span(t, 2.8, 3.7);
      if (ruge > 0 && ruge < 1) for (let i = 0; i < 3; i++) { const q = ruge * 1.5 - i * 0.25; if (q > 0 && q < 1) { ctx.strokeStyle = `rgba(219,161,17,${0.8 * (1 - q)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(P[7][0], P[7][1], 14 + q * 120 * s, -0.9, 0.7); ctx.stroke(); } }
      const corpo = span(t, 2.6, 3.6);
      if (corpo > 0) { // as estrelas ganham corpo: luz dourada na silhueta e a juba em raios
        ctx.globalAlpha = corpo * fim(t) * 0.55; ctx.fillStyle = "#dba111"; ctx.beginPath(); CORPO.forEach((q, i) => (i ? ctx.lineTo(P[q][0], P[q][1]) : ctx.moveTo(P[q][0], P[q][1]))); ctx.closePath(); ctx.fill();
        const jx = x0 + 0.72 * e, jy = y0 - 0.5 * e; ctx.globalAlpha = corpo * fim(t) * 0.9; ctx.strokeStyle = "#ffd76a"; ctx.lineWidth = 2;
        for (let i = 0; i < 13; i++) { const a = 1.2 + i * 0.32, r2 = (0.66 + 0.07 * Math.sin(t * 5 + i)) * e; ctx.beginPath(); ctx.moveTo(jx + Math.cos(a) * 0.4 * e, jy + Math.sin(a) * 0.4 * e); ctx.lineTo(jx + Math.cos(a) * r2, jy + Math.sin(a) * r2); ctx.stroke(); }
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x0 + 1.1 * e, y0 - 0.64 * e, 0.045 * e, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
  });

  /* ======================================================================
     Tottenham — amanhece no norte de Londres: o galo no alto do telhado canta, e as penas brancas formam o escudo
     ====================================================================== */
  reg("tottenham", {
    T: 4.7, ring: "255,255,255", halo: "rgba(220,230,255,A)", veil: "12,20,54", veilA: 0.5,
    init: () => ({ st: starfield(261, 80, 0.4), pe: Array.from({ length: 34 }, (_, i) => ({ a: i * 2.4, r: 0.4 + (i % 5) * 0.13, at: (i % 9) * 0.06, p: i * 0.9, s: 0.7 + (i % 4) * 0.22 })) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), dia = ease.inOut(span(t, 0.2, 2.8)), mix = mistura(dia);
      fundo(() => {
        sky(ctx, w, h, [[0, mix([6, 10, 34], [58, 88, 160])], [0.6, mix([16, 26, 70], [206, 196, 214])], [0.82, mix([40, 40, 86], [255, 214, 170])], [1, mix([14, 20, 50], [120, 120, 160])]]);
        stars(ctx, d.st, t, w, h, 0.8 * (1 - dia)); sun(ctx, w * 0.54, h * lerp(0.85, 0.36, dia), 58 * s, "#fffbe8", "rgba(255,225,180,A)");
      });
      raios(ctx, w * 0.54, h * 0.36, w, h, "rgba(255,240,210,A)", 0.16 * dia, t, 11); nevoa(ctx, t, w, h, 0.7, "rgba(235,238,250,A)", 0.5 * (1 - dia * 0.6));
      const c = mix([8, 12, 34], [22, 32, 76]); // casas geminadas com chaminés
      for (let i = -1; i < w / (96 * s) + 1; i++) {
        const x = i * 96 * s + m.x * -12, y = h * 0.74; bloco(ctx, x, y, 97 * s, h, c); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 48 * s, y - 40 * s); ctx.lineTo(x + 96 * s, y); ctx.fill(); bloco(ctx, x + 70 * s, y - 46 * s, 13 * s, 34 * s, c);
        janelas(ctx, x, y + 4, 96 * s, 50 * s, 90 + i, `rgba(255,214,140,${0.6 * (1 - dia * 0.7)})`, 22);
      }
      const gx = w * 0.54, gy = h * 0.5; // a empena mais alta, com o galo
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(gx - 120 * s, h); ctx.lineTo(gx - 120 * s, gy + 92 * s); ctx.lineTo(gx, gy + 34 * s); ctx.lineTo(gx + 120 * s, gy + 92 * s); ctx.lineTo(gx + 120 * s, h); ctx.fill(); ctx.fillRect(gx - 2 * s, gy + 4 * s, 4 * s, 34 * s);
      const canta = span(t, 1.3, 2.7); rooster(ctx, gx, gy - 28 * s, 1.15 * s, Math.sin(canta * Math.PI), t, "#0c1434", "rgba(255,226,180,.95)");
      if (canta > 0 && canta < 1) for (let i = 0; i < 4; i++) { const q = canta * 1.7 - i * 0.22; if (q > 0 && q < 1) { ctx.strokeStyle = `rgba(255,255,255,${0.85 * (1 - q)})`; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(gx + 50 * s, gy - 86 * s, 14 + q * 190 * s, -0.95, 0.5); ctx.stroke(); } }
      for (const p of d.pe) { // as penas giram e se juntam
        const q = ease.inOut(span(t, 2 + p.at, 4.4 + p.at)); if (!q) continue;
        const ang = p.a + t * 0.9 * (1 - q * 0.4), x = lerp(gx + Math.cos(p.a) * 20 * s, L.cx + Math.cos(ang) * p.r * lerp(h * 0.7, L.cs * 0.8, q), q), y = lerp(gy - 30 * s, L.cy + Math.sin(ang) * p.r * lerp(h * 0.5, L.cs * 0.8, q), q) + Math.sin(t * 2 + p.p) * 6;
        ctx.save(); ctx.globalAlpha = clamp(q * 5) * fim(t, 4.8, 5.8); ctx.translate(x, y); ctx.rotate(ang + Math.sin(t * 2 + p.p) * 0.6); ctx.scale(p.s * s, p.s * s);
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(-17, 0); ctx.quadraticCurveTo(-3, -8, 17, 0); ctx.quadraticCurveTo(-3, 8, -17, 0); ctx.fill(); ctx.strokeStyle = "#9aa6c8"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-21, 0); ctx.lineTo(13, 0); ctx.stroke(); ctx.restore();
      }
    },
  });
})();
