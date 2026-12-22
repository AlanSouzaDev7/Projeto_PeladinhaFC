/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 8c7e55b1e0 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — cadastro único de clubes, competições e temporadas (plano 7.5b.1), montado a partir dos cadastros que o
   site já usa, SEM mudar nada visível:
     js/data.js (Série A e os que sobem), js/clubes-acesso.js (Série B), js/ligas.js (países e ligas), js/mundo.js (copas),
     dados/ligas/site-<liga>.json (clubes das ligas de fora) e dados/ligas/clubes.json (id da ESPN -> id do site).
   Grava dados/cadastro/clubes.json, dados/cadastro/competicoes.json e dados/cadastro/temporadas.json e confere:
     · todo clube de uma temporada existe no cadastro e tem id (slug) único;
     · cada clube está em exatamente UMA divisão de liga por temporada (acesso e rebaixamento: T28b);
     · toda liga ligada no site (js/config.js) tem a temporada com clubes.
   Uso: node scripts/cadastro.mjs [--confere]   (--confere: só confere, sem gravar; sai com erro se algo falhar)
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const so = process.argv.includes("--confere");
const le = (rel, padrao = {}) => { try { return JSON.parse(fs.readFileSync(path.join(RAIZ, rel), "utf8")); } catch { return padrao; } };

