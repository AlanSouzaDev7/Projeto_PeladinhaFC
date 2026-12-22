/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 9a18e03176 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — identidade visual dos clubes, coleta EM LOTE (mesma saída de scripts/identidades.mjs: js/identidades.js).
   A coleta clube a clube faz ~14 pedidos por clube e esbarra no limite da Wikimedia (horas para 300 clubes). Aqui:
     1) UMA consulta ao Wikidata (SPARQL) traz todos os clubes de futebol da América do Sul com nome, artigos da
        Wikipédia (pt/es), fundação, cidade (com foto e estado), estádio, apelido, escudo e cores oficiais;
     2) cada time dos jogos e tabelas do site é casado AQUI com essa lista, com as mesmas travas da coleta clube a
        clube: o nome inteiro tem de aparecer (rótulo ou título do artigo; apelido vale menos), a sigla do estado no nome
        da ESPN ("Porta BA") tem de bater com o estado da cidade do clube, a cidade dos jogos como mandante desempata e,
        com dois candidatos empatados, nada entra (melhor sem identidade do que com a de outro clube);
     3) licenças das imagens (Commons) e textos dos artigos (para a maior goleada) em pacotes de 50;
     4) só depois as imagens: escudo do Commons quando a ESPN não tem, foto da cidade (uma por cidade, licença livre).
   Uso: SHARP_PATH=<pasta>/node_modules/sharp node scripts/identidades-lote.mjs [--refaz]
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REFAZ = process.argv.includes("--refaz");
const require = createRequire(import.meta.url);
const sharp = require(process.env.SHARP_PATH || "sharp");
const UA = "EntreLinhasIdentidades/1.0 (identidade visual de clubes de futebol; contato via GitHub do projeto)";
const SAIDA = path.join(RAIZ, "js", "identidades.js");
const P_ESC = path.join(RAIZ, "img", "escudos"), P_CID = path.join(RAIZ, "img", "livres", "cidades");
fs.mkdirSync(P_ESC, { recursive: true }); fs.mkdirSync(P_CID, { recursive: true });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function pede(url, tipo = "json", accept = "application/json", tentativas = 8) {
  for (let i = 0; i < tentativas; i++) {
    let r;
    try { r = await fetch(url, { headers: { "user-agent": UA, accept }, signal: AbortSignal.timeout(90000) }); } catch { await espera(4000 * (i + 1)); continue; }
    if (r.status === 429 || r.status >= 500) { await espera(Math.min(60000, (+r.headers.get("retry-after") || 0) * 1000 || 3000 * 2 ** i)); continue; }
    if (!r.ok) throw new Error(`HTTP ${r.status} ${url.slice(0, 120)}`);
    return tipo === "json" ? r.json() : Buffer.from(await r.arrayBuffer());
  }
  throw new Error(`sem resposta: ${url.slice(0, 120)}`);
}
const semAc = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
const slug = (s) => semAc(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
const VAZIAS = new Set(["fc", "ec", "sc", "ac", "cf", "ca", "cd", "cr", "club", "clube", "esporte", "esportivo", "futebol", "sport", "sociedade", "de", "da", "do", "dos", "das", "del", "la", "el", "e", "y", "atletico", "associacao", "deportivo", "u20", "sad", "saf", "the"]);
const UFS = /\b(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\b\)?$/;
const tokens = (s) => semAc(s).toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length > 1 && !VAZIAS.has(w));
const UF_NOME = { AC: "Acre", AL: "Alagoas", AP: "Amapa", AM: "Amazonas", BA: "Bahia", CE: "Ceara", DF: "Distrito Federal", ES: "Espirito Santo", GO: "Goias", MA: "Maranhao", MT: "Mato Grosso$", MS: "Mato Grosso do Sul", MG: "Minas Gerais", PA: "Para$", PB: "Paraiba", PR: "Parana", PE: "Pernambuco", PI: "Piaui", RJ: "Rio de Janeiro", RN: "Rio Grande do Norte", RS: "Rio Grande do Sul", RO: "Rondonia", RR: "Roraima", SC: "Santa Catarina", SP: "Sao Paulo", SE: "Sergipe", TO: "Tocantins" };
const siglaDoEstado = (rot) => Object.entries(UF_NOME).find(([, re]) => new RegExp(`^(estado d[eoa] )?${re}`, "i").test(semAc(rot).trim()))?.[0] || null;
const PAISES = { Q155: "Brasil", Q414: "Argentina", Q298: "Chile", Q77: "Uruguai", Q733: "Paraguai", Q750: "Bolívia", Q419: "Peru", Q736: "Equador", Q739: "Colômbia", Q717: "Venezuela" };
const LIVRE = /^(CC[- ]BY(-SA)?( \d\.\d)?.*|CC0|Public domain|PD.*|Attribution|GFDL.*)$/i;

