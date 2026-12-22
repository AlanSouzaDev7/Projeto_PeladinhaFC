/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 333caaf26c · Entre Linhas */
/* ==========================================================================
   PLACAR — fundo vivo
   Fundo escuro com brilho nas bordas (canto de cima à direita e de baixo à esquerda) nas cores do site
   ou do clube aberto, e uma grade de pontinhos: discretos no meio da tela (onde fica o conteúdo) e
   acesos, na cor do clube, perto dos brilhos. No computador, os pontinhos também acendem em volta do mouse.

   Desempenho: o fundo é desenhado uma vez numa imagem (canvas) e só é redesenhado quando muda o
   tamanho da tela, o tema ou o clube. O brilho do mouse é uma peça pequena que só muda de lugar.
   ========================================================================== */
(() => {
  const root = document.documentElement;
  const bd = document.querySelector(".backdrop");
  if (!bd) return;
  const spot = document.createElement("div");
  spot.className = "backdrop-spot";
  // duas camadas de canvas: uma na tela e outra para o próximo desenho (troca com esmaecimento)
  const camadas = [0, 1].map(() => { const c = document.createElement("canvas"); c.className = "bd-camada"; bd.appendChild(c); return c; });
  let vez = 1, apaga = 0;
  bd.appendChild(spot);

  const css = (v) => getComputedStyle(root).getPropertyValue(v).trim();
  // cor CSS qualquer (#hex, rgb(), var()) -> [r, g, b]
  const probe = document.createElement("i");
  probe.style.display = "none";
  document.body.appendChild(probe);
  const rgb = (c) => { probe.style.color = c; const m = getComputedStyle(probe).color.match(/[\d.]+/g) || [0, 0, 0]; return m.slice(0, 3).map(Number); };
  const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;
  // garante brilho visível no escuro mesmo com cor de clube muito escura (ex.: preto do Botafogo)
  const lift = (c, min) => { const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; if (l >= min) return c; const k = (min - l) / (255 - l || 1); return c.map((v) => Math.round(v + (255 - v) * k)); };

  let last = "", paints = 0;
  function paint() {
    // fundo escondido (app Android, visual "identidade"): não desenha nada
    if (getComputedStyle(bd).display === "none") return;
    // altura em faixas de 120 px: a barra de endereço do celular sobe e desce ao rolar e não deve redesenhar o fundo
    const w = innerWidth, h = Math.ceil(innerHeight / 120) * 120, light = root.dataset.theme === "light";
    const c1 = lift(rgb(css("--c1") || "#4f6bff"), light ? 0 : 70), c3 = lift(rgb(css("--c3") || "#8a9bff"), light ? 0 : 70), tx = rgb(css("--text") || "#e8edf6");
    const key = [w, h, light, c1, c3, tx].join("|");
    if (key === last) return;
    last = key;
    // brilhos e pontinhos desfocados não pedem tela retina: 1x deixa a imagem 4x menor de gerar (e de guardar na GPU)
    const dpr = Math.min(devicePixelRatio || 1, innerWidth < 900 ? 1 : 1.5);
    // desenha direto na camada escondida (sem gerar JPEG: o toBlob codificava a imagem na thread principal e
    // travava a entrada na página do clube por ~0,5 s no celular, bem no meio da cortina)
    const cv = camadas[++vez % 2];
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.height = h + "px";
    const g = cv.getContext("2d");
    g.scale(dpr, dpr);
    const R = Math.max(w, h);
    g.fillStyle = css("--bg") || "#0b0f17"; // fundo opaco: a imagem pode ir em JPEG (bem mais leve que PNG)
    g.fillRect(0, 0, w, h);
    // brilhos nas bordas
    const glow = (x, y, r, c, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(c, a)); gr.addColorStop(0.55, rgba(c, a * 0.35)); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.fillRect(0, 0, w, h); };
    glow(w * 1.02, -h * 0.06, R * 0.62, c1, light ? 0.2 : 0.42);
    glow(-w * 0.04, h * 1.06, R * 0.55, c3, light ? 0.14 : 0.3);
    glow(w, h, R * 0.35, c1, light ? 0.05 : 0.1);
    // pontinhos: a força de cada um vem da distância até os brilhos
    const step = w < 720 ? 18 : 22, off = step / 2;
    const d1 = R * 0.55, d2 = R * 0.48;
    for (let y = off; y < h; y += step) {
      for (let x = off; x < w; x += step) {
        const a = Math.max(0, 1 - Math.hypot(w - x, y) / d1), b = Math.max(0, 1 - Math.hypot(x, h - y) / d2) * 0.85;
        const lit = Math.max(a, b) ** 1.6;
        // meio da tela mais calmo; bordas um pouco mais marcadas
        const edge = Math.min(1, Math.hypot((x - w / 2) / (w / 2), (y - h * 0.45) / (h / 2)) * 0.9 + 0.25);
        const base = (light ? 0.13 : 0.085) * edge;
        if (lit > 0.04) {
          const c = lit > 0.5 ? c1.map((v, i) => Math.round(v * 0.75 + tx[i] * 0.25)) : (a >= b ? c1 : c3);
          g.fillStyle = rgba(c, Math.min(0.95, base + lit * (light ? 0.7 : 0.85)));
          const rr = 1.05 + lit * 0.55; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); // quadradinho do tamanho do ponto: a 1x é igual e custa bem menos que arc
        } else {
          g.fillStyle = rgba(tx, base);
          g.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
        }
      }
    }
    // a camada nova aparece por cima da antiga (só opacidade, que a placa de vídeo anima sozinha)
    const velha = camadas[(vez + 1) % 2];
    cv.classList.add("on"); cv.style.zIndex = "1"; velha.style.zIndex = "0";
    clearTimeout(apaga);
    apaga = setTimeout(() => velha.classList.remove("on"), 450);
    bd.classList.add("painted");
    paints++;
    spot.style.setProperty("--step", step + "px");
  }

  let t = 0;
  // o desenho espera o navegador ficar livre (no meio da troca de página ele disputava a CPU com a transição)
  const later = (ms = 120) => { clearTimeout(t); t = setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(paint, { timeout: 1500 }) : paint()), ms); };
  paint();
  addEventListener("resize", () => later(200), { passive: true });
  // tema claro/escuro e cores do clube (aplicadas no :root pelo app)
  new MutationObserver(() => later(60)).observe(root, { attributes: true, attributeFilter: ["style", "data-theme", "class"] });

  // mouse: pontinhos acesos em volta do ponteiro (só computador com mouse, sem "reduzir movimento")
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches || new URLSearchParams(location.search).has("estatico");
  if (still || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  let x = 0, y = 0, raf = 0;
  addEventListener("pointermove", (e) => {
    x = e.clientX; y = e.clientY;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const s = parseFloat(spot.style.getPropertyValue("--step")) || 22, half = 160;
      spot.style.transform = `translate(${x - half}px, ${y - half}px)`;
      // alinha os pontinhos da peça com a grade do fundo
      spot.style.backgroundPosition = `${(((s / 2 - (x - half)) % s) + s) % s}px ${(((s / 2 - (y - half)) % s) + s) % s}px`;
      spot.classList.add("on");
    });
  }, { passive: true });
  document.addEventListener("pointerleave", () => spot.classList.remove("on"));
})();
