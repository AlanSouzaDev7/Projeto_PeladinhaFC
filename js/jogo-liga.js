/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura aa6e8409b3 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — a página do jogo das outras competições, igual à da Série A
   Minuto a minuto (js/live.js), estatísticas, escalações com as trocas, pressão, replay e mapa de chutes.
   Tudo sai do resumo da ESPN daquele jogo, lido pelo navegador: com a bola rolando, atualiza sozinho.
   Quem chama é js/copa.js: JOGO_LIGA.cards(...) desenha e JOGO_LIGA.monta(corpo) liga.
   ========================================================================== */
(() => {
  "use strict";
  const esc = (t) => window.SEG.esc(t);
  const clubes = {}; // clube sem página própria: id "e<id da ESPN>" -> nome, sigla e cores (pressão, replay e chutes)
  const acha = (id) => window.PD.byId[id] || clubes[id];
  function idDe(D, t) {
    if (t.clube && window.PD.byId[t.clube]) return t.clube;
    const [a, b] = D.cores?.[t.id] || t.cores || [];
    const base = !D.mundo && (window.CLUBES_ACESSO?.deTime(t) || window.CLUBES_MUNDO?.deTime(t));
    clubes[`e${t.id}`] = { id: `e${t.id}`, name: t.nome, abbr: base?.abbr || t.nome, short: t.abrev || t.nome.slice(0, 3).toUpperCase(), colors: base?.colors || [a || "#4b5563", b || "#ffffff", "#9aa4b2"] };
    return `e${t.id}`;
  }
  const temFonte = (j) => /^\d{4,12}$/.test(String(j.id)); // jogo da ESPN (os da API-Football e da Wikipédia não têm resumo)

  /* { lances, lado }: o que entra na coluna principal e na lateral da página do jogo */
  function cards({ D, j, lg, mapa }) {
    if (!temFonte(j) || !lg) return { lances: "", lado: "" };
    const h = idDe(D, j.casa), a = idDe(D, j.fora), comecou = j.estado !== "pre";
    const kick = j.hora ? Date.parse(`${j.data}T${j.hora}:00-03:00`) : "";
    const m = { id: j.id, espn: j.id, lg, home: h, away: a, status: j.estado === "post" ? "ft" : j.estado === "in" ? "progress" : "pre", hs: j.casa.gols, as: j.fora.gols };
    const voto = (() => { try { return JSON.parse(localStorage.getItem("placar:votos-ligas") || "{}")[j.id] || null; } catch { return null; } })();
    const res = j.estado === "post" ? (j.casa.gols > j.fora.gols ? "1" : j.casa.gols < j.fora.gols ? "2" : "X") : null;
    const cor = (id) => window.GFX.display(acha(id)), opc = [["1", j.casa.nome, cor(h)], ["X", "Empate", "var(--text-3)"], ["2", j.fora.nome, cor(a)]];
    const nota = res ? (voto ? (voto === res ? "Você acertou!" : "Não foi dessa vez") : "Jogo encerrado") : comecou ? (voto ? "Palpite feito antes do jogo" : "Palpites encerrados") : voto ? "Palpite salvo" : "Toque para palpitar";
    // "Quem vai vencer?" igual ao da Série A: o palpite fica no aparelho e conta na voz da torcida (worker/torcida.mjs)
    const palpite = `<div class="card vote" data-jl-palpite="${esc(j.id)}"><div class="card-h">${res ? "Resultado" : "Quem vai vencer?"} <small>${nota}</small></div>
      <div class="card-b vote-opts ${voto || comecou ? "done" : ""}">${opc.map(([k, l, c]) => `<button type="button" class="vote-opt ${voto === k ? "mine" : ""}" data-jl-voto="${k}" ${comecou ? "disabled" : ""} style="--vc:${c}">
        <i class="vote-fill" style="width:${(res ? res === k : voto === k) ? 100 : 0}%"></i><b>${k}</b><span>${esc(l)}</span><em>${voto === k ? "Seu palpite" : res === k ? "Resultado" : ""}</em></button>`).join("")}</div></div>`;
    const torcida = window.TORCIDA?.card({ ...m, kick, hs: j.casa.gols, as: j.fora.gols, status: j.estado === "post" ? "ft" : j.estado === "in" ? "progress" : "ns" }) || "";
    return {
      lances: `<div class="card mam" data-mam="${esc(j.id)}" data-lg="${esc(lg)}" data-h="${esc(h)}" data-a="${esc(a)}" data-nh="${esc(j.casa.nome)}" data-na="${esc(j.fora.nome)}" data-kick="${kick}"><div class="card-h">Minuto a minuto <small class="mam-src">lances: ESPN · narração: Entre Linhas</small></div>
          <div class="mam-top"></div><ul class="mam-list"><li class="mam-empty">Carregando a narração…</li></ul></div>
        ${comecou ? `${window.PRESSAO?.card(m) || ""}${mapa ? `${window.REPLAY?.card(m) || ""}${window.CHUTES?.card(m) || ""}` : ""}` : ""}`,
      lado: `${palpite}${torcida}${comecou ? `<div class="card" data-jl-stats="${esc(j.id)}" data-lg="${esc(lg)}" data-h="${esc(h)}" data-a="${esc(a)}" data-st="${j.estado}"><div class="card-h">Estatísticas do jogo <small>ESPN</small></div><div class="card-b"><p class="tc-txt">Carregando…</p></div></div>` : ""}
        <div class="card" data-jl-times="${esc(j.id)}" data-lg="${esc(lg)}" data-nh="${esc(j.casa.nome)}" data-na="${esc(j.fora.nome)}" data-st="${j.estado}"><div class="card-h">Escalações <small>súmula da ESPN</small></div><div class="card-b"><p class="tc-txt">Carregando…</p></div></div>`,
    };
  }

  async function stats(el) {
    const s = await window.LIVE.jogo(el.dataset.jlStats, el.dataset.lg), corpo = el.querySelector(".card-b");
    if (!s?.stats?.length) { if (!corpo.querySelector(".cd-stats")) corpo.innerHTML = `<p class="tc-txt">A ESPN ainda não publicou as estatísticas deste jogo.</p>`; return; }
    const cor = (id) => window.GFX.display(acha(id)), ch = cor(el.dataset.h), ca0 = cor(el.dataset.a), ca = ca0 === ch ? "var(--accent)" : ca0;
    corpo.innerHTML = `<ul class="cd-stats">${s.stats.map(([rot, h, a, u]) => { const t = h + a || 1; return `<li><span class="cd-v">${h}${u}</span><span class="cd-r">${esc(rot)}<span class="cd-bar${h + a ? "" : " zero"}" style="--ph:${h + a ? Math.round((h / t) * 100) : 50}%;--ch:${ch};--ca:${ca}"><i></i><i></i></span></span><span class="cd-v">${a}${u}</span></li>`; }).join("")}</ul>
      <div class="cd-info">${s.arbitro ? `<span>Árbitro: <b>${esc(s.arbitro)}</b></span>` : ""}${s.publico ? `<span>Público: <b>${(+s.publico).toLocaleString("pt-BR")}</b></span>` : ""}</div>`;
  }

  async function times(el) {
    const corpo = el.querySelector(".card-b");
    let d = null;
    try {
      const r = await fetch(`https://site.web.api.espn.com/apis/site/v2/sports/soccer/${encodeURIComponent(el.dataset.lg)}/summary?event=${encodeURIComponent(el.dataset.jlTimes)}`, { cache: "no-store" });
      if (r.ok) d = await window.SEG.json(r);
    } catch { /* sem rede: fica o que está na tela */ }
    const lado = (q) => (d?.rosters || []).find((r) => r.homeAway === q), H = lado("home"), A = lado("away");
    const onze = (r) => (r?.roster || []).filter((p) => p.starter);
    if (onze(H).length < 11 || onze(A).length < 11) {
      if (!corpo.querySelector(".jl-times")) corpo.innerHTML = `<p class="tc-txt">${el.dataset.st === "pre" ? "As escalações saem cerca de uma hora antes do jogo." : "A fonte não trouxe as escalações deste jogo."}</p>`;
      return;
    }
    const ordem = { G: 0, D: 1, M: 2, F: 3 }, gp = (p) => { const x = String(p.position?.abbreviation || "M").toUpperCase(); return x[0] === "G" ? "G" : /^(CD|CB|LB|RB|D|SW|LWB|RWB)/.test(x) ? "D" : /^(F|CF|ST|LW|RW|S)/.test(x) && x !== "SUB" ? "F" : "M"; };
    const troca = {};
    for (const k of d.keyEvents || []) if (k.type?.type === "substitution" && k.participants?.length > 1) { const [e, s] = k.participants.map((p) => String(p.athlete?.id)), min = k.clock?.displayValue || ""; troca[e] = ["entrou", min]; troca[s] = ["saiu", min]; }
    const linha = (p) => { const t = troca[String(p.athlete?.id)]; return `<li><span class="n">${esc(p.jersey || "–")}</span><b>${esc(p.athlete?.displayName || "")}</b>${t ? `<small class="jl-${t[0]}"><span aria-hidden="true">${GFX.icone(t[0] === "saiu" ? "desce" : "sobe", 12)}</span> <span class="sr-only">${t[0]} aos </span>${esc(t[1])}</small>` : ""}</li>`; };
    const bloco = (r, nome) => `<div><h3>${esc(nome)} <small>${esc(r.formation || "")}</small></h3><ul class="squad-list">${onze(r).sort((x, y) => ordem[gp(x)] - ordem[gp(y)]).map(linha).join("")}</ul>
        <details><summary>Banco</summary><ul class="squad-list">${r.roster.filter((p) => !p.starter).map(linha).join("")}</ul></details></div>`;
    const abertos = [...corpo.querySelectorAll("details")].map((x) => x.open);
    corpo.innerHTML = `<div class="jl-times">${bloco(H, el.dataset.nh)}${bloco(A, el.dataset.na)}</div>`;
    corpo.querySelectorAll("details").forEach((x, i) => { x.open = !!abertos[i]; });
  }

  document.addEventListener("click", (e) => {
    const b = e.target instanceof Element && e.target.closest("[data-jl-voto]");
    if (!b || b.disabled) return;
    const card = b.closest("[data-jl-palpite]"), jogo = card.dataset.jlPalpite, k = b.dataset.jlVoto;
    try { const v = JSON.parse(localStorage.getItem("placar:votos-ligas") || "{}"); v[jogo] = k; localStorage.setItem("placar:votos-ligas", JSON.stringify(v)); } catch { /* sem armazenamento */ }
    card.querySelectorAll("[data-jl-voto]").forEach((x) => { const on = x === b; x.classList.toggle("mine", on); x.querySelector(".vote-fill").style.width = on ? "100%" : "0%"; x.querySelector("em").textContent = on ? "Seu palpite" : ""; });
    card.querySelector(".vote-opts").classList.add("done"); card.querySelector(".card-h small").textContent = "Palpite salvo";
    window.TORCIDA?.votaVencedor(jogo, k);
  });
  function monta(corpo) {
    window.TORCIDA?.mount(corpo);
    window.PRESSAO?.mount(corpo); window.CHUTES?.mount(corpo); window.REPLAY?.mount(corpo);
    for (const [sel, f] of [["[data-jl-stats]", stats], ["[data-jl-times]", times]]) corpo.querySelectorAll(`${sel}:not([data-ok])`).forEach((el) => {
      el.dataset.ok = "1";
      f(el);
      if (el.dataset.st !== "in" && el.dataset.st !== "pre") return;
      const t = setInterval(() => { if (!el.isConnected) return clearInterval(t); if (!document.hidden) f(el); }, 60e3);
    });
  }
  window.JOGO_LIGA = { cards, monta, acha, clubes };
})();
