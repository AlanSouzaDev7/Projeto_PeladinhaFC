/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura a7114ed7fc · Entre Linhas */
/* ==========================================================================
   Entre Linhas — abas da página do clube nas ligas (#/copa/serie-b/clube/<id>/<aba>)
   As mesmas da Série A, tiradas do que a fonte cobre na Série B: jogos, gols e cartões de cada partida (ESPN) e a
   escalação do último jogo (súmula). O que não existe nas fontes (valores, caixa e folha da Janela, mapas de calor e
   números individuais) é dito na própria página. Sem cálculo inventado: tudo sai dos jogos encerrados.
   Quem chama é js/copa.js, que passa as funções de desenho da competição (H).
   ========================================================================== */
(() => {
  "use strict";
  const ABAS = [["geral", "Visão geral"], ["partidas", "Partidas"], ["escalacao", "Escalação"], ["historico", "Histórico"], ["elenco", "Elenco"], ["estatisticas", "Estatísticas"], ["comparar", "Comparar"], ["tabela", "Tabela"]];
  const esc = (t) => window.SEG.esc(t);
  const n1 = (v) => v.toFixed(2).replace(".", ",");
  const s = (n, um, mais) => `${n} ${n === 1 ? um : mais}`;

  /* ---------- contas ---------- */
  const meus = (D, tid) => D.jogos.filter((j) => j.casa.id === tid || j.fora.id === tid);
  const lado = (j, tid) => { const casa = j.casa.id === tid, eu = casa ? j.casa : j.fora, adv = casa ? j.fora : j.casa; return { casa, eu, adv, r: eu.gols > adv.gols ? "V" : eu.gols < adv.gols ? "D" : "E" }; };
  const feitos = (D, tid) => meus(D, tid).filter((j) => j.estado === "post" && j.casa.gols != null && j.fora.gols != null).map((j) => ({ j, ...lado(j, tid) }));
  function soma(l) {
    const q = (r) => l.filter((x) => x.r === r).length, v = q("V"), e = q("E"), gp = l.reduce((t, x) => t + x.eu.gols, 0), gc = l.reduce((t, x) => t + x.adv.gols, 0);
    return { j: l.length, v, e, d: q("D"), gp, gc, pts: v * 3 + e, ap: l.length ? Math.round(((v * 3 + e) / (l.length * 3)) * 100) : 0 };
  }
  const maiorSerie = (l, ok) => { let m = 0, a = 0; for (const x of l) { a = ok(x.r) ? a + 1 : 0; if (a > m) m = a; } return m; };
  const minuto = (m) => +(/^\d+/.exec(String(m || "")) || [0])[0];
  // posição ao fim de cada rodada, só com os jogos daquela rodada para trás
  function posicoes(D, tid) {
    const js = D.jogos.filter((j) => j.rodada && j.estado === "post"), rds = [...new Set(js.map((j) => j.rodada))].sort((a, b) => a - b), T = {};
    for (const t of D.geral) T[t.id] = { id: t.id, nome: t.nome, p: 0, v: 0, sg: 0, gp: 0 };
    return rds.map((rd) => {
      for (const j of js.filter((x) => x.rodada === rd)) for (const [a, b] of [[j.casa, j.fora], [j.fora, j.casa]]) {
        const r = T[a.id]; if (!r) continue;
        r.gp += a.gols; r.sg += a.gols - b.gols; if (a.gols > b.gols) { r.p += 3; r.v++; } else if (a.gols === b.gols) r.p++;
      }
      return [rd, Object.values(T).sort((a, b) => b.p - a.p || b.v - a.v || b.sg - a.sg || b.gp - a.gp || a.nome.localeCompare(b.nome)).findIndex((r) => r.id === tid) + 1];
    });
  }
  function porJogador(D, tid) {
    const P = {};
    for (const j of meus(D, tid)) for (const l of j.lances || []) {
      if (l.time !== tid || l.contra || l.disputa || !(l.atleta || l.nome)) continue;
      const p = (P[l.atleta || l.nome] ||= { nome: l.nome, gol: 0, amarelo: 0, vermelho: 0 });
      p[l.t] = (p[l.t] || 0) + 1;
    }
    return P;
  }
  const serieDeDados = (D, tid) => window.ESCALACOES_COMP?.times?.[tid] || null;
  // ligas de fora: o elenco inteiro (número, nome, posição, idade, país), uma vez por dia da ESPN
  const elencoMundo = (D, tid) => { const l = D.mundo && window.LIGAS_DADOS?.[`elencos-${D.id}`]?.times?.[tid]; return l ? { jogadores: l.map(([n, nome, pos, idade, pais, aid]) => [n, nome, pos, null, aid, idade, pais]) } : null; };

  /* ---------- pedaços de tela ---------- */
  const kpi = (v, l) => `<div class="kpi"><small>${l}</small><b>${v}</b></div>`;
  const vazio = (t) => `<div class="card"><div class="empty" style="padding:34px">${t}</div></div>`;
  const chipR = (x) => `<i class="fm-res ${x.r}" title="${esc(`${x.j.data.slice(8, 10)}/${x.j.data.slice(5, 7)} · ${x.adv.nome} · ${x.j.casa.gols} a ${x.j.fora.gols}`)}">${x.r}</i>`;
  const artilheiros = (D, r) => D.artilharia.filter((a) => a.time === r.id || a.timeNome === r.nome);
  const gols = (D, r, n) => Object.values(porJogador(D, r.id)).filter((p) => p.gol).sort((a, b) => b.gol - a.gol || a.nome.localeCompare(b.nome)).slice(0, n);
  const listaGols = (l) => (l.length ? `<ul class="squad-list">${l.map((p, i) => `<li><span class="n">${i + 1}º</span><div style="flex:1"><b>${esc(p.nome)}</b></div><b class="goals">${p.gol}</b></li>`).join("")}</ul>` : `<div class="empty" style="padding:22px">Sem gols do clube nesta competição.</div>`);

  const T = {
    geral(H, id, D, r) {
      const f = feitos(D, r.id), t = soma(f), ult = f.slice(-5), prox = meus(D, r.id).filter((j) => j.estado !== "post").slice(0, 5);
      return `<div class="kpis">${kpi(`${r.pos ?? "—"}º`, "Posição")}${kpi(t.pts, "Pontos")}${kpi(`${t.ap}%`, "Aproveitamento")}${kpi(`${t.v}-${t.e}-${t.d}`, "V-E-D")}${kpi(`${t.gp}:${t.gc}`, "Gols pró : contra")}${kpi(`${r.ca ?? 0} · ${r.cv ?? 0}`, "Amarelos · vermelhos")}</div>
        <div class="grid-2 cp-grid"><div><div class="card"><div class="card-h">${prox.length ? "Próximos jogos" : "Últimos jogos"} ${ult.length ? `<span class="cc-forma">${ult.map(chipR).join("")}</span>` : ""}</div>${H.listaPorData(id, prox.length ? prox : f.slice(-5).reverse().map((x) => x.j))}</div></div>
          <div><div class="card"><div class="card-h">Artilheiros do clube</div>${listaGols(gols(D, r, 5))}</div></div></div>
        <div class="source">Números da ${esc(D.nome)} de ${esc(D.temporada)} (${H.fonteDe(D)}).${D.mundo ? "" : " A janela de transferências, os mapas de calor e os números individuais existem só para os clubes com elenco completo no site: na Série B, as fontes gratuitas não trazem caixa, folha nem lances com posição."}</div>`;
    },
    partidas(H, id, D, r) {
      const js = meus(D, r.id), f = feitos(D, r.id), c = soma(f.filter((x) => x.casa)), o = soma(f.filter((x) => !x.casa));
      return `<div class="kpis">${kpi(`${c.v}-${c.e}-${c.d}`, "Em casa (V-E-D)")}${kpi(`${c.ap}%`, "Aproveitamento em casa")}${kpi(`${o.v}-${o.e}-${o.d}`, "Fora (V-E-D)")}${kpi(`${o.ap}%`, "Aproveitamento fora")}</div>
        <div class="card"><div class="card-h">Jogos na competição <small>${js.length}</small></div>${H.listaPorData(id, js.filter((j) => j.estado !== "post").concat(js.filter((j) => j.estado === "post").reverse()))}</div>`;
    },
    escalacao(H, id, D, r, sub, est) {
      const t = serieDeDados(D, r.id), L = t && window.LINEUP?.escalado?.(`e${r.id}`);
      if (!L) return vazio(est.falhou || (window.ESCALACOES_COMP && window.LINEUP) ? "A súmula do último jogo deste clube não trouxe a escalação." : "Carregando a escalação do último jogo…");
      // do gol (92% da altura) ao ataque (10%): a profundidade média de cada função na formação
      const ys = L.campo.map((p) => p.y), lo = Math.min(...ys), hi = Math.max(...ys), alt = (y) => 90 - ((y - lo) / (hi - lo || 1)) * 80;
      const banco = (t.bench || []).map((x) => (t.jogadores || []).find((j) => String(j[4]) === String(x))).filter(Boolean);
      return `<div class="grid-2 cp-grid"><div class="card"><div class="card-h">Último jogo: ${esc(L.formacao)} <small>x ${esc(t.vs || "")}${t.data ? ` · ${H.dm(t.data)}` : ""}</small></div>
          <div class="cl-campo" role="img" aria-label="Escalação ${esc(L.formacao)}: ${esc(L.onze.filter(Boolean).join(", "))}"><svg viewBox="0 0 68 105" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="rgba(255,255,255,.45)" stroke-width=".4"><rect x="1" y="1" width="66" height="103"/><path d="M1 52.5h66"/><circle cx="34" cy="52.5" r="9.15"/><rect x="13.85" y="1" width="40.3" height="16.5"/><rect x="13.85" y="87.5" width="40.3" height="16.5"/><rect x="24.85" y="1" width="18.3" height="5.5"/><rect x="24.85" y="98.5" width="18.3" height="5.5"/></g></svg>
            ${L.campo.map((p) => `<span style="left:${p.x}%;top:${alt(p.y).toFixed(1)}%"><i>${p.n ?? ""}</i><b>${esc(p.nome.split(" ").pop() || "?")}</b></span>`).join("")}</div></div>
        <div><div class="card"><div class="card-h">Titulares</div><ul class="squad-list">${L.campo.map((p) => `<li><span class="n">${p.n ?? "–"}</span><b>${esc(p.nome || "—")}</b><span class="p">${esc(p.role)}</span></li>`).join("")}</ul></div>
          ${banco.length ? `<div class="card"><div class="card-h">Banco</div><ul class="squad-list">${banco.map((j) => `<li><span class="n">${j[0] ?? "–"}</span><b>${esc(j[1])}</b></li>`).join("")}</ul></div>` : ""}</div></div>
        <div class="source">Súmula da ESPN. Para montar o seu time e simular o confronto, use o <a href="#/copa/${id}/bora" style="color:var(--ink)">Bora pro jogo</a>.</div>`;
    },
    historico(H, id, D, r) {
      const f = feitos(D, r.id);
      if (!f.length) return vazio("O clube ainda não jogou nesta temporada.");
      const saldo = (x) => x.eu.gols - x.adv.gols, melhor = [...f].filter((x) => saldo(x) > 0).sort((a, b) => saldo(b) - saldo(a) || b.eu.gols - a.eu.gols)[0], pior = [...f].filter((x) => saldo(x) < 0).sort((a, b) => saldo(a) - saldo(b) || b.adv.gols - a.adv.gols)[0];
      const adv = {};
      for (const x of f) (adv[x.adv.id] ||= { t: x.adv, l: [] }).l.push(x);
      const linhas = Object.values(adv).map((a) => ({ ...a, s: soma(a.l) })).sort((a, b) => b.s.pts - a.s.pts || (b.s.gp - b.s.gc) - (a.s.gp - a.s.gc) || a.t.nome.localeCompare(b.t.nome));
      const jogo = (t, x) => `<div class="card"><div class="card-h">${t}</div>${x ? `<ul class="cp-jogos">${H.linhaJogo(id, x.j, { data: true })}</ul>` : `<div class="empty" style="padding:20px">Nenhuma.</div>`}</div>`;
      return `<div class="kpis">${kpi(s(maiorSerie(f, (q) => q !== "D"), "jogo", "jogos"), "Maior série sem perder")}${kpi(s(maiorSerie(f, (q) => q === "V"), "vitória", "vitórias"), "Maior série de vitórias")}${kpi(s(maiorSerie(f, (q) => q !== "V"), "jogo", "jogos"), "Maior jejum de vitórias")}${kpi(f.filter((x) => !x.adv.gols).length, "Jogos sem sofrer gol")}</div>
        <div class="grid-2 cp-grid">${jogo("Maior vitória", melhor)}${jogo("Maior derrota", pior)}</div>
        <div class="card"><div class="card-h">Contra cada adversário <small>${linhas.length}</small></div><table class="table cp-tab"><thead><tr><th>Adversário</th><th>J</th><th>V</th><th>E</th><th>D</th><th>Gols</th></tr></thead><tbody>${linhas.map((l) => `<tr><td class="club"><a href="${H.linkT(id, l.t)}">${H.escudo(l.t, 26)}<span class="nm-l">${H.nomeT(l.t)}</span></a></td><td>${l.s.j}</td><td>${l.s.v}</td><td>${l.s.e}</td><td>${l.s.d}</td><td>${l.s.gp}:${l.s.gc}</td></tr>`).join("")}</tbody></table></div>
        <div class="source">Só os jogos da ${esc(D.nome)} de ${esc(D.temporada)}.</div>`;
    },
    elenco(H, id, D, r, sub, est) {
      const t = D.mundo ? elencoMundo(D, r.id) : serieDeDados(D, r.id), P = porJogador(D, r.id);
      if (!t) return vazio(est.falhou || (D.mundo ? window.LIGAS_DADOS?.[`elencos-${D.id}`] : window.ESCALACOES_COMP) ? "A fonte não trouxe o elenco deste clube." : "Carregando o elenco…");
      const grupo = { G: "Goleiros", D: "Defensores", M: "Meio-campistas", F: "Atacantes" }, usados = new Set();
      const blocos = Object.entries(grupo).map(([p, nome]) => {
        const l = (t.jogadores || []).filter((j) => (grupo[j[2]] ? j[2] : "M") === p);
        l.forEach((j) => usados.add(String(j[4])));
        return l.length ? `<div class="card"><div class="card-h">${nome} <small>${l.length}</small></div><ul class="squad-list">${l.map((j) => { const x = P[j[4]] || {}; return `<li><span class="n">${j[0] ?? "–"}</span><div style="flex:1"><b>${esc(j[1])}</b>${j[5] ? `<small class="sl-sub">${j[5]} anos${j[6] ? ` · ${esc(j[6])}` : ""}</small>` : ""}${x.amarelo || x.vermelho ? `<small class="sl-sub">${[x.amarelo && s(x.amarelo, "amarelo", "amarelos"), x.vermelho && s(x.vermelho, "vermelho", "vermelhos")].filter(Boolean).join(" · ")}</small>` : ""}</div>${x.gol ? `<span class="p">${s(x.gol, "gol", "gols")}</span>` : ""}</li>`; }).join("")}</ul></div>` : "";
      });
      const outros = Object.entries(P).filter(([k, p]) => !usados.has(k) && p.gol).sort((a, b) => b[1].gol - a[1].gol);
      return `<div class="cl-elenco">${blocos.join("")}${outros.length ? `<div class="card"><div class="card-h">Também marcaram na campanha</div><ul class="squad-list">${outros.map(([, p]) => `<li><div style="flex:1"><b>${esc(p.nome)}</b></div><span class="p">${s(p.gol, "gol", "gols")}</span></li>`).join("")}</ul></div>` : ""}</div>
        <div class="source">${D.mundo ? "Elenco da ESPN, atualizado uma vez por dia" : "Relacionados para o último jogo"}${t.data ? ` (${H.dm(t.data)}, x ${esc(t.vs || "")})` : ""}${D.mundo ? "" : ", pela súmula da ESPN"}. Gols e cartões: ${esc(D.nome)} de ${esc(D.temporada)}.</div>`;
    },
    estatisticas(H, id, D, r) {
      const f = feitos(D, r.id);
      if (!f.length) return vazio("O clube ainda não jogou nesta temporada.");
      const t = soma(f), fx = Array.from({ length: 6 }, () => [0, 0]);
      for (const x of f) for (const l of x.j.lances || []) if (l.t === "gol" && !l.disputa) fx[Math.min(5, Math.max(0, Math.ceil(minuto(l.min) / 15) - 1))][l.time === r.id ? 0 : 1]++;
      const mx = Math.max(1, ...fx.flat()), pos = posicoes(D, r.id), nT = D.geral.length || 20;
      const X = (i) => 4 + (i / Math.max(1, pos.length - 1)) * 92, Y = (p) => 6 + ((p - 1) / Math.max(1, nT - 1)) * 48;
      const ambos = f.filter((x) => x.eu.gols && x.adv.gols).length, mais = f.filter((x) => x.eu.gols + x.adv.gols > 2).length, pc = (q) => `${Math.round((q / f.length) * 100)}%`;
      return `<div class="kpis">${kpi(n1(t.gp / t.j), "Gols por jogo")}${kpi(n1(t.gc / t.j), "Sofridos por jogo")}${kpi(pc(f.filter((x) => !x.eu.gols).length), "Jogos sem marcar")}${kpi(pc(ambos), "Os dois marcaram")}${kpi(pc(mais), "Três gols ou mais")}</div>
        ${pos.length > 2 ? `<div class="card"><div class="card-h">Posição a cada rodada <small>melhor ${Math.min(...pos.map((p) => p[1]))}º · pior ${Math.max(...pos.map((p) => p[1]))}º</small></div>
          <div class="cl-pos"><svg viewBox="0 0 100 60" preserveAspectRatio="none" role="img" aria-label="Posição por rodada: começou em ${pos[0][1]}º e está em ${pos.at(-1)[1]}º">${(D.zonas || []).map(([a, b, tipo]) => `<rect x="4" width="92" y="${Y(a) - 1.2}" height="${Y(b) - Y(a) + 2.4}" class="${["queda", "rel", "risco"].includes(tipo) ? "z-q" : "z-a"}"/>`).join("")}<polyline points="${pos.map(([, p], i) => `${X(i).toFixed(2)},${Y(p).toFixed(2)}`).join(" ")}"/></svg><span>1ª rodada</span><span>${pos.at(-1)[0]}ª</span></div>
          <div class="source">Calculada com os jogos de cada rodada; jogo adiado entra na rodada dele. ${D.mundo ? "Verde: vagas em copas ou acesso." : "Verde: acesso."} Vermelho: rebaixamento.</div></div>` : ""}
        <div class="card"><div class="card-h">Quando marca e sofre <small>gols por faixa de 15 minutos</small></div><ul class="jg-cmp-l cl-faixas">${fx.map(([a, b], i) => `<li><b>${a}</b><span class="jg-cl"><span>${i * 15 + 1}–${i === 5 ? "90+" : (i + 1) * 15}</span><span class="jg-cb"><i style="--p:${(a / mx) * 100}%;--c:var(--win)"></i><i style="--p:${(b / mx) * 100}%;--c:var(--cl-ruim)"></i></span></span><b>${b}</b></li>`).join("")}</ul><div class="source">À esquerda, gols feitos; à direita, sofridos.</div></div>
        <div class="card"><div class="card-h">Artilheiros do clube</div>${listaGols(gols(D, r, 10))}</div>`;
    },
    comparar(H, id, D, r, outro) {
      const L = D.geral.filter((x) => x.id !== r.id), o = L.find((x) => x.id === outro) || L.find((x) => x.pos === (r.pos || 1) + 1) || L[0];
      if (!o) return vazio("Sem outro clube para comparar.");
      const A = soma(feitos(D, r.id)), B = soma(feitos(D, o.id)), entre = meus(D, r.id).filter((j) => j.casa.id === o.id || j.fora.id === o.id), casaA = soma(feitos(D, r.id).filter((x) => x.casa)), casaB = soma(feitos(D, o.id).filter((x) => x.casa)), foraA = soma(feitos(D, r.id).filter((x) => !x.casa)), foraB = soma(feitos(D, o.id).filter((x) => !x.casa));
      const V = [["Posição", r.pos, o.pos, 0, "º"], ["Pontos", A.pts, B.pts, 1], ["Aproveitamento", A.ap, B.ap, 1, "%"], ["Vitórias", A.v, B.v, 1], ["Empates", A.e, B.e, null], ["Derrotas", A.d, B.d, 0], ["Gols marcados", A.gp, B.gp, 1], ["Gols sofridos", A.gc, B.gc, 0], ["Aproveitamento em casa", casaA.ap, casaB.ap, 1, "%"], ["Aproveitamento fora", foraA.ap, foraB.ap, 1, "%"], ["Cartões amarelos", r.ca || 0, o.ca || 0, 0], ["Cartões vermelhos", r.cv || 0, o.cv || 0, 0]];
      const li = ([l, a, b, maior, u = ""]) => { const m = Math.max(Math.abs(a), Math.abs(b)) || 1, g = maior == null || a === b ? "" : (maior ? a > b : a < b) ? "m-a" : "m-b"; return `<li class="${g}"><b>${a}${u}</b><span class="jg-cl"><span>${l}</span><span class="jg-cb"><i style="--p:${(a / m) * 100}%;--c:var(--accent)"></i><i style="--p:${(b / m) * 100}%;--c:var(--text-3)"></i></span></span><b>${b}${u}</b></li>`; };
      const cab = (t) => `<a class="cc-t" href="${H.linkT(id, t)}">${H.escudo(t, 64)}<b>${H.nomeT(t)}</b><small>${t.pos}º · ${t.p} pts</small></a>`;
      return `<div class="card"><div class="card-h">Comparar com <small>outro clube da ${esc(D.nome)}</small></div><div class="cc-esc">${L.map((x) => `<a href="${H.linkT(id, r)}/comparar-${encodeURIComponent(x.id)}" data-cl-aba="comparar-${esc(x.id)}" class="${x.id === o.id ? "on" : ""}">${H.escudo(x, 24)}${H.nomeT(x)}</a>`).join("")}</div></div>
        <div class="grid-2 cp-grid"><div class="card"><div class="cc-top">${cab(r)}<span class="jg-vs">×</span>${cab(o)}</div><ul class="jg-cmp-l">${V.map(li).join("")}</ul><div class="source">Em verde, o melhor número de cada linha.</div></div>
          <div class="card"><div class="card-h">Jogos entre os dois</div>${H.listaPorData(id, entre, "Os dois não se enfrentam nesta competição.")}</div></div>`;
    },
    tabela(H, id, D, r) {
      return `<div class="card cl-tab" data-eu="${esc(r.id)}"><div class="card-h">Classificação <small>${esc(D.nome)} ${esc(D.temporada)}</small></div>${H.tabela(id, D.grupos[0]?.linhas?.length ? D.grupos[0].linhas : D.geral, H.zonaLiga(D)).replace(new RegExp(`<tr (style="[^"]*")>(?=(?:(?!</tr>)[^])*?/clube/${r.id}")`), '<tr class="eu" $1>')}${H.legendaLiga(D)}</div>`;
    },
  };

  // liga que ganhar a Janela ganha a aba do Mercado da torcida junto (mesma regra da Série A, em js/mercado-torcida.js)
  const daTorcida = (r) => (r.clube && window.MERCADO_TORCIDA?.temAba(r.clube) ? `<a class="tab" href="#/clube/${esc(r.clube)}/torcida">Mercado da torcida</a>` : "");
  const qual = (sub) => { const k = String(sub || "").split("-")[0]; return T[k] ? k : "geral"; };
  function abas(H, id, r, sub) {
    const on = qual(sub);
    return `<div class="club-tabs cl-abas"><div class="tabs" role="navigation" aria-label="Seções do clube">${ABAS.map(([k, l]) => `<a class="tab ${k === on ? "on" : ""}" href="${H.linkT(id, r)}${k === "geral" ? "" : `/${k}`}" data-cl-aba="${k}"${k === on ? ' aria-current="page"' : ""}>${l}</a>`).join("")}${daTorcida(r)}</div></div>`;
  }
  const corpo = (H, id, D, r, sub, est = {}) => T[qual(sub)](H, id, D, r, String(sub || "").replace(/^comparar-?/, ""), est);
  const precisa = (sub) => (qual(sub) === "escalacao" ? "campo" : qual(sub) === "elenco" ? "elenco" : "");

  window.CLUBE_LIGA = { abas, corpo, precisa, ABAS, _: { feitos, soma, posicoes, maiorSerie, porJogador, artilheiros } };
})();
