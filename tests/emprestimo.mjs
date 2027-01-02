/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 105bcad7b0 · Entre Linhas */
/* Mesa de empréstimos (worker/emprestimo.mjs) com os dados reais do site, sem internet:
   os arquivos da mesa são montados aqui (scripts/emprestimos-dados.mjs) e a API os lê por um fetch de mentira.
   Rodar: node tests/emprestimo.mjs */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { gravaEmprestimos } from "../scripts/emprestimos-dados.mjs";
import worker from "../worker/ao-vivo.mjs";
import { rotaEmprestimo, desempenhoPositivo, salarioMinimo, prazoMaximo, taxaMinima, pedidaInicial, _emprestimo, SITE } from "../worker/emprestimo.mjs";

const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "emprestimo-"));
gravaEmprestimos(process.cwd(), pasta);
const pedidos = [];
const fetcher = async (url) => {
  pedidos.push(url);
  const arq = String(url).replace(`${SITE}/dados/mercado/emprestimos/`, "");
  if (!/^(clubes|g-[0-9a-f]{2})\.json$/.test(arq)) return new Response("não", { status: 404 });
  return new Response(fs.readFileSync(path.join(pasta, arq)), { status: 200 });
};
const AGORA = new Date("2026-12-18T12:00:00Z");
const cors = { "content-type": "application/json" };
const api = async (metodo, rota, corpo) => {
  const r = await rotaEmprestimo(new Request(`https://api.test${rota}`, { method: metodo, body: corpo == null ? undefined : typeof corpo === "string" ? corpo : JSON.stringify(corpo) }), {}, cors, { fetcher, agora: AGORA });
  return { status: r.status, d: await r.json() };
};
const negocia = (p) => api("POST", "/emprestimo/negociar", p);

let falhas = 0, n = 0;
const ok = (cond, nome, extra = "") => { n++; if (cond) console.log(`  ok  ${nome}`); else { falhas++; console.error(`  FALHOU  ${nome} ${extra}`); } };
const clubes = JSON.parse(fs.readFileSync(path.join(pasta, "clubes.json"), "utf8")).clubes;
const idDe = (cid, nome) => Object.entries(clubes[cid].jogadores).find(([, j]) => j.n === nome)?.[0];
const conversa = [];
const fala = (quem, txt) => conversa.push(`${quem}: ${txt}`);

console.log("Regras puras");
ok(desempenhoPositivo({ jogos: 10, min: 441, g: 2, a: 2, notas: 7, media: 7.1 }).positivo, "nota média 7,1 em 7 jogos com nota = positivo");
ok(!desempenhoPositivo({ jogos: 8, min: 318, g: 0, a: 0, notas: 8, media: 6.84 }).positivo, "nota 6,84 e nenhum gol = não positivo");
ok(desempenhoPositivo({ jogos: 10, min: 500, g: 3, a: 1, notas: 4, media: 6.5 }).positivo, "4 participações em gol com 500 min = positivo");
ok(!desempenhoPositivo({ jogos: 10, min: 300, g: 3, a: 1, notas: 4, media: 6.5 }).positivo, "4 participações mas só 300 min = não positivo");
ok(!desempenhoPositivo(null).positivo, "sem jogos = não positivo");
ok(taxaMinima({ v: 1e6 }, "novo") === 250000 && taxaMinima({ v: 1e6 }, "renovacao") === 350000, "taxa mínima: 25% (novo) e 35% (renovação)");
ok(salarioMinimo({ st: "titular" }, "novo") === 100 && salarioMinimo({ st: "reserva" }, "novo") === 60 && salarioMinimo({}, "renovacao") === 70, "salário mínimo por situação");
ok(prazoMaximo({ i: 20, ct: "2030-06" }, "novo", AGORA) === 24 && prazoMaximo({ i: 30, ct: "2030-06" }, "novo", AGORA) === 18, "prazo: até 24 meses (jovem) ou 18 (acima de 23)");
ok(prazoMaximo({ i: 20, ct: "2027-08" }, "novo", AGORA) === 6, "prazo não passa do fim do contrato");
ok(prazoMaximo({ i: 29, ct: "2026-12-31" }, "renovacao", AGORA) === 12, "na renovação, o fim do empréstimo atual não limita o prazo");

