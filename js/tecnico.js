/* © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins. */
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
    ["ultima-escalacao", /ultim[ao]s? (escalac|time|onze|formac)|escalacao do ultimo|time do ultimo jogo|quem jogou (no|o) ultimo|escalacao (da|na) ultima/],
    ["ultimo-jogo", /ultimo jogo|ultima partida|como foi o jogo|resultado do ultimo|ultimo resultado|como (o time )?foi no ultimo/],
    ["escalacao", /escala|time (titular|base|padrao|ideal)|onze (inicial|titular)|\bxi\b|quem (sao os titulares|joga de titular)|time que (mais )?joga/],
    ["mais-utilizado", /mais (utilizado|usado|escalado|aproveitado|jogou|jogos|minutos)|joga mais|titular absoluto|quem (o tecnico )?(mais )?(confia|usa)|homem de confianca|mais vezes/],
    ["formacao", /esquema|formac|sistema|desenho tatico|\b[345]-[0-9](-[0-9]){1,3}\b|como (o time |ele )?(joga|atua)|estilo de jogo|tatica/],
    ["titulos", /titulos|quantos titulos|conquistas|tacas|vezes campeao|ja foi campeao/],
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
  const naComp = (c) => (/^(Libertadores|Copa do Brasil|Sul-Americana)$/.test(c) ? `na ${c}` : `no ${c}`);
  const statDe = (t) => ESTAT.find(([re]) => re.test(t)) || null;
  const compDe = (t) => COMPS.find(([re]) => re.test(t))?.[1] || null;
  const num = (v, casas = 0) => (casas ? v.toFixed(casas).replace(".", ",") : Math.round(v).toLocaleString("pt-BR"));
  // soma de um campo de um jogador (todas as competições ou uma), com jogos e minutos
  function numerosDe(p, campos, campo, comp) {
    const i = (c) => campos.indexOf(c);
    const linhas = (p.jogos || []).filter((r) => r[i("min")] > 0 && (!comp || r[i("comp")] === comp || (comp === "estadual" && /Mineiro|Carioca|Paulista|Gaúcho|Paulistão|Gauchão/.test(r[i("comp")]))));
    const jogos = linhas.length, min = linhas.reduce((s, r) => s + (r[i("min")] || 0), 0);
    if (campo === "nota") { const ns = linhas.map((r) => r[i("nota")]).filter((x) => typeof x === "number"); return { valor: ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : null, jogos: ns.length, min }; }
    if (campo === "min") return { valor: min, jogos, min };
    return { valor: linhas.reduce((s, r) => s + (+r[i(campo)] || 0), 0), jogos, min };
  }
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
  const doApelido = (C) => `${feminino(apelido(C)) ? "da" : "do"} ${apelido(C)}`;
  const oApelido = (C) => `${feminino(apelido(C)) ? "a" : "o"} ${apelido(C)}`;
  const torcedor = (C) => `torcedor ${doApelido(C)}`;
  function humaniza(r, D, q, mem) {
    if (!r?.ok || !r.texto || r.semEnfeite) return r;
    const tipo = ["escalacao", "formacao", "mais-utilizado"].includes(r.intencao) ? "opiniao" : ["ranking", "stat-jogador", "jogador", "artilheiro-clube"].includes(r.intencao) ? "dado" : "fato";
    const abre = escolhe(ABRE[tipo], `${q}|${(mem.turnos || []).length}`);
    const nome = mem.nome && hash(q) % 3 === 0 ? `${mem.nome}, ` : "";
    const inicio = nome ? `${nome}${abre ? abre[0].toLowerCase() + abre.slice(1) : ""}` : abre;
    // "Olha só: o jogador..." (artigo e palavras comuns em minúscula; nome próprio fica como está)
    const corpo = inicio && /: $/.test(inicio) && /^(O|A|Os|As|Na|No|Nos|Nas|Com|Em|Ainda|Desde|Nenhum|Nenhuma|Quem|Mais|Não) /.test(r.texto) ? r.texto[0].toLowerCase() + r.texto.slice(1) : r.texto;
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
    if (/tudo bem|como (voce )?(esta|vai)|beleza\?|blz/.test(t) && t.trim().split(" ").length <= 5)
      return { ok: true, intencao: "papo", texto: `Tudo ótimo por aqui, sempre de olho no ${C.name}! E aí, quer saber de escalação, de algum jogador ou do próximo jogo?`, memoria: mem, sugestoes: sugestoes(D) };
    if (/\bvoce e (o )?(proprio )?(tecnico|treinador)|voce e (humano|real|uma ia|um robo|robo)|(tecnico|treinador) de verdade\?/.test(t))
      return { ok: true, intencao: "quem-sou", texto: `Não sou o ${T?.nome || "técnico"} de verdade: sou o assistente do ${C.name} aqui no Entre Linhas. Respondo com os números das súmulas e os dados do site, e quando não sei, eu digo.`, memoria: mem };
    if (/^ ?(oi|ola|bom dia|boa tarde|e ai|salve|opa|fala)\b/.test(t) && t.trim().split(" ").length <= 4)
      return { ok: true, intencao: "oi", texto: `${C.motto ? `${C.motto.replace(/[.!]+$/, "")}! ` : ""}${escolhe(["Fala", "E aí", "Salve", "Olá"], t + (mem.turnos || []).length)}, ${mem.nome || torcedor(C)}! Sou o assistente do ${C.name} aqui no Entre Linhas${T?.nome ? `, com a ficha do time do ${T.nome}` : ""}. Pergunte sobre escalação, números de jogador, a última partida (até em PDF), história ou a tabela.`, memoria: mem, sugestoes: sugestoes(D) };
    return null;
  }

  function responde(pergunta, D, mem = {}) {
    const q = String(pergunta || "").trim().slice(0, 240);
    const t = norm(q), C = D.clube, T = D.tecnico, nomeT = T?.nome || "o técnico";
    if (q.length < 2) return { ok: false, texto: `Pergunte algo sobre o ${C.name}.`, sugestoes: sugestoes(D) };
    const papo = conversa(t, D, mem);
    if (papo) return papo;
    let intencao = INTENCOES.find(([, re]) => re.test(t))?.[0] || null;
    // "o artilheiro do Brasileirão" é a artilharia geral (Pergunte ao Entre Linhas), não a do clube
    const doClube = /\b(time|clube|elenco|nosso|equipe)\b/.test(t) || t.includes(norm(C.name).trim()) || (C.nick && t.includes(norm(C.nick).trim()));
    if (intencao === "artilheiro-clube" && /brasileirao|campeonato|da liga|competicao|geral|do pais/.test(t) && !doClube) intencao = null;
    let jog = jogadorNa(q, D);
    if (!jog && PRONOME.test(t) && mem.jogador) jog = (D.elenco || []).find((p) => p.id === mem.jogador.id) || null;
    // "e o ataque?", "e a defesa?" depois de uma escalação
    const setor = /\b(ataque|atacantes|frente)\b/.test(t) ? "A" : /\b(defesa|zaga|zagueiros|laterais)\b/.test(t) ? "D" : /\b(meio|meio-campo|volantes|meias)\b/.test(t) ? "M" : /\bgol(eiro)?\b/.test(t) && !/gols/.test(t) ? "G" : null;
    if (!intencao && setor && mem.tema === "escalacao") intencao = "escalacao";
    if (jog && (!intencao || intencao === "jogador" || intencao === "artilheiro-clube" && PRONOME.test(t) || intencao === "mais-utilizado" && /\bele\b|quantos/.test(t))) intencao = "jogador";
    // "ele" sem jogador citado antes: pergunta de quem se fala (em vez de responder outra coisa)
    if (!jog && PRONOME.test(t) && !mem.jogador && (!intencao || intencao === "jogador"))
      return { ok: false, intencao: "jogador", texto: `De qual jogador? Escreva o nome (ex.: "quantos jogos o ${(D.elenco?.[0]?.nome || "camisa 10").split(" ")[0]} fez?").`, memoria: mem };
    // números: "quem deu mais assistências?" (ranking do elenco) e "quantos desarmes o Gerson tem?" (do jogador)
    const st = statDe(t), comp = compDe(t);
    if (st && D.estat && !["pdf", "ultima-escalacao", "ultimo-jogo", "titulos", "historia"].includes(intencao)) {
      if (jog && (st[1] !== "g" || /quantos|quantas|tem|fez|deu|media/.test(t))) intencao = "stat-jogador";
      else if (!jog && /quem|mais|melhor|maior|lider|top|ranking|menos/.test(t) && !(intencao === "artilheiro-clube" && !comp)) intencao = "ranking";
    }
    const fn = intencao && R[intencao];
    if (fn) {
      const r = fn(D, { t, jog, setor, nomeT, st, comp, mem });
      const memoria = { ...mem, tema: intencao, jogador: r?.jogador || (["jogador", "stat-jogador"].includes(intencao) && jog ? { id: jog.id, nome: jog.nome } : mem.jogador) };
      if (r) return humaniza({ ok: true, intencao, ...r, memoria }, D, q, mem);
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
      const L = Object.entries(E.jogadores || {}).map(([id, p]) => ({ id, nome: p.n, ...numerosDe(p, E.campos, campo, comp) })).filter((x) => x.valor != null && (campo !== "nota" || x.jogos >= 5) && (campo === "nota" || x.valor > 0));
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
      const casas = campo === "nota" ? 1 : campo === "xg" ? 2 : 0;
      const porJogo = x.jogos && !["nota", "min"].includes(campo) ? ` (${num(x.valor / x.jogos, 2)} por jogo)` : "";
      const nome = x.valor === 1 && campo !== "nota" ? singular : plural;
      return { texto: campo === "nota" ? `${jog.nome} tem nota média ${x.valor != null ? num(x.valor, 1) : "—"} em ${pl(x.jogos, "jogo", "jogos")}${comp ? ` ${naComp(comp)}` : " na temporada"}.` : `${jog.nome} tem ${num(x.valor, casas)} ${nome}${comp ? ` ${naComp(comp)}` : " na temporada"}, em ${pl(x.jogos, "jogo", "jogos")} e ${num(x.min)} minutos${porJogo}.`, jogador: { id: jog.id, nome: jog.nome } };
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
        + (comD ? ` Desde então: ${pl(jogos.length, "jogo", "jogos")} com escalação registrada, ${v} vitórias, ${e} empates e ${d} derrotas.` : ""),
        links: T.fonte ? [["Fonte: Wikipédia", T.fonte]] : [] };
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
    formacao(D, { nomeT }) {
      const per = periodo(D), F = formacoes(per.jogos);
      if (!F.length) return { texto: `Ainda não há súmulas com o esquema do ${D.clube.name}.` };
      const tot = per.jogos.length;
      const [f1, f2] = F;
      return { texto: `${per.desdeTecnico ? `Com ${nomeT}, o` : "Na temporada, o"} ${D.clube.name} jogou mais no ${f1[0]} (${f1[1]} de ${tot} jogos, ${Math.round((100 * f1[1]) / tot)}%)${f2 ? `; a segunda opção é o ${f2[0]} (${f2[1]} jogos)` : ""}. ${F.length > 2 ? `Ao todo, ${F.length} desenhos diferentes nas súmulas.` : ""}`.trim() };
    },
    titulos(D) {
      const L = D.titulos || [];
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
    "artilheiro-clube"(D) {
      const A = (D.artilheiros || []).slice(0, 3);
      if (!A.length) return null;
      return { texto: `O artilheiro do ${D.clube.name} no Brasileirão é ${A[0].nome}, com ${pl(A[0].gols, "gol", "gols")}${A[0].jogos ? ` em ${A[0].jogos} jogos` : ""}.${A.length > 1 ? ` Depois: ${lista(A.slice(1).map((a) => `${a.nome} (${a.gols})`))}.` : ""}`, jogador: { id: A[0].id, nome: A[0].nome } };
    },
    jogador(D, { jog }) {
      if (!jog) return null;
      const per = periodo(D), u = uso(per.jogos).find((x) => x.id === jog.id), art = (D.artilheiros || []).find((a) => a.id === jog.id);
      if (!u) return { texto: `${jog.nome} está no elenco do ${D.clube.name}, mas não aparece nas súmulas dos jogos considerados.`, jogador: { id: jog.id, nome: jog.nome } };
      const lin = Object.entries(u.pos).sort((a, b) => b[1] - a[1])[0];
      return { texto: `${jog.nome}: ${pl(u.jogos, "jogo", "jogos")} (${u.titular} como titular, cerca de ${u.min.toLocaleString("pt-BR")} minutos)${lin ? `, quase sempre ${NOME_LINHA[lin[0]]}` : ""}${art ? `; ${pl(art.gols, "gol", "gols")} no Brasileirão` : ""}.`, jogador: { id: jog.id, nome: jog.nome } };
    },
  };
  function sugestoes(D) {
    const T = D.tecnico?.nome;
    return [`Me manda a última escalação do ${D.clube.name} em PDF`, `Qual é a escalação padrão do ${D.clube.name}?`, T ? `Qual é o jogador mais utilizado pelo ${T}?` : "Quem é o jogador mais utilizado?", "Quem deu mais assistências?", "Como foi o último jogo?", "Quem tem a melhor nota média?", "Em que esquema o time joga?", `Quando o ${D.clube.name} joga?`];
  }

  const api = { responde, padrao, uso, formacoes, periodo, sugestoes, ultimoJogo, relatorioUltimo, numerosDe, _norm: norm };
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
    const c = clubeDe(id), PD = window.PD, serieA = !!PD.byId[id];
    const carrega = (n) => window.DADOS.carrega(n).catch(() => null);
    const [ej, , , , , , jog] = await Promise.all([serieA ? carrega(`escalacoes-jogos/${id}`) : null, window.CLUB_FORM ? null : carrega("club-form"), window.TECNICOS ? null : carrega("tecnicos"), window.TITULOS ? null : carrega("titulos"),
      window.PLAYER_STATS ? null : carrega("player-stats"), serieA || window.ESCALACOES_COMP ? null : carrega("escalacoes-comp"),
      serieA ? carrega(`jogadores/${id}`) : null]);
    const form = Object.fromEntries((window.CLUB_FORM?.clubs?.[id]?.all || []).map((j) => [j.id, j]));
    let jogos = [];
    if (ej) jogos = Object.entries(ej).map(([jid, j]) => ({ id: jid, date: form[jid]?.date, comp: form[jid]?.comp, adv: form[jid]?.opp, casa: form[jid] ? !!form[jid].home : null, gf: form[jid]?.gf, gc: form[jid]?.ga, f: j.f, xi: j.xi || [], entraram: j.entraram || [] }));
    else if (c?.espn && window.ESCALACOES_COMP?.times?.[c.espn]) {
      const t = window.ESCALACOES_COMP.times[c.espn], nomes = Object.fromEntries(t.jogadores.map((p) => [p[4], p]));
      jogos = [{ id: "ultimo", date: t.data, f: t.formation, xi: t.xi.map(([l, pid]) => [l, pid, nomes[pid]?.[1] || "?", nomes[pid]?.[2] === "G" ? "G" : nomes[pid]?.[2] === "D" ? "CD" : nomes[pid]?.[2] === "F" ? "F" : "CM"]), entraram: [] }];
    }
    jogos.sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
    const elenco = serieA ? (window.SQUADS?.[id] || []).map(([n, nome, pos, idade, pid]) => ({ id: String(pid), nome, pos })) : [];
    const vistos = new Set(elenco.map((p) => p.id));
    for (const j of jogos) for (const [, pid, nome] of j.xi) if (!vistos.has(pid)) { vistos.add(pid); elenco.push({ id: pid, nome }); }
    const artC = (window.PLAYER_STATS?.artilhariaClubes?.[id] || []).map((a) => ({ id: String(a.id), nome: a.name, gols: a.golsClube ?? a.gols, jogos: a.jogos }));
    const nTit = window.PERGUNTE?._norm || norm;
    const titulos = [];
    for (const comp of Object.values(window.TITULOS?.comps || {})) {
      const x = comp.clubes.find((k) => (k.clube && k.clube === id) || nTit(k.nome).trim() === nTit(c.name).trim() || nTit(k.nome).includes(nTit(c.name).trim()));
      if (x) titulos.push({ comp: comp.nome, titulos: x.titulos, anos: x.anos });
    }
    const rival = c.rival && clubeDe(c.rival);
    let pergunte = null;
    if (window.PERGUNTE?.dados) { const pd = await window.PERGUNTE.dados().catch(() => null); if (pd) pergunte = { clubes: pd.clubes, clubesNa: window.PERGUNTE.clubesNa, responde: (q) => window.PERGUNTE.responde(q, pd) }; }
    // números de cada jogador em cada jogo (súmulas): para rankings, números de jogador e o PDF da última partida
    const estat = jog?.jogadores ? { campos: jog.campos, jogadores: jog.jogadores } : null;
    if (estat) for (const [pid, p] of Object.entries(estat.jogadores)) if (!vistos.has(pid)) { vistos.add(pid); elenco.push({ id: pid, nome: p.n }); }
    return { clube: { ...c, id, name: c.name, serieA, rivalNome: rival?.name, motto: window.SCENES?.motto?.(id) || null }, tecnico: window.TECNICOS?.[id] || null, jogos, elenco, artilheiros: artC, titulos, pergunte, estat };
  }

  const iniciais = (n) => String(n || "?").split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  function rosto(id, tam = 56) {
    const T = window.TECNICOS?.[id], c = clubeDe(id), cor = window.GFX.display(c);
    if (T?.foto && (T.foto.fonte !== "Transfermarkt" || /^https:\/\/img\.a\.transfermarkt\.technology\/portrait\//.test(T.foto.src))) return `<img class="tc-rosto" src="${esc(window.SEG.url(T.foto.src))}" alt="" width="${tam}" height="${tam}" decoding="async" referrerpolicy="no-referrer"/>`;
    return `<span class="tc-rosto tc-ini" style="--c1:${cor};--on:${window.GFX.onColor(cor)}">${esc(iniciais(T?.nome || c.name))}</span>`;
  }
  let botao = null, painel = null, D = null, carregando = null;
  function desenhaBotao() {
    const id = coracao(), c = clubeDe(id);
    if (!c) { botao?.remove(); botao = null; painel?.remove(); painel = null; return; }
    const T = window.TECNICOS?.[id];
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
        if (e.target.closest("[data-tc-troca]")) { fechaPainel(); return escolheCoracao(); }
        const s = e.target.closest("[data-tc-sug]"); if (s) pergunta(s.textContent);
        if (e.target.closest("[data-tc-pdf]")) baixaPdf();
        if (e.target.closest("[data-tc-mic]")) alternaMic();
        const som = e.target.closest("[data-tc-som]");
        if (som) { const liga = !vozLigada(); try { localStorage.setItem(VOZ, liga ? "1" : "0"); } catch { /* sem armazenamento */ } som.setAttribute("aria-pressed", liga); som.textContent = liga ? "🔊" : "🔈"; som.setAttribute("aria-label", `${liga ? "Desligar" : "Ligar"} a resposta em voz alta`); if (!liga) speechSynthesis.cancel(); }
      });
      painel.addEventListener("submit", (e) => { e.preventDefault(); const i = painel.querySelector("input"); const v = i.value.trim(); if (v) { i.value = ""; pergunta(v); } });
      painel.addEventListener("keydown", (e) => { if (e.key === "Escape") fechaPainel(); });
    }
    painel.style.setProperty("--c1", window.GFX.display(c));
    painel.innerHTML = `<header class="tc-topo">${rosto(id, 44)}<div><b>${esc(T?.nome || `Assistente do ${c.name}`)}</b><small>${T?.nome ? `Técnico do ${esc(c.name)}${T.status === "saida-anunciada" ? " · saída anunciada" : ""} · ` : ""}assistente do Entre Linhas</small></div>
        ${podeFalar ? `<button type="button" class="tc-som" data-tc-som aria-pressed="${vozLigada()}" aria-label="${vozLigada() ? "Desligar" : "Ligar"} a resposta em voz alta" title="Resposta em voz alta quando você pergunta pelo microfone">${vozLigada() ? "🔊" : "🔈"}</button>` : ""}
        <button type="button" class="tc-x" data-tc-fecha aria-label="Fechar">×</button></header>
      <ol class="tc-conversa" aria-live="polite"></ol>
      <div class="tc-sug"></div>
      <form class="tc-form"><input type="text" maxlength="240" autocomplete="off" enterkeyhint="send" placeholder="${Reconhece ? "Fale ou escreva" : "Pergunte"} sobre o ${esc(c.name)}…" aria-label="Sua pergunta"/>${Reconhece ? `<button type="button" class="tc-mic" data-tc-mic aria-pressed="false" aria-label="Perguntar falando (microfone)" title="Perguntar falando"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>` : ""}<button type="submit" aria-label="Enviar">➤</button></form>
      <p class="tc-nota">Respostas com os dados do site, por regras; não é o técnico de verdade. ${T?.foto ? (T.foto.fonte === "Transfermarkt" ? "Foto: Transfermarkt. " : `Foto: ${esc(T.foto.autor)} · ${esc(T.foto.licenca)} · Commons. `) : ""}<button type="button" class="tc-link" data-tc-troca>Trocar clube do coração</button></p>`;
    painel.hidden = false;
    botao?.setAttribute("aria-expanded", "true");
    const mem = memLe(id), lista = painel.querySelector(".tc-conversa");
    if (!mem.turnos.length) {
      const motto = window.SCENES?.motto?.(id), ap = c.nick && c.nick !== c.name && c.nick !== c.oficial ? c.nick : c.name, fem = /^[^ ]+a\b/i.test(ap);
      lista.innerHTML = `<li class="tc-r"><p>${motto ? `${esc(motto.replace(/[.!]+$/, ""))}! ` : ""}Fala, torcedor ${fem ? "da" : "do"} ${esc(ap)}! Sou o assistente do ${esc(c.name)} no Entre Linhas${T?.nome ? `, com os números do time do ${esc(T.nome)}` : ""}. Pergunte sobre escalação, jogadores, a última partida (até em PDF), história ou a tabela${Reconhece ? ", escrevendo ou pelo microfone" : ""}.</p></li>`;
    }
    else for (const x of mem.turnos) lista.insertAdjacentHTML("beforeend", turnoHTML(x.q, x.r));
    lista.scrollTop = lista.scrollHeight;
    carregando = carregando || dados(id).then((d) => (D = d)).catch(() => null);
    await carregando;
    painel.querySelector(".tc-sug").innerHTML = D ? sugestoes(D).slice(0, 4).map((s) => `<button type="button" data-tc-sug>${esc(s)}</button>`).join("") : "";
    if (matchMedia("(pointer: fine)").matches) painel.querySelector("input")?.focus({ preventScroll: true });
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
    const bt = painel?.querySelector("[data-tc-mic]"), input = painel?.querySelector(".tc-form input");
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
      input.value = (final + parcial).trim();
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
    const id = coracao(), lista = painel.querySelector(".tc-conversa");
    lista.insertAdjacentHTML("beforeend", `<li class="tc-q"><p>${esc(q)}</p></li><li class="tc-r tc-pensa"><p>…</p></li>`);
    lista.scrollTop = lista.scrollHeight;
    if (!D) { carregando = carregando || dados(id).then((d) => (D = d)); await carregando.catch(() => null); }
    const mem = memLe(id);
    let r;
    try { r = responde(q, D, mem); } catch { r = { ok: false, texto: "Não consegui ler os dados agora. Tente de novo." }; }
    lista.querySelector(".tc-pensa")?.remove();
    lista.lastElementChild?.remove(); // a pergunta entra de novo junto com a resposta
    lista.insertAdjacentHTML("beforeend", turnoHTML(q, r));
    lista.scrollTop = lista.scrollHeight;
    memGrava(id, { ...mem, ...(r.memoria || {}), turnos: [...mem.turnos, { q, r: { ok: r.ok, texto: r.texto, links: r.links, pdf: !!r.pdf } }] });
    const sug = [...(r.sugestoesExtra || []), ...(r.sugestoes || [])];
    if (sug.length) painel.querySelector(".tc-sug").innerHTML = sug.slice(0, 4).map((s) => `<button type="button" data-tc-sug>${esc(s)}</button>`).join("");
    if (r.pdf) baixaPdf(); // pediu o PDF: já baixa (o botão na conversa baixa de novo)
    if (perguntouFalando) { perguntouFalando = false; fala(r.texto); }
    if (window.PAINEL?.uso) window.PAINEL.uso(r.ok ? "tecnico" : "tecnico-sem-resposta");
  }

  /* clube do coração: perguntado logo depois de entrar na conta (e trocável no painel do assistente) */
  function escolheCoracao() {
    if (!window.ESCOLHE_CLUBE) return;
    window.ESCOLHE_CLUBE.abre({
      titulo: "Qual é o seu clube do coração?", dica: "O técnico dele fica no canto da tela para responder suas perguntas sobre o time.",
      itens: window.ESCOLHE_CLUBE.itensSite(), atual: coracao(),
      aoEscolher: (id) => { try { localStorage.setItem(CHAVE, id); } catch { /* sem armazenamento */ } D = null; carregando = null; desenhaBotao(); setTimeout(abrePainel, 250); },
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
    if (coracao() && !window.TECNICOS) await window.DADOS?.carrega("tecnicos").catch(() => null);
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
