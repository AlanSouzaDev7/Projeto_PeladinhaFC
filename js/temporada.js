/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 5cf37a1435 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — Brasileirão da próxima temporada (#/brasileirao-2027 e /brasileirao-2027)
     · as 38 rodadas da tabela básica da CBF, com a pausa da Copa Feminina e os estaduais;
     · quem sobe, quem cai e os 20 clubes das Séries A e B;
     · cartão da página inicial entre o fim de uma temporada e o começo da outra.
   Dados: dados/temporadas/2027.json (server/temporada.py). O clube que muda de divisão muda só nesse arquivo.
   ========================================================================== */
(() => {
  "use strict";
  const ANO = 2027, esc = (t) => SEG.esc(t);
  const { byId } = window.PD, { crest } = window.GFX;
  const clube = (id) => byId[id] || window.CLUBES_EXTRA?.[id] || null;
  const link = (id) => (byId[id] ? `#/clube/${id}` : clube(id)?.espn ? `#/copa/serie-b/clube/${clube(id).espn}` : null);
  const dm = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
  const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const dia = (d) => `${SEMANA[new Date(`${d}T12:00:00-03:00`).getUTCDay()]}, ${dm(d)}`;
  const hojeBR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  let rodada = null, dados = null;
  const carrega = () => (dados ? Promise.resolve(dados) : DADOS.carrega(`temporadas/${ANO}`).then((d) => (dados = d?.jogos?.length ? d : null)));

  const lado = (id) => { const c = clube(id); return c ? `${crest(c, 28)}<span>${esc(c.abbr)}</span>` : `<span>${esc(id)}</span>`; };
  // dia e hora só aparecem quando a CBF confirma; antes disso, "a definir"
  // no molde das listas de jogos do site: quando à esquerda, os times empilhados, o placar de cada um à direita
  const time = (id) => { const c = clube(id); return `<span class="cp-t">${c ? crest(c, 24) : ""}<b>${esc(c ? c.name || c.abbr : id)}</b></span>`; };
  const jogo = (j) => `<li class="cp-j cp-j2 tp-jogo ${j.gols ? "post" : "pre"}"><span class="cp-j-q">${j.gols ? "<small>Fim</small>" : j.hora ? `<b>${esc(dm(j.data))}</b><small>${esc(j.hora)}</small>` : "<small>a definir</small>"}</span>
    <span class="cp-j-ts">${time(j.casa)}${time(j.fora)}</span><span class="cp-j-pl"><b>${j.gols ? j.gols[0] : ""}</b><b>${j.gols ? j.gols[1] : ""}</b></span>
    ${j.local ? `<small class="cp-j-l">${esc(window.RESUMO ? RESUMO.nomeEstadio(j.local) : j.local)}</small>` : ""}</li>`;
  const atual = (d) => d.jogos.find((j) => j.estado !== "post")?.rodada || 38;
  function blocoRodada(d) {
    const r = rodada || atual(d), js = d.jogos.filter((j) => j.rodada === r);
    const pausa = js[0].data > d.pausa.ate && d.jogos.some((j) => j.rodada === r - 1 && j.data < d.pausa.de);
    return `<div class="round-nav"><button type="button" data-tp-r="${r - 1}" ${r > 1 ? "" : "disabled"} aria-label="Rodada anterior">‹</button>
        <div aria-live="polite"><b>${r}ª rodada</b><small>a partir de ${dia(js[0].data)}</small></div>
        <button type="button" data-tp-r="${r + 1}" ${r < 38 ? "" : "disabled"} aria-label="Próxima rodada">›</button></div>
      ${pausa ? `<p class="tp-nota">Volta depois da pausa para a ${esc(d.pausa.motivo)}.</p>` : ""}<ul class="cp-jogos tp-lista">${js.map(jogo).join("")}</ul>`;
  }
  const grade = (ids, marca, rot) => `<ul class="tp-clubes">${ids.map((id) => { const c = clube(id), h = link(id); if (!c) return ""; const t = `${crest(c, 34)}<span>${esc(c.abbr)}</span>${marca.includes(id) ? `<em>${rot}</em>` : ""}`; return `<li>${h ? `<a href="${h}">${t}</a>` : t}</li>`; }).join("")}</ul>`;

  function pinta(el, d) {
    el.innerHTML = `<div class="grid-2"><div class="card" data-tp-rodada>${blocoRodada(d)}</div>
      <div><div class="card"><div class="card-h">Datas</div><div class="card-b"><ul class="tp-datas">
          <li><b>${dm(d.inicio)}</b><span>1ª rodada</span></li><li><b>${dm(d.estaduais.de)} a ${dm(d.estaduais.ate)}</b><span>estaduais, dividindo datas com as primeiras rodadas</span></li>
          <li><b>${dm(d.pausa.de)} a ${dm(d.pausa.ate)}</b><span>pausa: ${esc(d.pausa.motivo)}</span></li><li><b>${dm(d.fim)}</b><span>última rodada</span></li></ul></div></div>
        <div class="card"><div class="card-h">Série A ${ANO} <small>20 clubes</small></div><div class="card-b">${grade(d.a, d.sobem, "subiu")}</div></div>
        <div class="card"><div class="card-h">Série B ${ANO} <small>20 clubes</small></div><div class="card-b">${grade(d.b, d.caem, "caiu")}</div></div></div></div>
      <p class="source">Tabela básica: <a href="${esc(SEG.url(d.fonte.url))}" target="_blank" rel="noopener noreferrer">${esc(d.fonte.nome)}</a>, ${d.fonte.data.split("-").reverse().join("/")} · jogos pela ESPN · atualizado em ${esc(d.atualizado)}. Dia, horário e estádio de cada jogo entram sozinhos quando a CBF divulga a tabela detalhada.</p>`;
  }
  const page = () => `<div class="page-head"><div><div class="eyebrow">Próxima temporada</div><h1>Brasileirão ${ANO}</h1><p>As 38 rodadas, as datas e os clubes das Séries A e B.</p></div></div><div data-temporada><div class="card"><div class="empty" style="padding:40px">Carregando a tabela…</div></div></div>`;
  /* página inicial: só entre o fim de um campeonato e a 1ª rodada do seguinte */
  const cartao = () => (window.PD.encerrado() && hojeBR() < `${ANO}-01-29` ? `<div class="card" data-temporada-inicio><div class="card-h">Brasileirão ${ANO}</div><ul class="cp-jogos tp-lista" aria-hidden="true">${'<li class="tp-jogo tp-espera"></li>'.repeat(10)}</ul></div>` : "");
  function mount(view) {
    const el = view.querySelector("[data-temporada]:not([data-ok])"), ini = view.querySelector("[data-temporada-inicio]:not([data-ok])");
    if (el) { el.dataset.ok = "1"; carrega().then((d) => { if (!el.isConnected) return; if (d) pinta(el, d); else el.innerHTML = `<div class="card"><div class="empty" style="padding:40px">A tabela não carregou agora. Tente de novo em instantes.</div></div>`; }); }
    if (ini) {
      ini.dataset.ok = "1";
      carrega().then((d) => {
        if (!d) ini.hidden = true;
        if (!d || !ini.isConnected) return;
        const comecou = hojeBR() >= d.inicio;
        ini.innerHTML = `<div class="card-h">Brasileirão ${ANO} ${comecou ? "começou" : `começa em ${dm(d.inicio)}`} <small><a href="#/brasileirao-${ANO}">tabela completa ›</a></small></div><ul class="cp-jogos tp-lista">${d.jogos.filter((j) => j.rodada === 1).map(jogo).join("")}</ul>`;
      });
    }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tp-r]");
    if (!b || !dados) return;
    rodada = Math.min(38, Math.max(1, +b.dataset.tpR));
    const box = b.closest("[data-tp-rodada]"), seta = b.getAttribute("aria-label");
    box.innerHTML = blocoRodada(dados);
    (box.querySelector(`[aria-label="${seta}"]:not([disabled])`) || box.querySelector("[data-tp-r]:not([disabled])"))?.focus(); // o teclado continua na seta
  });
  window.TEMPORADA = { ANO, page, cartao, mount };
})();
