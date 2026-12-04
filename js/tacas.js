/* © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Autor: Alan Evangelista de Souza Martins. Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* ==========================================================================
   Entre Linhas — as taças de cada competição em 3D (window.TACAS)
   Os modelos são feitos em three.js a partir das taças reais e renderizados antes (scripts/tacas-3d): o aparelho recebe
   só imagens, então não há 3D para calcular no celular.
     TACAS.img(id, tamanho)   a taça parada (miniatura de 96 px até 40 px de tela; acima disso, a de 480 px)
     TACAS.gira(caixa, id)    uma volta de 360° dentro da caixa: uma fita de 24 quadros que só desliza (transform)
     TACAS.prepara([ids])     baixa e decodifica as fitas com calma, para a volta começar sem engasgo
   ========================================================================== */
(() => {
  const IDS = ["brasileirao", "serie-b", "serie-c", "serie-d", "libertadores", "sul-americana", "copa-do-brasil", "paulistao", "carioca", "mineiro", "gauchao", "estaduais"];
  const QUADROS = 24, de = (id) => (IDS.includes(id) ? id : "brasileirao");
  const parado = () => matchMedia("(prefers-reduced-motion: reduce)").matches || new URLSearchParams(location.search).has("estatico");
  const img = (id, tam = 44, estilo = "") => `<img class="cp-emb taca" src="assets/tacas/${de(id)}${tam <= 40 ? "-p" : ""}.webp" width="${tam}" height="${tam}" alt="" decoding="${tam <= 40 ? "async" : "sync"}" draggable="false"${estilo ? ` style="${estilo}"` : ""}>`;

  const fitas = new Map(); // id → promessa da imagem já decodificada
  const fita = (id) => {
    if (!fitas.has(id)) {
      const i = new Image(); i.src = `assets/tacas/${id}-giro.webp`;
      fitas.set(id, i.decode().then(() => { i.pronta = true; return i; }).catch(() => { fitas.delete(id); return null; }));
      fitas.get(id).imagem = i;
    }
    return fitas.get(id);
  };
  function prepara(ids) {
    if (parado() || navigator.connection?.saveData || document.documentElement.classList.contains("motion-leve")) return;
    const fila = ids.map(de), livre = window.requestIdleCallback || ((f) => setTimeout(f, 300));
    const um = () => { const id = fila.shift(); if (id) fita(id).then(() => livre(um)); };
    livre(um);
  }
  // quadro a quadro com freio no fim: gira rápido e assenta de frente, como uma taça virada na mão
  const passos = (sentido) => Array.from({ length: QUADROS + 1 }, (_, q) => {
    const k = q / QUADROS, quadro = (((sentido > 0 ? q : QUADROS - q) % QUADROS) + QUADROS) % QUADROS;
    return { offset: 1 - Math.sqrt(1 - k), transform: `translate3d(${(-100 * quadro) / QUADROS}%,0,0)`, easing: "steps(1, end)" };
  });
  /* a volta só acontece se a fita já estiver pronta (nunca espera a rede no meio de uma animação) */
  function gira(caixa, id, { sentido = 1, dura = 950 } = {}) {
    const alvo = caixa?.querySelector("img.taca"), p = alvo && !parado() && fita(de(id)), f = p && p.imagem;
    if (!f?.pronta || caixa.querySelector(".taca-giro")) return false;
    const w = document.createElement("span"), i = f.cloneNode();
    w.className = "taca-giro"; w.setAttribute("aria-hidden", "true"); i.alt = ""; i.decoding = "sync";
    w.style.width = w.style.height = `${alvo.clientWidth || alvo.width}px`;
    w.appendChild(i); caixa.appendChild(w); alvo.style.visibility = "hidden";
    const fim = () => { alvo.style.visibility = ""; w.remove(); };
    i.animate(passos(sentido), { duration: dura, fill: "both" }).finished.then(fim, fim);
    return true;
  }
  // computador: a taça da faixa gira quando o mouse passa por cima
  document.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    const c = e.target instanceof Element && e.target.closest(".cpx-emb[data-taca]");
    if (c && !c.contains(e.relatedTarget)) { fita(de(c.dataset.taca)); gira(c, c.dataset.taca, { dura: 1300 }); }
  });
  // o dedo ou o mouse chegou num link de competição: a volta da taça dela já começa a ser preparada
  const antecipa = (e) => { const a = e.target instanceof Element && e.target.closest("[data-cp-ir], a[href^='#/copa/']"); if (a) prepara([a.dataset.cpIr || a.getAttribute("href").split("/")[2]]); };
  document.addEventListener("pointerdown", antecipa, { passive: true });
  document.addEventListener("mouseover", antecipa, { passive: true });
  // com a página parada: as quatro séries, que são as que mais se alternam
  addEventListener("load", () => setTimeout(() => prepara(IDS.slice(0, 4)), 2500), { once: true });
  window.TACAS = { img, gira, prepara, ids: IDS };
})();
