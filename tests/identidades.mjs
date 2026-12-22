/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura fb392f3f9b · Entre Linhas */
/* Contrato das identidades feitas à mão (docs/identidade-clube.md), de todos os países: Inglaterra, Espanha...
   Uso: node tests/identidades.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { clubesDoSite } from "../scripts/paginas-busca.mjs";

let n = 0;
const t = (nome, f) => { f(); n++; console.log(`✓ ${nome}`); };
const le = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8"), json = (f) => JSON.parse(le(f));
// país -> arquivos (cadastro e GOL!, cena) e a liga
const PAISES = { inglaterra: ["js/clubes-inglaterra.js", "js/hero-scenes-inglaterra.js"], espanha: ["js/clubes-espanha.js", "js/hero-scenes-espanha.js"], italia: ["js/clubes-italia.js", "js/hero-scenes-italia.js"], alemanha: ["js/clubes-alemanha.js", "js/hero-scenes-alemanha.js"], franca: ["js/clubes-franca.js", "js/hero-scenes-franca.js"], portugal: ["js/clubes-portugal.js", "js/hero-scenes-portugal.js"], arabia: ["js/clubes-arabia.js", "js/hero-scenes-arabia.js"], eua: ["js/clubes-eua.js", "js/hero-scenes-eua.js"], argentina: ["js/clubes-argentina.js", "js/hero-scenes-argentina.js"], inglaterra2: ["js/clubes-acesso-mundo.js", "js/hero-scenes-acesso-mundo.js"], espanha2: ["js/clubes-acesso-mundo.js", "js/hero-scenes-acesso-mundo.js"], italia2: ["js/clubes-acesso-mundo.js", "js/hero-scenes-acesso-mundo.js"], alemanha2: ["js/clubes-acesso-mundo.js", "js/hero-scenes-acesso-mundo.js"], franca2: ["js/clubes-acesso-mundo.js", "js/hero-scenes-acesso-mundo.js"], eua2: ["js/clubes-acesso-mundo.js", "js/hero-scenes-acesso-mundo.js"], argentina2: ["js/clubes-acesso-mundo.js", "js/hero-scenes-acesso-mundo.js"] };
const gol = {}, motto = {}, cenas = {}, faz = () => () => "", janela = { PLACAR_CONFIG: { galeria: true }, CLUBES_EXTRA: {}, SCENES: { registraMotto: (id, m) => { motto[id] = m; } }, GOALBUG: { registra: (id, g) => { gol[id] = g; }, pecas: { diag: faz(), vstripes: faz(), hstripes: faz(), waves: faz(), star: faz() } } };
janela.HERO_SCENES = { kit: { clamp: 0, lerp: 0, span: 0, ease: {}, rand: 0, pecas: new Proxy({}, { get: (_, k) => (k === "reg" ? (id, s) => { assert.ok(!cenas[id], `cena repetida: ${id}`); cenas[id] = s; } : () => {}) }) } };
const ctx = vm.createContext({ window: janela });
for (const f of new Set(Object.values(PAISES).flat())) vm.runInContext(le(f), ctx);
const ok = json("dados/identidades/aprovacoes.json"), cfg = { window: {} }; vm.runInNewContext(le("js/config.js"), cfg);
const doSite = clubesDoSite(new URL("..", import.meta.url).pathname.replace(/^\/([A-Z]:)/i, "$1"));
const anoAtual = new Date().getFullYear();

for (const [pais] of Object.entries(PAISES)) {
  const M = janela.IDENTIDADES_MAO[pais], C = M.clubes, dados = json(`dados/identidades/${M.liga}.json`), ids = Object.keys(C).sort().join();
  t(`${pais}: campos obrigatórios e valores válidos`, () => {
    for (const c of Object.values(C)) {
      assert.match(c.id, /^[a-z][a-z0-9-]{2,40}$/); assert.match(c.short, /^[A-Z]{3}$/); assert.match(c.espn, /^\d+$/);
      // segunda divisão (cena composta): sem rival inventado; o resto é obrigatório
      for (const k of ["name", "abbr", "city", "stadium", "nick", ...(M.composta ? [] : ["rival"])]) assert.ok(c[k] && typeof c[k] === "string", `${c.id}: ${k}`);
      assert.ok(c.founded > 1850 && c.founded <= anoAtual, c.id); assert.equal(c.colors.length, 3); for (const x of c.colors) assert.match(x, /^#[0-9a-f]{6}$/);
      // maior vitória: só com número confiável (com fonte); sem ele, o GOL! fica sem o relógio do feito
      if (c.goleada) { assert.equal(c.goleada.length, 4); assert.ok(c.goleada[0] - c.goleada[1] > 5, c.id); assert.ok(dados.clubes[c.id].fontes.recordes, `${c.id}: maior vitória sem fonte`); }
      else assert.ok(!gol[c.id].feito, `${c.id}: feito sem maior vitória`);
    }
  });
  t(`${pais}: todo clube tem bordão, GOL! e cena própria, ficha e aprovação`, () => {
    const de = (o) => Object.keys(o).filter((id) => C[id]).sort().join();
    for (const [q, o] of [["bordão", motto], ["GOL!", gol], ["cena", cenas]]) assert.equal(de(o), ids, q);
    for (const [q, o] of [["ficha", dados.clubes], ["aprovação", ok[M.liga]]]) assert.equal(Object.keys(o).sort().join(), ids, q);
    for (const id of Object.keys(C)) { assert.equal(gol[id].pal.length, 4); assert.ok(gol[id].sym.includes("<")); assert.ok(gol[id].deco().length > 20, id); assert.ok(cenas[id].T >= 4 && cenas[id].T <= 5, id); }
  });
  t(`${pais}: nenhuma cena repete tipo e elementos de outra`, () => {
    const a = Object.values(dados.clubes).map((c) => `${c.cena.tipo}|${c.cena.elementos.join()}`);
    assert.equal(new Set(a).size, a.length);
  });
  t(`${pais}: fontes em https e liga só ligada com todos aprovados`, () => {
    for (const [id, c] of Object.entries(dados.clubes)) { for (const u of Object.values(c.fontes)) assert.match(u, /^https:\/\//, id); assert.ok(c.cena.historia.length > 80, id); }
    if ((cfg.window.PLACAR_CONFIG.ligas || []).includes(M.liga)) assert.ok(Object.values(ok[M.liga]).every((x) => x.situacao === "aprovado"));
  });
}
t("sigla, id e código únicos no site inteiro; símbolos do GOL! e cenas sem repetir entre países", () => {
  const mao = Object.values(janela.IDENTIDADES_MAO).flatMap((p) => Object.values(p.clubes)), todos = [...doSite, ...mao];
  for (const k of ["id", "short", "espn"]) { const l = (k === "espn" ? mao : todos).map((c) => c[k]), dup = l.filter((x, i) => l.indexOf(x) !== i); assert.equal(dup.length, 0, `${k}: ${dup}`); }
  const b = Object.values(gol).map((g) => g.sym); assert.equal(new Set(b).size, b.length);
  // cena feita à mão: código próprio; cena composta (segundas divisões): combinação própria de marco, personagem, céu e cor
  const mao2 = Object.values(cenas).filter((s) => !s.composta), comp = Object.values(cenas).filter((s) => s.composta);
  assert.equal(new Set(mao2.map((s) => String(s.draw))).size, mao2.length);
  const ch = comp.map((s) => s.chave), rep = ch.filter((x, i) => ch.indexOf(x) !== i); assert.equal(rep.length, 0, `combinação repetida: ${rep}`);
});
t("texto do GOL! legível sobre a base (contraste de 3 para 1 ou mais)", () => {
  const lum = (h) => { h = h.length === 4 ? `#${[...h.slice(1)].map((x) => x + x).join("")}` : h; const v = [1, 3, 5].map((i) => { const x = parseInt(h.slice(i, i + 2), 16) / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  for (const [id, g] of Object.entries(gol)) for (const [x, y] of [[g.pal[0], g.pal[1]], [g.pal[2], g.pal[3]]]) { const [a, b] = [lum(x), lum(y)].sort((p, q) => q - p), r = (a + 0.05) / (b + 0.05); assert.ok(r >= 3, `${id}: ${x} x ${y} = ${r.toFixed(2)}`); }
});
t("a galeria é só da prévia", () => assert.ok(!cfg.window.PLACAR_CONFIG.galeria));
console.log(`\n${n} testes de identidade passaram`);
