/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 71debd580d · Entre Linhas */
/* ==========================================================================
   Entre Linhas — galeria de aprovação das identidades (#/galeria/<país>: inglaterra, espanha...)
   Só para o dono, e só na prévia: exige PLACAR_CONFIG.galeria = true, que o site oficial não tem (js/config.js).
   Um clube por vez: cena de abertura com o GOL!, cartão, cortina, botões no tema do clube, ficha com as fontes e, no fim,
   um clube da Série A como referência de qualidade.
   ========================================================================== */
(() => {
  "use strict";
  const esc = (t) => window.SEG.esc(t);
  const { crest, kitBg, display, onColor } = window.GFX;
  const REF = ["flamengo", "cruzeiro", "botafogo"]; // referência da Série A
  // um lote por país com identidade feita à mão (js/clubes-<país>.js registra em IDENTIDADES_MAO)
  const LOTES = new Proxy({}, { get: (_, k) => { const x = window.IDENTIDADES_MAO?.[k]; return x && { nome: x.nome, lista: () => Object.values(x.clubes), dados: `dados/identidades/${x.liga}.json` }; },
    has: (_, k) => !!window.IDENTIDADES_MAO?.[k] });
  const daMao = (cid) => Object.values(window.IDENTIDADES_MAO || {}).map((x) => x.clubes[cid]).find(Boolean);
  const fichas = {};

  function hero(c) {
    const cor = display(c);
    return `<section class="hero hero--gb hero--canvas cp-cl-hero" data-short="${esc(c.short)}" style="--c1:${cor};--on-c1:${onColor(cor)}">
        <canvas class="hero-canvas" data-hero-scene="${esc(c.id)}" aria-hidden="true"></canvas>
        <div class="hero-inner"><div class="hero-text"><div class="eyebrow">${esc(c.nick)} · desde ${esc(c.founded)}</div><h1>${esc(c.name)}</h1>
          <div class="facts"><span>${esc(c.city)}${c.pais ? "" : ` · ${esc(c.uf)}`}</span><span>${esc(c.stadium)}</span></div></div>
        <div class="hero-gb">${window.GOALBUG.html(c, window.SCENES.motto(c.id), { atraso: window.HERO_SCENES.crestTime(c.id) - 0.75 })}</div></div></section>`;
  }
  const cartao = (c) => `<div class="club-card gl-cartao" style="--k1:${esc(c.colors[0])};--k2:${esc(c.colors[1])}"><div class="kit-bg" style="background:${kitBg(c)}"></div><div class="crest-wrap">${crest(c, 80)}</div><div class="info"><h3>${esc(c.abbr)}</h3><p><span>${esc(window.SCENES.motto(c.id) || c.nick)}</span><span>${esc(c.city)}</span></p></div></div>`;

  function page(id) {
    const lote = (id || "") in LOTES ? LOTES[id] : null;
    if (!window.PLACAR_CONFIG?.galeria || !lote) return `<div class="empty" style="padding:120px 0"><h1 class="display">Página não encontrada</h1><p><a href="#/" style="color:var(--ink)">Voltar ao início</a></p></div>`;
    const l = lote.lista();
    return `<div class="page-head"><div><div class="eyebrow">Galeria de aprovação · só na prévia</div><h1>${esc(lote.nome)}</h1><p>${l.length} clubes. Toque num clube para ver a cena dele do começo; use "Ver de novo" para repetir.</p></div></div>
      <div class="chips gl-clubes">${l.map((c, i) => `<button type="button" class="chip${i ? "" : " on"}" data-gl="${esc(c.id)}">${crest(c, 22)} ${esc(c.abbr)}</button>`).join("")}</div>
      <div class="chips gl-clubes"><span class="gl-rot">Referência da Série A:</span>${REF.map((x) => `<button type="button" class="chip" data-gl="${x}">${crest(window.PD.byId[x], 22)} ${esc(window.PD.byId[x].abbr)}</button>`).join("")}</div>
      <div data-galeria="${esc(id)}"></div>`;
  }
  function mostra(el, cid) {
    const c = daMao(cid) || window.PD.byId[cid], f = fichas[el.dataset.galeria]?.clubes?.[cid], cor = display(c), rival = daMao(c.rival) || window.PD.byId[c.rival];
    el.dataset.atual = cid;
    const linha = (a, b, u) => `<tr><th scope="row">${a}</th><td>${esc(b)}</td><td>${u ? `<a href="${esc(window.SEG.url(u))}" target="_blank" rel="noopener noreferrer" style="color:var(--ink)">fonte</a>` : ""}</td></tr>`;
    el.innerHTML = `${hero(c)}
      <p class="mt-acoes"><button type="button" class="cp-dlg-b" data-gl-repete>Ver de novo</button></p>
      <div class="grid-2 even gl-grade">
        <div class="card"><div class="card-h">Cartão e cortina</div><div class="gl-pecas">${cartao(c)}<div class="gl-cortina" style="background:${kitBg(c)}" role="img" aria-label="Cortina de transição com o padrão da camisa"></div></div></div>
        <div class="card"><div class="card-h">Tema da página</div><div class="gl-tema" style="--accent:${cor};--on-accent:${onColor(cor)}"><span class="gl-aba">Elenco</span><button type="button" class="gl-bt">Montar o meu ${esc(c.abbr)}</button><div class="gl-cores">${c.colors.map((x) => `<span><i style="background:${esc(x)}"></i>${esc(x)}</span>`).join("")}</div></div></div>
      </div>
      ${f ? `<div class="card"><div class="card-h">A ideia da cena</div><p class="gl-ideia">${esc(f.cena.historia)}</p></div>
      <div class="card"><div class="card-h">Ficha</div><table class="table gl-ficha"><tbody>${linha("Fundação", f.fundacao, f.fontes.clube)}${linha("Estádio", c.stadium, f.fontes.clube)}${linha("Apelido", c.nick, f.fontes.clube)}${linha("Rival principal", rival?.name || "", f.fontes.clube)}${linha("Maior vitória", c.goleada ? `${c.goleada[0]} a ${c.goleada[1]} no ${c.goleada[2]}, em ${c.goleada[3]}` : "sem número confiável na Wikipédia: o GOL! fica sem o relógio do feito", c.goleada ? f.fontes.recordes : null)}</tbody></table></div>` : `<div class="source">Clube da Série A, só para comparar o nível do desenho.</div>`}`;
    window.HERO_SCENES.mount(el); window.GOALBUG.mount(el);
  }
  function mount(root) {
    const el = root.querySelector("[data-galeria]");
    if (!el || el.dataset.atual) return;
    const id = el.dataset.galeria, l = LOTES[id].lista();
    root.addEventListener("click", (e) => {
      if (!el.isConnected) return;
      const b = e.target.closest("[data-gl]");
      if (b) { root.querySelectorAll("[data-gl]").forEach((x) => x.classList.toggle("on", x === b)); mostra(el, b.dataset.gl); if (el.getBoundingClientRect().top > innerHeight * 0.45) el.scrollIntoView({ block: "start", behavior: "instant" }); } else if (e.target.closest("[data-gl-repete]")) mostra(el, el.dataset.atual);
    });
    const abre = () => mostra(el, el.dataset.atual || l[0].id);
    el.dataset.atual = l[0].id;
    fetch(LOTES[id].dados).then((r) => (r.ok ? window.SEG.json(r) : null)).then((d) => { fichas[id] = d; }).catch(() => {}).then(() => { if (el.isConnected) abre(); });
  }
  window.GALERIA = { page, mount };
})();
