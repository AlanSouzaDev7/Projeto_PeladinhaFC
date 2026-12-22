/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura f5a29c68c7 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — seletor de clube (Bora pro jogo, clube do coração e onde mais precisar escolher um time).
   No lugar da lista nativa do navegador: uma folha que sobe de baixo (no celular) ou um painel no centro (no
   computador), com busca que ignora acento, filtros por competição, os escudos, grupos com o título fixo no alto
   enquanto rola, rolagem com inércia que não arrasta a página de trás, setas do teclado, Enter e Esc.
   Uso: ESCOLHE_CLUBE.abre({ titulo, itens: [{ id, nome, sub, grupo, escudo }], atual, desativado, aoEscolher })
        ESCOLHE_CLUBE.itensSite({ so: (cid, c) => bool }) -> todos os clubes do site, por competição
   ========================================================================== */
(() => {
  const esc = (s) => window.SEG.esc(s);
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const reduz = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  let aberto = null;
  const ORDEM = { "Série A": 0, "Série B": 1, "Série C": 2, "Série D": 3, "Copa do Brasil": 4, Libertadores: 5, "Sul-Americana": 6, "Paulistão": 7, Carioca: 8, Mineiro: 9, "Gauchão": 10 };
  const ordena = (L) => L.sort((a, b) => (ORDEM[a.grupo] ?? 20) - (ORDEM[b.grupo] ?? 20) || a.grupo.localeCompare(b.grupo, "pt-BR") || a.nome.localeCompare(b.nome, "pt-BR"));

  // todos os clubes do site, agrupados pela competição em que aparecem (Série A primeiro)
  function itensSite({ so } = {}) {
    const { byId } = window.PD, G = window.GFX, out = [], visto = new Set();
    for (const c of Object.values(byId)) {
      if (c.liga) continue; // clubes das ligas de fora entram pela própria liga
      if (so && !so(c.id, c)) continue;
      out.push({ id: c.id, nome: c.name, sub: `${c.city} · ${c.uf}`, grupo: c.serie === "B" ? "Série B" : "Série A", escudo: G.crest(c, 30), busca: [c.name, c.abbr, c.city, c.nick].join(" ") });
      visto.add(c.id);
    }
    for (const c of Object.values(window.CLUBES_EXTRA || {})) {
      if (visto.has(c.id) || (so && !so(c.id, c))) continue;
      const grupo = c.mundo ? c.divisao : `Série ${c.serie}`;
      out.push({ id: c.id, nome: c.name, sub: [c.city, c.uf].filter(Boolean).join(" · "), grupo, escudo: G.crestOutro(c.name, c.logo, 30, c.colors), busca: [c.name, c.oficial, c.abbr, c.city, c.nick].join(" ") });
    }
    return ordena(out);
  }

  function fecha(valor) {
    const a = aberto;
    if (!a) return;
    aberto = null;
    document.removeEventListener("keydown", a.tecla, true);
    const fim = () => { a.raiz.remove(); document.documentElement.classList.remove("ec-aberto"); a.antes?.focus?.({ preventScroll: true }); };
    if (reduz()) fim();
    else {
      a.folha.animate([{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(24px)", opacity: 0 }], { duration: 160, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" });
      a.fundo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" }).onfinish = fim;
    }
    if (valor != null) a.aoEscolher?.(valor);
  }

  function abre({ titulo = "Escolha o clube", itens, atual, desativado, aoEscolher, dica = "" }) {
    if (aberto) fecha();
    ordena(itens);
    const grupos = [...new Set(itens.map((i) => i.grupo))];
    const raiz = document.createElement("div");
    raiz.className = "ec";
    raiz.innerHTML = `<div class="ec-fundo" data-ec-fecha></div>
      <div class="ec-folha" role="dialog" aria-modal="true" aria-label="${esc(titulo)}">
        <div class="ec-alca" aria-hidden="true"></div>
        <div class="ec-topo"><b>${esc(titulo)}</b><button type="button" class="ec-x" data-ec-fecha aria-label="Fechar">×</button></div>
        ${dica ? `<p class="ec-dica">${esc(dica)}</p>` : ""}
        <label class="ec-busca"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16.5 16.5 21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          <input type="search" placeholder="Buscar clube, cidade ou apelido" autocomplete="off" spellcheck="false" aria-label="Buscar clube"/></label>
        ${grupos.length > 1 ? `<div class="ec-chips" role="tablist">${["Todos", ...grupos].map((g, i) => `<button type="button" class="ec-chip${i ? "" : " on"}" data-ec-grupo="${esc(g)}">${esc(g)}</button>`).join("")}</div>` : ""}
        <div class="ec-lista" role="listbox" tabindex="-1"></div>
      </div>`;
    document.body.appendChild(raiz);
    document.documentElement.classList.add("ec-aberto");
    const folha = raiz.querySelector(".ec-folha"), fundo = raiz.querySelector(".ec-fundo"), lista = raiz.querySelector(".ec-lista"), busca = raiz.querySelector("input");
    let filtroGrupo = "Todos", foco = -1, visiveis = [];
    const pinta = () => {
      const q = norm(busca.value).trim();
      visiveis = itens.filter((i) => (filtroGrupo === "Todos" || i.grupo === filtroGrupo) && (!q || norm(i.busca || i.nome).includes(q)));
      if (!visiveis.length) { lista.innerHTML = `<div class="ec-vazio">Nenhum clube com “${esc(busca.value)}”.</div>`; return; }
      let html = "", g = null;
      visiveis.forEach((i, n) => {
        if (i.grupo !== g) { if (g !== null) html += "</div>"; g = i.grupo; html += `<div class="ec-grupo"><h4>${esc(g)}</h4>`; }
        const off = desativado && desativado(i.id);
        html += `<button type="button" role="option" class="ec-item${i.id === atual ? " atual" : ""}" data-ec-id="${esc(i.id)}" data-n="${n}" aria-selected="${i.id === atual}"${off ? " disabled" : ""}>
          <span class="ec-esc">${i.escudo || ""}</span><span class="ec-nome"><b>${esc(i.nome)}</b>${i.sub ? `<small>${esc(i.sub)}</small>` : ""}</span>${i.id === atual ? `<span class="ec-ok" aria-hidden="true">${window.GFX.icone("certo", 16)}</span>` : ""}</button>`;
      });
      lista.innerHTML = html + "</div>";
      foco = -1;
    };
    pinta();
    const marca = (n) => {
      const bts = lista.querySelectorAll(".ec-item:not([disabled])");
      if (!bts.length) return;
      foco = (n + bts.length) % bts.length;
      bts.forEach((b, k) => b.classList.toggle("foco", k === foco));
      bts[foco].scrollIntoView({ block: "nearest", behavior: reduz() ? "auto" : "smooth" });
    };
    busca.addEventListener("input", () => { pinta(); lista.scrollTop = 0; });
    raiz.addEventListener("click", (e) => {
      if (e.target.closest("[data-ec-fecha]")) return fecha();
      const ch = e.target.closest("[data-ec-grupo]");
      if (ch) { filtroGrupo = ch.dataset.ecGrupo; raiz.querySelectorAll(".ec-chip").forEach((b) => b.classList.toggle("on", b === ch)); ch.scrollIntoView({ inline: "center", block: "nearest", behavior: reduz() ? "auto" : "smooth" }); pinta(); lista.scrollTop = 0; return; }
      const it = e.target.closest("[data-ec-id]");
      if (it && !it.disabled) fecha(it.dataset.ecId);
    });
    const tecla = (e) => {
      if (e.key === "Escape") { e.preventDefault(); fecha(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); marca(foco + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); marca(foco - 1); }
      else if (e.key === "Enter" && foco >= 0) { e.preventDefault(); lista.querySelectorAll(".ec-item:not([disabled])")[foco]?.click(); }
    };
    document.addEventListener("keydown", tecla, true);
    // arrastar a alça para baixo fecha (celular)
    let y0 = null;
    folha.querySelector(".ec-alca").addEventListener("pointerdown", (e) => { y0 = e.clientY; folha.setPointerCapture(e.pointerId); });
    folha.addEventListener("pointermove", (e) => { if (y0 != null) folha.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; });
    folha.addEventListener("pointerup", (e) => { if (y0 == null) return; const d = e.clientY - y0; y0 = null; folha.style.transform = ""; if (d > 90) fecha(); });
    aberto = { raiz, folha, fundo, tecla, aoEscolher, antes: document.activeElement };
    if (!reduz()) {
      folha.animate([{ transform: "translateY(32px)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }], { duration: 240, easing: "cubic-bezier(.2,.8,.2,1)" });
      fundo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    }
    // o atual aparece no meio da lista; no computador, o foco já vai para a busca
    requestAnimationFrame(() => {
      lista.querySelector(".ec-item.atual")?.scrollIntoView({ block: "center" });
      if (matchMedia("(pointer: fine)").matches) busca.focus({ preventScroll: true });
    });
  }

  window.ESCOLHE_CLUBE = { abre, fecha, itensSite };
})();
