/* © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins. */
/* Testes de qualidade do assistente do clube do coração (js/tecnico.js), com os dados reais do site:
   cada resposta é conferida com uma conta feita aqui, à parte, a partir das súmulas (dados/escalacoes-jogos), da
   ficha do clube (js/data.js), do ranking de títulos e do técnico (js/tecnicos.js). Também confere a memória curta
   ("e ele?", "e o ataque?") e que o assistente diz que não sabe em vez de inventar.
   Uso: node tests/tecnico.mjs */
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const T = require("../js/tecnico.js");
const PDF = require("../js/pdf-mini.js");
const PERG = require("../js/pergunte.js");

let falhas = 0;
const caso = (nome, ok, extra = "") => { console.log(`${ok ? "ok   " : "FALHA"} ${nome}${extra ? ` — ${extra}` : ""}`); if (!ok) falhas++; };
const json = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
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
console.log(falhas ? `\n${falhas} FALHA(S)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
