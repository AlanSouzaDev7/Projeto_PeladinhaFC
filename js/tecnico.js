/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 27e855d7f4 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — assistente do clube do coração ("Pergunte ao técnico")
   Depois de entrar na conta, o torcedor escolhe o clube do coração; no canto da tela aparece a foto do técnico atual
   do clube (js/tecnicos.js: Wikipédia + foto livre do Commons). Tocando nela, abre uma conversa sobre o clube:
     · escalação padrão (o time e o esquema mais usados nos jogos da temporada, desde que o técnico chegou);
     · jogador mais utilizado (jogos, jogos como titular e minutos estimados das súmulas);
     · esquema tático, números de um jogador ("quantos jogos o Kaio Jorge fez?"), artilharia do clube;
     · história (fundação, estádio, apelido, ídolo, rival), títulos (ranking de títulos do site) e o técnico;
     · e tudo o que o "Pergunte ao Entre Linhas" já sabe (posição, próximo jogo, último resultado, chance de título...).
   Memória curta: a conversa e o último jogador e assunto citados ficam na aba aberta (sessionStorage): "e ele?",
   "quantos gols ele fez?" e "e o ataque?" entendem do que se falava. Nada vai para servidor.
   As respostas saem só dos dados do site, por regras (sem IA paga), em terceira pessoa: é um assistente do Entre Linhas
   com a foto do técnico, não o técnico de verdade, e a tela diz isso.
   responde(pergunta, D, memoria) é pura (Node e navegador) e testada em tests/tecnico.mjs.
   ========================================================================== */
