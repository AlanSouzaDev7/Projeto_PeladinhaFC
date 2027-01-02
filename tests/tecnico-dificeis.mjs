/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 344e3e3f77 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — benchmark de perguntas difíceis do assistente do clube (js/tecnico.js)
   30 tipos de pergunta x 3 clubes. A resposta certa de cada uma é calculada AQUI, à parte, direto dos arquivos de
   dados (tabela, jogos da temporada, súmulas, artilharia de cada competição, raio-x, títulos); o assistente não é
   usado para montar o gabarito. Cada resposta vira:
     certa    — traz os números/nomes do gabarito;
     honesta  — diz que não tem o dado, e o site de fato não tem (ex.: gols de cabeça, capitão);
     errada   — responde outra coisa, número errado, ou diz que não sabe quando o site sabe.
   Uso: node tests/tecnico-dificeis.mjs [caminho-do-tecnico.js]   (sai com 1 se a taxa de acerto cair de 90%)
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import zlib from "node:zlib";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const T = require(path.resolve(process.argv[2] || "js/tecnico.js"));
const PERG = require("../js/pergunte.js");
// a temporada conferida é a de 2026, do arquivo (arquivo/2026): os arquivos de dados/ viram a edição nova em janeiro
const J = (p) => { const a = p.replace(/^dados\//, "arquivo/2026/") + ".gz"; return JSON.parse(fs.existsSync(a) ? zlib.gunzipSync(fs.readFileSync(a)) : fs.readFileSync(p, "utf8")); };
const norm = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const ctx = { window: {}, console }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync("js/data.js", "utf8").replace(/^const CLUBS/m, "var CLUBS").replace(/^const CRESTS/m, "var CRESTS"), ctx);
const byId = Object.fromEntries(ctx.CLUBS.map((c) => [c.id, c]));
const form = J("dados/club-form.json"), stats = J("dados/player-stats.json"), live = J("dados/live-data.json"), rx = J("dados/raio-x.json"), tit = J("dados/titulos.json");
const TEC = JSON.parse(/\/\*JSON\*\/([\s\S]*)\/\*FIM\*\//.exec(fs.readFileSync("js/tecnicos.js", "utf8"))[1]);
const ARQ = { "Libertadores": "libertadores", "Copa do Brasil": "copa-do-brasil", "Sul-Americana": "sul-americana", "Mineiro": "mineiro", "Carioca": "carioca", "Paulista": "paulistao", "Gaúcho": "gauchao" };
const comps = Object.fromEntries(Object.values(ARQ).map((k) => [k, J(`dados/competicoes/${k}.json`)]));
const ESTADUAL = { cruzeiro: "Mineiro", palmeiras: "Paulista", flamengo: "Carioca" };

function montaD(id) {
  const ej = J(`dados/escalacoes-jogos/${id}.json`), f = Object.fromEntries(form.clubs[id].all.map((j) => [j.id, j]));
  const jogos = Object.entries(ej).map(([jid, j]) => ({ id: jid, date: f[jid]?.date, comp: f[jid]?.comp, adv: f[jid]?.opp, casa: f[jid] ? !!f[jid].home : null, gf: f[jid]?.gf, gc: f[jid]?.ga, f: j.f, xi: j.xi, entraram: j.entraram || [] }));
  const jg = J(`dados/jogadores/${id}.json`);
  const elenco = [], vistos = new Set();
  for (const j of jogos) for (const [, pid, nome] of j.xi) if (!vistos.has(pid)) { vistos.add(pid); elenco.push({ id: pid, nome }); }
  for (const [pid, p] of Object.entries(jg.jogadores)) if (!vistos.has(pid)) { vistos.add(pid); elenco.push({ id: pid, nome: p.n }); }
  const doClube = (k) => k.clube === id || norm(k.nome).trim() === norm(byId[id].name).trim();
  const titulos = []; for (const c of Object.values(tit.comps)) { const x = c.clubes.find(doClube); if (x && x.titulos > 0) titulos.push({ comp: c.nome, titulos: x.titulos, anos: x.anos }); }
  const pd = { clubes: ctx.CLUBS, nome: (k) => byId[k]?.name || k, tabela: [], jogos: [], artilheiros: [], xg: null, previsao: null, temporada: () => [], chance: () => null };
  return { clube: { ...byId[id], serieA: true }, tecnico: TEC[id] || null, jogos, elenco, titulos, comps,
    artilheiros: (stats.artilhariaClubes?.[id] || []).map((a) => ({ id: String(a.id), nome: a.name, gols: a.golsClube ?? a.gols, jogos: a.jogos })),
    pergunte: { clubes: ctx.CLUBS, clubesNa: PERG.clubesNa, responde: (q) => PERG.responde(q, pd) },
    estat: { campos: jg.campos, jogadores: jg.jogadores }, resultados: form.clubs[id].all, tabela: live.standings, raiox: rx.clubs[id],
    artilheirosBR: stats.artilheiros, nomeDe: (x) => byId[x]?.name || x, dm: J("dados/departamento-medico.json").clubs[id], _jg: jg };
}

/* ---------- gabarito: contas feitas aqui, sem o assistente ---------- */
function gabarito(id, D) {
  const jg = D._jg, ci = (c) => jg.campos.indexOf(c), C = byId[id].name;
  const gols = (compSum, arq) => { const g = {}; for (const [pid, p] of Object.entries(jg.jogadores)) for (const r of p.jogos) if ((!compSum || r[ci("comp")] === compSum) && r[ci("min")] > 0) g[pid] = (g[pid] || 0) + (r[ci("g")] || 0); if (arq) for (const a of comps[arq].artilharia.filter((a) => a.clube === id)) g[a.atleta] = Math.max(g[a.atleta] || 0, a.gols); return g; };
  const nome = (pid) => jg.jogadores[pid]?.n || Object.values(comps).flatMap((c) => c.artilharia).find((a) => a.atleta === pid)?.nome || pid;
  const top = (g) => Object.entries(g).sort((a, b) => b[1] - a[1])[0];
  const temporada = {}; const compsSum = new Set(Object.values(jg.jogadores).flatMap((p) => p.jogos.map((r) => r[ci("comp")])));
  for (const c of compsSum) { const arq = Object.entries(ARQ).find(([k]) => norm(k) === norm(c).replace("paulistao", "paulista").replace("gauchao", "gaucho"))?.[1]; for (const [pid, n] of Object.entries(gols(c, arq))) temporada[pid] = (temporada[pid] || 0) + n; }
  const res = form.clubs[id].all.filter((j) => j.state === "post" && j.gf != null);
  const ano = res.map((j) => j.date).sort().at(-1).slice(0, 4), temp = res.filter((j) => j.date.startsWith(ano)).sort((a, b) => a.date.localeCompare(b.date));
  const R = (j) => (j.gf > j.ga ? "V" : j.gf < j.ga ? "D" : "E");
  const ap = (js) => Math.round((100 * js.reduce((s, j) => s + ({ V: 3, E: 1, D: 0 })[R(j)], 0)) / (3 * js.length));
  const tab = live.standings, li = tab.findIndex((r) => r[0] === id), L = tab[li];
  const fora = temp.filter((j) => !j.home), casa = temp.filter((j) => j.home);
  const goleada = temp.filter((j) => R(j) === "V").sort((a, b) => (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf)[0];
  const ultV = temp.filter((j) => R(j) === "V").at(-1), ult5 = temp.slice(-5).map(R).join("-");
  const advMais = Object.entries(temp.reduce((m, j) => ((m[j.opp] = (m[j.opp] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1])[0][0];
  const [tId, tG] = top(temporada), [sId, sG] = Object.entries(temporada).sort((a, b) => b[1] - a[1])[1];
  const contraAdv = jg.jogadores[tId]?.jogos.filter((r) => r[ci("min")] > 0 && norm(r[ci("opp")]) === norm(advMais)) || [];
  const marcouContra = contraAdv.reduce((s, r) => s + (r[ci("g")] || 0), 0);
  const pens = [stats.artilheiros.find((a) => String(a.id) === tId)?.pen || 0, ...Object.values(comps).map((c) => c.artilharia.find((a) => a.atleta === tId)?.pen || 0)].reduce((s, x) => s + x, 0);
  const fLib = (() => { const c = {}; for (const j of D.jogos) if (j.comp === "Libertadores" && j.f) c[j.f] = (c[j.f] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0]; })();
  const gk = (() => { const c = {}; for (const j of D.jogos) for (const [l, pid, n, pos] of j.xi) if (l === "G" || /^G/.test(pos || "")) c[n] = (c[n] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0]; })();
  const assCB = (() => { const a = {}; for (const [pid, p] of Object.entries(jg.jogadores)) for (const r of p.jogos) if (r[ci("comp")] === "Copa do Brasil" && r[ci("min")] > 0) a[pid] = (a[pid] || 0) + (r[ci("a")] || 0); return Math.max(0, ...Object.values(a)); })();
  const libJ = comps.libertadores.jogos.filter((j) => j.casa?.clube === id || j.fora?.clube === id);
  const titLib = Object.values(tit.comps).find((c) => /libertadores/i.test(c.nome))?.clubes.find((k) => (k.clube === id || norm(k.nome).trim() === norm(byId[id].name).trim()) && k.titulos > 0);
  const estadual = ESTADUAL[id], gEst = top(gols(estadual === "Paulista" ? "Paulistão" : estadual, ARQ[estadual]));
  const golsLib = libJ.length ? top(gols("Libertadores", "libertadores")) : null, golsCB = top(gols("Copa do Brasil", "copa-do-brasil"));
  const notaBR = (() => { let m = null; for (const p of Object.values(jg.jogadores)) { const ns = p.jogos.filter((r) => r[ci("comp")] === "Brasileirão" && r[ci("min")] > 0 && typeof r[ci("nota")] === "number").map((r) => r[ci("nota")]); if (ns.length >= 5) { const v = ns.reduce((a, b) => a + b, 0) / ns.length; if (!m || v > m.v) m = { n: p.n, v }; } } return m; })();
  const tem = (...xs) => (r) => xs.every((x) => (x instanceof RegExp ? x.test(r.texto) : r.texto.includes(String(x))));
  const n = (v) => `${v} `; // número seguido de espaço (evita "4" casar com "14")
  return [
    ["artilheiro na Libertadores", `quem é o artilheiro do ${C} na Libertadores?`, libJ.length ? tem(nome(golsLib[0]), n(golsLib[1])) : tem(/não disputou/)],
    ["continuação: e na Copa do Brasil?", ["quem é o artilheiro do time na Libertadores?", "e na Copa do Brasil?"], tem(nome(golsCB[0]), n(golsCB[1]))],
    ["artilheiro no estadual (súmula sem gols)", `quem é o artilheiro do ${C} no ${estadual}?`, tem(nome(gEst[0]), n(gEst[1]))],
    ["artilheiro da temporada (todas)", "quem é o artilheiro na temporada?", tem(nome(tId), n(tG))],
    ["gols do artilheiro na temporada", `quantos gols o ${nome(tId)} fez na temporada?`, tem(n(tG))],
    ["campanha na Libertadores", `como foi o ${C} na Libertadores?`, libJ.length ? tem(`${libJ.filter((j) => j.estado === "post").length} jogos`) : tem(/não disputou/)],
    ["artilheiro da competição inteira", "quem é o artilheiro da Copa do Brasil?", tem(comps["copa-do-brasil"].artilharia[0].nome)],
    ["vitórias no Brasileirão", `quantas vitórias o ${C} teve no Brasileirão?`, tem(`${L[3]} vitórias`)],
    ["posição e pontos", `em que posição o ${C} terminou o Brasileirão?`, tem(`${li + 1}º`, `${L[1]} pontos`)],
    ["pontos para o líder", "quantos pontos faltaram pro título?", li === 0 ? tem(/1º|primeiro/i) : tem(`${tab[0][1] - L[1]} ponto`)],
    ["aproveitamento fora de casa", `qual o aproveitamento do ${C} fora de casa?`, tem(`${ap(fora)}%`)],
    ["casa ou fora", `o ${C} joga melhor em casa ou fora?`, tem(ap(casa) >= ap(fora) ? "mais em casa" : "mais fora", `${ap(casa)}%`)],
    ["maior goleada", `qual foi a maior goleada do ${C} na temporada?`, tem(`${goleada.home ? goleada.gf : goleada.ga} x ${goleada.home ? goleada.ga : goleada.gf}`, goleada.opp)],
    ["última vitória", `quando foi a última vitória do ${C}?`, tem(ultV.opp, `${ultV.date.slice(8, 10)}/${ultV.date.slice(5, 7)}`)],
    ["últimos 5 jogos", `como estão os últimos 5 jogos do ${C}?`, tem(ult5)],
    ["saldo no Brasileirão", `qual o saldo de gols do ${C} no Brasileirão?`, tem(`${L[6] - L[7] > 0 ? "+" : ""}${L[6] - L[7]}`)],
    ["jogos na temporada", `quantos jogos o ${C} fez na temporada?`, tem(`${temp.length} jogos`)],
    ["gols sofridos no fim do jogo", `quantos gols o ${C} levou nos últimos 15 minutos?`, tem(n(rx.clubs[id].faixas.contra[5]) + "gol")],
    ["confronto com o adversário mais frequente", `qual foi o placar contra o ${advMais}?`, tem(advMais, `${temp.filter((j) => j.opp === advMais).length} jogos`)],
    ["jogador contra um adversário", `o ${nome(tId)} marcou contra o ${advMais}?`, contraAdv.length ? (marcouContra ? tem(/^Sim/, n(marcouContra)) : tem(/^Não/)) : tem(/não jogou/)],
    ["comparação de dois jogadores", `${nome(tId)} ou ${nome(sId)}, quem é melhor?`, tem(nome(tId), nome(sId), `${tG} gols`, `${sG} gols`)],
    ["gols de pênalti", `quantos gols de pênalti o ${nome(tId)} fez?`, pens ? tem(`${pens} gol`) : (r) => !r.ok],
    ["esquema na Libertadores", `qual esquema o time mais usou na Libertadores?`, fLib ? tem(fLib, /Libertadores/) : (r) => /não|ainda/.test(r.texto)],
    ["já ganhou a Libertadores?", `o ${C} já ganhou a Libertadores?`, titLib ? tem(/^Sim|Sim!/, `${titLib.titulos} título`) : tem(/Não/)],
    ["goleiro titular", "quem é o goleiro titular?", tem(gk)],
    ["erro de digitação", `artilhero do ${norm(C)} na libertadoris`, libJ.length ? tem(nome(golsLib[0])) : tem(/não disputou/)],
    ["assistências na Copa do Brasil", "quem deu mais assistencias na copa do brasil", tem(`(${assCB} em`)],
    ["melhor nota no Brasileirão", "qual jogador tem a melhor nota no Brasileirão?", tem(notaBR.n)],
    ["técnico", "quem é o técnico?", TEC[id]?.nome ? tem(TEC[id].nome) : (r) => r.ok],
    ["sem dado: gols de cabeça (honesto)", "quem marcou mais de cabeça?", (r) => !r.ok && /não (registra|tenho)/.test(r.texto), "honesto"],
    // casos que vieram dos testes cegos
    ["vitórias contra um adversário", `o ${C} venceu o ${advMais} quantas vezes?`, (() => { const v = temp.filter((j) => j.opp === advMais && R(j) === "V").length; return tem(v ? (v === 1 ? "Uma vez" : `${v} vezes`) : "Nenhuma vez"); })()],
    ["melhor defesa do campeonato", `o ${C} tem a melhor defesa?`, (() => { const pos = [...tab].sort((a, b) => a[7] - b[7]).findIndex((r) => r[0] === id) + 1; return pos === 1 ? tem(/^Sim/) : tem(/^Não/, `${pos}ª`, `${L[7]} gols sofridos`); })()],
    ["gols de pênalti do time", `quantos gols o ${C} fez de pênalti?`, (() => { let n = 0; for (const a of stats.artilheiros) if (a.club === id) n += +a.pen || 0; for (const c of Object.values(comps)) for (const a of c.artilharia) if (a.clube === id) n += +a.pen || 0; return n ? tem(`${n} gol`) : (r) => !r.ok || /não/.test(r.texto); })()],
    ["final da Libertadores", "qual foi o placar da final da Libertadores?", (() => { const f = libJ.find((j) => /^final$/i.test(j.faseNome) && j.estado === "post"); return f ? tem(`${(f.casa.clube === id ? f.casa : f.fora).gols} x ${(f.casa.clube === id ? f.fora : f.casa).gols}`) : tem(/não chegou à final/); })()],
    ["sem dado: estadual que o site não acompanha (honesto)", `quem foi o artilheiro do ${C} no Baiano?`, (r) => !r.ok && /não registra/.test(r.texto), "honesto"],
    ["sem dado: capitão (honesto)", `quem é o capitão do ${C}?`, (r) => !r.ok && /não (registra|tenho)/.test(r.texto), "honesto"],
  ];
}

let total = 0, certas = 0, honestas = 0;
const porTipo = {};
const erros = [];
for (const id of ["cruzeiro", "palmeiras", "flamengo"]) {
  const D = montaD(id);
  for (const [tipo, pergunta, confere, esperado] of gabarito(id, D)) {
    let mem = { turnos: [] }, r;
    try { for (const q of [].concat(pergunta)) { r = T.responde(q, D, mem); mem = { ...mem, ...(r.memoria || {}) }; } } catch (e) { r = { ok: false, texto: `ERRO: ${e.message}` }; }
    let passou = false;
    try { passou = confere(r); } catch { passou = false; }
    total++;
    porTipo[tipo] = porTipo[tipo] || { ok: 0, n: 0 }; porTipo[tipo].n++;
    if (passou) { porTipo[tipo].ok++; if (esperado === "honesto") honestas++; else certas++; }
    else erros.push(`${byId[id].name} · ${tipo}: "${[].concat(pergunta).at(-1)}" -> ${String(r?.texto).slice(0, 140)}`);
  }
}
const pct = (x) => `${Math.round((100 * x) / total)}%`;
console.log("== Benchmark de perguntas difíceis (3 clubes)");
for (const [t, v] of Object.entries(porTipo)) console.log(`${v.ok === v.n ? "ok   " : "FALHA"} ${t}: ${v.ok}/${v.n}`);
if (erros.length) console.log(`\nErros:\n- ${erros.join("\n- ")}`);
console.log(`\nMétricas: ${total} perguntas · certas ${certas} · honestas ${honestas} · erradas ${total - certas - honestas}`);
console.log(`Acerto (certas + honestas): ${pct(certas + honestas)}`);
process.exit((certas + honestas) / total >= 0.9 ? 0 : 1);