console.log("\nMonitor do Cruzeiro");
let r = await api("GET", "/emprestimo/monitor?clube=cruzeiro");
// o emprestado com bom desempenho muda com os dados reais (o do Palmeiras saiu da lista do Cruzeiro em 21/12):
// o teste procura, em todos os clubes, o primeiro emprestado com desempenho positivo
let bruno = null, clubeB = "cruzeiro";
for (const c of ["cruzeiro", ...Object.keys(clubes).filter((x) => x !== "cruzeiro")]) {
  const m = await api("GET", `/emprestimo/monitor?clube=${c}`);
  const x = m.d.emprestados?.find((y) => y.positivo === true && y.dono);
  if (x) { bruno = x; clubeB = c; break; }
}
ok(r.status === 200 && r.d.emprestados.length >= 1, `lista os emprestados ao Cruzeiro (${r.d.emprestados?.length})`);
ok(bruno && bruno.positivo === true, `${bruno?.nome} (do ${bruno?.dono}): desempenho positivo nos últimos 10 jogos`, JSON.stringify(r.d.emprestados?.map((x) => [x.nome, x.positivo])));
for (const e of r.d.emprestados || []) console.log(`        ${e.nome} (do ${e.dono}): ${e.situacao}`);

console.log(`\nRenovação do ${bruno?.nome} (${clubeB}, emprestado pelo ${bruno?.dono})`);
const idBruno = idDe(clubeB, bruno?.nome);
r = await negocia({ tipo: "renovacao", clube: clubeB, jogador: idBruno, etapa: "abrir" });
fala("Usuário", `Quero renovar o empréstimo do ${bruno?.nome}.`); fala(bruno?.dono, r.d.mensagem);
const precoCompra = r.d.preco;
ok(r.d.fase === "obrigacao" && precoCompra > 0, `o ${bruno?.dono} exerce a obrigação de compra (${precoCompra})`, JSON.stringify(r.d).slice(0, 200));
r = await negocia({ tipo: "renovacao", clube: clubeB, jogador: idBruno, etapa: "taxa", taxa: Math.round(precoCompra * 0.75) });
ok(r.d.fase === "obrigacao", "com a obrigação acionada, não dá para negociar taxa de renovação");
r = await negocia({ tipo: "renovacao", clube: clubeB, jogador: idBruno, etapa: "obrigacao", aceita: true });
fala("Usuário", "Aceito a compra."); fala(bruno?.dono, r.d.mensagem);
ok(r.d.fase === "fechado" && r.d.acordo?.compra === true && r.d.acordo.preco === precoCompra, "compra fechada");

// emprestado com desempenho abaixo do critério: também muda com os dados reais (o empréstimo do Viña acabou em 31/12/2026),
// então o teste procura um e faz as contas da taxa pelo valor dele
let resv = null, clubeR = null;
for (const c of ["cruzeiro", ...Object.keys(clubes).filter((x) => x !== "cruzeiro")]) {
  const m = await api("GET", `/emprestimo/monitor?clube=${c}`);
  const x = m.d.emprestados?.find((y) => y.positivo === false && y.dono && clubes[c].jogadores[idDe(c, y.nome)]?.v >= 1e6);
  if (x) { resv = x; clubeR = c; break; }
}
console.log(`\nRenovação do ${resv?.nome} (${clubeR}, emprestado pelo ${resv?.dono}): desempenho abaixo do critério`);
const idResv = idDe(clubeR, resv?.nome), jResv = clubes[clubeR].jogadores[idResv];
const pedidaR = pedidaInicial(jResv, "renovacao"), minR = taxaMinima(jResv, "renovacao"), ofertaR = Math.round(jResv.v * 0.3);
const base = { tipo: "renovacao", clube: clubeR, jogador: idResv };
r = await negocia({ ...base, etapa: "abrir" });
fala("Usuário", `Quero renovar o empréstimo do ${resv.nome}.`); fala(resv.dono, r.d.mensagem);
ok(r.d.fase === "taxa" && r.d.pedida === pedidaR, `abre pedindo 40% (${r.d.pedida})`);
r = await negocia({ ...base, etapa: "taxa", taxa: ofertaR });
fala("Usuário", `Ofereço € ${ofertaR}.`); fala(resv.dono, r.d.mensagem);
ok(r.d.resultado === "contraproposta" && r.d.contra === minR, `€ ${ofertaR} (30%) recebe contraproposta de 35%, arredondada (${r.d.contra})`);
r = await negocia({ ...base, etapa: "taxa", taxa: minR, tentativa: 1 });
fala("Usuário", `Aceito € ${minR}.`); fala(resv.dono, r.d.mensagem);
ok(r.d.fase === "salario" && r.d.resultado === "aceito", "taxa de 35% aceita, passa ao salário");
r = await negocia({ ...base, etapa: "salario", taxa: minR, salarioPct: 50 });
fala("Usuário", "Pagamos 50% do salário."); fala(resv.dono, r.d.mensagem);
ok(r.d.resultado === "recusado" && r.d.fase === "salario", "50% do salário é recusado (mínimo 70% na renovação)");
r = await negocia({ ...base, etapa: "salario", taxa: minR, salarioPct: 70, tentativa: 1 });
fala("Usuário", "Pagamos 70%."); fala(resv.dono, r.d.mensagem);
ok(r.d.fase === "prazo" && JSON.stringify(r.d.opcoes) === "[6,12]", "70% aceito; prazo de 6 ou 12 meses", JSON.stringify(r.d.opcoes));
r = await negocia({ ...base, etapa: "prazo", taxa: minR, salarioPct: 70, meses: 18 });
fala("Usuário", "Por 18 meses."); fala(resv.dono, r.d.mensagem);
ok(r.d.resultado === "contraproposta" && r.d.contra === 12, "18 meses é demais na renovação: contraproposta de 12");
r = await negocia({ ...base, etapa: "prazo", taxa: minR, salarioPct: 70, meses: 12 });
fala("Usuário", "Fechado, 12 meses."); fala(resv.dono, r.d.mensagem);
ok(r.d.fase === "fechado" && r.d.acordo.meses === 12 && r.d.acordo.taxa === minR && r.d.acordo.ateMes === "2027-12", "renovação fechada até 12/2027");