export function monta() {
  const ctx = { window: {}, console, matchMedia: () => ({ matches: false }), document: undefined };
  ctx.globalThis = ctx; vm.createContext(ctx);
  for (const f of ["js/config.js", "js/data.js", "js/clubes-acesso.js", "js/ligas.js"]) {
    const src = fs.readFileSync(path.join(RAIZ, f), "utf8");
    vm.runInContext(f === "js/data.js" ? `${src}\n;window.__TODOS = TODOS; window.__CLUBS = CLUBS;` : src, ctx);
  }
  const W = ctx.window, ligadas = new Set(W.PLACAR_CONFIG?.ligas || []);
  const ativa = (pais, id) => pais === "brasil" || ligadas.has(id);
  const clubes = {}, temporadas = {}, erros = [];
  const poe = (c) => {
    if (!/^[a-z][a-z0-9-]{1,40}$/.test(c.id)) erros.push(`id inválido: ${c.id}`);
    clubes[c.id] = { ...(clubes[c.id] || {}), ...c };
  };
  const participa = (comp, temporada, id) => { const k = `${comp}/${temporada}`; (temporadas[k] = temporadas[k] || { competicao: comp, temporada, clubes: [] }).clubes.push(id); };

  // Brasil: Série A (CLUBS), os que sobem e a Série B (js/clubes-acesso.js)
  const temporadaBR = String(W.CLUBES_ACESSO?.temporada || new Date().getFullYear());
  // acesso e rebaixamento (T28b): a Série A da temporada é a anterior sem os que caíram e com os que sobem
  const cairam = new Set(W.CLUBES_ACESSO?.CAIRAM_DA_A || []);
  for (const c of W.__CLUBS) { poe({ id: c.id, nome: c.name, curto: c.abbr, pais: "brasil", cidade: c.city || null, espn: c.espn ? String(c.espn) : null, identidade: "js/goal-bug.js" }); participa(cairam.has(c.id) ? "serie-b" : "serie-a", temporadaBR, c.id); }
  for (const c of W.__TODOS.filter((x) => !W.__CLUBS.some((y) => y.id === x.id))) poe({ id: c.id, nome: c.name, curto: c.abbr, pais: "brasil", cidade: c.city || null, espn: c.espn ? String(c.espn) : null, identidade: "js/clubes-acesso.js" });
  for (const id of W.CLUBES_ACESSO?.sobemParaA || []) if (!temporadas[`serie-a/${temporadaBR}`].clubes.includes(id)) participa("serie-a", temporadaBR, id);
  for (const [id, c] of Object.entries(W.CLUBES_EXTRA || {})) {
    poe({ id, nome: c.name, curto: c.abbr, pais: "brasil", cidade: c.city || null, espn: c.espn ? String(c.espn) : null, identidade: c.serie ? "js/clubes-acesso.js" : null });
    if (c.serie === "B") participa("serie-b", temporadaBR, id);
  }
  // ligas de fora ligadas: o cadastro de cada uma
  for (const p of W.LIGAS.PAISES.filter((x) => x.id !== "brasil")) for (const l of p.ligas.filter((x) => ativa(p.id, x.id))) {
    const S = le(`dados/ligas/site-${l.id}.json`), D = le(`dados/ligas/${l.id}.json`);
    if (!S.cadastro) { erros.push(`liga ligada sem cadastro de clubes: ${l.id}`); continue; }
    for (const [id, c] of Object.entries(S.cadastro)) { poe({ id, nome: c.name, curto: c.abbr, pais: p.id, cidade: null, espn: String(c.espn), estadio: c.stadium || null, identidade: "js/identidades-mundo.js" }); participa(l.id, D.temporada || l.temporada || "", id); }
  }
  // competições: país -> liga -> divisão, e as copas (o mesmo cadastro de js/mundo.js e js/copa.js)
  const competicoes = [];
  let ordem = 0;
  for (const p of W.LIGAS.PAISES) for (const l of p.ligas) competicoes.push({ id: l.id, nome: l.nome, pais: p.id, tipo: "liga", divisao: l.divisao, espn: l.espn || null, ligada: ativa(p.id, l.id), ordem: ++ordem });
  const mundo = fs.readFileSync(path.join(RAIZ, "js/mundo.js"), "utf8");
  for (const m of mundo.matchAll(/"([a-z0-9-]+)": \["([^"]+)", "([a-z-]+)", "(mata|copa)", "([a-z0-9._]+)"/g)) competicoes.push({ id: m[1], nome: m[2], pais: m[3], tipo: m[4], divisao: null, espn: m[5], ligada: true, ordem: ++ordem });
  for (const [id, nome, espn] of [["libertadores", "Libertadores", "conmebol.libertadores"], ["sul-americana", "Sul-Americana", "conmebol.sudamericana"], ["copa-do-brasil", "Copa do Brasil", "bra.copa_do_brazil"]]) competicoes.push({ id, nome, pais: id === "copa-do-brasil" ? "brasil" : "america-do-sul", tipo: "copa", divisao: null, espn, ligada: true, ordem: ++ordem });

  // conferências
  const ids = Object.keys(clubes);
  if (new Set(ids).size !== ids.length) erros.push("id repetido no cadastro");
  const porTemporada = {};
  for (const t of Object.values(temporadas)) {
    for (const id of t.clubes) {
      if (!clubes[id]) erros.push(`${t.competicao} ${t.temporada}: clube fora do cadastro (${id})`);
      const k = `${clubes[id]?.pais}|${t.temporada}|${id}`;
      if (porTemporada[k] && porTemporada[k] !== t.competicao) erros.push(`${id} em duas divisões na temporada ${t.temporada}: ${porTemporada[k]} e ${t.competicao}`);
      porTemporada[k] = t.competicao;
    }
    if (new Set(t.clubes).size !== t.clubes.length) erros.push(`${t.competicao} ${t.temporada}: clube repetido`);
  }
  for (const k of ["serie-a", "serie-b"]) { const n = temporadas[`${k}/${temporadaBR}`]?.clubes.length || 0; if (n !== 20) erros.push(`${k} ${temporadaBR} com ${n} clubes (o certo são 20)`); }
  for (const c of competicoes.filter((x) => x.tipo === "liga" && x.ligada && x.pais !== "brasil")) if (!Object.values(temporadas).some((t) => t.competicao === c.id && t.clubes.length)) erros.push(`liga ligada sem temporada: ${c.id}`);
  return { clubes, competicoes, temporadas: Object.values(temporadas).sort((a, b) => a.competicao.localeCompare(b.competicao)), erros };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = monta();
  console.log(`${Object.keys(r.clubes).length} clubes · ${r.competicoes.length} competições · ${r.temporadas.length} temporadas · ${r.erros.length} problema(s)`);
  for (const e of r.erros) console.log("  ✗", e);
  if (!so) {
    fs.mkdirSync(path.join(RAIZ, "dados/cadastro"), { recursive: true });
    const grava = (n, v) => fs.writeFileSync(path.join(RAIZ, "dados/cadastro", `${n}.json`), `${JSON.stringify(v)}\n`);
    grava("clubes", r.clubes); grava("competicoes", r.competicoes); grava("temporadas", r.temporadas);
  }
  if (r.erros.length) process.exit(1);
}
