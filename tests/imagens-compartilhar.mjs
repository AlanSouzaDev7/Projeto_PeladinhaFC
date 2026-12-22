/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 534ce1d1cb · Entre Linhas */
/* Imagem de compartilhamento (scripts/imagens-compartilhar.mjs): o que se desenha vem certo dos dados, nada é injetado, e
   a página só troca de imagem quando a dela existe. Uso: node tests/imagens-compartilhar.mjs */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modelo, troca } from "../scripts/imagens-compartilhar.mjs";
import { geraPaginas, clubesDoSite } from "../scripts/paginas-busca.mjs";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let n = 0;
const t = (nome, f) => { f(); n++; console.log(`✓ ${nome}`); };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "entrelinhas-img-")), pasta = path.join(tmp, "site");
const urls = geraPaginas({ raiz: RAIZ, saida: pasta, site: "https://exemplo.test/", html: fs.readFileSync(path.join(RAIZ, "index.html"), "utf8") });
const de = Object.fromEntries(urls.imagens.map((x) => [x.rel, x.d])), clubes = clubesDoSite(RAIZ);
t("todo clube, elenco e confronto tem o que desenhar", () => {
  for (const c of clubes) assert.ok(de[`clube/${c.id}`] && de[`elenco/${c.id}`], c.id);
  assert.equal(Object.keys(de).filter((r) => r.startsWith("comparar/")).length, (clubes.length * (clubes.length - 1)) / 2);
});
t("a página existe, e os textos não têm buraco", () => {
  for (const [rel, d] of Object.entries(de)) { assert.ok(fs.existsSync(path.join(pasta, `${rel}.html`)), rel); assert.ok(!/undefined|NaN|null/.test(JSON.stringify(d)), `${rel}: ${JSON.stringify(d)}`); }
});
t("escudo de cada lado é o do próprio clube", () => {
  const porNome = Object.fromEntries(clubes.map((c) => [c.abbr, c.logo]));
  for (const [rel, d] of Object.entries(de)) for (const l of [d.a, d.b]) if (l) assert.equal(l.escudo, porNome[l.nome], rel);
});
t("placar só em jogo encerrado", () => { for (const [rel, d] of Object.entries(de)) if (rel.startsWith("jogo/")) assert.ok(/^\d+–\d+$|^x$/.test(d.placar), rel); });
t("texto vindo dos dados é escapado", () => {
  const ruim = { nome: "<script>x</script>", escudo: '"><img src=x onerror=1>', cor: "red;}</style>" };
  const h = modelo.jogo({ a: ruim, b: ruim, placar: "x", sub: "<b>" }) + modelo.clube({ a: ruim, sub: "<b>", numeros: [["<i>", "<i>"]] });
  assert.ok(!/<script>|onerror=1>"|<b>&lt;b|red;\}/.test(h) && !h.includes("<img src=x"));
});
t("troca: imagem da página, tamanho e cartão grande", () => {
  const h = troca(fs.readFileSync(path.join(pasta, "clube/flamengo.html"), "utf8"), "https://exemplo.test/img/compartilhar/a.jpg");
  assert.equal(h.match(/property="og:image"/g).length, 1);
  assert.ok(h.includes('og:image" content="https://exemplo.test/img/compartilhar/a.jpg"') && h.includes("summary_large_image") && h.includes('og:image:width" content="1200"'));
});
t("página cuja imagem falhou fica com a geral", () => {
  const rel = "clube/flamengo", antes = fs.readFileSync(path.join(pasta, `${rel}.html`), "utf8");
  fs.writeFileSync(path.join(pasta, "404.html"), "<!DOCTYPE html>");
  fs.writeFileSync(`${pasta}.imagens.json`, JSON.stringify({ site: "https://exemplo.test/", paginas: [{ rel, d: { ...de[rel], a: { ...de[rel].a, escudo: "img/nao-existe.png" } } }] }));
  execFileSync(process.execPath, [path.join(RAIZ, "scripts/imagens-compartilhar.mjs"), pasta], { stdio: "pipe" }); // o escudo não existe
  assert.equal(fs.readFileSync(path.join(pasta, `${rel}.html`), "utf8"), antes);
});
console.log(`\n${n} testes passaram`);
