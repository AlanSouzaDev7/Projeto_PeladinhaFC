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

  function responde(pergunta, D, mem = {}) {
    const q = String(pergunta || "").trim().slice(0, 240);
    const t = norm(q), C = D.clube, T = D.tecnico, nomeT = T?.nome || "o técnico";
    if (q.length < 2) return { ok: false, texto: `Pergunte algo sobre o ${C.name}.`, sugestoes: sugestoes(D) };
    if (/^ ?(oi|ola|bom dia|boa tarde|boa noite|e ai|salve|opa)\b/.test(t) && t.trim().split(" ").length <= 3)
      return { ok: true, intencao: "oi", texto: `Olá! Sou o assistente do ${C.name} aqui no Entre Linhas${T ? `, com a ficha do ${nomeT}` : ""}. Pergunte sobre escalação, esquema, jogadores, história ou a tabela.`, sugestoes: sugestoes(D) };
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
    const fn = intencao && R[intencao];
    if (fn) {
      const r = fn(D, { t, jog, setor, nomeT });
      if (r) return { ok: true, intencao, ...r, memoria: { tema: intencao, jogador: r.jogador || (intencao === "jogador" && jog ? { id: jog.id, nome: jog.nome } : mem.jogador) } };
    }
    // o resto (tabela, próximo jogo, chance...) vai para o "Pergunte ao Entre Linhas", com o clube do coração subentendido
    if (D.pergunte) {
      const cita = D.pergunte.clubesNa(q, D.pergunte.clubes || []);
      const r = D.pergunte.responde(cita.length ? q : `${q} ${C.name}`);
      if (r?.ok) return { ok: true, intencao: r.intencao, texto: r.texto, links: r.links, memoria: { tema: r.intencao, jogador: mem.jogador } };
    }
    return { ok: false, intencao, texto: `Essa eu ainda não sei responder com os dados do site. Pergunte de outro jeito ou tente uma destas:`, sugestoes: sugestoes(D), memoria: mem };
  }

  const R = {
    tecnico(D, { nomeT }) {
      const T = D.tecnico;
      if (!T) return { texto: `Não encontrei o técnico atual do ${D.clube.name} nas fontes do site.` };
      if (T.vago) return { texto: `O cargo de técnico do ${D.clube.name} está vago no momento, segundo a Wikipédia.`, links: T.fonte ? [["Fonte: Wikipédia", T.fonte]] : [] };
      const { jogos } = periodo(D);
      const v = jogos.filter((j) => j.gf > j.gc).length, e = jogos.filter((j) => j.gf === j.gc && j.gf != null).length, d = jogos.filter((j) => j.gf < j.gc).length;
      const comD = T.desde && jogos.length;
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
    return [`Qual é a escalação padrão do ${D.clube.name}?`, T ? `Qual é o jogador mais utilizado pelo ${T}?` : "Quem é o jogador mais utilizado?", "Em que esquema o time joga?", `Quando o ${D.clube.name} joga?`, "Quem é o artilheiro do time?", "Quando o clube foi fundado?"];
  }

  const api = { responde, padrao, uso, formacoes, periodo, sugestoes, _norm: norm };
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
    const [ej, , , ] = await Promise.all([serieA ? carrega(`escalacoes-jogos/${id}`) : null, window.CLUB_FORM ? null : carrega("club-form"), window.TECNICOS ? null : carrega("tecnicos"), window.TITULOS ? null : carrega("titulos"),
      window.PLAYER_STATS ? null : carrega("player-stats"), serieA || window.ESCALACOES_COMP ? null : carrega("escalacoes-comp")]);
    const form = Object.fromEntries((window.CLUB_FORM?.clubs?.[id]?.all || []).map((j) => [j.id, j]));
    let jogos = [];
    if (ej) jogos = Object.entries(ej).map(([jid, j]) => ({ id: jid, date: form[jid]?.date, comp: form[jid]?.comp, gf: form[jid]?.gf, gc: form[jid]?.ga, f: j.f, xi: j.xi || [], entraram: j.entraram || [] }));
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
    return { clube: { ...c, id, name: c.name, serieA, rivalNome: rival?.name }, tecnico: window.TECNICOS?.[id] || null, jogos, elenco, artilheiros: artC, titulos, pergunte };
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
  function fechaPainel() { if (!painel) return; painel.hidden = true; botao?.setAttribute("aria-expanded", "false"); botao?.focus({ preventScroll: true }); }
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
      });
      painel.addEventListener("submit", (e) => { e.preventDefault(); const i = painel.querySelector("input"); const v = i.value.trim(); if (v) { i.value = ""; pergunta(v); } });
      painel.addEventListener("keydown", (e) => { if (e.key === "Escape") fechaPainel(); });
    }
    painel.style.setProperty("--c1", window.GFX.display(c));
    painel.innerHTML = `<header class="tc-topo">${rosto(id, 44)}<div><b>${esc(T?.nome || `Assistente do ${c.name}`)}</b><small>${T ? `Técnico do ${esc(c.name)} · ` : ""}assistente do Entre Linhas</small></div>
        <button type="button" class="tc-x" data-tc-fecha aria-label="Fechar">×</button></header>
      <ol class="tc-conversa" aria-live="polite"></ol>
      <div class="tc-sug"></div>
      <form class="tc-form"><input type="text" maxlength="240" autocomplete="off" enterkeyhint="send" placeholder="Pergunte sobre o ${esc(c.name)}…" aria-label="Sua pergunta"/><button type="submit" aria-label="Enviar">➤</button></form>
      <p class="tc-nota">Respostas com os dados do site, por regras; não é o técnico de verdade. ${T?.foto ? (T.foto.fonte === "Transfermarkt" ? "Foto: Transfermarkt. " : `Foto: ${esc(T.foto.autor)} · ${esc(T.foto.licenca)} · Commons. `) : ""}<button type="button" class="tc-link" data-tc-troca>Trocar clube do coração</button></p>`;
    painel.hidden = false;
    botao?.setAttribute("aria-expanded", "true");
    const mem = memLe(id), lista = painel.querySelector(".tc-conversa");
    if (!mem.turnos.length) lista.innerHTML = `<li class="tc-r"><p>Olá! Sou o assistente do ${esc(c.name)} no Entre Linhas${T ? `, com os números do time do ${esc(T.nome)}` : ""}. Pergunte sobre escalação, esquema, jogadores, história ou a tabela.</p></li>`;
    else for (const x of mem.turnos) lista.insertAdjacentHTML("beforeend", turnoHTML(x.q, x.r));
    lista.scrollTop = lista.scrollHeight;
    carregando = carregando || dados(id).then((d) => (D = d)).catch(() => null);
    await carregando;
    painel.querySelector(".tc-sug").innerHTML = D ? sugestoes(D).slice(0, 4).map((s) => `<button type="button" data-tc-sug>${esc(s)}</button>`).join("") : "";
    if (matchMedia("(pointer: fine)").matches) painel.querySelector("input")?.focus({ preventScroll: true });
  }
  const turnoHTML = (q, r) => `<li class="tc-q"><p>${esc(q)}</p></li><li class="tc-r${r.ok ? "" : " tc-nao"}"><p>${esc(r.texto)}</p>${r.links?.length ? `<p class="tc-links">${r.links.map(([t, h]) => `<a href="${esc(window.SEG.url(h))}"${/^https?:/.test(h) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${esc(t)} ›</a>`).join("")}</p>` : ""}</li>`;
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
    memGrava(id, { ...mem, ...(r.memoria || {}), turnos: [...mem.turnos, { q, r: { ok: r.ok, texto: r.texto, links: r.links } }] });
    if (r.sugestoes) painel.querySelector(".tc-sug").innerHTML = r.sugestoes.slice(0, 4).map((s) => `<button type="button" data-tc-sug>${esc(s)}</button>`).join("");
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
