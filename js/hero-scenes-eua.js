/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 563f8f0ea2 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — Estados Unidos e Canadá: cena de abertura de cada clube da MLS (cadastro e GOL! em js/clubes-eua.js)
   Mesma linguagem dos outros países: céu em camadas, paralaxe, partículas e um personagem que viaja até formar o escudo,
   em cerca de 4,6 s. Desenhos próprios em canvas; com a foto da cidade, ela entra no lugar do fundo desenhado.
   ========================================================================== */
(() => {
  "use strict";
  const K = window.HERO_SCENES?.kit;
  if (!K?.pecas) return;
  const { clamp, lerp, span, ease, rand } = K;
  const { sky, glow, starfield, stars, waves, shimmer, sun, bird, particles, toCrest, ridge, drawRidge , reserva} = K.pecas;
  const mostra = (id) => window.IDENTIDADES_MAO?.eua?.mostra(id) ?? true;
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
  // prédios com janelas acesas (cidade americana); alto = altura máxima em fração da tela
  const skyline = (ctx, w, h, base, seed, cor, janela, alto = 0.4, dx = 0) => { const r = rand(seed); let x = w * 0.38 + dx; while (x < w + 10) { const bw = 20 + r() * 34, bh = h * (0.08 + r() * alto); ctx.fillStyle = cor; ctx.fillRect(x, base - bh, bw, bh + h); if (janela) for (let y = base - bh + 6; y < base - 4; y += 9) for (let xx = x + 4; xx < x + bw - 4; xx += 7) if (r() > 0.62) { ctx.fillStyle = janela; ctx.fillRect(xx, y, 3, 4); } x += bw + 3; } };
  const NOITE = [[0, "#02040e"], [0.6, "#0e1a3a"], [1, "#2a2a4a"]];
  const TARDE = [[0, "#1a2a5a"], [0.55, "#d08a6a"], [1, "#fbd8a0"]];
  const DIA = [[0, "#2a5aa0"], [0.6, "#a0c8e8"], [1, "#eef2ee"]];

  /* Nashville — a Broadway de Nashville acende os letreiros de neon dos bares de música; a guitarra dourada sobe até o escudo */
  const violao = (ctx, x, y, s, r = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = "#ece83a"; ctx.beginPath(); ctx.ellipse(0, 10 * s, 11 * s, 12 * s, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, -4 * s, 8 * s, 8 * s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#1f1646"; ctx.beginPath(); ctx.arc(0, 4 * s, 3 * s, 0, TAU); ctx.fill(); ctx.fillStyle = "#8a5a2a"; ctx.fillRect(-1.5 * s, -30 * s, 3 * s, 24 * s); ctx.restore(); };
  reg("nashville-sc", {
    T: 4.6, ring: "255,250,200", halo: "rgba(236,232,58,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.86;
      fundo(() => { sky(ctx, w, h, NOITE); for (let i = 0; i < 6; i++) { const x = w * 0.4 + i * 54 * s; ctx.fillStyle = i % 2 ? "#3a2a2a" : "#2a2030"; ctx.fillRect(x, base - (100 + (i % 3) * 20) * s, 50 * s, h); } chao(ctx, w, h, base, "#1a1418"); });
      for (let i = 0; i < 6; i++) { const on = span(t, i * 0.15, i * 0.15 + 0.2), x = w * 0.4 + i * 54 * s + 8 * s, y = base - 80 * s; ctx.strokeStyle = ["#ff4a8a", "#4ae0ff", "#ece83a"][i % 3]; ctx.globalAlpha = on * (0.7 + 0.3 * Math.sin(t * 9 + i)); ctx.lineWidth = 3 * s; ctx.strokeRect(x, y, 34 * s, 16 * s); ctx.globalAlpha = 1; glow(ctx, x + 17 * s, y + 8 * s, 20 * s, "rgba(255,120,200,A)", on * 0.3); }
      const gx = w * 0.7, gy = base - 120 * s - span(t, 0.6, 1.4) * 40 * s;
      if (t < 1.5) violao(ctx, gx, gy, s * 1.2, -0.4);
      viagem(ctx, t, L, s, gx, gy, 1.4, 4.5, (x, y, z, k) => violao(ctx, x, y, z, -0.4 + k), "rgba(236,232,58,A)");
    },
  });

  /* Vancouver — as cristas brancas das ondas do Pacífico, com as montanhas nevadas da costa; a onda mais alta quebra e a espuma vai até o escudo */
  reg("vancouver-whitecaps", {
    T: 4.6, ring: "230,240,255", halo: "rgba(157,194,234,A)",
    init: () => ({ e: particles(1501, 60) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), mar = h * 0.66;
      fundo(() => { sky(ctx, w, h, DIA); drawRidge(ctx, ridge(1503, 0.44, 0.22, 7, 1), w, h, "#f2f6fa", m.x * -2); drawRidge(ctx, ridge(1505, 0.54, 0.14, 9), w, h, "#3a5a4a", m.x * -3); skyline(ctx, w, h, mar, 1507, "#5a6a7a", null, 0.2, m.x * -4); });
      waves(ctx, t, w, h, mar / h, 3, "#1a4a7a", 0.7);
      const cresce = ease.out(span(t, 0, 1.4)), cx = w * 0.7, cy = h * 0.86 - cresce * 60 * s;
      pinta(ctx, "#2a6aa0", [[w * 0.46, h], [cx - 40 * s, cy + 20 * s], [cx, cy], [cx + 30 * s, cy + 10 * s], [w, h]]);
      for (const p of d.e) { const x = cx + (p.x - 0.5) * 60 * s, y = cy + p.y * 10 * s - Math.sin(t * 6 + p.p) * 4 * s; ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.beginPath(); ctx.arc(x, y, 2 + p.s, 0, TAU); ctx.fill(); }
      viagem(ctx, t, L, s, cx, cy, 1.4, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(255,255,255,A)"), "rgba(157,194,234,A)");
    },
  });

  /* Inter Miami — Ocean Drive à noite, com os prédios art déco em neon rosa; a garça levanta voo da praia até o escudo */
  const garca = (ctx, x, y, s, bate) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); const a = Math.sin(bate) * 10; ctx.fillStyle = "#f8f4f0"; ctx.beginPath(); ctx.ellipse(0, 0, 14, 5, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-4, -2); ctx.quadraticCurveTo(-16, -18 - a, -30, -8 - a); ctx.quadraticCurveTo(-14, 0, -4, 2); ctx.moveTo(4, -2); ctx.quadraticCurveTo(16, -18 - a, 30, -8 - a); ctx.quadraticCurveTo(14, 0, 4, 2); ctx.fill(); ctx.strokeStyle = "#f8f4f0"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(12, -2); ctx.quadraticCurveTo(20, -8, 24, -4); ctx.stroke(); ctx.strokeStyle = "#f7b5cd"; ctx.beginPath(); ctx.moveTo(24, -4); ctx.lineTo(32, -2); ctx.stroke(); ctx.restore(); };
  reg("inter-miami-cf", {
    T: 4.6, ring: "255,225,240", halo: "rgba(247,181,205,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.7;
      fundo(() => { sky(ctx, w, h, [[0, "#0a0a2a"], [0.6, "#4a2a5a"], [1, "#c06a8a"]]); for (let i = 0; i < 5; i++) { const x = w * 0.42 + i * 64 * s; ctx.fillStyle = ["#f2e8e0", "#e8f2f0", "#f8e0e8"][i % 3]; ctx.fillRect(x, base - (90 + (i % 2) * 20) * s, 60 * s, 120 * s); } chao(ctx, w, h, base + 30 * s, "#e8d8c0"); });
      for (let i = 0; i < 5; i++) { ctx.strokeStyle = i % 2 ? "#ff7ab0" : "#4ae0e0"; ctx.lineWidth = 3 * s; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 5 + i); ctx.beginPath(); ctx.moveTo(w * 0.42 + i * 64 * s + 6 * s, base - 60 * s); ctx.lineTo(w * 0.42 + i * 64 * s + 54 * s, base - 60 * s); ctx.stroke(); ctx.globalAlpha = 1; }
      for (let i = 0; i < 4; i++) { const x = w * 0.46 + i * 80 * s; ctx.strokeStyle = "#1a2a1a"; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(x, base + 30 * s); ctx.lineTo(x + 4 * s, base - 30 * s); ctx.stroke(); for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(x + 4 * s, base - 30 * s); ctx.lineTo(x + 4 * s + (k - 2) * 12 * s, base - 22 * s + Math.abs(k - 2) * 4 * s); ctx.stroke(); } }
      const voa = span(t, 0.2, 1.5), gx = w * 0.6 + voa * 80 * s, gy = base + 20 * s - voa * 90 * s;
      if (t < 1.6) garca(ctx, gx, gy, s * 1.2, t * (voa > 0 ? 8 : 0));
      viagem(ctx, t, L, s, gx, gy, 1.5, 4.5, (x, y, z) => garca(ctx, x, y, z, t * 8), "rgba(247,181,205,A)");
    },
  });

  /* New England — a Old North Church de Boston acende duas lanternas no campanário, o sinal da Revolução de 1775; a luz vai até o escudo */
  reg("new-england-revolution", {
    T: 4.6, ring: "230,235,255", halo: "rgba(206,14,45,A)",
    init: () => ({ st: starfield(1511, 70, 0.45) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), cx = w * 0.72, base = h * 0.9;
      fundo(() => { sky(ctx, w, h, NOITE); stars(ctx, d.st, t, w, h, 0.6, m.x * -3); skyline(ctx, w, h, base, 1513, "#0a0e1c", null, 0.12, m.x * -4);
        ctx.fillStyle = "#3a2420"; ctx.fillRect(cx - 34 * s, base - 120 * s, 68 * s, 120 * s); ctx.fillStyle = "#f2ead8"; ctx.fillRect(cx - 14 * s, base - 180 * s, 28 * s, 60 * s); pinta(ctx, "#f2ead8", [[cx - 12 * s, base - 180 * s], [cx, base - 260 * s], [cx + 12 * s, base - 180 * s]]); });
      for (const [i, dy] of [[0, 0], [1, 1]]) { const on = span(t, 0.3 + i * 0.4, 0.6 + i * 0.4), y = base - 165 * s + dy * 22 * s; ctx.fillStyle = `rgba(255,210,120,${on})`; ctx.fillRect(cx - 5 * s, y - 6 * s, 10 * s, 12 * s); glow(ctx, cx, y, 26 * s, "rgba(255,200,110,A)", on); }
      viagem(ctx, t, L, s, cx, base - 154 * s, 1.3, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(255,200,110,A)"), "rgba(206,14,45,A)");
    },
  });

  /* FC Dallas — a bola de luz da Reunion Tower acende sobre Dallas; a luz do alto da torre vai até o escudo */
  reg("fc-dallas", {
    T: 4.6, ring: "255,225,230", halo: "rgba(232,31,62,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), tx = w * 0.72, base = h * 0.9, ty = base - 220 * s;
      fundo(() => { sky(ctx, w, h, TARDE); skyline(ctx, w, h, base, 1521, "#1a1a2a", "rgba(255,210,140,.6)", 0.36, m.x * -4); ctx.fillStyle = "#2a2a3a"; for (const dx of [-8, 0, 8]) ctx.fillRect(tx + dx * s - 3 * s, ty, 6 * s, base - ty); });
      const acende = span(t, 0.2, 1.3); ctx.fillStyle = "#2a2a3a"; ctx.beginPath(); ctx.arc(tx, ty, 24 * s, 0, TAU); ctx.fill();
      for (let i = 0; i < 40; i++) { const a = i * 2.4, r = (i % 5) * 4.6 * s; if (i / 40 < acende) { ctx.fillStyle = "#fff0c0"; ctx.beginPath(); ctx.arc(tx + Math.cos(a) * r, ty + Math.sin(a) * r, 1.6 * s, 0, TAU); ctx.fill(); } }
      glow(ctx, tx, ty, 50 * s, "rgba(255,220,180,A)", acende * 0.6);
      viagem(ctx, t, L, s, tx, ty, 1.3, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(232,31,62,A)"), "rgba(232,31,62,A)");
    },
  });

  /* Chicago Fire — a velha Water Tower, que sobreviveu ao Grande Incêndio de 1871, diante dos arranha-céus; a chama acende e vai até o escudo */
  reg("chicago-fire-fc", {
    T: 4.6, ring: "255,220,200", halo: "rgba(175,38,38,A)",
    init: () => ({ f: particles(1531, 60) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), cx = w * 0.7, base = h * 0.9;
      fundo(() => { sky(ctx, w, h, [[0, "#0a0a1a"], [0.6, "#3a1a1a"], [1, "#8a3a1a"]]); skyline(ctx, w, h, base, 1533, "#120e14", "rgba(255,190,120,.5)", 0.46, m.x * -4);
        ctx.fillStyle = "#d8c8a8"; ctx.fillRect(cx - 30 * s, base - 80 * s, 60 * s, 80 * s); ctx.fillRect(cx - 12 * s, base - 170 * s, 24 * s, 90 * s); pinta(ctx, "#d8c8a8", [[cx - 12 * s, base - 170 * s], [cx, base - 200 * s], [cx + 12 * s, base - 170 * s]]); });
      for (const p of d.f) { const q = ((t * 0.5 * p.v + p.y) % 1 + 1) % 1; ctx.fillStyle = `rgba(255,${120 + p.s * 60},40,${0.6 * (1 - q)})`; ctx.fillRect(cx + (p.x - 0.5) * 60 * s, base - 200 * s - q * 60 * s, 2, 3); }
      const fx = cx, fy = base - 210 * s, chama = (x, y, z) => { pinta(ctx, "#ff7a2a", [[x, y - 16 * z], [x + 9 * z, y + 2 * z], [x, y + 10 * z], [x - 9 * z, y + 2 * z]]); pinta(ctx, "#ffd27a", [[x, y - 6 * z], [x + 4 * z, y + 4 * z], [x - 4 * z, y + 4 * z]]); glow(ctx, x, y, 26 * z, "rgba(255,120,40,A)", 0.8); };
      if (t < 1.4) chama(fx, fy, s * span(t, 0.2, 0.8));
      viagem(ctx, t, L, s, fx, fy, 1.3, 4.5, chama, "rgba(175,38,38,A)");
    },
  });

  /* Charlotte — o ninho de vespas: o apelido que um general inglês deu à cidade na Revolução; a vespa sai do ninho e voa até o escudo */
  const vespa = (ctx, x, y, s, bate) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = "rgba(220,240,255,.7)"; const a = Math.sin(bate) * 4; ctx.beginPath(); ctx.ellipse(-4, -8 - a, 8, 4, -0.5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(4, -8 + a, 8, 4, 0.5, 0, TAU); ctx.fill(); ctx.fillStyle = "#f6c21b"; ctx.beginPath(); ctx.ellipse(0, 0, 12, 6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#111"; for (const x0 of [-4, 2]) ctx.fillRect(x0, -6, 3, 12); ctx.beginPath(); ctx.arc(12, 0, 4, 0, TAU); ctx.fill(); ctx.restore(); };
  reg("charlotte-fc", {
    T: 4.6, ring: "220,240,255", halo: "rgba(26,133,200,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), nx = w * 0.7, ny = h * 0.42;
      fundo(() => { sky(ctx, w, h, DIA); skyline(ctx, w, h, h * 0.92, 1541, "#3a4a5a", null, 0.34, m.x * -4); ctx.strokeStyle = "#3a2a1a"; ctx.lineWidth = 6 * s; ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.28); ctx.lineTo(w, h * 0.3); ctx.stroke(); });
      ctx.fillStyle = "#b8a080"; ctx.beginPath(); ctx.ellipse(nx, ny, 30 * s, 40 * s, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = "#8a7050"; ctx.lineWidth = 2; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.ellipse(nx, ny + i * 10 * s, 30 * s * Math.sqrt(1 - (i / 4) ** 2), 3 * s, 0, 0, Math.PI); ctx.stroke(); }
      const sai = span(t, 0.3, 1.5), vx = nx + sai * 70 * s * Math.cos(t * 3), vy = ny + 30 * s - sai * 60 * s;
      vespa(ctx, vx, vy, s * 1.4, t * 40);
      viagem(ctx, t, L, s, vx, vy, 1.5, 4.5, (x, y, z) => vespa(ctx, x, y, z * 1.2, t * 40), "rgba(26,133,200,A)");
    },
  });

  /* St. Louis — o Arco do Portal sobre o rio Mississippi ao pôr do sol; uma luz corre pela curva do arco até o topo e de lá ao escudo */
  reg("st-louis-city-sc", {
    T: 4.6, ring: "255,225,235", halo: "rgba(221,0,74,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.7, base = h * 0.8, a = 140 * s, alt = 240 * s;
      fundo(() => { sky(ctx, w, h, TARDE); skyline(ctx, w, h, base, 1551, "#2a2030", null, 0.14, m.x * -4); });
      waves(ctx, t, w, h, 0.84, 1.6, "#4a3a4a", 0.5); shimmer(ctx, t, w, h, 0.85, 0.97, "rgba(255,200,150,A)", 50);
      ctx.strokeStyle = "#dfe4ea"; ctx.lineWidth = 8 * s; ctx.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40 * 2 - 1, x = cx + u * a, y = base - alt * (1 - u * u); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
      const u = -1 + ease.inOut(span(t, 0, 1.4)), lx = cx + u * a, ly = base - alt * (1 - u * u);
      glow(ctx, lx, ly, 24 * s, "rgba(255,240,220,A)", 0.9);
      viagem(ctx, t, L, s, lx, ly, 1.4, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(221,0,74,A)"), "rgba(221,0,74,A)");
    },
  });

  /* San Jose — a terra treme no Vale do Silício: o sismógrafo risca a onda, as colinas balançam e o pico do tremor vai até o escudo */
  reg("san-jose-earthquakes", {
    T: 4.6, ring: "220,230,255", halo: "rgba(13,76,146,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), treme = Math.sin(t * 40) * 3 * s * span(t, 0.3, 0.6) * (1 - span(t, 1.2, 1.6));
      fundo(() => { sky(ctx, w, h, TARDE); drawRidge(ctx, ridge(1561, 0.6, 0.12, 7), w, h, "#6a5a4a", m.x * -2); });
      reserva(ctx, d, () => { ctx.save(); ctx.translate(treme, 0); skyline(ctx, w, h, h * 0.9, 1563, "#1a2030", "rgba(180,220,255,.6)", 0.22, 0); ctx.restore(); }); // prédios desenhados: reserva da foto
      const y0 = h * 0.4, k = span(t, 0, 1.4); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.4 * s; ctx.beginPath(); let px = 0, py = 0;
      for (let i = 0; i <= 60 * k; i++) { const x = w * 0.42 + i * 5 * s, amp = Math.exp(-((i - 30) ** 2) / 120) * 50 * s, y = y0 + Math.sin(i * 1.7) * amp; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); px = x; py = y; } ctx.stroke();
      viagem(ctx, t, L, s, px, py, 1.4, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(13,76,146,A)"), "rgba(13,76,146,A)");
    },
  });

  /* Houston — a cidade do controle das missões espaciais: o capacete do astronauta reflete o céu laranja, e o brilho do visor vai até o escudo */
  const capacete = (ctx, x, y, s) => { ctx.fillStyle = "#f2f2f2"; ctx.beginPath(); ctx.arc(x, y, 20 * s, 0, TAU); ctx.fill(); const g = ctx.createLinearGradient(x, y - 12 * s, x, y + 8 * s); g.addColorStop(0, "#ffb06a"); g.addColorStop(1, "#ff6b00"); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y - 2 * s, 14 * s, 10 * s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.ellipse(x - 5 * s, y - 6 * s, 4 * s, 2 * s, -0.5, 0, TAU); ctx.fill(); };
  reg("houston-dynamo-fc", {
    T: 4.6, ring: "255,230,210", halo: "rgba(255,107,0,A)",
    init: () => ({ st: starfield(1571, 100, 0.6) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#02040e"], [0.6, "#1a1a3a"], [1, "#ff8a3a"]]); stars(ctx, d.st, t, w, h, 0.7, m.x * -3); skyline(ctx, w, h, h * 0.92, 1573, "#0a0a14", "rgba(255,180,100,.5)", 0.3, m.x * -4); });
      const sobe = ease.out(span(t, 0, 1.4)), cx = w * 0.7, cy = lerp(h * 0.9, h * 0.42, sobe);
      if (t < 1.5) capacete(ctx, cx, cy, s * 1.2);
      viagem(ctx, t, L, s, cx, cy, 1.4, 4.5, (x, y, z) => capacete(ctx, x, y, z), "rgba(255,107,0,A)");
    },
  });

  /* Philadelphia — a cobra em pedaços do cartum "Join, or Die" de Benjamin Franklin se junta diante do Independence Hall e vai até o escudo */
  const cobra = (ctx, x, y, s, junta, t) => { for (let i = 0; i < 7; i++) { const sep = (1 - junta) * 10 * s; ctx.fillStyle = "#b18500"; ctx.beginPath(); ctx.ellipse(x - 40 * s + i * (12 * s + sep), y + Math.sin(i + t * 4) * 6 * s, 7 * s, 5 * s, 0, 0, TAU); ctx.fill(); } };
  reg("philadelphia-union", {
    T: 4.6, ring: "255,240,200", halo: "rgba(177,133,0,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), cx = w * 0.72, base = h * 0.88;
      fundo(() => { sky(ctx, w, h, DIA); ctx.fillStyle = "#8a3a2a"; ctx.fillRect(cx - 100 * s, base - 90 * s, 200 * s, 90 * s); ctx.fillStyle = "#f2ead8"; ctx.fillRect(cx - 18 * s, base - 170 * s, 36 * s, 80 * s); ctx.fillRect(cx - 12 * s, base - 200 * s, 24 * s, 30 * s); pinta(ctx, "#f2ead8", [[cx - 10 * s, base - 200 * s], [cx, base - 230 * s], [cx + 10 * s, base - 200 * s]]); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(cx, base - 150 * s, 10 * s, 0, TAU); ctx.fill(); chao(ctx, w, h, base, "#5a7a3a"); });
      const junta = ease.out(span(t, 0.2, 1.3)), sx = w * 0.56, sy = base - 20 * s;
      if (t < 1.4) cobra(ctx, sx, sy, s, junta, t);
      viagem(ctx, t, L, s, sx + 30 * s, sy, 1.4, 4.5, (x, y, z) => cobra(ctx, x - 30 * z, y, z * 0.7, 1, t), "rgba(177,133,0,A)");
    },
  });

  /* Columbus — a equipe de operários que deu nome ao Crew: o capacete amarelo passa de mão em mão na obra do centro e vai até o escudo */
  const capaceteObra = (ctx, x, y, s) => { ctx.fillStyle = "#fedd00"; ctx.beginPath(); ctx.arc(x, y, 16 * s, Math.PI, 0); ctx.fill(); ctx.fillRect(x - 20 * s, y - 2 * s, 40 * s, 5 * s); ctx.strokeStyle = "#111"; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(x, y - 16 * s); ctx.lineTo(x, y); ctx.stroke(); };
  reg("columbus-crew", {
    T: 4.6, ring: "255,250,200", halo: "rgba(254,221,0,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.88;
      fundo(() => { sky(ctx, w, h, TARDE); skyline(ctx, w, h, base, 1581, "#2a2a30", null, 0.3, m.x * -4); ctx.strokeStyle = "#e0a020"; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(w * 0.84, base); ctx.lineTo(w * 0.84, h * 0.18); ctx.lineTo(w * 0.58, h * 0.18); ctx.moveTo(w * 0.84, h * 0.26); ctx.lineTo(w * 0.62, h * 0.18); ctx.stroke(); });
      const k = span(t, 0, 1.5), hx = lerp(w * 0.6, w * 0.6, k), hy = lerp(base - 20 * s, h * 0.26, k); ctx.strokeStyle = "#555"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(w * 0.6, h * 0.18); ctx.lineTo(hx, hy - 16 * s); ctx.stroke();
      if (t < 1.6) capaceteObra(ctx, hx, hy, s * 1.2);
      viagem(ctx, t, L, s, hx, hy, 1.5, 4.5, (x, y, z) => capaceteObra(ctx, x, y, z), "rgba(254,221,0,A)");
    },
  });

  /* LAFC — o pôr do sol de Los Angeles atrás das palmeiras altas das avenidas; o sol desce entre elas e vira o escudo preto e dourado */
  reg("lafc", {
    T: 4.6, ring: "255,240,210", halo: "rgba(195,158,109,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), base = h * 0.9;
      fundo(() => { sky(ctx, w, h, [[0, "#1a1030"], [0.5, "#c0507a"], [1, "#fbb06a"]]); skyline(ctx, w, h, base, 1591, "#1a1020", null, 0.26, m.x * -4); });
      const desce = ease.inOut(span(t, 0, 1.5)), sx = w * 0.7, sy = lerp(h * 0.3, h * 0.62, desce); sun(ctx, sx, sy, 34 * s, "#fff0c0", "rgba(255,170,100,A)");
      for (let i = 0; i < 6; i++) { const x = w * (0.44 + i * 0.1); ctx.strokeStyle = "#111"; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x + 2 * s, base - 190 * s); ctx.stroke(); for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(x + 2 * s, base - 190 * s); ctx.quadraticCurveTo(x + (k - 2.5) * 10 * s, base - 200 * s, x + (k - 2.5) * 16 * s, base - 178 * s); ctx.stroke(); } }
      viagem(ctx, t, L, s, sx, sy, 1.5, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(195,158,109,A)"), "rgba(195,158,109,A)");
    },
  });

  /* Portland — o lenhador serra o tronco depois de cada gol dos Timbers; a fatia de madeira se solta e voa até o escudo */
  const fatia = (ctx, x, y, s, r = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = "#c89a5a"; ctx.beginPath(); ctx.ellipse(0, 0, 16 * s, 16 * s, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = "#8a5a2a"; ctx.lineWidth = 1.4; for (const k of [12, 8, 4]) { ctx.beginPath(); ctx.arc(0, 0, k * s, 0, TAU); ctx.stroke(); } ctx.restore(); };
  reg("portland-timbers", {
    T: 4.6, ring: "255,240,200", halo: "rgba(214,154,0,A)",
    init: () => ({ p: particles(1601, 30) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), tx = w * 0.68, ty = h * 0.76;
      fundo(() => { sky(ctx, w, h, DIA); drawRidge(ctx, ridge(1603, 0.4, 0.2, 5, 1), w, h, "#f2f6fa", m.x * -2); for (let i = 0; i < 14; i++) { const x = w * (0.38 + i * 0.046); pinta(ctx, "#1a3a2a", [[x - 14 * s, h * 0.7], [x, h * 0.7 - 80 * s], [x + 14 * s, h * 0.7]]); } chao(ctx, w, h, h * 0.7, "#3a5a2a"); });
      ctx.fillStyle = "#8a5a2a"; ctx.fillRect(tx - 60 * s, ty - 16 * s, 120 * s, 32 * s); ctx.fillStyle = "#c89a5a"; ctx.beginPath(); ctx.ellipse(tx + 60 * s, ty, 8 * s, 16 * s, 0, 0, TAU); ctx.fill();
      const serra = Math.sin(t * 20) * 8 * s * (1 - span(t, 0.9, 1.0)); ctx.fillStyle = "#c8ccd4"; ctx.fillRect(tx + 30 * s + serra, ty - 40 * s, 4 * s, 50 * s);
      for (const p of d.p) { const q = ((t * 0.6 * p.v + p.y) % 1 + 1) % 1; if (t < 1.0) { ctx.fillStyle = "rgba(220,180,120,.7)"; ctx.fillRect(tx + 32 * s + (p.x - 0.5) * 40 * s, ty + q * 20 * s, 2, 2); } }
      const voa = span(t, 1.0, 1.4), fx = tx + 50 * s, fy = ty - voa * 40 * s;
      if (t > 0.9 && t < 1.5) fatia(ctx, fx, fy, s, voa * 3);
      viagem(ctx, t, L, s, fx, fy, 1.4, 4.5, (x, y, z, k) => fatia(ctx, x, y, z, k * 6), "rgba(214,154,0,A)");
    },
  });

  /* Orlando — os barcos-cisne do lago Eola, com a fonte iluminada ao fundo; um cisne bate as asas e voa até o escudo */
  const cisne = (ctx, x, y, s) => { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(x, y, 18 * s, 8 * s, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(x + 12 * s, y - 2 * s); ctx.quadraticCurveTo(x + 22 * s, y - 20 * s, x + 14 * s, y - 24 * s); ctx.stroke(); ctx.fillStyle = "#f58113"; ctx.fillRect(x + 14 * s, y - 26 * s, 6 * s, 3 * s); };
  reg("orlando-city-sc", {
    T: 4.6, ring: "235,220,255", halo: "rgba(99,52,146,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), lago = h * 0.66, fx = w * 0.84;
      fundo(() => { sky(ctx, w, h, [[0, "#1a0a3a"], [0.6, "#6a3a8a"], [1, "#e0a0c0"]]); skyline(ctx, w, h, lago, 1611, "#140a24", "rgba(255,220,160,.5)", 0.28, m.x * -4); });
      waves(ctx, t, w, h, lago / h, 1.4, "#2a1a4a", 0.4); shimmer(ctx, t, w, h, lago / h + 0.01, 0.97, "rgba(255,200,240,A)", 60);
      const cor = ["#ff7ab0", "#7ab0ff", "#fdd57e"][Math.floor(t * 2) % 3]; ctx.strokeStyle = cor; ctx.lineWidth = 3 * s; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(fx, lago + 10 * s); ctx.quadraticCurveTo(fx + i * 10 * s, lago - 60 * s, fx + i * 18 * s, lago + 4 * s); ctx.stroke(); }
      for (let i = 0; i < 3; i++) cisne(ctx, w * (0.48 + i * 0.1), h * 0.82 + Math.sin(t * 2 + i) * 2, s * 0.8);
      const voa = span(t, 0.4, 1.5), cx = w * 0.58 + voa * 40 * s, cy = h * 0.82 - voa * 80 * s;
      cisne(ctx, cx, cy, s);
      viagem(ctx, t, L, s, cx, cy, 1.5, 4.5, (x, y, z) => cisne(ctx, x, y, z * 0.9), "rgba(99,52,146,A)");
    },
  });

  /* Seattle — a Space Needle diante do monte Rainier nevado; o disco do alto acende e a luz vai até o escudo */
  reg("seattle-sounders-fc", {
    T: 4.6, ring: "220,255,230", halo: "rgba(93,151,65,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), nx = w * 0.7, base = h * 0.9, topo = base - 250 * s;
      fundo(() => { sky(ctx, w, h, TARDE); pinta(ctx, "#f2f2f6", [[w * 0.5, h * 0.62], [w * 0.82, h * 0.22], [w, h * 0.5], [w, h * 0.62]]); skyline(ctx, w, h, base, 1621, "#1a2a2a", "rgba(255,220,160,.5)", 0.24, m.x * -4);
        ctx.strokeStyle = "#e8ecef"; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(nx - 30 * s, base); ctx.quadraticCurveTo(nx - 4 * s, base - 120 * s, nx - 6 * s, topo); ctx.moveTo(nx + 30 * s, base); ctx.quadraticCurveTo(nx + 4 * s, base - 120 * s, nx + 6 * s, topo); ctx.stroke(); pinta(ctx, "#e8ecef", [[nx - 40 * s, topo], [nx + 40 * s, topo], [nx + 26 * s, topo + 10 * s], [nx - 26 * s, topo + 10 * s]]); ctx.fillRect(nx - 1, topo - 40 * s, 2, 40 * s); });
      const acende = span(t, 0.3, 1.2); ctx.fillStyle = `rgba(255,230,160,${acende})`; ctx.fillRect(nx - 30 * s, topo + 2 * s, 60 * s, 4 * s); glow(ctx, nx, topo, 50 * s, "rgba(255,230,160,A)", acende * 0.6);
      viagem(ctx, t, L, s, nx, topo - 20 * s, 1.3, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(93,151,65,A)"), "rgba(93,151,65,A)");
    },
  });

  /* Cincinnati — o barco a vapor de roda de pás sobe o rio Ohio diante da cidade; a roda gira e a luz da chaminé vai até o escudo */
  reg("fc-cincinnati", {
    T: 4.6, ring: "255,230,210", halo: "rgba(240,83,35,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), rio = h * 0.72;
      fundo(() => { sky(ctx, w, h, TARDE); skyline(ctx, w, h, rio - 10 * s, 1631, "#2a2030", "rgba(255,210,150,.5)", 0.3, m.x * -4); });
      waves(ctx, t, w, h, rio / h, 1.6, "#3a3a5a", 0.5); shimmer(ctx, t, w, h, rio / h + 0.01, 0.97, "rgba(255,190,130,A)", 50);
      const bx = lerp(w * 0.46, w * 0.7, ease.out(span(t, 0, 1.6))), by = h * 0.84;
      ctx.fillStyle = "#f2ead8"; ctx.fillRect(bx - 50 * s, by - 30 * s, 100 * s, 20 * s); ctx.fillRect(bx - 34 * s, by - 46 * s, 68 * s, 16 * s); ctx.fillStyle = "#1a1a1a"; ctx.fillRect(bx - 56 * s, by - 10 * s, 112 * s, 10 * s); for (const dx of [-14, 14]) ctx.fillRect(bx + dx * s - 3 * s, by - 80 * s, 6 * s, 34 * s);
      ctx.strokeStyle = "#f05323"; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.arc(bx - 64 * s, by - 8 * s, 14 * s, 0, TAU); ctx.stroke(); for (let i = 0; i < 6; i++) { const a = t * 4 + i; ctx.beginPath(); ctx.moveTo(bx - 64 * s, by - 8 * s); ctx.lineTo(bx - 64 * s + Math.cos(a) * 14 * s, by - 8 * s + Math.sin(a) * 14 * s); ctx.stroke(); }
      glow(ctx, bx + 14 * s, by - 82 * s, 20 * s, "rgba(255,190,120,A)", 0.8);
      viagem(ctx, t, L, s, bx + 14 * s, by - 82 * s, 1.6, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(240,83,35,A)"), "rgba(240,83,35,A)");
    },
  });

  /* Real Salt Lake — o Grande Lago Salgado, branco de sal, com as montanhas Wasatch; um cristal de sal brilha na margem e vai até o escudo */
  const cristal = (ctx, x, y, s) => { pinta(ctx, "#ffffff", [[x, y - 14 * s], [x + 10 * s, y - 4 * s], [x + 10 * s, y + 8 * s], [x, y + 14 * s], [x - 10 * s, y + 8 * s], [x - 10 * s, y - 4 * s]]); glow(ctx, x, y, 24 * s, "rgba(220,240,255,A)", 0.8); };
  reg("real-salt-lake", {
    T: 4.6, ring: "255,220,230", halo: "rgba(179,8,56,A)",
    init: () => ({ c: particles(1641, 50) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), margem = h * 0.72;
      fundo(() => { sky(ctx, w, h, [[0, "#1a3a7a"], [0.6, "#c0a0b0"], [1, "#f8e8e0"]]); drawRidge(ctx, ridge(1643, 0.46, 0.2, 8, 1), w, h, "#6a5a7a", m.x * -2); ctx.fillStyle = "#8ab0d0"; ctx.fillRect(0, h * 0.62, w, margem - h * 0.62); chao(ctx, w, h, margem, "#f4f2ee"); });
      for (const p of d.c) { const x = w * (0.4 + p.x * 0.6), y = margem + p.y * (h - margem); ctx.fillStyle = `rgba(200,220,240,${0.4 + 0.6 * Math.abs(Math.sin(t * 3 + p.p))})`; ctx.fillRect(x, y, 2, 2); }
      const cx = w * 0.7, cy = margem + 30 * s - span(t, 0.4, 1.3) * 30 * s;
      if (t < 1.4) cristal(ctx, cx, cy, s);
      viagem(ctx, t, L, s, cx, cy, 1.3, 4.5, (x, y, z) => cristal(ctx, x, y, z * 1.2), "rgba(179,8,56,A)");
    },
  });

  /* Minnesota — a mobelha (loon), ave dos dez mil lagos do Minnesota, canta no lago ao amanhecer e voa até o escudo */
  const mobelha = (ctx, x, y, s) => { ctx.fillStyle = "#111"; ctx.beginPath(); ctx.ellipse(x, y, 18 * s, 7 * s, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(x + 16 * s, y - 8 * s, 6 * s, 5 * s, 0, 0, TAU); ctx.fill(); ctx.fillRect(x + 20 * s, y - 9 * s, 8 * s, 2 * s); ctx.fillStyle = "#fff"; for (let i = 0; i < 6; i++) ctx.fillRect(x - 12 * s + i * 4 * s, y - 3 * s, 1.6 * s, 1.6 * s); ctx.fillStyle = "#e2001a"; ctx.fillRect(x + 17 * s, y - 10 * s, 1.6 * s, 1.6 * s); };
  reg("minnesota-united-fc", {
    T: 4.6, ring: "220,240,255", halo: "rgba(140,210,244,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), lago = h * 0.62;
      fundo(() => { sky(ctx, w, h, [[0, "#3a5a8a"], [0.6, "#d8b8b0"], [1, "#f8e8d8"]]); for (let i = 0; i < 16; i++) { const x = w * (0.36 + i * 0.042); pinta(ctx, "#1a2a24", [[x - 10 * s, lago], [x, lago - 50 * s - (i % 3) * 10 * s], [x + 10 * s, lago]]); } });
      waves(ctx, t, w, h, lago / h, 1, "#5a7a9a", 0.3); shimmer(ctx, t, w, h, lago / h + 0.01, 0.97, "rgba(255,230,210,A)", 50);
      for (let i = 0; i < 3; i++) { const r = (((t * 0.6 + i * 0.33) % 1 + 1) % 1) * 80 * s; ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - r / (80 * s))})`; ctx.beginPath(); ctx.ellipse(w * 0.7, h * 0.8, r, r * 0.25, 0, 0, TAU); ctx.stroke(); }
      const voa = span(t, 0.8, 1.6), mx = w * 0.7 + voa * 20 * s, my = h * 0.8 - voa * 60 * s;
      if (t < 1.7) mobelha(ctx, mx, my, s);
      viagem(ctx, t, L, s, mx, my, 1.6, 4.5, (x, y, z) => mobelha(ctx, x, y, z), "rgba(140,210,244,A)");
    },
  });

  /* LA Galaxy — a galáxia em espiral gira no céu escuro sobre as luzes de Los Angeles; o centro dela desce até o escudo */
  reg("la-galaxy", {
    T: 4.6, ring: "255,250,210", halo: "rgba(255,210,0,A)",
    init: () => ({ g: particles(1651, 260), st: starfield(1653, 80, 0.7) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), cx = w * 0.7, cy = h * 0.36;
      fundo(() => { sky(ctx, w, h, [[0, "#000310"], [0.7, "#0a1a3a"], [1, "#2a2a4a"]]); stars(ctx, d.st, t, w, h, 0.7, 0); skyline(ctx, w, h, h * 0.94, 1655, "#04060e", "rgba(255,210,120,.6)", 0.16, m.x * -4); });
      for (const p of d.g) { const braco = Math.floor(p.s * 1.5), r = p.x * 90 * s, a = r * 0.05 / s + braco * Math.PI + t * 0.6 + p.y * 0.6; ctx.fillStyle = `rgba(${200 + p.y * 55},${200 + p.y * 40},255,${0.3 + 0.5 * (1 - p.x)})`; ctx.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.45, 1.6, 1.6); }
      glow(ctx, cx, cy, 30 * s, "rgba(255,230,160,A)", 0.9);
      viagem(ctx, t, L, s, cx, cy, 1.3, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(255,210,0,A)"), "rgba(255,210,0,A)");
    },
  });

  /* Colorado Rapids — as corredeiras descem das Montanhas Rochosas; a espuma da cachoeira salta até o escudo */
  reg("colorado-rapids", {
    T: 4.6, ring: "230,240,255", halo: "rgba(150,10,44,A)",
    init: () => ({ e: particles(1661, 80) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, DIA); drawRidge(ctx, ridge(1663, 0.36, 0.26, 6, 1), w, h, "#e8eef4", m.x * -2); drawRidge(ctx, ridge(1665, 0.5, 0.2, 8), w, h, "#5a4a5a", m.x * -3); pinta(ctx, "#2a3a2a", [[w * 0.4, h], [w * 0.5, h * 0.6], [w * 0.62, h * 0.56], [w * 0.62, h], ]); });
      ctx.fillStyle = "#5a9ad0"; ctx.beginPath(); ctx.moveTo(w * 0.62, h * 0.56); ctx.quadraticCurveTo(w * 0.7, h * 0.6, w * 0.72, h * 0.8); ctx.lineTo(w, h * 0.86); ctx.lineTo(w, h); ctx.lineTo(w * 0.6, h); ctx.fill();
      for (const p of d.e) { const q = ((t * p.v + p.y) % 1 + 1) % 1, x = lerp(w * 0.64, w * 0.9, q) + (p.x - 0.5) * 20 * s, y = lerp(h * 0.6, h * 0.9, q) - Math.abs(Math.sin(q * 12 + p.p)) * 10 * s; ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.fillRect(x, y, 3, 2); }
      const sx = w * 0.72, sy = h * 0.8 - span(t, 0.5, 1.4) * 40 * s;
      viagem(ctx, t, L, s, sx, sy, 1.4, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(156,194,234,A)"), "rgba(150,10,44,A)");
    },
  });

  /* Red Bull New York — de Harrison, do outro lado do rio, a tocha da Estátua da Liberdade brilha na baía diante de Manhattan e vai até o escudo */
  reg("red-bull-new-york", {
    T: 4.6, ring: "255,225,225", halo: "rgba(237,30,54,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), agua = h * 0.72, ex = w * 0.62;
      fundo(() => { sky(ctx, w, h, TARDE); skyline(ctx, w, h, agua, 1671, "#2a2a3a", "rgba(255,210,150,.6)", 0.4, m.x * -4); });
      waves(ctx, t, w, h, agua / h, 1.8, "#2a3a4a", 0.5); shimmer(ctx, t, w, h, agua / h + 0.01, 0.97, "rgba(255,200,150,A)", 60);
      ctx.fillStyle = "#5a8a7a"; ctx.fillRect(ex - 14 * s, agua - 40 * s, 28 * s, 40 * s); pinta(ctx, "#6a9a8a", [[ex - 8 * s, agua - 40 * s], [ex - 6 * s, agua - 110 * s], [ex + 6 * s, agua - 110 * s], [ex + 8 * s, agua - 40 * s]]); ctx.beginPath(); ctx.fillStyle = "#6a9a8a"; ctx.arc(ex, agua - 116 * s, 6 * s, 0, TAU); ctx.fill(); ctx.fillRect(ex + 4 * s, agua - 150 * s, 3 * s, 36 * s);
      const tx = ex + 5 * s, ty = agua - 156 * s; glow(ctx, tx, ty, 30 * s, "rgba(255,200,100,A)", 0.5 + 0.5 * span(t, 0.2, 1.0)); pinta(ctx, "#ffb04a", [[tx, ty - 10 * s], [tx + 5 * s, ty + 2 * s], [tx - 5 * s, ty + 2 * s]]);
      viagem(ctx, t, L, s, tx, ty, 1.2, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(255,200,100,A)"), "rgba(237,30,54,A)");
    },
  });

  /* New York City FC — o táxi amarelo cruza a avenida entre os arranha-céus de Manhattan; a luz do teto dele vai até o escudo */
  const taxi = (ctx, x, y, s) => { ctx.fillStyle = "#f6c21b"; ctx.fillRect(x - 28 * s, y - 10 * s, 56 * s, 12 * s); pinta(ctx, "#f6c21b", [[x - 16 * s, y - 10 * s], [x - 10 * s, y - 20 * s], [x + 12 * s, y - 20 * s], [x + 18 * s, y - 10 * s]]); ctx.fillStyle = "#6cace4"; ctx.fillRect(x - 8 * s, y - 18 * s, 18 * s, 7 * s); ctx.fillStyle = "#fff"; ctx.fillRect(x - 4 * s, y - 25 * s, 10 * s, 5 * s); ctx.fillStyle = "#111"; for (const dx of [-16, 16]) { ctx.beginPath(); ctx.arc(x + dx * s, y + 2 * s, 5 * s, 0, TAU); ctx.fill(); } };
  reg("new-york-city-fc", {
    T: 4.6, ring: "220,235,255", halo: "rgba(108,172,228,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), rua = h * 0.88;
      fundo(() => { sky(ctx, w, h, NOITE); skyline(ctx, w, h, rua - 10 * s, 1681, "#0c1222", "rgba(255,220,150,.6)", 0.6, m.x * -4); chao(ctx, w, h, rua - 10 * s, "#1a1a20"); });
      for (let i = 0; i < 8; i++) { ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.fillRect(w * 0.4 + i * 40 * s - (t * 80 * s) % (40 * s), rua, 20 * s, 2 * s); }
      const k = ease.out(span(t, 0, 1.5)), tx = lerp(w * 0.4, w * 0.72, k);
      taxi(ctx, tx, rua - 4 * s, s * 1.1);
      viagem(ctx, t, L, s, tx, rua - 32 * s, 1.5, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(246,194,27,A)"), "rgba(108,172,228,A)");
    },
  });

  /* Toronto — a torre CN sobre o lago Ontário à noite; o anel do mirante acende e a luz da antena vai até o escudo */
  reg("toronto-fc", {
    T: 4.6, ring: "255,225,230", halo: "rgba(184,17,55,A)",
    init: () => ({ st: starfield(1691, 70, 0.4) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), tx = w * 0.7, agua = h * 0.82, topo = agua - 280 * s;
      fundo(() => { sky(ctx, w, h, NOITE); stars(ctx, d.st, t, w, h, 0.6, 0); skyline(ctx, w, h, agua, 1693, "#0a0e1c", "rgba(255,210,150,.5)", 0.3, m.x * -4);
        pinta(ctx, "#c8ccd4", [[tx - 14 * s, agua], [tx - 4 * s, topo + 40 * s], [tx + 4 * s, topo + 40 * s], [tx + 14 * s, agua]]); ctx.fillStyle = "#c8ccd4"; ctx.beginPath(); ctx.ellipse(tx, topo + 60 * s, 18 * s, 10 * s, 0, 0, TAU); ctx.fill(); ctx.fillRect(tx - 1.5 * s, topo - 30 * s, 3 * s, 90 * s); });
      waves(ctx, t, w, h, agua / h, 1.4, "#0a1428", 0.4); shimmer(ctx, t, w, h, agua / h + 0.01, 0.97, "rgba(255,120,140,A)", 50);
      const acende = span(t, 0.2, 1.1); ctx.fillStyle = `rgba(255,80,110,${acende})`; ctx.fillRect(tx - 18 * s, topo + 58 * s, 36 * s, 3 * s); glow(ctx, tx, topo - 30 * s, 20 * s, "rgba(255,80,100,A)", acende);
      viagem(ctx, t, L, s, tx, topo - 30 * s, 1.2, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(184,17,55,A)"), "rgba(184,17,55,A)");
    },
  });

  /* San Diego — o surfista pega a onda ao pôr do sol no Pacífico; a prancha sobe na crista e voa até o escudo */
  const prancha = (ctx, x, y, s, r = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = "#8fb8de"; ctx.beginPath(); ctx.ellipse(0, 0, 26 * s, 6 * s, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = "#0a1d3a"; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(-22 * s, 0); ctx.lineTo(22 * s, 0); ctx.stroke(); ctx.restore(); };
  reg("san-diego-fc", {
    T: 4.6, ring: "220,235,255", halo: "rgba(143,184,222,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h);
      fundo(() => { sky(ctx, w, h, [[0, "#1a1a4a"], [0.5, "#e07a6a"], [1, "#fbc88a"]]); sun(ctx, w * 0.5, h * 0.56, 30 * s, "#fff0c0", "rgba(255,180,110,A)"); skyline(ctx, w, h, h * 0.58, 1701, "#2a2040", null, 0.12, m.x * -4); });
      waves(ctx, t, w, h, 0.6, 2, "#1a3a6a", 0.6); shimmer(ctx, t, w, h, 0.61, 0.97, "rgba(255,190,130,A)", 60);
      const k = ease.out(span(t, 0, 1.4)), cx = w * 0.72, cy = h * 0.9 - k * 70 * s;
      pinta(ctx, "#2a5a8a", [[w * 0.5, h], [cx - 50 * s, cy + 30 * s], [cx + 10 * s, cy], [cx + 40 * s, cy + 16 * s], [w, h]]);
      if (t < 1.5) prancha(ctx, cx, cy - 6 * s, s, -0.3);
      viagem(ctx, t, L, s, cx, cy - 6 * s, 1.4, 4.5, (x, y, z, kk) => prancha(ctx, x, y, z, -0.3 + kk), "rgba(143,184,222,A)");
    },
  });

  /* Austin — ao anoitecer, a nuvem de morcegos sai debaixo da ponte da Congress Avenue; o primeiro morcego vai até o escudo */
  const morcego = (ctx, x, y, s, bate) => { const a = Math.sin(bate) * 4 * s; pinta(ctx, "#111", [[x, y], [x - 6 * s, y - 4 * s - a], [x - 12 * s, y - 2 * s], [x - 8 * s, y + 2 * s], [x, y + 3 * s], [x + 8 * s, y + 2 * s], [x + 12 * s, y - 2 * s], [x + 6 * s, y - 4 * s - a]]); };
  reg("austin-fc", {
    T: 4.6, ring: "220,255,230", halo: "rgba(0,177,64,A)",
    init: () => ({ m: particles(1711, 140) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), agua = h * 0.8, py = h * 0.66;
      fundo(() => { sky(ctx, w, h, TARDE); skyline(ctx, w, h, py - 20 * s, 1713, "#2a2030", "rgba(255,210,150,.5)", 0.3, m.x * -4); ctx.fillStyle = "#4a4048"; ctx.fillRect(w * 0.4, py, w * 0.6, 12 * s); for (let i = 0; i < 6; i++) { ctx.fillStyle = "#4a4048"; ctx.beginPath(); ctx.moveTo(w * 0.4 + i * 60 * s, agua); ctx.lineTo(w * 0.4 + i * 60 * s, py + 12 * s); ctx.arc(w * 0.4 + i * 60 * s + 30 * s, py + 12 * s, 30 * s, Math.PI, 0, true); ctx.lineTo(w * 0.4 + (i + 1) * 60 * s, agua); ctx.fill(); } });
      waves(ctx, t, w, h, agua / h, 1.4, "#3a3a5a", 0.4);
      const sai = span(t, 0, 1.6);
      for (const p of d.m) { if (p.x > sai) continue; const q = (sai - p.x) * 1.4, x = w * (0.44 + p.y * 0.5) + q * 60 * s, y = py + 30 * s - q * 160 * s * (0.6 + p.s * 0.3); if (y > 0) morcego(ctx, x, y, s * 0.4, t * 20 + p.p); }
      viagem(ctx, t, L, s, w * 0.72, h * 0.4, 1.6, 4.5, (x, y, z) => morcego(ctx, x, y, z * 1.4, t * 20), "rgba(0,177,64,A)");
    },
  });

  /* Atlanta — a fênix, símbolo da cidade reconstruída depois do incêndio de 1864, renasce das brasas e voa até o escudo */
  const fenix = (ctx, x, y, s, bate) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); const a = Math.sin(bate) * 10; glow(ctx, 0, 0, 34, "rgba(255,120,40,A)", 0.7); ctx.fillStyle = "#ff8a2a"; ctx.beginPath(); ctx.moveTo(0, -4); ctx.quadraticCurveTo(-18, -24 - a, -36, -12 - a); ctx.quadraticCurveTo(-18, -4, -4, 6); ctx.moveTo(0, -4); ctx.quadraticCurveTo(18, -24 - a, 36, -12 - a); ctx.quadraticCurveTo(18, -4, 4, 6); ctx.fill(); ctx.fillStyle = "#ffd27a"; ctx.beginPath(); ctx.ellipse(0, 2, 5, 10, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#ff8a2a"; ctx.beginPath(); ctx.moveTo(-4, 12); ctx.lineTo(0, 30); ctx.lineTo(4, 12); ctx.fill(); ctx.restore(); };
  reg("atlanta-united-fc", {
    T: 4.6, ring: "255,230,200", halo: "rgba(128,0,10,A)",
    init: () => ({ b: particles(1721, 70) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), base = h * 0.9;
      fundo(() => { sky(ctx, w, h, [[0, "#0a0408"], [0.6, "#3a0a10"], [1, "#8a2a10"]]); skyline(ctx, w, h, base, 1723, "#14080a", "rgba(255,170,100,.5)", 0.4, m.x * -4); });
      for (const p of d.b) { const q = ((t * 0.4 * p.v + p.y) % 1 + 1) % 1; ctx.fillStyle = `rgba(255,${120 + p.s * 80},40,${0.7 * (1 - q)})`; ctx.fillRect(w * (0.5 + p.x * 0.4), base - q * 120 * s, 2, 2); }
      const sobe = ease.out(span(t, 0.2, 1.5)), fx = w * 0.7, fy = lerp(base - 10 * s, h * 0.4, sobe);
      if (t < 1.6) fenix(ctx, fx, fy, s * (0.4 + 0.8 * sobe), t * 6);
      viagem(ctx, t, L, s, fx, fy, 1.5, 4.5, (x, y, z) => fenix(ctx, x, y, z, t * 6), "rgba(128,0,10,A)");
    },
  });

  /* D.C. United — o obelisco do Monumento a Washington refletido no espelho d'água do National Mall; a luz do topo vai até o escudo */
  reg("d-c-united", {
    T: 4.6, ring: "255,225,225", halo: "rgba(239,62,66,A)",
    init: () => ({ st: starfield(1731, 60, 0.4) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), ox = w * 0.7, base = h * 0.6;
      fundo(() => { sky(ctx, w, h, NOITE); stars(ctx, d.st, t, w, h, 0.5, 0); const ob = (sg, a) => pinta(ctx, a, [[ox - 10 * s, base], [ox - 7 * s, base - sg * 200 * s], [ox, base - sg * 214 * s], [ox + 7 * s, base - sg * 200 * s], [ox + 10 * s, base]]); ob(1, "#e8e0d0"); ob(-1, "rgba(232,224,208,.3)"); ctx.fillStyle = "#0a1022"; ctx.fillRect(0, base, w * 0.38, 3); });
      shimmer(ctx, t, w, h, base / h + 0.01, 0.97, "rgba(255,240,220,A)", 40);
      const acende = span(t, 0.2, 1.2); glow(ctx, ox, base - 212 * s, 24 * s, "rgba(255,80,80,A)", acende);
      viagem(ctx, t, L, s, ox, base - 212 * s, 1.2, 4.5, (x, y, z) => luz(ctx, x, y, z, "rgba(239,62,66,A)"), "rgba(239,62,66,A)");
    },
  });

  /* Sporting Kansas City — o jazz da 18th & Vine: o saxofone toca sob o letreiro, as notas sobem e a última vai até o escudo */
  const nota = (ctx, x, y, s) => { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(x, y, 5 * s, 4 * s, -0.4, 0, TAU); ctx.fill(); ctx.fillRect(x + 3.6 * s, y - 16 * s, 2 * s, 16 * s); ctx.fillRect(x + 3.6 * s, y - 16 * s, 8 * s, 3 * s); };
  reg("sporting-kansas-city", {
    T: 4.6, ring: "220,235,255", halo: "rgba(145,176,213,A)",
    init: () => ({}),
    draw({ t, ctx, w, h, L, m, fundo }) {
      const s = tam(w, h), sx = w * 0.66, sy = h * 0.66;
      fundo(() => { sky(ctx, w, h, NOITE); skyline(ctx, w, h, h * 0.92, 1741, "#0a1222", "rgba(255,200,140,.5)", 0.28, m.x * -4); });
      ctx.strokeStyle = `rgba(255,120,80,${0.6 + 0.4 * Math.sin(t * 6)})`; ctx.lineWidth = 3 * s; ctx.strokeRect(w * 0.5, h * 0.18, 120 * s, 30 * s);
      ctx.strokeStyle = "#d8b04a"; ctx.lineWidth = 8 * s; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(sx - 10 * s, sy - 60 * s); ctx.lineTo(sx - 10 * s, sy); ctx.quadraticCurveTo(sx - 10 * s, sy + 24 * s, sx + 14 * s, sy + 20 * s); ctx.quadraticCurveTo(sx + 30 * s, sy + 14 * s, sx + 26 * s, sy - 4 * s); ctx.stroke(); ctx.lineCap = "butt";
      for (let i = 0; i < 5; i++) { const q = span(t, i * 0.25, i * 0.25 + 1.2); if (q > 0 && q < 1) nota(ctx, sx + 26 * s + q * 60 * s + Math.sin(q * 6 + i) * 10 * s, sy - 10 * s - q * 120 * s, s); }
      viagem(ctx, t, L, s, sx + 60 * s, sy - 100 * s, 1.5, 4.5, (x, y, z) => nota(ctx, x, y, z * 1.4), "rgba(145,176,213,A)");
    },
  });

  /* CF Montréal — a cruz iluminada do Mont Royal sobre a cidade à noite e a neve caindo; a flor-de-lis do Quebec brilha e vai até o escudo */
  const lis = (ctx, x, y, s) => { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(x, y - 18 * s); ctx.quadraticCurveTo(x + 7 * s, y - 8 * s, x + 3 * s, y + 2 * s); ctx.quadraticCurveTo(x + 10 * s, y - 6 * s, x + 16 * s, y - 2 * s); ctx.quadraticCurveTo(x + 12 * s, y + 6 * s, x + 3 * s, y + 6 * s); ctx.lineTo(x + 6 * s, y + 14 * s); ctx.lineTo(x - 6 * s, y + 14 * s); ctx.lineTo(x - 3 * s, y + 6 * s); ctx.quadraticCurveTo(x - 12 * s, y + 6 * s, x - 16 * s, y - 2 * s); ctx.quadraticCurveTo(x - 10 * s, y - 6 * s, x - 3 * s, y + 2 * s); ctx.quadraticCurveTo(x - 7 * s, y - 8 * s, x, y - 18 * s); ctx.fill(); glow(ctx, x, y, 26 * s, "rgba(180,210,255,A)", 0.6); };
  reg("cf-montreal", {
    T: 4.6, ring: "220,230,255", halo: "rgba(0,51,161,A)",
    init: () => ({ n: particles(1751, 120) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const s = tam(w, h), mx = w * 0.72;
      fundo(() => { sky(ctx, w, h, [[0, "#020818"], [0.6, "#0e1e40"], [1, "#2a3a5a"]]); pinta(ctx, "#0a1424", [[w * 0.42, h * 0.7], [mx, h * 0.34], [w, h * 0.6], [w, h * 0.7]]); skyline(ctx, w, h, h * 0.94, 1753, "#06101e", "rgba(255,220,160,.5)", 0.26, m.x * -4); });
      ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(mx, h * 0.34); ctx.lineTo(mx, h * 0.2); ctx.moveTo(mx - 10 * s, h * 0.25); ctx.lineTo(mx + 10 * s, h * 0.25); ctx.stroke(); glow(ctx, mx, h * 0.26, 30 * s, "rgba(220,230,255,A)", 0.5);
      for (const p of d.n) { const q = ((t * 0.15 * p.v + p.y) % 1 + 1) % 1; ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.fillRect(w * (0.38 + p.x * 0.62) + Math.sin(t + p.p) * 6, h * q, 2, 2); }
      const lx = w * 0.6, ly = h * 0.5 - span(t, 0.4, 1.3) * 20 * s;
      if (t < 1.4) lis(ctx, lx, ly, s * span(t, 0.1, 0.8));
      viagem(ctx, t, L, s, lx, ly, 1.3, 4.5, (x, y, z) => lis(ctx, x, y, z), "rgba(0,51,161,A)");
    },
  });
})();
