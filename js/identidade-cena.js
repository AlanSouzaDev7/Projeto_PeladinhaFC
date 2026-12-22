/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 466b487401 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — camada de identidade das aberturas dos clubes (HERO_SCENES.camadaIdentidade)
   Inspirada no pacote de referências de motion design que o dono mandou em 22/12/2026 (aberturas de escudos feitas no
   After Effects): escudo montado em etapas, mascote como protagonista, padrão do clube no fundo, tipografia gigante
   com o apelido e brilho final. Fica POR CIMA da cena de cada clube (js/hero-scenes*.js), sem apagar nada dela, e
   anda junto com o placar do GOL! (T = segundo em que o escudo salta no placar):
     0 → 1,3 s      abertura no estilo do clube, saindo do ponto do escudo: anéis nas cores (íris) ou manchas de
                    tinta, listras do uniforme abrindo como cortina, faixas diagonais ou ondas (o padrão é o da faixa
                    do GOL!)
     0,5 s →        o apelido gigante, em contorno, entra subindo e desliza devagar ao fundo (pôster de abertura)
     T−2,15 → T−0,8 o momento do mascote, um de três (cada clube sempre com o mesmo): caleidoscópio em volta do
                    ponto do escudo (o galo do Tottenham), voo com linhas de velocidade (a águia da Lazio) ou carimbo
                    gigante com onda de choque (a águia da Alemanha); termina num clarão com papel picado nas cores
                    do clube no instante em que o placar entra
     T−0,8 →        o padrão do clube respira atrás do placar
   O custo por quadro é de poucas cópias de imagem: o símbolo e o texto são desenhados uma vez numa tela própria.
   Movimento reduzido: só o quadro final (padrão e apelido parados). Aparelho lento (modo econômico): sem o
   caleidoscópio. Flamengo e Inter de Limeira já abrem com as listras do uniforme: a abertura deles fica a deles.
   ========================================================================== */