console.log("\nNão dá para pular etapas nem baixar o que foi recusado");
r = await negocia({ ...base, etapa: "prazo", taxa: 100000, salarioPct: 70, meses: 12 });
ok(r.d.fase === "taxa" && r.d.resultado === "recusado", "taxa abaixo do mínimo na etapa do prazo volta para a taxa");
r = await negocia({ ...base, etapa: "prazo", taxa: minR, salarioPct: 10, meses: 12 });
ok(r.d.fase === "salario", "salário abaixo do mínimo na etapa do prazo volta para o salário");

console.log("\nEmpréstimo novo: titular de outro clube da Série A para o Cruzeiro");
const [cidTit, idTit, tit] = Object.entries(clubes).filter(([c]) => c !== "cruzeiro").flatMap(([c, x]) => Object.entries(x.jogadores).map(([id, j]) => [c, id, j])).find(([, , j]) => j.st === "titular" && !j.de && j.v >= 2e6 && (!j.ct || j.ct > "2027-12"));
console.log(`        ${tit.n} (${cidTit})`);
const novo = { tipo: "novo", clube: "cruzeiro", jogador: idTit };
r = await negocia({ ...novo, etapa: "abrir" });
ok(r.d.fase === "taxa" && r.d.jogador.origem && r.d.pedida === Math.round(tit.v * 0.3 / 5e4) * 5e4, `${tit.n} (${tit.v}): o dono pede 30% (${r.d.pedida})`);
const min = taxaMinima(tit, "novo");
r = await negocia({ ...novo, etapa: "taxa", taxa: Math.round(min * 0.5) });
ok(r.d.resultado === "recusado" && r.d.tentativa === 1, "metade do mínimo: recusa");
r = await negocia({ ...novo, etapa: "taxa", taxa: Math.round(min * 0.5), tentativa: 1 });
r = await negocia({ ...novo, etapa: "taxa", taxa: Math.round(min * 0.5), tentativa: 2 });
ok(r.d.fase === "encerrada", "três recusas encerram a conversa");
r = await negocia({ ...novo, etapa: "salario", taxa: min, salarioPct: 80 });
ok(r.d.resultado === "contraproposta" && r.d.contra === 100, "titular: o dono só cede se o clube pagar 100% do salário");

console.log("\nEmpréstimo novo do mercado global: contrato perto do fim limita o prazo");
const g = {};
for (const f of fs.readdirSync(pasta).filter((x) => x.startsWith("g-"))) Object.assign(g, JSON.parse(fs.readFileSync(path.join(pasta, f), "utf8")));
const [idG, [nomeG]] = Object.entries(g).find(([id, x]) => /^2027-0[6-9]/.test(x[4] || "") && x[1] >= 1e6 && !Object.values(clubes).some((c) => c.jogadores[id]));
r = await negocia({ tipo: "novo", clube: "cruzeiro", jogador: idG, etapa: "salario", taxa: 1e9, salarioPct: 100 });
ok(r.d.fase === "prazo" && r.d.opcoes.every((m) => m <= 9), `${nomeG} (contrato até ${g[idG][4]}): só ${r.d.opcoes?.join("/")} meses`);
ok(pedidos.filter((u) => /g-[0-9a-f]{2}\.json/.test(u)).length >= 1 && !pedidos.some((u) => /global\.json/.test(u)), "a API baixa só um pedaço do mercado global (nunca o arquivo de 1,4 MB)");

