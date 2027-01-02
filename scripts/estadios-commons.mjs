/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 1df1ad84e9 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — catálogo de fotos dos estádios (tomada de drone da página do jogo)
   Para cada estádio que aparece nos jogos (dados/competicoes/*.json) e ainda não tem foto em js/drone.js:
     1) acha o artigo do estádio na Wikipédia (pt, depois es e en) pelo nome que a ESPN publica e a cidade;
     2) confere no Wikidata que o item é mesmo um estádio (instância de estádio/arena/local esportivo);
     3) usa a vista aérea do item (P8592) ou, sem ela, a imagem principal (P18) — escolhas curadas pela comunidade;
     4) lê autor, licença e página no Wikimedia Commons (só licenças livres: CC BY, CC BY-SA, CC0, domínio público);
     5) grava a foto em img/livres/estadios/<nome>-<hash>.webp (1600 px, WebP) e o catálogo em js/estadios.js.
   Roda de novo sem refazer o que já está no catálogo (estádios novos de 2027 entram sozinhos).
   Uso: node scripts/estadios-commons.mjs [--limite N] [--so "Nome do estádio"] [--mundo]
   --mundo: estádios das ligas e copas de fora do Brasil (dados/ligas/*.json), num catálogo à parte (js/estadios-mundo.js,
   window.ESTADIOS_MUNDO), que só é baixado na página de um jogo delas; a busca usa a língua do país (de, it, fr...).
   Requer o pacote sharp (npm i --no-save sharp) para converter as fotos em WebP.
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2), arg = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const LIMITE = +(arg("--limite") || 1e9), SO = arg("--so"), MUNDO = args.includes("--mundo");
const require = createRequire(import.meta.url);
let sharp;
try { sharp = require(process.env.SHARP_PATH || "sharp"); } catch { throw new Error("instale o sharp: npm i --no-save sharp (ou SHARP_PATH=<pasta>/node_modules/sharp)"); }

const UA = "EntreLinhasEstadios/1.0 (catalogo de fotos livres de estadios; contato via GitHub do projeto)";
const PASTA = path.join(RAIZ, "img", "livres", "estadios"), SAIDA = path.join(RAIZ, "js", MUNDO ? "estadios-mundo.js" : "estadios.js");
const VAR = MUNDO ? "ESTADIOS_MUNDO" : "ESTADIOS_EXTRA", LARGURA = MUNDO ? 1280 : 1600;
// língua da busca pelo começo do código da competição na ESPN (eng.1, ger.dfb_pokal, uefa.champions...)
const LINGUAS = { eng: ["en"], esp: ["es", "en"], ita: ["it", "en"], ger: ["de", "en"], fra: ["fr", "en"], por: ["pt", "en"], ksa: ["en", "ar"], usa: ["en", "es"],
  concacaf: ["en", "es"], arg: ["es", "en"], uefa: ["en", "de"], fifa: ["en", "es"] };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function json(url) {
  await espera(250); // educado com as APIs da Wikimedia (limite de pedidos por segundo)
  for (let i = 0; i < 7; i++) {
    const r = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" } });
    if (r.status === 429 || r.status >= 500) { await espera(2000 * 2 ** i); continue; }
    if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
    return r.json();
  }
  throw new Error(`sem resposta: ${url}`);
}
const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
const semHtml = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

/* ---------- estádios dos jogos sem foto ---------- */
const drone = fs.readFileSync(path.join(RAIZ, "js", "drone.js"), "utf8");
const NOMES = [...drone.matchAll(/\[\/(.+?)\/i, "([a-z-]+)"\]/g)].map((m) => new RegExp(m[1], "i"));
const antigo = fs.existsSync(SAIDA) ? JSON.parse(/\/\*JSON\*\/([\s\S]*)\/\*FIM\*\//.exec(fs.readFileSync(SAIDA, "utf8"))[1]) : { est: {}, nomes: {}, sem: {}, recusados: {} };
const locais = new Map();
// no catálogo do mundo, o estádio que já está no catálogo das competições sul-americanas (La Bombonera) não é baixado de novo
const jaNoExtra = MUNDO && fs.existsSync(path.join(RAIZ, "js", "estadios.js")) ? JSON.parse(/\/\*JSON\*\/([\s\S]*)\/\*FIM\*\//.exec(fs.readFileSync(path.join(RAIZ, "js", "estadios.js"), "utf8"))[1]).nomes : {};
const pastaDados = path.join(RAIZ, "dados", MUNDO ? "ligas" : "competicoes");
for (const f of fs.readdirSync(pastaDados)) {
  if (!f.endsWith(".json")) continue;
  const d = JSON.parse(fs.readFileSync(path.join(pastaDados, f), "utf8"));
  if (MUNDO && !d.mundo) continue;
  for (const j of d.jogos || []) {
    if (!j.local || (!MUNDO && NOMES.some((re) => re.test(j.local))) || antigo.nomes[j.local] || jaNoExtra[j.local]) continue;
    const x = locais.get(j.local) || { local: j.local, cidade: j.cidade, n: 0, comp: d.id, lg: d.lg, casa: {} };
    x.n++; x.casa[j.casa.nome] = (x.casa[j.casa.nome] || 0) + 1; locais.set(j.local, x);
  }
}
let fila = [...locais.values()].sort((a, b) => b.n - a.n);
if (SO) fila = fila.filter((x) => x.local === SO);
// sem foto da última vez: tenta de novo só depois de 30 dias
fila = fila.filter((x) => SO || !antigo.sem[x.local] || Date.now() - antigo.sem[x.local] > 30 * 864e5).slice(0, LIMITE);
console.log(`${fila.length} estádios para procurar`);

/* ---------- Wikipédia -> Wikidata -> Commons ---------- */
// classes aceitas (P31): estádio, estádio de futebol, multiuso, arena, local esportivo, complexo esportivo
const ESTADIO = new Set(["Q483110", "Q1154710", "Q15206070", "Q641226", "Q1076486", "Q18674739", "Q2295600", "Q1371849", "Q7579839", "Q24354"]);
const LIVRE = /^(CC[- ]BY(-SA)?( \d\.\d)?.*|CC0|Public domain|PD.*|Attribution|GFDL.*)$/i;
// jogo no Brasil: competição nacional, ou cidade brasileira conhecida nas copas da CONMEBOL
const CIDADES_BR = /Rio de Janeiro|S[ãa]o Paulo|Belo Horizonte|Porto Alegre|Curitiba|Salvador|Recife|Fortaleza|Bel[ée]m|Bragan[çc]a|Goi[âa]nia|Bras[íi]lia|Cuiab[áa]|Mirass|Santos|Florian|Chapec|Manaus|Macei|Natal|Jo[ãa]o Pessoa|Campinas|Ribeir[ãa]o|Novo Horizonte/i;
const noBrasil = (x) => !MUNDO && (!["libertadores", "sul-americana"].includes(x.comp) || CIDADES_BR.test(x.cidade || ""));
const nacional = (x) => !["libertadores", "sul-americana"].includes(x.comp) || /Brasil|Rio|Paulo|Janeiro|Belo/.test(x.cidade || "");
async function artigo(x) {
  // variações do nome: inteiro, sem o parêntese e só o apelido do parêntese ("Raimundo Sampaio (Independência)")
  const sem = x.local.replace(/\s*\([^)]*\)/g, "").trim(), apelido = /\(([^)]+)\)/.exec(x.local)?.[1];
  const variantes = [...new Set([x.local, sem, apelido, sem.replace(/\b(Est[áa]dio|Estadio|Stadium|Arena)\b/gi, "").trim()].filter((s) => s && s.length > 2))];
  const langs = MUNDO ? [...new Set([...(LINGUAS[String(x.lg || "").split(".")[0]] || ["en"]), "en"])] : nacional(x) ? ["pt", "en", "es"] : ["es", "en", "pt"];
  // 1) direto no Wikidata: a busca já compara com o nome e os apelidos de cada item
  for (const q of variantes) {
    for (const lang of langs.slice(0, 2)) {
      const s = await json(`https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(q)}&language=${lang}&uselang=${lang}&type=item&limit=7&format=json&origin=*`);
      const ids = (s.search || []).map((r) => r.id);
      const achou = await escolhe(x, ids, langs);
      if (achou) return achou;
    }
  }
  // 2) reserva: o artigo da Wikipédia (a busca de texto acha nomes escritos de outro jeito)
  for (const lang of langs) {
    for (const q of [`${x.local} ${x.cidade || ""}`, `estádio ${sem} ${x.cidade || ""}`]) {
      const s = await json(`https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=4&format=json&origin=*`);
      const titulos = (s.query?.search || []).map((r) => r.title);
      if (!titulos.length) continue;
      const p = await json(`https://${lang}.wikipedia.org/w/api.php?action=query&prop=pageprops&ppprop=wikibase_item&titles=${encodeURIComponent(titulos.join("|"))}&format=json&origin=*`);
      const ids = Object.values(p.query.pages).map((pg) => pg.pageprops?.wikibase_item).filter(Boolean);
      const achou = await escolhe(x, ids, langs);
      if (achou) return achou;
    }
  }
  return null;
}
/* o item precisa ser um estádio E ter o nome do jogo no nome ou num apelido (sem isso, "Estádio da Serrinha" virava a foto
   do Serra Dourada, outro estádio da mesma cidade). Título e prenome comum não contam: por "José", o José Cândido dos
   Santos (Naviraí) virava o Bruno José Daniel (Santo André) */
const PARADA = new Set(["estadio", "stadium", "arena", "municipal", "olimpico", "nacional", "club", "clube", "the", "del", "das", "dos", "presidente", "doutor", "prefeito", "governador", "jose", "joao", "antonio", "francisco"]);
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const fichas = (s) => norm(s).split(/[^a-z0-9]+/).filter((t) => t.length > 2 && !PARADA.has(t));
async function escolhe(x, ids, langs) {
  if (!ids.length) return null;
  const d = await json(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids.slice(0, 10).join("|")}&props=claims|labels|aliases|descriptions|sitelinks&format=json&origin=*`);
  const alvo = new Set(fichas(x.local));
  for (const id of ids) {
    if (antigo.recusados?.[id]) continue; // recusado na conferência visual (ex.: o Maradona de Nápoles no lugar do de Buenos Aires)
    const e = d.entities?.[id];
    if (!e?.claims) continue;
    const p31 = (e.claims.P31 || []).map((c) => c.mainsnak.datavalue?.value?.id);
    const desc = Object.values(e.descriptions || {}).map((v) => v.value).join(" ");
    if (!p31.some((q) => ESTADIO.has(q)) && !/est[aá]dio|stadium|estadio/i.test(desc)) continue;
    const nomes = [...Object.values(e.labels || {}).map((v) => v.value), ...Object.values(e.aliases || {}).flat().map((v) => v.value)];
    if (!nomes.some((n) => fichas(n).some((t) => alvo.has(t)))) continue;
    // país (P17): jogo no Brasil só aceita estádio no Brasil, e vice-versa ("Primeiro de Maio" de São Bernardo não é o de Braga)
    const pais = (e.claims.P17 || []).map((c) => c.mainsnak.datavalue?.value?.id);
    if (pais.length && pais.includes("Q155") !== noBrasil(x)) continue;
    const img = (e.claims.P8592 || e.claims.P18 || [])[0]?.mainsnak.datavalue?.value;
    if (!img) continue;
    const titulo = langs.map((l) => e.sitelinks?.[`${l}wiki`]?.title).find(Boolean) || e.labels?.pt?.value || e.labels?.en?.value || x.local;
    return { qid: id, titulo, arquivo: img, aerea: !!e.claims.P8592 };
  }
  return null;
}
async function commons(arquivo) {
  const d = await json(`https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(`File:${arquivo}`)}&prop=imageinfo&iiprop=url|size|extmetadata|mime&iiurlwidth=${LARGURA}&format=json&origin=*`);
  const ii = Object.values(d.query.pages)[0]?.imageinfo?.[0];
  if (!ii || !/jpeg|png|webp/.test(ii.mime)) return null;
  const m = ii.extmetadata || {}, lic = semHtml(m.LicenseShortName?.value);
  if (!LIVRE.test(lic)) return null;
  return { url: ii.thumburl || ii.url, pagina: ii.descriptionurl, autor: semHtml(m.Artist?.value).slice(0, 90) || "Wikimedia Commons", licenca: lic, w: ii.width, h: ii.height };
}

/* ---------- busca, baixa e grava ---------- */
fs.mkdirSync(PASTA, { recursive: true });
const cat = antigo;
let novos = 0;
// grava o catálogo a cada estádio aceito: uma interrupção (limite de pedidos, queda de rede) não perde o que já foi feito
const ordena = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
function grava() {
  const txt = `/* Entre Linhas · autor: Alan Evangelista De Souza Martins · A.E.S.M — fotos livres (Wikimedia Commons) dos estádios fora do catálogo
   principal de js/drone.js, achadas pelo Wikidata (vista aérea P8592 ou imagem P18). Gerado por: node scripts/estadios-commons.mjs */
window.${VAR} = /*JSON*/${JSON.stringify({ est: ordena(cat.est), nomes: ordena(cat.nomes), sem: ordena(cat.sem), recusados: ordena(cat.recusados || {}) }, null, MUNDO ? 0 : 1)}/*FIM*/;
`;
  fs.writeFileSync(SAIDA + ".tmp", txt);
  fs.renameSync(SAIDA + ".tmp", SAIDA);
}
for (const x of fila) {
  try {
    const a = await artigo(x);
    if (!a) { cat.sem[x.local] = Date.now(); console.log("sem artigo/foto:", x.local); continue; }
    const id = slug(a.titulo);
    if (cat.est[id]) { cat.nomes[x.local] = id; console.log("mesmo estádio:", x.local, "->", id); continue; }
    const c = await commons(a.arquivo);
    if (!c) { cat.sem[x.local] = Date.now(); console.log("licença/arquivo recusado:", x.local, a.arquivo); continue; }
    const r = await fetch(c.url, { headers: { "user-agent": UA } });
    if (!r.ok) throw new Error(`foto HTTP ${r.status}`);
    const bruto = Buffer.from(await r.arrayBuffer());
    const webp = await sharp(bruto).rotate().resize({ width: LARGURA, withoutEnlargement: true }).webp({ quality: 70 }).toBuffer();
    const meta = await sharp(webp).metadata();
    const nome = `${slug(a.arquivo.replace(/\.[a-z]+$/i, ""))}-${crypto.createHash("sha1").update(webp).digest("hex").slice(0, 8)}.webp`;
    fs.writeFileSync(path.join(PASTA, nome), webp);
    cat.est[id] = { ar: +(meta.width / meta.height).toFixed(3), nome: a.titulo, w960: `img/livres/estadios/${nome}`, w1920: `img/livres/estadios/${nome}`, autor: c.autor, licenca: c.licenca, pagina: c.pagina, foco: [50, 50], aerea: a.aerea, wikidata: a.qid };
    cat.nomes[x.local] = id;
    delete cat.sem[x.local];
    novos++;
    grava();
    console.log(`ok (${a.aerea ? "aérea" : "foto"}): ${x.local} -> ${a.titulo} · ${c.licenca} · ${(webp.length / 1024).toFixed(0)} KB`);
  } catch (e) { console.log("erro:", x.local, e.message); }
  await espera(300);
}

grava();
console.log(`${novos} fotos novas · ${Object.keys(cat.est).length} estádios no catálogo extra · ${Object.keys(cat.sem).length} ainda sem foto`);
