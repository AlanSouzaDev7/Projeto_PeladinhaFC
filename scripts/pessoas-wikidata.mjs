/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 6d39e6b723 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — jogadores e técnicos dos clubes de fora pelo Wikidata (fotos livres do Wikimedia Commons)
   Para cada clube das ligas de fora (js/identidades-mundo.js, com o código do Wikidata):
     · técnico atual: a declaração "técnico principal" (P286) do clube sem data de saída, com a data de chegada,
       nascimento, nacionalidade, foto e a carreira de técnico (P6087) e de jogador (P54) com as datas;
     · jogadores do elenco atual (P54 sem data de saída) com foto, nascimento e posição.
   Foto de jogador só entra quando TUDO confere: o clube atual no Wikidata, o nome igual ao do elenco da ESPN
   (dados/ligas/elencos-*.json) e o ano de nascimento compatível com a idade do elenco (diferença de até 1 ano).
   As fotos vêm do Commons (só aceita licença livre), com autor e licença lidos do próprio Commons.
   Saída: dados/pessoas-mundo.json (completo, para o robô continuar de onde parou), dados/pessoas/<clube>.json (o que a página
   do clube, do jogador e do técnico usa: poucos KB) e dados/tecnicos-mundo.json (lista leve, para a busca e o assistente). Uso: node scripts/pessoas-wikidata.mjs [--ligas premier-league,laliga]
   Com tempo-limite em cada pedido e no total (sem laço infinito): para no meio e grava o que já tem.
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SAIDA = path.join(RAIZ, "dados/pessoas-mundo.json");
const UA = { "User-Agent": "EntreLinhasBot/1.0 (site de futebol sem fins lucrativos; dados públicos do Wikidata)", Accept: "application/sparql-results+json" };
const LIMITE_TOTAL = +(process.env.LIMITE_MIN || 40) * 60e3, t0 = Date.now();
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

async function pede(url, opts = {}, tentativas = 4) {
  for (let i = 0; i < tentativas; i++) {
    if (Date.now() - t0 > LIMITE_TOTAL) throw new Error("tempo total esgotado");
    const ctrl = new AbortController(), tm = setTimeout(() => ctrl.abort(), 45e3);
    try {
      const r = await fetch(url, { ...opts, headers: { ...UA, ...(opts.headers || {}) }, signal: ctrl.signal });
      if (r.status === 429 || r.status >= 500) { await dorme(4000 * (i + 1)); continue; }
      if (!r.ok) return null;
      return await r.json();
    } catch { await dorme(3000 * (i + 1)); } finally { clearTimeout(tm); }
  }
  return null;
}
const sparql = (q) => pede(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(q)}`);
const qid = (u) => String(u || "").split("/").pop();
const ano = (d) => (d ? +String(d).slice(0, 4) : null);
const data = (d) => (d ? String(d).slice(0, 10) : null);
const arquivo = (u) => decodeURIComponent(String(u || "").split("/Special:FilePath/").pop() || "");

/* ---------- entrada: clubes com código do Wikidata e os elencos da ESPN ---------- */
const txt = fs.readFileSync(path.join(RAIZ, "js/identidades-mundo.js"), "utf8");
const ID = JSON.parse(txt.slice(txt.indexOf("/*JSON*/") + 8, txt.lastIndexOf("}") + 1));
const indice = JSON.parse(fs.readFileSync(path.join(RAIZ, "dados/ligas/clubes.json"), "utf8"));
const elencos = {};
for (const f of fs.readdirSync(path.join(RAIZ, "dados/ligas")).filter((f) => f.startsWith("elencos-"))) {
  const d = JSON.parse(fs.readFileSync(path.join(RAIZ, "dados/ligas", f), "utf8"));
  for (const [tid, rows] of Object.entries(d.times || {})) elencos[tid] = rows;
}
const pedidas = (process.argv.find((a) => a.startsWith("--ligas=")) || "").split("=")[1]?.split(",");
const clubes = Object.entries(ID.clubes).filter(([tid, c]) => c.qid && indice.ids[tid] && (!pedidas || (c.comps || []).some((x) => pedidas.includes(x))))
  .map(([tid, c]) => ({ tid, qid: c.qid, id: indice.ids[tid], nome: c.nome }));
console.log(`${clubes.length} clubes com código do Wikidata`);

const ant = fs.existsSync(SAIDA) ? JSON.parse(fs.readFileSync(SAIDA, "utf8")) : {};
const out = { lido: new Date().toISOString().slice(0, 10), fonte: "Wikidata (CC0) e Wikimedia Commons (licenças livres)", jogadores: ant.jogadores || {}, tecnicos: ant.tecnicos || {} };
const fotosPendentes = new Map(); // arquivo do Commons -> lista de [tipo, chave]

/* ---------- técnicos (lotes de 20 clubes) ---------- */
for (let i = 0; i < clubes.length; i += 20) {
  const lote = clubes.slice(i, i + 20), porQ = Object.fromEntries(lote.map((c) => [c.qid, c]));
  const r = await sparql(`SELECT ?club ?t ?tLabel ?ini ?img ?nasc ?paisLabel WHERE {
    VALUES ?club { ${lote.map((c) => `wd:${c.qid}`).join(" ")} }
    ?club p:P286 ?st. ?st ps:P286 ?t. FILTER NOT EXISTS { ?st pq:P582 ?fim }
    OPTIONAL { ?st pq:P580 ?ini } OPTIONAL { ?t wdt:P18 ?img } OPTIONAL { ?t wdt:P569 ?nasc } OPTIONAL { ?t wdt:P27 ?pais }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "pt,en,es,it,de,fr". } }`);
  for (const b of r?.results?.bindings || []) {
    const c = porQ[qid(b.club.value)]; if (!c) continue;
    const ini = data(b.ini?.value), velho = out.tecnicos[c.id];
    if (velho && velho.desde && ini && velho.desde > ini && velho.qid !== qid(b.t.value)) continue; // fica o mais recente
    out.tecnicos[c.id] = { nome: b.tLabel.value, qid: qid(b.t.value), desde: ini, nascido: ano(b.nasc?.value), pais: b.paisLabel?.value || null, fonte: `https://www.wikidata.org/wiki/${qid(b.t.value)}`, clube: c.id };
    if (b.img) (fotosPendentes.get(arquivo(b.img.value)) || fotosPendentes.set(arquivo(b.img.value), []).get(arquivo(b.img.value))).push(["t", c.id]);
  }
  await dorme(1200);
}
console.log(`técnicos: ${Object.keys(out.tecnicos).length}`);

