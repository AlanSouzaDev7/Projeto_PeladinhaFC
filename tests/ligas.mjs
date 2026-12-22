/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 584a7f8602 · Entre Linhas */
/* Cadastro de ligas (js/ligas.js): ids únicos, ordem, o que fica desligado, e cada clube em uma só divisão.
   Uso: node tests/ligas.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { clubesDoSite } from "../scripts/paginas-busca.mjs";

let n = 0;
const t = (nome, f) => { f(); n++; console.log(`✓ ${nome}`); };
const le = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8"), json = (f) => JSON.parse(le(f));
const carrega = (cfg) => { const ctx = { window: { PLACAR_CONFIG: cfg }, localStorage: {}, matchMedia: () => ({ matches: false }) }; vm.runInNewContext(le("js/ligas.js"), ctx); return ctx.window.LIGAS; };
const cfg = (() => { const c = { window: {} }; vm.runInNewContext(le("js/config.js"), c); return c.window.PLACAR_CONFIG; })(), L = carrega(cfg);

t("ids únicos, com letras minúsculas, e códigos da ESPN sem repetir", () => {
  const ids = [...L.PAISES.map((p) => p.id), ...L.TODAS.map((l) => l.id)], espn = L.TODAS.map((l) => l.espn).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length); assert.equal(new Set(espn).size, espn.length);
  for (const id of ids) assert.match(id, /^[a-z0-9-]{2,30}$/);
});
t("Brasil primeiro; em cada país, divisões em ordem e sem buraco", () => {
  assert.equal(L.PAISES[0].id, "brasil");
  for (const p of L.PAISES) assert.equal(p.ligas.map((l) => l.divisao).join(), p.ligas.map((_, i) => i + 1).join(), p.id);
});
t("mapa de calor só onde há fonte; liga estrangeira diz a temporada", () => { for (const l of L.TODAS) { if (l.mapa) assert.ok(l.espn, l.id); if (l.pais !== "brasil") assert.ok(l.temporada, l.id); assert.ok(l.clubes > 9, l.id); } });
t("liga de fora só aparece quando está em PLACAR_CONFIG.ligas", () => {
  assert.equal(carrega({}).ativas().map((l) => l.id).join(), "serie-a,serie-b,serie-c,serie-d");
  assert.ok(carrega({ ligas: ["premier-league"] }).ativas().some((l) => l.id === "premier-league"));
  for (const id of cfg.ligas) assert.ok(L.TODAS.some((l) => l.id === id), `config: ${id} não existe no cadastro`);
});
t("cada clube aparece em exatamente uma divisão do Brasileirão", () => {
  const onde = new Map(), poe = (k, d) => onde.set(k, [...(onde.get(k) || []), d]);
  const live = json("dados/live-data.json"), A = (live.LIVE_DATA || live).standings.map((r) => r.id || r[0]), porEspn = Object.fromEntries(clubesDoSite(new URL("..", import.meta.url).pathname.replace(/^\/([A-Z]:)/i, "$1")).map((c) => [String(c.espn || ""), c.id]));
  A.forEach((id) => poe(id, "A"));
  for (const s of ["b", "c", "d"]) { const d = json(`dados/competicoes/serie-${s}.json`); for (const x of d.participantes?.length ? d.participantes : d.geral) poe(x.clube || porEspn[x.id] || `${x.nome}|${x.uf || ""}`, s.toUpperCase()); }
  const dup = [...onde].filter(([, v]) => v.length > 1);
  assert.equal(dup.length, 0, JSON.stringify(dup)); assert.equal(A.length, 20);
});
console.log(`\n${n} testes do cadastro de ligas passaram`);