/* ---------- times do site ---------- */
const NACIONAIS = new Set(["serie-b", "serie-c", "serie-d", "copa-do-brasil", "paulistao", "carioca", "mineiro", "gauchao"]);
const acesso = fs.readFileSync(path.join(RAIZ, "js", "clubes-acesso.js"), "utf8");
const ESPN_ACESSO = new Set([...acesso.matchAll(/"(?:solid|vstripes3?|hstripes|hoops|sash|band|tri)", (\d+), "[ABC]"/g)].map((m) => m[1]));
const antigo = fs.existsSync(SAIDA) ? JSON.parse(/\/\*JSON\*\/([\s\S]*)\/\*FIM\*\//.exec(fs.readFileSync(SAIDA, "utf8"))[1]) : { clubes: {}, sem: {} };
const times = new Map();
for (const f of fs.readdirSync(path.join(RAIZ, "dados", "competicoes"))) {
  const d = JSON.parse(fs.readFileSync(path.join(RAIZ, "dados", "competicoes", f), "utf8"));
  const add = (t, cidade) => {
    if (!t || !t.id || !t.nome || t.clube || ESPN_ACESSO.has(t.id)) return;
    const x = times.get(t.id) || { id: t.id, nome: t.nome, logo: t.logo, comps: new Set(), cidades: {} };
    x.comps.add(d.id); if (cidade) x.cidades[cidade] = (x.cidades[cidade] || 0) + 1; if (!x.logo && t.logo) x.logo = t.logo;
    times.set(t.id, x);
  };
  for (const j of d.jogos || []) { add(j.casa, j.cidade); add(j.fora); }
  for (const t of d.geral || []) add(t);
  for (const g of d.grupos || []) for (const t of g.linhas || []) add(t);
}
const fila = [...times.values()].map((x) => ({ ...x, br: [...x.comps].some((c) => NACIONAIS.has(c)) })).filter((x) => REFAZ || !antigo.clubes[x.id]);
console.log(`${times.size} clubes fora das Séries A/B feitas à mão; ${fila.length} para casar`);

/* ---------- 1) Wikidata: todos os clubes da América do Sul numa consulta ---------- */
const Q = `SELECT ?c ?cLabel ?pt ?es ?inc ?city ?cityLabel ?cityImg ?stateLabel ?stadLabel ?nick ?logo ?country (GROUP_CONCAT(DISTINCT ?hex; separator=",") AS ?cores) (GROUP_CONCAT(DISTINCT ?alias; separator="|") AS ?aliases) WHERE {
  VALUES ?country { ${Object.keys(PAISES).map((q) => `wd:${q}`).join(" ")} }
  VALUES ?tipo { wd:Q476028 wd:Q847017 wd:Q103229495 wd:Q15944511 }
  ?c wdt:P31 ?tipo; wdt:P17 ?country.
  OPTIONAL { ?pt schema:about ?c; schema:isPartOf <https://pt.wikipedia.org/> }
  OPTIONAL { ?es schema:about ?c; schema:isPartOf <https://es.wikipedia.org/> }
  OPTIONAL { ?c wdt:P571 ?inc }
  OPTIONAL { ?c wdt:P159|wdt:P131 ?city. OPTIONAL { ?city wdt:P18 ?cityImg } OPTIONAL { ?city wdt:P131 ?state } }
  OPTIONAL { ?c wdt:P115 ?stad }
  OPTIONAL { ?c wdt:P1449 ?nick FILTER(LANG(?nick) IN ("pt","es")) }
  OPTIONAL { ?c wdt:P154 ?logo }
  OPTIONAL { ?c wdt:P6364/wdt:P465 ?hex }
  OPTIONAL { { ?c skos:altLabel ?alias FILTER(LANG(?alias) IN ("pt","es")) } UNION { ?c wdt:P1813 ?alias } }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "pt,es,en". }
} GROUP BY ?c ?cLabel ?pt ?es ?inc ?city ?cityLabel ?cityImg ?stateLabel ?stadLabel ?nick ?logo ?country`;
const bind = (await pede("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(Q), "json", "application/sparql-results+json")).results.bindings;
const V = (b, k) => b[k]?.value;
const arq = (u) => (u ? decodeURIComponent(u.split("/").pop()).replace(/_/g, " ") : null);
const tituloDe = (u) => (u ? decodeURIComponent(u.split("/wiki/")[1] || "").replace(/_/g, " ") : null);
const clubes = new Map();
for (const b of bind) {
  const id = V(b, "c").split("/").pop();
  const c = clubes.get(id) || { id, rot: V(b, "cLabel"), pt: tituloDe(V(b, "pt")), es: tituloDe(V(b, "es")), pais: V(b, "country").split("/").pop(), cidades: new Map(), nicks: new Set(), cores: new Set() };
  if (V(b, "inc") && !c.inc) c.inc = +V(b, "inc").slice(0, 4) || null;
  if (V(b, "city")) { const k = V(b, "city").split("/").pop(); const cc = c.cidades.get(k) || { rot: V(b, "cityLabel"), img: arq(V(b, "cityImg")), estado: V(b, "stateLabel") }; if (!cc.img && V(b, "cityImg")) cc.img = arq(V(b, "cityImg")); if (!cc.estado && V(b, "stateLabel")) cc.estado = V(b, "stateLabel"); c.cidades.set(k, cc); }
  if (V(b, "stadLabel") && !c.estadio) c.estadio = V(b, "stadLabel");
  if (V(b, "nick")) c.nicks.add(V(b, "nick"));
  if (V(b, "logo") && !c.logo) c.logo = arq(V(b, "logo"));
  for (const a of (V(b, "aliases") || "").split("|")) if (a) (c.aliases ||= new Set()).add(a);
  for (const h of (V(b, "cores") || "").split(",")) if (/^[0-9a-f]{6}$/i.test(h)) c.cores.add("#" + h.toLowerCase());
  clubes.set(id, c);
}
const lista = [...clubes.values()].filter((c) => !/^Q\d+$/.test(c.rot) && !/feminin|femenin|\bsub[- ]?\d|\bu-?\d\d\b|futsal|basquete|v[oô]lei|reserv|menores|juvenil|categorias de base|futebol americano|american football|scorpions|baloncesto|beisbol/i.test(semAc(`${c.rot} ${c.pt || ""} ${c.es || ""}`)));
console.log(`Wikidata: ${lista.length} clubes da América do Sul`);

/* ---------- 2) casamento ---------- */
const indice = new Map(); // token -> clubes que o têm no rótulo ou nos títulos
for (const c of lista) {
  c.tRot = new Set(tokens(c.rot)); c.tTit = new Set([...tokens(c.pt || ""), ...tokens(c.es || "")]); c.tNick = new Set([...c.nicks].flatMap(tokens));
  // apelidos e siglas cadastrados (CSA, CRAC, "Barcelona SC"): cada um inteiro, comparado com o nome inteiro da ESPN
  c.alias = new Set([...(c.aliases || [])].map((a) => tokens(a).join(" ")).filter(Boolean));
  for (const w of new Set([...c.tRot, ...c.tTit, ...[...c.alias].flatMap((a) => a.split(" "))])) { if (!indice.has(w)) indice.set(w, []); indice.get(w).push(c); }
}
function casa(x) {
  const base = x.nome.replace(/\s*U20$/i, "").trim(), uf = UFS.exec(base)?.[1], tx = tokens(base.replace(UFS, ""));
  if (!tx.length) return { motivo: "nome vazio" };
  const cand = new Set(tx.flatMap((w) => indice.get(w) || []));
  const cidJogos = Object.keys(x.cidades).map((s) => semAc(s).toLowerCase());
  const notas = [];
  for (const c of cand) {
    if ((antigo.recusados?.[x.id] || []).includes(c.id)) continue; // casamento já recusado na revisão (scripts/revisa-identidades.mjs)
    if (x.br && c.pais !== "Q155") continue;
    if (!x.br && c.pais === "Q155") continue;
    const cobre = (S) => tx.filter((w) => S.has(w) || [...S].some((v) => v.length > 3 && w.length > 3 && (v.startsWith(w) || w.startsWith(v)))).length / tx.length;
    let n = Math.max(cobre(c.tRot), cobre(c.tTit) - 0.05, cobre(c.tNick) - 0.25, c.alias.has(tx.join(" ")) ? 0.95 : 0);
    if (n < 0.95) continue; // o nome inteiro tem de aparecer (no rótulo, no título do artigo ou num apelido cadastrado)
    const cids = [...c.cidades.values()];
    if (uf) { const ok = cids.some((cc) => siglaDoEstado(cc.estado || "") === uf || siglaDoEstado(cc.rot || "") === uf); if (!ok) continue; }
    if (cids.some((cc) => cidJogos.includes(semAc(cc.rot).toLowerCase()))) n += 0.3;
    // o rótulo com poucas palavras a mais é mais provável ("Guarani FC" > "Guarani Esporte Clube de Juazeiro do Norte")
    // palavra no nome oficial que não está no nome da ESPN nem na cidade do clube pesa contra ("ABC Scorpions" x "ABC")
    const cidTok = new Set(cids.flatMap((cc) => tokens(cc.rot || "")));
    const estranhas = [...c.tRot].filter((w) => !tx.some((x) => x === w || (x.length > 3 && w.startsWith(x))) && !cidTok.has(w)).length;
    n -= estranhas * 0.12;
    n += (c.pt ? 0.08 : 0) + (c.es ? 0.04 : 0) + (c.logo ? 0.04 : 0) + (c.inc ? 0.02 : 0);
    notas.push([n, c]);
  }
  notas.sort((a, b) => b[0] - a[0]);
  if (!notas.length) return { motivo: "sem candidato" };
  if (notas[1] && notas[0][0] - notas[1][0] < 0.06) return { motivo: `empate: ${notas[0][1].rot} x ${notas[1][1].rot}` };
  return { c: notas[0][1], nota: notas[0][0] };
}
const casados = [];
for (const x of fila) {
  const r = casa(x);
  if (r.c) casados.push({ x, c: r.c }); else { antigo.sem[x.id] = Date.now(); console.log(`-- ${x.nome}: ${r.motivo}`); }
}
console.log(`casados: ${casados.length} de ${fila.length}`);

/* ---------- 3) Commons (licenças) e Wikipédia (maior goleada), em pacotes ---------- */
async function licencas(arquivos, largura) {
  const out = {};
  const L = [...new Set(arquivos.filter(Boolean))];
  for (let i = 0; i < L.length; i += 50) {
    const r = await pede(`https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(L.slice(i, i + 50).map((f) => "File:" + f).join("|"))}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=${largura}&format=json&formatversion=2`);
    const norm = Object.fromEntries((r.query?.normalized || []).map((n) => [n.to, n.from]));
    for (const p of r.query?.pages || []) {
      const ii = p.imageinfo?.[0]; if (!ii) continue;
      const m = ii.extmetadata || {}, lic = (m.LicenseShortName?.value || "").trim();
      const nome = (norm[p.title] || p.title).replace(/^File:/, "");
      out[nome] = { url: ii.thumburl || ii.url, livre: LIVRE.test(lic), licenca: lic, autor: String(m.Artist?.value || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 80), pagina: ii.descriptionurl };
    }
  }
  return out;
}
const limpaW = (s) => s.replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, "").replace(/\{\{[^{}]*\}\}/g, "").replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, "$1").replace(/'{2,}/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
function goleada(texto, nomes) {
  const linhas = texto.split("\n"), toks = new Set(nomes.flatMap(tokens)), eNosso = (s) => tokens(s).some((w) => toks.has(w));
  for (let i = 0; i < linhas.length; i++) {
    if (!/maior(es)? goleada(s)?( aplicada| imposta| conseguida| a favor)?|mayor goleada (conseguida|a favor|lograda)|maior vit[óo]ria/i.test(linhas[i]) || /sofrida|recibida|em contra|en contra|derrota/i.test(linhas[i])) continue;
    for (const ln of linhas.slice(i, i + 4)) {
      if (/sofrida|recibida|derrota/i.test(ln)) break;
      const t = limpaW(ln).replace(/^[*#:\s]+/, "");
      const m = /([A-ZÀ-Úa-zà-ú0-9 .'´-]{2,60}?)\s+(\d{1,2})\s*[–—x×-]\s*(\d{1,2})\s+([A-ZÀ-Úa-zà-ú0-9 .'´-]{2,60}?)(?=[\s(,.;]|$)/.exec(t.replace(/^.*?:\s*/, ""));
      if (!m) continue;
      const a = m[1].trim(), b = m[4].trim(), g1 = +m[2], g2 = +m[3];
      let gp, gc, adv;
      if (eNosso(a) && !eNosso(b)) { gp = g1; gc = g2; adv = b; } else if (eNosso(b) && !eNosso(a)) { gp = g2; gc = g1; adv = a; } else continue;
      if (gp <= gc || gp - gc < 3 || gp > 40) continue;
      const ano = /\b(18[89]\d|19\d\d|20[0-2]\d)\b/.exec(t)?.[1];
      return [gp, gc, adv.replace(/^(o|a|el|la|contra)\s+/i, "").slice(0, 40), ano ? +ano : null];
    }
  }
  return null;
}
async function textos(wiki, titulos) {
  const out = {};
  const L = [...new Set(titulos.filter(Boolean))];
  for (let i = 0; i < L.length; i += 40) {
    const r = await pede(`https://${wiki}.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&titles=${encodeURIComponent(L.slice(i, i + 40).join("|"))}&format=json&formatversion=2&redirects=1`);
    const red = Object.fromEntries([...(r.query?.normalized || []), ...(r.query?.redirects || [])].map((n) => [n.to, n.from]));
    for (const p of r.query?.pages || []) out[red[p.title] || p.title] = p.revisions?.[0]?.slots?.main?.content || "";
  }
  return out;
}
const fotosLic = await licencas(casados.flatMap(({ c }) => [...c.cidades.values()].map((cc) => cc.img)), 1280);
const logosLic = await licencas(casados.filter(({ x }) => !(x.logo && /espncdn/.test(x.logo))).map(({ c }) => c.logo), 250);
const txtPt = await textos("pt", casados.filter(({ x }) => x.br).map(({ c }) => c.pt));
const txtEs = await textos("es", casados.filter(({ x }) => !x.br).map(({ c }) => c.es));
console.log(`licenças: ${Object.keys(fotosLic).length} fotos de cidade, ${Object.keys(logosLic).length} escudos · artigos: ${Object.keys(txtPt).length} pt, ${Object.keys(txtEs).length} es`);

/* ---------- 4) imagens e saída ---------- */
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const dist = (a, b) => { const [x, y] = [rgb(a), rgb(b)]; return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
async function coresDo(buf) {
  const { data, info } = await sharp(buf).resize(48, 48, { fit: "inside" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const caixas = new Map();
  for (let i = 0; i < data.length; i += info.channels) {
    const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
    if (a < 200 || Math.min(r, g, b) > 225) continue;
    const k = `${r >> 5},${g >> 5},${b >> 5}`, c = caixas.get(k) || { n: 0, r: 0, g: 0, b: 0 };
    c.n++; c.r += r; c.g += g; c.b += b; caixas.set(k, c);
  }
  const out = [];
  for (const c of [...caixas.values()].sort((a, b) => b.n - a.n)) {
    const h = "#" + [c.r / c.n, c.g / c.n, c.b / c.n].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
    if (out.every((o) => dist(o, h) > 90)) out.push(h);
    if (out.length === 2) break;
  }
  return out;
}
async function salva(url, pasta, nome, escudo) {
  const buf = await pede(url, "bin", "*/*", 3); // imagem: desiste rápido (a foto da cidade tem outra fonte depois)
  const s = sharp(buf, { density: 200 });
  const out = await (escudo ? s.resize(256, 256, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 88, alphaQuality: 90 }) : s.resize(1280, 720, { fit: "cover", position: "attention" }).webp({ quality: 68 })).toBuffer();
  const a = `${nome}-${crypto.createHash("sha1").update(out).digest("hex").slice(0, 6)}.webp`;
  fs.writeFileSync(path.join(pasta, a), out);
  return { arq: a, buf };
}
const grava = () => {
  fs.writeFileSync(SAIDA + ".tmp", `/* Entre Linhas · autor: Alan Evangelista De Souza Martins · A.E.S.M — identidade visual dos clubes fora das Séries A e B feitas à mão
   (Wikidata, Wikipédia e Wikimedia Commons; fotos das cidades só com licença livre, com autor e licença).
   Gerado por: node scripts/identidades-lote.mjs (ou scripts/identidades.mjs, clube a clube). Não edite à mão: rode de novo. */
window.IDENTIDADES = /*JSON*/${JSON.stringify(antigo)}/*FIM*/;\n`);
  fs.renameSync(SAIDA + ".tmp", SAIDA);
};
const fotoCidade = new Map(); // arquivo -> registro (uma foto por cidade, reaproveitada)
let n = 0;
for (const { x, c } of casados) {
  n++;
  try {
    const cid = [...c.cidades.values()].find((cc) => Object.keys(x.cidades).some((s) => semAc(s).toLowerCase() === semAc(cc.rot).toLowerCase())) || [...c.cidades.values()][0];
    const id = { qid: c.id, nome: x.nome, oficial: c.rot, espn: /^\d+$/.test(x.id) ? x.id : null, br: x.br, comps: [...x.comps], pais: PAISES[c.pais] };
    if (c.inc) id.fundado = c.inc;
    if ([...c.nicks][0]) id.apelido = [...c.nicks][0];
    if (cid) { id.cidade = cid.rot; const uf = x.br && siglaDoEstado(cid.estado || ""); if (uf) id.uf = uf; }
    if (c.estadio && !/^Q\d+$/.test(c.estadio)) id.estadio = c.estadio;
    id.cores = [...c.cores].slice(0, 3);
    let bufEsc = null;
    if (x.logo && /espncdn/.test(x.logo)) { try { bufEsc = await pede(x.logo, "bin", "*/*"); } catch { /* sem escudo da ESPN */ } }
    else if (c.logo && logosLic[c.logo]?.livre) { try { const s = await salva(logosLic[c.logo].url, P_ESC, slug(x.nome), true); id.escudo = `img/escudos/${s.arq}`; bufEsc = s.buf; } catch (e) { console.log(`   escudo não baixou (${x.nome}): ${e.message.slice(0, 60)}`); } }
    if (id.cores.length < 2 && bufEsc) { try { id.cores = [...new Set([...id.cores, ...(await coresDo(bufEsc))])].slice(0, 2); } catch { /* formato estranho */ } }
    const f = cid?.img && fotosLic[cid.img];
    if (f?.livre) {
      // a foto que não baixar não derruba o resto da identidade (scripts/cidades-openverse.mjs completa depois)
      if (!fotoCidade.has(cid.img)) { try { const s = await salva(f.url, P_CID, slug(cid.rot), false); fotoCidade.set(cid.img, { src: `img/livres/cidades/${s.arq}`, autor: f.autor, licenca: f.licenca, pagina: f.pagina }); } catch (e) { fotoCidade.set(cid.img, null); console.log(`   foto de ${cid.rot} não baixou: ${e.message.slice(0, 60)}`); } }
      if (fotoCidade.get(cid.img)) id.cidadeFoto = fotoCidade.get(cid.img);
    }
    const txt = x.br ? txtPt[c.pt] : txtEs[c.es];
    const g = txt && goleada(txt, [x.nome, c.rot]);
    if (g) id.goleada = [...g, `https://${x.br ? "pt" : "es"}.wikipedia.org/wiki/${encodeURIComponent((x.br ? c.pt : c.es).replace(/ /g, "_"))}`];
    antigo.clubes[x.id] = id; delete antigo.sem[x.id];
    console.log(`[${n}/${casados.length}] ok ${x.nome} -> ${c.rot}${id.cidade ? ` · ${id.cidade}${id.uf ? "-" + id.uf : ""}` : ""}${id.cidadeFoto ? " · foto" : ""}${id.goleada ? ` · goleada ${id.goleada[0]}x${id.goleada[1]}` : ""}`);
  } catch (e) { console.log(`[${n}/${casados.length}] !! ${x.nome}: ${e.message}`); }
  if (n % 10 === 0) grava();
}
grava();
console.log("pronto");
