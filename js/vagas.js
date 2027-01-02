/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 239aec0724 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — vagas do Brasileirão (Libertadores, Sul-Americana e rebaixamento) que mudam com os títulos
   As regras (com fonte e data) ficam aqui; a tabela decide sozinha, a cada atualização, o que já está garantido:
     · base: G-6 (1º a 4º fase de grupos, 5º e 6º pré-Libertadores), Sul-Americana nas 6 posições seguintes, Z-4;
     · vaga extra: campeão da Libertadores já classificado pelo Brasileirão (Palmeiras, 2026) abre o G-7, e a vaga a mais é
       na fase de grupos: 1º a 5º nos grupos, 6º e 7º na pré-Libertadores;
     · vaga condicional: o Grêmio tem vaga na fase de grupos por ser finalista da Copa do Brasil, mas time rebaixado não
       disputa a Libertadores (regulamento da Conmebol). Enquanto ele pôde cair, o 8º apareceu como "Libertadores se o
       Grêmio cair". Desfecho de 2026: o Grêmio terminou em 16º, NÃO caiu e ficou com a vaga; o 8º foi à Sul-Americana.
   Uso: VAGAS.situacao(linhas) -> { nLib, cond, zona(pos), nome(pos), legenda() }   (linhas: classificação ordenada)
   ========================================================================== */
