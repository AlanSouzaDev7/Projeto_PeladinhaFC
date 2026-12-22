/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura f46b77c39a · Entre Linhas */
/* Previsão da tabela final, sem rede: simulação de Monte Carlo com semente fixa. Uso: node tests/previsao.mjs */
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const P = createRequire(import.meta.url)("../js/previsao.js");
let ok = 0;
const t = (nome, fn) => { fn(); ok++; console.log("✓", nome); };
const tab = (id, p, w = 0, gf = 0, ga = 0) => ({ id, p, w, gf, ga });

t("as chances de cada posição somam 100% para cada clube e para cada posição", () => {
  const r = P.simula([tab("a", 50), tab("b", 49), tab("c", 48), tab("d", 47)], [{ home: "a", away: "b", xh: 1.2, xa: 1.2 }, { home: "c", away: "d", xh: 1.2, xa: 1.2 }], 4000, 3);
  for (const c of r) assert.ok(Math.abs(c.posicoes.reduce((x, y) => x + y, 0) - 1) < 1e-9);
  for (let k = 0; k < 4; k++) assert.ok(Math.abs(r.reduce((s, c) => s + c.posicoes[k], 0) - 1) < 1e-9);
});
t("sem jogos restantes, a tabela de hoje é a final (desempate: pontos, vitórias, saldo, gols pró)", () => {
  const r = P.simula([tab("a", 50, 15, 40, 20), tab("b", 50, 16, 30, 25), tab("c", 50, 16, 35, 25), tab("d", 50, 16, 36, 26)], [], 50, 1);
  const pos = Object.fromEntries(r.map((c) => [c.id, c.provavel]));
  assert.deepEqual(pos, { d: 1, c: 2, b: 3, a: 4 }); // c e d: mesmos pontos, vitórias e saldo (+10); d tem mais gols pró (36 x 35)
});
t("com folga de pontos e poucos jogos, título garantido; quem não alcança mais fica fora", () => {
  const r = P.simula([tab("lider", 80, 25), tab("vice", 70, 21), tab("lanterna", 10, 2)], [{ home: "vice", away: "lider", xh: 1.5, xa: 1 }], 2000, 9);
  assert.equal(r.find((c) => c.id === "lider").titulo, 1);
  assert.equal(r.find((c) => c.id === "lanterna").posicoes[2], 1);
});
t("mesma semente, mesmo resultado; o time mais forte tende a somar mais pontos", () => {
  const jogos = [{ home: "a", away: "b", xh: 2.2, xa: 0.6 }, { home: "b", away: "a", xh: 0.8, xa: 1.9 }];
  const r1 = P.simula([tab("a", 30), tab("b", 30)], jogos, 3000, 42), r2 = P.simula([tab("a", 30), tab("b", 30)], jogos, 3000, 42);
  assert.deepEqual(r1, r2);
  assert.ok(r1.find((c) => c.id === "a").pontos > r1.find((c) => c.id === "b").pontos + 2);
});
t("objetivo: o primeiro que ainda está em jogo (título, G6, escapar do Z4, Sul-Americana)", () => {
  assert.equal(P.objetivo({ titulo: 0.4, g6: 1, z4: 0, sula: 0 }).chave, "titulo");
  assert.equal(P.objetivo({ titulo: 0, g6: 0.7, z4: 0, sula: 0.3 }).chave, "g6");
  assert.equal(P.objetivo({ titulo: 0, g6: 0, z4: 0.2, sula: 0 }).chave, "fica");
  assert.equal(P.objetivo({ titulo: 1, g6: 1, z4: 0, sula: 0 }), null);
});
t("impacto de um jogo: vencer vale mais que empatar, que vale mais que perder", () => {
  const tabela = [tab("a", 60, 18), tab("b", 59, 18), tab("c", 30, 8), tab("d", 29, 8)];
  const jogos = [{ id: "j1", home: "a", away: "b", xh: 1.3, xa: 1.2 }, { id: "j2", home: "c", away: "a", xh: 1, xa: 1.4 }, { id: "j3", home: "b", away: "d", xh: 1.5, xa: 0.9 }];
  const obj = P.objetivo(P.simula(tabela, jogos, 2000, 5).find((c) => c.id === "a"));
  const i = P.impacto(tabela, jogos, "j1", "a", obj, 3000, 5);
  assert.equal(obj.chave, "titulo");
  assert.ok(i.vitoria > i.empate && i.empate > i.derrota);
});
// em fatias (lotes com sementes diferentes, devolvendo a vez ao navegador): mesmo resultado dentro do ruído estatístico
const tb = [{ id: "a", p: 50, w: 15, gf: 40, ga: 20 }, { id: "b", p: 48, w: 14, gf: 35, ga: 22 }, { id: "c", p: 30, w: 8, gf: 20, ga: 30 }];
const jg = [{ home: "a", away: "b", xh: 1.4, xa: 1.1 }, { home: "b", away: "c", xh: 1.6, xa: 0.9 }, { home: "c", away: "a", xh: 1, xa: 1.5 }];
const fat = await P.simulaFatiado(tb, jg, 6000, 3), dir = P.simula(tb, jg, 6000, 3);
t("simulação em fatias: probabilidades somam 1 e batem com a simulação direta (±3 pontos)", () => {
  for (const c of fat) assert.ok(Math.abs(c.posicoes.reduce((x, y) => x + y, 0) - 1) < 1e-9);
  for (const c of fat) { const d = dir.find((x) => x.id === c.id); assert.ok(Math.abs(c.titulo - d.titulo) < 0.03, `${c.id}: ${c.titulo} x ${d.titulo}`); }
  assert.deepEqual(fat.map((x) => x.provavel), dir.map((x) => x.provavel));
});
t("vagas reais: G-7 fixo e o 8º só nas simulações em que o Grêmio cai; Sul-Americana nas 6 seguintes", () => {
  // 20 clubes, Grêmio em 18º, uma rodada para o fim
  const ids = Array.from({ length: 20 }, (_, i) => (i === 17 ? "gremio" : `t${i}`));
  const tabela = ids.map((id, i) => ({ id, p: i < 14 ? 80 - i * 3 : 44 - (i - 14), w: 20 - i, gf: 40, ga: 30 })); // briga aberta no fim da tabela
  const jogos = Array.from({ length: 10 }, (_, k) => ({ home: ids[k], away: ids[19 - k], xh: 1.3, xa: 1.1 }));
  const res = P.simula(tabela, jogos, 4000, 7, { lib: 7, sul: 6, cond: ["gremio"] });
  const g = res.find((x) => x.id === "gremio");
  const somaLib = res.reduce((s, x) => s + x.g6, 0), somaSul = res.reduce((s, x) => s + x.sula, 0);
  assert.ok(Math.abs(somaLib - (7 + g.z4)) < 1e-9, `Libertadores ${somaLib} x 7 + ${g.z4}`);
  assert.ok(Math.abs(somaSul - 6) < 1e-9);
  assert.ok(g.z4 > 0.2 && g.z4 < 1, "o Grêmio pode cair nesta tabela");
  const semVagas = P.simula(tabela, jogos, 2000, 7);
  assert.ok(Math.abs(semVagas.reduce((s, x) => s + x.g6, 0) - 6) < 1e-9, "sem regras: G6 como antes");
});
console.log(`\n${ok} testes da previsão passaram`);
