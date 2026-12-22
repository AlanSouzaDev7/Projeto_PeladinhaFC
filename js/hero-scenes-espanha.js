/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 71498c854a · Entre Linhas */
/* ==========================================================================
   Entre Linhas — Espanha: cena de abertura de cada clube da LaLiga (cadastro e GOL! em js/clubes-espanha.js)
   Mesma linguagem da Série A e da Inglaterra: céu em camadas, paralaxe, partículas e um personagem que viaja até formar o
   escudo, em cerca de 4,6 s. Desenhos próprios em canvas, sem foto e sem copiar o escudo de ninguém.
   Clube ainda não aprovado pelo dono só aparece na prévia (CLUBES_ESPANHA via IDENTIDADES_MAO.espanha.mostra).
   ========================================================================== */
(() => {
  "use strict";
  const K = window.HERO_SCENES?.kit;
  if (!K?.pecas) return;
  const { clamp, lerp, span, ease, rand } = K;
  const { sky, glow, starfield, stars, waves, shimmer, sun, bird, particles, toCrest, ridge, drawRidge, reserva } = K.pecas;
  const mostra = (id) => window.IDENTIDADES_MAO?.espanha?.mostra(id) ?? true;
  const reg = (id, cena) => { if (mostra(id)) K.pecas.reg(id, cena); };
  const TAU = Math.PI * 2, fim = (t, a = 4.6, b = 5.1) => 1 - span(t, a, b);
  const tam = (w, h) => Math.min(h / 330, w / 560);
  // o personagem que viaja até o escudo, com rastro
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

  /* Barcelona — os cacos de cerâmica do trencadís de Gaudí se juntam num mosaico; o último caco voa até o escudo */
  const CACOS = ["#a50044", "#004d98", "#edbb00", "#f2efe6"];
  reg("barcelona", {
    T: 4.6, ring: "255,230,150", halo: "rgba(0,77,152,A)",
    init: () => ({ ca: particles(501, 46) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), cx = w * 0.7, cy = h * 0.5;
      fundo(() => { sky(ctx, w, h, [[0, "#0a0f2a"], [0.6, "#1d2a63"], [1, "#4a2a5a"]]); casario(ctx, w, h, h * 0.86, 503, "#0c1230", m.x * -4); });
      for (const [i, p] of d.ca.entries()) { // cada caco voa de longe até o lugar dele no mosaico
        const q = ease.out(span(t, 0.1 + (i % 12) * 0.05, 1.4 + (i % 12) * 0.05)), a = (i / 46) * TAU * 3, r = (20 + (i % 9) * 11) * s;
        const x = lerp(p.x * w, cx + Math.cos(a) * r, q), y = lerp(p.y * h, cy + Math.sin(a) * r * 0.75, q);
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.p * (1 - q)); ctx.fillStyle = CACOS[i % 4]; ctx.beginPath(); ctx.moveTo(-7 * s, -4 * s); ctx.lineTo(5 * s, -7 * s); ctx.lineTo(8 * s, 4 * s); ctx.lineTo(-3 * s, 7 * s); ctx.fill(); ctx.restore();
      }
      glow(ctx, cx, cy, 120 * s, "rgba(237,187,0,A)", 0.25 * span(t, 1.2, 2));
      viagem(ctx, t, L, s, cx, cy, 1.7, 4.5, (x, y, z) => { ctx.fillStyle = "#edbb00"; ctx.beginPath(); ctx.moveTo(x - 9 * z, y - 5 * z); ctx.lineTo(x + 6 * z, y - 9 * z); ctx.lineTo(x + 10 * z, y + 5 * z); ctx.lineTo(x - 4 * z, y + 9 * z); ctx.fill(); }, "rgba(237,187,0,A)");
    },
  });

  /* Real Madrid — a fonte de Cibeles à noite, onde a cidade festeja: o jato sobe e a gota iluminada vira o escudo */
  reg("real-madrid", {
    T: 4.6, ring: "255,240,200", halo: "rgba(254,190,16,A)",
    init: () => ({ st: starfield(511, 80, 0.45), go: particles(513, 60) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), fx = w * 0.68, fy = h * 0.7;
      fundo(() => {
        sky(ctx, w, h, [[0, "#02081c"], [0.7, "#0b2350"], [1, "#1f3c78"]]); stars(ctx, d.st, t, w, h, 0.5, m.x * -4);
        ctx.fillStyle = "#0a1636"; ctx.fillRect(w * 0.82, h * 0.3, w * 0.2, h); ctx.beginPath(); ctx.arc(w * 0.92, h * 0.3, 30 * s, Math.PI, 0); ctx.fill(); // o Palácio de Cibeles
      });
      ctx.fillStyle = "#cfd8e8"; ctx.beginPath(); ctx.ellipse(fx, fy + 18 * s, 110 * s, 18 * s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#3d6db5"; ctx.beginPath(); ctx.ellipse(fx, fy + 14 * s, 96 * s, 12 * s, 0, 0, TAU); ctx.fill(); // o lago
      ctx.fillStyle = "#e8e2d4"; ctx.fillRect(fx - 10 * s, fy - 40 * s, 20 * s, 54 * s); ctx.beginPath(); ctx.arc(fx, fy - 46 * s, 12 * s, 0, TAU); ctx.fill(); // a estátua
      const jato = span(t, 0.2, 1.4);
      for (const p of d.go) { const q = ((t * 0.7 * p.v + p.y) % 1 + 1) % 1, a = -Math.PI / 2 + (p.x - 0.5) * 1.1, v = 110 * s * jato; ctx.fillStyle = `rgba(210,235,255,${0.6 * (1 - q)})`; ctx.fillRect(fx + Math.cos(a) * v * q, fy - 50 * s + Math.sin(a) * v * q + q * q * 90 * s, 2, 3); }
      glow(ctx, fx, fy - 60 * s, 90 * s, "rgba(254,190,16,A)", 0.35 * jato);
      viagem(ctx, t, L, s, fx, fy - 110 * s, 1.5, 4.5, (x, y, z) => { glow(ctx, x, y, 28 * z, "rgba(254,220,120,A)", 0.9); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(x, y - 9 * z); ctx.quadraticCurveTo(x + 7 * z, y + 2 * z, x, y + 6 * z); ctx.quadraticCurveTo(x - 7 * z, y + 2 * z, x, y - 9 * z); ctx.fill(); }, "rgba(254,190,16,A)");
    },
  });

  /* Atlético de Madrid — o tear dos colchões (Colchoneros): o tecido listrado desenrola e o rolo voa até o escudo */
  reg("atletico-de-madrid", {
    T: 4.6, ring: "255,220,220", halo: "rgba(203,53,36,A)",
    init: () => ({ st: starfield(521, 60, 0.4) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), x0 = w * 0.5, y0 = h * 0.62;
      fundo(() => { sky(ctx, w, h, [[0, "#0d0d22"], [0.6, "#272e61"], [1, "#5a2030"]]); stars(ctx, d.st, t, w, h, 0.5, 0); casario(ctx, w, h, h * 0.8, 523, "#12142e", m.x * -5); });
      const abre = ease.out(span(t, 0.2, 1.6)), larg = abre * w * 0.42;
      for (let x = 0; x < larg; x += 12 * s) { ctx.fillStyle = Math.floor(x / (12 * s)) % 2 ? "#ffffff" : "#cb3524"; ctx.fillRect(x0 + x, y0 - 30 * s, 12 * s, 60 * s); } // o tecido listrado
      ctx.fillStyle = "#8a2416"; ctx.beginPath(); ctx.arc(x0 + larg, y0, 32 * s, 0, TAU); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x0 + larg, y0, 24 * s, 0, TAU); ctx.stroke();
      viagem(ctx, t, L, s, x0 + larg, y0, 1.6, 4.5, (x, y, z, k) => { ctx.save(); ctx.translate(x, y); ctx.rotate(k * 8); ctx.fillStyle = "#cb3524"; ctx.beginPath(); ctx.arc(0, 0, 12 * z, 0, TAU); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, 0, 8 * z, 0, 4.5); ctx.stroke(); ctx.restore(); }, "rgba(203,53,36,A)");
    },
  });

  /* Betis — as laranjeiras à beira do Guadalquivir, com a Torre del Oro; uma laranja cai e voa até o escudo */
  const laranja = (ctx, x, y, s) => { const g = ctx.createRadialGradient(x - 3 * s, y - 3 * s, 1, x, y, 11 * s); g.addColorStop(0, "#ffc06a"); g.addColorStop(1, "#e06a00"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 10 * s, 0, TAU); ctx.fill(); ctx.fillStyle = "#1f7a32"; ctx.beginPath(); ctx.ellipse(x + 5 * s, y - 10 * s, 6 * s, 3 * s, -0.5, 0, TAU); ctx.fill(); };
  reg("betis", {
    T: 4.6, ring: "220,255,220", halo: "rgba(0,149,76,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h);
      fundo(() => {
        sky(ctx, w, h, [[0, "#0f2b2e"], [0.6, "#2f7a5e"], [1, "#f2c07a"]]);
        const tx = w * 0.84; ctx.fillStyle = "#c79a4a"; ctx.beginPath(); ctx.moveTo(tx - 26 * s, h * 0.7); for (let i = 0; i <= 12; i++) { const a = (i / 12) * TAU; ctx.lineTo(tx + Math.cos(a) * 26 * s, h * 0.7 - 70 * s); } ctx.lineTo(tx + 26 * s, h * 0.7); ctx.fill(); ctx.fillRect(tx - 14 * s, h * 0.7 - 100 * s, 28 * s, 30 * s); // a Torre del Oro
        for (let i = 0; i < 4; i++) { const x = w * (0.52 + i * 0.07); ctx.fillStyle = "#3b2a18"; ctx.fillRect(x - 3 * s, h * 0.58, 6 * s, h * 0.14); ctx.fillStyle = "#1a5a2c"; ctx.beginPath(); ctx.arc(x, h * 0.56, 26 * s, 0, TAU); ctx.fill(); for (let k = 0; k < 4; k++) laranja(ctx, x + Math.cos(k * 1.7) * 14 * s, h * 0.56 + Math.sin(k * 1.7) * 12 * s, s * 0.5); }
      });
      waves(ctx, t, w, h, 0.74, 2.4, "#1f4f4a", 0.6); shimmer(ctx, t, w, h, 0.75, 0.95, "rgba(255,220,150,A)", 50);
      const cai = ease.in ? ease.in(span(t, 0.5, 1.4)) : span(t, 0.5, 1.4), x0 = w * 0.66, y0 = h * 0.56 + cai * 50 * s;
      if (t < 1.5) laranja(ctx, x0, y0, s);
      viagem(ctx, t, L, s, x0, y0, 1.4, 4.5, (x, y, z) => laranja(ctx, x, y, z), "rgba(255,160,60,A)");
    },
  });

  /* Sevilla — a Giralda à noite: o sino toca, o Giraldillo gira no alto e o brilho dele voa até o escudo */
  reg("sevilla", {
    T: 4.6, ring: "255,230,220", halo: "rgba(215,25,32,A)",
    init: () => ({ st: starfield(541, 90, 0.5) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), gx = w * 0.7, base = h * 0.9;
      fundo(() => {
        sky(ctx, w, h, [[0, "#150307"], [0.6, "#4a0d14"], [1, "#a8323a"]]); stars(ctx, d.st, t, w, h, 0.5, m.x * -3);
        ctx.fillStyle = "#2a0a0d"; ctx.fillRect(gx - 24 * s, base - 190 * s, 48 * s, 190 * s); ctx.fillRect(gx - 18 * s, base - 236 * s, 36 * s, 46 * s); ctx.fillRect(gx - 11 * s, base - 266 * s, 22 * s, 30 * s); // a Giralda
        for (let y = base - 180 * s; y < base - 20 * s; y += 26 * s) { ctx.fillStyle = "rgba(255,190,120,.35)"; ctx.fillRect(gx - 6 * s, y, 12 * s, 14 * s); }
        casario(ctx, w, h, base, 543, "#1a0608", 0);
      });
      const top = base - 272 * s, giro = t * 3;
      ctx.save(); ctx.translate(gx, top); ctx.scale(Math.cos(giro), 1); ctx.fillStyle = "#f2d38a"; ctx.beginPath(); ctx.moveTo(0, -16 * s); ctx.lineTo(10 * s, -4 * s); ctx.lineTo(0, 2 * s); ctx.lineTo(-10 * s, -4 * s); ctx.fill(); ctx.restore(); // o Giraldillo
      const sino = Math.max(0, Math.sin(t * 7)) * (1 - span(t, 1, 1.6)); glow(ctx, gx, base - 213 * s, 70 * s, "rgba(255,200,120,A)", 0.4 * sino);
      viagem(ctx, t, L, s, gx, top - 6 * s, 1.5, 4.5, (x, y, z) => { glow(ctx, x, y, 30 * z, "rgba(255,210,140,A)", 0.9); ctx.fillStyle = "#f2d38a"; ctx.beginPath(); ctx.moveTo(x, y - 9 * z); ctx.lineTo(x + 6 * z, y); ctx.lineTo(x, y + 9 * z); ctx.lineTo(x - 6 * z, y); ctx.fill(); }, "rgba(215,25,32,A)");
    },
  });

  /* Villarreal — o Submarino Amarelo emerge no Mediterrâneo; as bolhas sobem e a maior vira o escudo */
  reg("villarreal", {
    T: 4.6, ring: "255,250,180", halo: "rgba(255,225,20,A)",
    init: () => ({ bo: particles(551, 50) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), sx = w * 0.66;
      fundo(() => sky(ctx, w, h, [[0, "#ffd76a"], [0.45, "#3f9fd0"], [1, "#04314f"]]));
      waves(ctx, t, w, h, 0.48, 3, "rgba(10,80,130,.85)", 0.8); shimmer(ctx, t, w, h, 0.49, 0.6, "rgba(255,255,255,A)", 40);
      const sobe = ease.out(span(t, 0.2, 1.6)), sy = lerp(h * 0.86, h * 0.56, sobe);
      ctx.fillStyle = "#ffe114"; ctx.beginPath(); ctx.ellipse(sx, sy, 110 * s, 26 * s, 0, 0, TAU); ctx.fill(); // o casco amarelo
      ctx.fillRect(sx - 18 * s, sy - 50 * s, 36 * s, 30 * s); ctx.fillStyle = "#005187"; ctx.fillRect(sx - 2 * s, sy - 78 * s, 5 * s, 30 * s); ctx.fillRect(sx - 2 * s, sy - 78 * s, 18 * s, 5 * s);
      for (let i = -2; i <= 2; i++) { ctx.fillStyle = "#005187"; ctx.beginPath(); ctx.arc(sx + i * 34 * s, sy, 6 * s, 0, TAU); ctx.fill(); }
      for (const p of d.bo) { const q = ((t * 0.25 * p.v + p.y) % 1 + 1) % 1; ctx.strokeStyle = `rgba(220,245,255,${0.6 * (1 - q)})`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(w * (0.45 + p.x * 0.45), h - q * h * 0.5, 2 + p.s * 3, 0, TAU); ctx.stroke(); }
      viagem(ctx, t, L, s, sx + 14 * s, sy - 80 * s, 1.6, 4.5, (x, y, z) => { ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(x, y, 10 * z, 0, TAU); ctx.stroke(); ctx.fillStyle = "rgba(255,225,20,.5)"; ctx.fill(); }, "rgba(255,225,20,A)");
    },
  });

  /* Real Sociedad — a baía da Concha em San Sebastián; a onda quebra e a espuma vira o escudo */
  reg("real-sociedad", {
    T: 4.6, ring: "220,240,255", halo: "rgba(0,103,177,A)",
    init: () => ({ es: particles(561, 60) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => {
        sky(ctx, w, h, [[0, "#0b2a52"], [0.6, "#3c7fc0"], [1, "#cfe6f7"]]);
        drawRidge(ctx, ridge(563, 0.62, 0.12, 8), w, h, "#1d4a2c", m.x * -5); // os montes Urgull e Igueldo
        ctx.fillStyle = "#f2e6c4"; ctx.beginPath(); ctx.ellipse(w * 0.62, h * 0.8, w * 0.4, h * 0.06, 0, Math.PI, 0); ctx.fill(); // a praia em concha
      });
      waves(ctx, t, w, h, 0.82, 4, "#1d5e9a", 1.2); shimmer(ctx, t, w, h, 0.83, 0.97, "rgba(255,255,255,A)", 70);
      const onda = span(t, 0.4, 1.6), ox = lerp(w * 0.95, w * 0.62, onda), oy = h * 0.76;
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.arc(ox, oy, 40 * s, Math.PI, Math.PI * 1.9); ctx.stroke();
      for (const p of d.es) { const q = span(t, 1.4 + p.y * 0.4, 2.4 + p.y * 0.4); if (q <= 0 || q >= 1) continue; ctx.fillStyle = `rgba(255,255,255,${1 - q})`; ctx.fillRect(w * 0.62 + (p.x - 0.5) * 80 * s * q * 3, oy - q * 60 * s * p.v, 2.4, 2.4); }
      viagem(ctx, t, L, s, w * 0.62, oy - 30 * s, 1.6, 4.5, (x, y, z) => { glow(ctx, x, y, 26 * z, "rgba(255,255,255,A)", 0.9); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 6 * z, 0, TAU); ctx.fill(); }, "rgba(200,230,255,A)");
    },
  });

  /* Athletic Bilbao — o arco de San Mamés, a Catedral, acende à beira da ria; a luz percorre o arco e sobe até o escudo */
  reg("athletic-bilbao", {
    T: 4.6, ring: "255,220,220", halo: "rgba(238,37,35,A)",
    init: () => ({ st: starfield(571, 70, 0.4) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), ax = w * 0.66, ay = h * 0.7;
      fundo(() => { sky(ctx, w, h, [[0, "#070609"], [0.6, "#2a0d10"], [1, "#5a1418"]]); stars(ctx, d.st, t, w, h, 0.4, 0); drawRidge(ctx, ridge(573, 0.66, 0.1, 9), w, h, "#140a0c", m.x * -4); });
      waves(ctx, t, w, h, 0.84, 2, "#1a0a0c", 0.5); shimmer(ctx, t, w, h, 0.85, 0.97, "rgba(255,120,110,A)", 40);
      const acende = span(t, 0.3, 1.8);
      ctx.strokeStyle = "#ee2523"; ctx.lineWidth = 6 * s; ctx.beginPath(); ctx.arc(ax, ay, 120 * s, Math.PI, Math.PI + Math.PI * acende); ctx.stroke(); // o arco
      ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 1.4; for (let i = 1; i < 12; i++) { const a = Math.PI + (i / 12) * Math.PI; if (i / 12 > acende) break; ctx.beginPath(); ctx.moveTo(ax + Math.cos(a) * 120 * s, ay + Math.sin(a) * 120 * s); ctx.lineTo(ax + Math.cos(a) * 120 * s, ay); ctx.stroke(); }
      ctx.fillStyle = "#1a0a0c"; ctx.fillRect(ax - 140 * s, ay, 280 * s, 16 * s);
      const pa = Math.PI + Math.PI * acende, px = ax + Math.cos(pa) * 120 * s, py = ay + Math.sin(pa) * 120 * s;
      glow(ctx, px, py, 40 * s, "rgba(255,140,120,A)", 0.8 * (1 - span(t, 1.8, 2.2)));
      viagem(ctx, t, L, s, ax, ay - 120 * s, 1.8, 4.5, (x, y, z) => { glow(ctx, x, y, 30 * z, "rgba(255,120,110,A)", 0.9); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 5 * z, 0, TAU); ctx.fill(); }, "rgba(238,37,35,A)");
    },
  });

  /* Alavés — a horta verde de Álava; a vagem se abre e uma fava (dos Babazorros) voa até o escudo */
  reg("alaves", {
    T: 4.6, ring: "220,240,255", halo: "rgba(7,97,175,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), vx = w * 0.66, vy = h * 0.6;
      fundo(() => {
        sky(ctx, w, h, [[0, "#0b2a5a"], [0.6, "#4a8ad0"], [1, "#d8ecf7"]]);
        drawRidge(ctx, ridge(581, 0.66, 0.14, 7), w, h, "#2f6b34", m.x * -4); drawRidge(ctx, ridge(583, 0.78, 0.08, 10), w, h, "#245a29", m.x * -8);
        for (let i = 0; i < 8; i++) { ctx.fillStyle = "#1c4a20"; ctx.fillRect(w * (0.45 + i * 0.07), h * 0.82, 3 * s, h * 0.18); }
      });
      const abre = ease.out(span(t, 0.3, 1.4));
      ctx.save(); ctx.translate(vx, vy); ctx.fillStyle = "#4f9d3a";
      ctx.beginPath(); ctx.ellipse(0, -abre * 8 * s, 60 * s, 14 * s, -0.2, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, abre * 8 * s, 60 * s, 14 * s, -0.2, 0, Math.PI); ctx.fill();
      ctx.fillStyle = "#b8d98a"; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(i * 20 * s, -i * 4 * s, 9 * s, 7 * s, 0, 0, TAU); ctx.fill(); } ctx.restore();
      viagem(ctx, t, L, s, vx + 40 * s, vy - 8 * s, 1.4, 4.5, (x, y, z) => { ctx.fillStyle = "#b8d98a"; ctx.beginPath(); ctx.ellipse(x, y, 9 * z, 7 * z, 0.3, 0, TAU); ctx.fill(); ctx.strokeStyle = "#2f6b34"; ctx.lineWidth = 1.4; ctx.stroke(); }, "rgba(7,97,175,A)");
    },
  });

  /* Espanyol — os periquitos voam entre as palmeiras de Barcelona; um deles leva o escudo */
  const periquito = (ctx, x, y, s, bate) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); const a = Math.sin(bate) * 8; ctx.fillStyle = "#3fb4e8"; ctx.beginPath(); ctx.moveTo(-2, 0); ctx.quadraticCurveTo(-12, -8 - a, -22, -2 - a); ctx.quadraticCurveTo(-10, 2, -2, 4); ctx.moveTo(2, 0); ctx.quadraticCurveTo(12, -8 - a, 22, -2 - a); ctx.quadraticCurveTo(10, 2, 2, 4); ctx.fill(); ctx.fillStyle = "#007fc8"; ctx.beginPath(); ctx.ellipse(0, 2, 8, 5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.arc(7, -1, 3.4, 0, TAU); ctx.fill(); ctx.fillStyle = "#007fc8"; ctx.fillRect(-16, 2, 10, 2.4); ctx.restore(); };
  reg("espanyol", {
    T: 4.6, ring: "220,240,255", halo: "rgba(0,127,200,A)",
    init: () => ({ pq: particles(591, 6) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => {
        sky(ctx, w, h, [[0, "#0a3a6a"], [0.6, "#5aa6d8"], [1, "#fde2b0"]]);
        for (let i = 0; i < 5; i++) { const x = w * (0.5 + i * 0.11), y = h * (0.86 - (i % 2) * 0.04); ctx.strokeStyle = "#4a3320"; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(x, h); ctx.quadraticCurveTo(x + 10 * s, y - 60 * s, x, y - 120 * s); ctx.stroke(); ctx.strokeStyle = "#1d6b3a"; ctx.lineWidth = 4 * s; for (const a of [-2.4, -1.9, -1.2, -0.7, -0.2]) { ctx.beginPath(); ctx.moveTo(x, y - 120 * s); ctx.quadraticCurveTo(x + Math.cos(a) * 30 * s, y - 120 * s + Math.sin(a) * 30 * s - 10 * s, x + Math.cos(a) * 50 * s, y - 120 * s + Math.sin(a) * 40 * s + 20 * s); ctx.stroke(); } } // as palmeiras
      });
      for (const [i, p] of d.pq.entries()) { const q = span(t, i * 0.12, 3.4); if (q > 0 && q < 1) periquito(ctx, lerp(w * 0.4, w * 1.05, q), h * (0.25 + p.y * 0.25) + Math.sin(q * 9 + i) * 12, s * 1.1, t * 12 + i); }
      viagem(ctx, t, L, s, w * 0.62, h * 0.3, 1.5, 4.5, (x, y, z) => periquito(ctx, x, y, z * 1.2, t * 12), "rgba(0,127,200,A)");
    },
  });

  /* Rayo Vallecano — o temporal sobre Vallecas: o raio cai sobre o bairro e a faísca sobe até o escudo */
  reg("rayo-vallecano", {
    T: 4.6, ring: "255,230,220", halo: "rgba(229,48,39,A)",
    init: () => ({ ch: particles(601, 80) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), rx = w * 0.68, clarao = span(t, 1.0, 1.1) * (1 - span(t, 1.1, 1.8));
      fundo(() => { sky(ctx, w, h, [[0, "#06070c"], [0.6, "#1c1e2a"], [1, "#3a2a2e"]]); casario(ctx, w, h, h * 0.86, 603, "#0b0c12", m.x * -5); });
      for (const p of d.ch) { const q = ((t * 1.6 * p.v + p.y) % 1 + 1) % 1; ctx.strokeStyle = "rgba(180,190,210,.35)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x * w + q * 20, q * h); ctx.lineTo(p.x * w + q * 20 + 4, q * h + 12); ctx.stroke(); } // chuva
      if (clarao > 0.01) { ctx.fillStyle = `rgba(255,240,240,${0.35 * clarao})`; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = `rgba(255,255,255,${clarao})`; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(rx - 30 * s, 0); ctx.lineTo(rx + 10 * s, h * 0.3); ctx.lineTo(rx - 14 * s, h * 0.38); ctx.lineTo(rx + 20 * s, h * 0.8); ctx.stroke(); ctx.strokeStyle = `rgba(229,48,39,${clarao})`; ctx.lineWidth = 9 * s; ctx.globalAlpha = 0.4; ctx.stroke(); ctx.globalAlpha = 1; }
      viagem(ctx, t, L, s, rx + 20 * s, h * 0.8, 1.5, 4.5, (x, y, z) => { glow(ctx, x, y, 30 * z, "rgba(255,120,100,A)", 0.9); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(x + 4 * z, y - 10 * z); ctx.lineTo(x - 5 * z, y + 2 * z); ctx.lineTo(x + 1 * z, y + 2 * z); ctx.lineTo(x - 3 * z, y + 10 * z); ctx.lineTo(x + 6 * z, y - 2 * z); ctx.lineTo(x, y - 2 * z); ctx.fill(); }, "rgba(229,48,39,A)");
    },
  });

  /* Racing de Santander — a baía de Santander e o Palácio da Magdalena; o veleiro corta o mar e a vela leva o escudo */
  reg("racing-de-santander", {
    T: 4.6, ring: "220,255,230", halo: "rgba(0,169,79,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h);
      fundo(() => {
        sky(ctx, w, h, [[0, "#0d3a4a"], [0.6, "#4f9ab8"], [1, "#e0f0f2"]]);
        const px = w * 0.86; ctx.fillStyle = "#1f3a2a"; ctx.beginPath(); ctx.ellipse(px, h * 0.68, 90 * s, 20 * s, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = "#e8dcc4"; ctx.fillRect(px - 40 * s, h * 0.6, 80 * s, 26 * s); ctx.fillStyle = "#6a3a2a"; ctx.beginPath(); ctx.moveTo(px - 46 * s, h * 0.6); ctx.lineTo(px, h * 0.56); ctx.lineTo(px + 46 * s, h * 0.6); ctx.fill(); // o Palácio da Magdalena
      });
      waves(ctx, t, w, h, 0.7, 3, "#2a6e8a", 1); shimmer(ctx, t, w, h, 0.71, 0.96, "rgba(255,255,255,A)", 60);
      const bx = lerp(w * 0.4, w * 0.66, ease.inOut(span(t, 0, 2))), by = h * 0.78 + Math.sin(t * 2) * 3;
      ctx.fillStyle = "#111"; ctx.beginPath(); ctx.moveTo(bx - 34 * s, by); ctx.lineTo(bx + 30 * s, by); ctx.lineTo(bx + 22 * s, by + 8 * s); ctx.lineTo(bx - 26 * s, by + 8 * s); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.moveTo(bx, by - 2); ctx.lineTo(bx, by - 70 * s); ctx.lineTo(bx - 30 * s, by - 2); ctx.fill(); ctx.fillStyle = "#00a94f"; ctx.beginPath(); ctx.moveTo(bx + 3, by - 2); ctx.lineTo(bx + 3, by - 60 * s); ctx.lineTo(bx + 26 * s, by - 2); ctx.fill();
      viagem(ctx, t, L, s, bx, by - 70 * s, 1.9, 4.5, (x, y, z) => { ctx.fillStyle = "#00a94f"; ctx.beginPath(); ctx.moveTo(x, y - 12 * z); ctx.lineTo(x + 10 * z, y + 8 * z); ctx.lineTo(x - 2 * z, y + 8 * z); ctx.fill(); }, "rgba(0,169,79,A)");
    },
  });

  /* Deportivo La Coruña — a Torre de Hércules, o farol romano: o facho gira sobre o Atlântico e o feixe leva o escudo */
  reg("deportivo-la-coruna", {
    T: 4.6, ring: "220,235,255", halo: "rgba(27,95,170,A)",
    init: () => ({ st: starfield(621, 90, 0.5) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), tx = w * 0.72, tb = h * 0.78, topo = tb - 160 * s;
      fundo(() => {
        sky(ctx, w, h, [[0, "#020814"], [0.7, "#0d2448"], [1, "#1b5faa"]]); stars(ctx, d.st, t, w, h, 0.6, m.x * -3);
        drawRidge(ctx, ridge(623, 0.8, 0.05, 6), w, h, "#0a1426", 0);
        ctx.fillStyle = "#cfc6b4"; ctx.beginPath(); ctx.moveTo(tx - 26 * s, tb); ctx.lineTo(tx - 20 * s, topo); ctx.lineTo(tx + 20 * s, topo); ctx.lineTo(tx + 26 * s, tb); ctx.fill(); // a torre
        ctx.fillRect(tx - 12 * s, topo - 26 * s, 24 * s, 26 * s); for (let y = topo + 20 * s; y < tb - 10 * s; y += 30 * s) { ctx.fillStyle = "#3a3428"; ctx.fillRect(tx - 4 * s, y, 8 * s, 12 * s); }
      });
      waves(ctx, t, w, h, 0.86, 3, "#0b2242", 0.9);
      const a = Math.PI + t * 1.2, ly = topo - 14 * s;
      ctx.save(); ctx.globalCompositeOperation = "lighter"; const g = ctx.createLinearGradient(tx, ly, tx + Math.cos(a) * w, ly + Math.sin(a) * w * 0.2); g.addColorStop(0, "rgba(255,240,190,.5)"); g.addColorStop(1, "rgba(255,240,190,0)"); ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(tx, ly); ctx.lineTo(tx + Math.cos(a - 0.08) * w, ly + Math.sin(a - 0.08) * w * 0.25); ctx.lineTo(tx + Math.cos(a + 0.08) * w, ly + Math.sin(a + 0.08) * w * 0.25); ctx.fill(); ctx.restore();
      glow(ctx, tx, ly, 40 * s, "rgba(255,240,190,A)", 0.9);
      viagem(ctx, t, L, s, tx, ly, 1.6, 4.5, (x, y, z) => { glow(ctx, x, y, 34 * z, "rgba(255,240,190,A)", 0.9); ctx.fillStyle = "#fff8e0"; ctx.beginPath(); ctx.arc(x, y, 6 * z, 0, TAU); ctx.fill(); }, "rgba(27,95,170,A)");
    },
  });

  /* Osasuna — a festa de San Fermín em Pamplona: os foguetes sobem e o lenço vermelho voa até o escudo */
  const lenco = (ctx, x, y, s, r) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = "#d91a21"; ctx.beginPath(); ctx.moveTo(-16 * s, -8 * s); ctx.quadraticCurveTo(0, -2 * s, 16 * s, -8 * s); ctx.lineTo(0, 14 * s); ctx.fill(); ctx.restore(); };
  reg("osasuna", {
    T: 4.6, ring: "255,230,230", halo: "rgba(217,26,33,A)",
    init: () => ({ fo: particles(631, 36) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => {
        sky(ctx, w, h, [[0, "#04081a"], [0.6, "#0a346f"], [1, "#2a4a8a"]]);
        const r = rand(633); let x = w * 0.42; while (x < w + 20) { const bw = 40 + r() * 30, bh = h * (0.2 + r() * 0.1); ctx.fillStyle = "#081430"; ctx.fillRect(x, h * 0.9 - bh, bw, bh + 40); for (let yy = h * 0.9 - bh + 10; yy < h * 0.88; yy += 18) { ctx.fillStyle = "#d91a21"; ctx.fillRect(x + 6, yy, bw - 12, 3); } x += bw + 3; } // varandas com faixas vermelhas
      });
      for (const p of d.fo) { const q = span(t, 0.2 + p.y * 1.4, 1.2 + p.y * 1.4); if (q <= 0 || q >= 1) continue; const cx = w * (0.5 + p.x * 0.45), cy = h * (0.15 + p.v * 0.2), r = q * 46 * s; ctx.fillStyle = `rgba(${p.s > 1 ? "255,240,240" : "217,26,33"},${1 - q})`; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ctx.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.4, 2.4); } }
      const x0 = w * 0.66, y0 = h * 0.62 - span(t, 0.4, 1.4) * 40 * s;
      if (t < 1.5) lenco(ctx, x0, y0, s, Math.sin(t * 5) * 0.3);
      viagem(ctx, t, L, s, x0, y0, 1.4, 4.5, (x, y, z, k) => lenco(ctx, x, y, z, Math.sin(k * 10) * 0.4), "rgba(217,26,33,A)");
    },
  });

  /* Valencia — a noite das Fallas: o monumento de papel arde e a fagulha mais alta sobe até o escudo */
  reg("valencia", {
    T: 4.6, ring: "255,220,180", halo: "rgba(238,53,36,A)",
    init: () => ({ fa: particles(641, 90) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), fx = w * 0.68, fy = h * 0.86;
      fundo(() => { sky(ctx, w, h, [[0, "#0a0504"], [0.6, "#3a120a"], [1, "#7a2a10"]]); casario(ctx, w, h, h * 0.9, 643, "#140806", m.x * -4); });
      const arde = span(t, 0.2, 1.4);
      ctx.fillStyle = "#e8d6b0"; ctx.beginPath(); ctx.moveTo(fx - 50 * s, fy); ctx.lineTo(fx - 20 * s, fy - 120 * s); ctx.lineTo(fx + 20 * s, fy - 120 * s); ctx.lineTo(fx + 50 * s, fy); ctx.fill(); ctx.beginPath(); ctx.arc(fx, fy - 140 * s, 22 * s, 0, TAU); ctx.fill(); // o monumento de papel
      for (let i = 0; i < 26; i++) { const q = ((t * 1.4 + i * 0.13) % 1 + 1) % 1, x = fx + Math.sin(i * 2.1 + t * 4) * 40 * s * (1 - q), y = fy - q * 190 * s * arde; ctx.fillStyle = `rgba(255,${120 + (i % 5) * 25},40,${0.6 * arde * (1 - q)})`; ctx.beginPath(); ctx.arc(x, y, (14 - q * 10) * s, 0, TAU); ctx.fill(); }
      glow(ctx, fx, fy - 80 * s, 160 * s, "rgba(255,140,60,A)", 0.4 * arde);
      for (const p of d.fa) { const q = ((t * 0.5 * p.v + p.y) % 1 + 1) % 1; ctx.fillStyle = `rgba(255,${160 + p.s * 40},80,${0.7 * (1 - q) * arde})`; ctx.fillRect(fx + (p.x - 0.5) * 140 * s, fy - 60 * s - q * h * 0.6, 2, 2); }
      viagem(ctx, t, L, s, fx, fy - 190 * s, 1.5, 4.5, (x, y, z) => { glow(ctx, x, y, 30 * z, "rgba(255,170,80,A)", 0.9); ctx.fillStyle = "#fff1c8"; ctx.beginPath(); ctx.arc(x, y, 5 * z, 0, TAU); ctx.fill(); }, "rgba(238,53,36,A)");
    },
  });

  /* Getafe — o aeródromo de Getafe, o primeiro da Espanha: o biplano decola e voa até o escudo */
  const biplano = (ctx, x, y, s, helice) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = "#005999"; ctx.beginPath(); ctx.ellipse(0, 0, 22, 5, 0, 0, TAU); ctx.fill(); ctx.fillRect(-14, -14, 28, 3); ctx.fillRect(-14, 8, 28, 3); ctx.strokeStyle = "#005999"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-8, -11); ctx.lineTo(-8, 8); ctx.moveTo(8, -11); ctx.lineTo(8, 8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(-30, -8); ctx.lineTo(-28, 2); ctx.fill(); ctx.fillStyle = "#c8102e"; ctx.fillRect(22, -8 * Math.abs(Math.sin(helice)), 2, 16 * Math.abs(Math.sin(helice))); ctx.restore(); };
  reg("getafe", {
    T: 4.6, ring: "220,240,255", halo: "rgba(0,89,153,A)",
    init: () => ({ nu: particles(651, 7) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => {
        sky(ctx, w, h, [[0, "#3a7fc0"], [0.7, "#9cc8ea"], [1, "#f2e6c8"]]);
        ctx.fillStyle = "#8a7a52"; ctx.fillRect(0, h * 0.84, w, h); ctx.fillStyle = "#5a5040"; ctx.fillRect(w * 0.45, h * 0.86, w * 0.55, 6 * s); // a pista
        ctx.fillStyle = "#3a3a42"; ctx.beginPath(); ctx.moveTo(w * 0.84, h * 0.84); ctx.lineTo(w * 0.84, h * 0.7); ctx.quadraticCurveTo(w * 0.92, h * 0.6, w * 1.0, h * 0.7); ctx.lineTo(w, h * 0.84); ctx.fill(); // o hangar
      });
      reserva(ctx, d, () => { for (const n of d.nu) { const x = ((n.x * w - t * 20 * n.v) % (w + 120) + w + 120) % (w + 120) - 60; ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.ellipse(x, h * (0.1 + n.y * 0.3), 46 * s * n.s, 12 * s, 0, 0, TAU); ctx.fill(); } });
      const k = ease.in ? ease.in(span(t, 0.2, 1.6)) : span(t, 0.2, 1.6), px = lerp(w * 0.5, w * 0.72, k), py = lerp(h * 0.84, h * 0.6, k * k);
      if (t < 1.7) biplano(ctx, px, py, s * 1.3, t * 30);
      viagem(ctx, t, L, s, px, py, 1.6, 4.5, (x, y, z) => biplano(ctx, x, y, z * 1.2, t * 30), "rgba(0,89,153,A)");
    },
  });

  /* Celta de Vigo — a ria de Vigo com as bateias e as ilhas Cíes; o trisquel celta gravado na pedra se acende e voa até o escudo */
  reg("celta-de-vigo", {
    T: 4.6, ring: "220,240,255", halo: "rgba(138,195,238,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), px = w * 0.66, py = h * 0.64;
      fundo(() => {
        sky(ctx, w, h, [[0, "#2a6aa8"], [0.6, "#8ac3ee"], [1, "#e6f3fb"]]);
        ctx.fillStyle = "#2f5a3a"; for (const [x, r] of [[0.84, 60], [0.95, 40]]) { ctx.beginPath(); ctx.ellipse(w * x, h * 0.62, r * s, 22 * s, 0, Math.PI, 0); ctx.fill(); } // as ilhas Cíes
      });
      waves(ctx, t, w, h, 0.62, 2.4, "#3a7fb0", 0.7); shimmer(ctx, t, w, h, 0.63, 0.95, "rgba(255,255,255,A)", 60);
      for (let i = 0; i < 4; i++) { const x = w * (0.46 + i * 0.12), y = h * 0.76; ctx.fillStyle = "#3a2a1a"; ctx.fillRect(x - 18 * s, y, 36 * s, 4 * s); } // as bateias de mexilhão
      ctx.fillStyle = "#8a8a86"; ctx.beginPath(); ctx.ellipse(px, py + 10 * s, 50 * s, 34 * s, 0, 0, TAU); ctx.fill(); // a pedra
      const acende = span(t, 0.3, 1.4); ctx.strokeStyle = `rgba(229,37,78,${0.3 + 0.7 * acende})`; ctx.lineWidth = 3 * s;
      for (const a of [0, 2.094, 4.188]) { ctx.save(); ctx.translate(px, py + 10 * s); ctx.rotate(a + t * 0.4); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(18 * s, -2 * s, 18 * s, -16 * s); ctx.quadraticCurveTo(18 * s, -26 * s, 8 * s, -26 * s); ctx.stroke(); ctx.restore(); }
      viagem(ctx, t, L, s, px, py + 10 * s, 1.5, 4.5, (x, y, z, k) => { ctx.strokeStyle = "#e5254e"; ctx.lineWidth = 2.4; for (const a of [0, 2.094, 4.188]) { ctx.save(); ctx.translate(x, y); ctx.rotate(a + k * 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8 * z, -1 * z, 8 * z, -8 * z); ctx.stroke(); ctx.restore(); } }, "rgba(229,37,78,A)");
    },
  });

  /* Levante — a horta de Valência à noite: a rã (Granotes) salta do canal de irrigação até o escudo */
  const ra = (ctx, x, y, s) => { ctx.fillStyle = "#3fa34d"; ctx.beginPath(); ctx.ellipse(x, y, 14 * s, 10 * s, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(x - 7 * s, y - 9 * s, 5 * s, 0, TAU); ctx.arc(x + 7 * s, y - 9 * s, 5 * s, 0, TAU); ctx.fill(); ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(x - 7 * s, y - 10 * s, 2 * s, 0, TAU); ctx.arc(x + 7 * s, y - 10 * s, 2 * s, 0, TAU); ctx.fill(); ctx.strokeStyle = "#2f7a3a"; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(x - 10 * s, y + 6 * s); ctx.lineTo(x - 20 * s, y + 14 * s); ctx.moveTo(x + 10 * s, y + 6 * s); ctx.lineTo(x + 20 * s, y + 14 * s); ctx.stroke(); };
  reg("levante", {
    T: 4.6, ring: "220,255,220", halo: "rgba(180,5,63,A)",
    init: () => ({ st: starfield(661, 80, 0.45), va: particles(663, 30) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => {
        sky(ctx, w, h, [[0, "#04081c"], [0.6, "#1a1a4a"], [1, "#3a1a3a"]]); stars(ctx, d.st, t, w, h, 0.6, 0);
        ctx.fillStyle = "#0e2a14"; ctx.fillRect(0, h * 0.7, w, h * 0.3); for (let i = 0; i < 10; i++) { ctx.fillStyle = "#16401c"; ctx.fillRect(w * (0.42 + i * 0.06), h * 0.7, 3 * s, -24 * s); } // a horta
        ctx.fillStyle = "#1d2a5a"; ctx.fillRect(0, h * 0.8, w, 10 * s); // o canal
      });
      for (const p of d.va) ctx.fillStyle = `rgba(200,255,170,${0.5 * Math.abs(Math.sin(t * 3 + p.p))})`, ctx.fillRect(w * (0.4 + p.x * 0.6), h * (0.45 + p.y * 0.25), 2, 2);
      const pulo = span(t, 0.6, 1.4), x0 = lerp(w * 0.58, w * 0.66, pulo), y0 = h * 0.79 - Math.sin(pulo * Math.PI) * 60 * s;
      if (t < 1.5) ra(ctx, x0, y0, s);
      viagem(ctx, t, L, s, x0, y0, 1.4, 4.5, (x, y, z) => ra(ctx, x, y, z), "rgba(180,5,63,A)");
    },
  });

  /* Elche — o Palmeral de Elche ao entardecer: as palmeiras balançam e uma tâmara dourada voa até o escudo */
  reg("elche", {
    T: 4.6, ring: "255,240,200", halo: "rgba(5,100,44,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h);
      fundo(() => sky(ctx, w, h, [[0, "#3a1a4a"], [0.5, "#d86a4a"], [1, "#ffd28a"]]));
      sun(ctx, w * 0.56, h * 0.7, 30 * s, "#ffe2a8", "rgba(255,180,90,A)");
      ctx.fillStyle = "#3a2a1a"; ctx.fillRect(0, h * 0.86, w, h);
      for (let i = 0; i < 7; i++) { const x = w * (0.44 + i * 0.09), alt = (130 + (i % 3) * 30) * s, bal = Math.sin(t * 1.2 + i) * 4 * s; ctx.strokeStyle = "#2a1a10"; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(x, h * 0.88); ctx.quadraticCurveTo(x + 6 * s, h * 0.88 - alt / 2, x + bal, h * 0.88 - alt); ctx.stroke(); ctx.strokeStyle = "#0e3a1a"; ctx.lineWidth = 3.4 * s; for (const a of [-2.8, -2.2, -1.6, -1, -0.4, 0.2]) { ctx.beginPath(); ctx.moveTo(x + bal, h * 0.88 - alt); ctx.quadraticCurveTo(x + bal + Math.cos(a) * 30 * s, h * 0.88 - alt + Math.sin(a) * 26 * s - 6 * s, x + bal + Math.cos(a) * 50 * s, h * 0.88 - alt + Math.sin(a) * 30 * s + 22 * s); ctx.stroke(); } }
      const x0 = w * 0.62, y0 = h * 0.88 - 140 * s;
      viagem(ctx, t, L, s, x0, y0, 1.3, 4.5, (x, y, z) => { ctx.fillStyle = "#d9a23a"; ctx.beginPath(); ctx.ellipse(x, y, 5 * z, 8 * z, 0.3, 0, TAU); ctx.fill(); glow(ctx, x, y, 20 * z, "rgba(255,210,120,A)", 0.7); }, "rgba(5,100,44,A)");
    },
  });

  /* Málaga — o cardume de boquerones salta no Mediterrâneo ao sol; o peixe mais alto voa até o escudo */
  const boqueron = (ctx, x, y, s, r) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = "#b8cde0"; ctx.beginPath(); ctx.moveTo(-14 * s, 0); ctx.quadraticCurveTo(-2 * s, -7 * s, 10 * s, -2 * s); ctx.lineTo(18 * s, -8 * s); ctx.lineTo(16 * s, 0); ctx.lineTo(18 * s, 8 * s); ctx.lineTo(10 * s, 2 * s); ctx.quadraticCurveTo(-2 * s, 7 * s, -14 * s, 0); ctx.fill(); ctx.fillStyle = "#1b4f8a"; ctx.fillRect(-10 * s, -1, 18 * s, 1.6); ctx.restore(); };
  reg("malaga", {
    T: 4.6, ring: "220,240,255", halo: "rgba(103,163,221,A)",
    init: () => ({ pe: particles(681, 14) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#3a8ad0"], [0.6, "#9cd0f0"], [1, "#fff2d0"]]); drawRidge(ctx, ridge(683, 0.6, 0.08, 7), w, h, "#7a9a7a", m.x * -3); });
      sun(ctx, w * 0.86, h * 0.2, 26 * s, "#fff2c0", "rgba(255,230,150,A)");
      waves(ctx, t, w, h, 0.66, 3, "#1b6aaa", 1); shimmer(ctx, t, w, h, 0.67, 0.97, "rgba(255,255,255,A)", 70);
      for (const [i, p] of d.pe.entries()) { const q = ((t * 0.6 + p.y) % 1 + 1) % 1, x = w * (0.46 + p.x * 0.5), arco = Math.sin(q * Math.PI); if (arco > 0.05) boqueron(ctx, x + q * 30 * s, h * 0.7 - arco * 60 * s * p.v, s * 0.9, -Math.cos(q * Math.PI) * 0.9 + i * 0); }
      viagem(ctx, t, L, s, w * 0.66, h * 0.6, 1.4, 4.5, (x, y, z, k) => boqueron(ctx, x, y, z, -0.6 + k), "rgba(103,163,221,A)");
    },
  });
})();