/* ---------- carreira de cada técnico (P6087 técnico de; P54 jogou por), em lotes de 30 ---------- */
const tq = [...new Set(Object.values(out.tecnicos).map((t) => t.qid))];
for (let i = 0; i < tq.length; i += 30) {
  const lote = tq.slice(i, i + 30);
  const r = await sparql(`SELECT ?t ?tipo ?club ?clubLabel ?ini ?fim WHERE {
    VALUES ?t { ${lote.map((q) => `wd:${q}`).join(" ")} }
    { ?t p:P6087 ?st. ?st ps:P6087 ?club. BIND("tecnico" AS ?tipo) } UNION { ?t p:P54 ?st. ?st ps:P54 ?club. BIND("jogador" AS ?tipo) }
    OPTIONAL { ?st pq:P580 ?ini } OPTIONAL { ?st pq:P582 ?fim }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "pt,en,es,it,de,fr". } }`);
  const porT = {};
  for (const b of r?.results?.bindings || []) {
    const q = qid(b.t.value), lista = (porT[q] ||= { tecnico: [], jogador: [] })[b.tipo.value];
    lista.push([b.clubLabel.value, ano(b.ini?.value), ano(b.fim?.value)]);
  }
  for (const t of Object.values(out.tecnicos)) if (porT[t.qid]) {
    const ord = (xs) => xs.filter((x) => x[0] && !/^Q\d+$/.test(x[0])).sort((a, b) => (a[1] || 0) - (b[1] || 0));
    t.carreira = { tecnico: ord(porT[t.qid].tecnico), jogador: ord(porT[t.qid].jogador) };
  }
  await dorme(1200);
}

/* ---------- jogadores do elenco atual (lotes de 8 clubes) ---------- */
let conferidos = 0, recusados = 0;
for (let i = 0; i < clubes.length; i += 8) {
  if (Date.now() - t0 > LIMITE_TOTAL * 0.8) { console.log("tempo quase no fim: paro os jogadores aqui"); break; }
  const lote = clubes.slice(i, i + 8), porQ = Object.fromEntries(lote.map((c) => [c.qid, c]));
  const r = await sparql(`SELECT ?club ?p ?pLabel ?img ?nasc WHERE {
    VALUES ?club { ${lote.map((c) => `wd:${c.qid}`).join(" ")} }
    ?p p:P54 ?st. ?st ps:P54 ?club. FILTER NOT EXISTS { ?st pq:P582 ?fim }
    ?p wdt:P106 wd:Q937857. ?p wdt:P18 ?img. OPTIONAL { ?p wdt:P569 ?nasc }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "en,pt,es,it,de,fr". } }`);
  for (const b of r?.results?.bindings || []) {
    const c = porQ[qid(b.club.value)]; if (!c) continue;
    const nomeWD = norm(b.pLabel.value), nasc = ano(b.nasc?.value);
    // o mesmo jogador no elenco da ESPN: nome igual (ou todas as palavras do nome da ESPN no do Wikidata) e idade que confere
    const cand = (elencos[c.tid] || []).filter(([, nome]) => { const n = norm(nome); return n === nomeWD || (n.split(" ").length >= 2 && n.split(" ").every((w) => nomeWD.split(" ").includes(w))); });
    const ok = cand.filter(([, , , idade]) => !nasc || !idade || Math.abs(new Date().getFullYear() - nasc - idade) <= 1);
    if (ok.length !== 1) { recusados++; continue; }
    const aid = ok[0][5], chave = `${aid}-${c.id}`;
    out.jogadores[chave] = { qid: qid(b.p.value), nascido: nasc };
    (fotosPendentes.get(arquivo(b.img.value)) || fotosPendentes.set(arquivo(b.img.value), []).get(arquivo(b.img.value))).push(["j", chave]);
    conferidos++;
  }
  await dorme(1200);
}
console.log(`jogadores com foto conferida: ${conferidos} (recusados por nome ou idade que não batem: ${recusados})`);

