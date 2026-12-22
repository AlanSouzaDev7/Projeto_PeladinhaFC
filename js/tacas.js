/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura b74e11e19e · Entre Linhas */
/* ==========================================================================
   Entre Linhas — as taças de cada competição em 3D (window.TACAS)
   Os modelos são feitos em three.js a partir das taças reais e renderizados antes (scripts/tacas-3d): o aparelho recebe
   só imagens, então não há 3D para calcular no celular.
     TACAS.img(id, tamanho)   a taça parada (miniatura de 96 px até 40 px de tela; acima disso, a de 480 px)
     TACAS.gira(caixa, id)    uma volta de 360° dentro da caixa: uma fita de 24 quadros que só desliza (transform)
     tocar numa taça          abre a janela com ela em 3D ao vivo (js/taca-viva.js, baixado só nessa hora)
     TACAS.prepara([ids])     baixa e decodifica as fitas com calma, para a volta começar sem engasgo
   ========================================================================== */
(() => {
  const IDS = ["brasileirao", "serie-b", "serie-c", "serie-d", "libertadores", "sul-americana", "copa-do-brasil", "paulistao", "carioca", "mineiro", "gauchao", "estaduais"];
  // as copas de fora (scripts/tacas-3d/modelos.js); a qualificatória usa a taça da competição a que leva
  const FORA = ["champions-league", "europa-league", "conference-league", "supercopa-da-uefa", "premier-league", "fa-cup", "copa-da-liga-inglesa", "community-shield", "copa-do-rei", "serie-a-italia", "copa-da-italia", "bundesliga", "copa-da-alemanha", "supercopa-da-alemanha", "ligue-1", "liga-argentina", "us-open-cup", "copa-da-franca", "taca-de-portugal"];
  IDS.push(...FORA);
  const ALIAS = { "pre-champions": "champions-league", "pre-europa-league": "europa-league", "pre-conference": "conference-league" };
  const tem = (id) => IDS.includes(ALIAS[id] || id);
  const QUADROS = 24, de = (id) => (IDS.includes(ALIAS[id] || id) ? ALIAS[id] || id : "brasileirao");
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
  /* ---------- a taça em 3D, ao vivo ----------
     A janela abre na hora com a imagem pronta; o 3D é baixado só aqui e entra por cima quando fica pronto. Sem suporte a
     3D (ou sem rede), a imagem continua e gira a cada toque. */
  let janela, visor, vez = 0, baixando;
  const baixa = () => (baixando ||= new Promise((ok, erro) => {
    const s = document.createElement("script"); s.src = "js/taca-viva.js?v=01050058";
    s.onload = () => ok(window.TACA_VIVA); s.onerror = () => { baixando = null; s.remove(); erro(new Error("3D não baixou")); };
    document.head.appendChild(s);
  }));
  function cria() {
    const d = document.createElement("dialog");
    d.className = "taca-janela"; d.setAttribute("aria-labelledby", "taca-nome");
    d.innerHTML = `<button type="button" class="taca-fecha" aria-label="Fechar">${window.GFX?.icone ? GFX.icone("fechar", 18) : "✕"}</button><h2 id="taca-nome"></h2>
      <div class="taca-palco"><div class="taca-foto"></div><canvas tabindex="0" role="img"></canvas></div><p aria-live="polite"></p>`;
    document.body.appendChild(d);
    d.addEventListener("click", (e) => { if (e.target === d || e.target.closest(".taca-fecha")) d.close(); });
    d.addEventListener("close", () => { vez++; visor?.fecha(); visor = null; });
    d.querySelector(".taca-foto").addEventListener("click", (e) => gira(e.currentTarget, d.dataset.id));
    addEventListener("hashchange", () => { if (d.open) d.close(); });
    return d;
  }
  async function mostra(id, nome) {
    const d = (janela ||= cria()), meu = ++vez, msg = d.querySelector("p"), foto = d.querySelector(".taca-foto");
    d.dataset.id = id; d.classList.remove("viva");
    d.querySelector("h2").textContent = nome;
    foto.innerHTML = img(id, 480);
    msg.textContent = "Preparando o 3D…";
    // tela nova a cada abertura: a anterior devolveu a placa de vídeo ao fechar
    const tela = d.querySelector("canvas").cloneNode(); d.querySelector("canvas").replaceWith(tela);
    tela.setAttribute("aria-label", `Taça em 3D: ${nome}. Use as setas para girar.`);
    d.showModal();
    try {
      const V = await baixa();
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 60))); // a janela aparece antes da parte pesada
      if (meu !== vez) return;
      visor = V.abre(tela, id, { calmo: parado(), pronto: () => d.classList.add("viva") });
      msg.textContent = matchMedia("(pointer: coarse)").matches ? "Arraste para girar. Afaste dois dedos para aproximar." : "Arraste para girar. Use a roda do mouse para aproximar.";
      tela.focus({ preventScroll: true });
    } catch {
      if (meu !== vez) return;
      d.classList.remove("viva"); fita(de(id)); msg.textContent = "O 3D ao vivo não abriu neste aparelho. Toque na taça para ver a volta completa.";
    }
  }
  document.addEventListener("click", (e) => {
    const b = e.target instanceof Element && e.target.closest("button[data-taca]");
    if (b) mostra(de(b.dataset.taca), b.dataset.nome || "Taça");
  });
  window.TACAS = { img, gira, prepara, tem, ids: IDS };
})();
