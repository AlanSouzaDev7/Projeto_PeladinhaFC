/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura cc959e13b0 · Entre Linhas */
/* ==========================================================================
   PLACAR — escalações: campinho interativo e "Bora pro jogo"
   Elencos reais e a escalação do último jogo de cada clube (js/squads.js).
   O que o usuário muda fica salvo no navegador dele.
   ========================================================================== */
(() => {
  const { byId, buildStandings } = window.PD;
  const { crest, display, onColor } = window.GFX;
  /* clubes das outras competições no Bora pro jogo: id "e<id da ESPN>", com a escalação do último jogo de cada um
     (js/escalacoes-comp.js, lido da súmula da ESPN pelo robô) e a identidade do clube (js/clubes-acesso.js e js/clubes-mundo.js) */
  const espnDe = (cid) => (/^e\d+$/.test(String(cid)) ? String(cid).slice(1) : null);
  const timeExtra = (cid) => { const k = espnDe(cid); return k ? window.ESCALACOES_COMP?.times?.[k] || null : null; };
  const extras = {};
  function clubeDe(cid) {
    if (byId[cid]) return byId[cid];
    if (extras[cid]) return extras[cid];
    const t = timeExtra(cid);
    if (!t) return null;
    const k = espnDe(cid), quem = window.MUNDO?.tem(t.comp) ? { id: k } : { id: k, nome: t.nome }; // liga de fora: só pelo código (há times de mesmo nome em vários países)
    const base = window.CLUBES_ACESSO?.deTime(quem) || window.CLUBES_MUNDO?.deTime(quem);
    let h = 0; for (const ch of t.nome) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const nomes = t.nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z ]/g, " ").split(/\s+/).filter((w) => w.length > 2);
    const sigla = (t.abrev && /^[A-Z0-9]{2,5}$/.test(t.abrev) ? t.abrev : (nomes.length > 1 ? nomes[0].slice(0, 2) + nomes[1][0] : (nomes[0] || "CLU").slice(0, 3))).toUpperCase();
    const c = { id: cid, name: base?.name || t.nome, abbr: base?.abbr || sigla, short: base?.short || sigla, kit: base?.kit || "solid", city: base?.city || "", uf: base?.uf || "",
      colors: base?.colors || (t.cores && [t.cores[0], t.cores[1] || "#ffffff", "#111111"]) || [`hsl(${h % 360} 55% 38%)`, "#ffffff", "#111111"], comp: t.comp, espn: k, extra: true };
    const logo = base?.logo || `https://a.espncdn.com/i/teamlogos/soccer/500/${k}.png`;
    Object.defineProperty(c, "logo", { enumerable: true, get: () => (window.PLACAR_CONFIG?.escudosOficiais === true ? logo : undefined) });
    return (extras[cid] = c);
  }
  const SQ = new Proxy({}, { get: (_, k) => window.SQUADS[k] || timeExtra(k)?.jogadores });
  const LAST = new Proxy({}, { get: (_, k) => { const L = (window.SQUADS_LAST || {})[k]; if (L) return L; const t = timeExtra(k); return t ? { formation: t.formation, xi: t.xi, bench: t.bench, date: t.data, vs: t.vs } : undefined; } });
  // sem jogo na temporada (antes da 1ª rodada, ou clube que sobe): a campanha da Série B, se já veio; senão, um time médio
  const campanhaB = (id) => { const D = window.COMPETICOES?.["serie-b"], r = (D?.grupos?.[0]?.linhas || []).find((x) => x.clube === id || (byId[id]?.espn && String(x.id) === byId[id].espn)); return r ? { gf: r.gp, ga: r.gc, j: r.j, pct: window.PD.aprov(r.p, r.j) } : null; };
  const MEDIO = { gf: 1.25, ga: 1.25, j: 1, pct: 45, semJogos: true };
  const rowOf = (id) => buildStandings().find((r) => r.id === id && r.j) || (byId[id] ? campanhaB(id) || MEDIO : null) || (() => { const t = timeExtra(id); return t ? { gf: t.gp || 1, ga: t.gc || 1, j: Math.max(1, t.j || 1), pct: t.pct ?? 50 } : null; })();
  const dec = (v, n = 2) => v.toFixed(n).replace(".", ","); // vírgula decimal

  /* ---------- formações ----------
     posição: [função, grupo, lateral 0–100 (esq→dir), profundidade sem bola, com bola, nº Opta da posição]
     profundidade: 0 = próprio gol, 100 = gol adversário. O nº Opta liga a súmula real à posição no campo. */
  const GK = ["GOL", "G", 50, 4, 8, 1];
  const BACK4 = [["LE", "D", 14, 22, 54, 3], ["ZAG", "D", 37, 17, 30, 6], ["ZAG", "D", 63, 17, 30, 5], ["LD", "D", 86, 22, 54, 2]];
  const BACK3 = [["ZAG", "D", 28, 18, 32, 6], ["ZAG", "D", 50, 15, 28, 5], ["ZAG", "D", 72, 18, 32, 4]];
  const F = {
    "4-2-3-1": [GK, ...BACK4, ["VOL", "M", 35, 28, 44, 8], ["VOL", "M", 65, 28, 44, 4], ["PE", "F", 14, 40, 76, 11], ["MEI", "M", 50, 40, 72, 10], ["PD", "F", 86, 40, 76, 7], ["CA", "F", 50, 46, 88, 9]],
    "4-3-3": [GK, ...BACK4, ["MC", "M", 31, 36, 60, 8], ["VOL", "M", 50, 30, 46, 4], ["MC", "M", 69, 36, 60, 7], ["PE", "F", 14, 44, 82, 11], ["CA", "F", 50, 46, 88, 9], ["PD", "F", 86, 44, 82, 10]],
    "4-4-2": [GK, ...BACK4, ["ME", "M", 14, 34, 66, 11], ["VOL", "M", 37, 30, 50, 8], ["VOL", "M", 63, 30, 50, 4], ["MD", "M", 86, 34, 66, 7], ["CA", "F", 35, 44, 84, 10], ["CA", "F", 65, 44, 84, 9]],
    "4-1-4-1": [GK, ...BACK4, ["VOL", "M", 50, 28, 44, 4], ["ME", "M", 14, 36, 70, 11], ["MC", "M", 38, 36, 62, 10], ["MC", "M", 62, 36, 62, 8], ["MD", "M", 86, 36, 70, 7], ["CA", "F", 50, 46, 88, 9]],
    "3-4-2-1": [GK, ...BACK3, ["ALE", "D", 8, 30, 70, 3], ["MC", "M", 36, 32, 52, 8], ["MC", "M", 64, 32, 52, 7], ["ALD", "D", 92, 30, 70, 2], ["MEI", "M", 30, 42, 78, 11], ["MEI", "M", 70, 42, 78, 10], ["CA", "F", 50, 46, 88, 9]],
    "3-5-2": [GK, ...BACK3, ["ALE", "D", 8, 30, 70, 3], ["MC", "M", 33, 36, 60, 11], ["VOL", "M", 50, 30, 46, 8], ["MC", "M", 67, 36, 60, 7], ["ALD", "D", 92, 30, 70, 2], ["CA", "F", 35, 44, 84, 10], ["CA", "F", 65, 44, 84, 9]],
    "5-3-2": [GK, ["ALE", "D", 8, 22, 60, 3], ["ZAG", "D", 30, 15, 28, 6], ["ZAG", "D", 50, 13, 26, 5], ["ZAG", "D", 70, 15, 28, 4], ["ALD", "D", 92, 22, 60, 2],
      ["MC", "M", 32, 32, 54, 11], ["VOL", "M", 50, 28, 46, 8], ["MC", "M", 68, 32, 54, 7], ["CA", "F", 35, 42, 80, 10], ["CA", "F", 65, 42, 80, 9]],
    "3-4-3": [GK, ...BACK3, ["ME", "M", 10, 32, 66, 3], ["MC", "M", 36, 30, 52, 8], ["MC", "M", 64, 30, 52, 7], ["MD", "M", 90, 32, 66, 2], ["PE", "F", 18, 44, 80, 11], ["CA", "F", 50, 46, 88, 9], ["PD", "F", 82, 44, 80, 10]],
  };
  const FORMS = Object.keys(F);
  const GROUP = { G: "Goleiro", D: "Defensor", M: "Meio-campo", F: "Atacante" };
  const GROUPS = { G: "Goleiros", D: "Defensores", M: "Meias", F: "Atacantes" };
  const PREF = { GOL: [1], LD: [2, 13], ZAG: [3, 4, 14, 15], LE: [6, 16], ALD: [2, 13], ALE: [6, 16], VOL: [5, 15], MC: [8, 10, 18], MEI: [10, 20], ME: [11, 7], MD: [7, 11], PE: [11, 17], PD: [7, 17], CA: [9, 19, 99] };

  const players = (cid) => (SQ[cid] || []).map(([n, name, pos, age, id]) => ({ n, name, pos, age, id: String(id) }));
  /* nome numa linha só no campinho: até 12 letras inteiro; mais que isso, inicial + último sobrenome ("L. Rodriguez") */
  const shortName = (name, max = 12) => { if (name.length <= max) return name; const p = name.split(" "); return p.length > 1 ? `${p[0][0]}. ${p.at(-1)}` : name; };

  /* ---------- escalação inicial ---------- */
  function fromLastMatch(cid) {
    const L = LAST[cid];
    if (!L || !F[L.formation]) return null;
    const byPlace = Object.fromEntries(L.xi.map(([place, id]) => [place, String(id)]));
    const xi = F[L.formation].map((s) => byPlace[s[5]] || null);
    if (xi.filter(Boolean).length < 11) return null;
    const bench = L.bench.map(String).slice(0, 12);
    while (bench.length < 12) bench.push(null);
    return { f: L.formation, xi, bench };
  }
  function suggest(cid, form) {
    const ps = players(cid), used = new Set();
    const xi = F[form].map(([role, g]) => {
      const pool = ps.filter((p) => p.pos === g && !used.has(p.id));
      const pick = pool.find((p) => PREF[role].includes(p.n)) || pool.filter((p) => p.n != null).sort((a, b) => a.n - b.n)[0] || pool[0];
      if (pick) used.add(pick.id);
      return pick ? pick.id : null;
    });
    const rest = ps.filter((p) => !used.has(p.id) && p.n != null).sort((a, b) => a.n - b.n);
    const bench = [...rest.filter((p) => p.pos === "G").slice(0, 1), ...rest.filter((p) => p.pos !== "G").slice(0, 11)].map((p) => p.id);
    return { f: form, xi, bench };
  }
  const initial = (cid) => fromLastMatch(cid) || suggest(cid, "4-2-3-1");

  /* ---------- persistência ----------
     Sem chave: a escalação do clube (aba Elenco), que vale até o próximo jogo.
     Com chave (campinho tático da partida, "placar:xi-jogo:<jogo>:<clube>"): uma escalação por jogo e por time, que
     parte da escalação daquele jogo (registrada em CONTEXTOS pela página que abriu o campinho). */
  const KEY = (cid, chave) => chave || `placar:xi2:${cid}`;
  const CONTEXTOS = {};
  const CHAVE_OK = /^placar:xi-jogo:[\w.-]{1,40}:[a-z-]{2,20}$/;
  function contexto(chave, dados) { if (CHAVE_OK.test(chave)) CONTEXTOS[chave] = dados; return chave; }
  function load(cid, chave) {
    try {
      const s = SEG.le(localStorage.getItem(KEY(cid, chave)));
      // a edição do clube vale até o próximo jogo: saiu escalação nova do técnico, ela volta a ser o ponto de partida
      if (s && F[s.f] && s.xi.length === 11 && (chave || !s.base || s.base === baseAtual(cid))) return s;
    } catch { /* sem armazenamento */ }
    const c = chave && CONTEXTOS[chave];
    return (c && c.inicial && c.inicial()) || initial(cid);
  }
  const baseAtual = (cid) => { const L = LAST[cid]; return L ? `${L.date}|${L.vs}` : ""; };
  function save(cid, s, chave) { try { localStorage.setItem(KEY(cid, chave), JSON.stringify(chave ? s : { ...s, base: baseAtual(cid) })); } catch { /* sem armazenamento */ } }
  function reset(cid, chave) { try { localStorage.removeItem(KEY(cid, chave)); } catch { /* sem armazenamento */ } }
  /* escalação de um jogo (dados/escalacoes-jogos ou escalação anunciada) -> estado do campinho */
  function deJogo(cid, jogo) {
    if (!jogo || !F[jogo.f]) return null;
    const porLugar = Object.fromEntries(jogo.xi.map(([lugar, id]) => [lugar, String(id)]));
    const xi = F[jogo.f].map((s) => porLugar[s[5]] || null);
    if (xi.filter(Boolean).length < 9) return null;
    const usados = new Set(xi);
    const banco = [...(jogo.entraram || []).map(([id]) => String(id)), ...(jogo.bench || []).map(String)].filter((id) => !usados.has(id) && usados.add(id));
    players(cid).forEach((p) => { if (banco.length < 12 && !usados.has(p.id)) { banco.push(p.id); usados.add(p.id); } });
    while (banco.length < 12) banco.push(null);
    return { f: jogo.f, xi, bench: banco.slice(0, 12) };
  }

  /* trocar de formação mantendo os mesmos 11, encaixados pelo setor */
  function reform(cid, s, f) {
    const map = Object.fromEntries(players(cid).map((p) => [p.id, p]));
    const old = F[s.f], pool = s.xi.map((id, i) => ({ id, p: map[id], place: old[i][5] })).filter((x) => x.p);
    const used = new Set();
    const xi = F[f].map(([, g, , , , place]) => {
      const hit = pool.find((x) => x.place === place && x.p.pos === g && !used.has(x.id)) || pool.find((x) => x.p.pos === g && !used.has(x.id));
      if (hit) used.add(hit.id);
      return hit ? hit.id : null;
    });
    pool.filter((x) => !used.has(x.id)).forEach((x) => { const k = xi.indexOf(null); if (k >= 0) xi[k] = x.id; });
    return { f, xi, bench: s.bench }; // formação nova: posições livres voltam ao padrão
  }

  /* ==========================================================================
     Campinho interativo (aba Elenco do clube)
     ========================================================================== */
  const ui = { filter: "all", last: null };

  const tok = (p, c) => p
    ? `<span class="tk" style="--tc:${c.colors[0]};--tb:${c.colors[1]};--to:${onColor(c.colors[0])}">${p.n ?? "–"}</span>`
    : `<span class="tk empty">+</span>`;

  function builder(cid, first = true, chave = "") {
    const c = byId[cid], s = load(cid, chave), ps = players(cid), map = Object.fromEntries(ps.map((p) => [p.id, p]));
    const ctx = chave ? CONTEXTOS[chave] || {} : null;
    const inXI = new Set(s.xi), inBench = new Set(s.bench);
    const base = (d) => 96 - d * 1.14; // usa mais o comprimento do campo: linhas mais separadas
    const just = (a, i) => (ui.last && ui.last.some((x) => x.area === a && x.i === i) ? "just" : "");
    const list = ps.filter((p) => ui.filter === "all" || p.pos === ui.filter);
    const L = ctx ? null : LAST[cid];
    const fromMatch = L && !s.pos && JSON.stringify({ f: s.f, xi: s.xi, bench: s.bench }) === JSON.stringify(fromLastMatch(cid));
    const html = `<div class="lineup ${first ? "first" : ""}${ctx ? " lu-jogo" : ""}" data-lineup="${cid}"${chave ? ` data-lu-chave="${SEG.esc(chave)}"` : ""}>
      <div class="lu-bar">
        <div class="chips">${FORMS.map((f) => `<button class="chip ${f === s.f ? "on" : ""}" data-lu-form="${f}">${f}</button>`).join("")}</div>
        <div class="lu-actions">
          ${s.pos ? `<button class="chip" data-lu-unpos title="Volta cada jogador para o lugar da formação">⌖ Alinhar na formação</button>` : ""}
          ${L ? `<button class="chip" data-lu-reset title="Volta para a escalação do último jogo">↺ Último jogo</button>` : ""}
          ${ctx ? `<button class="chip" data-lu-reset title="Volta para a escalação ${SEG.esc(ctx.rotulo || "do jogo")}">↺ Escalação ${SEG.esc(ctx.rotulo || "do jogo")}</button>` : `<a class="chip" href="#/bora-pro-jogo/${cid}/${cid === "palmeiras" ? "flamengo" : "palmeiras"}">Bora pro jogo ›</a>`}
        </div>
      </div>
      ${ctx && ctx.fonte ? `<div class="lu-source">${SEG.esc(ctx.fonte)}</div>` : ""}
      ${L ? `<div class="lu-source">${fromMatch ? "Escalação titular do último jogo" : "Sua escalação · baseada no último jogo"}: ${SEG.esc(L.comp)}, ${L.home ? `${c.abbr} ${SEG.esc(L.score.replace("-", " x "))} ${SEG.esc(L.vs)}` : `${SEG.esc(L.vs)} ${SEG.esc(L.score.split("-").reverse().join(" x "))} ${c.abbr}`} · ${SEG.esc(L.date.split("-").reverse().join("/"))} · ${SEG.esc(L.formation)}</div>` : ""}
      <div class="lu-grid">
        <div>
          <div class="pitch lu-pitch">
            <svg class="lines" viewBox="0 0 68 100" preserveAspectRatio="none" fill="none" stroke="rgba(255,255,255,.45)" stroke-width=".4">
              <rect x="2" y="2" width="64" height="96"/><line x1="2" y1="50" x2="66" y2="50"/><circle cx="34" cy="50" r="9"/>
              <rect x="14" y="2" width="40" height="16"/><rect x="24" y="2" width="20" height="6"/><rect x="14" y="82" width="40" height="16"/><rect x="24" y="92" width="20" height="6"/>
              <path d="M27 18A9 9 0 0 0 41 18M27 82A9 9 0 0 1 41 82M2 3.4A1.4 1.4 0 0 0 3.4 2M64.6 2A1.4 1.4 0 0 0 66 3.4M2 96.6A1.4 1.4 0 0 1 3.4 98M66 96.6A1.4 1.4 0 0 1 64.6 98"/>
              <g fill="rgba(255,255,255,.6)" stroke="none"><circle cx="34" cy="50" r=".6"/><circle cx="34" cy="13" r=".55"/><circle cx="34" cy="87" r=".55"/></g>
            </svg>
            ${(() => {
              const pts = F[s.f].map(([, , l, dd, da], i) => (s.pos && s.pos[i]) || [l, base((dd + da) / 2)]);
              // largura da etiqueta: até o vizinho mais perto na mesma linha (os nomes nunca se encostam)
              const room = pts.map(([x, y], i) => Math.min(26, ...pts.filter(([, y2], j) => j !== i && Math.abs(y2 - y) < 9).map(([x2]) => Math.abs(x2 - x) - 1.5)));
              return F[s.f].map(([role], i) => {
                const p = map[s.xi[i]], [x, y] = pts[i], mw = Math.max(15, room[i]);
                const nm = p ? (mw < 23 ? shortName(p.name, 9) : shortName(p.name)) : "vaga";
                // posição pelo ponto do campo (quem foi arrastado) e a comparação com a de origem do jogador
                const cod = s.pos && s.pos[i] && window.CAMPO ? CAMPO.zona(x, y) : role;
                const av = p && window.CAMPO ? CAMPO.avalia({ id: p.id, pos: p.pos, nome: p.name }, cod) : null;
                const dica = av && av.tipo !== "igual" ? CAMPO.previa({ id: p.id, pos: p.pos, nome: p.name }, cod).html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").split(" Posição ")[0].trim() : "";
                const marca = av && av.tipo !== "igual" ? CAMPO.selo(av).replace("cp-selo", "cp-selo rl-selo") : `<i class="rl">${cod}</i>`;
                return `<div class="slot ${just("xi", i)}" data-slot="xi" data-i="${i}" style="left:${x}%;top:${y}%;--i:${i};--mw:${mw.toFixed(1)}cqw" title="${p ? `${SEG.esc(p.name)} · ${SEG.esc(dica || (CAMPO?.NOME?.[cod] || cod))}` : role}">
                  <span class="tkw">${tok(p, c)}${marca}</span><span class="nm">${nm}</span></div>`;
              }).join("");
            })()}
          </div>
          <div class="lu-bench">
            <div class="lu-h"><span>Reservas</span><small>arraste para o campo para trocar</small></div>
            <div class="bench-row">${Array.from({ length: 12 }, (_, i) => {
              const p = map[s.bench[i]];
              return `<div class="slot b ${just("bench", i)}" data-slot="bench" data-i="${i}" title="${p ? SEG.esc(p.name) : "vaga"}">${tok(p, c)}<span class="bn"><b>${p ? SEG.esc(p.name) : "Vaga"}</b><small>${p ? GROUP[p.pos] || "" : "arraste alguém"}</small></span></div>`;
            }).join("")}</div>
          </div>
        </div>
        <div class="lu-list card">
          <div class="card-h">Elenco completo <small>${ps.length} jogadores · ESPN</small></div>
          <div class="tabs lu-tabs">${[["all", "Todos"], ...Object.entries(GROUPS)].map(([k, l]) => `<button class="tab ${ui.filter === k ? "on" : ""}" data-lu-filter="${k}">${l}</button>`).join("")}</div>
          <ul>${list.map((p) => `<li data-player="${p.id}" class="${inXI.has(p.id) ? "is-xi" : inBench.has(p.id) ? "is-bench" : ""}">
              <span class="grip" aria-hidden="true">⠿</span>${tok(p, c)}<div><b>${SEG.esc(p.name)}</b><small>${GROUP[p.pos]}${p.age ? ` · ${p.age} anos` : ""}</small></div>
              <em>${inXI.has(p.id) ? "Titular" : inBench.has(p.id) ? "Reserva" : ""}</em></li>`).join("")}</ul>
        </div>
      </div>
      <p class="lu-hint"><b>Como montar:</b> arraste um jogador da lista ou do banco <b>em cima</b> de quem está no campo para trocar. Arraste um jogador do campo para <b>qualquer ponto da grama</b> para posicioná-lo onde quiser.</p>
    </div>`;
    ui.last = null;
    return html;
  }

  /* coloca o jogador no lugar; quem estava ali vai para onde ele estava (ou sai do time) */
  function place(cid, area, i, pid, chave) {
    const s = load(cid, chave);
    const at = s.xi.indexOf(pid) >= 0 ? ["xi", s.xi.indexOf(pid)] : s.bench.indexOf(pid) >= 0 ? ["bench", s.bench.indexOf(pid)] : null;
    const cur = s[area][i] ?? null;
    if (at) s[at[0]][at[1]] = cur;
    s[area][i] = pid;
    save(cid, s, chave);
    ui.last = [{ area, i }, ...(at ? [{ area: at[0], i: at[1] }] : [])];
  }

  /* ==========================================================================
     Arrastar e soltar com ponteiro (mouse, caneta e dedo)
     ========================================================================== */
  let drag = null;
  document.addEventListener("pointerdown", (e) => {
    const lu = e.target.closest("[data-lineup]");
    if (!lu || e.button > 0) return;
    const row = e.target.closest("[data-player]");
    const slot = e.target.closest("[data-slot]");
    const s = load(lu.dataset.lineup, lu.dataset.luChave);
    const pid = row ? row.dataset.player : slot ? s[slot.dataset.slot][+slot.dataset.i] : null;
    if (!pid) return;
    drag = { lu, pid, from: row || slot, x: e.clientX, y: e.clientY, on: false, touch: e.pointerType === "touch", t: Date.now(), id: e.pointerId };
    if (slot) e.preventDefault(); // o campo não rola; a lista rola normalmente até o dedo segurar
  });
  document.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dist = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
    if (!drag.on) {
      const fromList = !!drag.from.closest("[data-player]");
      // no celular, na lista: segurar um instante antes de arrastar (para não brigar com a rolagem)
      if (drag.touch && fromList && Date.now() - drag.t < 160) { if (dist > 10) drag = null; return; }
      if (dist < 5) return;
      start();
    }
    e.preventDefault();
    move(e.clientX, e.clientY);
  }, { passive: false });
  document.addEventListener("pointerup", (e) => { if (drag && e.pointerId === drag.id) finish(e.clientX, e.clientY); });
  document.addEventListener("pointercancel", () => cleanup());

  function start() {
    const cid = drag.lu.dataset.lineup, p = players(cid).find((x) => x.id === drag.pid), c = byId[cid];
    drag.on = true;
    drag.ghost = document.createElement("div");
    drag.ghost.className = "lu-ghost";
    drag.ghost.innerHTML = `${tok(p, c)}<b>${SEG.esc(p.name)}</b>`;
    document.body.append(drag.ghost);
    drag.from.classList.add("dragging");
    drag.lu.classList.add("is-dragging");
    document.body.classList.add("no-select");
  }
  function target(x, y) {
    const el = document.elementFromPoint(x, y);
    const slot = el && el.closest("[data-slot]");
    if (slot && drag.lu.contains(slot) && slot !== drag.from) return slot;
    // jogador do campo solto na grama: vira posição livre
    const pitch = el && el.closest(".lu-pitch");
    return pitch && drag.from.dataset.slot === "xi" ? pitch : null;
  }
  function move(x, y) {
    drag.ghost.style.transform = `translate(${x}px, ${y}px)`;
    const t = target(x, y);
    if (t !== drag.over) { drag.over && drag.over.classList.remove("over"); t && t.classList.add("over"); drag.over = t; }
  }
  function finish(x, y) {
    if (!drag.on) return cleanup();
    const t = target(x, y), lu = drag.lu, cid = lu.dataset.lineup, chave = lu.dataset.luChave;
    if (t && t.classList.contains("lu-pitch")) {
      const r = t.getBoundingClientRect(), s = load(cid, chave), i = +drag.from.dataset.i;
      const clamp = (v) => Math.round(Math.max(4, Math.min(96, v)) * 10) / 10;
      s.pos = s.pos || F[s.f].map(([, , l, dd, da]) => [l, 94 - ((dd + da) / 2) * 1.08]);
      s.pos[i] = [clamp(((x - r.left) / r.width) * 100), clamp(((y - r.top) / r.height) * 100)];
      save(cid, s, chave);
      ui.last = [{ area: "xi", i }];
    } else if (t) place(cid, t.dataset.slot, +t.dataset.i, drag.pid, chave);
    cleanup();
    if (t) rerender(lu);
  }
  function cleanup() {
    if (!drag) return;
    drag.ghost && drag.ghost.remove();
    drag.from && drag.from.classList.remove("dragging");
    drag.over && drag.over.classList.remove("over");
    drag.lu && drag.lu.classList.remove("is-dragging");
    document.body.classList.remove("no-select");
    drag = null;
  }
  function rerender(el) {
    const y = scrollY, list = el.querySelector(".lu-list ul"), ly = list ? list.scrollTop : 0;
    const chave = el.dataset.luChave || "", sel = chave ? `[data-lu-chave="${CSS.escape(chave)}"]` : "[data-lineup]:not([data-lu-chave])";
    el.outerHTML = builder(el.dataset.lineup, false, chave);
    scrollTo(0, y);
    const nl = document.querySelector(`${sel} .lu-list ul`);
    if (nl) nl.scrollTop = ly;
  }

  /* ==========================================================================
     Bora pro jogo — prancheta tática comparando duas escalações
     ========================================================================== */
  const bp = { phase: "def", timer: null };
  // posições que o usuário arrastou: { "a|b": { def: { "a3": [x, y] }, a: {...}, b: {...} } } (x, y em % do campo)
  const BKEY = "placar:bora";
  const custom = (() => { try { return SEG.le(localStorage.getItem(BKEY)) || {}; } catch { return {}; } })();
  const saveCustom = () => { try { localStorage.setItem(BKEY, JSON.stringify(custom)); } catch { /* sem armazenamento */ } };
  const pairOf = (root) => root.dataset.board;
  const moved = (root, phase) => custom[pairOf(root)]?.[phase] || {};

  function shape(cid) {
    const s = load(cid), map = Object.fromEntries(players(cid).map((p) => [p.id, p]));
    return F[s.f].map(([role, g, l, dd, da], i) => ({ role, g, l, dd, da, p: map[s.xi[i]] }));
  }

  /* nível de cada liga, para o confronto hipotético entre ligas (Flamengo x Real Madrid): 1 = a mais forte. Estimativa
     do site a partir do peso das ligas nos rankings públicos de clubes (UEFA e afins), arredondada; serve só para que os
     gols por jogo de campeonatos diferentes não sejam comparados como se fossem do mesmo nível. */
  const FORCA = { "premier-league": 1, laliga: 0.96, "serie-a-italia": 0.93, bundesliga: 0.93, "ligue-1": 0.87, "liga-portugal": 0.83, "serie-a": 0.85,
    "liga-argentina": 0.79, championship: 0.78, mls: 0.75, "saudi-pro-league": 0.74, "laliga-2": 0.7, "bundesliga-2": 0.7, "serie-b-italia": 0.68, "serie-b": 0.66,
    "ligue-2": 0.66, "primera-nacional": 0.6, "usl-championship": 0.58, "serie-c": 0.55, "serie-d": 0.45 };
  const NOME_LIGA = { "serie-a": "Brasileirão Série A", "serie-b": "Série B", "serie-c": "Série C", "serie-d": "Série D" };
  function ligaDe(cid) {
    const c = clubeDe(cid);
    if (!c) return null;
    if (!c.extra) return byId[cid]?.liga || (window.PD.CLUBS?.some((x) => x.id === cid) ? "serie-a" : window.CLUBES_ACESSO?.serieDe?.(cid) || "serie-b");
    return c.comp;
  }
  function entreLigas(a, b) {
    const la = ligaDe(a), lb = ligaDe(b), fa = FORCA[la], fb = FORCA[lb];
    if (!la || !lb || la === lb || !fa || !fb) return null;
    const nome = (l) => NOME_LIGA[l] || window.MUNDO?.C[l]?.nome || window.COPA?.C[l]?.nome || l;
    return { r: fa / fb, la: nome(la), lb: nome(lb) };
  }
  function analyse(a, b) {
    const A = rowOf(a), B = rowOf(b), fa = load(a).f, fb = load(b).f;
    const cnt = (f, g) => F[f].filter((x) => x[1] === g).length;
    const wide = (f) => F[f].filter((x) => (x[2] <= 16 || x[2] >= 84) && x[4] >= 60).length;
    const backs = (f) => F[f].filter((x) => x[0] === "ZAG").length;
    const mA = cnt(fa, "M"), mB = cnt(fb, "M"), fwA = cnt(fa, "F"), fwB = cnt(fb, "F");
    let xA = (A.gf / A.j + B.ga / B.j) / 2 + (fwA - 2.5) * 0.08 - (backs(fb) - 2) * 0.06 + 0.15;
    let xB = (B.gf / B.j + A.ga / A.j) / 2 + (fwB - 2.5) * 0.08 - (backs(fa) - 2) * 0.06;
    const el = entreLigas(a, b);
    if (el) { xA *= el.r; xB /= el.r; } // liga mais forte cria mais e sofre menos contra a mais fraca
    xA = Math.max(0.2, xA); xB = Math.max(0.2, xB);
    const pois = (l, k) => Math.exp(-l) * l ** k / [1, 1, 2, 6, 24, 120, 720][k];
    let win = 0, draw = 0, loss = 0;
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) { const pr = pois(xA, i) * pois(xB, j); i > j ? (win += pr) : i === j ? (draw += pr) : (loss += pr); }
    const tot = win + draw + loss;
    const poss = Math.round(Math.max(30, Math.min(70, 50 + (mA - mB) * 4 + (A.pct - B.pct) / 5)));
    const ca = clubeDe(a).abbr, cb = clubeDe(b).abbr;
    const notes = [];
    notes.push(mA === mB ? ["Meio-campo equilibrado", `${mA} x ${mB} no setor central: a posse vai depender de quem pressiona melhor.`]
      : [`${mA > mB ? ca : cb} manda no meio`, `${Math.max(mA, mB)} x ${Math.min(mA, mB)} homens no meio-campo dão superioridade para circular a bola por dentro.`]);
    const wa = wide(fa), wb = wide(fb);
    notes.push([wa === wb ? "Amplitude parecida" : `${wa > wb ? ca : cb} joga mais aberto`, `${ca} ataca com ${wa} jogador${wa === 1 ? "" : "es"} pelas pontas; ${cb} com ${wb}. ${wa > wb && backs(fb) >= 3 ? `Contra 3 zagueiros, os corredores do ${ca} são a chave.` : wb > wa && backs(fa) >= 3 ? `Contra 3 zagueiros, os corredores do ${cb} são a chave.` : "Quem vencer o duelo pelos lados cria mais cruzamentos."}`]);
    if (!A.semJogos && !B.semJogos) notes.push([`Ataque x defesa`, `${ca} marca ${dec(A.gf / A.j)} gols por jogo e encara uma defesa que sofre ${dec(B.ga / B.j)}; ${cb} marca ${dec(B.gf / B.j)} contra ${dec(A.ga / A.j)} sofridos.`]);
    if (fwA !== fwB) notes.push([`${fwA > fwB ? ca : cb} mais agressivo`, `${Math.max(fwA, fwB)} atacantes contra ${Math.min(fwA, fwB)}: mais presença na área, mas mais espaço para o contra-ataque adversário.`]);
    if (el) notes.unshift(["Confronto hipotético entre ligas", `${ca} joga a ${el.la} e ${cb} a ${el.lb}. A estimativa ajusta os números de cada um pelo nível de cada liga: é um exercício, não um jogo marcado.`]);
    return { xA, xB, win: win / tot, draw: draw / tot, loss: loss / tot, poss, notes, entreLigas: el };
  }

  // na prancheta cabem só nomes curtos (os atacantes dos dois times se encontram no meio): nome longo vira o sobrenome
  const boardName = (name) => {
    if (name.length <= 12) return name;
    const p = name.split(" ").filter(Boolean), last = p.at(-1);
    return last.length <= 3 && p.length > 1 ? `${p.at(-2)} ${last}` : last;
  };
  function boardTokens(cid, side) {
    const c = clubeDe(cid);
    return shape(cid).map((s, i) => `<div class="bt ${side}" data-side="${side}" data-i="${i}" title="${s.p ? `${SEG.esc(s.p.n ?? "–")} · ${SEG.esc(s.p.name)}` : s.role}" style="--tc:${display(c)};--to:${onColor(display(c))};--tb:${c.colors[1]}">
        <span>${s.p ? s.p.n ?? "–" : ""}</span><em>${s.p ? SEG.esc(boardName(s.p.name)) : s.role}</em></div>`).join("");
  }

  function layoutBoard(root, a, b) {
    const phase = bp.phase;
    const arrows = [];
    const mine = moved(root, phase), base = moved(root, "def");
    const put = (cid, side) => {
      const sh = shape(cid), attacking = phase === side;
      root.querySelectorAll(`.bt[data-side="${side}"]`).forEach((el) => {
        const s = sh[+el.dataset.i], k = side + el.dataset.i;
        const d = attacking ? s.da : phase === "def" ? s.dd : Math.max(4, s.dd - (s.g === "G" ? 0 : 6));
        // quem defende fecha o bloco para o meio
        const lat = phase !== "def" && !attacking ? 50 + (s.l - 50) * 0.78 : s.l;
        let x = side === "a" ? d : 100 - d, y = side === "a" ? lat : 100 - lat;
        if (mine[k]) [x, y] = mine[k];
        el.style.left = `${x}%`; el.style.top = `${y}%`;
        el.classList.toggle("moved", !!mine[k]);
        // seta: da posição sem a bola até a posição com a bola (as duas podem ter sido arrastadas)
        if (attacking) {
          const [x0, y0] = base[k] || [side === "a" ? s.dd : 100 - s.dd, side === "a" ? s.l : 100 - s.l];
          if (Math.hypot(x - x0, (y - y0) * 0.65) >= 12) arrows.push(`<line x1="${x0}" y1="${y0}" x2="${x}" y2="${y}" class="arw ${side}" marker-end="url(#ah-${side})"/>`);
        }
      });
    };
    put(a, "a"); put(b, "b");
    const svg = root.querySelector(".board-arrows g");
    if (svg) svg.innerHTML = arrows.join("");
    root.querySelectorAll("[data-phase]").forEach((x) => x.classList.toggle("on", x.dataset.phase === phase));
    const reset = root.querySelector("[data-board-reset]");
    if (reset) reset.hidden = !Object.keys(mine).length;
    const cap = root.querySelector(".board-cap");
    if (cap) cap.textContent = phase === "def" ? "Os dois times organizados sem a bola: linhas, blocos e encaixes." : `${clubeDe(phase === "a" ? a : b).abbr} com a bola: as setas mostram quem avança e por onde o time ataca; o rival recua e fecha o bloco.`;
  }

  function pageBora(a = "flamengo", b = "palmeiras") {
    // clube de outra competição pedido antes de as escalações chegarem: carrega e desenha de novo
    if ((espnDe(a) || espnDe(b)) && !window.ESCALACOES_COMP && window.DADOS) {
      window.DADOS.carrega("escalacoes-comp").then(() => window.dispatchEvent(new Event("hashchange"))).catch(() => {});
      return `<div class="page-head"><div><div class="eyebrow">Prancheta tática</div><h1>Bora pro jogo</h1><p>Carregando as escalações…</p></div></div>`;
    }
    const falta = window.MUNDO?.ids.length ? [a, b].filter((x) => espnDe(x) && !timeExtra(x)) : [];
    if (falta.length && bp.procurou !== falta.join()) { // clube de uma liga de fora: a escalação dela vem num arquivo próprio
      bp.procurou = falta.join();
      window.MUNDO.acheTimes(falta.map(espnDe)).then(() => window.dispatchEvent(new Event("hashchange")));
      return `<div class="page-head"><div><div class="eyebrow">Prancheta tática</div><h1>Bora pro jogo</h1><p>Carregando as escalações…</p></div></div>`;
    }
    if (!clubeDe(a)) a = "flamengo";
    if (!clubeDe(b) || b === a) b = a === "palmeiras" ? "flamengo" : "palmeiras";
    const A = clubeDe(a), B = clubeDe(b), an = analyse(a, b);
    const ca = display(A), cb = display(B);
    const seta = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const pick = (side, cur) => `<div class="bp-pick" style="--pc:${display(clubeDe(cur))}">
      ${crest(clubeDe(cur), 42)}<button type="button" class="bp-escolhe" data-bp-escolhe="${side}" aria-label="Trocar o clube: ${SEG.esc(clubeDe(cur).name)}" aria-haspopup="dialog"><span>${SEG.esc(clubeDe(cur).name)}</span>${seta}</button></div>`;
    const formChips = (cid) => `<div class="chips">${FORMS.map((f) => `<button class="chip ${f === load(cid).f ? "on" : ""}" data-bp-form="${cid}|${f}">${f}</button>`).join("")}</div>`;
    const xiList = (cid) => {
      const c = clubeDe(cid), t = timeExtra(cid);
      const link = byId[cid] ? `<a href="#/clube/${cid}/elenco" style="color:var(--ink)">editar</a>` : t ? `último jogo: x ${SEG.esc(t.vs || "")}` : "";
      return `<section class="bp-xi"><h3 class="bp-xi-h">${crest(c, 28)}<b>${SEG.esc(c.name || c.abbr)}</b><small>${load(cid).f}${link ? ` · ${link}` : ""}</small></h3>
        <ul class="squad-list">${shape(cid).map((s) => `<li><span class="n">${s.p ? s.p.n ?? "–" : ""}</span><b>${s.p ? SEG.esc(s.p.name) : "—"}</b><span class="p">${s.role}</span></li>`).join("")}</ul></section>`;
    };
    const pct = (v) => `${Math.round(v * 100)}%`;
    return `<div class="page-head"><div><div class="eyebrow">Prancheta tática</div><h1>Bora pro jogo</h1>
        <p>Escolha dois clubes e veja como cada time se comporta com e sem a bola. Os times começam com a escalação do último jogo de cada um; mude no campinho do clube ou troque a formação aqui.</p></div></div>
      <div class="bp-head card">
        <div class="bp-side">${pick("a", a)}${formChips(a)}</div>
        <button class="icon-btn" data-bp-swap aria-label="Inverter mando">⇄</button>
        <div class="bp-side r">${pick("b", b)}${formChips(b)}</div>
      </div>
      <div class="card board-card" data-board="${a}|${b}" style="--ca:${ca};--cb:${cb}">
        <div class="board-bar">
          <button class="chip" data-phase="def">Sem a bola</button>
          <button class="chip" data-phase="a">${A.abbr} ataca</button>
          <button class="chip" data-phase="b">${B.abbr} ataca</button>
          <button class="chip" data-phase-play>${window.GFX.icone("tocar", 12)} Simular</button>
          <button class="chip" data-board-reset hidden>↺ Restaurar posições</button>
          <span class="board-tip">Arraste os jogadores para mudar a posição e ver o mapa de calor</span>
        </div>
        <div class="board">
          <svg class="board-lines" viewBox="0 0 105 68" preserveAspectRatio="none" fill="none" stroke="rgba(255,255,255,.62)" stroke-width=".32" stroke-linecap="round" aria-hidden="true">
            <defs><pattern id="bp-rede" width=".5" height=".5" patternUnits="userSpaceOnUse"><path d="M0 0L.5 .5M.5 0L0 .5" stroke="rgba(255,255,255,.5)" stroke-width=".07"/></pattern></defs>
            <rect x="1" y="1" width="103" height="66"/><line x1="52.5" y1="1" x2="52.5" y2="67"/><circle cx="52.5" cy="34" r="9.15"/>
            <rect x="1" y="13.85" width="16.5" height="40.3"/><rect x="1" y="24.85" width="5.5" height="18.3"/><rect x="87.5" y="13.85" width="16.5" height="40.3"/><rect x="98.5" y="24.85" width="5.5" height="18.3"/>
            <path d="M17.5 26.69A9.15 9.15 0 0 1 17.5 41.31M87.5 26.69A9.15 9.15 0 0 0 87.5 41.31"/>
            <path d="M2 1A1 1 0 0 1 1 2M103 1A1 1 0 0 0 104 2M1 66A1 1 0 0 1 2 67M104 66A1 1 0 0 0 103 67"/>
            <path class="board-9m" d="M11.15 1V.4M93.85 1V.4M11.15 67V67.6M93.85 67V67.6M1 11.15H.4M1 56.85H.4M104 11.15H104.6M104 56.85H104.6"/>
            <g fill="rgba(255,255,255,.75)" stroke="none"><circle cx="52.5" cy="34" r=".45"/><circle cx="12" cy="34" r=".4"/><circle cx="93" cy="34" r=".4"/></g>
            <g class="board-gols"><rect x=".12" y="30.34" width=".88" height="7.32" fill="url(#bp-rede)"/><rect x="104" y="30.34" width=".88" height="7.32" fill="url(#bp-rede)"/></g>
            <g class="board-bandeiras" stroke="none">${[[1, 1, 1], [104, 1, -1], [1, 67, 1], [104, 67, -1]].map(([x, y, d]) => `<path class="board-bandeira${d < 0 ? " e" : ""}" d="M${x} ${y}l${2.1 * d} ${y < 34 ? 0.55 : -0.55}l${-2.1 * d} ${y < 34 ? 0.55 : -0.55}z"/><circle cx="${x}" cy="${y}" r=".42" fill="#fff"/>`).join("")}</g>
          </svg>
          <svg class="board-arrows" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>${["a", "b"].map((s) => `<marker id="ah-${s}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="var(--c${s})"/></marker>`).join("")}</defs><g></g>
          </svg>
          <canvas class="board-heat" aria-hidden="true"></canvas>
          ${boardTokens(a, "a")}${boardTokens(b, "b")}
          <div class="board-heatcard" role="status" aria-live="polite" hidden></div>
        </div>
        <p class="board-cap"></p>
      </div>
      ${window.COMPARTILHAR ? `<div class="cp-wrap">${COMPARTILHAR.botao("bora", `${a}|${b}`)}</div>` : ""}
      <div class="card bp-xis"><div class="card-h">Escalações <small>titulares de cada formação</small></div><div class="bp-xis-g">${xiList(a)}${xiList(b)}</div></div>
      <div class="grid-2 even bp-leitura">
          <div class="card"><div class="card-h">Leitura tática <small>estimativa a partir das formações e dos números reais</small></div>
            <div class="card-b bp-notes">${an.notes.map(([t, d]) => `<div><b>${t}</b><p>${d}</p></div>`).join("")}</div></div>
          <div class="card"><div class="card-h">Tendência do jogo <small>${an.entreLigas ? "confronto hipotético entre ligas, estimativa" : "modelo simples, não é previsão oficial"}</small></div>
            <div class="card-b">
              <div class="bp-prob"><div style="flex:${an.win};background:${ca}"><b>${pct(an.win)}</b>${A.abbr}</div><div style="flex:${an.draw};background:var(--surface-3)"><b>${pct(an.draw)}</b>Empate</div><div style="flex:${an.loss};background:${cb}"><b>${pct(an.loss)}</b>${B.abbr}</div></div>
              <div class="bp-kpis"><div><small>Gols esperados</small><b>${dec(an.xA, 1)} x ${dec(an.xB, 1)}</b></div><div><small>Posse estimada</small><b>${an.poss}% x ${100 - an.poss}%</b></div></div>
            </div></div>
      </div>`;
  }

  /* ---------- cliques ---------- */
  document.addEventListener("click", (e) => {
    const lu = e.target.closest("[data-lineup]");
    if (lu) {
      const cid = lu.dataset.lineup, chave = lu.dataset.luChave;
      const fb = e.target.closest("[data-lu-form]");
      if (fb) { save(cid, reform(cid, load(cid, chave), fb.dataset.luForm), chave); return rerender(lu); }
      if (e.target.closest("[data-lu-reset]")) { reset(cid, chave); return rerender(lu); }
      if (e.target.closest("[data-lu-unpos]")) { const s = load(cid, chave); delete s.pos; save(cid, s, chave); return rerender(lu); }
      const ft = e.target.closest("[data-lu-filter]");
      if (ft) { ui.filter = ft.dataset.luFilter; return rerender(lu); }
    }
    const board = e.target.closest(".board-card");
    if (board) {
      const [a, b] = board.dataset.board.split("|");
      const ph = e.target.closest("[data-phase]");
      if (ph) { stopSim(); bp.phase = ph.dataset.phase; layoutBoard(board, a, b); }
      if (e.target.closest("[data-board-reset]")) { stopSim(); if (custom[pairOf(board)]) delete custom[pairOf(board)][bp.phase]; saveCustom(); layoutBoard(board, a, b); }
      if (e.target.closest("[data-phase-play]")) {
        if (bp.timer) return stopSim();
        const jogo = !matchMedia("(prefers-reduced-motion: reduce)").matches && window.JOGADAS?.simula?.(board);
        if (jogo) bp.timer = "jogadas";
        else { const seq = ["def", "a", "def", "b"]; let k = 0; bp.timer = setInterval(() => { bp.phase = seq[k++ % seq.length]; layoutBoard(board, a, b); }, 2200); }
        e.target.closest("[data-phase-play]").innerHTML = `${window.GFX.icone("pausa", 12)} Pausar`;
      }
    }
    const bf = e.target.closest("[data-bp-form]");
    if (bf) { const [cid, f] = bf.dataset.bpForm.split("|"); const s = load(cid); if (s.f !== f) save(cid, reform(cid, s, f)); window.dispatchEvent(new Event("hashchange")); }
    if (e.target.closest("[data-bp-swap]")) { const [, , a, b] = location.hash.split("/"); location.hash = `#/bora-pro-jogo/${b || "palmeiras"}/${a || "flamengo"}`; }
  });
  function stopSim() {
    if (bp.timer === "jogadas") window.JOGADAS?.para?.(); else clearInterval(bp.timer);
    bp.timer = null;
    document.querySelectorAll("[data-phase-play]").forEach((x) => { x.innerHTML = `${window.GFX.icone("tocar", 12)} Simular`; });
  }
  /* escolher o clube: o seletor do site (js/escolhe-clube.js) com a Série A e os clubes das outras competições que têm
     escalação (Séries B, C e D, Copa do Brasil, estaduais, Libertadores e Sul-Americana) */
  const COMP_NOME = { "serie-b": "Série B", "serie-c": "Série C", "serie-d": "Série D", "copa-do-brasil": "Copa do Brasil", libertadores: "Libertadores", "sul-americana": "Sul-Americana", paulistao: "Paulistão", carioca: "Carioca", mineiro: "Mineiro", gauchao: "Gauchão" };
  function itensBora() {
    // Série A com o elenco completo; os da Série B entram pelo time do último jogo (súmula), como as outras competições
    const L = window.ESCOLHE_CLUBE.itensSite({ so: (cid) => !!byId[cid] && byId[cid].serie !== "B" });
    for (const [k, t] of Object.entries(window.ESCALACOES_COMP?.times || {})) {
      if (t.clube && byId[t.clube] && byId[t.clube].serie !== "B") continue; // clube da Série A: já entra com o elenco completo
      const c = clubeDe(`e${k}`);
      if (!c) continue;
      L.push({ id: c.id, nome: c.name, sub: `último jogo: ${t.data.split("-").reverse().slice(0, 2).join("/")} x ${t.vs}`, grupo: COMP_NOME[t.comp] || window.MUNDO?.C[t.comp]?.nome || t.comp, escudo: crest(c, 30), busca: `${c.name} ${c.abbr} ${c.city} ${t.nome}` });
    }
    return L;
  }
  document.addEventListener("click", (e) => {
    const bt = e.target.closest("[data-bp-escolhe]");
    if (!bt || !window.ESCOLHE_CLUBE) return;
    const [, , a = "flamengo", b = "palmeiras"] = location.hash.split("/"), lado = bt.dataset.bpEscolhe;
    const abre = () => window.ESCOLHE_CLUBE.abre({
      titulo: lado === "a" ? "Clube mandante" : "Clube visitante", itens: itensBora(), atual: lado === "a" ? a : b, desativado: (id) => id === (lado === "a" ? b : a),
      dica: "Série A com os elencos completos; nas outras competições e nas ligas de fora, o time do último jogo de cada clube (súmula da ESPN). Clubes de ligas diferentes viram um confronto hipotético.",
      aoEscolher: (id) => { location.hash = lado === "a" ? `#/bora-pro-jogo/${id}/${b}` : `#/bora-pro-jogo/${a}/${id}`; },
    });
    // todas as ligas de fora entram no seletor (Flamengo x Real Madrid): o time do último jogo de cada uma vem junto
    const todas = () => Promise.all([window.ESCALACOES_COMP || window.DADOS.carrega("escalacoes-comp").catch(() => null), ...(window.MUNDO?.ids || []).map((l) => window.MUNDO.escalacoes(l).catch(() => false))]);
    if (!window.DADOS) abre();
    else { bt.setAttribute("aria-busy", "true"); todas().finally(() => { bt.removeAttribute("aria-busy"); abre(); }); }
  });

  /* ---------- mapa de calor de quem está sendo arrastado ---------- */
  function showHeat(root, bt) {
    const field = root.querySelector(".board"), cv = field.querySelector(".board-heat"), card = field.querySelector(".board-heatcard");
    if (!cv || !window.HEATMAP) return;
    const [a, b] = root.dataset.board.split("|"), side = bt.dataset.side, cid = side === "a" ? a : b;
    const s = shape(cid)[+bt.dataset.i], c = clubeDe(cid);
    const draw = () => {
      if (!bt.classList.contains("grab")) return;
      const pr = HEATMAP.profile(s.p?.id, s.role);
      HEATMAP.paint(cv, pr.blobs, { flip: side === "b" });
      cv.classList.add("on");
      const { top, base } = HEATMAP.summary(pr);
      card.style.setProperty("--tc", display(c));
      const foto = s.p && HEATMAP.real(s.p.id)?.j.foto;
      card.innerHTML = `<div class="hc-head">${foto ? `<span class="hc-foto" style="--tc:${display(c)}" title="Foto: ${SEG.esc(foto.autor)} · ${SEG.esc(foto.licenca)} · ${foto.privada ? "uso privado" : foto.fonte === "Flickr" ? "Flickr" : "Wikimedia Commons"}"><span class="foto-c">${window.GFX.fotoImg(foto)}</span><i style="background:${display(c)};color:${onColor(display(c))}">${s.p?.n ?? ""}</i></span>` : `<span class="hc-n" style="background:${display(c)};color:${onColor(display(c))}">${s.p?.n ?? "–"}</span>`}<div><b>${s.p ? SEG.esc(s.p.name) : s.role}</b><small>${crest(c, 18)} ${c.abbr} · ${s.role} na escalação</small></div></div>
        <div class="hc-roles">${top}</div><div class="hc-meta">${base}</div>
        <div class="hc-scale" aria-hidden="true"><i></i><span>menos</span><span>mais tempo</span></div>
        <div class="hc-src">${pr.estimado === "lances" ? "Mapa de calor com os lances reais da temporada (cada passe, desarme, cruzamento e finalização com posição no campo; fonte: ESPN)" : "Mapa de calor estimado: posições em que jogou (escalações da ESPN), pesadas pelos minutos"}</div>`;
      // o cartão fica do lado oposto ao calor (no celular, fica em cima do campo)
      const W = pr.blobs.reduce((t, b) => t + b[4], 0) || 1, cx = pr.blobs.reduce((t, b) => t + b[0] * b[4], 0) / W;
      card.classList.toggle("right", (side === "a" ? cx : 100 - cx) < 50);
      card.hidden = false;
      requestAnimationFrame(() => card.classList.add("on"));
    };
    // lances reais do clube (js/jogadores/<clube>.js); enquanto não chegam (ou sem eles), o mapa estimado
    Promise.all([HEATMAP.carregaClube(cid), window.HEATMAPS ? null : HEATMAP.load()]).then(draw);
  }
  function hideHeat(root) {
    const field = root.querySelector(".board");
    field?.querySelector(".board-heat")?.classList.remove("on");
    const card = field?.querySelector(".board-heatcard");
    if (card) { card.classList.remove("on"); clearTimeout(card._h); card._h = setTimeout(() => { if (!card.classList.contains("on")) card.hidden = true; }, 220); }
  }

  /* ---------- prancheta: arrastar jogadores em tempo real ---------- */
  let grab = null;
  document.addEventListener("pointerdown", (e) => {
    const bt = e.target.closest(".board .bt");
    if (!bt || e.button > 0) return;
    const root = bt.closest(".board-card"), field = bt.closest(".board");
    stopSim();
    e.preventDefault();
    bt.setPointerCapture?.(e.pointerId);
    const r = field.getBoundingClientRect();
    // guarda a distância entre o dedo e o ponto do jogador no campo (o jogador não "pula" para baixo do dedo)
    const ax = r.left + (parseFloat(bt.style.left) / 100) * r.width, ay = r.top + (parseFloat(bt.style.top) / 100) * r.height;
    grab = { bt, root, field, r, id: e.pointerId, dx: e.clientX - ax, dy: e.clientY - ay, moved: false };
    bt.classList.add("grab");
    root.classList.add("dragging");
    showHeat(root, bt);
  });
  document.addEventListener("pointermove", (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    const { r, bt, root } = grab;
    const x = Math.max(1.5, Math.min(98.5, ((e.clientX - grab.dx - r.left) / r.width) * 100));
    const y = Math.max(3, Math.min(97, ((e.clientY - grab.dy - r.top) / r.height) * 100));
    bt.style.left = `${x}%`; bt.style.top = `${y}%`;
    grab.moved = true;
    const pair = pairOf(root), k = bt.dataset.side + bt.dataset.i;
    ((custom[pair] ||= {})[bp.phase] ||= {})[k] = [+x.toFixed(1), +y.toFixed(1)];
    // setas e marcações acompanham em tempo real
    if (!grab.raf) grab.raf = requestAnimationFrame(() => { if (!grab) return; grab.raf = 0; const [a, b] = root.dataset.board.split("|"); layoutBoard(root, a, b); });
  });
  const drop = (e) => {
    if (!grab || (e && e.pointerId !== grab.id)) return;
    grab.bt.classList.remove("grab");
    grab.root.classList.remove("dragging");
    hideHeat(grab.root);
    if (grab.moved) { saveCustom(); const [a, b] = grab.root.dataset.board.split("|"); layoutBoard(grab.root, a, b); }
    grab = null;
  };
  document.addEventListener("pointerup", drop);
  document.addEventListener("pointercancel", drop);

  /* chamado depois de renderizar a página */
  function mount(root) {
    const lu = root.querySelector("[data-lineup]");
    // posição de origem de cada jogador (súmulas): carrega e redesenha a escalação com os selos de troca de posição
    if (lu && !window.HEATMAPS && window.HEATMAP?.load) window.HEATMAP.load().then(() => { const el = document.querySelector("[data-lineup]"); if (el) rerender(el); });
    if (lu) requestAnimationFrame(() => {
      const tabs = document.querySelector(".club-tabs");
      const off = (document.querySelector(".header")?.offsetHeight || 64) + (tabs?.offsetHeight || 0) + 8;
      scrollTo({ top: lu.getBoundingClientRect().top + scrollY - off, behavior: "smooth" });
    });
    const board = root.querySelector(".board-card");
    if (board) {
      stopSim();
      // "?fase=a" ou "?fase=b" na URL abre a prancheta já com esse time atacando
      const f = new URLSearchParams(location.search).get("fase");
      bp.phase = ["a", "b"].includes(f) ? f : "def";
      const [a, b] = board.dataset.board.split("|");
      layoutBoard(board, a, b);
      window.HEATMAP?.load();
    }
  }

  window.LINEUP = { builder, pageBora, mount, load, players, FORMS, F, shape, last: (cid) => LAST[cid], contexto, deJogo, fromLastMatch, clubeDe, stopSim,
    escalado: (cid) => (clubeDe(cid) ? { clube: clubeDe(cid), formacao: load(cid).f, onze: shape(cid).map((s) => s.p?.name || ""),
      campo: shape(cid).map((s) => ({ nome: s.p?.name || "", n: s.p?.n, role: s.role, x: s.l, y: (s.dd + s.da) / 2 })) } : null) };
})();