(() => {
  "use strict";
  const H = window.HERO_SCENES;
  if (!H || !H.kit) return;
  const { clamp, lerp, span, ease } = H.kit;
  const TAU = Math.PI * 2;
  const PROPRIA = new Set(["flamengo", "inter-limeira"]); // abertura própria com as listras da camisa
  // clubes do pacote de referências seguem o vídeo deles: o Cruzeiro, a Inter e o City abrem com anéis, o Chelsea com
  // tinta; a águia da Lazio, o touro do Bragantino e a baleia do Santos chegam voando, os galos do Tottenham giram
  const ABRE = { cruzeiro: "aneis", "inter-de-milao": "aneis", "manchester-city": "aneis", "real-madrid": "aneis", atalanta: "aneis", arsenal: "aneis", chelsea: "tinta" };
  const MOMENTO = { lazio: 1, bragantino: 1, santos: 1, tottenham: 0, cruzeiro: 0, "bayern-de-munique": 2 };
  const reduz = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cache = new Map(); // id do clube -> identidade (símbolo e texto já desenhados)

  /* ---------- cores ---------- */
  const hex6 = (c) => {
    const s = String(c || "").trim();
    if (/^#[0-9a-f]{3}$/i.test(s)) return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`;
    return /^#[0-9a-f]{6}$/i.test(s) ? s : "#888888";
  };
  const rgb = (c) => { const h = hex6(c); return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };
  const luz = (c) => { const [r, g, b] = rgb(c); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
  const rgba = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
  const ease3 = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

  /* ---------- identidade do clube: a mesma da faixa do GOL! (js/goal-bug.js) ---------- */
  function apelidoDe(c) {
    const n = String(c.nick || "").trim();
    // apelido curto e de uma ou duas palavras rende melhor gigante; senão, o nome curto do clube
    const palavras = n.split(/\s+/).filter(Boolean);
    let nome = n && n.length <= 16 && palavras.length <= 2 && n !== c.name ? n : "";
    // apelido longo ("Tricolor Paulista"): a primeira palavra, se tiver força sozinha; senão o nome do clube
    if (!nome && palavras[0] && palavras[0].length >= 5) nome = palavras[0];
    if (!nome) nome = String(c.name || "").length <= 14 ? c.name : c.short || c.abbr || c.name || "";
    return nome.toLocaleUpperCase("pt-BR");
  }
  function ident(st) {
    const id = st.clubId || st.club?.id || "";
    let x = cache.get(id);
    if (x) return x;
    const c = st.club || {}, G = window.GOALBUG?.identidade?.(id, c) || {};
    const pal = (G.pal || [c.colors?.[0], "#ffffff", c.colors?.[0], "#ffffff"]).map(hex6);
    // a cor principal (a base da arte do GOL!) vem primeiro: é ela que cobre a tela na abertura
    const base = [pal[2], ...(G.cores || []), pal[0], pal[3], ...(c.colors || [])].map(hex6);
    const cores = base.filter((v, i) => base.indexOf(v) === i).slice(0, 5);
    // cor de destaque: a mais viva das cores do clube (a que aparece sobre o fundo escuro da cena)
    const viva = [...cores].sort((a, b) => Math.abs(luz(b) - 0.55) - Math.abs(luz(a) - 0.55)).pop() || "#ffffff";
    const listras = (G.listras || []).map(hex6);
    x = { id, pal, cores, viva, listras: listras.length >= 2 ? listras : cores, tipo: G.tipo || "aneis", sym: G.sym || null, apelido: apelidoDe(c), simbolo: null, texto: null };
    if (x.sym) carregaSimbolo(x);
    cache.set(id, x);
    // poucos clubes guardados: cada um leva o símbolo (192 px) e o texto gigante
    while (cache.size > 6) { const [k, v] = cache.entries().next().value; libera(v); cache.delete(k); }
    return x;
  }
  function libera(x) {
    for (const cv of [x.simbolo, x.texto?.cv]) if (cv) { cv.width = 0; cv.height = 0; }
    x.simbolo = null; x.texto = null;
  }
  // o símbolo do mascote (SVG do próprio site) vira uma imagem de 192 px, uma vez por clube
  function carregaSimbolo(x) {
    const im = new Image();
    im.decoding = "async";
    im.onload = () => {
      const S = 192, cv = document.createElement("canvas");
      cv.width = cv.height = S;
      cv.getContext("2d").drawImage(im, 0, 0, S, S);
      x.simbolo = cv;
    };
    im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-28 -28 56 56" width="192" height="192">${x.sym}</svg>`);
  }

  /* ---------- 1. abertura no estilo do clube (0 → 1,3 s) ---------- */
  function abertura(ctx, x, t, w, h, sp) {
    const k = span(t, 0.08, 1.3);
    if (k >= 1) return;
    const [c0, c1, c2] = [x.cores[0], x.cores[1] || x.pal[3], x.cores[2] || x.pal[1]];
    ctx.save();
    if (x.tipo === "listras-v" || x.tipo === "listras-h") {
      // as listras do uniforme cobrem a tela e se abrem como cortina, alternando o sentido (uma de cada vez)
      const n = 9, vert = x.tipo === "listras-v";
      for (let i = 0; i < n; i++) {
        const ki = ease3(clamp((k - i * 0.035) / 0.72));
        if (ki >= 1) continue;
        ctx.fillStyle = x.listras[i % x.listras.length];
        const lado = i % 2 ? 1 : -1;
        if (vert) ctx.fillRect((i / n) * w - 0.5, lado * ki * h * 1.05, w / n + 1, h);
        else ctx.fillRect(lado * ki * w * 1.05, (i / n) * h - 0.5, w, h / n + 1);
      }
    } else if (x.tipo === "diagonal") {
      // faixas diagonais varrem a tela para a direita, em leque
      const n = 7, bw = (w + h) / n;
      ctx.translate(w / 2, h / 2); ctx.rotate(-0.5); ctx.translate(-w, -h);
      for (let i = 0; i < n; i++) {
        const ki = ease3(clamp((k - i * 0.04) / 0.7));
        if (ki >= 1) continue;
        ctx.fillStyle = x.listras[i % x.listras.length];
        ctx.fillRect(i * bw * 1.15 + ki * (w + h) * 1.6, -h, bw * 1.15 + 1, h * 4);
      }
    } else if (x.tipo === "ondas") {
      // três ondas descem e levam a cor embora
      for (let i = 2; i >= 0; i--) {
        const ki = ease3(clamp((k - i * 0.1) / 0.72)), y0 = ki * h * 1.25;
        ctx.fillStyle = [c0, c1, c2][i];
        ctx.beginPath(); ctx.moveTo(0, h);
        for (let xx = 0; xx <= w + 12; xx += 12) ctx.lineTo(xx, y0 + Math.sin(xx * 0.018 + t * 5 + i) * h * 0.035 - i * h * 0.04);
        ctx.lineTo(w, h * 2); ctx.lineTo(0, h * 2); ctx.closePath();
        ctx.fill();
      }
    } else if (ABRE[x.id] ? ABRE[x.id] === "tinta" : sorteioFixo(x.id + ":abre") === 1) {
      // tinta: manchas nas cores do clube se abrem a partir do escudo, com borda na segunda cor (o Chelsea, a Alemanha)
      tinta(ctx, x, t, w, h, sp, c0, c1);
    } else {
      // íris: um ponto de luz salta no lugar do escudo e anéis nas cores do clube se abrem a partir dele
      const R = Math.hypot(Math.max(sp.cx, w - sp.cx), Math.max(sp.cy, h - sp.cy)) + 30;
      const r = ease3(span(t, 0.22, 1.3)) * R, bandas = [R * 0.09, R * 0.05, R * 0.025];
      ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.arc(sp.cx, sp.cy, r + bandas[0] + bandas[1] + bandas[2], 0, TAU, true);
      ctx.fillStyle = c0; ctx.fill("evenodd");
      let r0 = r;
      [c1, c0, c2].forEach((cor, i) => {
        ctx.beginPath(); ctx.arc(sp.cx, sp.cy, r0 + bandas[i], 0, TAU); ctx.arc(sp.cx, sp.cy, r0, 0, TAU, true);
        ctx.fillStyle = cor; ctx.fill("evenodd"); r0 += bandas[i];
      });
      // o ponto de luz do começo (salta e some quando a íris abre)
      const kp = span(t, 0, 0.32), kd = 1 - span(t, 0.3, 0.55);
      if (kd > 0) {
        const rp = sp.cs * 0.09 * ease.outBack(kp);
        const g = ctx.createRadialGradient(sp.cx, sp.cy, 0, sp.cx, sp.cy, rp * 5);
        g.addColorStop(0, `rgba(255,255,255,${0.9 * kd})`); g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g; ctx.fillRect(sp.cx - rp * 5, sp.cy - rp * 5, rp * 10, rp * 10);
        ctx.fillStyle = `rgba(255,255,255,${kd})`; ctx.beginPath(); ctx.arc(sp.cx, sp.cy, rp, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
  }

  // a tinta é desenhada numa tela própria (a cor cobre, as manchas furam), só no primeiro segundo e pouco da cena
  let telaTinta = null;
  // contorno orgânico e suave: curvas pelos pontos médios (sem quinas, mesmo grande)
  function mancha(g, cx, cy, r, fase) {
    const n = 36, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, rr = r * (1 + 0.14 * Math.sin(a * 3 + fase) + 0.07 * Math.sin(a * 7 - fase * 1.7));
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    g.beginPath();
    const meio = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    let m0 = meio(pts[n - 1], pts[0]);
    g.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) { const p = pts[i], m = meio(p, pts[(i + 1) % n]); g.quadraticCurveTo(p[0], p[1], m[0], m[1]); }
    g.closePath(); g.fill();
  }
  function tinta(ctx, x, t, w, h, sp, c0, c1) {
    const dpr = ctx.getTransform().a || 1, W = Math.ceil(w * dpr), Hh = Math.ceil(h * dpr);
    if (!telaTinta) telaTinta = document.createElement("canvas");
    if (telaTinta.width !== W || telaTinta.height !== Hh) { telaTinta.width = W; telaTinta.height = Hh; }
    const g = telaTinta.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h);
    g.fillStyle = c0; g.fillRect(0, 0, w, h);
    // a mancha principal termina maior que a distância até o canto mais longe: no fim, nada da tinta sobra na tela
    const R = Math.hypot(Math.max(sp.cx, w - sp.cx), Math.max(sp.cy, h - sp.cy)) * 1.25;
    // a mancha principal no escudo e quatro respingos em volta, cada um com o seu tempo
    const gotas = [[0, 0, 1, 0.1], [-0.42, 0.28, 0.42, 0.22], [0.36, -0.3, 0.38, 0.28], [-0.2, -0.45, 0.32, 0.34], [0.45, 0.34, 0.36, 0.18]];
    for (const borda of [true, false]) {
      g.globalCompositeOperation = borda ? "source-over" : "destination-out";
      g.fillStyle = borda ? c1 : "#000";
      for (const [dx, dy, esc, t0] of gotas) {
        const k = ease3(span(t, t0, 1.25)), r = R * esc * k * (borda ? 1.06 : 1) + (borda ? sp.cs * 0.08 * k : 0);
        if (r > 0.5) mancha(g, sp.cx + dx * R * 0.9, sp.cy + dy * R * 0.9, r, t0 * 9 + k * 1.5);
      }
    }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(telaTinta, 0, 0); ctx.restore();
  }

  /* ---------- 2. o apelido gigante ao fundo ---------- */
  function textoGigante(x, st) {
    const px = Math.round(clamp(st.h * 0.3, 54, 190) * st.dpr);
    if (x.texto && x.texto.px === px) return x.texto;
    if (x.texto?.carregando === px) return null;
    const fonte = `900 ${px}px Archivo, "Archivo Black", system-ui, sans-serif`;
    // a fonte do site ainda não chegou: desenha quando chegar (com outra fonte o texto mudaria de largura no meio)
    if (document.fonts && !document.fonts.check(fonte)) {
      x.texto = { carregando: px };
      document.fonts.load(fonte).then(() => { if (x.texto?.carregando === px) x.texto = null; }).catch(() => {});
      return null;
    }
    const prepara = (g) => { g.font = fonte; try { g.fontStretch = "condensed"; } catch { /* navegador sem fontStretch */ } g.textBaseline = "alphabetic"; };
    const m = document.createElement("canvas").getContext("2d");
    prepara(m);
    const palavra = x.apelido, larg = Math.ceil(m.measureText(palavra).width), gap = Math.round(px * 0.42), passo = larg + gap;
    const cv = document.createElement("canvas");
    cv.width = Math.min(passo * 2, 16000); cv.height = Math.ceil(px * 2.1);
    const g = cv.getContext("2d");
    prepara(g);
    // linha de cima: só o contorno; linha de baixo: preenchida (as duas brancas; a cena dá a cor)
    g.lineWidth = Math.max(1.5, px / 70); g.strokeStyle = "#fff"; g.lineJoin = "round"; g.fillStyle = "#fff";
    for (let i = 0; i < 2; i++) {
      g.strokeText(palavra, i * passo, px * 0.9);
      g.fillText(palavra, i * passo, px * 1.95);
    }
    return (x.texto = { cv, px, passo, alto: px * 1.05 });
  }
  // desenha uma linha do texto, rolando, só à direita do título da página e esmaecendo na borda (fatias com transparência)
  function linhaTexto(ctx, T, linha, x0, y, escala, desloc, alfa, w, xFade0, xFade1) {
    const passo = T.passo * escala, sy = linha * T.alto, sh = T.alto, dh = sh * escala;
    let ini = (desloc % passo) - passo;
    const n = 6;
    for (let f = 0; f <= n; f++) {
      const a = f < n ? xFade0 + ((xFade1 - xFade0) * f) / n : xFade1, b = f < n ? xFade0 + ((xFade1 - xFade0) * (f + 1)) / n : w;
      ctx.save();
      ctx.beginPath(); ctx.rect(a, y - dh, b - a, dh * 1.1); ctx.clip();
      ctx.globalAlpha = alfa * (f < n ? (f + 0.5) / n : 1);
      for (let xx = ini + x0; xx < b; xx += passo) ctx.drawImage(T.cv, 0, sy, T.passo, sh, xx, y - dh, passo, dh);
      ctx.restore();
    }
  }
  function apelido(ctx, x, st, t, w, h) {
    const T = textoGigante(x, st);
    if (!T || !T.cv) return;
    const esc = 1 / st.dpr, k = reduz() ? 1 : ease.out(span(t, 0.5, 1.9)), sobe = (1 - k) * T.alto * esc * 0.6;
    const xFade0 = w * (w < 700 ? 0.0 : 0.34), xFade1 = w * (w < 700 ? 0.18 : 0.52), anda = reduz() ? 0 : t * 9;
    // contorno, mais alto, rola para a esquerda; o preenchido, embaixo, para a direita (paralaxe)
    linhaTexto(ctx, T, 0, w * 0.2, h * 0.8 + sobe, esc, -anda, 0.22 * k, w, xFade0, xFade1);
    linhaTexto(ctx, T, 1, w * 0.05, h * 0.99 + sobe * 1.4, esc, anda * 0.6, 0.08 * k, w, xFade0, xFade1);
  }

  /* ---------- 3. o caleidoscópio do mascote (T−2,15 → T−0,4) ---------- */
  function caleidoscopio(ctx, x, t, T, sp, fraco) {
    const u0 = T - 2.15, u1 = T - 1.62, u2 = T - 1.12, u3 = T - 0.8;
    if (t < u0 || t > T - 0.35) return;
    const { cx, cy, cs } = sp;
    ctx.save();
    // espirais que se abrem e giram (as linhas do caleidoscópio)
    const ka = span(t, u0, u3);
    for (let i = 0; i < 3; i++) {
      const r = cs * (0.55 + i * 0.42) * ease.out(span(t, u0 + i * 0.06, u1 + 0.2)), a0 = t * (1.4 + i * 0.35) + i * 2.1;
      const fim = 1 - span(t, u2 + 0.15, u3 + 0.1);
      if (r <= 0 || fim <= 0) continue;
      ctx.strokeStyle = rgba(i === 1 ? x.viva : "#ffffff", 0.55 * fim);
      ctx.lineWidth = Math.max(1.2, cs * 0.012); ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(cx, cy, r, a0, a0 + TAU * (0.25 + 0.35 * ka)); ctx.stroke();
    }
    // brilho na cor do clube por trás
    const kg = span(t, u0, u1) * (1 - span(t, u3, T - 0.35));
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, cs * 1.9);
    g.addColorStop(0, rgba(x.viva, 0.32 * kg)); g.addColorStop(1, rgba(x.viva, 0));
    ctx.fillStyle = g; ctx.fillRect(cx - cs * 1.9, cy - cs * 1.9, cs * 3.8, cs * 3.8);
    // as cópias do símbolo: abrem em leque (com sobra), giram e se fecham no centro
    const S = x.simbolo;
    if (S && !fraco) {
      const n = 8, abre = ease.outBack(span(t, u0, u1)), fecha = span(t, u2, u3), R = cs * 1.5 * abre * (1 - fecha * fecha * fecha);
      const giro = t * 0.9 + ease.inOut(span(t, u1, u3)) * 1.6, tam = cs * 0.66 * (0.4 + 0.6 * abre) * (1 - fecha * 0.45);
      const alfa = clamp(span(t, u0, u0 + 0.2)) * (1 - span(t, u3 - 0.08, u3 + 0.05));
      for (let i = 0; i < n; i++) {
        const a = giro + (i * TAU) / n, px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R;
        // rastro de velocidade quando se fecham
        if (fecha > 0 && fecha < 1) {
          ctx.strokeStyle = `rgba(255,255,255,${0.35 * alfa * (1 - fecha)})`; ctx.lineWidth = Math.max(1, cs * 0.01);
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(cx + Math.cos(a) * (R + cs * 0.55), cy + Math.sin(a) * (R + cs * 0.55)); ctx.stroke();
        }
        ctx.save(); ctx.translate(px, py); ctx.rotate(a + Math.PI / 2); ctx.globalAlpha = alfa;
        ctx.shadowColor = rgba(x.viva, 0.9); ctx.shadowBlur = tam * 0.35;
        ctx.drawImage(S, -tam / 2, -tam / 2, tam, tam); ctx.restore();
      }
    }
    ctx.restore();
    // o clarão: um anel de luz no instante em que o placar entra, e o papel picado nas cores do clube
    flash(ctx, t, u3, sp);
    if (!fraco) papelPicado(ctx, x, t, u3, sp);
  }

  /* ---------- 3b. os outros dois momentos do mascote: cada clube fica sempre com o mesmo dos três ---------- */
  // número fixo a partir do id (o mesmo clube sempre com o mesmo momento; clubes vizinhos variam)
  const sorteioFixo = (id) => { let h = 2166136261; for (const ch of String(id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h >>> 0) % 3; };
  // papel picado nas cores do clube no clarão (posições de conta fixa, sem sorteio a cada quadro)
  function papelPicado(ctx, x, t, t0, sp) {
    const k = span(t, t0, t0 + 1.1);
    if (k <= 0 || k >= 1) return;
    const { cx, cy, cs } = sp, cores = [...x.cores, "#ffffff"];
    for (let i = 0; i < 22; i++) {
      const a = -Math.PI / 2 + ((i * 137.5) % 360) * (Math.PI / 180), v = cs * (0.9 + ((i * 53) % 9) * 0.12);
      const px = cx + Math.cos(a) * v * ease.out(k), py = cy + Math.sin(a) * v * ease.out(k) + cs * 0.9 * k * k;
      ctx.save(); ctx.translate(px, py); ctx.rotate(i + k * 9); ctx.globalAlpha = 1 - k;
      ctx.fillStyle = cores[i % cores.length]; ctx.fillRect(-cs * 0.035, -cs * 0.018, cs * 0.07, cs * 0.036); ctx.restore();
    }
  }
  // voo: o símbolo atravessa a tela com linhas de velocidade e pousa no escudo (a águia da Lazio, o touro do Bragantino)
  function voo(ctx, x, t, T, sp, w, h) {
    const u0 = T - 2.15, u3 = T - 0.8;
    if (t < u0 || t > T - 0.35 || !x.simbolo) return;
    // sai do canto de baixo, faz um arco por baixo do nome do clube e freia ao pousar no escudo, junto com o placar
    const { cx, cy, cs } = sp, k = span(t, u0, u3), kk = ease.inOut(k);
    const x0 = -cs * 1.2, y0 = Math.min(h * 0.74, cy + cs * 1.6), px = lerp(x0, cx, kk), py = lerp(y0, cy, kk) + Math.sin(Math.PI * kk) * cs * 0.3;
    const tam = cs * lerp(1.15, 0.7, kk), alfa = clamp(span(t, u0, u0 + 0.15)) * (1 - span(t, u3 - 0.05, u3 + 0.08));
    ctx.save();
    // linhas de velocidade atrás: mais longas no meio do caminho, quando ele vai mais rápido
    const vel = clamp(4 * k * (1 - k) * 1.15);
    for (let i = 0; i < 9; i++) {
      const yy = py + (i - 4) * tam * 0.11, comp = (0.6 + ((i * 37) % 5) * 0.18) * cs * 2.4 * vel;
      ctx.strokeStyle = rgba(i % 3 ? "#ffffff" : x.viva, 0.5 * alfa * vel); ctx.lineWidth = Math.max(1, cs * (i % 3 ? 0.012 : 0.022)); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(px - tam * 0.45, yy); ctx.lineTo(px - tam * 0.45 - comp, yy); ctx.stroke();
    }
    // um halo claro por trás: o símbolo aparece sobre qualquer foto de cidade
    const gh = ctx.createRadialGradient(px, py, 0, px, py, tam * 0.85);
    gh.addColorStop(0, `rgba(255,255,255,${0.28 * alfa})`); gh.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gh; ctx.fillRect(px - tam, py - tam, tam * 2, tam * 2);
    ctx.globalAlpha = alfa; ctx.shadowColor = rgba(x.viva, 0.9); ctx.shadowBlur = tam * 0.3;
    ctx.translate(px, py); ctx.rotate(Math.sin(t * 6) * 0.04 * vel);
    ctx.drawImage(x.simbolo, -tam / 2, -tam / 2, tam, tam);
    ctx.restore();
    flash(ctx, t, u3, sp);
    papelPicado(ctx, x, t, u3, sp);
  }
  // carimbo: o símbolo entra gigante e bate no lugar do escudo com onda de choque (a águia da Alemanha)
  function carimbo(ctx, x, t, T, sp) {
    const u0 = T - 1.75, u3 = T - 0.8;
    if (t < u0 || t > T - 0.35 || !x.simbolo) return;
    const { cx, cy, cs } = sp, k = span(t, u0, u3), cai = k * k * k;
    const tam = cs * lerp(3.4, 0.72, cai), alfa = 0.25 + 0.75 * cai;
    ctx.save();
    ctx.globalAlpha = alfa * (1 - span(t, u3 - 0.02, u3 + 0.1));
    ctx.shadowColor = rgba(x.viva, 0.8); ctx.shadowBlur = cs * 0.25;
    ctx.translate(cx, cy); ctx.rotate((1 - cai) * -0.35);
    ctx.drawImage(x.simbolo, -tam / 2, -tam / 2, tam, tam);
    ctx.restore();
    // onda de choque: dois anéis na cor do clube e em branco
    const ko = span(t, u3, u3 + 0.6);
    if (ko > 0 && ko < 1) {
      ctx.save();
      ctx.strokeStyle = rgba(x.viva, 0.7 * (1 - ko)); ctx.lineWidth = Math.max(2, cs * 0.06 * (1 - ko));
      ctx.beginPath(); ctx.arc(cx, cy, cs * (0.4 + ko * 2.1), 0, TAU); ctx.stroke();
      ctx.restore();
    }
    flash(ctx, t, u3, sp);
    papelPicado(ctx, x, t, u3, sp);
  }
  function flash(ctx, t, u3, sp) {
    const kf = span(t, u3 - 0.05, u3 + 0.45);
    if (kf <= 0 || kf >= 1) return;
    const { cx, cy, cs } = sp;
    ctx.save();
    ctx.strokeStyle = `rgba(255,255,255,${0.85 * (1 - kf)})`; ctx.lineWidth = Math.max(2, cs * 0.03 * (1 - kf));
    ctx.beginPath(); ctx.arc(cx, cy, cs * (0.35 + kf * 1.6), 0, TAU); ctx.stroke();
    const gf = ctx.createRadialGradient(cx, cy, 0, cx, cy, cs * 1.2);
    gf.addColorStop(0, `rgba(255,255,255,${0.5 * (1 - kf)})`); gf.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gf; ctx.fillRect(cx - cs * 1.2, cy - cs * 1.2, cs * 2.4, cs * 2.4);
    ctx.restore();
  }

  /* ---------- 4. o padrão do clube atrás do placar ---------- */
  function padrao(ctx, x, t, T, sp, w) {
    const k = reduz() ? 1 : ease.out(span(t, T - 0.8, T + 0.6));
    if (k <= 0) return;
    const { cx, cy, cs } = sp, R = cs * (w < 700 ? 1.6 : 2.4);
    const claras = (x.tipo === "aneis" ? x.cores : x.listras).filter((c) => luz(c) > 0.18);
    const cores = claras.length ? claras : ["#ffffff"];
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
    const anda = reduz() ? 0 : t * 7;
    if (x.tipo === "listras-v" || x.tipo === "listras-h" || x.tipo === "diagonal") {
      ctx.translate(cx, cy); ctx.rotate(x.tipo === "listras-h" ? Math.PI / 2 : x.tipo === "diagonal" ? -0.5 : 0);
      const lw = cs * 0.2;
      for (let i = -14; i <= 14; i++) {
        if (i % 2) continue;
        const xx = i * lw + (anda % (lw * 2)), d = Math.abs(xx) / R;
        ctx.fillStyle = rgba(cores[(i / 2 + 20) % cores.length], 0.16 * k * Math.max(0, 1 - d * d));
        ctx.fillRect(xx, -R, lw, R * 2);
      }
    } else {
      // anéis concêntricos que se expandem devagar (o fundo do escudo da Inter, do City)
      ctx.lineWidth = Math.max(1.5, cs * 0.05);
      const passo = cs * 0.34;
      for (let r = (anda * 2) % passo; r < R; r += passo) {
        const d = r / R;
        ctx.strokeStyle = rgba(cores[Math.floor(r / passo) % cores.length], 0.14 * k * (1 - d));
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
      }
    }
    ctx.restore();
  }

  /* ---------- a camada inteira, chamada pelo palco (js/hero-scenes.js) depois de cada quadro da cena ---------- */
  function camada(ctx, t, st) {
    if (!st.club || st.w < 40) return;
    const x = ident(st), w = st.w, h = st.h, T = H.crestTime(st.clubId);
    const sp = st.spot || H.kit.crestSpot(w, h);
    if (reduz()) t = 99;
    padrao(ctx, x, t, T, sp, w);
    apelido(ctx, x, st, t, w, h);
    // o momento do mascote: cada clube com o seu (caleidoscópio, voo ou carimbo); aparelho lento fica com o mais leve
    const m = st.lowPower ? 0 : MOMENTO[x.id] ?? sorteioFixo(x.id);
    if (m === 1) voo(ctx, x, t, T, sp, w, h);
    else if (m === 2) carimbo(ctx, x, t, T, sp);
    else caleidoscopio(ctx, x, t, T, sp, st.lowPower);
    if (!PROPRIA.has(x.id)) abertura(ctx, x, t, w, h, sp);
    if (t > 1.4 && telaTinta && telaTinta.width) { telaTinta.width = 0; telaTinta.height = 0; }
  }
  H.camadaIdentidade = camada;
  window.IDENTIDADE_CENA = Object.freeze({ camada, ident, apelidoDe });
})();
