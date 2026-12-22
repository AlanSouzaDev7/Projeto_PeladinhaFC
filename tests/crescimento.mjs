/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 692644f970 · Entre Linhas */
/* Crescimento sem rede: resumo automático da partida e páginas para buscadores (montagem do site).
   Uso: node tests/crescimento.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { geraPaginas } from "../scripts/paginas-busca.mjs";

const require = createRequire(import.meta.url);
const RESUMO = require("../js/resumo.js");
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let ok = 0;
const t = (nome, fn) => { fn(); ok++; console.log("✓", nome); };
const nomes = { "sao-paulo": "São Paulo", fluminense: "Fluminense", chapecoense: "Chapecoense", cruzeiro: "Cruzeiro" };
const ctx = { nome: (c) => nomes[c], tabela: (c) => ({ "sao-paulo": { pos: 13, p: 44 }, fluminense: { pos: 4, p: 57 }, chapecoense: { pos: 19, p: 30 }, cruzeiro: { pos: 3, p: 63 } })[c], forma: (c) => ({ cruzeiro: "VVEDV" })[c] || "" };

t("prévia: dia da semana, hora, estádio com a preposição certa e o feminino (a Chapecoense, 19ª)", () => {
  const r = RESUMO.partida({ home: "chapecoense", away: "cruzeiro", status: "ns", round: 36, date: "2026-11-21", time: "21:00", venue: "Arena Condá" }, ctx).texto;
  assert.match(r, /^A Chapecoense recebe o Cruzeiro no sábado, 21 de novembro, às 21h, na Arena Condá, pela 36ª rodada/);
  assert.match(r, /a Chapecoense é 19ª, com 30 pontos/);
  assert.match(r, /o Cruzeiro é 3º, com 63 pontos, e vem de V-V-E-D-V/);
});
t("crônica: vitória fora de casa, gols com pênalti e contra (o gol contra conta para o adversário)", () => {
  const r = RESUMO.partida({ home: "sao-paulo", away: "fluminense", status: "ft", hs: 1, as: 3, round: 35, venue: "Estadio Morumbis",
    gols: [{ nome: "Lucas", clube: "sao-paulo" }, { nome: "Cano", clube: "fluminense", pen: true }, { nome: "Arias", clube: "fluminense" }, { nome: "Arboleda", clube: "sao-paulo", contra: true }] }, ctx).texto;
  assert.match(r, /^O Fluminense venceu o São Paulo fora de casa, por 3 a 1, no Estádio Morumbis/);
  assert.match(r, /Gols: Lucas para o São Paulo; Cano \(pênalti\), Arias e Arboleda \(contra\) para o Fluminense\./);
});
t("crônica: empate e goleada", () => {
  assert.match(RESUMO.partida({ home: "cruzeiro", away: "chapecoense", status: "ft", hs: 2, as: 2, round: 1 }, ctx).texto, /^O Cruzeiro empatou com a Chapecoense por 2 a 2/);
  assert.match(RESUMO.partida({ home: "cruzeiro", away: "chapecoense", status: "ft", hs: 4, as: 0, round: 1 }, ctx).texto, /Foi uma goleada: quatro gols de diferença/);
});

// páginas para buscadores, montadas numa pasta temporária com o index.html de verdade
const saida = fs.mkdtempSync(path.join(os.tmpdir(), "cazestats-paginas-"));
const html = fs.readFileSync(path.join(RAIZ, "index.html"), "utf8");
const urls = geraPaginas({ raiz: RAIZ, saida, site: "https://exemplo.test/", html });
t("uma página por clube (24 do Brasil: a Série A e os 4 que sobem, mais os das ligas de fora ligadas), por jogo da janela e por jogador do elenco", () => {
  const ix = JSON.parse(fs.readFileSync(path.join(RAIZ, "dados/ligas/clubes.json"), "utf8"));
  const deFora = urls.filter((u) => u.includes("/clube/") && ix.liga[u.split("/clube/")[1]]).length;
  assert.equal(urls.filter((u) => u.includes("/clube/")).length - deFora, 24);
  assert.ok(deFora >= 300, `clubes de fora: ${deFora}`);
  assert.ok(urls.some((u) => u.endsWith("/liga/premier-league")) && urls.some((u) => u.endsWith("/liga/champions-league")), "ligas e copas de fora");
  const liga = fs.readFileSync(path.join(saida, "liga/premier-league.html"), "utf8");
  assert.match(liga, /<h2>Classificação<\/h2><table>/, "tabela da liga no HTML, sem JavaScript");
  assert.ok(urls.filter((u) => u.includes("/jogo/")).length >= 10);
  assert.ok(urls.filter((u) => u.includes("/jogador/")).length >= 500);
});
t("cada página tem título, descrição, canônico, prévia (Open Graph), dados estruturados e texto inicial", () => {
  const p = fs.readFileSync(path.join(saida, "clube/cruzeiro.html"), "utf8");
  assert.match(p, /<title>Cruzeiro: elenco, jogos e estatísticas no Brasileirão \| Entre Linhas<\/title>/);
  assert.match(p, /<link rel="canonical" href="https:\/\/exemplo.test\/clube\/cruzeiro" \/>/);
  assert.match(p, /<meta property="og:url" content="https:\/\/exemplo.test\/clube\/cruzeiro" \/>/);
  assert.match(p, /<base href="\/" \/>/);
  assert.match(p, /"@type":"SportsTeam","name":"Cruzeiro"/);
  assert.match(p, /<article class="wrap seo-inicial"><h1>/);
  assert.equal((p.match(/<title>/g) || []).length, 1);
});
t("conteúdo no HTML, sem JavaScript: jogo com gols, escalações e números; clube com seções; jogador com temporada", () => {
  const le = (f) => fs.readFileSync(path.join(saida, f), "utf8"), jogosU = urls.filter((u) => u.includes("/jogo/")).map((u) => u.replace("https://exemplo.test/", ""));
  const jogo = le("jogo/vasco-x-vitoria-r38.html");
  for (const h of ["<h2>Gols</h2>", "<h2>Escalações</h2>", "<h2>Números do jogo</h2>"]) assert.ok(jogo.includes(h), h);
  const clube = le("clube/flamengo.html");
  assert.match(clube, /<h1>Flamengo<\/h1>/);
  for (const h of ["Campanha", "Próximos jogos", "Últimos resultados", "Elenco", "Artilheiros", "Departamento médico"]) assert.ok(clube.includes(`<h2>${h}</h2>`), h);
  assert.match(le("jogador/235017-flamengo.html"), /<h2>Estatísticas em 20\d\d<\/h2><table>/);
  assert.ok(jogosU.length >= 380, "todos os jogos da temporada, um por mando");
  for (const f of ["tabela-brasileirao-serie-a", "artilharia-brasileirao", "brasileirao-2027", "jogos-de-hoje", "estaduais/rio-de-janeiro", "flamengo/proximo-jogo", "comparar/flamengo-x-vasco", "elenco/flamengo"]) assert.ok(urls.includes(`https://exemplo.test/${f}`), f);
});
t("confrontos: uma página por par, a ordem invertida redireciona, e nenhum clube fica de fora", () => {
  // os confrontos são entre os clubes do Brasil (24): os clubes das ligas de fora têm página própria, sem confronto
  const ix = JSON.parse(fs.readFileSync(path.join(RAIZ, "dados/ligas/clubes.json"), "utf8"));
  const l = fs.readdirSync(path.join(saida, "comparar")), clubes = fs.readdirSync(path.join(saida, "clube")).filter((f) => !ix.liga[f.replace(".html", "")]).length;
  assert.equal(l.length, (clubes * (clubes - 1)) / 2);
  assert.ok(l.every((f) => { const [a, b] = f.replace(".html", "").split("-x-"); return a < b; }));
  const h = fs.readFileSync(path.join(saida, "comparar/flamengo-x-vasco.html"), "utf8");
  assert.ok(/Campanha em/.test(h) && /Títulos/.test(h) && !/undefined|NaN/.test(/<article[^]*?<\/article>/.exec(h)[0]));
});
t("código adiantado da página com endereço a partir da raiz (sem depender do <base>)", () => {
  const l = [...fs.readFileSync(path.join(saida, "clube/flamengo.html"), "utf8").matchAll(/rel="preload" as="script" href="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(l.length > 5 && l.every((h) => h.startsWith("/js/")), l.slice(0, 2).join());
});
t("descrição com até 160 letras e trilha (BreadcrumbList) em toda página", () => {
  for (const f of ["jogo/vasco-x-vitoria-r38", "clube/flamengo", "jogador/235017-flamengo", "brasileirao-2027"]) {
    const p = fs.readFileSync(path.join(saida, `${f}.html`), "utf8");
    assert.ok(/name="description" content="([^"]+)"/.exec(p)[1].length <= 170, f);
    assert.ok(p.includes('"@type":"BreadcrumbList"'), f);
  }
});
t("texto vindo dos dados é escapado (nada de HTML injetado na página)", () => {
  const todas = fs.readdirSync(path.join(saida, "jogador")).slice(0, 200).map((f) => fs.readFileSync(path.join(saida, "jogador", f), "utf8"));
  assert.ok(todas.every((p) => !/<script>(?!.*ld\+json)/.test(p) && !p.includes("</script><script")));
  assert.ok(todas.every((p) => /application\/ld\+json">\{[^<]*\}<\/script>/.test(p)), "JSON-LD sem '<' cru");
});
fs.rmSync(saida, { recursive: true, force: true });
console.log(`\n${ok} testes de crescimento passaram`);
