/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 19d8a728e2 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — identidade visual de todos os outros clubes do site (Séries C e D, Copa do Brasil, estaduais,
   Libertadores e Sul-Americana): a mesma linguagem da Série A, montada a partir dos dados de js/identidades.js.
   Cada clube ganha:
     · a cena de abertura com a FOTO DA SUA CIDADE (Wikimedia Commons, licença livre, crédito na faixa), tingida nas
       cores do clube, a câmera se aproximando, a luz acendendo a cidade e o mascote (lido do apelido: leão, galo,
       touro, ave, caravela; sem mascote conhecido, um cometa nas cores do clube) voando até formar o escudo;
     · o placar do GOL! nas cores do escudo e o relógio que para no placar da MAIOR GOLEADA da história do clube
       (só quando a Wikipédia registra o placar e o adversário sem ambiguidade);
     · bordão, ficha (fundação, cidade, estádio, apelido) e o escudo oficial (ESPN ou, sem ele, o do Commons guardado
       no próprio site, em img/escudos/).
   Os 20 da Série A e os 20 de js/clubes-acesso.js continuam com as cenas feitas à mão: aqui só entra quem não tem.
   ========================================================================== */
(() => {
  const ID = window.IDENTIDADES?.clubes;
  if (!ID || !window.CLUBES_EXTRA) return;
  const ESPN = (id) => (id ? `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png` : null);
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const slug = (s) => norm(s).replace(/ /g, "-").slice(0, 40);
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const mix = (h, k, alvo = "#000000") => "#" + rgb(h).map((v, i) => Math.round(v + (rgb(alvo)[i] - v) * k).toString(16).padStart(2, "0")).join("");
  const hash = (s) => { let x = 0; for (const ch of String(s)) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x; };
  const OK = (c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c);
  const COMP = { "serie-b": "Série B", "serie-c": "Série C", "serie-d": "Série D", paulistao: "Paulistão", carioca: "Carioca", mineiro: "Mineiro", gauchao: "Gauchão", "copa-do-brasil": "Copa do Brasil", libertadores: "Libertadores", "sul-americana": "Sul-Americana" };
  const PEQ = new Set(["ec", "fc", "sc", "ac", "cr", "ca", "aa", "ad", "de", "do", "da", "e", "clube", "esporte", "futebol", "club", "sport", "atletico", "sociedade", "associacao", "deportivo"]);
  const sigla = (n) => { const w = norm(n).split(" ").filter((x) => x && !PEQ.has(x)); return (w.length > 1 ? w[0].slice(0, 2) + w[1][0] : (w[0] || "clu").slice(0, 3)).toUpperCase(); };

  /* ---------- mascote pelo apelido ---------- */
  function mascote(x) {
    const t = norm(`${x.apelido || ""} ${x.oficial || ""} ${x.nome}`);
    if (/\bleao|\bleon\b|leoes/.test(t)) return "leao";
    if (/\bgalo|gallo|galinho/.test(t)) return "galo";
    if (/touro|\btoro\b|\bboi\b|bufalo/.test(t)) return "touro";
    if (/aguia|aguila|urubu|gaviao|falcao|canario|periquito|carcara|condor|passaro|coruja|tucano|azulao|pato|cardeal|andorinha|cacique/.test(t)) return "ave";
    if (/lusa|portugu|caravel|nautic|naval|marinheir|\bporto\b|navegant/.test(t)) return "caravela";
    return "cometa";
  }

  /* silhueta da cidade: [x, largura, altura de 0 a 1]. ">>>" e não ">>": com sinal, metade dos clubes sorteava prédio de
     largura negativa, o desenho nunca chegava ao fim da tela e a página travava (Avaí, Londrina, América-MG...) */
  const predios = (id, w) => { const r = hash(id), l = []; for (let px = 0; px < w;) { const bw = 18 + ((r >>> (px % 13)) % 40); l.push([px, bw, 0.12 + (((r * (px + 7)) >>> 3) % 100) / 520]); px += bw; } return l; };

  const CL = {}, PELA_ESPN = {}, PELO_NOME = {};
  for (const [tid, x] of Object.entries(ID)) {
    let id = "m-" + slug(x.nome);
    if (window.CLUBES_EXTRA[id] || CL[id]) id += "-" + tid;
    let cores = (x.cores || []).filter(OK);
    // a cor de faixa precisa aparecer no fundo escuro e não ser branco
    cores.sort((a, b) => (lum(a) > 0.8) - (lum(b) > 0.8));
    if (!cores.length) cores = [`#${(hash(x.nome) & 0xffffff).toString(16).padStart(6, "0")}`];
    if (cores.length < 2) cores.push(lum(cores[0]) > 0.4 ? "#111111" : "#ffffff");
    const divisao = ["serie-b", "serie-c", "serie-d"].find((c) => x.comps.includes(c));
    const c = {
      id, name: x.nome, short: sigla(x.nome), abbr: sigla(x.nome), city: x.cidade || "", uf: x.uf || x.pais || "", founded: x.fundado || "—",
      stadium: x.estadio || "", nick: x.apelido || x.oficial || x.nome, colors: [cores[0], cores[1], "#ffffff"], kit: "solid",
      espn: x.espn, extra: true, mundo: true, pais: x.pais || (x.br ? "Brasil" : ""), oficial: x.oficial, comps: x.comps,
      divisao: divisao ? COMP[divisao] : x.br ? COMP[x.comps.find((k) => COMP[k] && !/copa|libert|sul-/.test(k))] || "Copa do Brasil" : x.pais || "CONMEBOL",
      goleada: x.goleada || null, mascote: mascote(x), idol: null, nomes: [x.nome, x.oficial].filter(Boolean),
    };
    const logo = x.escudo || ESPN(x.espn);
    Object.defineProperty(c, "logo", { enumerable: true, configurable: true, get: () => (window.PLACAR_CONFIG?.escudosOficiais === true ? logo || undefined : undefined) });
    CL[id] = c;
    if (x.espn) PELA_ESPN[x.espn] = id;
    PELA_ESPN[tid] = id;
    for (const n of c.nomes) PELO_NOME[norm(n)] = PELO_NOME[norm(n)] || id;
  }
  Object.assign(window.CLUBES_EXTRA, CL);
  const deTime = (t) => (t ? CL[PELA_ESPN[String(t.id)] || PELO_NOME[norm(t.nome)]] || null : null);
  window.CLUBES_MUNDO = Object.freeze({ deTime, predios, todos: () => Object.values(CL), escudo: (nome, espnId) => { const c = CL[PELA_ESPN[String(espnId)] || PELO_NOME[norm(nome)]]; return c?.logo || null; } });

  /* ---------- bordão, GOL! e relógio da maior goleada ---------- */
  const G = window.GOALBUG, S = window.SCENES;
  function marca(c) {
    const [a, b] = c.colors, base = mix(a, 0.55), ink = lum(base) > 0.5 ? "#111111" : "#ffffff";
    const listra = lum(b) > 0.85 && lum(a) > 0.85 ? "#111111" : b;
    G?.registra(c.id, {
      pal: [a, lum(a) > 0.55 ? "#111111" : "#ffffff", base, ink],
      sym: G.pecas.star(0, 0, 22, ink),
      deco: () => G.pecas.vstripes([a, listra], 10 + (hash(c.id) % 6)),
      feito: c.goleada ? [c.goleada[0], c.goleada[1], c.goleada[2], c.goleada[3] || "", `maior goleada da história do ${c.name} (Wikipédia)`] : undefined,
    });
    const lugar = c.city ? (c.uf && c.uf !== c.pais && c.pais === "Brasil" ? `${c.city}` : c.city) : c.pais;
    S?.registraMotto(c.id, c.nick && norm(c.nick) !== norm(c.name) && c.nick !== c.oficial ? `${c.nick}!` : lugar ? `${lugar} em campo` : c.name);
  }
  Object.values(CL).forEach(marca);

  /* ---------- cena de abertura: a cidade, a luz e o mascote ---------- */
  const H = window.HERO_SCENES, K = H?.kit;
  // clubes de outras ligas (js/clubes-ligas.js) usam a mesma identidade: ficha, GOL!, bordão e cena
  window.CLUBES_MUNDO_KIT = Object.freeze({ mascote, marca, cena: (c, x) => (K?.pecas && K.cidade ? cena(c, x) : null), lum, mix });
  if (!K?.pecas || !K.cidade) return;
  const { clamp, lerp, span, ease } = K;
  const { sky, glow, starfield, stars, particles, raios, nevoa, toCrest, reg, bird, rooster, lionHead, bull, caravel } = K.pecas;
  const TAU = Math.PI * 2, T = 4.6;
  const fim = (t) => 1 - span(t, T - 0.25, T + 0.15);
  const rgbTxt = (h) => rgb(h).join(",");
  for (const [tid, x] of Object.entries(ID)) cena(CL[PELA_ESPN[tid]], x);
  function cena(c, x) {
    if (!c) return;
    const [a, b] = c.colors, claro = lum(b) > lum(a) ? b : a;
    // a foto da cidade vale também para a cena feita à mão dos clubes das ligas de fora (ela desenha por cima; o fundo desenhado é a reserva);
    // cena feita à mão de outros clubes continua como foi aprovada
    if (x.cidadeFoto && !K.cidade.FOTOS[c.id] && (c.liga || !H.has?.(c.id))) {
      K.cidade.FOTOS[c.id] = { nome: x.cidadeFoto.nome || x.cidade, w960: x.cidadeFoto.src, w1920: x.cidadeFoto.src, ar: 16 / 9, autor: x.cidadeFoto.autor, licenca: x.cidadeFoto.licenca,
        pagina: x.cidadeFoto.pagina, fonte: x.cidadeFoto.fonte || "Wikimedia Commons", sombra: mix(a, 0.82), luz: a, forca: 0.32, tom: "natural", foco: [0.5, 0.5], cel: [0.5, 0.5, 1.2] };
    }
    if (H.has?.(c.id)) return;
    const tipo = c.mascote;
    reg(c.id, {
      T, ring: rgbTxt(mix(claro, 0.25, "#ffffff")), halo: `rgba(${rgbTxt(a)},A)`,
      init: () => ({ po: particles(hash(c.id) % 997, 110), st: starfield(hash(c.id) % 389, 80, 0.55) }),
      draw({ t, ctx, w, h, L, m, d, fundo }) {
        fundo(() => {
          sky(ctx, w, h, [[0, mix(a, 0.9)], [0.6, mix(a, 0.75)], [1, "#030303"]]);
          stars(ctx, d.st, t, w, h, 0.6, m.x * -6);
          // silhueta de cidade desenhada (reserva enquanto a foto não chega)
          ctx.fillStyle = "#050505";
          ctx.beginPath(); ctx.moveTo(0, h);
          for (const [px, bw, bh] of predios(c.id, w)) { ctx.lineTo(px, h - bh * h); ctx.lineTo(px + bw, h - bh * h); }
          ctx.lineTo(w, h); ctx.fill();
        });
        // a luz do estádio acende sobre a cidade, nas cores do clube
        const luz = ease.inOutSine(span(t, 0.3, 2.4));
        raios(ctx, w * 0.62, -h * 0.1, w, h, `rgba(${rgbTxt(claro)},A)`, 0.22 * luz, t, 7);
        nevoa(ctx, t, w, h, 0.78, `rgba(${rgbTxt(a)},A)`, 0.35 * luz);
        for (const p of d.po) {
          const px = p.x * w + Math.sin(t * 0.6 + p.p) * 12 + m.x * -10, py = h - ((p.y * h + t * 22 * p.v) % (h * 1.1));
          ctx.fillStyle = `rgba(${rgbTxt(p.v > 0.6 ? claro : a)},${0.5 * luz * (0.4 + 0.6 * Math.sin(t * 3 + p.p))})`; ctx.fillRect(px, py, 1.6 * p.s, 1.6 * p.s);
        }
        // o mascote entra e voa até o escudo
        const sai = ease.out(span(t, 1.1, 3.1)), k = ease.inOut(span(t, 3.1, T));
        const esc = L.cs / 260;
        ctx.save(); ctx.globalAlpha = sai * fim(t);
        if (tipo === "ave") {
          for (let i = 0; i < 4; i++) { const [bx, by] = toCrest(k, lerp(-w * 0.1, w * (0.2 + i * 0.07), sai), h * (0.3 + i * 0.06), L, 0.4); bird(ctx, bx, by, lerp(0.7, 1.3, sai) * esc * (1 - i * 0.15), t * 7 + i, i ? mix(claro, 0.3) : claro, -0.1); }
        } else {
          const [mx, my] = toCrest(k, lerp(w * 0.12, w * 0.4, sai), h * 0.72, L, 0.5), s = lerp(0.6, 1.4, Math.max(sai * 0.8, k)) * esc;
          glow(ctx, mx, my, 90 * s, `rgba(${rgbTxt(claro)},A)`, 0.35);
          if (tipo === "leao") lionHead(ctx, mx, my, s * 0.9, Math.max(0, Math.sin(t * 2.2)) * span(t, 2, 3), a, mix(claro, 0.1, "#ffffff"));
          else if (tipo === "galo") rooster(ctx, mx, my, s * 1.1, span(t, 2.2, 2.9), t, "#050505", claro);
          else if (tipo === "touro") bull(ctx, mx, my, s, t * 9, 1, "#111111");
          else if (tipo === "caravela") caravel(ctx, mx, my, s * 0.8, Math.sin(t * 1.4) * 0.05);
          else {
            // cometa: a bola com a cauda nas cores do clube
            for (let i = 14; i >= 0; i--) { const q = i / 14, [tx, ty] = toCrest(Math.max(0, k - q * 0.12), lerp(w * 0.12, w * 0.4, Math.max(0, sai - q * 0.15)), h * 0.72, L, 0.5); ctx.fillStyle = `rgba(${rgbTxt(i % 2 ? a : claro)},${0.5 * (1 - q)})`; ctx.beginPath(); ctx.arc(tx, ty, (10 - q * 7) * s, 0, TAU); ctx.fill(); }
            ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(mx, my, 11 * s, 0, TAU); ctx.fill();
            ctx.fillStyle = "#111"; for (let i = 0; i < 5; i++) { const ag = t * 4 + (i * TAU) / 5; ctx.beginPath(); ctx.arc(mx + Math.cos(ag) * 6 * s, my + Math.sin(ag) * 6 * s, 2.2 * s, 0, TAU); ctx.fill(); }
          }
        }
        ctx.restore();
        ctx.globalAlpha = clamp(1);
      },
    });
  }
})();