(function () {
  "use strict";
  const GE = "https://ge.globo.com/futebol/noticia/2026/11/28/com-titulo-do-palmeiras-brasileirao-tera-mais-uma-vaga-para-a-libertadores-2027.ghtml";
  const REGRAS_2026 = Object.freeze({
    temporada: 2026, rodadas: 38, times: 20,
    grupos: 4, base: 6, sul: 6, queda: 4,
    extras: Object.freeze([
      Object.freeze({ vagas: 1, grupos: 1, motivo: "Palmeiras, já classificado pelo Brasileirão, é o campeão da Libertadores 2026", fonte: "ge", data: "28/11/2026", url: GE }),
    ]),
    condicionais: Object.freeze([
      Object.freeze({ clube: "gremio", nome: "Grêmio", motivo: "tem vaga na fase de grupos por chegar à final da Copa do Brasil, mas time rebaixado não pode disputar a Libertadores", fonte: "ge", data: "24/11/2026", url: "https://ge.globo.com/mg/futebol/libertadores/noticia/2026/11/24/libertadores-2027-veja-os-classificados-e-quem-pode-ainda-garantir-vaga.ghtml",
        salvo: "escapou do rebaixamento e ficou com a vaga da Copa do Brasil na fase de grupos da Libertadores" }),
    ]),
  });

  // nas outras temporadas valem as vagas de base até as copas decidirem as extras (acrescentar aqui, com fonte e data)
  const POR_ANO = { 2026: REGRAS_2026 };
  const regrasDo = (ano) => POR_ANO[ano] || Object.freeze({ ...REGRAS_2026, temporada: ano, extras: Object.freeze([]), condicionais: Object.freeze([]) });
  let REGRAS = REGRAS_2026;

  // pontos máximos que um time ainda pode fazer
  const maximo = (r) => (r.p || 0) + 3 * Math.max(0, REGRAS.rodadas - (r.j || 0));
  /* situação do clube quanto ao rebaixamento: "caiu" (garantido no Z-4), "salvo" (garantido fora) ou "aberto" */
  function rebaixamento(linhas, id) {
    const eu = linhas.find((r) => r.id === id);
    if (!eu) return "salvo";
    const outros = linhas.filter((r) => r.id !== id);
    const acimaCerto = outros.filter((r) => r.p > maximo(eu)).length; // já não alcança nenhum destes
    const abaixoCerto = outros.filter((r) => maximo(r) < eu.p).length; // nenhum destes o alcança
    if (acimaCerto >= REGRAS.times - REGRAS.queda) return "caiu";
    if (abaixoCerto >= REGRAS.queda) return "salvo";
    return "aberto";
  }

  /* título decidido: o líder tem mais pontos do que qualquer outro ainda consegue fazer (id do campeão ou null) */
  function campeaoDecidido(L) {
    const [lider, ...resto] = L;
    return lider && resto.length && resto.every((r) => maximo(r) < lider.p) ? lider.id : null;
  }
  const nomeDo = (id) => (typeof byId !== "undefined" && byId[id] ? byId[id].name : id);

  function situacao(linhas) {
    REGRAS = regrasDo((typeof window !== "undefined" && window.PD?.ano?.()) || 2026);
    const L = (linhas || []).slice().sort((a, b) => (a.pos || 0) - (b.pos || 0));
    const campeao = campeaoDecidido(L);
    let nLib = REGRAS.base + REGRAS.extras.reduce((s, e) => s + e.vagas, 0);
    const nGrupos = REGRAS.grupos + REGRAS.extras.reduce((s, e) => s + (e.grupos || 0), 0); // direto na fase de grupos
    const acabou = L.length === REGRAS.times && L.every((r) => (r.j || 0) >= REGRAS.rodadas);
    const cond = [];
    for (const c of REGRAS.condicionais) {
      const st = rebaixamento(L, c.clube);
      if (st === "caiu") { nLib += 1; cond.push({ ...c, estado: "confirmada" }); }
      else if (st === "aberto") cond.push({ ...c, estado: "aberta" });
      else if (acabou && c.salvo) cond.push({ ...c, estado: "salva" });
    }
    const abertas = cond.filter((c) => c.estado === "aberta").length;
    const condDe = nLib + 1, condAte = nLib + abertas; // posições que dependem do rebaixamento
    const sulDe = nLib + 1, sulAte = nLib + REGRAS.sul;
    const quedaDe = REGRAS.times - REGRAS.queda + 1;
    const zona = (p) => (p <= nGrupos ? "lib" : p <= nLib ? "pre" : abertas && p >= condDe && p <= condAte ? "pre cond" : p >= sulDe && p <= sulAte ? "sul" : p >= quedaDe ? "z4" : "");
    const nome = (p) => (p === 1 && campeao ? "Campeão brasileiro" : p <= nGrupos ? "Zona de Libertadores" : p <= nLib ? "Pré-Libertadores" : abertas && p >= condDe && p <= condAte ? `Pré-Libertadores se o ${cond.find((c) => c.estado === "aberta").nome} cair` : p >= sulDe && p <= sulAte ? "Zona de Sul-Americana" : p >= quedaDe ? "Zona de rebaixamento" : "Meio da tabela");
    const faixa = (a, b) => (a === b ? `${a}º` : `${a}º a ${b}º`);
    function legenda(esc = (s) => String(s)) {
      const itens = [
        [`background:var(--zona-lib)`, `${faixa(1, nGrupos)} Libertadores`],
        [`background:var(--zona-pre)`, `${faixa(nGrupos + 1, nLib)} Pré-Libertadores`],
        ...(abertas ? [[`background:repeating-linear-gradient(135deg,var(--zona-pre) 0 4px,var(--zona-sul) 4px 8px)`, `${faixa(condDe, condAte)} Pré-Libertadores se o ${cond.find((c) => c.estado === "aberta").nome} cair (senão Sul-Americana)`]] : []),
        [`background:var(--zona-sul)`, `${faixa(abertas ? condAte + 1 : sulDe, sulAte)} Sul-Americana`],
        [`background:var(--zona-z4)`, `${faixa(quedaDe, REGRAS.times)} Rebaixamento`],
      ];
      const notas = [
        ...(campeao ? [`O ${nomeDo(campeao)} é o campeão brasileiro de ${REGRAS.temporada}: com ${L[0].p} pontos, ninguém mais o alcança.`] : []),
        ...REGRAS.extras.map((e) => `G-${nLib - cond.filter((c) => c.estado === "confirmada").length}: ${e.motivo}.`),
        ...cond.map((c) => (c.estado === "confirmada" ? `G-${nLib}: o ${c.nome} foi rebaixado e perdeu a vaga da Copa do Brasil.` : c.estado === "salva" ? `O ${c.nome} ${c.salvo}.` : `O ${c.nome} ${c.motivo}: se cair, o ${condDe}º vai à Libertadores.`)),
      ];
      const fontes = [...new Map([...REGRAS.extras, ...cond].map((x) => [x.url, x])).values()];
      return `<div class="legend">${itens.map(([cor, t]) => `<span><i style="${cor}"></i>${esc(t)}</span>`).join("")}</div>`
        + `<p class="legend-nota">${notas.map(esc).join(" ")} ${fontes.length ? `Fonte: ${fontes.map((f) => `<a href="${esc(typeof window !== "undefined" && window.SEG ? window.SEG.url(f.url) : f.url)}" target="_blank" rel="noopener noreferrer">${esc(f.fonte)} (${esc(f.data)})</a>`).join(", ")}.` : ""}</p>`;
    }
    return { nLib, cond, zona, nome, legenda, campeao, regras: REGRAS };
  }
  window.VAGAS = Object.freeze({ situacao, rebaixamento, campeaoDecidido, get REGRAS() { return regrasDo(window.PD?.ano?.() || 2026); } });
})();
