/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 7a1a4a148b · Entre Linhas */
/* ==========================================================================
   Entre Linhas — mesa de empréstimos da janela de transferências (conversa com o clube dono do jogador)
   Quem decide é a API (worker/emprestimo.mjs): esta tela só mostra a conversa e manda cada proposta.
     EMPRESTIMO.abre({ cid, tipo: "novo" | "renovacao", jogador: { id, nome, valor, origem, logo }, cores, caixa, aoFechar })
     EMPRESTIMO.confirma({ jogador, cores, caixa, aoFechar }): compra direta pelo valor de mercado, com a conta do caixa
   caixa = quanto o clube ainda pode gastar (null no modo manager): proposta acima disso não sai da tela, e a API confere também
   aoFechar(resposta) é chamado só quando o negócio fecha (resposta.acordo); fechar a janela no meio não muda nada.
   ========================================================================== */
(() => {
  const esc = (t) => window.SEG.esc(t);
  const base = () => ((window.PLACAR_CONFIG && window.PLACAR_CONFIG.api) || "").replace(/\/+$/, "");
  const eur = (v) => (v >= 1e6 ? `€ ${(v / 1e6).toFixed(2).replace(/\.?0+$/, "").replace(".", ",")} mi` : `€ ${Math.round(v / 1e3)} mil`);
  const arred = (v) => (v >= 1e6 ? Math.round(v / 5e4) * 5e4 : Math.round(v / 1e4) * 1e4);

  async function pede(corpo) {
    const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 12000);
    try {
      const r = await fetch(`${base()}/emprestimo/negociar`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corpo), signal: ctrl.signal });
      const d = await window.SEG.json(r).catch(() => null);
      if (!d) return { erro: "A mesa de negociação não respondeu. Tente de novo em instantes." };
      return r.ok ? d : { erro: d.erro || "Não foi possível negociar agora." };
    } catch { return { erro: "Sem conexão com a mesa de negociação. Confira a internet e tente de novo." }; }
    finally { clearTimeout(t); }
  }

  const sem = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  // dono da Série A: o escudo oficial guardado no site; de fora, o da ESPN (ou o desenhado com as iniciais)
  function escudoDe(dono, logo) {
    const c = Object.values(window.PD?.byId || {}).find((x) => [x.name, x.abbr].some((n) => sem(n) === sem(dono)));
    return c ? window.GFX.crest(c, 34) : window.GFX.crestOutro(dono, logo || null, 34);
  }

  /* compra direta: preço, o que há no caixa e o que sobra. Sem dinheiro, não há botão de confirmar */
  function confirma({ jogador, cores = [], caixa = null, aoFechar }) {
    document.querySelector(".emp-mesa")?.remove();
    const preco = jogador.valor || 0, falta = caixa != null && preco > caixa, dono = jogador.origem || "clube dono";
    const dlg = document.createElement("dialog");
    dlg.className = "emp-mesa emp-conf";
    dlg.style.setProperty("--c1", cores[0] || "var(--accent)");
    dlg.setAttribute("aria-label", `Comprar ${jogador.nome}`);
    const linha = (t, v, cls = "") => `<div class="${cls}"><dt>${t}</dt><dd>${v}</dd></div>`;
    dlg.innerHTML = `<div class="emp-topo">${escudoDe(dono, jogador.logo)}<div><b>Comprar ${esc(jogador.nome)}</b><small>Do ${esc(dono)}, em definitivo, pelo valor de mercado</small></div>
        <button type="button" class="emp-x" data-emp-fechar aria-label="Fechar">×</button></div>
      <dl class="emp-conta">${linha("Preço", eur(preco))}${caixa != null ? linha("Você ainda pode gastar", eur(caixa)) + linha(falta ? "Falta" : "Sobra depois da compra", eur(Math.abs(caixa - preco)), falta ? "neg" : "ok") : linha("Caixa", "modo manager, sem limite")}</dl>
      ${falta ? `<p class="emp-regra">Sem dinheiro para este negócio. Venda ou empreste alguém e tente de novo.</p>` : ""}
      <div class="emp-acoes"><div class="emp-chips">${falta ? "" : `<button type="button" class="emp-b on" data-emp-ok>Confirmar a compra</button>`}<button type="button" class="emp-b" data-emp-fechar>${falta ? "Entendi" : "Cancelar"}</button></div></div>`;
    document.body.appendChild(dlg);
    dlg.addEventListener("click", (ev) => {
      const b = ev.target.closest("button");
      if (!b) return;
      dlg.close();
      if ("empOk" in b.dataset && !falta) aoFechar?.();
    });
    dlg.addEventListener("close", () => setTimeout(() => dlg.remove(), 0));
    dlg.showModal();
  }

  function abre({ cid, tipo, jogador, cores = [], caixa = null, aoFechar }) {
    if (!base()) return;
    document.querySelector(".emp-mesa")?.remove();
    const dlg = document.createElement("dialog");
    dlg.className = "emp-mesa";
    dlg.style.setProperty("--c1", cores[0] || "var(--accent)");
    dlg.setAttribute("aria-label", `${tipo === "renovacao" ? "Renovar o empréstimo de" : "Pedir emprestado"} ${jogador.nome}`);
    const dono = jogador.origem || "clube dono";
    const cabe = (v) => caixa == null || v <= caixa;
    dlg.innerHTML = `<div class="emp-topo">
        ${escudoDe(dono, jogador.logo)}
        <div><b>${esc(dono)}</b><small>${tipo === "renovacao" ? "Renovação do empréstimo" : "Empréstimo"} de ${esc(jogador.nome)} · ${eur(jogador.valor || 0)}</small></div>
        <button type="button" class="emp-x" data-emp-fechar aria-label="Fechar a negociação">×</button></div>
      ${caixa != null ? `<p class="emp-caixa">Você ainda pode gastar <b>${eur(caixa)}</b></p>` : ""}
      <ol class="emp-fala" aria-live="polite"></ol>
      <div class="emp-acoes"></div>
      <p class="emp-regra">Regras da mesa: taxa mínima de ${tipo === "renovacao" ? "35%" : "25%"} do valor de mercado, salário e prazo combinados com o clube. ${tipo === "renovacao" ? "Se ele foi bem nos últimos 10 jogos, o dono pode exigir a compra." : ""}</p>`;
    document.body.appendChild(dlg);
    const fala = dlg.querySelector(".emp-fala"), acoes = dlg.querySelector(".emp-acoes");
    const st = { etapa: "abrir", tentativa: 0, taxa: null, salarioPct: null, ultima: null, ocupado: false };

    const diz = (quem, txt) => {
      const li = document.createElement("li");
      li.className = `emp-m ${quem}`;
      li.innerHTML = quem === "eu" ? `<p>${esc(txt)}</p>` : `<span class="emp-quem">${esc(quem === "sis" ? "Entre Linhas" : dono)}</span><p>${esc(txt)}</p>`;
      fala.appendChild(li);
      fala.scrollTop = fala.scrollHeight;
    };
    const digitando = (sim) => {
      fala.querySelector(".emp-dig")?.remove();
      if (sim) { const li = document.createElement("li"); li.className = "emp-m ele emp-dig"; li.innerHTML = `<span class="emp-quem">${esc(dono)}</span><p><i></i><i></i><i></i></p>`; fala.appendChild(li); fala.scrollTop = fala.scrollHeight; }
    };
    const botao = (rotulo, attrs, cls = "") => `<button type="button" class="emp-b ${cls}" ${attrs}>${esc(rotulo)}</button>`;
    const campo = (rotulo, sufixo, valor, max) => `<form class="emp-campo" data-emp-form><label><span>${esc(rotulo)}</span><input type="number" inputmode="decimal" min="0" ${max ? `max="${max}"` : ""} step="any" value="${valor ?? ""}" required></label><em>${esc(sufixo)}</em><button type="submit" class="emp-b on">Enviar</button></form>`;

    function desenhaAcoes(r) {
      const v = jogador.valor || 0;
      if (!r) { acoes.innerHTML = ""; return; }
      // tudo que vem da API e vira HTML passa a número (nada de texto da resposta dentro de atributo)
      const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
      r = { fase: r.fase, contra: r.contra == null ? null : num(r.contra), preco: num(r.preco), opcoes: Array.isArray(r.opcoes) ? r.opcoes.map(num).filter((m) => m > 0) : [] };
      const semCaixa = (x) => (cabe(x) ? "" : ` disabled title="Acima do que você ainda pode gastar"`);
      if (r.fase === "taxa") {
        const pcts = tipo === "renovacao" ? [0.3, 0.35, 0.4] : [0.2, 0.25, 0.3];
        acoes.innerHTML = `<div class="emp-chips">${r.contra ? botao(`Aceitar ${eur(r.contra)}`, `data-emp-taxa="${r.contra}"${semCaixa(r.contra)}`, "on") : ""}${pcts.map((p) => botao(`${Math.round(p * 100)}% · ${eur(arred(v * p))}`, `data-emp-taxa="${arred(v * p)}"${semCaixa(arred(v * p))}`)).join("")}</div>${campo("Outra proposta", "€ mil", "", null)}`;
        acoes.querySelector("form").dataset.emp = "taxa-mil";
      } else if (r.fase === "salario") {
        acoes.innerHTML = `<div class="emp-chips">${r.contra ? botao(`Aceitar ${r.contra}%`, `data-emp-sal="${r.contra}"`, "on") : ""}${[40, 50, 60, 70, 80, 100].filter((p) => p !== r.contra).map((p) => botao(`${p}%`, `data-emp-sal="${p}"`)).join("")}</div>${campo("Outra porcentagem", "% do salário", "", 100)}`;
        acoes.querySelector("form").dataset.emp = "sal";
      } else if (r.fase === "prazo") {
        acoes.innerHTML = `<div class="emp-chips">${(r.opcoes || []).map((m) => botao(`${m} meses`, `data-emp-meses="${m}"`, m === r.contra ? "on" : "")).join("")}</div>`;
      } else if (r.fase === "obrigacao") {
        acoes.innerHTML = `<div class="emp-chips">${cabe(r.preco) ? botao(`Aceitar a compra · ${eur(r.preco)}`, "data-emp-compra", "on") : ""}${botao(cabe(r.preco) ? "Agora não" : "Entendi", "data-emp-fechar")}</div>`;
        if (!cabe(r.preco)) diz("sis", `A compra custa ${eur(r.preco)} e você só pode gastar ${eur(caixa)}. Libere dinheiro vendendo alguém ou devolva o jogador.`);
      } else if (r.fase === "fechado") {
        acoes.innerHTML = `<div class="emp-chips">${botao("Concluir negócio", "data-emp-concluir", "on")}</div>`;
      } else {
        acoes.innerHTML = `<div class="emp-chips">${botao("Fechar", "data-emp-fechar")}</div>`;
      }
      acoes.querySelector("button, input")?.focus({ preventScroll: true });
    }

    async function envia(extra, frase) {
      if (st.ocupado) return;
      st.ocupado = true;
      if (frase) diz("eu", frase);
      acoes.querySelectorAll("button, input").forEach((b) => { b.disabled = true; });
      digitando(true);
      const [r] = await Promise.all([pede({ tipo, clube: cid, jogador: jogador.id, caixa, etapa: st.etapa, taxa: st.taxa, salarioPct: st.salarioPct, tentativa: st.tentativa, ...extra }), new Promise((ok) => setTimeout(ok, 650))]);
      digitando(false);
      st.ocupado = false;
      if (r.erro) { diz("sis", r.erro); desenhaAcoes(st.ultima || { fase: "encerrada" }); return; }
      diz("ele", r.mensagem);
      st.ultima = r;
      // aceito: a etapa seguinte começa do zero; recusa ou contraproposta: conta a tentativa
      if (r.resultado === "aceito") st.tentativa = 0; else if (r.tentativa != null) st.tentativa = r.tentativa;
      st.etapa = r.fase === "obrigacao" ? "obrigacao" : r.fase;
      if (r.fase === "fechado") st.fechado = r;
      desenhaAcoes(r);
    }

    dlg.addEventListener("click", (ev) => {
      const b = ev.target.closest("button");
      if (!b || b.disabled) return;
      const d = b.dataset;
      if ("empFechar" in d) return dlg.close();
      if ("empConcluir" in d) { const r = st.fechado; dlg.close(); if (r && typeof aoFechar === "function") aoFechar(r); return; }
      if (d.empTaxa) { const v = +d.empTaxa; st.taxa = v; return envia({ etapa: "taxa", taxa: v }, `Ofereço ${eur(v)}.`); }
      if (d.empSal) { const p = +d.empSal; st.salarioPct = p; return envia({ etapa: "salario", salarioPct: p }, `Pagamos ${p}% do salário.`); }
      if (d.empMeses) return envia({ etapa: "prazo", meses: +d.empMeses }, `Por ${d.empMeses} meses.`);
      if ("empCompra" in d) return envia({ etapa: "obrigacao", aceita: true }, "Aceito a compra.");
    });
    dlg.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const f = ev.target, n = Number(String(f.querySelector("input").value).replace(",", "."));
      if (!Number.isFinite(n) || n < 0) return;
      if (f.dataset.emp === "taxa-mil") { const v = Math.round(n * 1000); if (!cabe(v)) { diz("sis", `${eur(v)} passa do que você ainda pode gastar (${eur(caixa)}).`); return; } st.taxa = v; return envia({ etapa: "taxa", taxa: v }, `Ofereço ${eur(v)}.`); }
      if (f.dataset.emp === "sal") { const p = Math.round(n); st.salarioPct = p; return envia({ etapa: "salario", salarioPct: p }, `Pagamos ${p}% do salário.`); }
    });
    dlg.addEventListener("close", () => setTimeout(() => dlg.remove(), 0));
    dlg.showModal();
    diz("eu", tipo === "renovacao" ? `Queremos renovar o empréstimo de ${jogador.nome}.` : `Queremos ${jogador.nome} emprestado.`);
    envia({ etapa: "abrir" });
  }

  window.EMPRESTIMO = { abre, confirma, disponivel: () => !!base() };
})();
