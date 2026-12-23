/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 95c949b7f2 · Entre Linhas */
/* Jogadas descritas no Bora pro jogo: o motor (js/jogadas.js, num navegador de mentira) e o banco (worker/jogadas.mjs,
   D1 simulado). Confere também o "filme": a bola no pé de quem conduz, passes chegando no pé, ninguém teleportando,
   tudo dentro do campo, em vários cenários (corrida, bola parada, contra-ataque, pressão, Simular). Uso: node tests/jogadas.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import worker from "../worker/ao-vivo.mjs";
import { guardaJogada, leJogada, planoValido, limpaJogadas } from "../worker/jogadas.mjs";
import { d1Simulado } from "./sim/d1.mjs";

let ok = 0;
const t = async (nome, fn) => { await fn(); ok++; console.log("✓", nome); };

/* ---------- motor ---------- */
const janela = { SEG: { esc: (x) => String(x) }, matchMedia: () => ({ matches: false }), PLACAR_CONFIG: {} };
vm.runInNewContext(fs.readFileSync(new URL("../js/jogadas.js", import.meta.url), "utf8"), { window: janela, crypto: globalThis.crypto, TextEncoder });
const J = janela.JOGADAS;
// 4-2-3-1 do Flamengo e 3-4-2-1 do Palmeiras, como o campinho entrega (role, grupo, lateral, prof. sem e com a bola)
const F4231 = [["GOL", "G", 50, 4, 4], ["LD", "D", 86, 22, 40], ["ZAG", "D", 62, 18, 30], ["ZAG", "D", 38, 18, 30], ["LE", "D", 14, 22, 40], ["VOL", "M", 35, 28, 44], ["VOL", "M", 65, 28, 44], ["PE", "F", 14, 40, 76], ["MEI", "M", 50, 40, 72], ["PD", "F", 86, 40, 76], ["CA", "F", 50, 46, 88]];
const F3421 = [["GOL", "G", 50, 4, 4], ["ZAG", "D", 72, 18, 28], ["ZAG", "D", 50, 16, 26], ["ZAG", "D", 28, 18, 28], ["ALD", "D", 88, 30, 62], ["VOL", "M", 60, 30, 46], ["VOL", "M", 40, 30, 46], ["ALE", "D", 12, 30, 62], ["MEI", "M", 64, 42, 72], ["MEI", "M", 36, 42, 72], ["CA", "F", 50, 46, 86]];
const fla = ["Rossi", "Varela", "Léo Ortiz", "Danilo", "Alex Sandro", "Evertton", "Jorginho", "Samuel Lino", "Giorgian de Arrascaeta", "Luiz Araújo", "Pedro"];
const pal = ["Weverton", "Gómez", "Murilo", "Bruno Fuchs", "Giay", "Aníbal Moreno", "Evangelista", "Piquerez", "Ramón Sosa", "Maurício", "Flaco López"];
const forma = (F, nomes) => F.map(([role, g, l, dd, da], i) => ({ role, g, l, dd, da, p: { name: nomes[i] } }));
const ctx = { a: "flamengo", b: "palmeiras", A: { name: "Flamengo", short: "Flamengo", abbr: "FLA" }, B: { name: "Palmeiras", short: "Palmeiras", abbr: "PAL" }, sa: forma(F4231, fla), sb: forma(F3421, pal), fa: "4-2-3-1", fb: "3-4-2-1" };
const PEDIDO = "Quero simular um ataque do Flamengo com Samuel Lino e Arrascaeta atacando pelas beiradas e o Pedro infiltrando entre os dois zagueiros para ocasionar confusão no sistema defensivo e abrir espaço para um dos volantes dar um chute de fora da grande área, ocasionando em uma finalização. Em caso de falha, o contra-ataque do Palmeiras.";

