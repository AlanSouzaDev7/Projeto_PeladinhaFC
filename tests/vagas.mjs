/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 6e566404dd · Entre Linhas */
/* Vagas do Brasileirão (js/vagas.js): G-7 com o Palmeiras campeão da Libertadores; 8º condicional enquanto o Grêmio
   (finalista da Copa do Brasil) puder cair; G-8 se ele cair; Sul-Americana nas 6 seguintes. Sem rede.
   Uso: node tests/vagas.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(new URL("../js/vagas.js", import.meta.url), "utf8"), ctx);
const { VAGAS } = ctx.window;
let ok = 0;
const t = (nome, fn) => { fn(); ok++; console.log("✓", nome); };

// classificação do ge em 30/11/2026, antes da 38ª rodada [id, pontos, jogos]
const GE = [["flamengo", 81], ["palmeiras", 74], ["cruzeiro", 69], ["fluminense", 63], ["athletico-pr", 57], ["bahia", 57], ["santos", 53], ["atletico-mg", 52], ["bragantino", 50], ["vasco", 50],
  ["sao-paulo", 48], ["coritiba", 46], ["vitoria", 44], ["corinthians", 44], ["mirassol", 44], ["botafogo", 43], ["internacional", 41], ["gremio", 41], ["remo", 32], ["chapecoense", 24]];
const tabela = (lista, j = 37) => lista.map(([id, p], i) => ({ id, p, j, pos: i + 1 }));

t("hoje (1 rodada para o fim): G-7, 8º condicional pelo Grêmio, Sul-Americana do 9º ao 13º", () => {
  const S = VAGAS.situacao(tabela(GE));
  assert.equal(S.nLib, 7);
  assert.deepEqual([1, 4, 5, 7, 8, 9, 13, 14, 16, 17, 20].map(S.zona), ["lib", "lib", "pre", "pre", "pre cond", "sul", "sul", "", "", "z4", "z4"]);
  assert.match(S.nome(8), /Pré-Libertadores se o Grêmio cair/);
  assert.equal(S.cond[0].estado, "aberta");
  assert.match(S.legenda(), /8º Pré-Libertadores se o Grêmio cair/);
  assert.match(S.legenda(), /5º a 7º Pré-Libertadores/);
  assert.match(S.legenda(), /ge \(28\/11\/2026\)/);
});
t("Grêmio rebaixado no fim: G-8 (8º vai à pré-Libertadores) e Sul-Americana do 9º ao 14º", () => {
  const fim = GE.map(([id, p]) => [id, id === "gremio" ? 41 : id === "internacional" ? 44 : id === "botafogo" ? 46 : p]);
  fim.sort((a, b) => b[1] - a[1]);
  const S = VAGAS.situacao(tabela(fim, 38));
  assert.equal(VAGAS.rebaixamento(tabela(fim, 38), "gremio"), "caiu");
  assert.equal(S.nLib, 8);
  assert.deepEqual([7, 8, 9, 14, 15].map(S.zona), ["pre", "pre", "sul", "sul", ""]);
  assert.match(S.legenda(), /rebaixado e perdeu a vaga/);
});
t("Grêmio salvo no fim: G-7 e Sul-Americana do 8º ao 13º", () => {
  const fim = GE.map(([id, p]) => [id, id === "gremio" ? 44 : p]);
  fim.sort((a, b) => b[1] - a[1]);
  const S = VAGAS.situacao(tabela(fim, 38));
  assert.equal(VAGAS.rebaixamento(tabela(fim, 38), "gremio"), "salvo");
  assert.equal(S.nLib, 7);
  assert.deepEqual([7, 8, 13, 14].map(S.zona), ["pre", "sul", "sul", ""]);
  assert.doesNotMatch(S.legenda(), /se o Grêmio cair/);
});
t("rebaixamento matemático antes do fim também conta (sem pontos para alcançar ninguém)", () => {
  const L = tabela(GE, 37);
  assert.equal(VAGAS.rebaixamento(L, "chapecoense"), "caiu"); // 24 + 3 = 27 < 16º
  assert.equal(VAGAS.rebaixamento(L, "flamengo"), "salvo");
  assert.equal(VAGAS.rebaixamento(L, "gremio"), "aberto");
});
t("título decidido: Flamengo com 81 e o Palmeiras no máximo 77 (1 rodada) já é campeão; com 3 rodadas, ainda não", () => {
  assert.equal(VAGAS.situacao(tabela(GE, 37)).campeao, "flamengo");
  assert.equal(VAGAS.situacao(tabela(GE, 37)).nome(1), "Campeão brasileiro");
  assert.match(VAGAS.situacao(tabela(GE, 37)).legenda(), /é o campeão brasileiro de 2026/);
  assert.equal(VAGAS.situacao(tabela(GE, 35)).campeao, null);
});
console.log(`${ok} testes das vagas passaram`);
