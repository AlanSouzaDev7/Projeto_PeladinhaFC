/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 6e93f9faba · Entre Linhas */
/* Ídolo eterno dos clubes de fora (scripts/idolos-wikidata.mjs): as travas contra erro de cadastro e a conferência na
   Wikipédia. Sem internet. Uso: node tests/idolos.mjs */
import assert from "node:assert/strict";
import { escolhe, pelaWikipedia } from "../scripts/idolos-wikidata.mjs";

let ok = 0;
const t = (nome, fn) => { fn(); ok++; console.log("✓", nome); };
const c = (nome, gols, jogos, extra = {}) => ({ nome, gols, jogos, ...extra });

t("Barcelona: o Wikidata sem os gols do Messi não vira 'Samitier é o maior'", () => {
  const wiki = "Josep Samitier was one of the club's early stars. Lionel Messi is the club's all-time top scorer, with 672 goals.";
  assert.equal(escolhe([c("Josep Samitier", 333, 454)], wiki), null);
});
t("Arsenal: Henry, apontado como artilheiro na Wikipédia, é o ídolo", () => {
  const wiki = "Thierry Henry is the club's record goalscorer with 228 goals. Ian Wright scored 185.";
  assert.equal(escolhe([c("Ian Wright", 128, 221), c("Thierry Henry", 228, 377)], wiki)?.nome, "Thierry Henry");
});
t("goleiro, gols sem jogos e média impossível ficam de fora", () => {
  const wiki = "Agustín Orión top scorer? No. Joshua Kimmich record goalscorer. Fulano de Tal maximo goleador.";
  assert.equal(escolhe([c("Agustín Orión", 120, 131, { goleiro: true }), c("Joshua Kimmich", 318, 0), c("Fulano de Tal", 300, 100)], wiki), null);
});
t("artilheiro em outras línguas (alemão, italiano, espanhol, francês, português)", () => {
  assert.equal(escolhe([c("Uwe Seeler", 404, 476)], "Uwe Seeler ist der Rekordtorschütze des Vereins.")?.nome, "Uwe Seeler");
  assert.equal(escolhe([c("Giuseppe Meazza", 241, 348)], "Giuseppe Meazza è il miglior marcatore della storia nerazzurra.")?.nome, "Giuseppe Meazza");
  assert.equal(escolhe([c("Ángel Labruna", 293, 515)], "Ángel Labruna, máximo goleador histórico del club.")?.nome, "Ángel Labruna");
  assert.equal(escolhe([c("Delio Onnis", 223, 280)], "Delio Onnis est le meilleur buteur de l'histoire du club.")?.nome, "Delio Onnis");
  assert.equal(escolhe([c("Fernando Peyroteo", 331, 197)], "Peyroteo é o maior artilheiro da história do clube.")?.nome, "Fernando Peyroteo");
});
t("sobrenome em outra frase não conta", () => {
  const wiki = "Henry played here for eight years. The top scorer list is long.";
  assert.equal(escolhe([c("Thierry Henry", 228, 377)], wiki), null);
});
t("Boca: o primeiro não se confirma e o robô não desce para um nome menor (Riquelme, 38 gols)", () => {
  const wiki = "Martín Palermo es el máximo goleador histórico del club, junto a ídolos como Riquelme.";
  assert.equal(escolhe([c("Roberto Cherro", 213, 292), c("Juan Román Riquelme", 38, 151)], wiki), null);
});
t("recorde de uma temporada não é 'maior da história' (Haaland no City)", () => {
  assert.equal(escolhe([c("Erling Haaland", 118, 138)], "Haaland broke the record for most goals in a Premier League season."), null);
});
t("frase de recorde batido não confirma (Samitier 'até' Messi)", () => {
  assert.equal(escolhe([c("Josep Samitier", 333, 454)], "Samitier fue el máximo goleador histórico del club hasta que lo superó César."), null);
});
t("menos de 50 gols não vira 'o maior da história'", () => {
  assert.equal(escolhe([c("Nicolas Pépé", 35, 74)], "Nicolas Pépé, all-time top scorer? Not really."), null);
});
t("segunda via: a Wikipédia aponta o artilheiro que o Wikidata não tem os gols (Messi)", () => {
  const todos = [{ qid: "Q1", nome: "Josep Samitier" }, { qid: "Q2", nome: "Lionel Messi" }, { qid: "Q3", nome: "César Rodríguez" }];
  assert.equal(pelaWikipedia(todos, "Josep Samitier was an early star. Lionel Messi is the club's all-time top scorer with 672 goals.")?.nome, "Lionel Messi");
  assert.equal(pelaWikipedia(todos, "Messi surpassed César Rodríguez to become the all-time top scorer."), null, "recorde batido");
  assert.equal(pelaWikipedia([{ qid: "Q9", nome: "Pelé" }], "Pelé is the all-time top scorer."), null, "nome de uma palavra só");
});
t("'terceiro maior artilheiro' não é o maior (Suárez) e o sobrenome único acha o Messi", () => {
  const todos = [{ qid: "Q5", nome: "Luis Suárez" }, { qid: "Q2", nome: "Lionel Messi" }, { qid: "Q6", nome: "Rafael Márquez" }];
  assert.equal(pelaWikipedia(todos, "Luis Suárez is the club's third all-time top scorer."), null);
  assert.equal(pelaWikipedia(todos, "Luis Suárez es uno de los máximos goleadores históricos del club."), null);
  assert.equal(pelaWikipedia(todos, "Messi is the club's all-time top scorer, with 672 goals.")?.nome, "Lionel Messi");
});
t("Barcelona de verdade: frases grudadas por espaço invisível e o nome mais perto da expressão", () => {
  const todos = [{ qid: "Q5", nome: "Luis Suárez" }, { qid: "Q2", nome: "Lionel Messi" }, { qid: "Q7", nome: "José Samitier" }];
  const wiki = "Los jugadores que más tantos han marcado son: Lionel Messi, César Rodríguez, Luis Suárez, Ladislao Kubala, y José Samitier.\u200B Destaca el argentino Lionel Messi como máximo goleador histórico con 672 anotaciones.";
  assert.equal(pelaWikipedia(todos, wiki)?.nome, "Lionel Messi");
});
t("frases reais: River ('topscorer', 'Jugador con más goles'), Celta e Racing ('Entre los...'), Atlético ('tercera Copa')", () => {
  assert.equal(escolhe([c("Ángel Labruna", 293, 515)], "Ángel Labruna had an outstanding career (he is club's all-time topscorer with 293 goals in 515 matches played).")?.nome, "Ángel Labruna");
  assert.equal(escolhe([c("Ángel Labruna", 293, 515)], "Jugador con más goles: Ángel Labruna (317 goles en competiciones oficiales).")?.nome, "Ángel Labruna");
  assert.equal(escolhe([c("Iago Aspas", 203, 512)], "Entre los jugadores en activo en la actualidad del club Iago Aspas es el jugador que más temporadas acumula, al igual que es el máximo goleador histórico.")?.nome, "Iago Aspas");
  assert.equal(escolhe([c("Alberto Ohaco", 244, 278)], "Entre los más destacados se encuentra el delantero Alberto Ohaco, jugador de un solo club, máximo goleador histórico (244) de la institución;")?.nome, "Alberto Ohaco");
  assert.equal(escolhe([c("Luis Aragonés", 173, 265)], "En la temporada 1964/65, la del debut de Luis Aragonés -quien acabaría siendo el máximo goleador histórico del Atlético, con 172 goles en partidos oficiales -, el Atlético obtuvo su tercera Copa del Generalísimo.")?.nome, "Luis Aragonés");
  assert.equal(escolhe([c("Iago Aspas", 203, 512)], "Iago Aspas is one of the club's all-time top scorers."), null, "plural não conta");
});
console.log(`\n${ok} testes passaram`);