await t("entende o pedido do dono: quem ataca, quem abre, quem infiltra, quem chuta e o contra-ataque", () => {
  const p = J.interpreta(PEDIDO, ctx);
  assert.equal(p.lado, "a", "o contra-ataque do Palmeiras não pode virar o ataque principal");
  assert.deepEqual([...p.abertos].sort(), [7, 8], "Samuel Lino e Arrascaeta pelas beiradas");
  assert.equal(p.infiltrador, 10, "Pedro infiltra");
  assert.ok([5, 6].includes(p.chutador), "um volante chuta de fora");
  assert.ok(p.a.largos && p.a.infiltra && p.a.longe && p.contra && !p.a.contragolpe);
});
await t("o plano é só código: nada do texto vai para o banco", () => {
  const p = J.interpreta(PEDIDO, ctx), s = JSON.stringify(p);
  assert.ok(!/Lino|Pedro|Flamengo|beirada/i.test(s), s);
  assert.deepEqual(planoValido(JSON.parse(s)), JSON.parse(s));
});
await t("quem faz o quê, o lado, a bola parada e o jeito de finalizar", () => {
  const p1 = J.interpreta("Arrascaeta cruza pela esquerda no segundo pau e o Pedro cabeceia no ângulo", ctx);
  assert.equal(p1.quem.cruza, 8); assert.equal(p1.quem.cabeca, 10); assert.equal(p1.setor, "esq"); assert.equal(p1.bpd, "segundo"); assert.equal(p1.fin, "angulo");
  assert.ok(p1.a.cruza && p1.a.cabeca);
  const p2 = J.interpreta(J.EXEMPLOS[3][1], ctx);
  assert.equal(p2.bp, "escanteio"); assert.equal(p2.bpd, "primeiro"); assert.equal(p2.setor, "esq"); assert.ok([2, 3].includes(p2.quem.cabeca), "um zagueiro cabeceia (o do lado do escanteio)");
  assert.notEqual(p2.quem.cobra, p2.quem.cabeca, "quem cobra não é quem cabeceia");
  const p3 = J.interpreta(J.EXEMPLOS[4][1], ctx);
  assert.equal(p3.bp, "falta"); assert.equal(p3.bpd, "direto"); assert.equal(p3.fin, "angulo"); assert.ok([8, 9].includes(p3.quem.chute), "o meia bate");
  const p4 = J.interpreta("pênalti para o Flamengo, o Pedro bate de cavadinha", ctx);
  assert.equal(p4.bp, "penalti"); assert.equal(p4.fin, "cavadinha"); assert.equal(p4.quem.chute, 10);
  const p5 = J.interpreta("contra-ataque do Palmeiras pela direita com Flaco López finalizando rasteiro", ctx);
  assert.equal(p5.lado, "b"); assert.ok(p5.a.contragolpe && !p5.contra); assert.equal(p5.setor, "dir"); assert.equal(p5.fin, "rasteiro");
  const p6 = J.interpreta(J.EXEMPLOS[2][1], ctx);
  assert.ok(p6.a.tabela && p6.a.dribla && !p6.a.cruza, "finalização cruzada não é cruzamento"); assert.equal(p6.fin, "cruzado");
  assert.equal(J.interpreta("escanteio curto pela direita", ctx).bpd, "curto");
  assert.equal(J.interpreta("falta levantada na área para o zagueiro cabecear", ctx).bpd, "area");
  assert.ok(J.interpreta("o Flamengo pressiona a saída de bola e rouba no campo de ataque", ctx).a.pressao);
  assert.ok(J.interpreta("troca de passes desde o goleiro até o ataque", ctx).a.saida);
});
await t("pedido vago e pedido do outro time", () => {
  assert.equal(J.interpreta("faz uma jogada bonita aí", ctx).a.tabela, true);
  assert.equal(J.interpreta("ataque do Palmeiras com cruzamento e cabeçada", ctx).lado, "b");
});

