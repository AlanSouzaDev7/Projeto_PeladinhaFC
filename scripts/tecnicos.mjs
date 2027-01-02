/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 5db683a6e3 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — técnico atual de cada clube das Séries A e B (assistente do clube do coração, js/tecnico.js).
   Para cada clube:
     1) o artigo do clube na Wikipédia em português (via Wikidata: clube de futebol do Brasil com o nome do clube);
     2) o campo "treinador" da caixa de informações do artigo (a comunidade troca no dia em que o técnico muda);
     3) o item do técnico no Wikidata: foto (P18, só licença livre do Commons, com autor e licença) e, no item do
        clube, desde quando ele é o técnico (P286 com a data de início), quando a comunidade registrou;
     4) foto em img/livres/tecnicos/<nome>-<hash>.webp (480 px) e tudo em js/tecnicos.js.
   Sem foto livre: o site desenha um avatar com as iniciais nas cores do clube (nada de foto sem licença).
   Uso: SHARP_PATH=<pasta>/node_modules/sharp node scripts/tecnicos.mjs
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const sharp = require(process.env.SHARP_PATH || "sharp");
const UA = "EntreLinhasTecnicos/1.0 (tecnicos dos clubes; contato via GitHub do projeto)";
const PASTA = path.join(RAIZ, "img", "livres", "tecnicos"), SAIDA = path.join(RAIZ, "js", "tecnicos.js");
fs.mkdirSync(PASTA, { recursive: true });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function pede(url, bin = false) {
  await espera(250);
  for (let i = 0; i < 7; i++) {
    let r;
    try { r = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(30000) }); } catch { await espera(3000 * (i + 1)); continue; }
    if (r.status === 429 || r.status >= 500) { await espera(Math.min(60000, (+r.headers.get("retry-after") || 0) * 1000 || 2500 * 2 ** i)); continue; }
    if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
    return bin ? Buffer.from(await r.arrayBuffer()) : r.json();
  }
  throw new Error("sem resposta " + url);
}
const semAc = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
const slug = (s) => semAc(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
const LIVRE = /^(CC[- ]BY(-SA)?( \d\.\d)?.*|CC0|Public domain|PD.*|Attribution|GFDL.*)$/i;

// clubes: Série A (js/data.js) e Séries A/B de 2027 feitos à mão (js/clubes-acesso.js)
const ctx = { window: {}, document: undefined, console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(RAIZ, "js", "data.js"), "utf8").replace(/^const CLUBS/m, "var CLUBS"), ctx);
const acesso = fs.readFileSync(path.join(RAIZ, "js", "clubes-acesso.js"), "utf8");
const lista = [...ctx.CLUBS.map((c) => ({ id: c.id, nome: c.name, cidade: c.city })),
  ...[...acesso.matchAll(/\["([a-z-]+)", "([^"]+)", "[A-Z]{3}", "[^"]+", "([^"]+)", "[A-Z]{2}"/g)].map((m) => ({ id: m[1], nome: m[2], cidade: m[3] }))];
const antigo = fs.existsSync(SAIDA) ? JSON.parse(/\/\*JSON\*\/([\s\S]*)\/\*FIM\*\//.exec(fs.readFileSync(SAIDA, "utf8"))[1]) : {};
console.log(`${lista.length} clubes`);

const ents = async (ids) => (ids.length ? Object.values((await pede(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids.join("|")}&props=labels|claims|sitelinks|descriptions&languages=pt|en&format=json`)).entities || {}) : []);
const vals = (e, p) => (e?.claims?.[p] || []).filter((c) => c.rank !== "deprecated");
async function itemClube(c) {
  // busca pelo título do artigo (o nome do clube tem de estar no título) e pela cidade; só ficam títulos com o nome
  const termos = [`intitle:${c.nome} ${c.cidade} futebol`, `intitle:${c.nome} clube de futebol`, `${c.nome} ${c.cidade} clube de futebol`];
  const palavras = semAc(c.nome).toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2);
  const ids = new Set();
  for (const q of termos) {
    const s = await pede(`https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=8&format=json`);
    const tit = (s.query?.search || []).map((r) => r.title).filter((t) => palavras.every((w) => semAc(t).toLowerCase().includes(w)));
    if (!tit.length) continue;
    const pp = await pede(`https://pt.wikipedia.org/w/api.php?action=query&prop=pageprops&ppprop=wikibase_item&titles=${encodeURIComponent(tit.join("|"))}&format=json`);
    for (const p of Object.values(pp.query?.pages || {})) if (p.pageprops?.wikibase_item) ids.add(p.pageprops.wikibase_item);
    if (ids.size >= 2) break;
  }
  const es = await ents([...ids]);
  const tok = semAc(c.nome).toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2);
  const ok = es.filter((e) => vals(e, "P31").some((x) => ["Q476028", "Q15944511", "Q103229495", "Q847017", "Q12973014", "Q1194951", "Q20639856"].includes(x.mainsnak?.datavalue?.value?.id))
    && vals(e, "P17").some((x) => x.mainsnak?.datavalue?.value?.id === "Q155")
    && tok.every((w) => semAc(e.labels?.pt?.value || "").toLowerCase().includes(w)) && e.sitelinks?.ptwiki);
  // mesmo nome em cidades diferentes (Botafogo do Rio x Botafogo de Ribeirão Preto): vale o da cidade do clube
  const cidade = semAc(c.cidade).toLowerCase();
  for (const e of ok) {
    if (semAc(e.descriptions?.pt?.value || "").toLowerCase().includes(cidade)) return e;
    const lugares = [...vals(e, "P159"), ...vals(e, "P131")].map((x) => x.mainsnak?.datavalue?.value?.id).filter(Boolean);
    for (const ce of await ents(lugares.slice(0, 3))) if (semAc(ce?.labels?.pt?.value || "").toLowerCase() === cidade) return e;
  }
  // sem cidade registrada: só aceita se for o único candidato (nada de escolher entre homônimos às cegas)
  return ok.length === 1 ? ok[0] : null;
}
const limpa = (s) => s.replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, "").replace(/<!--[\s\S]*?-->/g, "").trim();
async function processa(c) {
  const e = await itemClube(c);
  if (!e) return null;
  const artigo = e.sitelinks.ptwiki.title;
  const r = await pede(`https://pt.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(artigo)}&prop=wikitext&format=json&formatversion=2`);
  const wt = r.parse?.wikitext || "";
  // a linha inteira do campo: sai a bandeira ({{bandeira|POR}}, {{flagicon|...}}) antes de ler o nome
  const m = /\|\s*(treinador|técnico|tecnico)\s*=\s*([^\n]*)/i.exec(wt);
  if (!m) return null;
  const campo = limpa(m[2]).replace(/\{\{[^{}]*\}\}/g, " ").split(/\s\|\s*[a-z_]+\s*=/i)[0].trim();
  if (/^'*\s*(vago|a definir|indefinido|sem t[eé]cnico)\b/i.test(campo)) return { nome: null, vago: true, fonte: `https://pt.wikipedia.org/wiki/${encodeURIComponent(artigo.replace(/ /g, "_"))}`, lido: new Date().toISOString().slice(0, 10) };
  const link = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/.exec(campo);
  const nome = (link ? link[2] || link[1] : campo.replace(/\{\{[^}]*\}\}/g, "")).replace(/\s*\(.*?\)\s*/g, " ").replace(/['[\]]/g, "").trim();
  if (!nome || nome.length < 3 || /interino|a definir/i.test(nome) && !link) return null;
  const out = { nome, interino: /interino/i.test(campo), fonte: `https://pt.wikipedia.org/wiki/${encodeURIComponent(artigo.replace(/ /g, "_"))}`, lido: new Date().toISOString().slice(0, 10) };
  if (link) {
    const pp = await pede(`https://pt.wikipedia.org/w/api.php?action=query&prop=pageprops&ppprop=wikibase_item&redirects=1&titles=${encodeURIComponent(link[1])}&format=json`);
    const q = Object.values(pp.query?.pages || {})[0]?.pageprops?.wikibase_item;
    if (q) {
      out.qid = q;
      // desde quando: P286 (treinador) do clube com esse técnico, data de início
      const p286 = vals(e, "P286").find((x) => x.mainsnak?.datavalue?.value?.id === q && !x.qualifiers?.P582);
      const ini = p286?.qualifiers?.P580?.[0]?.datavalue?.value?.time;
      if (ini) out.desde = ini.slice(1, 11).replace(/-00/g, "-01");
      const [t] = await ents([q]);
      const foto = vals(t, "P18")[0]?.mainsnak?.datavalue?.value;
      const nasc = vals(t, "P569")[0]?.mainsnak?.datavalue?.value?.time;
      if (nasc) out.nascido = +nasc.slice(1, 5);
      const pais = vals(t, "P27")[0]?.mainsnak?.datavalue?.value?.id;
      if (pais) { const [pe] = await ents([pais]); out.pais = pe?.labels?.pt?.value; }
      if (foto) {
        const ii = Object.values((await pede(`https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent("File:" + foto)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=500&format=json`)).query?.pages || {})[0]?.imageinfo?.[0];
        const lic = (ii?.extmetadata?.LicenseShortName?.value || "").trim();
        if (ii && LIVRE.test(lic)) {
          const buf = await sharp(await pede(ii.thumburl || ii.url, true)).resize(480, 480, { fit: "cover", position: "attention" }).webp({ quality: 74 }).toBuffer();
          const arq = `${slug(nome)}-${crypto.createHash("sha1").update(buf).digest("hex").slice(0, 6)}.webp`;
          fs.writeFileSync(path.join(PASTA, arq), buf);
          out.foto = { src: `img/livres/tecnicos/${arq}`, autor: String(ii.extmetadata?.Artist?.value || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 80), licenca: lic, pagina: ii.descriptionurl };
        }
      }
    }
  }
  return out;
}
for (const c of lista) {
  try {
    const t = await processa(c);
    if (t) { antigo[c.id] = t; console.log(`ok ${c.id}: ${t.nome}${t.desde ? ` (desde ${t.desde})` : ""}${t.foto ? " · foto" : ""}`); }
    else console.log(`-- ${c.id}: técnico não encontrado`);
  } catch (err) { console.log(`!! ${c.id}: ${err.message}`); }
  grava();
}
function grava() { fs.writeFileSync(SAIDA, `/* Entre Linhas · autor: Alan Evangelista De Souza Martins · A.E.S.M — técnico atual de cada clube (Wikipédia em português, campo
   "treinador"; foto do Wikimedia Commons só com licença livre). Gerado por: node scripts/tecnicos.mjs */
window.TECNICOS = /*JSON*/${JSON.stringify(antigo)}/*FIM*/;\n`); }
console.log("pronto");
