/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura ec74469ab5 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — Mercado da torcida (servidor: worker/mercado-torcida.mjs)
     · aba "Mercado da torcida" da página de cada clube: #/clube/<clube>/torcida (endereço próprio: /janela/<clube>)
     · ranking geral de todos os clubes: #/janela
   Regra para qualquer liga: clube que tem Janela tem a aba (temAba). Liga nova que entrar em PD.TODOS a recebe sozinha;
   o servidor precisa conhecer o clube (tests/mercado-torcida.mjs cobra isso).
   Os reforços e as saídas mais escolhidos nos elencos que a torcida monta na Janela e compartilha.
   O servidor só conhece códigos; o nome, o valor e o time de cada jogador saem dos arquivos do site
   (dados/mercado/emprestimos/g-xx.json, um pedaço pequeno por jogador). Código desconhecido não aparece.
   Envio (envia): só do site publicado, quando a pessoa compartilha ou baixa o elenco, uma vez por elenco diferente.
   ========================================================================== */
(() => {
  "use strict";
  const API = ((window.PLACAR_CONFIG && window.PLACAR_CONFIG.api) || "").replace(/\/+$/, "");
  const MINIMO = 5; // com menos elencos que isso a porcentagem não diz nada
  const esc = (t) => window.SEG.esc(t);
  const { TODOS, byId } = window.PD, { crest } = window.GFX;
  const plural = (n, um, mais) => `${n.toLocaleString("pt-BR")} ${n === 1 ? um : mais}`;

  /* ---------- envio ---------- */
  const publicado = () => !!window.APP_NATIVO || location.hostname === "entrelinhasfc.pages.dev"; // prévia e testes não entram na conta
  function aparelho() {
    try {
      let d = localStorage.getItem("cazestats:dispositivo"); // o mesmo código aleatório da voz da torcida (js/torcida.js)
      if (!/^[\w-]{16,64}$/.test(d || "")) { d = [...crypto.getRandomValues(new Uint8Array(18))].map((b) => b.toString(16).padStart(2, "0")).join(""); localStorage.setItem("cazestats:dispositivo", d); }
      return d;
    } catch { return null; }
  }
  const ids = (l) => [...new Set(l.map((j) => String(j.id)).filter((x) => /^(tm-)?\d{1,10}$/.test(x)))];
  function pacote(clube, e, k) {
    const chegadas = ids(k.chegadas).slice(0, 30), saidas = ids(k.saidas).slice(0, 60);
    return chegadas.length + saidas.length ? { clube, modo: e.modo === "manager" ? "manager" : "real", formacao: e.form, chegadas, saidas } : null;
  }
  let ultimo = "";
  function envia(clube, e, k) {
    const p = API && publicado() ? pacote(clube, e, k) : null, dispositivo = p && aparelho();
    if (!dispositivo || JSON.stringify(p) === ultimo) return;
    ultimo = JSON.stringify(p);
    fetch(`${API}/janela/elenco`, { method: "POST", body: JSON.stringify({ ...p, dispositivo }), keepalive: true }).catch(() => { ultimo = ""; });
  }

  /* ---------- leitura ---------- */
  const pedaco = (id) => { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return (h % 64).toString(16).padStart(2, "0"); }; // igual a scripts/emprestimos-dados.mjs
  const pedacos = {};
  const carregaPedaco = (k) => (pedacos[k] ||= fetch(`dados/mercado/emprestimos/g-${k}.json`).then((r) => (r.ok ? window.SEG.json(r) : {})).catch(() => ({})));
  async function nomes(lista) {
    const out = {};
    await Promise.all([...new Set(lista.map((x) => x.id))].map(async (id) => { const g = await carregaPedaco(pedaco(id)); if (Object.hasOwn(g, id)) out[id] = g[id]; }));
    return out;
  }

  /* ---------- telas ---------- */
  const eur = (v) => (v >= 1e6 ? `€ ${(v / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi` : `€ ${Math.round(v / 1e3)} mil`);
  const temAba = (id) => TODOS.some((c) => c.id === id) || !!byId[id]?.liga; // quem tem página própria tem Janela (os clubes das ligas de fora também)
  const CARREGANDO = `<div class="card"><div class="empty" style="padding:40px">Carregando os elencos da torcida…</div></div>`;
  const REGRA = `<div class="source">Cada aparelho conta uma vez por clube, e vale o último elenco compartilhado. Não é pesquisa: participa quem quer. <a href="#/privacidade" style="color:var(--ink)">O que fica guardado</a></div>`;
  /* aba do clube */
  function aba(id) {
    const c = byId[id], do_ = id === "chapecoense" ? "da" : "do";
    return `<div class="card mt-topo"><div><h2>Os reforços que a torcida ${do_} ${esc(c.abbr)} quer</h2><p>O que mais aparece nos elencos que os torcedores montam na Janela e compartilham.</p></div>
        <p class="mt-acoes"><a class="cp-dlg-b" href="#/clube/${id}/mercado">Montar o meu ${esc(c.abbr)}</a><a class="cp-dlg-b sec" href="#/janela">Ranking de todos os clubes</a></p></div>
      <div data-mercado-torcida="${esc(id)}">${CARREGANDO}</div>${REGRA}`;
  }
  /* ranking geral */
  function page() {
    return `<div class="page-head"><div><div class="eyebrow">Mercado da torcida</div><h1>Os reforços que a torcida quer</h1>
        <p>O que mais aparece nos elencos que os torcedores montam na Janela e compartilham. Escolha um clube para ver o dele.</p></div></div>
      <div class="card"><div class="cc-esc mt-clubes">${TODOS.map((x) => `<a href="#/clube/${x.id}/torcida">${crest(x, 24)}${esc(x.abbr)}</a>`).join("")}</div></div>
      <div data-mercado-torcida="">${CARREGANDO}</div>${REGRA}`;
  }
  function lista(titulo, l, N, total, geral, chega) {
    const vale = l.filter((x) => N[x.id]), mx = Math.max(1, ...vale.map((x) => x.n));
    return `<div class="card"><div class="card-h">${titulo}</div>${vale.length ? `<ul class="squad-list mt-lista">${vale.slice(0, 15).map((x, i) => {
      const [nome, valor, idade, time] = N[x.id], c = geral ? byId[x.clube] : null, t = geral ? total[x.clube] : total, info = [c && chega ? `para ${c.id === "chapecoense" ? "a" : "o"} ${c.abbr}` : "", chega ? (time ? `hoje: ${time}` : "sem clube") : c ? `do ${c.abbr}`.replace("do Chape", "da Chape") : "", idade ? `${idade} anos` : "", valor ? eur(valor) : ""].filter(Boolean).join(" · ");
      return `<li><span class="n">${i + 1}º</span>${c ? crest(c, 28) : ""}<div style="flex:1;min-width:0"><b>${esc(nome)}</b><small class="sl-sub">${esc(info)}</small><div class="bar" style="height:5px;margin-top:5px"><i style="width:100%;transform:scaleX(${(x.n / mx).toFixed(3)});transform-origin:left;background:var(--accent)"></i></div></div><span class="mt-n"><b>${t >= MINIMO ? `${Math.round((x.n / t) * 100)}%` : x.n}</b><small>${plural(x.n, "elenco", "elencos")}</small></span></li>`;
    }).join("")}</ul>` : `<div class="empty" style="padding:24px">Ninguém por enquanto.</div>`}</div>`;
  }
  async function pinta(el) {
    const id = el.dataset.mercadoTorcida;
    let r = null;
    try { const x = await fetch(`${API}/janela${id ? `/${id}` : ""}`); if (x.ok) r = await window.SEG.json(x); } catch { /* sem rede */ }
    if (!el.isConnected) return;
    if (!r) { el.innerHTML = `<div class="card"><div class="empty" style="padding:40px">Não deu para carregar agora. Tente de novo em instantes.</div></div>`; return; }
    if (!r.total) { el.innerHTML = `<div class="card"><div class="empty" style="padding:40px"><b>${id ? `Ninguém compartilhou um elenco ${id === "chapecoense" ? "da" : "do"} ${esc(byId[id].abbr)} ainda.` : "Ninguém compartilhou um elenco ainda."}</b><br>Monte o seu na Janela, compartilhe e comece o ranking.</div></div>`; return; }
    const N = await nomes([...r.chegadas, ...r.saidas]);
    if (!el.isConnected) return;
    const total = id ? r.total : Object.fromEntries((r.clubes || []).map((x) => [x.clube, x.n]));
    const kpi = (v, l) => `<div class="kpi"><small>${l}</small><b>${v}</b></div>`;
    const f = r.formacoes?.[0], topo = r.clubes?.[0];
    el.innerHTML = `<div class="kpis">${kpi(r.total.toLocaleString("pt-BR"), r.total === 1 ? "Elenco compartilhado" : "Elencos compartilhados")}${f ? kpi(esc(f.f), "Formação mais usada") : ""}${id && r.total >= MINIMO ? kpi(`${Math.round((r.modos.real / r.total) * 100)}%`, "No modo real") : ""}${topo && byId[topo.clube] ? kpi(esc(byId[topo.clube].abbr), "Clube mais montado") : ""}</div>
      ${r.total < MINIMO ? `<p class="source">Ainda são poucos elencos: as porcentagens aparecem a partir de ${MINIMO}.</p>` : ""}
      <div class="grid-2 even">${lista("Quem a torcida contrata", r.chegadas, N, total, !id, true)}${lista("Quem a torcida libera", r.saidas, N, total, !id, false)}</div>
      ${!id && r.clubes.length ? `<div class="card"><div class="card-h">Elencos por clube</div><div class="cc-esc" style="padding:14px 16px">${r.clubes.filter((x) => byId[x.clube]).map((x) => `<a href="#/clube/${x.clube}/torcida">${crest(byId[x.clube], 24)}${esc(byId[x.clube].abbr)} <small>${x.n}</small></a>`).join("")}</div></div>` : ""}`;
  }
  const mount = (root) => {
    root.querySelectorAll("[data-mercado-torcida]").forEach((el) => { if (!el.__mt) { el.__mt = 1; pinta(el); } });
  };
  window.MERCADO_TORCIDA = { page, aba, temAba, mount, envia, _pacote: pacote, _pedaco: pedaco };
})();
