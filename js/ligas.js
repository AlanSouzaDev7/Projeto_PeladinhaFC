/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 9bbd881a8d · Entre Linhas */
/* ==========================================================================
   Entre Linhas — cadastro único de países, ligas e divisões, e o menu por liga que abre e fecha (Fase 6, 7.5b)
   Cadastro (LIGAS.PAISES): país -> divisões. Liga nova entra só preenchendo uma linha aqui; nenhuma tela tem lista própria.
     espn    código da liga na ESPN (null: a fonte não cobre)
     mapa    a fonte traz a posição de cada lance (mapa de calor, xG e chutes); false: essas telas ficam de fora
     ligada  Brasil sempre; as outras só quando o id estiver em PLACAR_CONFIG.ligas (js/config.js), depois da aprovação
   Menu (LIGAS.menu + LIGAS.monta): dois níveis, país e divisão; país com uma divisão só abre direto nela. Lembra o que a
   pessoa deixou aberto, busca em todas as ligas e só baixa os clubes de uma divisão quando ela é aberta.
   Conferido na ESPN em 20/12/2026.
   ========================================================================== */
(() => {
  "use strict";
  const PAISES = [
    { id: "brasil", nome: "Brasil", ligas: [
      { id: "serie-a", nome: "Brasileirão Série A", divisao: 1, clubes: 20, espn: "bra.1", mapa: true },
      { id: "serie-b", nome: "Brasileirão Série B", divisao: 2, clubes: 20, espn: "bra.2", mapa: false },
      { id: "serie-c", nome: "Brasileirão Série C", divisao: 3, clubes: 20, espn: null, mapa: false },
      { id: "serie-d", nome: "Brasileirão Série D", divisao: 4, clubes: 96, espn: null, mapa: false }] },
    { id: "inglaterra", nome: "Inglaterra", ligas: [
      { id: "premier-league", nome: "Premier League", divisao: 1, clubes: 20, espn: "eng.1", mapa: true, temporada: "2026/27" },
      { id: "championship", nome: "Championship", divisao: 2, clubes: 24, espn: "eng.2", mapa: true, temporada: "2026/27" }] },
    { id: "espanha", nome: "Espanha", ligas: [
      { id: "laliga", nome: "LaLiga", divisao: 1, clubes: 20, espn: "esp.1", mapa: true, temporada: "2026/27" },
      { id: "laliga-2", nome: "LaLiga 2", divisao: 2, clubes: 22, espn: "esp.2", mapa: false, temporada: "2026/27" }] },
    { id: "italia", nome: "Itália", ligas: [
      { id: "serie-a-italia", nome: "Serie A", divisao: 1, clubes: 20, espn: "ita.1", mapa: true, temporada: "2026/27" },
      { id: "serie-b-italia", nome: "Serie B", divisao: 2, clubes: 20, espn: "ita.2", mapa: false, temporada: "2026/27" }] },
    { id: "alemanha", nome: "Alemanha", ligas: [
      { id: "bundesliga", nome: "Bundesliga", divisao: 1, clubes: 18, espn: "ger.1", mapa: true, temporada: "2026/27" },
      { id: "bundesliga-2", nome: "2. Bundesliga", divisao: 2, clubes: 18, espn: "ger.2", mapa: false, temporada: "2026/27" }] },
    { id: "franca", nome: "França", ligas: [
      { id: "ligue-1", nome: "Ligue 1", divisao: 1, clubes: 18, espn: "fra.1", mapa: true, temporada: "2026/27" },
      { id: "ligue-2", nome: "Ligue 2", divisao: 2, clubes: 18, espn: "fra.2", mapa: false, temporada: "2026/27" }] },
    { id: "portugal", nome: "Portugal", ligas: [
      { id: "liga-portugal", nome: "Liga Portugal", divisao: 1, clubes: 18, espn: "por.1", mapa: true, temporada: "2026/27" },
      { id: "liga-portugal-2", nome: "Liga Portugal 2", divisao: 2, clubes: 18, espn: null, mapa: false, temporada: "2026/27" }] },
    { id: "arabia-saudita", nome: "Arábia Saudita", ligas: [
      { id: "saudi-pro-league", nome: "Saudi Pro League", divisao: 1, clubes: 18, espn: "ksa.1", mapa: false, temporada: "2026/27" },
      { id: "saudi-first-division", nome: "Saudi First Division", divisao: 2, clubes: 18, espn: null, mapa: false, temporada: "2026/27" }] },
    { id: "estados-unidos", nome: "Estados Unidos e Canadá", ligas: [
      { id: "mls", nome: "MLS", divisao: 1, clubes: 30, espn: "usa.1", mapa: true, temporada: "2027" },
      { id: "usl-championship", nome: "USL Championship", divisao: 2, clubes: 25, espn: "usa.usl.1", mapa: false, temporada: "2027", semAcesso: true }] },
    { id: "argentina", nome: "Argentina", ligas: [
      { id: "liga-argentina", nome: "Liga Profesional", divisao: 1, clubes: 30, espn: "arg.1", mapa: true, temporada: "2027" },
      { id: "primera-nacional", nome: "Primera Nacional", divisao: 2, clubes: 36, espn: "arg.2", mapa: false, temporada: "2027" }] },
  ];
  const TODAS = PAISES.flatMap((p) => p.ligas.map((l) => ({ ...l, pais: p.id })));
  const ligada = (l) => l.pais === "brasil" || (window.PLACAR_CONFIG?.ligas || []).includes(l.id);
  const ativas = () => TODAS.filter(ligada);

  /* ---------- menu que abre e fecha ----------
     grupo: { id, nome, n, icone?, filhos?: [grupo], itens?: () => Promise<[{ busca, html }]>, pronto?: html já desenhado,
              classe: classe da grade } */
  const esc = (t) => window.SEG.esc(t);
  const norm = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const CHAVE = "placar:clubes-abertos"; // fica só no aparelho (fora da lista da conta, js/conta.js)
  const le = (k = CHAVE) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === "object" ? v : {}; } catch { return {}; } };
  const guardaEm = (k, m) => { try { localStorage.setItem(k, JSON.stringify(m)); } catch { /* sem armazenamento: vale só nesta visita */ } };
  const reduz = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const seta = '<svg class="ac-seta" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // cada menu na tela tem o seu estado (a página Clubes e o menu suspenso do cabeçalho podem estar abertos juntos)
  const estados = new Map();
  let seq = 0, atual = null; // atual: o estado do menu que está sendo desenhado

  const todosGrupos = (gs) => gs.flatMap((g) => [g, ...(g.filhos ? todosGrupos(g.filhos) : [])]);
  const aberto = (id, A = atual) => A.mem[id] ?? A.padrao.includes(id);
  function grupoHTML(g, nivel) {
    const on = aberto(g.id), h = nivel === 1 ? "h2" : "h3", x = atual.pref; // x: prefixo dos ids (dois menus na mesma tela)
    return `<section class="ac ac-n${nivel}" data-ac="${esc(g.id)}"><${h} class="ac-h"><button type="button" id="ac-b-${x}${esc(g.id)}" aria-expanded="${on}" aria-controls="ac-p-${x}${esc(g.id)}">${g.icone || ""}<span>${esc(g.nome)}</span>${g.n ? `<small>${g.n} clube${g.n === 1 ? "" : "s"}</small>` : ""}${seta}</button></${h}>
      <div class="ac-p" id="ac-p-${x}${esc(g.id)}" role="region" aria-labelledby="ac-b-${x}${esc(g.id)}"${on ? "" : " hidden"}>${g.filhos ? g.filhos.map((f) => grupoHTML(f, nivel + 1)).join("") : g.pronto || ""}</div></section>`;
  }
  /* grupos: os do topo; padrao: ids abertos na primeira visita; foco: id pedido no endereço (abre junto com o país dele) */
  function menu({ grupos, padrao, foco, chave = CHAVE, compacto = false }) {
    // país com uma divisão só: abre direto nela
    const gs = grupos.map((g) => (g.filhos?.length === 1 ? g.filhos[0] : g));
    const k = String(++seq);
    atual = { grupos: gs, mem: le(chave), padrao, foco, chave, pref: compacto ? `m${k}-` : "" };
    estados.set(k, atual);
    if (estados.size > 8) estados.delete(estados.keys().next().value); // menus que já saíram da tela
    if (foco) for (const g of gs) if (g.id === foco || g.filhos?.some((f) => f.id === foco)) { atual.mem = { ...atual.mem, [g.id]: true, [foco]: true }; }
    if (compacto) return `<div class="ac-menu ac-compacto" data-ac-menu="${k}"><p class="ac-aviso" role="status" aria-live="polite" data-ac-aviso></p>${gs.map((g) => grupoHTML(g, 1)).join("")}</div>`;
    return `<div class="ac-menu" data-ac-menu="${k}"><div class="ac-barra"><label class="ac-busca"><span class="sr-only">Buscar clube</span><input type="search" data-ac-busca placeholder="Buscar clube" autocomplete="off" spellcheck="false" /></label>
        <button type="button" class="chip" data-ac-tudo="1">Expandir tudo</button><button type="button" class="chip" data-ac-tudo="">Recolher tudo</button></div>
      <p class="ac-aviso" role="status" aria-live="polite" data-ac-aviso></p>${gs.map((g) => grupoHTML(g, 1)).join("")}</div>`;
  }
  function destaca(raiz, q) {
    raiz.querySelectorAll("mark.ac-m").forEach((m) => m.replaceWith(m.textContent));
    raiz.normalize();
    if (!q) return;
    raiz.querySelectorAll("[data-ac-nome]").forEach((el) => {
      const no = [...el.childNodes].find((n) => n.nodeType === 3 && norm(n.data).includes(q));
      if (!no || norm(no.data).length !== no.data.length) return;
      const i = norm(no.data).indexOf(q), alvo = no.splitText(i); alvo.splitText(q.length);
      const m = document.createElement("mark"); m.className = "ac-m"; alvo.replaceWith(m); m.append(alvo);
    });
  }
  async function enche(menuEl, g) {
    const p = menuEl.querySelector(`#${CSS.escape(`ac-p-${estados.get(menuEl.dataset.acMenu)?.pref || ""}${g.id}`)}`);
    if (!p || !g.itens || p.dataset.cheio) return;
    p.dataset.cheio = "1";
    p.innerHTML = `<div class="${g.classe || "cl-serie"} ac-esq" aria-hidden="true">${"<i></i>".repeat(Math.min(12, g.n || 6))}</div>`;
    try {
      const l = await g.itens();
      p.innerHTML = l.length ? `<ul class="${g.classe || "cl-serie"}">${l.map((x, i) => `<li data-ac-item="${esc(norm(x.busca))}" style="--i:${Math.min(i, 30)}">${x.html}</li>`).join("")}</ul>${g.rodape ? g.rodape() : ""}` : '<div class="empty" style="padding:24px">Lista indisponível agora.</div>';
    } catch { delete p.dataset.cheio; p.innerHTML = '<div class="empty" style="padding:24px">Não deu para carregar os clubes. Feche e abra de novo para tentar outra vez.</div>'; }
  }
  function abre(menuEl, g, on, anima = true) {
    const s = menuEl.querySelector(`[data-ac="${CSS.escape(g.id)}"]`), b = s.querySelector("button"), p = s.querySelector(".ac-p");
    if ((b.getAttribute("aria-expanded") === "true") === on) { if (on) return enche(menuEl, g); return null; }
    b.setAttribute("aria-expanded", String(on));
    p.getAnimations().forEach((a) => a.cancel());
    const mexe = anima && !reduz();
    if (on) {
      p.hidden = false;
      const r = enche(menuEl, g);
      if (mexe) p.animate([{ height: "0px", opacity: 0, overflow: "hidden" }, { height: `${p.scrollHeight}px`, opacity: 1, overflow: "hidden" }], { duration: 200, easing: "cubic-bezier(.2,.8,.2,1)" });
      return r;
    }
    if (!mexe) { p.hidden = true; return null; }
    p.animate([{ height: `${p.scrollHeight}px`, opacity: 1, overflow: "hidden" }, { height: "0px", opacity: 0, overflow: "hidden" }], { duration: 180, easing: "cubic-bezier(.4,0,1,1)" }).onfinish = () => { if (b.getAttribute("aria-expanded") === "false") p.hidden = true; };
    return null;
  }
  function monta(root) {
    root.querySelectorAll("[data-ac-menu]").forEach(montaUm);
  }
  function montaUm(m) {
    const A = estados.get(m.dataset.acMenu);
    if (!m || m.__ac || !A) return;
    m.__ac = 1;
    const guarda = (mem) => guardaEm(A.chave, mem);
    const todos = todosGrupos(A.grupos), acha = (id) => todos.find((g) => g.id === id), campo = m.querySelector("[data-ac-busca]"), aviso = m.querySelector("[data-ac-aviso]");
    for (const g of todos) if (aberto(g.id, A)) enche(m, g);
    if (A.foco) requestAnimationFrame(() => m.querySelector(`[data-ac="${CSS.escape(A.foco)}"]`)?.scrollIntoView({ block: "start", behavior: "instant" }));
    m.addEventListener("click", (e) => {
      const t = e.target.closest("[data-ac-tudo]");
      if (t) { const on = !!t.dataset.acTudo; for (const g of todos) { A.mem[g.id] = on; abre(m, g, on, false); } guarda(A.mem); return; }
      const b = e.target.closest(".ac-h button");
      if (!b) return;
      const g = acha(b.closest("[data-ac]").dataset.ac), on = b.getAttribute("aria-expanded") !== "true";
      abre(m, g, on);
      if (!campo?.value.trim()) { A.mem[g.id] = on; guarda(A.mem); } // durante a busca, abrir e fechar não muda o que fica lembrado
    });
    let vez = 0, espera = 0;
    const filtra = async () => {
      const q = norm(campo.value), n = ++vez;
      if (!q) { // volta ao estado de antes da busca
        destaca(m, ""); aviso.textContent = "";
        m.querySelectorAll("[data-ac-item], [data-ac]").forEach((x) => { x.hidden = false; });
        for (const g of todos) abre(m, g, !!(A.mem[g.id] ?? A.padrao.includes(g.id)), false);
        return;
      }
      aviso.textContent = "Buscando…";
      await Promise.all(todos.map((g) => enche(m, g)));
      if (n !== vez || !m.isConnected) return;
      let achou = 0;
      m.querySelectorAll("[data-ac-item]").forEach((x) => { const ok = x.dataset.acItem.includes(q); x.hidden = !ok; if (ok && !x.closest('[data-ac="meus"]')) achou++; });
      for (const g of [...todos].reverse()) { // dos filhos para os pais: o país abre se alguma divisão tiver resultado
        const s = m.querySelector(`[data-ac="${CSS.escape(g.id)}"]`), tem = !!s.querySelector("[data-ac-item]:not([hidden])");
        s.hidden = !tem; abre(m, g, tem, false);
      }
      destaca(m, q);
      aviso.textContent = achou ? `${achou} clube${achou === 1 ? "" : "s"} com “${campo.value.trim()}”.` : `Nenhum clube com “${campo.value.trim()}”.`;
    };
    if (!campo) return; // menu compacto (cabeçalho): sem busca
    campo.addEventListener("input", () => { clearTimeout(espera); espera = setTimeout(filtra, 120); });
    campo.addEventListener("keydown", (e) => { if (e.key === "Escape" && campo.value) { e.preventDefault(); campo.value = ""; filtra(); } });
  }
  window.LIGAS = Object.freeze({ PAISES, TODAS, ativas, ligada, menu, monta, norm });
})();
