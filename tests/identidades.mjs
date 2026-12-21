/* © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins. */
/* Contrato das identidades (docs/identidade-clube.md). Uso: node tests/identidades.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { clubesDoSite } from "../scripts/paginas-busca.mjs";

let n = 0;
const t = (nome, f) => { f(); n++; console.log(`✓ ${nome}`); };
const le = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8"), json = (f) => JSON.parse(le(f));
const gol = {}, motto = {}, cenas = {}, faz = () => () => "", janela = { PLACAR_CONFIG: { galeria: true }, CLUBES_EXTRA: {}, SCENES: { registraMotto: (id, m) => { motto[id] = m; } }, GOALBUG: { registra: (id, g) => { gol[id] = g; }, pecas: { diag: faz(), vstripes: faz(), hstripes: faz(), waves: faz(), star: faz() } } };
janela.HERO_SCENES = { kit: { clamp: 0, lerp: 0, span: 0, ease: {}, rand: 0, pecas: new Proxy({}, { get: (_, k) => (k === "reg" ? (id, s) => { assert.ok(!cenas[id], `cena repetida: ${id}`); cenas[id] = s; } : () => {}) }) } };
const ctx = vm.createContext({ window: janela });
for (const f of ["js/clubes-inglaterra.js", "js/hero-scenes-inglaterra.js"]) vm.runInContext(le(f), ctx);
const C = janela.CLUBES_INGLATERRA, dados = json("dados/identidades/premier-league.json"), ok = json("dados/identidades/aprovacoes.json"), cfg = { window: {} }; vm.runInNewContext(le("js/config.js"), cfg);
const doSite = clubesDoSite(new URL("..", import.meta.url).pathname.replace(/^\/([A-Z]:)/i, "$1"));

t("campos obrigatórios e valores válidos", () => {
  for (const c of Object.values(C)) {
    assert.match(c.id, /^[a-z-]{3,30}$/); assert.match(c.short, /^[A-Z]{3}$/); assert.match(c.espn, /^\d+$/);
    for (const k of ["name", "abbr", "city", "stadium", "nick", "rival"]) assert.ok(c[k] && typeof c[k] === "string", `${c.id}: ${k}`);
    assert.ok(c.founded > 1850 && c.founded < 1960, c.id); assert.equal(c.colors.length, 3); for (const x of c.colors) assert.match(x, /^#[0-9a-f]{6}$/);
    assert.equal(c.goleada.length, 4); assert.ok(c.goleada[0] - c.goleada[1] > 5, c.id);
  }
});
t("todo clube tem bordão, GOL! e cena própria, e nada sobra", () => {
  const ids = Object.keys(C).sort().join();
  for (const [q, o] of [["bordão", motto], ["GOL!", gol], ["cena", cenas], ["ficha", dados.clubes], ["aprovação", ok["premier-league"]]]) assert.equal(Object.keys(o).sort().join(), ids, q);
  for (const id of Object.keys(C)) { assert.equal(gol[id].pal.length, 4); assert.ok(gol[id].sym.includes("<")); assert.ok(gol[id].deco().length > 20, id); assert.ok(cenas[id].T >= 4 && cenas[id].T <= 5, id); }
});
t("sigla, id e código únicos no site inteiro", () => {
  const todos = [...doSite, ...Object.values(C)];
  for (const k of ["id", "short"]) { const l = todos.map((c) => c[k]), dup = l.filter((x, i) => l.indexOf(x) !== i); assert.equal(dup.length, 0, `${k}: ${dup}`); }
});
t("nenhuma cena repete tipo e elementos de outra, nem o símbolo do GOL!", () => {
  const a = Object.values(dados.clubes).map((c) => `${c.cena.tipo}|${c.cena.elementos.join()}`), b = Object.values(gol).map((g) => g.sym);
  assert.equal(new Set(a).size, a.length); assert.equal(new Set(b).size, b.length); assert.equal(new Set(Object.values(cenas).map((s) => String(s.draw))).size, a.length);
});
t("texto do GOL! legível sobre a base (contraste de 3 para 1 ou mais)", () => {
  const lum = (h) => { h = h.length === 4 ? `#${[...h.slice(1)].map((x) => x + x).join("")}` : h; const v = [1, 3, 5].map((i) => { const x = parseInt(h.slice(i, i + 2), 16) / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  for (const [id, g] of Object.entries(gol)) for (const [x, y] of [[g.pal[0], g.pal[1]], [g.pal[2], g.pal[3]]]) { const [a, b] = [lum(x), lum(y)].sort((p, q) => q - p), r = (a + 0.05) / (b + 0.05); assert.ok(r >= 3, `${id}: ${x} com ${y} dá ${r.toFixed(2)}`); }
});
t("fontes em https e liga só ligada com todos aprovados", () => {
  for (const [id, c] of Object.entries(dados.clubes)) { for (const u of Object.values(c.fontes)) assert.match(u, /^https:\/\//, id); assert.ok(c.cena.historia.length > 80, id); }
  if ((cfg.window.PLACAR_CONFIG.ligas || []).includes("premier-league")) assert.ok(Object.keys(C).length === 20 && Object.values(ok["premier-league"]).every((x) => x.situacao === "aprovado"));
  assert.ok(!cfg.window.PLACAR_CONFIG.galeria, "a galeria é só da prévia");
});
console.log(`\n${n} testes de identidade passaram`);