console.log("\nEntradas inválidas");
ok((await negocia({ tipo: "novo", clube: clubeB, jogador: idBruno, etapa: "abrir" })).status === 409, "pegar emprestado quem já é do clube: 409");
ok((await negocia({ tipo: "renovacao", clube: cidTit, jogador: idTit, etapa: "abrir" })).status === 409, "renovar quem não está emprestado: 409");
ok((await negocia({ tipo: "novo", clube: "<script>", jogador: "1" })).status === 400, "clube inválido: 400");
ok((await negocia({ tipo: "x", clube: "cruzeiro", jogador: "1" })).status === 400, "tipo inválido: 400");
ok((await api("POST", "/emprestimo/negociar", "{nao é json")).status === 400, "corpo que não é JSON: 400");
ok((await api("POST", "/emprestimo/negociar", JSON.stringify({ tipo: "novo", clube: "cruzeiro", jogador: "1", x: "a".repeat(3000) }))).status === 400, "corpo grande demais: 400");
ok((await api("GET", "/emprestimo/negociar")).status === 405, "GET em negociar: 405");
ok((await api("GET", "/emprestimo/monitor?clube=nao-existe")).status === 404, "monitor de clube que não existe: 404");
ok((await negocia({ tipo: "novo", clube: "cruzeiro", jogador: "999999999", etapa: "abrir" })).status === 404, "jogador que não existe: 404");
_emprestimo.reset();
const fora = await rotaEmprestimo(new Request("https://api.test/emprestimo/monitor?clube=cruzeiro"), {}, cors, { fetcher: async () => new Response("", { status: 500 }) });
ok(fora.status === 503, "dados do site fora do ar: 503 com mensagem, sem quebrar");

console.log("\nPelo Worker inteiro (a rota precisa passar pelas travas de método e de proteção)");
// em 18/12/2026 a rota ficou atrás da trava que recusa todo POST: os testes de cima passavam e o site não negociava
const pw = await worker.fetch(new Request("https://w.test/emprestimo/negociar", { method: "POST", body: JSON.stringify({ tipo: "novo", clube: "<x>", jogador: "1" }) }), {});
ok(pw.status === 400, `POST /emprestimo/negociar chega à mesa (${pw.status}; 405 seria a trava de método)`);
const gw = await worker.fetch(new Request("https://w.test/emprestimo/regras"), {});
ok(gw.status === 200 && (await gw.json()).regras?.taxaNovo === 0.25, "GET /emprestimo/regras pelo Worker");

console.log("\nCaixa: nada fecha acima do que o clube ainda pode gastar");
r = await negocia({ tipo: "renovacao", clube: clubeB, jogador: idBruno, etapa: "obrigacao", aceita: true, caixa: precoCompra - 1 });
ok(r.d.semCaixa === true && r.d.fase === "obrigacao" && !r.d.acordo, "compra obrigatória com o caixa um euro abaixo do preço: não fecha");
r = await negocia({ ...base, etapa: "taxa", taxa: minR, caixa: minR - 1 });
ok(r.d.semCaixa === true && r.d.fase === "taxa", "taxa acima do caixa: não passa ao salário");
r = await negocia({ ...base, etapa: "prazo", taxa: minR, salarioPct: 70, meses: 12, caixa: minR - 1 });
ok(!r.d.acordo, "nem pulando para a última etapa");
r = await negocia({ ...base, etapa: "taxa", taxa: minR, caixa: minR });
ok(r.d.fase === "salario", "com o dinheiro exato, fecha");
const livre = Object.keys(JSON.parse(fs.readFileSync(path.join(pasta, "clubes.json"), "utf8")).livres || {})[0];
if (livre) ok((await negocia({ tipo: "novo", clube: "mirassol", jogador: livre, etapa: "abrir" })).status === 409, "quem está livre no mercado não se pede emprestado");

fs.rmSync(pasta, { recursive: true, force: true });
if (process.argv.includes("--conversa")) console.log(`\nConversa de exemplo:\n${conversa.join("\n\n")}`);
console.log(`\n${n - falhas}/${n} conferências passaram.`);
if (falhas) process.exit(1);
