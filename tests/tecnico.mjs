/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 94d2882c67 · Entre Linhas */
/* Testes de qualidade do assistente do clube do coração (js/tecnico.js), com os dados reais do site:
   cada resposta é conferida com uma conta feita aqui, à parte, a partir das súmulas (dados/escalacoes-jogos), da
   ficha do clube (js/data.js), do ranking de títulos e do técnico (js/tecnicos.js). Também confere a memória curta
   ("e ele?", "e o ataque?") e que o assistente diz que não sabe em vez de inventar.
   Uso: node tests/tecnico.mjs */
import fs from "node:fs";
import vm from "node:vm";
import zlib from "node:zlib";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const T = require("../js/tecnico.js");
const PDF = require("../js/pdf-mini.js");
const PERG = require("../js/pergunte.js");

let falhas = 0;
const caso = (nome, ok, extra = "") => { console.log(`${ok ? "ok   " : "FALHA"} ${nome}${extra ? ` — ${extra}` : ""}`); if (!ok) falhas++; };
// a temporada conferida é a de 2026, do arquivo (arquivo/2026): os arquivos de dados/ viram a edição nova em janeiro
const json = (p) => { const a = p.replace(/^dados\//, "arquivo/2026/") + ".gz"; return JSON.parse(fs.existsSync(a) ? zlib.gunzipSync(fs.readFileSync(a)) : fs.readFileSync(p, "utf8")); };
const ctx = { window: {}, console }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync("js/data.js", "utf8").replace(/^const CLUBS/m, "var CLUBS"), ctx);
const CLUBS = ctx.CLUBS, byId = Object.fromEntries(CLUBS.map((c) => [c.id, c]));
const marcado = (p, nome) => (fs.existsSync(p) ? JSON.parse(/\/\*JSON\*\/([\s\S]*)\/\*FIM\*\//.exec(fs.readFileSync(p, "utf8"))[1]) : null);
const TECNICOS = marcado("js/tecnicos.js") || {};
const form = json("dados/club-form.json"), stats = json("dados/player-stats.json"), titulos = json("dados/titulos.json");

function montaD(id, tecnico) {
  const ej = json(`dados/escalacoes-jogos/${id}.json`), f = Object.fromEntries(form.clubs[id].all.map((j) => [j.id, j]));
  const jogos = Object.entries(ej).map(([jid, j]) => ({ id: jid, date: f[jid]?.date, comp: f[jid]?.comp, adv: f[jid]?.opp, casa: f[jid] ? !!f[jid].home : null, gf: f[jid]?.gf, gc: f[jid]?.ga, f: j.f, xi: j.xi, entraram: j.entraram || [] })).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const jg = json(`dados/jogadores/${id}.json`);
  const elenco = []; const vistos = new Set();
  for (const j of jogos) for (const [, pid, nome] of j.xi) if (!vistos.has(pid)) { vistos.add(pid); elenco.push({ id: pid, nome }); }
  const c = byId[id], tit = [];
  for (const comp of Object.values(titulos.comps)) { const x = comp.clubes.find((k) => k.clube === id || T._norm(k.nome).trim() === T._norm(c.name).trim()); if (x) tit.push({ comp: comp.nome, titulos: x.titulos, anos: x.anos }); }
  const pd = { clubes: CLUBS, nome: (k) => byId[k]?.name || k, tabela: [], jogos: [], artilheiros: [], xg: null, previsao: null, temporada: () => [], chance: () => null };
  return { clube: { ...c, serieA: true, rivalNome: byId[c.rival]?.name }, tecnico, jogos, elenco, titulos: tit,
    artilheiros: (stats.artilhariaClubes?.[id] || []).map((a) => ({ id: String(a.id), nome: a.name, gols: a.golsClube ?? a.gols, jogos: a.jogos })),
    pergunte: { clubes: CLUBS, clubesNa: PERG.clubesNa, responde: (q) => PERG.responde(q, pd) }, estat: { campos: jg.campos, jogadores: jg.jogadores } };
}

for (const id of ["cruzeiro", "flamengo", "palmeiras", "bahia"]) {
  console.log(`\n== ${id}`);
  const tec = TECNICOS[id] || { nome: "Técnico de Teste" };
  const nomeTec = tec.nome || "o técnico";
  const D = montaD(id, tec);
  const { jogos } = T.periodo(D);
  // conta à parte: esquema mais usado
  const cont = {}; for (const j of jogos) cont[j.f] = (cont[j.f] || 0) + 1;
  const [fTop, nTop] = Object.entries(cont).sort((a, b) => b[1] - a[1])[0];
  let r = T.responde(`Qual é a escalação padrão do ${byId[id].name}?`, D);
  caso("escalação: esquema mais usado", r.ok && r.texto.includes(`no ${fTop} (em ${nTop} de ${jogos.length}`), r.texto.slice(0, 140));
  // em cada posição do esquema, quem mais começou ali (conta à parte)
  const naF = jogos.filter((j) => j.f === fTop), lugares = {};
  for (const j of naF) for (const [l, pid, nome] of j.xi) { lugares[l] = lugares[l] || {}; lugares[l][nome] = (lugares[l][nome] || 0) + 1; }
  const goleiro = Object.entries(lugares[1] || {}).sort((a, b) => b[1] - a[1])[0]?.[0];
  caso("escalação: goleiro que mais começou", !goleiro || r.texto.includes(goleiro), goleiro);
  const nomes = r.texto.split(": ").slice(1).join(": ").split(/[;,.]/).map((s) => s.trim()).filter(Boolean);
  caso("escalação: 11 nomes", T.padrao(jogos).xi.length === 11, String(T.padrao(jogos).xi.length));
  // memória: "e o ataque?"
  let r2 = T.responde("e o ataque?", D, r.memoria);
  const ataque = T.padrao(jogos).xi.filter((x) => x.linha === "A").map((x) => x.nome);
  caso("memória: \"e o ataque?\" depois da escalação", r2.ok && ataque.every((n) => r2.texto.includes(n)), r2.texto.slice(0, 120));
  // jogador mais utilizado (conta à parte: minutos estimados)
  const min = {}; for (const j of jogos) { for (const [, pid, nome] of j.xi) min[nome] = (min[nome] || 0) + 90; for (const [, nome, m] of j.entraram) min[nome] = (min[nome] || 0) + Math.max(1, 90 - Math.min(90, +m || 60)); }
  const topo = Object.entries(min).sort((a, b) => b[1] - a[1])[0][0];
  r = T.responde(`Qual é o jogador mais utilizado pelo técnico ${nomeTec}?`, D);
  caso("mais utilizado: confere com a conta à parte", r.ok && r.texto.includes(topo), `${topo} · ${r.texto.slice(0, 90)}`);
  r2 = T.responde("quantos jogos ele fez?", D, r.memoria);
  caso("memória: \"ele\" é o jogador citado antes", r2.ok && ["jogador", "stat-jogador"].includes(r2.intencao) && r2.texto.includes(topo), r2.texto.slice(0, 100));
  // técnico
  r = T.responde("Quem é o técnico?", D);
  caso("técnico: nome da fonte (ou cargo vago)", r.ok && (tec.vago ? /vago/.test(r.texto) : r.texto.includes(tec.nome)), r.texto.slice(0, 100));
  // história: fundação e estádio da ficha
  r = T.responde("Quando o clube foi fundado?", D);
  caso("história: ano de fundação", r.ok && r.texto.includes(String(byId[id].founded)), r.texto);
  r = T.responde("Qual é o estádio?", D);
  caso("história: estádio", r.ok && r.texto.includes(byId[id].stadium), r.texto);
  if (byId[id].rival) { r = T.responde("Quem é o maior rival?", D); caso("história: rival", r.ok && r.texto.includes(byId[byId[id].rival].name), r.texto); }
  // títulos do ranking do site
  r = T.responde("Quantos títulos o time tem?", D);
  const cdb = D.titulos.find((x) => x.comp === "Copa do Brasil");
  caso("títulos: número da Copa do Brasil", r.ok && (!cdb || r.texto.includes(`${cdb.titulos} título`)), r.texto.slice(0, 140));
  // artilheiro do clube
  if (D.artilheiros.length) { r = T.responde("Quem é o artilheiro do time?", D); caso("artilheiro do clube", r.ok && r.texto.includes(D.artilheiros[0].nome), r.texto.slice(0, 100)); }
  // artilharia geral não é a do clube
  r = T.responde("Quem é o artilheiro do Brasileirão?", D);
  caso("artilheiro do Brasileirão vai para a artilharia geral", r.intencao !== "artilheiro-clube", `${r.intencao}: ${r.texto.slice(0, 70)}`);
  // outras formas de perguntar o mesmo
  for (const [q, esperado] of [[`qual o time titular do ${byId[id].name}?`, "escalacao"], ["quem o técnico mais usa?", "mais-utilizado"], ["como o time joga taticamente?", "formacao"], [`em que esquema o ${byId[id].name} atua?`, "formacao"], ["quando foi fundado?", "historia"]]) {
    const x = T.responde(q, D);
    caso(`entende: "${q}"`, x.ok && x.intencao === esperado, `${x.intencao}`);
  }
  // ---------- perguntas profundas, conferidas com contas feitas aqui direto nas súmulas ----------
  const cps = D.estat.campos, ix = (c) => cps.indexOf(c);
  const soma = (p, campo, comp) => (p.jogos || []).filter((r) => r[ix("min")] > 0 && (!comp || r[ix("comp")] === comp)).reduce((s2, r) => s2 + (+r[ix(campo)] || 0), 0);
  const topo2 = (campo, comp) => Object.values(D.estat.jogadores).map((p) => [p.n, soma(p, campo, comp)]).sort((a, b) => b[1] - a[1])[0];
  for (const [q, campo, comp] of [["Quem deu mais assistências no Brasileirão?", "a", "Brasileirão"], ["Quem mais desarmou na temporada?", "desarmes", null], ["Quem levou mais cartões amarelos?", "ca", null], ["Quem finalizou mais na Libertadores?", "ch", "Libertadores"]]) {
    const [nome, v] = topo2(campo, comp);
    if (!v) continue;
    r = T.responde(q, D);
    caso(`ranking: "${q}"`, r.ok && r.intencao === "ranking" && r.texto.includes(`${nome} (${v.toLocaleString("pt-BR")}`), `${nome} ${v} · ${r.texto.slice(0, 90)}`);
  }
  const [jd, vd] = topo2("desarmes", null);
  r = T.responde(`Quantos desarmes o ${jd} tem?`, D);
  caso("número de um jogador (desarmes)", r.ok && r.intencao === "stat-jogador" && r.texto.includes(`${vd.toLocaleString("pt-BR")} desarme`), r.texto.slice(0, 100));
  // validação cruzada: gols no Brasileirão pelas súmulas = artilharia do site (conferida com o ge)
  const art = D.artilheiros[0];
  if (art) {
    r = T.responde(`Quantos gols o ${art.nome} fez no Brasileirão?`, D);
    caso("gols no Brasileirão batem com a artilharia validada pelo ge", r.ok && r.texto.includes(`${art.nome} tem ${art.gols} gol`), `${art.gols} · ${r.texto.slice(0, 90)}`);
  }
  // nota média: mínimo de 5 jogos, conta à parte
  const medias = Object.values(D.estat.jogadores).map((p) => { const ns = p.jogos.filter((x) => x[ix("min")] > 0).map((x) => x[ix("nota")]).filter((x) => typeof x === "number"); return [p.n, ns.length, ns.reduce((a, b) => a + b, 0) / (ns.length || 1)]; }).filter((x) => x[1] >= 5).sort((a, b) => b[2] - a[2]);
  r = T.responde("Quem tem a melhor nota média?", D);
  caso("melhor nota média", r.ok && r.texto.includes(`${medias[0][0]} (${medias[0][2].toFixed(1).replace(".", ",")}`), r.texto.slice(0, 100));
  // último jogo: placar oficial e gols do time pelo placar (gol contra entra na conta)
  const ult = jogos.filter((j) => j.xi?.length >= 11 && j.date).at(-1);
  r = T.responde("Como foi o último jogo?", D);
  caso("último jogo: placar e adversário", r.ok && r.texto.includes(`${ult.gf} a ${ult.gc}`) && r.texto.includes(ult.adv), r.texto.slice(0, 110));
  // PDF da última escalação, com os dados técnicos
  for (const q of [`Me manda a última escalação do ${byId[id].name} em PDF`, `Qual foi a última escalação do ${byId[id].name} com os dados técnicos das partidas?`]) {
    r = T.responde(q, D);
    const rel = r.pdf;
    caso(`PDF: "${q.slice(0, 45)}…"`, r.ok && rel && rel.blocos[0].linhas.length === 11 && rel.blocos.at(-1).linhas[0][0] === ult.gf, rel ? rel.subtitulo : r.texto.slice(0, 80));
    if (rel) { const b = Buffer.from(PDF.relatorio(rel, { cor: byId[id].colors[0], bytes: true })); caso("PDF válido (cabeçalho, fim e o nome do clube)", b.slice(0, 5).toString() === "%PDF-" && b.slice(-6).toString().includes("%%EOF") && b.includes(Buffer.from(byId[id].name, "latin1"))); }
  }
  // conversa humana: nome, agradecimento e "você é o técnico?"
  r = T.responde("meu nome é Alan", D);
  caso("guarda o nome do torcedor", r.ok && r.memoria.nome === "Alan");
  caso("agradecimento", T.responde("valeu!", D).intencao === "obrigado");
  caso("deixa claro que não é o técnico de verdade", /não sou o/i.test(T.responde("você é o técnico?", D).texto));
  // pergunta fora do que sabe: não inventa
  r = T.responde("Qual é a cor favorita do roupeiro?", D);
  caso("fora do alcance: diz que não sabe", !r.ok, r.texto.slice(0, 80));
}
/* ---------- virada do ano: a edição nova já está no site e o clube ainda não jogou nela ---------- */
console.log("\n== virada do ano (Cruzeiro em janeiro)");
{
  const D = montaD("cruzeiro", TECNICOS.cruzeiro || { nome: "Técnico" });
  const nova = (extra = {}) => ({ temporada: "2027", encerrado: false, campeao: null, faseAtual: "1ª fase", jogos: [], artilharia: [], ...extra });
  D.comps = { "copa-do-brasil": nova(), mineiro: nova(), carioca: nova(), libertadores: json("dados/competicoes/libertadores.json") };
  const p = (q) => T.responde(q, D, { turnos: [] }).texto;
  const camp = p("como foi o Cruzeiro na Copa do Brasil?");
  caso("Copa do Brasil que o clube ainda vai jogar: 'ainda não tem jogo', e não 'não disputou'", /ainda não tem jogo na Copa do Brasil de 2027/.test(camp) && !/não disputou/.test(camp), camp.slice(0, 110));
  const art = p("quem é o artilheiro do Cruzeiro na Copa do Brasil");
  caso("artilheiro da última edição disputada, com o ano", /Copa do Brasil de 2026/.test(art) && /\d+ gols?/.test(art), art.slice(0, 110));
  const est = p("quem é o artilheiro do Cruzeiro no Mineiro");
  caso("estadual que acabou de virar: não diz que ninguém marcou", /ainda não marcou no Mineiro de 2027/.test(est) && !/Ninguém/.test(est), est.slice(0, 120));
  const fin = p("qual foi o placar da final da Copa do Brasil?");
  caso("final que ainda não aconteceu", /ainda não foi disputada/.test(fin), fin.slice(0, 110));
  // clube que não está na Série A da temporada: a tabela é a da Série B, com o nome dela
  const B = { ...D, tabelaNome: "Série B de 2026", tabela: [["novorizontino", 73, 38, 21, 10, 7, 67, 30], ["cruzeiro", 65, 38, 17, 14, 7, 45, 33]] };
  const pB = T.responde("como foi o Cruzeiro na Série B?", B, { turnos: [] }).texto;
  caso("clube da Série B: posição e pontos na tabela dele", /[Nn]a Série B de 2026, o Cruzeiro terminou em 2º lugar, com 65 pontos/.test(pB) && !/Brasileirão/.test(pB), pB.slice(0, 110));
  caso("estadual de outro estado continua 'não disputou'", /não disputou o Carioca/.test(p("como foi o Cruzeiro no Carioca?")));
}
/* ---------- competições: cada resposta conferida com uma conta à parte nos arquivos de dados ---------- */
console.log("\n== competições (Cruzeiro)");
{
  const id = "cruzeiro", D = montaD(id, TECNICOS[id] || { nome: "Técnico" });
  D.comps = Object.fromEntries(["libertadores", "copa-do-brasil", "sul-americana", "mineiro", "carioca", "paulistao", "gauchao"].map((k) => [k, json(`dados/competicoes/${k}.json`)]));
  // conta à parte: gols por jogador na competição, pelo maior número entre súmulas e a artilharia da competição
  const jg = json(`dados/jogadores/${id}.json`), ci = (c) => jg.campos.indexOf(c);
  const golsConta = (compSumula, arq) => {
    const g = {};
    for (const [pid, p] of Object.entries(jg.jogadores)) for (const r of p.jogos) if (r[ci("comp")] === compSumula && r[ci("min")] > 0) g[pid] = (g[pid] || 0) + (r[ci("g")] || 0);
    for (const a of D.comps[arq].artilharia.filter((a) => a.clube === id)) g[a.atleta] = Math.max(g[a.atleta] || 0, a.gols);
    return Object.entries(g).sort((a, b) => b[1] - a[1]);
  };
  const nomeDe = (pid) => jg.jogadores[pid]?.n || D.comps.libertadores.artilharia.find((a) => a.atleta === pid)?.nome;
  const [libId, libG] = golsConta("Libertadores", "libertadores")[0];
  let r = T.responde("quem é o artilheiro do Cruzeiro na Libertadores", D, { turnos: [] });
  caso("artilheiro na Libertadores (a pergunta do print): não responde o do Brasileirão", r.intencao === "artilheiro-clube" && /Libertadores/.test(r.texto) && r.texto.includes(nomeDe(libId)) && r.texto.includes(`${libG} gols`) && !/Brasileirão/.test(r.texto), r.texto.slice(0, 120));
  const r2 = T.responde("e na Copa do Brasil?", D, r.memoria);
  const [cbId, cbG] = golsConta("Copa do Brasil", "copa-do-brasil")[0];
  caso("continuação \"e na Copa do Brasil?\" mantém o assunto", r2.intencao === "artilheiro-clube" && r2.texto.includes(jg.jogadores[cbId].n) && r2.texto.includes(`${cbG} gol`), r2.texto.slice(0, 100));
  const mi = D.comps.mineiro.artilharia.find((a) => a.clube === id);
  const r3 = T.responde("quem é o artilheiro do Cruzeiro no Mineiro", D, { turnos: [] });
  caso("estadual sem gols nas súmulas: usa a artilharia do Mineiro", r3.texto.includes(mi.nome) && r3.texto.includes(`${mi.gols} gols`), r3.texto.slice(0, 100));
  const r4 = T.responde("quem é o artilheiro do Cruzeiro na Sul-Americana", D, { turnos: [] });
  const jogouSul = D.comps["sul-americana"].jogos.some((j) => j.casa?.clube === id || j.fora?.clube === id);
  caso("competição que o clube não disputou: diz isso", jogouSul || /não disputou a Sul-Americana/.test(r4.texto), r4.texto.slice(0, 80));
  // campanha: jogos, vitórias e quem eliminou, contados aqui
  const lj = D.comps.libertadores.jogos.filter((j) => (j.casa.clube === id || j.fora.clube === id) && j.estado === "post");
  const vit = lj.filter((j) => (j.casa.clube === id ? j.casa : j.fora).venceu).length, ult = lj.at(-1), elim = (ult.casa.clube === id ? ult.fora : ult.casa).nome;
  const r5 = T.responde("como foi o Cruzeiro na Libertadores?", D, { turnos: [] });
  caso("campanha na Libertadores: jogos, vitórias e quem eliminou", r5.intencao === "campanha" && r5.texto.includes(`${lj.length} jogos`) && r5.texto.includes(`${vit} vitória`) && (D.comps.libertadores.campeao?.clube === id || r5.texto.includes(elim)), r5.texto.slice(0, 140));
  const ac = D.comps.libertadores.artilharia[0];
  const r6 = T.responde("quem é o artilheiro da Libertadores?", D, { turnos: [] });
  caso("artilheiro da competição inteira", r6.intencao === "artilheiro-comp" && r6.texto.includes(ac.nome) && r6.texto.includes(`${ac.gols} gols`), r6.texto.slice(0, 100));
  // temporada: soma de todas as competições
  const somaTemp = {};
  for (const [c, a] of [["Brasileirão", null], ["Libertadores", "libertadores"], ["Copa do Brasil", "copa-do-brasil"], ["Mineiro", "mineiro"]]) {
    const L = a ? golsConta(c, a) : Object.entries(jg.jogadores).map(([pid, p]) => [pid, p.jogos.filter((r) => r[ci("comp")] === c && r[ci("min")] > 0).reduce((s, r) => s + (r[ci("g")] || 0), 0)]);
    for (const [pid, g] of L) somaTemp[pid] = (somaTemp[pid] || 0) + g;
  }
  const [tId, tG] = Object.entries(somaTemp).sort((a, b) => b[1] - a[1])[0];
  const r7 = T.responde("quem é o artilheiro na temporada?", D, { turnos: [] });
  caso("artilheiro da temporada (todas as competições)", r7.texto.includes(jg.jogadores[tId].n) && r7.texto.includes(`${tG} gols`), r7.texto.slice(0, 110));
  // no navegador as competições só são buscadas quando a pergunta precisa: sem o estadual, o total da temporada saía menor
  const D2 = { ...D, comps: {} }, antes = globalThis.window;
  globalThis.window = { DADOS: { carrega: async (n) => json(`dados/${n}.json`) } };
  for (const q of ["quem é o artilheiro do Cruzeiro?", `quantos gols tem o ${jg.jogadores[tId].n}?`]) {
    D2.comps = {};
    await T.prepara(q, D2);
    const x = T.responde(q, D2, { turnos: [] });
    caso(`total da temporada completo: "${q}"`, x.texto.includes(`${tG} gols`), x.texto.slice(0, 200));
  }
  globalThis.window = antes;
  const r8 = T.responde(`como está o ${jg.jogadores[tId].n}?`, D, { turnos: [] });
  caso("\"como está o <jogador>?\" fala do jogador (não é \"tudo bem?\")", r8.intencao === "jogador", r8.texto.slice(0, 80));
  caso("\"tudo bem?\" continua sendo conversa", T.responde("tudo bem?", D).intencao === "papo");
}
/* técnico de um clube de fora (dados/tecnicos-mundo.json) e a personalidade do time dele (só números das súmulas) */
{
  console.log("\n== arsenal (liga de fora)");
  globalThis.TECNICOS_MUNDO = json("dados/tecnicos-mundo.json");
  const Tm = T.tecnicoDe("arsenal"), M = globalThis.TECNICOS_MUNDO.tecnicos.arsenal;
  caso("técnico do mundo: nome, fonte e foto do Commons", Tm?.mundo && Tm.nome === M.nome && Tm.slug === T._norm(M.nome).trim().replace(/\s+/g, "-") && (!M.foto || /^https:\/\//.test(Tm.foto.src)), JSON.stringify(Tm).slice(0, 120));
  caso("saudação na língua do técnico", T.saudacao({ mundo: true, pais: "Espanha" }) === "¡Vamos" && T.saudacao({ mundo: true, pais: "Itália" }) === "Forza" && T.saudacao({ nome: "BR" }) === "");
  const L = json("dados/ligas/premier-league.json"), ej = json("dados/escalacoes-jogos/arsenal.json");
  const sq = json("dados/ligas/site-premier-league.json").squads.arsenal || [];
  const porId = Object.fromEntries(L.jogos.filter((j) => j.estado === "post").map((j) => [String(j.id), j]));
  const jogos = Object.entries(ej).filter(([jid]) => porId[jid]).map(([jid, e]) => { const j = porId[jid], casa = j.casa.id === "359";
    return { id: jid, date: j.data, gf: casa ? j.casa.gols : j.fora.gols, gc: casa ? j.fora.gols : j.casa.gols, f: e.f, xi: e.xi, entraram: e.entraram || [] }; }).sort((a, b) => a.date.localeCompare(b.date));
  const elenco = sq.map(([n, nome, pos, idade, pid]) => ({ id: String(pid), nome, pos, idade }));
  const P = T.perfilDe(jogos, Tm, elenco);
  caso("personalidade sai das súmulas: estilo, esquema, rodízio e jovens", P && P.jogos === jogos.length && /gols marcados/.test(P.frases[0]) && /esquema preferido/.test(P.frases.join(" ")) && /troca/.test(P.frases.join(" ")), P?.frases.join(" ").slice(0, 160));
  const gfC = jogos.reduce((t, j) => t + j.gf, 0) / jogos.length;
  caso("estilo bate com a conta à parte", P.frases[0].includes(gfC.toFixed(1).replace(".", ",")), `${gfC} | ${P.frases[0]}`);
  const Dm = { clube: { id: "arsenal", name: "Arsenal", fora: true }, tecnico: Tm, perfil: P, jogos, elenco, artilheiros: [], titulos: [] };
  const e1 = T.responde("Qual é o estilo do técnico?", Dm, { turnos: [] });
  caso("pergunta de estilo responde com a personalidade", e1.intencao === "estilo" && e1.texto.includes(M.nome) && e1.texto.includes(P.esquema), e1.texto.slice(0, 160));
  const e2 = T.responde("Quem é o técnico?", Dm, { turnos: [] });
  caso("técnico de fora: fonte Wikidata e link para o perfil", e2.texto.includes(M.nome) && e2.links.some(([r, u]) => r === "Fonte: Wikidata" && /wikidata/.test(u)) && e2.links.some(([r, u]) => r === "Perfil do técnico" && u === `#/tecnico/${Tm.slug}`), JSON.stringify(e2.links));
  const e3 = T.responde("Você é o técnico de verdade?", Dm, { turnos: [] });
  caso("continua em terceira pessoa: não é o técnico de verdade", e3.intencao === "quem-sou" && /Não sou o/.test(e3.texto), e3.texto.slice(0, 90));
}
console.log(falhas ? `\n${falhas} FALHA(S)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