/* ---------- o filme: a bola acompanha os jogadores, ninguém teleporta, tudo dentro do campo ---------- */
const ESC = 1.45, m = (dx, dy) => Math.hypot(dx * 1.05, dy * 0.68);
function confere(nome, r, bolaParada = false) {
  const passo = 1 / 60;
  let antes = null, nPosse = 0, piorPosse = 0, piorBola = 0, piorFicha = 0, piorFichaK = "";
  for (let tt = 0; tt <= r.dur + 1e-9; tt += passo) {
    const E = J.estado(r, tt);
    assert.equal(Object.keys(E.f).length, 22, `${nome}: 22 fichas`);
    for (const [k, [x, y]] of Object.entries(E.f)) assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100, `${nome}: ${k} fora do campo em ${tt.toFixed(2)}`);
    const [bx, by, bz] = E.bola;
    assert.ok(bx >= 0 && bx <= 100 && by >= 0 && by <= 100 && bz >= 0 && bz < 2, `${nome}: bola fora em ${tt.toFixed(2)}`);
    // com dono, a bola está no pé dele (até 2,6 m à frente, nos toques da condução)
    if (E.dono) { nPosse++; const [px, py] = E.f[E.dono]; piorPosse = Math.max(piorPosse, m(bx - px, by - py)); }
    if (antes) {
      piorBola = Math.max(piorBola, m(bx - antes.bola[0], by - antes.bola[1]) / passo);
      for (const k in E.f) { const v = m(E.f[k][0] - antes.f[k][0], E.f[k][1] - antes.f[k][1]) / passo; if (v > piorFicha) { piorFicha = v; piorFichaK = k; } }
    }
    antes = E;
  }
  // pênalti e falta direta com gol: a bola sai do lugar dela e ninguém conduz
  if (!bolaParada) assert.ok(nPosse > 30, `${nome}: alguém conduz a bola`);
  assert.ok(piorPosse <= 2.7, `${nome}: bola longe de quem tem a posse (${piorPosse.toFixed(2)} m)`);
  // a bola mais rápida é o chute forte (28 m/s x 1,15 x 1,45 no tempo do campinho); nada pula de lugar
  assert.ok(piorBola <= 28 * 1.15 * ESC * 1.35, `${nome}: a bola pulou (${piorBola.toFixed(1)} m/s)`);
  // gente: pique de 7,8 m/s (o goleiro voa a quase o dobro) mais o time andando junto com a bola
  assert.ok(piorFicha <= 7.8 * 1.9 * ESC * 1.25, `${nome}: ${piorFichaK} rápido demais (${piorFicha.toFixed(1)} m/s)`);
  // a narração anda para a frente e cabe na jogada
  r.falas.forEach((f, i) => assert.ok(f[0] >= 0 && f[0] <= r.dur && (i === 0 || f[0] >= r.falas[i - 1][0]), `${nome}: fala fora de ordem`));
  // os segmentos da bola não deixam buraco no tempo
  r.bola.forEach((s, i) => { assert.ok(s.t1 >= s.t0, `${nome}: segmento ao contrário`); if (i) assert.ok(Math.abs(s.t0 - r.bola[i - 1].t1) < 0.02, `${nome}: buraco na bola em ${s.t0}`); });
  return { dur: r.dur, piorPosse, piorBola, piorFicha };
}
const CENARIOS = [
  ["pedido do dono", PEDIDO], ...J.EXEMPLOS.map(([n, x]) => [n, x]),
  ["escanteio curto", "Escanteio curto pela direita, o Arrascaeta cruza na marca do pênalti e o Léo Ortiz cabeceia"],
  ["falta na área", "Falta pela esquerda levantada na área para o zagueiro cabecear"],
  ["pênalti de cavadinha", "Pênalti: Pedro bate de cavadinha e faz o gol"],
  ["pressão alta", "O Flamengo pressiona a saída de bola do Palmeiras, rouba e o Pedro finaliza"],
  ["saída de bola", "Troca de passes desde o goleiro, o lateral apoia pela esquerda e cruza para o Pedro"],
  ["lançamento", "Lançamento do Jorginho nas costas da zaga para o Pedro chutar rasteiro"],
  ["ataque do Palmeiras", "Ataque do Palmeiras pelas beiradas com Ramón Sosa e Maurício, Flaco López cabeceia no primeiro pau"],
  ["contra do Palmeiras", "Contra-ataque do Palmeiras pela esquerda e chute cruzado"],
];
await t("cenários: a bola acompanha quem conduz, os passes chegam no pé e ninguém teleporta", async () => {
  for (const [nome, texto] of CENARIOS) {
    const p = J.interpreta(texto, ctx), k = await J.chaveDe(texto, ctx), r = J.roteiro(p, ctx, k);
    const direta = p.bp === "penalti" || (p.bp === "falta" && p.bpd !== "area");
    const x = confere(nome, r, direta);
    assert.ok(x.dur > 4 && x.dur < 30, `${nome}: duração ${x.dur}`);
    // falhar e contra-atacar também segue as regras
    if (r.resultado !== "gol") confere(`${nome} (contra)`, J.roteiro({ ...p, pede: "defesa", contra: true }, ctx, `${k}:falha`), direta);
    // a mesma chave dá sempre a mesma jogada (o banco pode reaproveitar)
    assert.deepEqual(J.roteiro(p, ctx, k), r);
  }
});
await t("roteiro do pedido: o volante chuta de fora da área, falha e o Palmeiras sai pela brecha", async () => {
  const p = J.interpreta(PEDIDO, ctx), k = await J.chaveDe(PEDIDO, ctx), r = J.roteiro(p, ctx, k);
  assert.match(k, /^[0-9a-f]{32}$/);
  assert.notEqual(r.resultado, "gol", "quem pede o contra-ataque quer ver a falha");
  assert.ok(r.brecha && ["esquerdo", "central", "direito"].includes(r.brecha.lado));
  const texto = r.falas.map((f) => f[1]).join(" ");
  assert.match(texto, /Samuel Lino e Arrascaeta abrem o campo/);
  assert.match(texto, /Pedro infiltra entre os zagueiros/);
  assert.match(texto, /bomba de fora da área/);
  assert.match(texto, /A bola é do Palmeiras/);
  assert.ok(!/só 0|ficaram só 1 /.test(texto), "concordância");
});
await t("o pedido vira o filme: cruzamento no segundo pau, cabeçada, escanteio na primeira trave, pênalti e gol no canto", async () => {
  // cruzamento: a bola sobe (tem altura) e chega no segundo pau, onde está quem cabeceia
  const p = J.interpreta("Arrascaeta cruza pela esquerda no segundo pau e o Pedro cabeceia", ctx), r = J.roteiro(p, ctx, "x1");
  const cruz = r.bola.find((s) => s.tipo === "cruz");
  assert.ok(cruz && cruz.h > 0.5, "o cruzamento vai pelo alto");
  assert.ok(cruz.para[1] > 50, "pela esquerda, o segundo pau fica do outro lado");
  const depois = r.bola[r.bola.indexOf(cruz) + 1];
  assert.equal(depois.tipo, "posse"); assert.equal(depois.k, "A10", "quem recebe o cruzamento é o Pedro");
  assert.ok(r.falas.some(([, f]) => /Arrascaeta chega à linha de fundo e cruza no segundo pau/.test(f)));
  assert.ok(r.falas.some(([, f]) => /Pedro cabeceia/.test(f)));
  // escanteio na primeira trave: a bola sai do canto da esquerda e o zagueiro ataca a primeira trave
  const pe2 = J.interpreta(J.EXEMPLOS[3][1], ctx), e = J.roteiro(pe2, ctx, "x2"), ce = e.bola.find((s) => s.tipo === "cruz");
  assert.ok(ce.de[0] > 97 && ce.de[1] < 5, "a bola sai do canto"); assert.ok(ce.para[0] > 94 && ce.para[1] < 50, "e vai na primeira trave");
  assert.equal(e.bola.find((s) => s.tipo === "posse" && s.t0 >= ce.t1 - 0.01).k, `A${pe2.quem.cabeca}`, "o zagueiro cabeceia");
  // pênalti com gol: a bola sai da marca e entra no gol
  const pen = J.roteiro(J.interpreta("pênalti, Pedro bate no canto e faz o gol", ctx), ctx, "x3"), ch = pen.bola.find((s) => s.tipo === "chute");
  assert.ok(Math.abs(ch.de[0] - 88.6) < 0.1 && ch.para[0] > 99 && ch.para[1] > 44.6 && ch.para[1] < 55.4, "do pênalti para dentro do gol");
  assert.ok(pen.marcas.some((x) => x[0] === "gol"));
});
await t("o time inteiro se mexe com a bola e o marcador pressiona quem conduz", async () => {
  const p = J.interpreta(PEDIDO, ctx), r = J.roteiro(p, ctx, await J.chaveDe(PEDIDO, ctx));
  const a = J.estado(r, 0.5), b = J.estado(r, Math.min(r.dur, 6));
  const mexeram = Object.keys(a.f).filter((k) => m(a.f[k][0] - b.f[k][0], a.f[k][1] - b.f[k][1]) > 1.5).length;
  assert.ok(mexeram >= 14, `só ${mexeram} se mexeram`);
  assert.ok(r.pressao.length >= 2, "alguém pressiona quem conduz");
});
await t("Simular: modelos para os dois times, sem repetir a jogada seguida", () => {
  assert.equal(typeof J.simula, "function");
  for (let n = 0; n < 12; n++) {
    const lado = n % 2 ? "b" : "a", r = J.roteiro({ v: 2, lado, cit: [], a: Object.fromEntries(J.ACOES.map((x) => [x, false])), chutador: null, abertos: [], infiltrador: null, pede: null, contra: false, setor: null, bp: ["escanteio", "falta", "penalti", null][n % 4], bpd: null, fin: null, quem: {} }, ctx, `sim${n}`);
    confere(`simular ${n}`, r, true);
  }
});

