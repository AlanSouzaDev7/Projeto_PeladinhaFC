/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura e6c616cb4a · Entre Linhas */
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
  const { sky, glow, starfield, stars, waves, shimmer, sun, bird, rooster, particles, raios, nevoa, toCrest, ridge, drawRidge, reserva } = K.pecas;
  // cena de clube ainda não aprovado pelo dono só aparece na prévia (js/clubes-inglaterra.js, CLUBES_INGLATERRA_MOSTRA)
  const reg = (id, cena) => { if (window.CLUBES_INGLATERRA_MOSTRA?.(id) ?? true) K.pecas.reg(id, cena); };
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
      for (const p of d.br) { const q = ((t * 0.18 * p.v + p.y) % 1 + 1) % 1; ctx.fillStyle = `rgba(255,${90 + p.s * 70},50,${0.5 * (1 - q) * span(t, 1.5, 2.2)})`; ctx.fillRect(p.x * w, h * (1 - q), 2, 2); }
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
      reserva(ctx, d, () => { // a cidade desenhada e a barcaça: reserva enquanto a foto de Manchester não chega
      const bx = m.x * -10; ctx.fillStyle = "#070d1f";
      for (let x = -20; x < w + 40; x += 46 * s) { ctx.beginPath(); ctx.moveTo(x + bx, h * 0.72); ctx.lineTo(x + bx, h * 0.6); ctx.lineTo(x + bx + 47 * s, h * 0.65); ctx.lineTo(x + bx + 47 * s, h * 0.72); ctx.fill(); }
      for (const f of [0.08, 0.3, 0.62, 0.9]) { bloco(ctx, f * w + bx, h * 0.4, 13 * s, h * 0.3, "#070d1f"); bloco(ctx, f * w + bx - 2 * s, h * 0.4, 17 * s, 5 * s, "#0d1630"); }
      waves(ctx, t, w, h, 0.7, 3, "#0a1530", 0.8); shimmer(ctx, t, w, h, 0.72, 0.9, "rgba(150,205,250,A)", Math.round(80 * abre));
      const px = ((t * 16 * s + w * 0.4) % (w + 200)) - 100, py = h * 0.755;
      ctx.fillStyle = "#1c2c5b"; ctx.beginPath(); ctx.moveTo(px - 58 * s, py); ctx.lineTo(px + 64 * s, py); ctx.lineTo(px + 50 * s, py + 16 * s); ctx.lineTo(px - 50 * s, py + 16 * s); ctx.fill();
      bloco(ctx, px - 40 * s, py - 18 * s, 44 * s, 18 * s, "#6cabdd"); ctx.fillStyle = "#fff6cf"; for (const q of [0, 1, 2]) ctx.fillRect(px + (-34 + q * 13) * s, py - 13 * s, 7 * s, 6 * s);
      });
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
        for (let j = 0; j < 7; j++) { const q = ((t * 0.16 + j / 7 + i * 0.13) % 1 + 1) % 1; ctx.fillStyle = `rgba(${Math.round(150 - q * 60)},${Math.round(22 + q * 20)},${Math.round(20 + q * 14)},${0.42 * (1 - q)})`; ctx.beginPath(); ctx.arc(x + lg / 2 + q * 90 * s, top - q * 110 * s, (9 + q * 34) * s, 0, TAU); ctx.fill(); }
        ctx.fillStyle = "#220306"; ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + 2 * s, top); ctx.lineTo(x + lg - 2 * s, top); ctx.lineTo(x + lg, h); ctx.fill(); ctx.fillRect(x - 2 * s, top, lg + 4 * s, 6 * s);
      });
      for (let i = 0; i < 7; i++) { // telhados
        const x = (i / 7) * w, y = telhado(i); bloco(ctx, x, y, w / 7 + 1, h, "#150204"); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w / 14, y - 16 * s); ctx.lineTo(x + w / 7, y); ctx.fill();
        janelas(ctx, x, y + 4, w / 7, h * 0.22, 60 + i, "rgba(255,190,80,.45)", 17);
      }
      for (const p of d.br) { const q = ((t * 0.2 * p.v + p.y) % 1 + 1) % 1; ctx.fillStyle = `rgba(255,${Math.round(130 + p.s * 60)},40,${0.6 * (1 - q)})`; ctx.fillRect(p.x * w, h * (1 - q * 0.9), 2, 2); }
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
      const c = mix([8, 12, 34], [22, 32, 76]); // casas geminadas com chaminés (reserva: somem quando a foto de Londres entra)
      reserva(ctx, d, () => { for (let i = -1; i < w / (96 * s) + 1; i++) {
        const x = i * 96 * s + m.x * -12, y = h * 0.74; bloco(ctx, x, y, 97 * s, h, c); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 48 * s, y - 40 * s); ctx.lineTo(x + 96 * s, y); ctx.fill(); bloco(ctx, x + 70 * s, y - 46 * s, 13 * s, 34 * s, c);
        janelas(ctx, x, y + 4, 96 * s, 50 * s, 90 + i, `rgba(255,214,140,${0.6 * (1 - dia * 0.7)})`, 22);
      } });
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

  /* ======================================================================
     Lote 2 da Premier League: 14 clubes. Cada cena nasce da história do clube ou da cidade
     (fatos e fontes em dados/identidades/premier-league.json)
     ====================================================================== */
  // o personagem que viaja até o escudo, com rastro (usado por cenas diferentes, cada uma com o seu desenho)
  function viagem(ctx, t, L, s, x0, y0, t0, t1, desenha, cor) {
    const k = ease.inOut(span(t, t0, t1));
    if (k <= 0) return;
    ctx.globalAlpha = fim(t, t1 - 0.05, t1 + 0.4);
    for (let i = 9; i > 0; i--) { const [x, y] = toCrest(clamp(k - i * 0.02), x0, y0, L, 0.6); ctx.fillStyle = cor.replace("A", 0.28 * (1 - i / 10)); ctx.beginPath(); ctx.arc(x, y, (8 - i * 0.5) * s * (1 + k), 0, TAU); ctx.fill(); }
    const [x, y] = toCrest(k, x0, y0, L, 0.6);
    desenha(x, y, s * (1 + k * 0.7), k);
    ctx.globalAlpha = 1;
  }

  /* Bournemouth — o pomar de cerejeiras na falésia da costa sul; uma cereja cai e voa até o escudo */
  function cereja(ctx, x, y, s) {
    ctx.strokeStyle = "#3b2414"; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(x, y - 9 * s); ctx.quadraticCurveTo(x + 4 * s, y - 20 * s, x + 10 * s, y - 22 * s); ctx.stroke();
    const g = ctx.createRadialGradient(x - 3 * s, y - 3 * s, 1, x, y, 10 * s); g.addColorStop(0, "#ff7a6a"); g.addColorStop(1, "#8e0e12");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 9 * s, 0, TAU); ctx.fill();
  }
  reg("bournemouth", {
    T: 4.6, ring: "255,210,200", halo: "rgba(218,41,28,A)",
    init: () => ({ pe: particles(311, 70) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => {
        sky(ctx, w, h, [[0, "#1d0b1f"], [0.45, "#7a2238"], [0.75, "#f08a4b"], [1, "#f6c37a"]]);
        sun(ctx, w * 0.46 + m.x * -6, h * 0.64, 34 * s, "#ffe2a8", "rgba(255,170,90,A)");
        ctx.fillStyle = "#2a1116"; ctx.beginPath(); ctx.moveTo(w + 10, h); ctx.lineTo(w + 10, h * 0.52); ctx.quadraticCurveTo(w * 0.75, h * 0.47, w * 0.58, h * 0.58); ctx.lineTo(w * 0.54, h); ctx.fill(); // a falésia
        for (let i = 0; i < 5; i++) { const x = w * (0.96 - i * 0.08), y = h * (0.5 + i * 0.015); ctx.fillStyle = "#3b2414"; ctx.fillRect(x - 3 * s, y, 6 * s, 40 * s); ctx.fillStyle = i % 2 ? "#5d1a22" : "#7d2230"; ctx.beginPath(); ctx.arc(x, y, 30 * s, 0, TAU); ctx.fill(); }
      });
      waves(ctx, t, w, h, 0.78, 3, "#2a2a52", 0.7); shimmer(ctx, t, w, h, 0.79, 0.95, "rgba(255,200,140,A)", 50);
      for (const p of d.pe) { const q = ((t * 0.12 * p.v + p.y) % 1 + 1) % 1; ctx.fillStyle = `rgba(255,190,200,${0.55 * (1 - q)})`; ctx.save(); ctx.translate(w * 0.5 + p.x * w * 0.5 - q * 60, h * 0.4 + q * h * 0.5); ctx.rotate(t * p.v * 2); ctx.fillRect(-2, -1, 4, 2); ctx.restore(); }
      const queda = ease.out(span(t, 0.6, 1.6)), x0 = w * 0.72, y0 = h * 0.5 + queda * 40 * s;
      if (t < 1.7) cereja(ctx, x0, y0, s * 1.2);
      viagem(ctx, t, L, s, x0, y0, 1.6, 4.5, (x, y, z) => cereja(ctx, x, y, z * 1.2), "rgba(255,90,80,A)");
    },
  });

  /* Aston Villa — o críquete que virou futebol (1874): o taco rebate a bola, que voa até o escudo */
  reg("aston-villa", {
    T: 4.6, ring: "220,235,255", halo: "rgba(149,191,229,A)",
    init: () => ({ st: starfield(321, 70, 0.4) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => {
        sky(ctx, w, h, [[0, "#0d0712"], [0.6, "#3a0d22"], [1, "#670e36"]]); stars(ctx, d.st, t, w, h, 0.4, m.x * -4);
        ctx.fillStyle = "#1c5a2e"; ctx.fillRect(0, h * 0.7, w, h * 0.3); // o gramado
        ctx.fillStyle = "#c9b98a"; ctx.fillRect(w * 0.48, h * 0.72, w * 0.32, h * 0.1); // a faixa de críquete
        const cap = (x) => { ctx.fillStyle = "#1a0710"; ctx.fillRect(x, h * 0.42, 70 * s, h * 0.28); ctx.beginPath(); ctx.moveTo(x - 6, h * 0.42); ctx.lineTo(x + 35 * s, h * 0.3); ctx.lineTo(x + 76 * s, h * 0.42); ctx.fill(); ctx.fillStyle = "rgba(255,210,140,.45)"; ctx.beginPath(); ctx.arc(x + 35 * s, h * 0.5, 9 * s, Math.PI, 0); ctx.fillRect(x + 26 * s, h * 0.5, 18 * s, 16 * s); ctx.fill(); };
        cap(w * 0.86); // a capela de Villa Cross
      });
      const sx = w * 0.6, sy = h * 0.76;
      for (const dx of [-8, 0, 8]) { ctx.fillStyle = "#e8dcc0"; ctx.fillRect(sx + dx * s, sy - 30 * s, 3 * s, 30 * s); } // o wicket
      const golpe = ease.out(span(t, 0.9, 1.35)), ang = -1.9 + golpe * 2.2;
      ctx.save(); ctx.translate(sx + 34 * s, sy - 34 * s); ctx.rotate(ang); ctx.fillStyle = "#d9b57a"; ctx.fillRect(-4 * s, 0, 8 * s, 44 * s); ctx.fillStyle = "#3a2a1a"; ctx.fillRect(-2.5 * s, -14 * s, 5 * s, 14 * s); ctx.restore();
      const chega = span(t, 0.2, 1.1), bx = lerp(w * 1.02, sx + 40 * s, chega), by = lerp(h * 0.55, sy - 30 * s, chega) - Math.sin(chega * Math.PI) * 30 * s;
      if (t < 1.3) { ctx.fillStyle = "#b3122e"; ctx.beginPath(); ctx.arc(bx, by, 6 * s, 0, TAU); ctx.fill(); }
      if (golpe > 0.9) glow(ctx, sx + 40 * s, sy - 30 * s, 60 * s, "rgba(254,229,5,A)", 1 - span(t, 1.35, 2));
      viagem(ctx, t, L, s, sx + 40 * s, sy - 30 * s, 1.35, 4.5, (x, y, z) => { ctx.fillStyle = "#b3122e"; ctx.beginPath(); ctx.arc(x, y, 7 * z, 0, TAU); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, 7 * z, -0.6, 0.6); ctx.stroke(); }, "rgba(149,191,229,A)");
    },
  });

  /* Brentford — a colmeia à beira do Tâmisa; as abelhas (Bees) saem em espiral e uma delas leva o escudo */
  function abelha(ctx, x, y, s, t) {
    ctx.fillStyle = "rgba(255,255,255,.75)"; const b = Math.sin(t * 60) * 3 * s; ctx.beginPath(); ctx.ellipse(x - 2 * s, y - 5 * s - b, 5 * s, 3 * s, -0.4, 0, TAU); ctx.ellipse(x + 3 * s, y - 5 * s - b, 5 * s, 3 * s, 0.4, 0, TAU); ctx.fill();
    ctx.fillStyle = "#ffcf2e"; ctx.beginPath(); ctx.ellipse(x, y, 7 * s, 5 * s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#111"; ctx.fillRect(x - 2 * s, y - 5 * s, 2 * s, 10 * s); ctx.fillRect(x + 2.5 * s, y - 4.6 * s, 2 * s, 9 * s);
  }
  reg("brentford", {
    T: 4.6, ring: "255,236,200", halo: "rgba(227,6,19,A)",
    init: () => ({ ab: particles(331, 14) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), hx = w * 0.68, hy = h * 0.62;
      fundo(() => {
        sky(ctx, w, h, [[0, "#1c1410"], [0.55, "#5a2a12"], [1, "#c8661c"]]);
        drawRidge(ctx, ridge(337, 0.66, 0.08, 10), w, h, "#2a160c", m.x * -6); // a margem do Tâmisa
        ctx.fillStyle = "#3a1d0c"; ctx.fillRect(hx - 4 * s, hy, 8 * s, h * 0.2);
        for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? "#d9a23a" : "#c48a28"; ctx.beginPath(); ctx.ellipse(hx, hy - i * 15 * s, (34 - i * 5) * s, 9 * s, 0, 0, TAU); ctx.fill(); } // a colmeia de palha
        ctx.fillStyle = "#1a0d06"; ctx.beginPath(); ctx.arc(hx, hy - 2 * s, 5 * s, 0, TAU); ctx.fill();
      });
      waves(ctx, t, w, h, 0.84, 2.4, "#261810", 0.6); shimmer(ctx, t, w, h, 0.85, 0.96, "rgba(255,190,90,A)", 40);
      for (const [i, p] of d.ab.entries()) { const q = span(t, 0.2 + i * 0.05, 3.4), a = q * 8 + p.p, r = (20 + q * 120 * p.v) * s; if (q > 0 && q < 1) abelha(ctx, hx + Math.cos(a) * r, hy - 20 * s + Math.sin(a) * r * 0.5 - q * 40 * s, s * 0.7, t + i); }
      viagem(ctx, t, L, s, hx, hy - 30 * s, 1.5, 4.5, (x, y, z) => abelha(ctx, x, y, z, t), "rgba(255,207,46,A)");
    },
  });

  /* Brighton — o píer de Brighton no fim de tarde; a gaivota mergulha e sobe até o escudo */
  reg("brighton", {
    T: 4.6, ring: "255,255,255", halo: "rgba(0,87,184,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h);
      fundo(() => {
        sky(ctx, w, h, [[0, "#0b2a55"], [0.6, "#4f86c6"], [1, "#ffd7a0"]]);
        const py = h * 0.66; ctx.fillStyle = "#13233f"; ctx.fillRect(w * 0.45, py, w * 0.6, 10 * s); // o píer
        for (let x = w * 0.46; x < w; x += 18 * s) ctx.fillRect(x, py, 3 * s, h * 0.2);
        for (let i = 0; i < 3; i++) { const x = w * (0.55 + i * 0.13); ctx.beginPath(); ctx.moveTo(x - 14 * s, py); ctx.lineTo(x, py - 26 * s); ctx.lineTo(x + 14 * s, py); ctx.fill(); ctx.fillStyle = "rgba(255,220,120,.7)"; ctx.fillRect(x - 2 * s, py - 12 * s, 4 * s, 4 * s); ctx.fillStyle = "#13233f"; }
      });
      waves(ctx, t, w, h, 0.74, 3, "#1d4a86", 0.8); shimmer(ctx, t, w, h, 0.75, 0.95, "rgba(255,240,200,A)", 60);
      const voa = span(t, 0.2, 1.8), gx = lerp(w * 0.5, w * 0.72, voa), gy = h * 0.4 + Math.sin(voa * Math.PI) * 60 * s;
      if (t < 1.9) bird(ctx, gx, gy, s * 1.3, t * 6, "#ffffff");
      viagem(ctx, t, L, s, gx, gy, 1.8, 4.5, (x, y, z, k) => bird(ctx, x, y, z * 1.3, t * 7, "#ffffff", -0.3 * (1 - k)), "rgba(255,255,255,A)");
    },
  });

  /* Coventry City — as três torres da cidade sob o céu azul; um raio de sol sai da agulha mais alta até o escudo */
  reg("coventry-city", {
    T: 4.6, ring: "220,245,255", halo: "rgba(89,203,232,A)",
    init: () => ({ nu: particles(341, 8) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), torres = [[0.6, 0.2], [0.72, 0.12], [0.84, 0.22]];
      fundo(() => {
        sky(ctx, w, h, [[0, "#2a8ec4"], [0.6, "#59cbe8"], [1, "#d7f3fb"]]);
        ctx.fillStyle = "#1b3d66"; ctx.fillRect(0, h * 0.74, w, h * 0.26);
        for (const [x, topo] of torres) { const cx = w * x + m.x * -4; ctx.beginPath(); ctx.moveTo(cx - 14 * s, h * 0.76); ctx.lineTo(cx - 10 * s, h * 0.45); ctx.lineTo(cx, h * topo); ctx.lineTo(cx + 10 * s, h * 0.45); ctx.lineTo(cx + 14 * s, h * 0.76); ctx.fill(); }
      });
      reserva(ctx, d, () => { for (const n of d.nu) { const x = ((n.x * w + t * 14 * n.v) % (w + 120)) - 60; ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.ellipse(x, h * (0.1 + n.y * 0.25), 40 * s * n.s, 12 * s, 0, 0, TAU); ctx.fill(); } });
      const tx = w * 0.72, ty = h * 0.12, brilho = span(t, 0.5, 1.5);
      glow(ctx, tx, ty, 120 * s * brilho, "rgba(255,250,210,A)", brilho);
      viagem(ctx, t, L, s, tx, ty, 1.5, 4.5, (x, y, z) => { glow(ctx, x, y, 30 * z, "rgba(255,250,210,A)", 0.9); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 6 * z, 0, TAU); ctx.fill(); }, "rgba(255,250,210,A)");
    },
  });

  /* Crystal Palace — o palácio de vidro de 1851 acende; os fogos sobem e o último vira o escudo */
  reg("crystal-palace", {
    T: 4.6, ring: "230,236,255", halo: "rgba(196,18,46,A)",
    init: () => ({ st: starfield(351, 90, 0.5), fg: particles(353, 40) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h) * 0.8, px = w * 0.7, py = h * 0.72;
      fundo(() => {
        sky(ctx, w, h, [[0, "#04081c"], [0.7, "#13285a"], [1, "#1b458f"]]); stars(ctx, d.st, t, w, h, 0.6, m.x * -4);
        ctx.fillStyle = "#0a1330"; ctx.fillRect(0, py, w, h - py);
      });
      const acende = span(t, 0.2, 1.4);
      ctx.strokeStyle = `rgba(200,220,255,${0.4 + 0.5 * acende})`; ctx.lineWidth = 2;
      ctx.fillStyle = `rgba(160,200,255,${0.12 + 0.25 * acende})`;
      ctx.beginPath(); ctx.moveTo(px - 160 * s, py); ctx.lineTo(px - 160 * s, py - 40 * s); ctx.quadraticCurveTo(px, py - 140 * s, px + 160 * s, py - 40 * s); ctx.lineTo(px + 160 * s, py); ctx.closePath(); ctx.fill(); ctx.stroke(); // a nave de vidro
      for (let i = -7; i <= 7; i++) { ctx.beginPath(); ctx.moveTo(px + i * 21 * s, py); ctx.lineTo(px + i * 21 * s, py - (40 + (1 - (i / 7) ** 2) * 66) * s); ctx.stroke(); }
      glow(ctx, px, py - 50 * s, 200 * s, "rgba(160,200,255,A)", 0.35 * acende);
      for (const p of d.fg) { const q = span(t, 1 + p.y * 1.2, 2.2 + p.y * 1.2); if (q <= 0 || q >= 1) continue; const cx = w * (0.5 + p.x * 0.45), cy = h * (0.15 + p.v * 0.2), r = q * 50 * s; ctx.fillStyle = `rgba(${p.s > 1 ? "196,18,46" : "255,220,140"},${1 - q})`; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; ctx.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.4, 2.4); } }
      viagem(ctx, t, L, s, px, py - 110 * s, 1.6, 4.5, (x, y, z) => { glow(ctx, x, y, 34 * z, "rgba(255,90,90,A)", 0.9); ctx.fillStyle = "#ffe2b0"; ctx.beginPath(); ctx.arc(x, y, 5 * z, 0, TAU); ctx.fill(); }, "rgba(255,120,110,A)");
    },
  });

  /* Everton — a loja de caramelos de Everton Village: a vitrine acende e um caramelo voa até o escudo */
  function caramelo(ctx, x, y, s, r) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = "#f5c518";
    ctx.beginPath(); ctx.moveTo(-10 * s, 0); ctx.lineTo(-18 * s, -7 * s); ctx.lineTo(-18 * s, 7 * s); ctx.closePath(); ctx.moveTo(10 * s, 0); ctx.lineTo(18 * s, -7 * s); ctx.lineTo(18 * s, 7 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#8a4b14"; ctx.beginPath(); ctx.ellipse(0, 0, 11 * s, 8 * s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "rgba(255,230,180,.6)"; ctx.fillRect(-6 * s, -4 * s, 7 * s, 2 * s); ctx.restore();
  }
  reg("everton", {
    T: 4.6, ring: "255,240,200", halo: "rgba(0,51,153,A)",
    init: () => ({ ne: particles(361, 60) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), lx = w * 0.72, ly = h * 0.42;
      fundo(() => {
        sky(ctx, w, h, [[0, "#050b24"], [0.7, "#0b1f5c"], [1, "#16337a"]]);
        ctx.fillStyle = "#2a1a12"; ctx.fillRect(lx - 90 * s, ly - 40 * s, 180 * s, h); // a fachada de tijolo
        ctx.fillStyle = "#3d2618"; ctx.beginPath(); ctx.moveTo(lx - 100 * s, ly - 40 * s); ctx.lineTo(lx, ly - 90 * s); ctx.lineTo(lx + 100 * s, ly - 40 * s); ctx.fill();
        ctx.fillStyle = "#0b1f5c"; ctx.fillRect(lx - 70 * s, ly - 30 * s, 140 * s, 18 * s); ctx.fillStyle = "#f5c518"; ctx.font = `700 ${11 * s}px sans-serif`; ctx.textAlign = "center"; ctx.fillText("TOFFEE SHOP", lx, ly - 17 * s);
      });
      const luz = span(t, 0.2, 1.2);
      ctx.fillStyle = `rgba(255,200,110,${0.2 + 0.6 * luz})`; ctx.fillRect(lx - 70 * s, ly, 140 * s, 70 * s); // a vitrine
      for (let i = 0; i < 6; i++) caramelo(ctx, lx - 50 * s + i * 20 * s, ly + 50 * s, s * 0.7, i);
      for (const p of d.ne) { const q = ((t * 0.05 * p.v + p.y) % 1 + 1) % 1; ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - q)})`; ctx.fillRect(p.x * w + Math.sin(t + p.p) * 8, q * h, 2, 2); } // neve fina
      viagem(ctx, t, L, s, lx, ly + 40 * s, 1.4, 4.5, (x, y, z, k) => caramelo(ctx, x, y, z, k * 9), "rgba(245,197,24,A)");
    },
  });

  /* Fulham — o chalé à beira do Tâmisa; o barco de remo passa e o remo levanta a gota que vira o escudo */
  reg("fulham", {
    T: 4.6, ring: "255,255,255", halo: "rgba(204,0,0,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h);
      fundo(() => {
        sky(ctx, w, h, [[0, "#cfd8e6"], [0.6, "#eef1f6"], [1, "#a9b5c8"]]);
        const cx = w * 0.72 + m.x * -5, cy = h * 0.62; ctx.fillStyle = "#f4efe6"; ctx.fillRect(cx - 50 * s, cy - 40 * s, 100 * s, 40 * s); // o chalé
        ctx.fillStyle = "#2b2b2b"; ctx.beginPath(); ctx.moveTo(cx - 60 * s, cy - 40 * s); ctx.lineTo(cx, cy - 80 * s); ctx.lineTo(cx + 60 * s, cy - 40 * s); ctx.fill();
        ctx.fillStyle = "#cc0000"; ctx.fillRect(cx - 8 * s, cy - 22 * s, 16 * s, 22 * s); for (const dx of [-32, 22]) { ctx.fillStyle = "#3a4c66"; ctx.fillRect(cx + dx * s, cy - 32 * s, 12 * s, 12 * s); }
        drawRidge(ctx, ridge(371, 0.64, 0.05, 14), w, h, "#5c6b52", 0);
      });
      waves(ctx, t, w, h, 0.7, 2.4, "#6f7f99", 0.6); shimmer(ctx, t, w, h, 0.71, 0.95, "rgba(255,255,255,A)", 60);
      const bx = lerp(w * 0.3, w * 0.58, ease.out(span(t, 0, 1.6))), by = h * 0.78, rem = Math.sin(t * 6);
      ctx.fillStyle = "#111"; ctx.beginPath(); ctx.moveTo(bx - 70 * s, by); ctx.lineTo(bx + 70 * s, by); ctx.lineTo(bx + 60 * s, by + 6 * s); ctx.lineTo(bx - 60 * s, by + 6 * s); ctx.fill(); // o barco
      ctx.strokeStyle = "#111"; ctx.lineWidth = 2; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(bx + i * 24 * s, by); ctx.lineTo(bx + i * 24 * s - 24 * s * rem, by + 16 * s); ctx.stroke(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(bx + i * 24 * s, by - 8 * s, 4 * s, 0, TAU); ctx.fill(); }
      viagem(ctx, t, L, s, bx + 40 * s, by + 10 * s, 1.6, 4.5, (x, y, z) => { ctx.fillStyle = "#cfe3ff"; ctx.beginPath(); ctx.moveTo(x, y - 10 * z); ctx.quadraticCurveTo(x + 8 * z, y, x, y + 6 * z); ctx.quadraticCurveTo(x - 8 * z, y, x, y - 10 * z); ctx.fill(); }, "rgba(204,0,0,A)");
    },
  });

  /* Hull City — as traineiras voltam pelo Humber ao anoitecer; a luz do farol corre até o escudo */
  reg("hull-city", {
    T: 4.6, ring: "255,220,160", halo: "rgba(245,161,45,A)",
    init: () => ({ st: starfield(381, 60, 0.4) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => {
        sky(ctx, w, h, [[0, "#0c0904"], [0.6, "#4a2c08"], [1, "#f5a12d"]]); stars(ctx, d.st, t, w, h, 0.4, 0);
        const by = h * 0.58; ctx.strokeStyle = "#1a1208"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-10, by); ctx.quadraticCurveTo(w * 0.5, by + 30 * s, w + 10, by); ctx.stroke(); // a ponte pênsil do Humber
        for (const x of [0.22, 0.78]) { ctx.fillStyle = "#1a1208"; ctx.fillRect(w * x - 4 * s, by - 70 * s, 8 * s, 100 * s); ctx.beginPath(); ctx.moveTo(w * x, by - 70 * s); ctx.quadraticCurveTo(w * 0.5, by + 10 * s, w * (1 - x), by - 70 * s); ctx.stroke(); }
      });
      waves(ctx, t, w, h, 0.72, 3, "#2a1a08", 0.7); shimmer(ctx, t, w, h, 0.73, 0.95, "rgba(255,180,80,A)", 50);
      for (let i = 0; i < 2; i++) { const x = lerp(w * (1.1 + i * 0.2), w * (0.55 + i * 0.18), ease.out(span(t, 0, 2.4))), y = h * (0.76 + i * 0.06); ctx.fillStyle = "#0e0a05"; ctx.beginPath(); ctx.moveTo(x - 40 * s, y); ctx.lineTo(x + 34 * s, y); ctx.lineTo(x + 44 * s, y - 12 * s); ctx.lineTo(x - 46 * s, y - 10 * s); ctx.fill(); ctx.fillRect(x - 10 * s, y - 34 * s, 14 * s, 24 * s); ctx.fillRect(x + 12 * s, y - 50 * s, 2.4 * s, 40 * s); ctx.fillStyle = "#ffcf6a"; ctx.fillRect(x - 6 * s, y - 28 * s, 6 * s, 5 * s); }
      const fx = w * 0.9, fy = h * 0.52; ctx.fillStyle = "#e8e0cf"; ctx.fillRect(fx - 6 * s, fy, 12 * s, 50 * s); glow(ctx, fx, fy, 80 * s, "rgba(255,210,120,A)", 0.4 + 0.4 * Math.abs(Math.sin(t * 2)));
      viagem(ctx, t, L, s, fx, fy, 1.6, 4.5, (x, y, z) => { glow(ctx, x, y, 36 * z, "rgba(255,190,80,A)", 0.9); ctx.fillStyle = "#fff3d6"; ctx.beginPath(); ctx.arc(x, y, 5 * z, 0, TAU); ctx.fill(); }, "rgba(255,190,80,A)");
    },
  });

  /* Ipswich Town — o trator ara o campo de Suffolk ao amanhecer; o sol nasce e sobe até o escudo */
  reg("ipswich-town", {
    T: 4.6, ring: "255,240,210", halo: "rgba(0,68,169,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h);
      fundo(() => {
        sky(ctx, w, h, [[0, "#0b1d4a"], [0.55, "#5a6fb0"], [1, "#ffb36b"]]);
        for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? "#3c2a16" : "#4c361c"; ctx.beginPath(); ctx.moveTo(0, h * (0.66 + i * 0.045)); ctx.quadraticCurveTo(w * 0.5, h * (0.62 + i * 0.05), w, h * (0.66 + i * 0.045)); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill(); } // os sulcos
      });
      const nasce = ease.out(span(t, 0, 1.6)), sx = w * 0.84, sy = lerp(h * 0.72, h * 0.5, nasce);
      if (t < 1.7) sun(ctx, sx, sy, 30 * s, "#ffd28a", "rgba(255,180,90,A)");
      const tx = lerp(w * 0.4, w * 0.64, ease.inOut(span(t, 0, 2.2))), ty = h * 0.7, roda = t * 6;
      ctx.fillStyle = "#0044a9"; ctx.fillRect(tx - 30 * s, ty - 26 * s, 50 * s, 18 * s); ctx.fillRect(tx - 6 * s, ty - 46 * s, 24 * s, 22 * s); ctx.fillStyle = "#bfe0ff"; ctx.fillRect(tx - 2 * s, ty - 42 * s, 16 * s, 12 * s); ctx.fillStyle = "#222"; ctx.fillRect(tx - 26 * s, ty - 40 * s, 4 * s, 14 * s); // o trator
      for (const [x, r] of [[tx - 20 * s, 16 * s], [tx + 16 * s, 10 * s]]) { ctx.fillStyle = "#151515"; ctx.beginPath(); ctx.arc(x, ty - 6 * s, r, 0, TAU); ctx.fill(); ctx.strokeStyle = "#de2c37"; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = roda + (i * Math.PI) / 2; ctx.moveTo(x, ty - 6 * s); ctx.lineTo(x + Math.cos(a) * r * 0.7, ty - 6 * s + Math.sin(a) * r * 0.7); } ctx.stroke(); }
      viagem(ctx, t, L, s, sx, sy, 1.6, 4.5, (x, y, z) => sun(ctx, x, y, 12 * z, "#ffd28a", "rgba(255,180,90,A)"), "rgba(255,200,120,A)");
    },
  });

  /* Leeds United — o pavão abre a cauda diante de Elland Road; uma pena se solta e voa até o escudo */
  function pena(ctx, x, y, s, r) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.strokeStyle = "#ffcd00"; ctx.lineWidth = 1.6 * s; ctx.beginPath(); ctx.moveTo(0, 20 * s); ctx.lineTo(0, -16 * s); ctx.stroke();
    ctx.fillStyle = "#1d8a6a"; ctx.beginPath(); ctx.ellipse(0, -14 * s, 8 * s, 11 * s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#ffcd00"; ctx.beginPath(); ctx.ellipse(0, -14 * s, 5 * s, 7 * s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#1d428a"; ctx.beginPath(); ctx.arc(0, -14 * s, 3 * s, 0, TAU); ctx.fill(); ctx.restore();
  }
  reg("leeds", {
    T: 4.6, ring: "255,240,180", halo: "rgba(29,66,138,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), px = w * 0.64, py = h * 0.74;
      fundo(() => {
        sky(ctx, w, h, [[0, "#06102a"], [0.6, "#1d428a"], [1, "#6f8fd0"]]);
        ctx.fillStyle = "#0a1636"; ctx.fillRect(w * 0.8, h * 0.5, w * 0.3, h * 0.5); for (let x = w * 0.82; x < w; x += 22 * s) { ctx.fillStyle = "#ffffff"; ctx.fillRect(x, h * 0.44, 3 * s, 14 * s); } // as torres de luz do estádio
        ctx.fillStyle = "#0f2a12"; ctx.fillRect(0, py, w, h - py);
      });
      const abre = ease.out(span(t, 0.2, 1.4));
      for (let i = 0; i < 13; i++) { const a = -Math.PI / 2 + (i - 6) * 0.2 * abre; pena(ctx, px + Math.cos(a) * 70 * s * abre, py - 30 * s + Math.sin(a) * 70 * s * abre, s * (0.7 + abre * 0.3), a + Math.PI / 2); }
      ctx.fillStyle = "#1d428a"; ctx.beginPath(); ctx.ellipse(px, py - 20 * s, 12 * s, 18 * s, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(px - 3 * s, py - 34 * s); ctx.quadraticCurveTo(px + 2 * s, py - 60 * s, px + 8 * s, py - 58 * s); ctx.lineTo(px + 4 * s, py - 34 * s); ctx.fill(); // o corpo e o pescoço
      viagem(ctx, t, L, s, px + 40 * s, py - 90 * s, 1.5, 4.5, (x, y, z, k) => pena(ctx, x, y, z, k * 6), "rgba(255,205,0,A)");
    },
  });

  /* Newcastle United — as pegas (Magpies) voam sobre a ponte do Tyne; uma delas leva o escudo */
  function pega(ctx, x, y, s, bate) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = "#111"; const a = Math.sin(bate) * 10; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.quadraticCurveTo(-14, -6 - a, -24, -2 - a); ctx.quadraticCurveTo(-12, 2, -4, 4); ctx.moveTo(4, 0); ctx.quadraticCurveTo(14, -6 - a, 24, -2 - a); ctx.quadraticCurveTo(12, 2, 4, 4); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 1, 7, 4.4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(1, 2, 4, 2.4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#111"; ctx.beginPath(); ctx.moveTo(-6, 1); ctx.lineTo(-18, 4); ctx.lineTo(-6, 4); ctx.fill(); ctx.restore();
  }
  reg("newcastle", {
    T: 4.6, ring: "220,240,255", halo: "rgba(65,182,230,A)",
    init: () => ({ pg: particles(391, 5) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => {
        sky(ctx, w, h, [[0, "#0d0d10"], [0.6, "#2c3a4a"], [1, "#8fb7d4"]]);
        const by = h * 0.62; ctx.strokeStyle = "#0a0a0c"; ctx.lineWidth = 6 * s; ctx.beginPath(); ctx.moveTo(w * 0.08, by); ctx.quadraticCurveTo(w * 0.45, h * 0.08, w * 0.82, by); ctx.stroke(); // o arco verde da ponte do Tyne
        ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(-10, by); ctx.lineTo(w + 10, by); ctx.stroke(); ctx.lineWidth = 1.4;
        for (let i = 1; i < 14; i++) { const x = lerp(w * 0.08, w * 0.82, i / 14), y = by - Math.sin((i / 14) * Math.PI) * (by - h * 0.32); ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x, y); ctx.stroke(); }
        for (const x of [0.06, 0.84]) { ctx.fillStyle = "#1a1a1e"; ctx.fillRect(w * x - 10 * s, by - 40 * s, 22 * s, h); }
      });
      waves(ctx, t, w, h, 0.78, 2.6, "#1c2632", 0.6); shimmer(ctx, t, w, h, 0.79, 0.95, "rgba(180,220,255,A)", 40);
      for (const [i, p] of d.pg.entries()) { const q = span(t, i * 0.15, 3.6); if (q > 0 && q < 1) pega(ctx, lerp(-40, w + 40, q), h * (0.22 + p.y * 0.2) + Math.sin(q * 8 + i) * 10, s * 1.1, t * 9 + i); }
      viagem(ctx, t, L, s, w * 0.66, h * 0.24, 1.5, 4.5, (x, y, z) => pega(ctx, x, y, z * 1.2, t * 10), "rgba(65,182,230,A)");
    },
  });

  /* Nottingham Forest — a floresta de Sherwood à noite; o arco se curva e a flecha voa até o escudo */
  reg("nottingham-forest", {
    T: 4.6, ring: "255,220,210", halo: "rgba(221,0,0,A)",
    init: () => ({ va: particles(401, 50) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => {
        sky(ctx, w, h, [[0, "#04100a"], [0.7, "#123a22"], [1, "#2a5a30"]]);
        for (let c = 0; c < 3; c++) for (let i = 0; i < 9; i++) { const x = (i / 8) * w + (c * 37) % 60 + m.x * -(2 + c * 3), base = h * (0.8 + c * 0.06), alt = (90 + ((i * 53 + c * 31) % 60)) * s; ctx.fillStyle = ["#0b2416", "#081c11", "#04110a"][c]; ctx.fillRect(x - 4 * s, base - alt * 0.4, 8 * s, alt * 0.4 + 20); ctx.beginPath(); ctx.arc(x, base - alt * 0.55, alt * 0.35, 0, TAU); ctx.fill(); } // carvalhos em três planos
      });
      for (const p of d.va) { const q = ((t * 0.2 * p.v + p.y) % 1 + 1) % 1; ctx.fillStyle = `rgba(200,255,150,${0.6 * Math.abs(Math.sin(t * 3 + p.p))})`; ctx.fillRect(p.x * w, h * (0.3 + q * 0.5), 2, 2); } // vaga-lumes
      const ax = w * 0.64, ay = h * 0.62, tensao = ease.inOut(span(t, 0.3, 1.4)) * (1 - span(t, 1.45, 1.55));
      ctx.strokeStyle = "#7a4a22"; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(ax, ay - 60 * s); ctx.quadraticCurveTo(ax + 40 * s, ay, ax, ay + 60 * s); ctx.stroke(); // o arco
      ctx.strokeStyle = "#e8e0d0"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(ax, ay - 60 * s); ctx.lineTo(ax - tensao * 30 * s, ay); ctx.lineTo(ax, ay + 60 * s); ctx.stroke();
      const flecha = (x, y, z) => { ctx.strokeStyle = "#e8d5b0"; ctx.lineWidth = 2.4 * z; ctx.beginPath(); ctx.moveTo(x - 30 * z, y); ctx.lineTo(x + 18 * z, y); ctx.stroke(); ctx.fillStyle = "#dd0000"; ctx.beginPath(); ctx.moveTo(x + 24 * z, y); ctx.lineTo(x + 14 * z, y - 5 * z); ctx.lineTo(x + 14 * z, y + 5 * z); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillRect(x - 32 * z, y - 4 * z, 6 * z, 8 * z); };
      if (t < 1.5) flecha(ax + 10 * s - tensao * 30 * s, ay, s);
      viagem(ctx, t, L, s, ax + 20 * s, ay, 1.5, 4.5, (x, y, z) => flecha(x, y, z), "rgba(221,0,0,A)");
    },
  });

  /* Sunderland — os estaleiros do rio Wear à noite; o guindaste ergue a peça de aço em brasa que vira o escudo */
  reg("sunderland", {
    T: 4.6, ring: "255,220,210", halo: "rgba(235,23,43,A)",
    init: () => ({ fa: particles(411, 60) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), gx = w * 0.5, gy = h * 0.72;
      fundo(() => {
        sky(ctx, w, h, [[0, "#0b0607"], [0.6, "#3a0c10"], [1, "#7a1a1c"]]);
        ctx.fillStyle = "#140a0a"; ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.72); ctx.lineTo(w * 0.95, h * 0.72); ctx.lineTo(w * 0.92, h * 0.6); ctx.lineTo(w * 0.56, h * 0.62); ctx.fill(); // o casco no dique
        for (const x of [0.62, 0.78]) { ctx.strokeStyle = "#1a0d0d"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(w * x, h * 0.72); ctx.lineTo(w * x, h * 0.3); ctx.lineTo(w * x + 70 * s, h * 0.34); ctx.stroke(); }
      });
      waves(ctx, t, w, h, 0.78, 2.4, "#1a0a0c", 0.5); shimmer(ctx, t, w, h, 0.79, 0.95, "rgba(255,120,90,A)", 40);
      const sobe = ease.inOut(span(t, 0.2, 1.5)), braco = -0.25 + sobe * 0.15;
      ctx.strokeStyle = "#eb172b"; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy - 130 * s); ctx.stroke(); // o guindaste vermelho
      const px = gx + Math.cos(braco) * 120 * s, py = gy - 130 * s + Math.sin(braco) * 120 * s; ctx.beginPath(); ctx.moveTo(gx - 30 * s, gy - 130 * s); ctx.lineTo(px, py); ctx.stroke();
      const cy = lerp(gy - 10 * s, py + 30 * s, sobe); ctx.strokeStyle = "#ddd"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, cy); ctx.stroke();
      const peca = (x, y, z) => { glow(ctx, x, y, 30 * z, "rgba(255,120,60,A)", 0.8); ctx.fillStyle = "#ff8a4a"; ctx.fillRect(x - 12 * z, y - 5 * z, 24 * z, 10 * z); };
      if (t < 1.6) peca(px, cy + 6 * s, s);
      for (const p of d.fa) { const q = ((t * 0.6 * p.v + p.y) % 1 + 1) % 1; ctx.fillStyle = `rgba(255,${150 + p.s * 50},80,${0.7 * (1 - q)})`; ctx.fillRect(w * 0.7 + (p.x - 0.5) * 120 * s, h * 0.62 - q * 90 * s, 2, 2); } // fagulhas da solda
      viagem(ctx, t, L, s, px, cy + 6 * s, 1.6, 4.5, (x, y, z) => peca(x, y, z), "rgba(255,120,60,A)");
    },
  });
})();