/* ---------- autor, licença e miniatura de cada foto (Commons, 50 por pedido) ---------- */
const arqs = [...fotosPendentes.keys()];
for (let i = 0; i < arqs.length; i += 50) {
  if (Date.now() - t0 > LIMITE_TOTAL * 0.95) break;
  const lote = arqs.slice(i, i + 50);
  const r = await pede(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=360&titles=${encodeURIComponent(lote.map((a) => `File:${a}`).join("|"))}`, { headers: { Accept: "application/json" } });
  const norma = Object.fromEntries((r?.query?.normalized || []).map((x) => [x.to, x.from]));
  for (const pg of Object.values(r?.query?.pages || {})) {
    const ii = pg.imageinfo?.[0]; if (!ii?.thumburl) continue;
    const md = ii.extmetadata || {}, lic = md.LicenseShortName?.value || "";
    if (!lic || /fair use|non-free/i.test(lic)) continue; // só licença livre
    const autor = String(md.Artist?.value || "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim().replace(/^(.+?)\s*\1$/, "$1").replace(/^(unknown( author)?|anonymous|anonyme|unbekannt|autor desconocido)$/i, "autor desconhecido").slice(0, 120) || "autor no Commons";
    const nome = (norma[pg.title] || pg.title).replace(/^File:/, "");
    const foto = { url: ii.thumburl.split("?")[0], autor, licenca: lic, pagina: ii.descriptionurl, fonte: "Wikimedia Commons" };
    for (const [tipo, chave] of fotosPendentes.get(nome) || fotosPendentes.get(nome.replace(/ /g, "_")) || []) {
      if (tipo === "t" && out.tecnicos[chave]) out.tecnicos[chave].foto = foto;
      if (tipo === "j" && out.jogadores[chave]) out.jogadores[chave].foto = foto;
    }
  }
  await dorme(600);
}
for (const [k, v] of Object.entries(out.jogadores)) if (!v.foto) delete out.jogadores[k];
fs.writeFileSync(SAIDA, JSON.stringify(out));
gravaPorClube(out);
console.log(`gravado: ${Object.keys(out.tecnicos).length} técnicos (${Object.values(out.tecnicos).filter((t) => t.foto).length} com foto), ${Object.keys(out.jogadores).length} jogadores com foto · ${Math.round((Date.now() - t0) / 1000)} s`);

/* o que vai para o aparelho: um arquivo pequeno por clube e a lista leve de técnicos */
export function gravaPorClube(o, raiz = RAIZ) {
  const dir = path.join(raiz, "dados/pessoas");
  fs.mkdirSync(dir, { recursive: true });
  const por = {};
  for (const [k, v] of Object.entries(o.jogadores || {})) { const cid = k.split("-").slice(1).join("-"); (por[cid] ||= { jogadores: {}, tecnico: null }).jogadores[k] = v; }
  for (const [cid, t] of Object.entries(o.tecnicos || {})) (por[cid] ||= { jogadores: {}, tecnico: null }).tecnico = t;
  for (const [cid, d] of Object.entries(por)) fs.writeFileSync(path.join(dir, `${cid}.json`), JSON.stringify({ lido: o.lido, ...d }));
  const leve = Object.fromEntries(Object.entries(o.tecnicos || {}).map(([cid, t]) => [cid, { nome: t.nome, qid: t.qid, desde: t.desde, nascido: t.nascido, pais: t.pais, fonte: t.fonte,
    foto: t.foto ? { url: t.foto.url, autor: t.foto.autor, licenca: t.foto.licenca } : null, clubes: (t.carreira?.tecnico || []).length }]));
  fs.writeFileSync(path.join(raiz, "dados/tecnicos-mundo.json"), JSON.stringify({ lido: o.lido, fonte: o.fonte, tecnicos: leve }));
}