/* ---------- banco ---------- */
const DB = d1Simulado(), env = { DB }, chave = "ab".repeat(16), plano = J.interpreta(PEDIDO, ctx);
await t("guarda, lê e soma quem pediu igual", async () => {
  assert.equal((await guardaJogada(env, chave, JSON.stringify({ a: "flamengo", b: "palmeiras", plano }))).status, 200);
  assert.equal((await guardaJogada(env, chave, JSON.stringify({ a: "flamengo", b: "palmeiras", plano }))).status, 200);
  const r = await leJogada(env, chave);
  assert.equal(r.n, 2);
  assert.deepEqual(r.plano, JSON.parse(JSON.stringify(planoValido(plano))));
  assert.equal((await leJogada(env, "cd".repeat(16))).status, 404);
});
await t("recusa texto, campo estranho, chave ou clube fora do padrão", async () => {
  const ruim = [{ ...plano, lado: "c" }, { ...plano, cit: ["<script>"] }, { ...plano, cit: [11] }, { ...plano, pede: "golaço" }, { ...plano, a: { ...plano.a, xss: true } },
    { ...plano, a: { ...plano.a, largos: "sim" } }, { ...plano, abertos: [1, 2, 3] }, { ...plano, contra: 1 }, { ...plano, v: 0 },
    { ...plano, setor: "<b>" }, { ...plano, bp: "voleibol" }, { ...plano, fin: "golaço" }, { ...plano, quem: { cruza: 11 } }, { ...plano, quem: { xss: 1 } }, { ...plano, quem: [1] }];
  for (const p of ruim) assert.equal((await guardaJogada(env, chave, JSON.stringify({ a: "flamengo", b: "palmeiras", plano: p }))).status, 400, JSON.stringify(p).slice(0, 80));
  assert.equal((await guardaJogada(env, "x".repeat(32), JSON.stringify({ a: "flamengo", b: "palmeiras", plano }))).status, 400);
  assert.equal((await guardaJogada(env, chave, JSON.stringify({ a: "<b>", b: "palmeiras", plano }))).status, 400);
  assert.equal((await guardaJogada(env, chave, JSON.stringify({ a: "flamengo", b: "flamengo", plano }))).status, 400);
  assert.equal((await guardaJogada(env, chave, "{")).status, 400);
  // campo a mais no plano não entra no banco
  await guardaJogada(env, "ef".repeat(16), JSON.stringify({ a: "flamengo", b: "palmeiras", plano: { ...plano, texto: "ofensa" } }));
  assert.ok(!JSON.stringify(DB._db.prepare("SELECT * FROM jogadas").all()).includes("ofensa"));
});
await t("rotas do Worker: GET e POST", async () => {
  const pede = (m, c, corpo) => worker.fetch(new Request(`https://api.teste/jogadas/${c}`, { method: m, body: corpo, headers: corpo ? { "content-type": "text/plain" } : {} }), env, { waitUntil() {} });
  assert.equal((await pede("POST", "12".repeat(16), JSON.stringify({ a: "flamengo", b: "palmeiras", plano }))).status, 200);
  const g = await pede("GET", "12".repeat(16));
  assert.equal(g.status, 200);
  assert.equal((await g.json()).plano.lado, "a");
  assert.equal((await pede("GET", "zz".repeat(16))).status, 404);
});
await t("limpeza: pedida uma vez só e esquecida sai; a popular fica", async () => {
  const antes = DB._db.prepare("SELECT COUNT(*) AS n FROM jogadas").get().n;
  await limpaJogadas(env, Date.now() + 200 * 864e5);
  const depois = DB._db.prepare("SELECT chave FROM jogadas").all().map((x) => x.chave);
  assert.ok(antes > depois.length && depois.includes(chave));
});
console.log(`\n${ok} testes passaram`);