(function (raiz) {
  "use strict";
  const norm = (t) => ` ${String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9-]+/g, " ").trim()} `;
  const LINHA = { G: "G", GK: "G" };
  const linhaDe = (pos) => {
    const p = String(pos || "").toUpperCase();
    if (LINHA[p]) return "G";
    if (/^(CD|CB|LB|RB|D|SW|LWB|RWB)/.test(p)) return "D";
    if (/^(F|CF|ST|LF|RF|LW|RW|S)$|^(CF|LF|RF)-?/.test(p)) return "A";
    return "M";
  };
  const NOME_LINHA = { G: "no gol", D: "na defesa", M: "no meio", A: "no ataque" };
  const dm = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "");
  const pl = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const lista = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} e ${xs.at(-1)}`);

  /* jogos considerados: desde que o técnico chegou (se a data é conhecida); senão, a temporada inteira */
  function periodo(D) {
    const desde = D.tecnico?.desde;
    const todos = (D.jogos || []).filter((j) => j.xi?.length >= 11);
    const com = desde ? todos.filter((j) => !j.date || j.date >= desde) : todos;
    const usa = com.length >= 3 ? com : todos;
    return { jogos: usa, desdeTecnico: !!desde && usa === com && com.length < todos.length, desde };
  }
  /* uso de cada jogador: jogos, titular, minutos estimados (titular 90 menos o tempo do reserva que entrou na posição não
     é conhecido: titular conta 90; quem entrou conta do minuto em que entrou até o fim) */
  function uso(jogos) {
    const U = new Map();
    const pega = (id, nome) => { if (!U.has(id)) U.set(id, { id, nome, jogos: 0, titular: 0, min: 0, pos: {} }); return U.get(id); };
    for (const j of jogos) {
      for (const [, id, nome, pos] of j.xi) { const u = pega(id, nome); u.jogos++; u.titular++; u.min += 90; const l = linhaDe(pos); u.pos[l] = (u.pos[l] || 0) + 1; }
      for (const [id, nome, min] of j.entraram || []) { const u = pega(id, nome); u.jogos++; u.min += Math.max(1, 90 - Math.min(90, +min || 60)); }
    }
    return [...U.values()].sort((a, b) => b.min - a.min || b.jogos - a.jogos);
  }
  function formacoes(jogos) {
    const c = {};
    for (const j of jogos) if (j.f) c[j.f] = (c[j.f] || 0) + 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1]);
  }
  /* escalação padrão: o esquema mais usado e, em cada posição desse esquema, quem mais começou ali */
  function padrao(jogos) {
    const [fm] = formacoes(jogos);
    if (!fm) return null;
    const naF = jogos.filter((j) => j.f === fm[0]);
    const porLugar = {};
    for (const j of naF) for (const [lugar, id, nome, pos] of j.xi) { const m = (porLugar[lugar] = porLugar[lugar] || {}); m[id] = m[id] || { id, nome, n: 0, pos }; m[id].n++; }
    const usados = new Set(), xi = [];
    for (const lugar of Object.keys(porLugar).map(Number).sort((a, b) => a - b)) {
      const c = Object.values(porLugar[lugar]).sort((a, b) => b.n - a.n).find((x) => !usados.has(x.id));
      if (c) { usados.add(c.id); xi.push({ lugar, ...c, linha: linhaDe(c.pos) }); }
    }
    return { formacao: fm[0], vezes: fm[1], total: jogos.length, xi };
  }
  function jogadorNa(texto, D) {
    const t = norm(texto);
    let melhor = null;
    for (const p of D.elenco || []) {
      const partes = norm(p.nome).trim().split(" ").filter((w) => w.length >= 3);
      const inteiro = norm(p.nome).trim();
      let nota = t.includes(` ${inteiro} `) ? 10 : 0;
      if (!nota && partes.length > 1 && t.includes(` ${partes.at(-1)} `) && partes.at(-1).length >= 4) nota = 5;
      if (!nota && partes.length && t.includes(` ${partes[0]} `) && partes[0].length >= 4) nota = 4;
      if (nota && (!melhor || nota > melhor.nota)) melhor = { nota, p };
    }
    return melhor?.p || null;
  }

  const INTENCOES = [
    ["pdf", /\bpdf\b|baixar|relatorio|exportar|imprimir|documento|arquivo/],
    ["campanha", /campanha|(jogou|disputou|participou d[ao]|esta na|entrou na) (a |o )?(libertadores|copa do brasil|sul-americana|sulamericana)|ate onde (chegou|foi)|foi eliminad|quem (o )?eliminou|em que fase|(caiu|parou) (na|nas|no|nos)\b|como (foi|esta|ta|anda)( o \w+)? (na|no) (libertador|copa|sul|mineir|carioc|paulist|gauch|estadua)|como (foi|esta) (a temporada|o ano)|resumo da temporada|em quais (competicoes|torneios)/],
    ["ultima-escalacao", /ultim[ao]s? (escalac|time|onze|formac)|escalacao do ultimo|time do ultimo jogo|quem jogou (no|o) ultimo|escalacao (da|na) ultima/],
    ["ultimo-jogo", /ultimo jogo|ultima partida|como foi o jogo|resultado do ultimo|ultimo resultado|como (o time )?foi no ultimo/],
    ["escalacao", /escala|time (titular|base|padrao|ideal)|onze (inicial|titular)|\bxi\b|quem (sao os titulares|joga de titular)|time que (mais )?joga/],
    ["estilo", /estilo d[eo] (tecnico|treinador)|personalidade|jeito de (jogar|treinar|trabalhar)|filosofia|perfil do (tecnico|treinador)|como (e|eh) o (tecnico|treinador)|(tecnico|treinador) (e|eh) (ofensivo|defensivo|retranqueiro)|roda (muito |o )?(elenco|time)|aposta (nos|em) jovens/],
    ["formacao", /esquema|formac|sistema|desenho tatico|\b[345]-[0-9](-[0-9]){1,3}\b|como (o time |ele )?(joga|atua)|estilo de jogo|tatica/],
    ["mais-utilizado", /mais (utilizado|usado|escalado|aproveitado|jogou|jogos|minutos)|joga mais|titular absoluto|quem (o tecnico )?(mais )?(confia|usa)|homem de confianca|mais vezes/],
    ["titulos", /titulos|quantos titulos|conquistas|tacas|vezes campeao|ja foi campeao|ja (ganhou|venceu|conquistou|levantou) (a|o) |quantas (libertadores|copas|sul-americanas)|e campeao d|(quantas vezes|ja) (o \w+ )?(foi |e )?campeao|campeao d[ao] (libertadores|copa|sul|mineir|carioc|paulist|gauch)/],
    ["historia", /historia|fundad|fundacao|quando (foi |o clube foi )?(criado|fundado)|idolo|estadio|onde (o time |o clube )?joga|apelido|rival|classico|mascote|cores/],
    ["artilheiro-clube", /artilheir|goleador|quem (fez|faz|marcou|tem) mais gols|mais gols do time/],
    ["jogador", /quantos (jogos|minutos|gols)|como (esta|vai|anda) o|(ele|o) (e|eh) titular|joga quanto|numeros d/],
    // por último: "o jogador mais utilizado pelo técnico X" é sobre o jogador, não sobre o técnico
    ["tecnico", /\b(tecnico|treinador|comandante|professor)\b|quem (te )?treina|desde quando (ele|o tecnico)/],
  ];
  // "em Belo Horizonte", mas "no Rio de Janeiro"; "no Mineirão", mas "na Arena Fonte Nova"
  const naCidade = (c) => (/^(rio de janeiro|recife|crato|cairo)$/i.test(String(c).trim()) ? `no ${c}` : `em ${c}`);
  const noEstadio = (e) => (/^(arena|vila|ilha|fonte)\b/i.test(String(e).trim()) ? `na ${e}` : `no ${e}`);
  const GENTILICO = { brasil: "brasileiro", portugal: "português", argentina: "argentino", uruguai: "uruguaio", paraguai: "paraguaio", chile: "chileno", colombia: "colombiano", espanha: "espanhol", italia: "italiano", "paises baixos": "neerlandês", holanda: "neerlandês", franca: "francês", alemanha: "alemão", peru: "peruano", equador: "equatoriano", venezuela: "venezuelano" };
  const ALCANCE = "Copa do Brasil, Libertadores, Sul-Americana e os estaduais de SP, RJ, MG e RS; ainda não o Brasileirão nem os outros estaduais";
  const PRONOME = /\b(ele|dele|esse|este|o cara|o mesmo)\b/;

  /* ---------- números de cada jogador em cada jogo (dados/jogadores/<clube>.json: súmulas da ESPN + notas do site) ---------- */
  const ESTAT = [
    // [regex da pergunta, campo, nome no plural, nome no singular, menor é melhor?]
    [/assist|passe para gol|passes? decisiv/, "a", "assistências", "assistência"],
    [/no alvo|certeir|na direcao do gol/, "alvo", "chutes no alvo", "chute no alvo"],
    [/chute|finaliz|arremat/, "ch", "finalizações", "finalização"],
    [/desarm/, "desarmes", "desarmes", "desarme"],
    [/intercep/, "intercept", "interceptações", "interceptação"],
    [/\bcortes?\b|afastou/, "cortes", "cortes", "corte"],
    [/drible|driblou/, "dribles", "dribles certos", "drible certo"],
    [/aere|cabecead|bola alta/, "aereos", "duelos aéreos ganhos", "duelo aéreo ganho"],
    [/defesas|defendeu|milagre/, "defesas", "defesas", "defesa"],
    [/cruzament|cruzou/, "cruz", "cruzamentos", "cruzamento"],
    [/perd(a|as|eu) (de |a )?bola|perdas de posse/, "perdas", "perdas de bola", "perda de bola", true],
    [/amarel/, "ca", "cartões amarelos", "cartão amarelo", true],
    [/vermelh|expuls/, "cv", "cartões vermelhos", "cartão vermelho", true],
    [/\bpasses?\b|passou mais|toca(r|) a bola/, "passes", "passes certos", "passe certo"],
    [/\bxg\b|gols esperados/, "xg", "xG (gols esperados)", "xG"],
    [/\bnota|avalia|melhor jogador|destaque|quem (joga|jogou) melhor/, "nota", "nota média", "nota média"],
    [/minuto/, "min", "minutos", "minuto"],
    [/\bgols?\b|marcou|balancou a rede|fez mais gols/, "g", "gols", "gol"],
  ];
  const COMPS = [[/brasileir|serie a/, "Brasileirão"], [/libertador/, "Libertadores"], [/copa do brasil/, "Copa do Brasil"], [/sul-?americana/, "Sul-Americana"],
    [/mineir/, "Mineiro"], [/cariocao?|carioca/, "Carioca"], [/paulist/, "Paulista"], [/gauch/, "Gaúcho"], [/estadua/, "estadual"]];
  // "contra o Internacional", mas "contra a Chapecoense" (clubes de nome feminino)
  const contra = (adv) => (/^(chapecoense|portuguesa|ponte preta|ferroviaria|inter de limeira|luverdense|aparecidense|tombense|juazeirense|jacuipense|caldense|desportiva|francana|catanduvense|internacional de limeira)\b/.test(norm(adv).trim()) ? `contra a ${adv}` : `contra o ${adv}`);
  const naComp = (c) => (c === "todas" ? "na temporada" : /^(Libertadores|Copa do Brasil|Sul-Americana)$/.test(c) ? `na ${c}` : `no ${c}`);
  const daComp = (c) => (c === "todas" ? "da temporada" : /^(Libertadores|Copa do Brasil|Sul-Americana)$/.test(c) ? `da ${c}` : `do ${c}`);
  const statDe = (t) => ESTAT.find(([re]) => re.test(t)) || null;
  const compDe = (t) => COMPS.find(([re]) => re.test(t))?.[1] || null;
  const num = (v, casas = 0) => (casas ? v.toFixed(casas).replace(".", ",") : Math.round(v).toLocaleString("pt-BR"));
  // soma de um campo de um jogador (todas as competições ou uma), com jogos e minutos
  function numerosDe(p, campos, campo, comp) {
    const i = (c) => campos.indexOf(c);
    const linhas = (p.jogos || []).filter((r) => r[i("min")] > 0 && (!comp || comp === TODAS || mesmaComp(r[i("comp")], comp) || (comp === "estadual" && /Mineiro|Carioca|Paulista|Gaúcho|Paulistão|Gauchão/.test(r[i("comp")]))));
    const jogos = linhas.length, min = linhas.reduce((s, r) => s + (r[i("min")] || 0), 0);
    if (campo === "nota") { const ns = linhas.map((r) => r[i("nota")]).filter((x) => typeof x === "number"); return { valor: ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : null, jogos: ns.length, min }; }
    if (campo === "min") return { valor: min, jogos, min };
    return { valor: linhas.reduce((s, r) => s + (+r[i(campo)] || 0), 0), jogos, min };
  }
  /* ---------- competições: o assistente busca o arquivo da competição citada (dados/competicoes/<id>.json) ----------
     Antes de responder, prepara() carrega só o que a pergunta precisa (ex.: "na Libertadores" -> libertadores.json).
     Com isso ele responde artilharia do clube e da competição, campanha (até onde chegou, quem eliminou) e números
     de jogador separados por competição, sempre com os dados do site. */
  const COMP_ARQ = { "Libertadores": "libertadores", "Copa do Brasil": "copa-do-brasil", "Sul-Americana": "sul-americana", "Mineiro": "mineiro", "Carioca": "carioca", "Paulista": "paulistao", "Gaúcho": "gauchao" };
  // nomes da mesma competição nas súmulas e no site ("Paulistão" = "Paulista", "Gauchão" = "Gaúcho")
  const chaveComp = (c) => norm(c).trim().replace(/paulistao/, "paulista").replace(/gauchao/, "gaucho").replace(/campeonato brasileiro|serie a/, "brasileirao");
  const mesmaComp = (a, b) => !!a && !!b && chaveComp(a) === chaveComp(b);
  const TODAS = "todas";
  // números por competição a partir das súmulas: gols, jogos e minutos de cada jogador (comp = TODAS: a temporada inteira)
  // gols de cada jogador numa competição: súmulas, completadas pela artilharia da própria competição (algumas súmulas,
  // como as dos estaduais, vêm sem os gols; aí vale o maior dos dois números de cada jogador)
  function golsNaComp(D, comp) {
    const E = D.estat; if (!E) return null;
    const i = (c) => E.campos.indexOf(c), jogos = new Set(), lista = [];
    // em janeiro as súmulas têm duas edições do mesmo campeonato (o estadual novo e o do ano passado): vale a mais recente
    const anoDe = (r) => String(r[i("date")] || "").slice(0, 4);
    const ano = Object.values(E.jogadores).flatMap((p) => p.jogos || []).filter((r) => r[i("min")] > 0 && mesmaComp(r[i("comp")], comp)).map(anoDe).sort().at(-1) || null;
    for (const [pid, p] of Object.entries(E.jogadores)) {
      const ls = (p.jogos || []).filter((r) => r[i("min")] > 0 && mesmaComp(r[i("comp")], comp) && anoDe(r) === ano);
      ls.forEach((r) => jogos.add(String(r[i("eid")])));
      if (ls.length) lista.push({ id: pid, nome: p.n, g: ls.reduce((s, r) => s + (+r[i("g")] || 0), 0), jogos: ls.length });
    }
    const arq = D.comps?.[COMP_ARQ[comp]], art = (ano && arq?.temporada && String(arq.temporada) !== ano ? [] : arq?.artilharia || []).filter((b) => b.clube === D.clube.id);
    for (const b of art) {
      const x = lista.find((a) => a.id === String(b.atleta)) || lista.find((a) => norm(a.nome).trim() === norm(b.nome).trim());
      if (x) x.g = Math.max(x.g, +b.gols || 0); else lista.push({ id: String(b.atleta), nome: b.nome, g: +b.gols || 0, jogos: +b.jogos || 0 });
    }
    return { lista, ano, jogos: jogos.size || (art.length ? Math.max(...art.map((b) => +b.jogos || 0)) : 0) };
  }
  function golsPor(D, comp) {
    const E = D.estat; if (!E) return null;
    let res;
    if (comp !== TODAS) res = golsNaComp(D, comp);
    else {
      // temporada: soma competição por competição (cada uma já corrigida pela sua artilharia)
      const i = (c) => E.campos.indexOf(c), nomesComp = new Set();
      for (const p of Object.values(E.jogadores)) for (const r of p.jogos || []) if (r[i("comp")]) nomesComp.add(r[i("comp")]);
      for (const k of Object.keys(COMP_ARQ)) if (D.comps?.[COMP_ARQ[k]] && ![...nomesComp].some((n) => mesmaComp(n, k))) nomesComp.add(k);
      const soma = new Map(); let jogos = 0;
      for (const c of nomesComp) {
        const r = golsNaComp(D, c); jogos += r.jogos;
        for (const a of r.lista) { const x = soma.get(a.id) || { ...a, g: 0, jogos: 0 }; x.g += a.g; x.jogos += a.jogos; soma.set(a.id, x); }
      }
      res = { lista: [...soma.values()], jogos };
    }
    res.lista.sort((a, b) => b.g - a.g || a.jogos - b.jogos);
    return res;
  }
  const EST_ARQ = new Set(["paulistao", "carioca", "mineiro", "gauchao"]); // estadual é de um estado só: quem não está nele não entra
  // jogos do clube numa competição (arquivo da competição): campanha, fase, eliminação
  function jogosNaComp(D, comp) {
    const d = D.comps?.[COMP_ARQ[comp]]; if (!d) return null;
    const id = D.clube.id, js = (d.jogos || []).filter((j) => j.casa?.clube === id || j.fora?.clube === id).sort((a, b) => String(a.data).localeCompare(String(b.data)));
    return { d, js };
  }
  function campanhaTexto(D, comp) {
    const C = D.clube, x = jogosNaComp(D, comp);
    if (!x) return null;
    const { d, js } = x, ano = d.temporada || "";
    // edição em andamento (a Copa do Brasil começa sem os grandes): ainda não jogou não é o mesmo que não disputou
    if (!js.length && !d.encerrado && !EST_ARQ.has(COMP_ARQ[comp])) return { jogou: false, longo: `O ${C.name} ainda não tem jogo ${naComp(comp)}${ano ? ` de ${ano}` : ""}.${d.faseAtual ? ` A competição está ${/^(oitavas|quartas)/i.test(d.faseAtual) ? "nas" : "na"} ${String(d.faseAtual).toLowerCase()}.` : ""}` };
    if (!js.length) return { jogou: false, longo: `O ${C.name} não disputou ${/^(Libertadores|Copa do Brasil|Sul-Americana)$/.test(comp) ? "a" : "o"} ${comp}${ano ? ` em ${ano}` : ""}.` };
    const fim = js.filter((j) => j.estado === "post");
    let v = 0, e = 0, dd = 0, gp = 0, gc = 0;
    for (const j of fim) { const casa = j.casa.clube === C.id, eu = casa ? j.casa : j.fora, ele = casa ? j.fora : j.casa; gp += +eu.gols || 0; gc += +ele.gols || 0; if (eu.gols > ele.gols) v++; else if (eu.gols < ele.gols) dd++; else e++; }
    const proximo = js.find((j) => j.estado !== "post");
    const ult = fim.at(-1) || js[0], casaU = ult.casa.clube === C.id, adv = casaU ? ult.fora : ult.casa;
    const naFase = (f) => `${/^(oitavas|quartas)/i.test(f) ? "nas" : "na"} ${String(f).toLowerCase()}`;
    const camp = d.campeao?.clube === C.id;
    // a competição seguiu sem o clube: há jogos depois do último dele (ou ela acabou)
    const seguiuSem = !proximo && (d.encerrado || (d.jogos || []).some((j) => j.data > ult.data && j.faseNome !== ult.faseNome));
    let desfecho;
    if (camp) desfecho = `Foi campeão${ano ? ` da edição ${ano}` : ""}!`;
    else if (proximo) { const casaP = proximo.casa.clube === C.id; desfecho = `Segue na disputa: o próximo jogo é contra o ${(casaP ? proximo.fora : proximo.casa).nome}${proximo.data ? ` em ${dm(proximo.data)}` : ""}${proximo.faseNome ? `, ${naFase(proximo.faseNome)}` : ""}.`; }
    else if (seguiuSem && ult.mata) desfecho = `Parou ${naFase(ult.faseNome)}, eliminado pelo ${adv.nome}.`;
    else if (seguiuSem) desfecho = `Não passou ${naFase(ult.faseNome || "primeira fase")}.`;
    else desfecho = `A última partida foi contra o ${adv.nome}${ult.faseNome ? `, ${naFase(ult.faseNome)}` : ""}.`;
    const placar = (j) => { const casa = j.casa.clube === C.id, eu = casa ? j.casa : j.fora, ele = casa ? j.fora : j.casa; return `${eu.gols} x ${ele.gols} ${casa ? "em casa" : "fora"}${eu.pen != null ? ` (${eu.pen} x ${ele.pen} nos pênaltis)` : ""}`; };
    const mata = fim.filter((j) => j.mata && j.faseNome === ult.faseNome);
    const longo = `${naComp(comp)[0].toUpperCase()}${naComp(comp).slice(1)}${ano ? ` ${ano}` : ""}, o ${C.name} fez ${pl(fim.length, "jogo", "jogos")}: ${pl(v, "vitória", "vitórias")}, ${pl(e, "empate", "empates")} e ${pl(dd, "derrota", "derrotas")}, com ${gp} gols marcados e ${gc} sofridos. ${desfecho}${mata.length && !camp && !proximo ? ` ${naFase(ult.faseNome)[0].toUpperCase()}${naFase(ult.faseNome).slice(1)} contra o ${adv.nome}: ${mata.map(placar).join(" e ")}.` : ""}`;
    return { jogou: true, longo, curto: `${comp}: ${v}V, ${e}E, ${dd}D. ${desfecho}`, gp, jogos: fim.length };
  }
  // qual competição a pergunta pede: a citada, "na temporada" (todas) ou, numa continuação ("e na Copa do Brasil?"), a anterior
  const compDaPergunta = (t) => (/\b(temporada|no ano|em 20\d\d|todas as competicoes|somando tudo|no total|geral do ano)\b/.test(t) ? TODAS : compDe(t));
  /* prepara (navegador): carrega os arquivos das competições que a pergunta pede, antes de responder */
  async function prepara(q, D, mem = {}) {
    if (!D) return;
    const t = corrige(norm(q), D);
    // temporadas citadas ("2025 x 2026", "ano passado"): busca na API do assistente (e o ano atual, para comparar)
    const anos = anosDaPergunta(t, D), atual = anoAtual(D);
    if (anos.length && D.api?.temporada) {
      const pedir = new Set(anos); if (anos.length === 1 && anos[0] !== atual) pedir.add(atual);
      D.temporadas = D.temporadas || {};
      await Promise.all([...pedir].filter((a) => !D.temporadas[a]).map(async (a) => { D.temporadas[a] = await D.api.temporada(a).catch(() => null) || { erro: true }; }));
    }
    if (typeof window === "undefined" || !window.DADOS) return;
    const comp = compDaPergunta(t) || mem.comp, ids = new Set();
    if (comp && COMP_ARQ[comp]) ids.add(COMP_ARQ[comp]);
    // gols e artilharia sem competição citada: a resposta soma a temporada inteira, e o estadual só está nesses arquivos
    const somaTemporada = !comp && /artilheir|golead|\bgols?\b|marcou|marcaram/.test(t);
    if (comp === TODAS || somaTemporada || /campanha|competicoes|em quais|quais (torneios|competicoes)|resumo da temporada|\bfinal|finais|decis|penalt/.test(t)) Object.values(COMP_ARQ).forEach((x) => ids.add(x));
    D.comps = D.comps || {};
    await Promise.all([...ids].filter((x) => !D.comps[x]).map(async (x) => { const d = await window.DADOS.carrega(`competicoes/${x}`).catch(() => null); if (d) D.comps[x] = d; }));
  }
  /* respondeCompleto: o caminho inteiro de uma pergunta difícil (2 a 10 segundos no máximo):
     1) busca os dados que a pergunta pede (competição, temporadas);  2) responde;  3) o verificador relê a resposta;
     4) se ela foi barrada, ou se não deu para responder um assunto amplo, consulta a pesquisa da API (Wikipédia, com
     a fonte);  5) sem nada confiável, diz que não tem certeza em vez de arriscar. */
  async function respondeCompleto(q, D, mem = {}) {
    try { await prepara(q, D, mem); } catch { /* sem a busca: responde com o que já tem */ }
    const daWiki = (w) => ({ ok: true, intencao: "pesquisa", semEnfeite: true, texto: w.confianca === "baixa" ? `Não achei a resposta exata nos dados do site nem na Wikipédia. O trecho mais próximo do artigo do ${D.clube.name}: ${w.frases.join(" ")}` : `Isso os números do site não respondem, mas o artigo do ${D.clube.name} na Wikipédia diz: ${w.frases.join(" ")}`, confianca: w.confianca, links: [["Fonte: Wikipédia", w.fonte]], memoria: { ...mem, tema: "pesquisa" } });
    // pergunta histórica (um ano antes de 2015, que os dados do site não alcançam): a pesquisa vem primeiro, e só vale
    // se a frase encontrada tiver o ano perguntado
    const anoHist = /\b(19\d\d|200\d|201[0-4])\b/.exec(q)?.[1];
    if (anoHist && D.api?.pesquisa) {
      const w = await D.api.pesquisa(q).catch(() => null);
      const comAno = (w?.frases || []).filter((f) => f.includes(anoHist));
      if (comAno.length) return daWiki({ ...w, frases: comAno });
    }
    let r = responde(q, D, mem);
    const v = verifica(q, r, D);
    if (!v.ok) r = { ok: false, intencao: r.intencao, barrada: v.motivos, texto: `Não tenho certeza dessa resposta (${v.motivos[0]}), então prefiro não arriscar. Tenta perguntar de outro jeito?`, sugestoes: r.sugestoes || sugestoes(D), memoria: mem };
    const pesquisavel = (!r.ok || r.tentaPesquisa) && r.intencao !== "sem-dado" && D.api?.pesquisa && !/^(oi|ola|valeu|tchau)/.test(norm(q).trim());
    if (pesquisavel) {
      const w = await D.api.pesquisa(q).catch(() => null);
      if (w?.frases?.length) {
        const rw = daWiki(w);
        if (verifica(q, rw, D).ok || /\b(19|20)\d\d\b/.test(q)) r = rw;
      }
    }
    return r;
  }

  /* ---------- erros de digitação: "artilhero", "libertadoris", "escalaçao" viram a palavra certa ----------
     Só corrige palavras longas que estão perto (1 ou 2 letras de diferença) de uma palavra do futebol que o assistente
     entende, e nunca mexe em nomes de jogadores do elenco. */
  const DICIONARIO = ["artilheiro", "artilheiros", "artilharia", "libertadores", "brasileirao", "sul-americana", "copa", "mineiro", "paulistao", "carioca", "gaucho", "estadual", "escalacao", "assistencias", "assistencia",
    "esquema", "formacao", "goleiro", "campanha", "vitoria", "vitorias", "derrota", "derrotas", "empate", "empates", "aproveitamento", "temporada", "titular", "titulares", "jogador", "jogadores", "tecnico", "treinador",
    "gols", "pontos", "posicao", "tabela", "penalti", "penaltis", "desarmes", "cartoes", "amarelos", "vermelhos", "finalizacoes", "goleada", "ultimo", "ultima", "proximo", "partida", "partidas", "eliminado", "titulos", "campeao", "minutos", "passes", "defesas", "marcou", "sofridos"];
  function distancia(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function corrige(t, D) {
    const nomes = new Set((D.elenco || []).flatMap((p) => norm(p.nome).trim().split(" ")));
    return t.replace(/[a-z-]{5,}/g, (w) => {
      if (DICIONARIO.includes(w) || nomes.has(w)) return w;
      let melhor = null, dmin = w.length >= 8 ? 2 : 1;
      for (const x of DICIONARIO) {
        // plural ou variação de uma palavra conhecida ("ultimos", "titulo", "vitoriosa") não é erro de digitação
        if (w.startsWith(x.slice(0, -1)) || x.startsWith(w.slice(0, -1))) { melhor = null; break; }
        const d = distancia(w, x); if (d <= dmin && (!melhor || d < melhor[1])) melhor = [x, d];
      }
      return melhor ? melhor[0] : w;
    });
  }
  // vários jogadores citados ("Kaio Jorge ou Matheus Pereira"), na ordem em que aparecem
  function jogadoresNa(texto, D) {
    const t = norm(texto), cands = [];
    for (const p of D.elenco || []) {
      const inteiro = norm(p.nome).trim(), partes = inteiro.split(" ").filter((w) => w.length >= 4);
      // nome inteiro vale mais que sobrenome, que vale mais que só o primeiro nome ("Matheus" é Pereira ou Henrique?)
      let pos = t.indexOf(` ${inteiro} `), nota = 10, fim = pos + inteiro.length + 1;
      if (pos < 0 && partes.length > 1) { pos = t.indexOf(` ${partes.at(-1)} `); nota = 6; fim = pos + partes.at(-1).length + 1; }
      if (pos < 0 && partes.length) { pos = t.indexOf(` ${partes[0]} `); nota = 3; fim = pos + partes[0].length + 1; }
      if (pos >= 0) cands.push({ pos, fim, nota, p, inteiro });
    }
    const aceitos = [];
    for (const c of cands.sort((a, b) => b.nota - a.nota)) {
      // o mesmo trecho do texto não vale para dois jogadores
      if (aceitos.some((a) => a.p.id === c.p.id || a.inteiro === c.inteiro || (c.pos < a.fim + 1 && a.pos < c.fim + 1))) continue;
      aceitos.push(c);
    }
    return aceitos.sort((a, b) => a.pos - b.pos).map((a) => a.p);
  }

  /* ---------- resultados do time (todas as partidas da temporada: data, competição, mando, adversário, placar) ---------- */
  function partidas(D, { comp, casa } = {}) {
    const js = (D.resultados || []).filter((j) => j.state === "post" && j.gf != null && j.ga != null);
    const ano = js.length ? js.map((j) => j.date).sort().at(-1).slice(0, 4) : null; // temporada = ano do último jogo
    return js.filter((j) => (!ano || j.date.startsWith(ano)) && (!comp || comp === TODAS || mesmaComp(j.comp, comp)) && (casa == null || j.home === casa)).sort((a, b) => a.date.localeCompare(b.date));
  }
  const resJ = (j) => (j.gf > j.ga ? "V" : j.gf < j.ga ? "D" : "E");
  const placarJ = (D, j) => `${j.home ? `${D.clube.name} ${j.gf} x ${j.ga} ${j.opp}` : `${j.opp} ${j.ga} x ${j.gf} ${D.clube.name}`} (${j.comp}, ${dm(j.date)})`;
  // adversário citado: "contra o Boca", "x Flamengo", "o placar contra o Atlético-MG"
  const CLASSICOS = { "fla-flu": ["flamengo", "fluminense"], "flaflu": ["flamengo", "fluminense"], "gre-nal": ["gremio", "internacional"], "grenal": ["gremio", "internacional"], "choque-rei": ["palmeiras", "sao-paulo"],
    "derby": ["palmeiras", "corinthians"], "derbi": ["palmeiras", "corinthians"], "majestoso": ["sao-paulo", "corinthians"], "san-sao": ["santos", "sao-paulo"], "ba-vi": ["bahia", "vitoria"], "bavi": ["bahia", "vitoria"],
    "atletiba": ["athletico-pr", "coritiba"], "classico mineiro": ["cruzeiro", "atletico-mg"], "clasico mineiro": ["cruzeiro", "atletico-mg"], "classico dos milhoes": ["flamengo", "vasco"], "clasico dos milhoes": ["flamengo", "vasco"] };
  const nomeDoAdv = (D, oppId) => (D.resultados || []).find((j) => j.oppId === oppId)?.opp || null;
  function adversarioNa(t, D) {
    // "Fla-Flu", "Gre-Nal"... e "o clássico" (contra o rival do clube)
    for (const [k, par] of Object.entries(CLASSICOS)) if (t.includes(` ${k} `) && par.includes(D.clube.id)) { const n = nomeDoAdv(D, par.find((x) => x !== D.clube.id)); if (n) return n; }
    const nomes = [...new Set((D.resultados || []).map((j) => j.opp).filter(Boolean))];
    const GENERICO = /^(atletico|sport|club|clube|real|esporte|sao|santa|uniao|america|botafogo|nacional|universidad|deportivo|independiente|internacional|cerro|barcelona|racing|vila|estudiantes|liga|grupo)$/;
    let melhor = null;
    for (const n of nomes) {
      const k = norm(n).trim(), tokens = k.split(/[ -]/).filter((w) => w.length >= 3);
      let nota = t.includes(` ${k} `) ? 10 : 0;
      if (!nota) for (const w of tokens) if (w.length >= 4 && t.includes(` ${w} `) && nomes.filter((m) => norm(m).includes(` ${w}`) || norm(m).trim().startsWith(w)).length === 1) nota = Math.max(nota, GENERICO.test(w) ? 5 : 6);
      if (nota && (!melhor || nota > melhor.nota)) melhor = { nota, nome: n };
    }
    if (!melhor && /\bclassico\b/.test(t) && D.clube.rival) return nomeDoAdv(D, D.clube.rival);
    return melhor?.nome || null;
  }
  // tabela do Brasileirão (posição, pontos) e raio-x (casa/fora, gols por faixa de minutos)
  const linhaTabela = (D) => { const T = D.tabela || []; const i = T.findIndex((r) => r[0] === D.clube.id); return i < 0 ? null : { pos: i + 1, p: T[i][1], j: T[i][2], v: T[i][3], e: T[i][4], d: T[i][5], gp: T[i][6], gc: T[i][7], lider: T[0], total: T.length }; };
  function respostaResultados(D, t, comp) {
    const C = D.clube, casa = /\bem casa\b|mandante|no (seu )?estadio/.test(t) ? true : /fora de casa|\bfora\b|visitante/.test(t) ? false : null;
    const ondeComp = comp && comp !== TODAS ? naComp(comp) : "na temporada";
    // posição, pontos, quanto faltou: Brasileirão
    // melhor/pior ataque e defesa do Brasileirão (comparado com a tabela)
    const atq = /(melhor|pior) ataque|ataque mais/.test(t), dfs = /(melhor|pior) defesa|defesa menos/.test(t);
    // a tabela é a da divisão do clube: Brasileirão (Série A) ou, para quem não está nela, a Série B (D.tabelaNome)
    const daL = D.tabelaNome ? `da ${D.tabelaNome}` : "do Brasileirão", naL = D.tabelaNome ? `Na ${D.tabelaNome}` : "No Brasileirão";
    if ((atq || dfs) && (!comp || comp === "Brasileirão") && (D.tabela || []).some((r) => r[0] === C.id)) {
      const T = D.tabela, pior = /pior/.test(t), idx = atq ? 6 : 7;
      const ord = [...T].sort((a, b) => (atq !== pior ? b[idx] - a[idx] : a[idx] - b[idx]));
      const pos = ord.findIndex((r) => r[0] === C.id) + 1, eu = T.find((r) => r[0] === C.id), top = ord[0];
      const oQue = `${pior ? "pior" : "melhor"} ${atq ? "ataque" : "defesa"}`, n = (r) => `${r[idx]} gols ${atq ? "marcados" : "sofridos"}`;
      return { texto: pos === 1 ? `Sim! O ${C.name} ${eu[2] >= 38 ? "teve" : "tem"} ${atq ? "o" : "a"} ${oQue} ${daL}: ${n(eu)}.` : `Não: o ${C.name} ${eu[2] >= 38 ? "terminou" : "está"} com ${atq ? "o" : "a"} ${pos}${atq ? "º" : "ª"} ${oQue} (${n(eu)}). ${atq ? "O" : "A"} ${oQue} é do ${D.nomeDe?.(top[0]) || top[0]}, com ${n(top)}.` };
    }
    if (/posica|coloca|lugar|terminou|ficou em|pontos|faltar|tabela|foi (bem|mal)|caiu|rebaixad|z-?4/.test(t) && (!comp || comp === "Brasileirão")) {
      // pontos em casa / fora: raio-x do Brasileirão
      if (casa != null && D.raiox?.[casa ? "casa" : "fora"]) { const x = D.raiox[casa ? "casa" : "fora"]; return { texto: `${naL}, o ${C.name} fez ${pl(x.pts, "ponto", "pontos")} ${casa ? "em casa" : "fora de casa"}, em ${pl(x.j, "jogo", "jogos")} (${num(x.aprov, 1)}% de aproveitamento).` }; }
      const L = linhaTabela(D);
      if (!L) return null;
      const lider = L.lider, dif = lider[1] - L.p;
      const fim = L.j >= 38;
      const queda = L.total >= 20 && L.pos > L.total - 4;
      const zona = /caiu|rebaixad|z-?4/.test(t) ? (queda ? `Sim: ${fim ? "terminou" : "está"} no Z-4. ` : `Não: ${fim ? "terminou" : "está"} fora do Z-4. `) : "";
      return { semEnfeite: !!zona, texto: `${zona}${naL}, o ${C.name} ${fim ? "terminou" : "está"} em ${L.pos}º lugar, com ${L.p} pontos (${L.v} vitórias, ${L.e} empates e ${L.d} derrotas; saldo ${L.gp - L.gc > 0 ? "+" : ""}${L.gp - L.gc}).${L.pos === 1 ? " Primeiro lugar!" : ` ${fim ? "Ficou" : "Está"} a ${pl(dif, "ponto", "pontos")} do líder, ${D.nomeDe?.(lider[0]) || lider[0]}.`}`, links: [["Ver a tabela", D.tabelaNome ? "#/copa/serie-b/classificacao" : "#/tabela"]] };
    }
    // gols por faixa de minutos (raio-x do Brasileirão)
    if (/ultimos 15|fim do jogo|fim dos jogos|final dos jogos|reta final|final do jogo|depois dos 75|acrescimos|primeiro tempo|segundo tempo|faixa|comeco dos jogos|inicio dos jogos|comeco do jogo|primeiros minutos|primeiros 15/.test(t) && D.raiox?.faixas) {
      const F = D.raiox.faixas, sofreu = /sofr|levou|tomou|contra/.test(t), arr = sofreu ? F.contra : F.pro;
      if (/comeco|inicio|primeiros/.test(t)) return { texto: `No Brasileirão, o ${C.name} ${sofreu ? "sofreu" : "marcou"} ${pl(arr[0], "gol", "gols")} nos primeiros 15 minutos dos jogos${arr[0] === Math.max(...arr) ? ", a faixa em que mais " + (sofreu ? "levou" : "fez") : arr[0] === Math.min(...arr) ? ", a faixa em que menos " + (sofreu ? "levou" : "fez") : ""}. Por faixa: ${F.rotulos.map((r, i) => `${r}' ${arr[i]}`).join(", ")}.` };
      const pt = arr.slice(0, 3).reduce((s, x) => s + x, 0), st = arr.slice(3).reduce((s, x) => s + x, 0);
      if (/primeiro tempo|segundo tempo/.test(t)) return { texto: `No Brasileirão, o ${C.name} ${sofreu ? "sofreu" : "marcou"} ${pl(pt, "gol", "gols")} no primeiro tempo e ${pt + st ? `${st} no segundo` : "nenhum no segundo"}.` };
      return { texto: `No Brasileirão, o ${C.name} ${sofreu ? "sofreu" : "marcou"} ${pl(arr[5], "gol", "gols")} dos 76 minutos até o fim (acréscimos incluídos; as súmulas não separam os acréscimos), a faixa em que ${arr[5] === Math.max(...arr) ? "mais" : "também"} ${sofreu ? "levou" : "fez"} gols. Por faixa: ${F.rotulos.map((r, i) => `${r}' ${arr[i]}`).join(", ")}.` };
    }
    // casa ou fora (comparação)
    if (/casa ou fora|fora ou em casa|melhor (em casa|fora)/.test(t)) {
      const c = partidas(D, { comp: comp || TODAS, casa: true }), f = partidas(D, { comp: comp || TODAS, casa: false });
      const ap = (js) => (js.length ? Math.round((100 * js.reduce((s, j) => s + (resJ(j) === "V" ? 3 : resJ(j) === "E" ? 1 : 0), 0)) / (3 * js.length)) : 0);
      const [ac, af] = [ap(c), ap(f)];
      return { texto: `${ondeComp[0].toUpperCase()}${ondeComp.slice(1)}, o ${C.name} rende mais ${ac >= af ? "em casa" : "fora"}: ${ac}% de aproveitamento em casa (${pl(c.length, "jogo", "jogos")}) contra ${af}% fora (${pl(f.length, "jogo", "jogos")}).` };
    }
    let js = partidas(D, { comp: comp || TODAS, casa });
    if (!js.length) return null;
    const onde = `${ondeComp}${casa === true ? ", em casa" : casa === false ? ", fora de casa" : ""}`;
    // maior goleada / vitória / derrota
    if (/goleada|maior vitoria|maior derrota|pior derrota|mais gols num jogo|maior placar|aplicou/.test(t)) {
      const derrota = /derrota|pior|levou/.test(t);
      const alvo = js.filter((j) => (derrota ? resJ(j) === "D" : resJ(j) === "V")).sort((a, b) => (derrota ? (b.ga - b.gf) - (a.ga - a.gf) : (b.gf - b.ga) - (a.gf - a.ga)) || (derrota ? b.ga - a.ga : b.gf - a.gf))[0];
      return { texto: alvo ? `A ${derrota ? "maior derrota" : "maior vitória"} do ${C.name} ${onde} foi ${placarJ(D, alvo)}.` : `O ${C.name} não ${derrota ? "perdeu" : "venceu"} ${onde}.` };
    }
    // última vitória / derrota / empate
    const ult = /ultima vitoria|venceu pela ultima/.test(t) ? "V" : /ultima derrota|perdeu pela ultima/.test(t) ? "D" : /ultimo empate/.test(t) ? "E" : null;
    if (ult) { const j = js.filter((x) => resJ(x) === ult).at(-1); return { texto: j ? `${{ V: "A última vitória", D: "A última derrota", E: "O último empate" }[ult]} do ${C.name} ${onde} foi ${placarJ(D, j)}.` : `O ${C.name} não tem ${{ V: "vitória", D: "derrota", E: "empate" }[ult]} ${onde}.` }; }
    // últimos N jogos / sequência
    const n = /ultim[ao]s? (\d+)/.exec(t)?.[1];
    if (n || /sequencia|ultimos (jogos|resultados|partidas)|fase|momento|invict|sem (vencer|ganhar)|jejum/.test(t)) {
      const k = Math.min(10, +n || 5), u = js.slice(-k);
      const seq = u.map(resJ).join("-");
      let inv = 0; for (const j of [...js].reverse()) { if (resJ(j) === "D") break; inv++; }
      if (/sem (vencer|ganhar)|jejum/.test(t)) { let sv = 0; for (const j of [...js].reverse()) { if (resJ(j) === "V") break; sv++; } return { texto: sv ? `O ${C.name} está há ${pl(sv, "jogo", "jogos")} sem vencer ${onde}. O último foi ${placarJ(D, js.at(-1))}.` : `O ${C.name} venceu o último jogo: ${placarJ(D, js.at(-1))}.` }; }
      if (/invict/.test(t)) return { texto: inv ? `O ${C.name} vem de ${pl(inv, "jogo", "jogos")} sem perder ${onde}. O último foi ${placarJ(D, js.at(-1))}.` : `Não está invicto: perdeu o último jogo, ${placarJ(D, js.at(-1))}.` };
      return { texto: `Nos últimos ${u.length} jogos ${onde}: ${seq} (${u.filter((j) => resJ(j) === "V").length} vitórias, ${u.filter((j) => resJ(j) === "E").length} empates, ${u.filter((j) => resJ(j) === "D").length} derrotas). O último foi ${placarJ(D, u.at(-1))}.${inv >= 3 ? ` Vem de ${inv} jogos sem perder.` : ""}` };
    }
    // contagens: vitórias, derrotas, empates, aproveitamento, gols, saldo, jogos
    const v = js.filter((j) => resJ(j) === "V").length, e = js.filter((j) => resJ(j) === "E").length, d = js.length - v - e;
    const gp = js.reduce((s, j) => s + j.gf, 0), gc = js.reduce((s, j) => s + j.ga, 0), ap = Math.round((100 * (3 * v + e)) / (3 * js.length));
    const base = `${onde[0].toUpperCase()}${onde.slice(1)}, o ${C.name} fez ${pl(js.length, "jogo", "jogos")}: ${pl(v, "vitória", "vitórias")}, ${pl(e, "empate", "empates")} e ${pl(d, "derrota", "derrotas")}`;
    if (/sofr|levou|tomou/.test(t)) return { texto: `${base}. Sofreu ${pl(gc, "gol", "gols")} (${num(gc / js.length, 2)} por jogo).` };
    if (/saldo/.test(t)) return { texto: `${base}. Saldo de gols: ${gp - gc > 0 ? "+" : ""}${gp - gc} (${gp} marcados e ${gc} sofridos).` };
    if (/gols?|marcou|fez/.test(t) && !/vitoria|derrota|empate|aproveit/.test(t)) return { texto: `${base}. Marcou ${pl(gp, "gol", "gols")} (${num(gp / js.length, 2)} por jogo) e sofreu ${gc}.` };
    return { texto: `${base}, com ${ap}% de aproveitamento, ${gp} gols marcados e ${gc} sofridos.` };
  }
  // confronto: todos os jogos contra um adversário na temporada
  function respostaConfronto(D, adv, t) {
    const js = partidas(D, { comp: TODAS }).filter((j) => j.opp === adv);
    if (!js.length) return { texto: `O ${D.clube.name} não enfrentou o ${adv} nesta temporada (nos jogos que o site tem).` };
    if (/\bultim[ao]\b/.test(t)) { const j = js.at(-1); return { texto: `O último jogo contra o ${adv} foi ${placarJ(D, j)}: ${{ V: "vitória", E: "empate", D: "derrota" }[resJ(j)]} do ${D.clube.name}.${js.length > 1 ? ` Na temporada foram ${pl(js.length, "jogo", "jogos")} contra eles.` : ""}` }; }
    const v = js.filter((j) => resJ(j) === "V").length, e = js.filter((j) => resJ(j) === "E").length, d = js.length - v - e;
    const qual = /perdeu|derrota/.test(t) ? ["perdeu", d] : /ganhou|venceu|vitoria/.test(t) ? ["venceu", v] : /empat/.test(t) ? ["empatou", e] : null;
    // "perdeu quantas vezes?": o número vem primeiro, depois os jogos
    const direto = qual ? `${qual[1] ? `${qual[1] === 1 ? "Uma vez" : `${qual[1]} vezes`}, em ${pl(js.length, "jogo", "jogos")}.` : `Nenhuma vez: o ${D.clube.name} não ${qual[0]} o ${adv} nesta temporada.`} ` : "";
    return { semEnfeite: !!qual, texto: `${direto}${js.length === 1 ? "Contra o" : `Foram ${pl(js.length, "jogo", "jogos")} contra o`} ${adv}${js.length === 1 ? ": " : ` (${v}V, ${e}E, ${d}D): `}${js.map((j) => placarJ(D, j)).join("; ")}.` };
  }
  // quem marcou contra um adversário (súmulas: adversário de cada jogo de cada jogador)
  function golsContra(D, adv, jog) {
    const E = D.estat; if (!E) return null;
    const i = (c) => E.campos.indexOf(c), alvo = norm(adv).trim();
    const linhas = [];
    for (const [pid, p] of Object.entries(E.jogadores)) for (const r of p.jogos || []) if (r[i("min")] > 0 && norm(r[i("opp")]).trim() === alvo) linhas.push({ pid, nome: p.n, g: +r[i("g")] || 0, data: r[i("date")], comp: r[i("comp")], eid: r[i("eid")] });
    if (jog) {
      const ls = linhas.filter((x) => x.pid === jog.id), g = ls.reduce((s, x) => s + x.g, 0);
      if (!ls.length) return { semEnfeite: true, texto: `${jog.nome} não jogou contra o ${adv} nesta temporada (pelas súmulas).`, jogador: { id: jog.id, nome: jog.nome } };
      return { semEnfeite: true, texto: g ? `Sim! ${jog.nome} marcou ${pl(g, "gol", "gols")} contra o ${adv}, em ${pl(ls.length, "jogo", "jogos")}: ${ls.filter((x) => x.g).map((x) => `${x.g > 1 ? `${x.g} gols ` : ""}${naComp(x.comp)} (${dm(x.data)})`).join(" e ")}.` : `Não: ${jog.nome} jogou ${pl(ls.length, "vez", "vezes")} contra o ${adv} e não marcou.`, jogador: { id: jog.id, nome: jog.nome } };
    }
    const porJogo = new Map();
    for (const x of linhas) { const k = x.eid; const o = porJogo.get(k) || { data: x.data, comp: x.comp, gols: [] }; if (x.g) o.gols.push(x.g > 1 ? `${x.nome} (${x.g})` : x.nome); porJogo.set(k, o); }
    if (!porJogo.size) return null;
    const jogos = [...porJogo.values()].sort((a, b) => a.data.localeCompare(b.data));
    const total = {}; for (const x of linhas) if (x.g) total[x.nome] = (total[x.nome] || 0) + x.g;
    const [top, seg] = Object.entries(total).sort((a, b) => b[1] - a[1]);
    return { texto: `Gols do ${D.clube.name} contra o ${adv}: ${jogos.map((j) => `${naComp(j.comp)} em ${dm(j.data)}, ${j.gols.length ? lista(j.gols) : "ninguém marcou"}`).join("; ")}.${top && jogos.length > 1 && (!seg || top[1] > seg[1]) ? ` Quem mais marcou nesse confronto: ${top[0]} (${top[1]}).` : ""}` };
  }
  // comparação de dois jogadores, lado a lado
  function compara(D, a, b, comp, st) {
    const E = D.estat; if (!E) return null;
    // pediu um número específico: compara só ele (por jogo também, para ser justo com quem jogou menos)
    if (st && st[1] !== "g") {
      const ca = comp && comp !== TODAS ? comp : null, [, campo, plural] = st, casas = campo === "nota" ? 1 : campo === "xg" ? 2 : 0;
      const v = (j) => { const p = E.jogadores[j.id]; return p ? { nome: j.nome, ...numerosDe(p, E.campos, campo, ca) } : null; };
      const [x, y] = [v(a), v(b)]; if (!x || !y) return null;
      const porJ = (o) => (o.jogos ? o.valor / o.jogos : 0), frente = campo === "nota" ? (x.valor >= y.valor ? x : y) : (porJ(x) >= porJ(y) ? x : y);
      return { texto: `${ca ? `${naComp(ca)[0].toUpperCase()}${naComp(ca).slice(1)}` : "Na temporada"}, em ${plural}: ${x.nome} ${num(x.valor ?? 0, casas)} em ${pl(x.jogos, "jogo", "jogos")}${campo !== "nota" ? ` (${num(porJ(x), 1)} por jogo)` : ""}; ${y.nome} ${num(y.valor ?? 0, casas)} em ${pl(y.jogos, "jogo", "jogos")}${campo !== "nota" ? ` (${num(porJ(y), 1)} por jogo)` : ""}. Quem leva a melhor: ${frente.nome}.` };
    }
    const ca = comp && comp !== TODAS ? comp : null;
    const linha = (j) => {
      const p = E.jogadores[j.id]; if (!p) return null;
      const n = (c) => numerosDe(p, E.campos, c, ca);
      const g = Math.max(n("g").valor, golsPor(D, ca || TODAS)?.lista.find((x) => x.id === j.id)?.g || 0);
      const nota = n("nota");
      return { nome: j.nome, jogos: n("min").jogos, min: n("min").valor, g, a: n("a").valor, nota: nota.valor, ch: n("ch").valor };
    };
    const [x, y] = [linha(a), linha(b)];
    if (!x || !y) return null;
    const f = (o) => `${o.nome}: ${pl(o.jogos, "jogo", "jogos")}, ${pl(o.g, "gol", "gols")}, ${pl(o.a, "assistência", "assistências")}, nota média ${o.nota != null ? num(o.nota, 1) : "—"}`;
    const pg = (o) => (o.min ? (o.g + o.a) / (o.min / 90) : 0);
    const melhor = pg(x) === pg(y) ? null : pg(x) > pg(y) ? x : y;
    return { texto: `${ca ? `${naComp(ca)[0].toUpperCase()}${naComp(ca).slice(1)}` : "Na temporada"}: ${f(x)}; ${f(y)}.${melhor ? ` Em participação em gols por 90 minutos, ${melhor.nome} leva vantagem (${num(pg(melhor), 2)} contra ${num(pg(melhor === x ? y : x), 2)}).` : ""} "Melhor" depende da função de cada um; esses são os números das súmulas.` };
  }
  // gols de pênalti: artilharia de cada competição (o Brasileirão vem da artilharia do site)
  function penaltis(D, jog) {
    const fontes = [];
    const art = (D.artilheirosBR || []).find((a) => String(a.id) === jog.id || norm(a.name || a.nome).trim() === norm(jog.nome).trim());
    if (art && art.pen != null) fontes.push(["Brasileirão", +art.pen]);
    for (const [k, arq] of Object.entries(COMP_ARQ)) { const b = (D.comps?.[arq]?.artilharia || []).find((x) => String(x.atleta) === jog.id || norm(x.nome).trim() === norm(jog.nome).trim()); if (b && b.pen != null) fontes.push([k, +b.pen]); }
    if (!fontes.length) return null;
    const tot = fontes.reduce((s, [, n]) => s + n, 0);
    return { texto: `${jog.nome} fez ${pl(tot, "gol", "gols")} de pênalti${fontes.length > 1 ? `: ${lista(fontes.filter(([, n]) => n).map(([k, n]) => `${n} ${naComp(k)}`))}` : ` ${naComp(fontes[0][0])}`}.${fontes.length < 2 ? "" : " (Pela artilharia de cada competição.)"}`, jogador: { id: jog.id, nome: jog.nome } };
  }
  // ranking de pênaltis do elenco: artilharia do Brasileirão + artilharia de cada competição
  function rankingPenaltis(D) {
    const id = D.clube.id, soma = new Map();
    const add = (pid, nome, n) => { if (!n) return; const k = String(pid || norm(nome)); const x = soma.get(k) || { nome, n: 0 }; x.n += +n; soma.set(k, x); };
    for (const a of D.artilheirosBR || []) if (a.club === id) add(a.id, a.name, a.pen);
    for (const arq of Object.values(COMP_ARQ)) for (const b of D.comps?.[arq]?.artilharia || []) if (b.clube === id) add(b.atleta, b.nome, b.pen);
    const L = [...soma.values()].sort((a, b) => b.n - a.n);
    if (!L.length) return null;
    const [a, ...r] = L;
    return { texto: `O ${D.clube.name} fez ${pl(L.reduce((x, y) => x + y.n, 0), "gol", "gols")} de pênalti nas competições que o site acompanha. Quem mais marcou foi ${a.nome}, com ${pl(a.n, "gol", "gols")}.${r.length ? ` Depois: ${lista(r.slice(0, 2).map((x) => `${x.nome} (${x.n})`))}.` : ""}` };
  }
  // linha defensiva: quantos jogos com 3 e com 4 atrás (o primeiro número do esquema)
  function linhaDefensiva(D, comp, nomeT) {
    const per = periodo(D), js = (comp && comp !== TODAS ? per.jogos.filter((j) => mesmaComp(j.comp, comp)) : per.jogos).filter((j) => j.f);
    if (!js.length) return null;
    const c = { 3: 0, 4: 0, 5: 0 }; for (const j of js) { const n = +String(j.f)[0]; if (c[n] != null) c[n]++; }
    const [mais] = Object.entries(c).sort((a, b) => b[1] - a[1]);
    return { texto: `${per.desdeTecnico ? `Com ${nomeT}, o` : "Na temporada, o"} ${D.clube.name} jogou mais com ${mais[0]} atrás: ${pl(c[4], "jogo", "jogos")} com linha de 4, ${pl(c[3], "jogo", "jogos")} com linha de 3${c[5] ? ` e ${pl(c[5], "jogo", "jogos")} com linha de 5` : ""} (de ${pl(js.length, "jogo", "jogos")} com esquema nas súmulas).` };
  }
  // departamento médico: casos ativos e os mais recentes (notícias acompanhadas pelo site)
  function departamentoMedico(D) {
    const dm = D.dm; if (!dm) return null;
    const at = dm.ativos || [], hist = (dm.historico || []).slice().sort((a, b) => String(b.desde).localeCompare(String(a.desde)));
    const f = (x) => `${x.name} (${x.status}${x.parte ? `, ${x.parte}` : ""}${x.desde ? `, desde ${dm_(x.desde)}` : ""})`;
    if (at.length) return { texto: `No departamento médico do ${D.clube.name} agora: ${lista(at.map(f))}. Fonte: notícias acompanhadas pelo site (${pl(new Set(at.flatMap((x) => x.fontes || [])).size, "veículo", "veículos")}).`, links: [["Departamento médico", `#/clube/${D.clube.id}`]] };
    return { texto: `Pelas notícias que o site acompanha, o ${D.clube.name} não tem jogador no departamento médico agora.${hist.length ? ` Os casos mais recentes: ${lista(hist.slice(0, 3).map(f))}.` : ""}` };
  }
  const dm_ = (iso) => dm(String(iso).slice(0, 10));
  // próximo jogo de qualquer competição (a lista de jogos do clube inclui os já marcados)
  function proximoJogo(D) {
    const fut = (D.resultados || []).filter((j) => j.state === "pre" && j.date).sort((a, b) => `${a.date}${a.time || ""}`.localeCompare(`${b.date}${b.time || ""}`));
    const j = fut[0]; if (!j) return null;
    return { texto: `O próximo jogo do ${D.clube.name} é ${j.home ? "em casa" : "fora"} contra o ${j.opp}, em ${dm(j.date)}${j.time ? ` às ${j.time}` : ""}, ${naComp(j.comp)}${j.venue ? ` (${j.venue})` : ""}.${fut[1] ? ` Depois: ${fut[1].opp}, em ${dm(fut[1].date)}.` : ""}` };
  }
  // finais: placar e quem marcou em cada final disputada na temporada
  function finais(D, so, jog) {
    const C = D.clube, E = D.estat, out = [], marcou = [];
    for (const [comp, arq] of Object.entries(COMP_ARQ)) {
      if (so && so !== TODAS && !mesmaComp(so, comp)) continue;
      const x = jogosNaComp(D, comp); if (!x) continue;
      // "Final", "Playoffs · final", "Taça Guanabara · final" (mas não "semifinal")
      for (const j of x.js.filter((g) => /(^|·\s?)(final|finais)$/i.test(String(g.faseNome || "").trim()) && !/semi/i.test(g.faseNome) && g.estado === "post")) {
        const casa = j.casa.clube === C.id, eu = casa ? j.casa : j.fora, ele = casa ? j.fora : j.casa;
        let gols = [];
        if (E) { const i = (c) => E.campos.indexOf(c); for (const [pid, p] of Object.entries(E.jogadores)) for (const r of p.jogos || []) if (String(r[i("eid")]) === String(j.id) && +r[i("g")] > 0) { gols.push(r[i("g")] > 1 ? `${p.n} (${r[i("g")]})` : p.n); if (jog && pid === jog.id) marcou.push(`${+r[i("g")] > 1 ? `${r[i("g")]} gols ` : ""}na final ${daComp(comp)} (${C.name} ${eu.gols} x ${ele.gols} ${ele.nome})`); } }
        const rot = j.faseNome.replace(/^Playoffs · /i, "").toLowerCase();
        out.push(`${comp}${rot === "final" ? "" : ` (${rot})`} em ${dm(j.data)}: ${C.name} ${eu.gols} x ${ele.gols} ${ele.nome}${eu.pen != null ? `, ${eu.pen} x ${ele.pen} nos pênaltis` : ""}${gols.length ? ` — gols de ${lista(gols)}` : eu.gols > 0 ? " (a súmula dessa partida não traz quem marcou)" : ""}`);
      }
    }
    if (!out.length && so && so !== TODAS && D.comps?.[COMP_ARQ[so]] && !D.comps[COMP_ARQ[so]].encerrado) return { texto: `A final ${daComp(so)}${D.comps[COMP_ARQ[so]].temporada ? ` de ${D.comps[COMP_ARQ[so]].temporada}` : ""} ainda não foi disputada.` };
    if (!out.length) return { texto: so && so !== TODAS ? `O ${C.name} não chegou à final ${daComp(so)} nesta temporada.` : `O ${C.name} não disputou finais nesta temporada nas competições que o site acompanha (${Object.keys(COMP_ARQ).join(", ")}).` };
    if (jog) return { semEnfeite: true, texto: marcou.length ? `Sim! ${jog.nome} marcou ${lista(marcou)}.` : `Não: ${jog.nome} não marcou nas finais do ${C.name} na temporada (${out.length === 1 ? out[0] : `${pl(out.length, "final", "finais")}`}).`, jogador: { id: jog.id, nome: jog.nome } };
    return { texto: `${out.length === 1 ? "A final" : "As finais"} do ${C.name} na temporada: ${out.join("; ")}.` };
  }

  /* ---------- temporadas de anos diferentes (API do assistente, /assistente/temporada: ESPN com a conta conferida) ----------
     D.temporadas[ano] = { tabela, competicoes, artilheiros, garcons, validacao }. Só entra na conversa o que passou na
     validação do servidor; o ano atual também vem da API, para comparar números da mesma fonte. */
  const anoAtual = (D) => { const js = (D.resultados || []).filter((j) => j.state === "post" && j.date).map((j) => j.date).sort(); return Number((js.at(-1) || new Date().toISOString()).slice(0, 4)); };
  function anosDaPergunta(t, D) {
    const atual = anoAtual(D), anos = new Set();
    for (const m of t.matchAll(/\b(20[12]\d)\b/g)) anos.add(+m[1]);
    if (/\b(ano|temporada) passad[ao]\b|\bano anterior\b|\btemporada anterior\b/.test(t)) anos.add(atual - 1);
    if (/\b(retrasad[ao]|dois anos atras)\b/.test(t)) anos.add(atual - 2);
    if (anos.size && /\b(este ano|esse ano|nesta temporada|nessa temporada|agora|atual|hoje)\b/.test(t)) anos.add(atual);
    return [...anos].filter((a) => a >= 2015 && a <= atual).sort();
  }
  const temValida = (D, ano) => { const x = D.temporadas?.[ano]; return x && !x.erro && (x.validacao?.ok !== false) ? x : null; };
  const pctA = (v) => (v == null ? "—" : `${String(Math.round(v)).replace(".", ",")}%`);
  const sinal = (n) => (n > 0 ? `+${n}` : `${n}`);
  // comparação de duas temporadas: a principal diferença (a métrica que mais mudou) e o resto do quadro
  function comparaAnos(D, a, b, t = "") {
    const C = D.clube, A = temValida(D, a), B = temValida(D, b);
    // "melhorou?" / "piorou?": a resposta direta vem primeiro, pelos pontos e pela posição no Brasileirão
    if (A?.tabela && B?.tabela && /melhorou|piorou|evoluiu|regrediu|foi melhor|foi pior/.test(t)) {
      const r = comparaAnos(D, a, b), ta = A.tabela, tb = B.tabela, dp = tb.pontos - ta.pontos, dpos = ta.pos - tb.pos;
      const veredito = dp > 0 && dpos >= 0 ? `Sim, em resultado: ${dp} pontos a mais${dpos > 0 ? ` e ${dpos} posições acima` : " e a mesma posição"} no Brasileirão.`
        : dp < 0 && dpos <= 0 ? `Não, em resultado: ${-dp} pontos a menos${dpos < 0 ? ` e ${-dpos} posições abaixo` : " e a mesma posição"} no Brasileirão.`
        : `Depende do critério: ${dp >= 0 ? `${dp} pontos a mais` : `${-dp} pontos a menos`}, mas ${dpos >= 0 ? `${dpos} posições acima` : `${-dpos} posições abaixo`} no Brasileirão.`;
      return { ...r, texto: `${veredito} ${r.texto}` };
    }
    if (!A || !B) return { texto: `Não consegui buscar com segurança os números ${!A ? `de ${a}` : ""}${!A && !B ? " e " : ""}${!B ? `de ${b}` : ""} agora (a fonte não respondeu ou a conta não fechou). Tente de novo em instantes.`, falhou: true };
    const ta = A.tabela, tb = B.tabela, ba = A.competicoes?.["Brasileirão"], bb = B.competicoes?.["Brasileirão"];
    const cands = [];
    if (ta && tb) {
      cands.push({ k: "pos", peso: Math.abs(ta.pos - tb.pos) / 3, txt: () => `${tb.pos < ta.pos ? "subiu" : "caiu"} na tabela: ${ta.pos}º em ${a}, ${tb.pos}º em ${b}` });
      cands.push({ k: "pts", peso: Math.abs(tb.pontos - ta.pontos) / 8, txt: () => `${tb.pontos > ta.pontos ? "somou mais" : "somou menos"} pontos: ${ta.pontos} em ${a}, ${tb.pontos} em ${b} (${sinal(tb.pontos - ta.pontos)})` });
      cands.push({ k: "def", peso: Math.abs(tb.gc - ta.gc) / 8, txt: () => `a defesa ${tb.gc > ta.gc ? "piorou" : "melhorou"}: sofreu ${ta.gc} gols em ${a} e ${tb.gc} em ${b} (${sinal(tb.gc - ta.gc)})` });
      cands.push({ k: "atq", peso: Math.abs(tb.gp - ta.gp) / 8, txt: () => `o ataque ${tb.gp > ta.gp ? "melhorou" : "caiu"}: ${ta.gp} gols em ${a}, ${tb.gp} em ${b} (${sinal(tb.gp - ta.gp)})` });
      cands.push({ k: "der", peso: Math.abs(tb.d - ta.d) / 4, txt: () => `${tb.d > ta.d ? "perdeu mais" : "perdeu menos"}: ${ta.d} derrotas em ${a}, ${tb.d} em ${b}` });
      cands.push({ k: "emp", peso: Math.abs(tb.e - ta.e) / 4, txt: () => `${tb.e > ta.e ? "empatou mais" : "empatou bem menos"}: ${ta.e} empates em ${a}, ${tb.e} em ${b}` });
    }
    if (ba && bb && ba.aprovCasa != null && bb.aprovCasa != null) cands.push({ k: "casa", peso: Math.abs(bb.aprovCasa - ba.aprovCasa) / 12, txt: () => `em casa ${bb.aprovCasa > ba.aprovCasa ? "rendeu mais" : "rendeu menos"}: ${pctA(ba.aprovCasa)} de aproveitamento em ${a}, ${pctA(bb.aprovCasa)} em ${b}` });
    if (ba && bb && ba.aprovFora != null && bb.aprovFora != null) cands.push({ k: "fora", peso: Math.abs(bb.aprovFora - ba.aprovFora) / 12, txt: () => `fora de casa ${bb.aprovFora > ba.aprovFora ? "rendeu mais" : "rendeu menos"}: ${pctA(ba.aprovFora)} em ${a}, ${pctA(bb.aprovFora)} em ${b}` });
    cands.sort((x, y) => y.peso - x.peso);
    const [p1, p2, p3] = cands;
    const partes = [];
    if (p1) partes.push(`A principal diferença entre o ${C.name} de ${a} e o de ${b}: ${p1.txt()}.`);
    if (p2 && p2.peso >= 0.5) partes.push(`Também ${p2.txt()}${p3 && p3.peso >= 0.5 ? `, e ${p3.txt()}` : ""}.`);
    if (ta && tb) partes.push(`No Brasileirão: ${ta.pos}º com ${ta.pontos} pontos (${ta.v}V, ${ta.e}E, ${ta.d}D) em ${a}; ${tb.pos}º com ${tb.pontos} pontos (${tb.v}V, ${tb.e}E, ${tb.d}D) em ${b}.`);
    // copas e estadual: campanha resumida de cada ano
    const copas = ["Copa do Brasil", "Libertadores", "Sul-Americana", "Mineiro", "Paulista", "Carioca", "Gaúcho"].map((k) => {
      const x = A.competicoes?.[k], y = B.competicoes?.[k];
      if (!x && !y) return null;
      const f = (c, ano) => (c ? `${ano}: ${pl(c.jogos, "jogo", "jogos")} (${c.v}V ${c.e}E ${c.d}D)` : `${ano}: não disputou`);
      return `${k}, ${f(x, a)}; ${f(y, b)}`;
    }).filter(Boolean);
    if (copas.length) partes.push(`Nas outras competições: ${copas.join(" · ")}.`);
    // títulos de cada ano (ranking de títulos do site)
    const tit = (ano) => (D.titulos || []).filter((x) => (x.anos || []).includes(ano)).map((x) => x.comp);
    const [t1, t2] = [tit(a), tit(b)];
    if (t1.length || t2.length) partes.push(`Títulos: ${t1.length ? lista(t1) : "nenhum"} em ${a}; ${t2.length ? lista(t2) : "nenhum"} em ${b}.`);
    const art = (x) => x?.artilheiros?.[0];
    const [r1, r2] = [art(A), art(B)];
    if (r1 && r2) partes.push(r1.nome === r2.nome ? `O artilheiro no Brasileirão foi ${r1.nome} nos dois anos (${r1.gols} gols em ${a}, ${r2.gols} em ${b}).` : `Artilheiro no Brasileirão: ${r1.nome} (${r1.gols}) em ${a}, ${r2.nome} (${r2.gols}) em ${b}.`);
    if (D.tecnico?.nome && D.tecnico.desde && Number(String(D.tecnico.desde).slice(0, 4)) === b) partes.push(`No banco: ${D.tecnico.nome} assumiu em ${dm(D.tecnico.desde)}.`);
    return { texto: partes.join(" "), semEnfeite: true, fontes: "ESPN (tabela e jogos de cada temporada, conta conferida)" };
  }
  // pergunta sobre uma temporada que não é a atual: posição, pontos, artilheiro, copas ou um resumo
  function temporadaPassada(D, ano, t, comp) {
    const C = D.clube, X = temValida(D, ano);
    if (!X) return { texto: `Não consegui buscar com segurança a temporada ${ano} do ${C.name} agora. Tente de novo em instantes.`, falhou: true };
    const tb = X.tabela, br = X.competicoes?.["Brasileirão"];
    if (/artilheir|mais gols|goleador/.test(t)) { const [a, ...r] = X.artilheiros || []; return a ? { texto: `Em ${ano}, o artilheiro do ${C.name} no Brasileirão foi ${a.nome}, com ${pl(a.gols, "gol", "gols")} em ${pl(a.jogos, "jogo", "jogos")}.${r.length ? ` Depois: ${lista(r.slice(0, 2).map((x) => `${x.nome} (${x.gols})`))}.` : ""}` } : { texto: `Não encontrei a artilharia do ${C.name} em ${ano} na fonte.` }; }
    if (/assist|garcom|passes para gol/.test(t)) { const [a] = X.garcons || []; return a ? { texto: `Em ${ano}, quem mais deu assistências no Brasileirão pelo ${C.name} foi ${a.nome}, com ${a.assist}.` } : null; }
    if (comp && comp !== TODAS && comp !== "Brasileirão") { const c = X.competicoes?.[comp]; return { texto: c ? `${naComp(comp)[0].toUpperCase()}${naComp(comp).slice(1)} ${ano}, o ${C.name} fez ${pl(c.jogos, "jogo", "jogos")}: ${pl(c.v, "vitória", "vitórias")}, ${pl(c.e, "empate", "empates")} e ${pl(c.d, "derrota", "derrotas")} (${c.gp} gols marcados, ${c.gc} sofridos). O último foi contra o ${c.ultimo?.adv}${c.ultimo ? ` (${c.ultimo.gf} x ${c.ultimo.ga}${c.ultimo.pen ? `, ${c.ultimo.pen[0]} x ${c.ultimo.pen[1]} nos pênaltis` : ""})` : ""}.` : `O ${C.name} não disputou ${/^(Libertadores|Copa do Brasil|Sul-Americana)$/.test(comp) ? "a" : "o"} ${comp} em ${ano}.` }; }
    const tits = (D.titulos || []).filter((x) => (x.anos || []).includes(ano)).map((x) => x.comp);
    if (!tb) return { texto: `Não encontrei a tabela do Brasileirão de ${ano} para o ${C.name}.` };
    return { texto: `Em ${ano}, o ${C.name} terminou o Brasileirão em ${tb.pos}º lugar, com ${tb.pontos} pontos (${tb.v}V, ${tb.e}E, ${tb.d}D), ${tb.gp} gols marcados e ${tb.gc} sofridos${tb.pos > 1 ? `; o campeão foi o ${tb.campeao}, com ${tb.pontosCampeao} pontos` : " e foi campeão"}.${tb.total >= 20 && tb.pos > tb.total - 4 ? ` Terminou no Z-4 e foi rebaixado para a Série B.` : ""}${br ? ` Aproveitamento: ${pctA(br.aprov)} (${pctA(br.aprovCasa)} em casa, ${pctA(br.aprovFora)} fora).` : ""}${tits.length ? ` Títulos no ano: ${lista(tits)}.` : ""}${X.artilheiros?.[0] ? ` Artilheiro no Brasileirão: ${X.artilheiros[0].nome} (${X.artilheiros[0].gols}).` : ""}` };
  }

  /* ---------- verificador: confere a resposta antes de mostrar (como alguém que relê antes de falar) ----------
     Barra a resposta que não fala do que foi perguntado (ano, competição, jogador, adversário citados) ou cuja conta
     não fecha (vitórias + empates + derrotas diferente do número de jogos, porcentagem acima de 100%, posição fora da
     tabela). Resposta barrada não aparece: o assistente tenta outro caminho ou diz que não tem certeza. */
  function verifica(q, r, D) {
    if (!r?.ok || !r.texto) return { ok: true, motivos: [] };
    const t = corrige(norm(q), D), x = norm(r.texto), motivos = [];
    const anos = [...t.matchAll(/\b(20[12]\d)\b/g)].map((m) => m[1]);
    for (const a of anos) if (!x.includes(a) && !/temporada/.test(x)) motivos.push(`o ano ${a} não aparece na resposta`);
    const comp = compDe(t);
    if (comp && COMP_ARQ[comp] && !norm(r.texto).includes(norm(comp).trim().split(" ")[0]) && !/nao (disputou|chegou|jogou)/.test(x) && r.intencao !== "titulos") motivos.push(`a competição ${comp} não aparece na resposta`);
    for (const m of r.texto.matchAll(/(\d+) jogos?: (\d+) vit[oó]rias?, (\d+) empates? e (\d+) derrotas?/g)) if (+m[2] + +m[3] + +m[4] !== +m[1]) motivos.push(`a conta não fecha: ${m[2]}+${m[3]}+${m[4]} ≠ ${m[1]}`);
    for (const m of r.texto.matchAll(/\((\d+)V, (\d+)E, (\d+)D\)/g)) if (+m[1] + +m[2] + +m[3] > 60) motivos.push("número de jogos impossível numa temporada");
    for (const m of r.texto.matchAll(/(\d+(?:,\d+)?)% /g)) if (parseFloat(m[1].replace(",", ".")) > 100) motivos.push(`porcentagem impossível: ${m[1]}%`);
    for (const m of r.texto.matchAll(/(\d+)º lugar/g)) if (+m[1] < 1 || +m[1] > 20) motivos.push(`posição impossível: ${m[1]}º`);
    const jogs = jogadoresNa(q, D);
    if (jogs.length === 1 && !["comparar"].includes(r.intencao) && !x.includes(norm(jogs[0].nome).trim().split(" ").at(-1))) motivos.push(`o jogador ${jogs[0].nome} não aparece na resposta`);
    return { ok: !motivos.length, motivos };
  }

  // o que o site não tem: diz com clareza em vez de responder outra coisa
  const SEM_DADO = [
    [/\b(baiano|pernambucano|cearense|paranaense|catarinense|goiano|paraense|potiguar|paraibano|alagoano|sergipano|capixaba|maranhense|piauiense|amazonense|matogrossense|sul-mato-grossense|brasiliense|tocantinense|rondoniense|acreano|amapaense|roraimense)\b/, "esse estadual (dos estaduais, acompanha o Paulistão, o Carioca, o Mineiro e o Gauchão; e também o Brasileirão, a Copa do Brasil, a Libertadores e a Sul-Americana)"],
    [/de cabeca|cabeceio|de falta|de bicicleta|de fora da area|de calcanhar|olimpico/, "como cada gol foi feito (cabeça, falta, de fora da área); as súmulas trazem só quem marcou e quando"],
    [/capitao|braçadeira|bracadeira/, "quem usa a braçadeira de capitão"],
    [/salario|contrato|multa rescis|quanto ganha|valor do passe/, "salários e contratos dos jogadores"],
    [/publico|bilheteria|\brenda\b|torcedores no estadio|lotacao|ingressos/, "público, renda e venda de ingressos das partidas"],
  ];

  // última partida do clube com escalação e números
  function ultimoJogo(D) {
    const js = (D.jogos || []).filter((j) => j.xi?.length >= 11 && j.date).sort((a, b) => a.date.localeCompare(b.date));
    const j = js.at(-1);
    if (!j) return null;
    const E = D.estat, campos = E?.campos || [], i = (c) => campos.indexOf(c);
    const daPartida = (pid) => { const p = E?.jogadores?.[pid]; return p ? (p.jogos || []).find((r) => String(r[i("eid")]) === String(j.id)) : null; };
    const linha = (pid, nome, pos, entrou) => {
      const r = daPartida(pid), v = (c) => (r ? r[i(c)] : null);
      return { id: pid, nome, pos, entrou, min: v("min"), nota: v("nota"), g: v("g") || 0, a: v("a") || 0, ch: v("ch") || 0, alvo: v("alvo") || 0, passes: v("passes") || 0, desarmes: v("desarmes") || 0, xg: v("xg") || 0, ca: v("ca") || 0, cv: v("cv") || 0 };
    };
    const xi = j.xi.map(([, pid, nome, pos]) => linha(pid, nome, pos, null));
    const reservas = (j.entraram || []).map(([pid, nome, min]) => linha(pid, nome, "", +min || null));
    const todos = [...xi, ...reservas];
    const soma = (c) => todos.reduce((s, x) => s + (+x[c] || 0), 0);
    const ex = E && Object.values(E.jogadores || {}).flatMap((p) => p.jogos || []).find((r) => String(r[i("eid")]) === String(j.id));
    return { id: j.id, data: j.date, comp: j.comp || (ex && ex[i("comp")]) || "", adv: j.adv || (ex && ex[i("opp")]) || "", casa: j.casa ?? (ex ? !!ex[i("home")] : null),
      gf: j.gf ?? (ex ? ex[i("gf")] : null), gc: j.gc ?? (ex ? ex[i("ga")] : null), formacao: j.f, xi, reservas,
      totais: { g: soma("g"), a: soma("a"), ch: soma("ch"), alvo: soma("alvo"), passes: soma("passes"), desarmes: soma("desarmes"), xg: soma("xg"), ca: soma("ca"), cv: soma("cv") },
      temNumeros: todos.some((x) => x.min != null) };
  }
  // posição da súmula da ESPN -> sigla em português
  const POS_PT = { G: "GOL", GK: "GOL", RB: "LD", LB: "LE", "CD-L": "ZAG", "CD-R": "ZAG", CD: "ZAG", CB: "ZAG", SW: "ZAG", RWB: "ALD", LWB: "ALE", DM: "VOL", "DM-L": "VOL", "DM-R": "VOL",
    CM: "MC", "CM-L": "MC", "CM-R": "MC", AM: "MEI", LM: "ME", RM: "MD", "AM-L": "PE", "AM-R": "PD", LW: "PE", RW: "PD", LF: "PE", RF: "PD", F: "CA", CF: "CA", "CF-L": "CA", "CF-R": "CA", ST: "CA" };
  const posPt = (p) => POS_PT[String(p || "").toUpperCase()] || String(p || "");
  // relatório (vira PDF no navegador): o último jogo com a escalação e os números de cada jogador
  function relatorioUltimo(D) {
    const u = ultimoJogo(D);
    if (!u) return null;
    const placar = u.gf != null ? `${u.casa === false ? `${u.adv} ${u.gc} x ${u.gf} ${D.clube.name}` : `${D.clube.name} ${u.gf} x ${u.gc} ${u.adv}`}` : `${D.clube.name} x ${u.adv}`;
    const fmt = (x) => [x.nome, x.pos ? posPt(x.pos) : (x.entrou ? `entrou ${x.entrou}'` : ""), x.min ?? "—", x.nota != null ? num(x.nota, 1) : "—", x.g, x.a, `${x.ch} (${x.alvo})`, x.passes, x.desarmes, num(x.xg, 2), x.ca ? "A" : x.cv ? "V" : ""];
    const col = ["Jogador", "Pos.", "Min", "Nota", "G", "A", "Chutes (alvo)", "Passes", "Desarmes", "xG", "Cartão"];
    return {
      titulo: `${D.clube.name} — última escalação`,
      subtitulo: `${placar} · ${u.comp} · ${dm(u.data)}${u.formacao ? ` · esquema ${u.formacao}` : ""}${D.tecnico?.nome ? ` · técnico: ${D.tecnico.nome}` : ""}`,
      blocos: [
        { titulo: "Titulares", colunas: col, linhas: u.xi.map(fmt) },
        ...(u.reservas.length ? [{ titulo: "Entraram no jogo", colunas: col, linhas: u.reservas.map(fmt) }] : []),
        { titulo: "Números do time na partida", colunas: ["Gols", "Assistências", "Chutes", "No alvo", "Passes certos", "Desarmes", "xG", "Amarelos", "Vermelhos"],
          // gols do time pelo placar oficial (a soma dos jogadores não conta gol contra do adversário)
          linhas: [[u.gf ?? u.totais.g, u.totais.a, u.totais.ch, u.totais.alvo, u.totais.passes, u.totais.desarmes, num(u.totais.xg, 2), u.totais.ca, u.totais.cv]] },
      ],
      fonte: `Fonte: súmula da ESPN (escalação, minutos e lances) e notas calculadas pelo Entre Linhas.${u.gf != null && u.gf > u.totais.g ? ` ${u.gf - u.totais.g === 1 ? "Um gol foi contra" : `${u.gf - u.totais.g} gols foram contra`}, do adversário.` : ""}${u.temNumeros ? "" : " Os números por jogador desta partida ainda não estão disponíveis."}`,
      arquivo: `${norm(D.clube.name).trim().replace(/ /g, "-")}-ultima-escalacao-${u.data}.pdf`,
      jogo: u,
    };
  }

  /* ---------- jeito de falar: cada clube com a sua voz, sem repetir a mesma frase ---------- */
  const hash = (s) => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const escolhe = (lista, semente) => lista[hash(semente) % lista.length];
  const ABRE = {
    dado: ["Olha só: ", "Vamos aos números: ", "Anota aí: ", "Fui conferir nas súmulas: ", ""],
    fato: ["Olha só: ", "Anota aí: ", "Boa! ", ""],
    opiniao: ["Boa pergunta! ", "Essa é das boas. ", "Tô contigo nessa: ", ""],
  };
  // apelido feminino ("a Raposa", "a Massa Bruta", "a Lusa") ou masculino ("o Galo", "o Verdão")
  const apelido = (C) => (C.nick && C.nick !== C.name && C.nick !== C.oficial ? C.nick : C.name);
  const feminino = (nome) => /^[^ ]+a\b/i.test(nome) && !/^(Ponte Preta|Portuguesa)$/.test(nome) ? true : /^(Chapecoense|Portuguesa|Ponte Preta|Ferroviária)$/.test(nome);
  const plural = (nome) => /^[A-Z][\w'.-]*( [A-Z][\w'.-]*)*s$/.test(nome) && !/ss$|us$|is$/.test(nome) && !/^(Corinthians|Chapecoense)$/.test(nome);
  const doApelido = (C) => `${plural(apelido(C)) ? "dos" : feminino(apelido(C)) ? "da" : "do"} ${apelido(C)}`;
  const oApelido = (C) => `${plural(apelido(C)) ? "os" : feminino(apelido(C)) ? "a" : "o"} ${apelido(C)}`;
  const torcedor = (C) => `torcedor ${doApelido(C)}`;
  function humaniza(r, D, q, mem) {
    if (!r?.ok || !r.texto || r.semEnfeite || /^(Sim|Não)\b/.test(r.texto)) return r;
    const tipo = ["escalacao", "formacao", "mais-utilizado"].includes(r.intencao) ? "opiniao" : ["ranking", "stat-jogador", "jogador", "artilheiro-clube"].includes(r.intencao) ? "dado" : "fato";
    const abre = escolhe(ABRE[tipo], `${q}|${(mem.turnos || []).length}`);
    const nome = mem.nome && hash(q) % 3 === 0 ? `${mem.nome}, ` : "";
    const inicio = nome ? `${nome}${abre ? abre[0].toLowerCase() + abre.slice(1) : ""}` : abre;
    // "Olha só: o jogador..." (artigo e palavras comuns em minúscula; nome próprio fica como está)
    const corpo = inicio && /: $/.test(inicio) && /^(O|A|Os|As|Na|No|Nos|Nas|Com|Em|Ainda|Desde|Nenhum|Nenhuma|Quem|Mais|Não|Pelas|Pelo|Pela|Foram|Gols|Esse|Essa|Nos|Depois) /.test(r.texto) ? r.texto[0].toLowerCase() + r.texto.slice(1) : r.texto;
    return { ...r, texto: inicio + corpo };
  }
  function conversa(t, D, mem) {
    const C = D.clube, T = D.tecnico;
    const m = /\b(meu nome e|me chamo|pode me chamar de|sou o|sou a)\s+([a-z]{2,20})\b/.exec(t);
    if (m && !/torcedor|torcedora|fa\b|socio/.test(m[2])) {
      const nome = m[2][0].toUpperCase() + m[2].slice(1);
      return { ok: true, intencao: "nome", texto: `Prazer, ${nome}! Vou lembrar enquanto a gente conversa. O que você quer saber do ${C.name}?`, memoria: { ...mem, nome }, sugestoes: sugestoes(D) };
    }
    if (/^ ?(valeu|obrigad|brigad|vlw|tmj|tamo junto|show|perfeito|top|massa)\b/.test(t))
      return { ok: true, intencao: "obrigado", texto: escolhe([`Tamo junto${mem.nome ? `, ${mem.nome}` : ""}! Qualquer coisa do ${C.name}, é só chamar.`, `Por nada! Bora acompanhar ${oApelido(C)} juntos.`, "É nóis! Se quiser, peço a última escalação em PDF ou os números de algum jogador."], t), memoria: mem };
    if (/^ ?(tchau|ate mais|falou|flw|ate logo|boa noite|fui)\b/.test(t) && t.trim().split(" ").length <= 3)
      return { ok: true, intencao: "tchau", texto: `Até mais${mem.nome ? `, ${mem.nome}` : ""}! Quando o ${C.name} entrar em campo, estou por aqui.`, memoria: mem };
    // "tudo bem?", "como você está?" (mas "como está o Kaio Jorge?" é sobre o jogador)
    if (/tudo bem|^ ?(e )?(ai )?como (voce )?(esta|vai)( voce)?\s*\??\s*$|beleza\?|blz/.test(t) && t.trim().split(" ").length <= 5)
      return { ok: true, intencao: "papo", texto: `Tudo ótimo por aqui, sempre de olho no ${C.name}! E aí, quer saber de escalação, de algum jogador ou do próximo jogo?`, memoria: mem, sugestoes: sugestoes(D) };
    if (/\bvoce e (o )?(proprio )?(tecnico|treinador)|voce e (humano|real|uma ia|um robo|robo)|(tecnico|treinador) de verdade\?/.test(t))
      return { ok: true, intencao: "quem-sou", texto: `Não sou o ${T?.nome || "técnico"} de verdade: sou o assistente do ${C.name} aqui no Entre Linhas. Respondo com os números das súmulas e os dados do site, e quando não sei, eu digo.`, memoria: mem };
    if (/^ ?(oi|ola|bom dia|boa tarde|e ai|salve|opa|fala)\b/.test(t) && t.trim().split(" ").length <= 4)
      return { ok: true, intencao: "oi", texto: `${C.motto ? `${C.motto.replace(/[.!]+$/, "")}! ` : ""}${escolhe(["Fala", "E aí", "Salve", "Olá"], t + (mem.turnos || []).length)}, ${mem.nome || torcedor(C)}! Sou o assistente do ${C.name} aqui no Entre Linhas${T?.nome ? `, com a ficha do time do ${T.nome}` : ""}. Pergunte sobre escalação, números de jogador, a última partida (até em PDF), história ou a tabela.`, memoria: mem, sugestoes: sugestoes(D) };
    return null;
  }

  function responde(pergunta, D, mem = {}) {
    const q = String(pergunta || "").trim().slice(0, 300);
    const C = D.clube, T = D.tecnico, nomeT = T?.nome || "o técnico";
    const t = corrige(norm(q), D); // "artilhero da libertadoris" -> "artilheiro da libertadores"
    if (q.length < 2) return { ok: false, texto: `Pergunte algo sobre o ${C.name}.`, sugestoes: sugestoes(D) };
    const papo = conversa(t, D, mem);
    if (papo) return papo;
    const ok = (intencao, r, extra = {}) => humaniza({ ok: true, intencao, ...r, memoria: { ...mem, tema: intencao, comp: extra.comp ?? null, jogador: r.jogador || mem.jogador } }, D, q, mem);
    // dado que o site não tem: diz com clareza, em vez de responder outra coisa parecida
    const semDado = SEM_DADO.find(([re]) => re.test(t));
    if (semDado) return { ok: false, intencao: "sem-dado", texto: `Esse dado eu não tenho: o site não registra ${semDado[1]}. Posso te dizer quem marcou, em que jogo e em que competição.`, sugestoes: sugestoes(D).slice(0, 3), memoria: mem };
    {
      const compPre = compDaPergunta(t);
      // anos diferentes: "diferença entre o Cruzeiro de 2025 e o de 2026", "como foi em 2025?", "e o ano passado?"
      const anos = anosDaPergunta(t, D), atualA = anoAtual(D);
      const compararAnos = anos.length >= 2 || (anos.length === 1 && anos[0] !== atualA && /diferen|compar|evolu|mudou|mudanca|melhorou|piorou|versus|\bvs\b|\bx\b|em relacao/.test(t));
      if (compararAnos) {
        const [a, b] = anos.length >= 2 ? [anos[0], anos.at(-1)] : [anos[0], atualA];
        const r = comparaAnos(D, a, b, t);
        return r.falhou ? { ok: false, intencao: "comparar-anos", texto: r.texto, memoria: mem } : ok("comparar-anos", r);
      }
      if (anos.length === 1 && anos[0] !== atualA) {
        const r = temporadaPassada(D, anos[0], t, compPre);
        if (r) return r.falhou ? { ok: false, intencao: "temporada", texto: r.texto, memoria: mem } : ok("temporada", r);
      }
      const jogs = jogadoresNa(q, D), jog1 = jogs[0] || null;
      // dois jogadores: comparação lado a lado
      if (jogs.length >= 2 && /\bou\b|compar|melhor|versus|\bvs\b|\bx\b|diferenca|entre/.test(t)) { const r = compara(D, jogs[0], jogs[1], compPre, statDe(t)); if (r) return ok("comparar", r, { comp: compPre }); }
      // adversário citado: confronto, quem marcou contra ele, ou o jogador contra ele
      const adv = /contra|diante|enfrent|\bx\b|\bvs\b|versus|placar|jogos? com|jogou com|pegou o|ganhou d|perdeu (pra|pro|para|do|de|o)|venceu o|empatou|resultado|classico|\b(fla-flu|flaflu|gre-nal|grenal|derby|derbi|majestoso|choque-rei|san-sao|ba-vi|bavi|atletiba)\b/.test(t) ? adversarioNa(t, D) : null;
      if (adv && norm(adv).trim() !== norm(C.name).trim()) {
        const r = jog1 ? golsContra(D, adv, jog1) : /\bgols?\b|marcou|artilheir|fez mais/.test(t) ? golsContra(D, adv) || respostaConfronto(D, adv, t) : respostaConfronto(D, adv, t);
        if (r) return ok(jog1 ? "jogador-contra" : "confronto", r);
      }
      // gols de pênalti de um jogador
      if (/penalt/.test(t) && jog1) { const r = penaltis(D, jog1); return r ? ok("penaltis", r) : { ok: false, intencao: "penaltis", texto: `Não tenho os pênaltis de ${jog1.nome} na artilharia das competições do site.`, memoria: mem }; }
      if (/penalt/.test(t) && !jog1) { const r = rankingPenaltis(D); if (r) return ok("penaltis", r); }
      // resultados do time: vitórias, aproveitamento, casa/fora, posição, goleada, sequência, gols por faixa...
      const RES = /\b(vitorias?|derrotas?|empates?|aproveitamento|saldo|em casa|fora de casa|mandante|visitante|goleada|sequencia|invict\w*|posicao|colocacao|lugar|terminou|ficou em|pontos|faltaram|faltou|casa ou fora|reta final|primeiro tempo|segundo tempo)\b|ultima vitoria|ultima derrota|ultimo empate|ultimos (\d+ )?(jogos|resultados|partidas)|ultimos 15|fim do jogo|depois dos 75|quantos jogos (o time |o clube |a equipe |o \w+ )?(fez|jogou|disputou|teve)|(jogou|fez|disputou) quantas (partidas|jogos)|quantas partidas|jogos na temporada|comeco dos jogos|inicio dos jogos|primeiros minutos|(melhor|pior) (ataque|defesa)|\b(empatou|perdeu|ganhou|venceu) (muito|pouco|mais|menos|quantas|quantos)\b|foi (bem|mal)|\b(caiu|rebaixad\w*|z-?4)\b|sem (vencer|ganhar)|jejum|maior placar|aplicou|acrescimos|gols (o time |o clube |a equipe |o \w+ )?(fez|marcou|sofreu|levou|tomou)|gols (sofridos|marcados)|sofreu quantos|levou quantos/;
      const doTime = /\b(time|clube|equipe)\b/.test(t) || t.includes(` ${norm(C.name).trim()} `) || (C.nick && t.includes(` ${norm(C.nick).trim()} `));
      const outra = INTENCOES.find(([, re]) => re.test(t))?.[0];
      // "como foi na Série B?": a campanha na tabela da divisão dele
      if (D.tabelaNome && /\bserie b\b|segundona|segunda divisao/.test(t) && !jog1 && !/artilheir|goleador/.test(t)) { const r = respostaResultados(D, RES.test(t) ? t : `${t} posicao`, null); if (r) return ok("resultados", r); }
      if (RES.test(t) && (!jog1 || doTime) && !["campanha", "titulos", "pdf", "ultimo-jogo", "ultima-escalacao", "tecnico", "historia"].includes(outra)) {
        const r = respostaResultados(D, t, compPre);
        if (r) return ok("resultados", r, { comp: compPre });
      }
      // ranking de gols de pênalti do elenco
      if (/penalt/.test(t) && !jog1) { const r = rankingPenaltis(D); if (r) return ok("penaltis", r); }
      // "3 ou 4 zagueiros?": conta os desenhos com linha de 3 e de 4 atrás
      if (/(3|tres|4|quatro|5|cinco) zagueiros|linha de (3|4|5|tres|quatro|cinco)|(tres|quatro|cinco) atras|zaga com (3|4|tres|quatro)/.test(t)) { const r = linhaDefensiva(D, compPre, nomeT); if (r) return ok("formacao", r, { comp: compPre }); }
      // lesionados (departamento médico, pelas notícias que o site acompanha)
      if (/lesionad|machucad|contundid|departamento medico|\bdm\b|desfalque|lesao|lesoes|quem esta fora|no estaleiro/.test(t)) { const r = departamentoMedico(D); if (r) return ok("dm", r); }
      // próximo jogo (de qualquer competição, inclusive a próxima temporada)
      if (/proximo jogo|proxima partida|proximos jogos|quando (o \w+ |a \w+ )?(joga|vai jogar)|vai jogar quando|joga quando|proximo adversario/.test(t)) { const r = proximoJogo(D); if (r) return ok("proximo", r); }
      // finais: placar e quem marcou
      if (/\b(final|finais|decisao|decisoes)\b/.test(t) && !/semi|quartas|oitavas/.test(t)) { const r = finais(D, compPre, jog1); if (r) return ok("finais", r); }
    }
    let intencao = INTENCOES.find(([, re]) => re.test(t))?.[0] || null;
    // "o artilheiro do Brasileirão" é a artilharia geral (Pergunte ao Entre Linhas), não a do clube
    const doClube = /\b(time|clube|elenco|nosso|equipe)\b/.test(t) || t.includes(norm(C.name).trim()) || (C.nick && t.includes(norm(C.nick).trim()));
    if (intencao === "artilheiro-clube" && /brasileirao|campeonato|da liga|competicao|geral|do pais/.test(t) && !doClube) intencao = null;
    let jog = jogadorNa(q, D);
    if (!jog && PRONOME.test(t) && mem.jogador) jog = (D.elenco || []).find((p) => p.id === mem.jogador.id) || null;
    // "e o ataque?", "e a defesa?" depois de uma escalação
    const setor = /\b(ataque|atacantes|frente)\b/.test(t) ? "A" : /\b(defesa|zaga|zagueiros|laterais)\b/.test(t) ? "D" : /\b(meio|meio-campo|volantes|meias)\b/.test(t) ? "M" : /\bgol(eiro)?\b/.test(t) && !/gols/.test(t) ? "G" : null;
    if (!intencao && setor && (mem.tema === "escalacao" || /titular|quem (e|joga|fica)|camisa 1\b/.test(t))) intencao = "escalacao";
    if (jog && (!intencao || intencao === "jogador" || intencao === "artilheiro-clube" && PRONOME.test(t) || intencao === "mais-utilizado" && /\bele\b|quantos/.test(t))) intencao = "jogador";
    // "ele" sem jogador citado antes: pergunta de quem se fala (em vez de responder outra coisa)
    if (!jog && PRONOME.test(t) && !mem.jogador && (!intencao || intencao === "jogador"))
      return { ok: false, intencao: "jogador", texto: `De qual jogador? Escreva o nome (ex.: "quantos jogos o ${(D.elenco?.[0]?.nome || "camisa 10").split(" ")[0]} fez?").`, memoria: mem };
    // competição pedida: a citada, a temporada toda ou, numa continuação ("e na Copa do Brasil?"), o mesmo assunto de antes
    let comp = compDaPergunta(t);
    if (!comp && /\b(nela|nessa competicao|nesse campeonato|la)\b/.test(t) && mem.comp) comp = mem.comp;
    const CONTINUA = ["artilheiro-clube", "artilheiro-comp", "campanha", "jogador", "stat-jogador", "ranking"];
    let st = statDe(t);
    if (!intencao && comp && CONTINUA.includes(mem.tema) && t.split(" ").length <= 7) {
      intencao = mem.tema;
      if (!jog && mem.jogador && /jogador|stat-jogador/.test(intencao)) jog = (D.elenco || []).find((p) => p.id === mem.jogador.id) || { id: mem.jogador.id, nome: mem.jogador.nome };
      if (!st && mem.stat) st = ESTAT.find((x) => x[1] === mem.stat) || null;
    }
    // "artilheiro da Libertadores" (a competição toda) x "artilheiro do time na Libertadores"
    if (intencao === "artilheiro-clube" && comp && COMP_ARQ[comp] && /artilheir\w* (da|do|de) (copa|libertador|sul|campeonato|estadua|mineir|carioc|paulist|gauch|competic)/.test(t) && !doClube) intencao = "artilheiro-comp";
    // números: "quem deu mais assistências?" (ranking do elenco) e "quantos desarmes o Gerson tem?" (do jogador)
    if (st && D.estat && !["pdf", "ultima-escalacao", "ultimo-jogo", "titulos", "historia"].includes(intencao)) {
      if (jog && (st[1] !== "g" || /quantos|quantas|tem|fez|deu|media/.test(t))) intencao = "stat-jogador";
      else if (!jog && /quem|mais|melhor|maior|lider|top|ranking|menos/.test(t) && !(intencao === "artilheiro-clube" && !comp)) intencao = "ranking";
    }
    const fn = intencao && R[intencao];
    if (fn) {
      const r = fn(D, { t, jog, setor, nomeT, st, comp, mem });
      const memoria = { ...mem, tema: intencao, comp: comp || null, stat: st?.[1] || null, jogador: r?.jogador || (["jogador", "stat-jogador"].includes(intencao) && jog ? { id: jog.id, nome: jog.nome } : mem.jogador) };
      if (r) return humaniza({ ok: true, intencao, ...r, memoria }, D, q, mem);
    }
    // citou uma competição, mas a pergunta não bateu com nada: oferece o que dá para responder sobre ela
    if (comp && COMP_ARQ[comp]) {
      return { ok: false, intencao, texto: `Sobre ${naComp(comp).replace(/^n/, "")} eu consigo te dizer a campanha do ${C.name}, o artilheiro do time e o da competição. Qual deles?`, sugestoes: [`Como foi o ${C.name} ${naComp(comp)}?`, `Quem é o artilheiro do ${C.name} ${naComp(comp)}?`, `Quem é o artilheiro ${daComp(comp)}?`], memoria: { ...mem, comp } };
    }
    // o resto (tabela, próximo jogo, chance...) vai para o "Pergunte ao Entre Linhas", com o clube do coração subentendido
    if (D.pergunte) {
      const cita = D.pergunte.clubesNa(q, D.pergunte.clubes || []);
      const geral = /brasileirao|campeonato|da liga|competicao|geral|do pais|lider|lanterna|z ?4|g ?[46]|tabela/.test(t) && !doClube;
      const r = D.pergunte.responde(cita.length || geral ? q : `${q} ${C.name}`);
      if (r?.ok) return humaniza({ ok: true, intencao: r.intencao, texto: r.texto, links: r.links, memoria: { ...mem, tema: r.intencao } }, D, q, mem);
    }
    return { ok: false, intencao, texto: escolhe([`Essa eu não consigo responder com segurança com os dados que tenho do ${C.name}, e prefiro não chutar. Tenta de outro jeito ou escolhe uma destas:`, "Hmm, essa me pegou. Não achei isso nas súmulas nem nos dados do site. Que tal uma destas?", "Não tenho esse dado confiável aqui. Posso te ajudar com uma destas:"], q), sugestoes: sugestoes(D), memoria: mem };
  }

  /* técnico de um clube de fora (dados/tecnicos-mundo.json, scripts/pessoas-wikidata.mjs: Wikidata e foto livre do
     Commons) no formato dos técnicos do Brasil (js/tecnicos.js) */
  const slugT = (t) => norm(t).trim().replace(/\s+/g, "-");
  function tecnicoDe(id) {
    const BR = raiz.TECNICOS?.[id];
    if (BR) return { ...BR, slug: BR.nome ? slugT(BR.nome) : null };
    const M = raiz.TECNICOS_MUNDO?.tecnicos?.[id];
    if (!M?.nome) return null;
    return { nome: M.nome, desde: M.desde, pais: M.pais, fonte: M.fonte, mundo: true, slug: slugT(M.nome),
      foto: M.foto?.url ? { src: M.foto.url, fonte: "Wikimedia Commons", autor: M.foto.autor, licenca: M.foto.licenca } : null };
  }
  // um toque da língua do técnico na saudação do assistente (o assistente fala por si, em terceira pessoa)
  const SAUDA = { "reino unido": "Cheers", inglaterra: "Cheers", escocia: "Cheers", irlanda: "Cheers", "pais de gales": "Cheers", "estados unidos": "Hey", canada: "Hey", australia: "G'day",
    espanha: "¡Vamos", argentina: "¡Vamos", uruguai: "¡Vamos", chile: "¡Vamos", colombia: "¡Vamos", mexico: "¡Vamos", paraguai: "¡Vamos", peru: "¡Vamos", venezuela: "¡Vamos",
    italia: "Forza", alemanha: "Los geht's", austria: "Servus", suica: "Hopp", franca: "Allez", belgica: "Allez", portugal: "Bora lá", "paises baixos": "Hup", holanda: "Hup",
    croacia: "Idemo", servia: "Idemo", grecia: "Páme", turquia: "Haydi", noruega: "Heia", suecia: "Heja", dinamarca: "Kom så", polonia: "Dalej", japao: "Ganbare" };
  const saudacao = (T) => (T?.mundo && T.pais ? SAUDA[norm(T.pais).trim()] || "" : "");
  /* personalidade do time do técnico, só com números das súmulas desde a chegada dele: estilo (gols feitos e sofridos),
     esquema preferido, quanto mexe no time de um jogo para o outro e quanto aposta em jovens (até 21 anos) */
  function perfilDe(jogos, T, elenco) {
    const desde = T?.desde, js = (jogos || []).filter((j) => j.xi?.length >= 11 && (!desde || !j.date || j.date >= desde));
    if (js.length < 3) return null;
    const comPlacar = js.filter((j) => j.gf != null && j.gc != null), n = comPlacar.length || 1;
    const gf = comPlacar.reduce((t, j) => t + j.gf, 0) / n, gc = comPlacar.reduce((t, j) => t + j.gc, 0) / n;
    const num = (x) => x.toFixed(1).replace(".", ",");
    const estilo = !comPlacar.length ? null : gf >= 1.8 ? "ofensivo" : gc <= 0.9 && gf < 1.5 ? "pragmático" : gf >= 1.4 && gc <= 1.1 ? "equilibrado e eficiente" : gc >= 1.7 ? "exposto atrás" : "equilibrado";
    const [f1] = formacoes(js);
    let trocas = 0;
    for (let i = 1; i < js.length; i++) { const a = new Set(js[i - 1].xi.map((x) => x[1])); trocas += js[i].xi.filter((x) => !a.has(x[1])).length; }
    const mediaTrocas = trocas / (js.length - 1);
    const idade = Object.fromEntries((elenco || []).filter((p) => p.idade).map((p) => [String(p.id), +p.idade]));
    const U = uso(js), tot = U.reduce((t, u) => t + u.min, 0) || 1, jovens = U.filter((u) => idade[u.id] && idade[u.id] <= 21);
    const pctJovens = Math.round((100 * jovens.reduce((t, u) => t + u.min, 0)) / tot);
    const frases = [];
    if (estilo) frases.push(`o time tem sido ${estilo}, com ${num(gf)} gols marcados e ${num(gc)} sofridos por jogo.`);
    if (f1) frases.push(`O esquema preferido é o ${f1[0]} (${pl(f1[1], "jogo", "jogos")}).`);
    frases.push(mediaTrocas <= 1.5 ? `Mexe pouco no time: em média ${num(mediaTrocas)} troca${mediaTrocas >= 1.95 ? "s" : ""} de um jogo para o outro, um time-base bem definido.`
      : mediaTrocas >= 3.5 ? `Roda bastante o elenco: em média ${num(mediaTrocas)} trocas no time titular de um jogo para o outro.` : `Faz rodízio moderado: ${num(mediaTrocas)} trocas por jogo no time titular, em média.`);
    if (Object.keys(idade).length && jovens.length) frases.push(pctJovens >= 15 ? `E dá espaço aos jovens: ${pctJovens}% dos minutos foram de jogadores de até 21 anos (${lista(jovens.slice(0, 3).map((u) => u.nome))}).`
      : `Os jovens de até 21 anos ficaram com ${pctJovens}% dos minutos.`);
    const resumo = estilo ? `O perfil do time com ele: ${estilo}${f1 ? `, no ${f1[0]}` : ""}${mediaTrocas <= 1.5 ? ", com time-base fixo" : mediaTrocas >= 3.5 ? ", rodando bastante o elenco" : ""}.` : "";
    // chegou no meio dos jogos registrados? (senão, "desde que chegou" daria a entender anos que as súmulas não cobrem)
    const chegouNoMeio = !!desde && (jogos || []).some((j) => j.date && j.date < desde);
    return { jogos: js.length, desde, chegouNoMeio, estilo, esquema: f1?.[0] || null, mediaTrocas, pctJovens, frases, resumo };
  }
  const R = {
    pdf(D) {
      const rel = relatorioUltimo(D);
      if (!rel) return { texto: `Ainda não tenho a súmula de uma partida do ${D.clube.name} para montar o relatório.` };
      return { texto: `Prontinho! Montei o PDF da última escalação: ${rel.subtitulo}. Tem os titulares, quem entrou, minutos, nota, gols, assistências, chutes, passes, desarmes e xG de cada um, e os números do time.`, pdf: rel, semEnfeite: true };
    },
    "ultima-escalacao"(D, { t }) {
      const rel = relatorioUltimo(D);
      if (!rel) return { texto: `Ainda não tenho a súmula da última partida do ${D.clube.name}.` };
      const u = rel.jogo, por = { G: [], D: [], M: [], A: [] };
      for (const x of u.xi) por[linhaDe(x.pos)].push(x.nome);
      const ent = u.reservas.map((x) => `${x.nome}${x.entrou ? ` (${x.entrou}')` : ""}`);
      const querPdf = /tecnic|numeros|estatistic|dados/.test(t);
      return { texto: `No último jogo (${rel.subtitulo.replace(" · técnico: " + (D.tecnico?.nome || ""), "")}), o ${D.clube.name} foi a campo assim:\n${por.G.join(", ")}; ${por.D.join(", ")}; ${por.M.join(", ")}; ${por.A.join(", ")}.${ent.length ? `\nEntraram: ${lista(ent)}.` : ""}${querPdf ? "\nOs dados técnicos de cada jogador estão no PDF abaixo." : "\nSe quiser, mando tudo em PDF com os números de cada jogador."}`,
        pdf: querPdf ? rel : null, sugestoesExtra: querPdf ? [] : ["Me manda em PDF"] };
    },
    "ultimo-jogo"(D) {
      const u = ultimoJogo(D);
      if (!u || u.gf == null) return null;
      const res = u.gf > u.gc ? "vitória" : u.gf < u.gc ? "derrota" : "empate";
      const reacao = res === "vitória" ? escolhe(["Que jogo! ", "Vitória pra comemorar! ", "Resultado bom! "], u.id) : res === "derrota" ? escolhe(["Dia difícil... ", "Não foi dessa vez. ", "Doeu, mas segue o jogo. "], u.id) : escolhe(["Empate amarrado. ", "Ficou no empate. "], u.id);
      const gols = [...u.xi, ...u.reservas].filter((x) => x.g > 0).map((x) => `${x.nome}${x.g > 1 ? ` (${x.g})` : ""}`);
      const golsContra = u.gf - u.totais.g;
      if (golsContra > 0 && u.temNumeros) gols.push(golsContra === 1 ? "um gol contra do adversário" : `${golsContra} gols contra do adversário`);
      const melhor = [...u.xi, ...u.reservas].filter((x) => x.nota != null).sort((a, b) => b.nota - a.nota)[0];
      return { texto: `${reacao}O último jogo foi ${res} por ${u.gf} a ${u.gc} ${u.casa === false ? "fora de casa" : u.casa ? "em casa" : ""} ${contra(u.adv)}, ${u.comp ? `${naComp(u.comp).replace(/^na /, "pela ").replace(/^no /, "pelo ")}` : ""} (${dm(u.data)}).${gols.length ? ` Gols do ${D.clube.name}: ${lista(gols)}.` : ""}${melhor ? ` Melhor nota: ${melhor.nome}, ${num(melhor.nota, 1)}.` : ""} Finalizações: ${u.totais.ch} (${u.totais.alvo} no alvo), xG ${num(u.totais.xg, 2)}.`.replace(/ {2,}/g, " "), semEnfeite: true, sugestoesExtra: ["Me manda a última escalação em PDF"] };
    },
    ranking(D, { st, comp, t }) {
      const [, campo, plural, , menorMelhor] = st, E = D.estat;
      // gols: a mesma conta da artilharia (súmulas completadas pela artilharia de cada competição)
      const G = campo === "g" && comp !== "estadual" ? golsPor(D, comp || TODAS) : null;
      const L = Object.entries(E.jogadores || {}).map(([id, p]) => { const x = { id, nome: p.n, ...numerosDe(p, E.campos, campo, comp) }; const y = G?.lista.find((a) => a.id === id); if (y && y.g > x.valor) x.valor = y.g; return x; }).filter((x) => x.valor != null && (campo !== "nota" || x.jogos >= 5) && (campo === "nota" || x.valor > 0));
      if (!L.length) return { texto: `Não achei ${plural} ${comp ? `${naComp(comp)} ` : ""}nas súmulas do ${D.clube.name}.` };
      const inverte = menorMelhor && /menos/.test(t);
      L.sort((a, b) => (inverte ? a.valor - b.valor : b.valor - a.valor) || b.min - a.min);
      const casas = campo === "nota" || campo === "xg" ? (campo === "xg" ? 2 : 1) : 0;
      const f = (x) => `${x.nome} (${num(x.valor, casas)}${campo === "nota" ? ` em ${x.jogos} jogos` : ` em ${pl(x.jogos, "jogo", "jogos")}`})`;
      const [a, b, c] = L;
      return { texto: `${campo === "nota" ? "A melhor nota média" : `Quem ${inverte ? "menos tem" : "mais tem"} ${plural}`} do ${D.clube.name}${comp ? ` ${naComp(comp)}` : " na temporada"} é ${f(a)}. Depois: ${lista([b, c].filter(Boolean).map(f))}.${campo === "nota" ? " (Notas do Entre Linhas, mínimo de 5 jogos.)" : ""}`, jogador: { id: a.id, nome: a.nome } };
    },
    "stat-jogador"(D, { jog, st, comp }) {
      const p = D.estat?.jogadores?.[jog.id];
      if (!p) return { texto: `Não tenho os números de ${jog.nome} nas súmulas.`, jogador: { id: jog.id, nome: jog.nome } };
      const [, campo, plural, singular] = st, x = numerosDe(p, D.estat.campos, campo, comp);
      if (campo === "g" && comp !== "estadual") { const y = golsPor(D, comp || TODAS)?.lista.find((a) => a.id === jog.id); if (y && y.g > x.valor) x.valor = y.g; }
      const casas = campo === "nota" ? 1 : campo === "xg" ? 2 : 0;
      const porJogo = x.jogos && !["nota", "min"].includes(campo) ? ` (${num(x.valor / x.jogos, 2)} por jogo)` : "";
      const nome = x.valor === 1 && campo !== "nota" ? singular : plural;
      return { texto: campo === "nota" ? `${jog.nome} tem nota média ${x.valor != null ? num(x.valor, 1) : "—"} em ${pl(x.jogos, "jogo", "jogos")}${comp ? ` ${naComp(comp)}` : " na temporada"}.` : `${jog.nome} tem ${num(x.valor, casas)} ${nome}${comp ? ` ${naComp(comp)}` : " na temporada"}, em ${pl(x.jogos, "jogo", "jogos")}${campo === "min" ? "" : ` e ${num(x.min)} minutos`}${porJogo}.`, jogador: { id: jog.id, nome: jog.nome } };
    },
    // personalidade: o jeito do time desde que o técnico chegou, tirado das súmulas (nada inventado sobre a pessoa)
    estilo(D, { nomeT }) {
      const P = D.perfil;
      if (!P) return { texto: `Ainda não tenho jogos suficientes do ${D.clube.name} desde a chegada do ${nomeT} para dizer o estilo do time.` };
      const quando = P.chegouNoMeio ? `desde que ${nomeT} chegou (${dm(P.desde)})` : `com ${nomeT} no comando`;
      return { texto: `Nos ${pl(P.jogos, "jogo", "jogos")} com súmula, ${quando}: ${P.frases.join(" ")}`, semEnfeite: true };
    },
    tecnico(D, { nomeT }) {
      const T = D.tecnico;
      if (!T || (!T.nome && !T.vago)) return { texto: `Não tenho o técnico atual do ${D.clube.name} confirmado pelo site oficial do clube${T?.pendente ? ` (a Wikipédia cita ${T.pendente.nome}, mas o clube ainda não confirmou)` : ""}.` };
      if (T.vago) return { texto: `O cargo de técnico do ${D.clube.name} está vago no momento, segundo a Wikipédia.`, links: T.fonte ? [["Fonte: Wikipédia", T.fonte]] : [] };
      const { jogos } = periodo(D);
      const v = jogos.filter((j) => j.gf > j.gc).length, e = jogos.filter((j) => j.gf === j.gc && j.gf != null).length, d = jogos.filter((j) => j.gf < j.gc).length;
      const comD = T.desde && jogos.length;
      if (T.status === "saida-anunciada") {
        const s2 = T.saida || {};
        return { texto: `A saída do ${nomeT} já foi anunciada${s2.por === "site oficial" ? " pelo próprio clube" : " pela imprensa"}${s2.data ? ` em ${dm(s2.data)}` : ""}${s2.titulo ? ` ("${s2.titulo.replace(/ - [^-]+$/, "")}")` : ""}. Até o ${D.clube.name} anunciar o substituto, ele segue como a referência aqui; assim que o novo técnico for anunciado, ele entra no lugar.`,
          links: s2.link ? [["Ver a fonte", s2.link]] : [] };
      }
      return { texto: `O técnico do ${D.clube.name} é ${nomeT}${T.interino ? " (interino)" : ""}${T.pais ? `, ${GENTILICO[norm(T.pais).trim()] || `de ${T.pais}`}` : ""}${T.desde ? `, no cargo desde ${dm(T.desde)}` : ""}.`
        + (comD ? ` Desde então: ${pl(jogos.length, "jogo", "jogos")} com escalação registrada, ${v} vitórias, ${e} empates e ${d} derrotas.` : "")
        + (D.perfil?.resumo ? ` ${D.perfil.resumo}` : ""),
        links: [...(T.fonte ? [[T.mundo ? "Fonte: Wikidata" : "Fonte: Wikipédia", T.fonte]] : []), ...(T.slug ? [["Perfil do técnico", `#/tecnico/${T.slug}`]] : [])] };
    },
    escalacao(D, { setor, nomeT }) {
      const per = periodo(D), p = padrao(per.jogos);
      if (!p) return { texto: `Ainda não há escalações suficientes do ${D.clube.name} nas súmulas.` };
      const por = { G: [], D: [], M: [], A: [] };
      for (const x of p.xi) por[x.linha].push(x.nome);
      const base = `considerando ${pl(p.total, "jogo", "jogos")}${per.desdeTecnico ? ` desde a chegada de ${nomeT} (${dm(per.desde)})` : " da temporada"}`;
      if (setor) return { texto: `${NOME_LINHA[setor][0].toUpperCase()}${NOME_LINHA[setor].slice(1)}, quem mais começa é ${lista(por[setor]) || "ninguém registrado"} (${base}).` };
      return { texto: `A escalação mais usada do ${D.clube.name} é no ${p.formacao} (em ${p.vezes} de ${p.total} jogos): ${por.G.join(", ")}; ${por.D.join(", ")}; ${por.M.join(", ")}; ${por.A.join(", ")}. Em cada posição está quem mais começou ali, ${base}.`,
        links: D.clube.serieA ? [["Ver o elenco e o campinho", `#/clube/${D.clube.id}/elenco`]] : [] };
    },
    "mais-utilizado"(D, { nomeT }) {
      const per = periodo(D), U = uso(per.jogos);
      if (!U.length) return { texto: `Ainda não há súmulas suficientes do ${D.clube.name}.` };
      const [a, b, c] = U;
      const f = (u) => `${u.nome} (${pl(u.jogos, "jogo", "jogos")}, ${u.titular} como titular, cerca de ${u.min.toLocaleString("pt-BR")} minutos)`;
      return { texto: `O jogador mais utilizado${per.desdeTecnico ? ` por ${nomeT}` : " na temporada"} é ${f(a)}. Depois vêm ${f(b)}${c ? ` e ${f(c)}` : ""}. Conta feita com ${pl(per.jogos.length, "súmula", "súmulas")}; os minutos são estimados (titular conta 90).`, jogador: { id: a.id, nome: a.nome } };
    },
    formacao(D, { nomeT, comp }) {
      const per = periodo(D);
      // esquema numa competição: só os jogos dela
      const naC = comp && comp !== TODAS ? per.jogos.filter((j) => mesmaComp(j.comp, comp)) : null;
      const jogosF = naC && naC.length ? naC : per.jogos, F = formacoes(jogosF);
      if (!F.length) return { texto: `Ainda não há súmulas com o esquema do ${D.clube.name}.` };
      const tot = jogosF.length;
      const [f1, f2] = F;
      const quando = naC?.length ? `${naComp(comp)[0].toUpperCase()}${naComp(comp).slice(1)}${per.desdeTecnico ? `, com ${nomeT},` : ""} o` : per.desdeTecnico ? `Com ${nomeT}, o` : "Na temporada, o";
      return { texto: `${quando} ${D.clube.name} jogou mais no ${f1[0]} (${f1[1]} de ${tot} jogos, ${Math.round((100 * f1[1]) / tot)}%)${f2 ? `; a segunda opção é o ${f2[0]} (${f2[1]} jogos)` : ""}. ${F.length > 2 ? `Ao todo, ${F.length} desenhos diferentes nas súmulas.` : ""}`.trim() };
    },
    titulos(D, { comp }) {
      const L = D.titulos || [];
      // "já ganhou a Libertadores?": responde sobre essa competição
      if (comp && comp !== TODAS && comp !== "estadual") {
        if (comp === "Brasileirão") return { tentaPesquisa: true, texto: `O ranking de títulos do site ainda não cobre o Brasileirão (${ALCANCE}), então não vou chutar.` };
        const x = L.find((k) => mesmaComp(k.comp, comp) || norm(k.comp).includes(norm(comp).trim()));
        return { texto: x ? `Sim! O ${D.clube.name} tem ${pl(x.titulos, "título", "títulos")} ${daComp(comp)}${x.anos?.length ? ` (${lista(x.anos.slice().sort((a, b) => a - b).map(String))})` : ""}.` : `Não: no ranking de títulos do site, o ${D.clube.name} não tem título ${daComp(comp)}.`, links: [["Ranking de títulos", "#/copa/copa-do-brasil/titulos"]] };
      }
      if (!L.length) return { texto: `O ${D.clube.name} não tem títulos registrados no ranking de títulos do site (${ALCANCE}).` };
      return { texto: `No ranking de títulos do site (${ALCANCE}), o ${D.clube.name} tem ${lista(L.map((x) => `${pl(x.titulos, "título", "títulos")} de ${x.comp}${x.anos?.length ? ` (o último em ${Math.max(...x.anos)})` : ""}`))}.`, links: [["Ranking de títulos", "#/copa/copa-do-brasil/titulos"]] };
    },
    historia(D, { t }) {
      const C = D.clube, partes = [];
      if (/fundad|fundacao|criado|historia/.test(t)) partes.push(`O ${C.name} foi fundado em ${C.founded}${C.city ? `, ${naCidade(C.city)}` : ""}.`);
      if (/estadio|onde|historia/.test(t) && C.stadium) partes.push(`Manda os jogos ${noEstadio(C.stadium)}.`);
      if (/apelido|mascote|historia/.test(t) && C.nick) partes.push(`O apelido é ${C.nick}.`);
      if (/idolo|historia/.test(t) && C.idol) partes.push(`O grande ídolo da história é ${C.idol}.`);
      if (/rival|classico|historia/.test(t) && C.rivalNome) partes.push(`O maior rival é o ${C.rivalNome}.`);
      if (/cores/.test(t) && C.coresNome) partes.push(`As cores são ${C.coresNome}.`);
      if (!partes.length) partes.push(`O ${C.name} foi fundado em ${C.founded}${C.city ? `, ${naCidade(C.city)}` : ""}${C.stadium ? ` e joga ${noEstadio(C.stadium)}` : ""}${C.nick ? `; o apelido é ${C.nick}` : ""}.`);
      return { texto: partes.join(" "), links: C.serieA ? [["Página do clube", `#/clube/${C.id}`]] : [] };
    },
    // artilheiro do clube: no Brasileirão (padrão), numa competição citada ou na temporada toda
    "artilheiro-clube"(D, { comp }) {
      const C = D.clube;
      if (comp && comp !== "Brasileirão" && comp !== "estadual") {
        const x = comp !== TODAS ? jogosNaComp(D, comp) : null;
        const G = golsPor(D, comp);
        if (x && !x.js.length && !(G?.jogos && !x.d.encerrado)) return { texto: campanhaTexto(D, comp).longo };
        // a edição nova ainda não teve jogo do clube: a resposta é a da última que ele disputou, com o ano
        const passada = x && G?.ano && x.d.temporada && String(x.d.temporada) !== G.ano ? ` de ${G.ano}` : "";
        const ondeTxt = comp === TODAS ? "na temporada, somando todas as competições" : `${naComp(comp)}${passada}`;
        // as súmulas dos estaduais vêm sem os gols e a artilharia da edição passada já saiu do arquivo: não dá para dizer quem marcou
        if (passada && EST_ARQ.has(COMP_ARQ[comp])) return { texto: `O ${C.name} ainda não marcou ${naComp(comp)} de ${x.d.temporada}, e da edição de ${G.ano} as súmulas não trazem quem fez os gols, então prefiro não chutar.` };
        if (G && G.jogos) {
          const marc = G.lista.filter((a) => a.g > 0);
          if (!marc.length) return { texto: `Ninguém do ${C.name} marcou ${ondeTxt} (${pl(G.jogos, "jogo", "jogos")} nas súmulas).` };
          const [a, ...resto] = marc, empate = resto.filter((b) => b.g === a.g);
          const topo = empate.length ? `${lista([a, ...empate].map((b) => b.nome))}, com ${pl(a.g, "gol", "gols")} cada` : `${a.nome}, com ${pl(a.g, "gol", "gols")} em ${pl(a.jogos, "jogo", "jogos")}`;
          const depois = resto.filter((b) => b.g < a.g).slice(0, 2);
          const total = x && !passada ? campanhaTexto(D, comp) : null;
          // próximas perguntas naturais: as outras competições e a campanha nesta
          const outras = ["Libertadores", "Copa do Brasil", "Brasileirão"].filter((k) => k !== comp).slice(0, 2).map((k) => `E ${naComp(k)}?`);
          const sugestoesExtra = [...(comp !== TODAS && COMP_ARQ[comp] ? [`Como foi o ${C.name} ${naComp(comp)}?`] : []), ...outras];
          return { sugestoesExtra, texto: `${ondeTxt[0].toUpperCase()}${ondeTxt.slice(1)}, ${empate.length ? "os artilheiros" : "o artilheiro"} do ${C.name} ${empate.length ? "são" : "é"} ${topo}.${depois.length ? ` Depois: ${lista(depois.map((b) => `${b.nome} (${b.g})`))}.` : ""}${total?.jogou ? ` O time fez ${pl(total.gp, "gol", "gols")} em ${pl(total.jogos, "jogo", "jogos")} na competição.` : ""}`, jogador: { id: a.id, nome: a.nome } };
        }
        // sem súmulas do clube (fora da Série A): a artilharia da própria competição
        const art = x?.d?.artilharia?.filter((b) => b.clube === C.id) || [];
        if (art.length) return { texto: `${naComp(comp)[0].toUpperCase()}${naComp(comp).slice(1)}, o artilheiro do ${C.name} é ${art[0].nome}, com ${pl(art[0].gols, "gol", "gols")}${art[0].jogos ? ` em ${pl(art[0].jogos, "jogo", "jogos")}` : ""}.` };
        return { texto: `Não tenho os gols do ${C.name} ${comp === TODAS ? "na temporada" : naComp(comp)} nas súmulas do site, então prefiro não chutar.` };
      }
      const A = (D.artilheiros || []).slice(0, 3);
      if (!A.length) return null;
      const tot = golsPor(D, TODAS)?.lista?.[0];
      return { texto: `O artilheiro do ${C.name} no Brasileirão é ${A[0].nome}, com ${pl(A[0].gols, "gol", "gols")}${A[0].jogos ? ` em ${A[0].jogos} jogos` : ""}.${A.length > 1 ? ` Depois: ${lista(A.slice(1).map((a) => `${a.nome} (${a.gols})`))}.` : ""}${tot && tot.g > 0 ? ` Na temporada, somando todas as competições, quem mais marcou foi ${tot.nome}, com ${pl(tot.g, "gol", "gols")}.` : ""}`,
        jogador: { id: A[0].id, nome: A[0].nome }, sugestoesExtra: [`E na Libertadores?`, `E na Copa do Brasil?`] };
    },
    // artilharia da competição inteira (não só do clube)
    "artilheiro-comp"(D, { comp }) {
      const d = D.comps?.[COMP_ARQ[comp]], A = d?.artilharia || [];
      if (!A.length) return { texto: `Não encontrei a artilharia ${daComp(comp)} nos dados do site agora.` };
      const meu = A.find((b) => b.clube === D.clube.id);
      const topo = A.filter((b) => b.gols === A[0].gols);
      return { texto: `${topo.length > 1 ? `A artilharia ${daComp(comp)}${d.temporada ? ` ${d.temporada}` : ""} está dividida: ${lista(topo.map((b) => `${b.nome} (${b.timeNome})`))}, com ${pl(A[0].gols, "gol", "gols")} cada` : `O artilheiro ${daComp(comp)}${d.temporada ? ` ${d.temporada}` : ""} é ${A[0].nome}, do ${A[0].timeNome}, com ${pl(A[0].gols, "gol", "gols")}${A[0].jogos ? ` em ${pl(A[0].jogos, "jogo", "jogos")}` : ""}`}.${meu ? ` Do ${D.clube.name}, quem mais marcou foi ${meu.nome}, com ${pl(meu.gols, "gol", "gols")}.` : ""}`,
        links: [[`Artilharia ${daComp(comp)}`, `#/copa/${COMP_ARQ[comp]}`]] };
    },
    // campanha numa competição, ou o resumo da temporada em todas
    campanha(D, { comp }) {
      if (comp && COMP_ARQ[comp]) { const c = campanhaTexto(D, comp); return c ? { texto: c.longo, links: [[`Página ${daComp(comp)}`, `#/copa/${COMP_ARQ[comp]}`]] } : null; }
      const partes = Object.keys(COMP_ARQ).map((k) => campanhaTexto(D, k)).filter((c) => c?.jogou).map((c) => c.curto);
      const liga = (D.pergunte && D.pergunte.responde(`posição do ${D.clube.name} no Brasileirão`)) || null;
      if (!partes.length && !liga?.ok) return null;
      return { semEnfeite: true, texto: `Resumo da temporada do ${D.clube.name}:${liga?.ok ? `\n• Brasileirão: ${liga.texto}` : ""}${partes.map((p) => `\n• ${p}`).join("")}` };
    },
    jogador(D, { jog, comp }) {
      if (!jog) return null;
      const per = periodo(D), u = uso(per.jogos).find((x) => x.id === jog.id), art = (D.artilheiros || []).find((a) => a.id === jog.id);
      // gols por competição (súmulas): "16 no Brasileirão, 7 no Mineiro e 3 na Copa do Brasil"
      const E = D.estat, p = E?.jogadores?.[jog.id];
      let porComp = "";
      if (p) {
        const i = (c) => E.campos.indexOf(c), soma = {};
        for (const r of p.jogos || []) if (r[i("min")] > 0) { const k = r[i("comp")]; soma[k] = soma[k] || { g: 0, j: 0 }; soma[k].g += +r[i("g")] || 0; soma[k].j++; }
        if (comp && comp !== TODAS) {
          const k = Object.keys(soma).find((c) => mesmaComp(c, comp)), s = k && soma[k];
          return { texto: s ? `${jog.nome} ${naComp(comp)}: ${pl(s.j, "jogo", "jogos")} e ${pl(s.g, "gol", "gols")}.` : `${jog.nome} não jogou ${naComp(comp)} pelo ${D.clube.name} nas súmulas do site.`, jogador: { id: jog.id, nome: jog.nome } };
        }
        // gols de cada competição pela mesma conta da artilharia (súmulas + artilharia da competição)
        for (const k of Object.keys(soma)) { const y = golsNaComp(D, k)?.lista.find((a) => a.id === jog.id); if (y && y.g > soma[k].g) soma[k].g = y.g; }
        const gs = Object.entries(soma).filter(([, s]) => s.g > 0).sort((a, b) => b[1].g - a[1].g);
        if (gs.length) porComp = `; gols: ${lista(gs.map(([k, s]) => `${s.g} ${naComp(k)}`))}`;
      }
      if (!u) return { texto: `${jog.nome} está no elenco do ${D.clube.name}, mas não aparece nas súmulas dos jogos considerados.`, jogador: { id: jog.id, nome: jog.nome } };
      const lin = Object.entries(u.pos).sort((a, b) => b[1] - a[1])[0];
      return { texto: `${jog.nome}: ${pl(u.jogos, "jogo", "jogos")} (${u.titular} como titular, cerca de ${u.min.toLocaleString("pt-BR")} minutos)${lin ? `, quase sempre ${NOME_LINHA[lin[0]]}` : ""}${porComp || (art ? `; ${pl(art.gols, "gol", "gols")} no Brasileirão` : "")}.`, jogador: { id: jog.id, nome: jog.nome } };
    },
  };
  function sugestoes(D) {
    const T = D.tecnico?.nome;
    return [`Me manda a última escalação do ${D.clube.name} em PDF`, `Qual é a escalação padrão do ${D.clube.name}?`, T ? `Qual é o jogador mais utilizado pelo ${T}?` : "Quem é o jogador mais utilizado?", "Quem deu mais assistências?", "Como foi o último jogo?", "Quem tem a melhor nota média?", "Em que esquema o time joga?", `Quando o ${D.clube.name} joga?`];
  }

  const api = { responde, respondeCompleto, verifica, prepara, campanhaTexto, golsPor, padrao, uso, formacoes, periodo, sugestoes, ultimoJogo, relatorioUltimo, numerosDe, perfilDe, tecnicoDe, saudacao, _norm: norm };
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof document === "undefined") { raiz.TECNICO = api; return; }

  /* =====================================================================
     navegador: clube do coração, botão com a foto do técnico e a conversa
     ===================================================================== */
  const esc = (s) => window.SEG.esc(s);
  const CHAVE = "placar:coracao";
  const coracao = () => { try { return localStorage.getItem(CHAVE) || ""; } catch { return ""; } };
  const clubeDe = (id) => window.PD?.byId?.[id] || window.CLUBES_EXTRA?.[id] || null;
  const memKey = (id) => `placar:tecnico-mem:${id}`;
  const memLe = (id) => { try { return JSON.parse(sessionStorage.getItem(memKey(id)) || "null") || { turnos: [] }; } catch { return { turnos: [] }; } };
  const memGrava = (id, m) => { try { m.turnos = m.turnos.slice(-12); sessionStorage.setItem(memKey(id), JSON.stringify(m)); } catch { /* sem armazenamento */ } };

  async function dados(id) {
    const PD = window.PD, carrega = (n) => window.DADOS.carrega(n).catch(() => null);
    // clube de uma liga de fora: a liga (jogos, elenco, súmulas) e a lista de técnicos do mundo vêm antes
    const fora0 = clubeDe(id);
    if (fora0?.liga || fora0?.mundo) await Promise.all([window.CLUBES_LIGAS?.prepara(id).catch(() => null), window.TECNICOS_MUNDO ? null : carrega("tecnicos-mundo")]);
    const c = clubeDe(id), serieA = !!PD.byId[id] && !c.liga, fora = !!(c.liga || c.mundo), comSumulas = serieA || fora;
    const [ej, cf, , , , , jog, rx, ld, dmD] = await Promise.all([comSumulas ? carrega(`escalacoes-jogos/${id}`) : null, window.CLUB_FORM ? null : carrega("club-form"), window.TECNICOS ? null : carrega("tecnicos"), window.TITULOS ? null : carrega("titulos"),
      window.PLAYER_STATS ? null : carrega("player-stats"), serieA || window.ESCALACOES_COMP ? null : carrega("escalacoes-comp"),
      serieA ? carrega(`jogadores/${id}`) : null,
      // resultados do time: raio-x (casa/fora, gols por faixa) e tabela do Brasileirão
      window.RAIO_X ? null : carrega("raio-x"), window.LIVE_DATA?.standings ? null : carrega("live-data"), window.DM ? null : carrega("departamento-medico")]);
    const clubForm = window.CLUB_FORM || cf, raioX = window.RAIO_X || rx, liveData = window.LIVE_DATA?.standings ? window.LIVE_DATA : ld, dmTodos = window.DM || dmD;
    const form = Object.fromEntries((clubForm?.clubs?.[id]?.all || []).map((j) => [j.id, j]));
    let jogos = [];
    if (ej) jogos = Object.entries(ej).map(([jid, j]) => ({ id: jid, date: form[jid]?.date, comp: form[jid]?.comp, adv: form[jid]?.opp, casa: form[jid] ? !!form[jid].home : null, gf: form[jid]?.gf, gc: form[jid]?.ga, f: j.f, xi: j.xi || [], entraram: j.entraram || [] }));
    else if (c?.espn && window.ESCALACOES_COMP?.times?.[c.espn]) {
      const t = window.ESCALACOES_COMP.times[c.espn], nomes = Object.fromEntries(t.jogadores.map((p) => [p[4], p]));
      jogos = [{ id: "ultimo", date: t.data, f: t.formation, xi: t.xi.map(([l, pid]) => [l, pid, nomes[pid]?.[1] || "?", nomes[pid]?.[2] === "G" ? "G" : nomes[pid]?.[2] === "D" ? "CD" : nomes[pid]?.[2] === "F" ? "F" : "CM"]), entraram: [] }];
    }
    jogos.sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
    const elenco = comSumulas ? (window.SQUADS?.[id] || []).map(([n, nome, pos, idade, pid]) => ({ id: String(pid), nome, pos, idade })) : [];
    const vistos = new Set(elenco.map((p) => p.id));
    for (const j of jogos) for (const [, pid, nome] of j.xi) if (!vistos.has(pid)) { vistos.add(pid); elenco.push({ id: pid, nome }); }
    const artC = (window.PLAYER_STATS?.artilhariaClubes?.[id] || []).map((a) => ({ id: String(a.id), nome: a.name, gols: a.golsClube ?? a.gols, jogos: a.jogos }));
    const nTit = window.PERGUNTE?._norm || norm;
    const titulos = [];
    for (const comp of Object.values(window.TITULOS?.comps || {})) {
      const x = comp.clubes.find((k) => (k.clube && k.clube === id) || nTit(k.nome).trim() === nTit(c.name).trim() || nTit(k.nome).includes(nTit(c.name).trim()));
      if (x && x.titulos > 0) titulos.push({ comp: comp.nome, titulos: x.titulos, anos: x.anos }); // zero títulos não é título
    }
    const rival = c.rival && clubeDe(c.rival);
    let pergunte = null;
    if (window.PERGUNTE?.dados) { const pd = await window.PERGUNTE.dados().catch(() => null); if (pd) pergunte = { clubes: pd.clubes, clubesNa: window.PERGUNTE.clubesNa, responde: (q) => window.PERGUNTE.responde(q, pd) }; }
    // números de cada jogador em cada jogo (súmulas): para rankings, números de jogador e o PDF da última partida
    const estat = jog?.jogadores ? { campos: jog.campos, jogadores: jog.jogadores } : null;
    if (estat) for (const [pid, p] of Object.entries(estat.jogadores)) if (!vistos.has(pid)) { vistos.add(pid); elenco.push({ id: pid, nome: p.n }); }
    const tecnico = tecnicoDe(id);
    // quem não está na Série A da temporada (os que sobem, até a virada; os que caíram, depois dela): tabela da Série B
    let tabela = liveData?.standings || [], tabelaNome = null;
    if (!fora && !tabela.some((r) => r[0] === id)) {
      const B = window.COMPETICOES?.["serie-b"] || await carrega("competicoes/serie-b"), linhas = (B?.grupos?.length === 1 ? B.grupos[0].linhas : B?.geral) || [];
      const idDe = (r) => r.clube || window.CLUBES_ACESSO?.deTime(r)?.id || r.nome;
      if (linhas.some((r) => idDe(r) === id)) { tabela = linhas.map((r) => [idDe(r), r.p, r.j, r.v, r.e, r.d, r.gp, r.gc]); tabelaNome = `Série B de ${B.temporada}`; }
    }
    return { clube: { ...c, id, name: c.name, serieA, fora, rivalNome: rival?.name, motto: window.SCENES?.motto?.(id) || null }, tecnico, perfil: perfilDe(jogos, tecnico, elenco), jogos, elenco, artilheiros: artC, titulos, pergunte, estat,
      resultados: clubForm?.clubs?.[id]?.all || [], tabela, tabelaNome, raiox: raioX?.clubs?.[id] || null,
      artilheirosBR: window.PLAYER_STATS?.artilheiros || [], nomeDe: (x) => clubeDe(x)?.name || x, dm: dmTodos?.clubs?.[id] || null,
      api: apiAssistente(id) };
  }
  /* API do assistente (worker/assistente.mjs): temporadas passadas e pesquisa em assunto amplo. Só leva o id do clube,
     o ano ou o texto da pergunta; nada da conta do torcedor. Tempo-limite curto para a conversa não travar. */
  function apiAssistente(id) {
    const base = ((window.PLACAR_CONFIG && window.PLACAR_CONFIG.api) || "").replace(/\/+$/, "");
    if (!base) return null;
    const pega = async (caminho, ms = 9000) => {
      const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), ms);
      try { const r = await fetch(`${base}${caminho}`, { signal: ctrl.signal }); return r.ok ? await window.SEG.json(r) : null; } catch { return null; } finally { clearTimeout(t); }
    };
    return {
      temporada: (ano) => pega(`/assistente/temporada?clube=${encodeURIComponent(id)}&ano=${encodeURIComponent(ano)}`),
      pesquisa: (q) => pega(`/assistente/pesquisa?clube=${encodeURIComponent(id)}&q=${encodeURIComponent(String(q).slice(0, 200))}`, 7000),
    };
  }

  const iniciais = (n) => String(n || "?").split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  function rosto(id, tam = 56) {
    const T = tecnicoDe(id), c = clubeDe(id), cor = window.GFX.display(c);
    if (T?.foto && (T.foto.fonte !== "Transfermarkt" || /^https:\/\/img\.a\.transfermarkt\.technology\/portrait\//.test(T.foto.src))) return `<img class="tc-rosto" src="${esc(window.SEG.url(T.foto.src))}" alt="" width="${tam}" height="${tam}" decoding="async" referrerpolicy="no-referrer"/>`;
    return `<span class="tc-rosto tc-ini" style="--c1:${cor};--on:${window.GFX.onColor(cor)}">${esc(iniciais(T?.nome || c.name))}</span>`;
  }
  let botao = null, painel = null, D = null, carregando = null, pensando = false;
  function boasVindas(id) {
    const c = clubeDe(id), T = tecnicoDe(id), oi = saudacao(T);
    const motto = window.SCENES?.motto?.(id), ap = c.nick && c.nick !== c.name && c.nick !== c.oficial ? c.nick : c.name, fem = /^[^ ]+a\b/i.test(ap), plu = (c.liga || c.mundo) && plural(ap);
    return `<li class="tc-r"><p>${motto ? `${esc(motto.replace(/[.!]+$/, ""))}! ` : ""}${oi ? `${esc(oi)}! ` : ""}Fala, torcedor ${plu ? "dos" : fem ? "da" : "do"} ${esc(ap)}! Sou o assistente do ${esc(c.name)} no Entre Linhas${T?.nome ? `, com os números do time do ${esc(T.nome)}` : ""}. Pergunte sobre escalação, jogadores, artilharia e campanha em cada competição, a última partida (até em PDF), história ou a tabela${Reconhece ? ", escrevendo ou pelo microfone" : ""}.</p></li>`;
  }
  const mostraSugestoes = (lista) => { const el = painel?.querySelector(".tc-sug"); if (el) el.innerHTML = lista.slice(0, 4).map((s) => `<button type="button" data-tc-sug>${esc(s)}</button>`).join(""); };
  // o campo cresce com o texto (até 5 linhas; depois rola por dentro), sem esconder o que foi digitado
  function ajustaCampo(el) { if (!el.value) { el.style.height = ""; el.style.overflowY = "hidden"; return; } el.style.height = "auto"; el.style.height = `${Math.min(el.scrollHeight, 132)}px`; el.style.overflowY = el.scrollHeight > 132 ? "auto" : "hidden"; }
  // nova conversa: apaga a memória curta (nome, assunto, jogador citado) e começa do zero
  function novaConversa() {
    const id = coracao();
    try { sessionStorage.removeItem(memKey(id)); } catch { /* sem armazenamento */ }
    rec?.stop(); if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    const lista = painel.querySelector(".tc-conversa");
    lista.innerHTML = boasVindas(id);
    mostraSugestoes(D ? sugestoes(D) : []);
    const campo = painel.querySelector(".tc-campo"); campo.value = ""; ajustaCampo(campo); campo.focus({ preventScroll: true });
    if (window.PAINEL?.uso) window.PAINEL.uso("tecnico-nova-conversa");
  }
  function desenhaBotao() {
    const id = coracao(), c = clubeDe(id);
    if (!c) { botao?.remove(); botao = null; painel?.remove(); painel = null; return; }
    const T = tecnicoDe(id);
    if (!botao) { botao = document.createElement("button"); botao.type = "button"; botao.className = "tc-botao"; document.body.appendChild(botao); botao.addEventListener("click", alterna); }
    botao.style.setProperty("--c1", window.GFX.display(c));
    botao.setAttribute("aria-label", `Conversar com o assistente do ${c.name}${T ? ` (${T.nome})` : ""}`);
    botao.innerHTML = `${rosto(id)}<span class="tc-escudo">${c.logo ? window.GFX.crest(c, 22) : window.GFX.crestOutro(c.name, c.logo, 22, c.colors)}</span>`;
  }
  function alterna() { if (painel && !painel.hidden) fechaPainel(); else abrePainel(); }
  function fechaPainel() { if (!painel) return; rec?.stop(); if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); painel.hidden = true; botao?.setAttribute("aria-expanded", "false"); botao?.focus({ preventScroll: true }); }
  async function abrePainel() {
    const id = coracao(), c = clubeDe(id);
    if (!c) return;
    const T = window.TECNICOS?.[id];
    if (!painel) {
      painel = document.createElement("section");
      painel.className = "tc-painel"; painel.setAttribute("role", "dialog"); painel.setAttribute("aria-label", "Assistente do clube do coração");
      document.body.appendChild(painel);
      painel.addEventListener("click", (e) => {
        if (e.target.closest("[data-tc-fecha]")) return fechaPainel();
        if (e.target.closest("[data-tc-nova]")) return novaConversa();
        if (e.target.closest("[data-tc-troca]")) { fechaPainel(); return escolheCoracao(); }
        const s = e.target.closest("[data-tc-sug]"); if (s) pergunta(s.textContent);
        if (e.target.closest("[data-tc-pdf]")) baixaPdf();
        if (e.target.closest("[data-tc-mic]")) alternaMic();
        const som = e.target.closest("[data-tc-som]");
        if (som) { const liga = !vozLigada(); try { localStorage.setItem(VOZ, liga ? "1" : "0"); } catch { /* sem armazenamento */ } som.setAttribute("aria-pressed", liga); som.innerHTML = GFX.icone(liga ? "som" : "mudo", 18); som.setAttribute("aria-label", `${liga ? "Desligar" : "Ligar"} a resposta em voz alta`); if (!liga) speechSynthesis.cancel(); }
      });
      painel.addEventListener("submit", (e) => { e.preventDefault(); const i = painel.querySelector(".tc-campo"); const v = i.value.trim(); if (v && !pensando) { i.value = ""; ajustaCampo(i); pergunta(v); } });
      painel.addEventListener("keydown", (e) => {
        if (e.key === "Escape") return fechaPainel();
        // Enter envia; Shift+Enter quebra a linha (no celular o teclado mostra "enviar")
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.target.matches(".tc-campo")) { e.preventDefault(); painel.querySelector(".tc-form").requestSubmit(); }
      });
      painel.addEventListener("input", (e) => { if (e.target.matches(".tc-campo")) ajustaCampo(e.target); });
    }
    painel.style.setProperty("--c1", window.GFX.display(c));
    painel.innerHTML = `<header class="tc-topo">${rosto(id, 44)}<div><b>${esc(T?.nome || `Assistente do ${c.name}`)}</b><small>${T?.nome ? `Técnico do ${esc(c.name)}${T.status === "saida-anunciada" ? " · saída anunciada" : ""} · ` : ""}assistente do Entre Linhas</small></div>
        ${podeFalar ? `<button type="button" class="tc-som" data-tc-som aria-pressed="${vozLigada()}" aria-label="${vozLigada() ? "Desligar" : "Ligar"} a resposta em voz alta" title="Resposta em voz alta quando você pergunta pelo microfone">${GFX.icone(vozLigada() ? "som" : "mudo", 18)}</button>` : ""}
        <button type="button" class="tc-nova" data-tc-nova aria-label="Nova conversa (apaga esta conversa)" title="Nova conversa"><svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v5h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <button type="button" class="tc-x" data-tc-fecha aria-label="Fechar">×</button></header>
      <ol class="tc-conversa" aria-live="polite"></ol>
      <div class="tc-sug"></div>
      <form class="tc-form"><textarea class="tc-campo" rows="1" maxlength="300" autocomplete="off" enterkeyhint="send" placeholder="${Reconhece ? "Fale ou escreva" : "Pergunte"} sobre o ${esc(c.name)}…" aria-label="Sua pergunta"></textarea>${Reconhece ? `<button type="button" class="tc-mic" data-tc-mic aria-pressed="false" aria-label="Perguntar falando (microfone)" title="Perguntar falando"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>` : ""}<button type="submit" aria-label="Enviar">${GFX.icone("enviar", 18)}</button></form>
      <p class="tc-nota">Respostas com os dados do site, por regras; não é o técnico de verdade. ${T?.foto ? (T.foto.fonte === "Transfermarkt" ? "Foto: Transfermarkt. " : `Foto: ${esc(T.foto.autor)} · ${esc(T.foto.licenca)} · Commons. `) : ""}<button type="button" class="tc-link" data-tc-troca>Trocar clube do coração</button></p>`;
    painel.hidden = false;
    botao?.setAttribute("aria-expanded", "true");
    const mem = memLe(id), lista = painel.querySelector(".tc-conversa");
    if (!mem.turnos.length) lista.innerHTML = boasVindas(id);
    else for (const x of mem.turnos) lista.insertAdjacentHTML("beforeend", turnoHTML(x.q, x.r));
    lista.scrollTop = lista.scrollHeight;
    carregando = carregando || dados(id).then((d) => (D = d)).catch(() => null);
    await carregando;
    mostraSugestoes(D ? sugestoes(D) : []);
    if (matchMedia("(pointer: fine)").matches) painel.querySelector(".tc-campo")?.focus({ preventScroll: true });
  }
  const turnoHTML = (q, r) => `<li class="tc-q"><p>${esc(q)}</p></li><li class="tc-r${r.ok ? "" : " tc-nao"}"><p>${esc(r.texto).replace(/\n/g, "<br>")}</p>${r.pdf ? `<p class="tc-links"><button type="button" class="tc-pdf" data-tc-pdf>⬇ Baixar o PDF da última escalação</button></p>` : ""}${r.links?.length ? `<p class="tc-links">${r.links.map(([t, h]) => `<a href="${esc(window.SEG.url(h))}"${/^https?:/.test(h) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${esc(t)} ›</a>`).join("")}</p>` : ""}</li>`;
  // PDF da última escalação, montado aqui mesmo (js/pdf-mini.js), com as cores do clube
  function baixaPdf() {
    const rel = D && relatorioUltimo(D);
    if (!rel || !window.PDF_MINI) return;
    const blob = window.PDF_MINI.relatorio(rel, { cor: window.GFX.display(clubeDe(coracao())) });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = rel.arquivo;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    if (window.PAINEL?.uso) window.PAINEL.uso("tecnico-pdf");
  }
  /* ---------- microfone: a pergunta falada (reconhecimento de voz do próprio navegador, em português) ----------
     O navegador pede a permissão do microfone na primeira vez. No Chrome e no Edge o áudio é transcrito pelo serviço de
     voz do navegador; o site recebe só o texto. Sem suporte (Firefox, por exemplo), o botão nem aparece. */
  const Reconhece = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const podeFalar = typeof window !== "undefined" && "speechSynthesis" in window;
  const VOZ = "cazestats:tc-voz"; // fora do prefixo "placar:": não sincroniza
  const vozLigada = () => { try { return localStorage.getItem(VOZ) !== "0"; } catch { return true; } };
  let rec = null, perguntouFalando = false;
  function alternaMic() {
    const bt = painel?.querySelector("[data-tc-mic]"), input = painel?.querySelector(".tc-campo");
    if (!bt || !Reconhece) return;
    if (rec) { rec.stop(); return; }
    speechSynthesis?.cancel?.();
    rec = new Reconhece();
    rec.lang = "pt-BR"; rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = false;
    let final = "";
    const fim = () => { bt.classList.remove("ouvindo"); bt.setAttribute("aria-pressed", "false"); bt.setAttribute("aria-label", "Perguntar falando (microfone)"); input.placeholder = `Fale ou escreva sobre o ${clubeDe(coracao())?.name || "clube"}…`; rec = null; };
    rec.onstart = () => { bt.classList.add("ouvindo"); bt.setAttribute("aria-pressed", "true"); bt.setAttribute("aria-label", "Parar de ouvir"); input.value = ""; input.placeholder = "Ouvindo… pode falar"; };
    rec.onresult = (ev) => {
      let parcial = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) { const r = ev.results[i]; if (r.isFinal) final += r[0].transcript; else parcial += r[0].transcript; }
      input.value = (final + parcial).trim(); ajustaCampo(input);
    };
    rec.onerror = (ev) => {
      const msg = ev.error === "not-allowed" || ev.error === "service-not-allowed" ? "Não tenho permissão para usar o microfone. Libere o microfone para este site nas configurações do navegador (o cadeado ao lado do endereço) e tente de novo."
        : ev.error === "no-speech" ? "Não ouvi nada. Toque no microfone e fale a pergunta." : ev.error === "audio-capture" ? "Não encontrei um microfone neste aparelho." : ev.error === "network" ? "O reconhecimento de voz precisa de internet. Tente de novo ou escreva a pergunta." : "";
      if (msg) painel.querySelector(".tc-conversa").insertAdjacentHTML("beforeend", `<li class="tc-r tc-nao"><p>${esc(msg)}</p></li>`);
    };
    rec.onend = () => { fim(); const q = final.trim(); if (q) { input.value = ""; perguntouFalando = true; pergunta(q); } };
    try { rec.start(); } catch { fim(); }
  }
  // resposta em voz alta (só quando a pergunta veio pelo microfone e o som está ligado)
  function fala(texto) {
    if (!podeFalar || !vozLigada()) return;
    const limpo = String(texto).replace(/https?:\/\/\S+/g, "").replace(/[“”"()]/g, "").replace(/\s·\s/g, ", ").replace(/\n/g, ". ").slice(0, 600);
    const u = new SpeechSynthesisUtterance(limpo);
    u.lang = "pt-BR"; u.rate = 1.04;
    const voz = speechSynthesis.getVoices().find((v) => /^pt(-|_)BR/i.test(v.lang)) || speechSynthesis.getVoices().find((v) => /^pt/i.test(v.lang));
    if (voz) u.voice = voz;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }
  async function pergunta(q) {
    if (pensando) return;
    pensando = true;
    const id = coracao(), lista = painel.querySelector(".tc-conversa"), enviar = painel.querySelector('.tc-form [type="submit"]');
    if (enviar) enviar.disabled = true;
    lista.insertAdjacentHTML("beforeend", `<li class="tc-q"><p>${esc(q)}</p></li><li class="tc-r tc-pensa" aria-label="Pensando"><p><span></span><span></span><span></span></p></li>`);
    lista.scrollTop = lista.scrollHeight;
    if (!D) { carregando = carregando || dados(id).then((d) => (D = d)); await carregando.catch(() => null); }
    const mem = memLe(id);
    let r;
    // busca os dados que a pergunta pede (ex.: a competição citada) e depois responde
    // caminho completo: busca os dados, responde, o verificador relê e, se preciso, consulta a pesquisa da API
    try { r = await respondeCompleto(q, D, mem); } catch { r = { ok: false, texto: "Não consegui ler os dados agora. Tente de novo." }; }
    pensando = false;
    if (enviar) enviar.disabled = false;
    lista.querySelector(".tc-pensa")?.remove();
    lista.lastElementChild?.remove(); // a pergunta entra de novo junto com a resposta
    lista.insertAdjacentHTML("beforeend", turnoHTML(q, r));
    lista.scrollTop = lista.scrollHeight;
    memGrava(id, { ...mem, ...(r.memoria || {}), turnos: [...mem.turnos, { q, r: { ok: r.ok, texto: r.texto, links: r.links, pdf: !!r.pdf } }] });
    const sug = [...(r.sugestoesExtra || []), ...(r.sugestoes || [])];
    if (sug.length) mostraSugestoes(sug);
    if (r.pdf) baixaPdf(); // pediu o PDF: já baixa (o botão na conversa baixa de novo)
    if (perguntouFalando) { perguntouFalando = false; fala(r.texto); }
    if (window.PAINEL?.uso) window.PAINEL.uso(r.ok ? "tecnico" : "tecnico-sem-resposta");
  }

  /* clube do coração de uma liga de fora: o módulo das ligas, o clube e a lista de técnicos do mundo (arquivos pequenos) */
  async function preparaFora(id) {
    if (!id) return;
    if (!clubeDe(id) && window.MUNDO?.ids?.length) {
      await window.MODULOS?.carrega(["clubes-ligas"]).catch(() => null);
      await window.CLUBES_LIGAS?.prepara(id).catch(() => null);
    }
    const c = clubeDe(id);
    if ((c?.liga || c?.mundo) && !window.TECNICOS_MUNDO) await window.DADOS?.carrega("tecnicos-mundo").catch(() => null);
  }
  /* clube do coração: perguntado logo depois de entrar na conta (e trocável no painel do assistente) */
  function escolheCoracao() {
    if (!window.ESCOLHE_CLUBE) return;
    window.ESCOLHE_CLUBE.abre({
      titulo: "Qual é o seu clube do coração?", dica: "O técnico dele fica no canto da tela para responder suas perguntas sobre o time.",
      itens: window.ESCOLHE_CLUBE.itensSite(), atual: coracao(),
      aoEscolher: async (id) => { try { localStorage.setItem(CHAVE, id); } catch { /* sem armazenamento */ } D = null; carregando = null; await preparaFora(id); desenhaBotao(); setTimeout(abrePainel, 250); },
    });
  }
  // a pergunta do clube do coração: com a conta aberta e sem clube escolhido, uma vez por aparelho. Também ao abrir a
  // página (e não só no evento de login): ao entrar, a conta sincroniza e, se trouxe dados de outro aparelho, a página
  // recarrega, e a pergunta aberta antes do recarregamento sumia junto
  const PERGUNTOU = "cazestats:coracao-perguntado"; // fora do prefixo "placar:": não sincroniza
  async function perguntaSePrecisa() {
    if (!window.CONTA?.sessao?.() || coracao()) return;
    try { if (localStorage.getItem(PERGUNTOU)) return; localStorage.setItem(PERGUNTOU, String(Date.now())); } catch { return; }
    await window.DADOS?.carrega("tecnicos").catch(() => null);
    escolheCoracao();
  }
  async function inicia() {
    const id = coracao();
    if (id && !window.TECNICOS) await window.DADOS?.carrega("tecnicos").catch(() => null);
    await preparaFora(id);
    desenhaBotao();
    setTimeout(perguntaSePrecisa, 1500); // depois da abertura da página
  }
  window.addEventListener("conta:mudou", async () => {
    await perguntaSePrecisa();
    desenhaBotao();
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", inicia); else inicia();
  raiz.TECNICO = { ...api, escolheCoracao, abrePainel };
})(typeof window !== "undefined" ? window : globalThis);
