/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura d21b27e1ba · Entre Linhas */
/* ==========================================================================
   Entre Linhas — identidade visual de TODOS os clubes que aparecem no site (Séries B, C e D, Copa do Brasil,
   estaduais, Libertadores e Sul-Americana). Os 20 da Série A e os 20 de js/clubes-acesso.js já têm a sua, feita à mão.
   Para cada clube dos jogos e tabelas (dados/competicoes/*.json):
     1) acha o item do clube no Wikidata (busca pelo nome; confere que é clube de futebol e do país certo);
     2) lê fundação (P571), cidade (P159/P131), estádio (P115), apelido (P1449), cores oficiais (P6364 -> P465) e escudo (P154);
     3) foto da cidade (P18 da cidade), só com licença livre do Commons (autor e licença guardados para o crédito);
     4) maior goleada aplicada: lida na Wikipédia (pt; es para os estrangeiros), na linha "Maior goleada" do artigo.
        Só entra se o placar e o adversário forem lidos sem ambiguidade (senão o relógio do GOL! fica sem o feito);
     5) escudo sem imagem da ESPN: o do Commons, guardado no próprio site (img/escudos/), sem depender de link externo;
     6) sem cores no Wikidata: tiradas do próprio escudo (as duas cores mais presentes que não são branco nem transparente).
   Grava js/identidades.js aos poucos (pode parar e rodar de novo: continua de onde parou; clube novo de 2027 entra sozinho).
   Uso: SHARP_PATH=<pasta>/node_modules/sharp node scripts/identidades.mjs [--limite N] [--so "Nome"] [--refaz]
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2), arg = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const LIMITE = +(arg("--limite") || 1e9), SO = arg("--so"), REFAZ = args.includes("--refaz");
// --mundo: clubes das ligas de fora (dados/ligas/), em js/identidades-mundo.js, SEM baixar foto de cidade nem escudo do Commons
// (as fotos só entram depois de o dono escolher na galeria de scripts/cidades-ligas.mjs)
const MUNDO = args.includes("--mundo");
const require = createRequire(import.meta.url);
let sharp;
try { sharp = require(process.env.SHARP_PATH || "sharp"); } catch { throw new Error("instale o sharp: npm i --no-save sharp (ou SHARP_PATH=<pasta>/node_modules/sharp)"); }

const UA = "EntreLinhasIdentidades/1.0 (identidade visual de clubes de futebol; contato via GitHub do projeto)";
const SAIDA = path.join(RAIZ, "js", process.argv.includes("--mundo") ? "identidades-mundo.js" : "identidades.js");
const P_ESC = path.join(RAIZ, "img", "escudos"), P_CID = path.join(RAIZ, "img", "livres", "cidades");
fs.mkdirSync(P_ESC, { recursive: true }); fs.mkdirSync(P_CID, { recursive: true });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function pede(url, tipo = "json") {
  await espera(150);
  for (let i = 0; i < 7; i++) {
    let r;
    const t0 = Date.now();
    try { r = await fetch(url, { headers: { "user-agent": UA, accept: tipo === "json" ? "application/json" : "*/*" }, signal: AbortSignal.timeout(30000) }); } catch (e) { if (process.env.DEPURA) console.log("  erro", e.message, url.slice(0, 90)); await espera(3000 * (i + 1)); continue; }
    if (process.env.DEPURA) console.log(`  ${r.status} ${Date.now() - t0}ms ${url.slice(8, 100)}`);
    // 429: a Wikimedia diz quanto esperar (retry-after); sem isso, espera crescente
    if (r.status === 429 || r.status >= 500) { await espera(Math.min(60000, (+r.headers.get("retry-after") || 0) * 1000 || 2500 * 2 ** i)); continue; }
    if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
    return tipo === "json" ? r.json() : Buffer.from(await r.arrayBuffer());
  }
  throw new Error(`sem resposta: ${url}`);
}
const semAc = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
const slug = (s) => semAc(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
const VAZIAS = new Set(["fc", "ec", "sc", "ac", "cf", "ca", "cd", "cr", "club", "clube", "esporte", "esportivo", "futebol", "sport", "sociedade", "de", "da", "do", "dos", "das", "del", "la", "el", "e", "y", "atletico", "associacao", "deportivo", "u20", "sad", "saf"]);
const UFS = /\b(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\b\)?$/;
const tokens = (s) => semAc(s).toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length > 1 && !VAZIAS.has(w));

/* ---------- clubes do site ---------- */
const NACIONAIS = new Set(["serie-b", "serie-c", "serie-d", "copa-do-brasil", "paulistao", "carioca", "mineiro", "gauchao"]);
const serieA = fs.readFileSync(path.join(RAIZ, "js", "data.js"), "utf8");
const ESPN_A = new Set([...serieA.matchAll(/espn:\s*"?(\d+)"?/g)].map((m) => m[1]));
const acesso = fs.readFileSync(path.join(RAIZ, "js", "clubes-acesso.js"), "utf8");
const ESPN_ACESSO = new Set([...acesso.matchAll(/"(?:solid|vstripes3?|hstripes|hoops|sash|band|tri)", (\d+), "[ABC]"/g)].map((m) => m[1]));
const antigo = fs.existsSync(SAIDA) ? JSON.parse(/\/\*JSON\*\/([\s\S]*)\/\*FIM\*\//.exec(fs.readFileSync(SAIDA, "utf8"))[1]) : { clubes: {}, sem: {} };
const times = new Map();
const PASTA_DADOS = path.join(RAIZ, "dados", MUNDO ? "ligas" : "competicoes");
// país de cada liga de fora no Wikidata: o clube tem de ser DESSE país ("Arsenal" da Premier League não é o Arsenal de Sarandí)
const PAIS_DA_LIGA = { "premier-league": ["Q145", "Q21"], championship: ["Q145", "Q21", "Q25"], laliga: ["Q29"], "laliga-2": ["Q29", "Q228"], "serie-a-italia": ["Q38"], "serie-b-italia": ["Q38"],
  bundesliga: ["Q183"], "bundesliga-2": ["Q183"], "ligue-1": ["Q142", "Q235"], "ligue-2": ["Q142"], "liga-portugal": ["Q45"], "saudi-pro-league": ["Q851"],
  mls: ["Q30", "Q16"], "usl-championship": ["Q30"], "liga-argentina": ["Q414"], "primera-nacional": ["Q414"] };
// ligas de fora: primeiras divisões antes (é o lote que vai primeiro para o dono)
const PRIMEIRAS = ["premier-league", "laliga", "serie-a-italia", "bundesliga", "ligue-1", "liga-portugal", "saudi-pro-league", "mls", "liga-argentina"];
const ordem = (f) => (MUNDO ? (PRIMEIRAS.indexOf(f.replace(".json", "")) + 1 || 99) : 0);
for (const f of fs.readdirSync(PASTA_DADOS).filter((f) => !MUNDO || !/^(clubes|elencos-|escalacoes-|site-)/.test(f)).sort((a, b) => ordem(a) - ordem(b))) {
  const d = JSON.parse(fs.readFileSync(path.join(PASTA_DADOS, f), "utf8"));
  const add = (t, cidade) => {
    if (!t || !t.id || !t.nome || t.clube || ESPN_A.has(t.id) || ESPN_ACESSO.has(t.id)) return;
    const x = times.get(t.id) || { id: t.id, nome: t.nome, logo: t.logo, comps: new Set(), cidades: {} };
    x.comps.add(d.id); if (cidade) x.cidades[cidade] = (x.cidades[cidade] || 0) + 1; if (!x.logo && t.logo) x.logo = t.logo;
    if (MUNDO && PAIS_DA_LIGA[d.id]) x.paisLiga = PAIS_DA_LIGA[d.id];
    times.set(t.id, x);
  };
  for (const j of d.jogos || []) { add(j.casa, j.cidade); add(j.fora); }
  for (const t of d.geral || []) add(t);
  for (const g of d.grupos || []) for (const t of g.linhas || []) add(t);
}
let fila = [...times.values()].map((x) => ({ ...x, br: [...x.comps].some((c) => NACIONAIS.has(c)) }));
if (SO) fila = fila.filter((x) => x.nome === SO);
fila = fila.filter((x) => SO || REFAZ || (!antigo.clubes[x.id] && (!antigo.sem[x.id] || Date.now() - antigo.sem[x.id] > 30 * 864e5))).slice(0, LIMITE);
console.log(`${times.size} clubes fora das Séries A/B feitas à mão; ${fila.length} para procurar agora`);

/* ---------- Wikidata ---------- */
const CLUBE = new Set(["Q476028", "Q15944511", "Q847017", "Q12973014", "Q1194951", "Q103229495", "Q20639856", "Q28140340"]);
const PAISES = { Q145: "Inglaterra", Q21: "Inglaterra", Q29: "Espanha", Q38: "Itália", Q183: "Alemanha", Q142: "França", Q235: "Mônaco", Q45: "Portugal", Q851: "Arábia Saudita", Q30: "Estados Unidos", Q16: "Canadá", Q155: "Brasil", Q414: "Argentina", Q298: "Chile", Q77: "Uruguai", Q733: "Paraguai", Q750: "Bolívia", Q419: "Peru", Q736: "Equador", Q739: "Colômbia", Q717: "Venezuela", Q96: "México" };
const LIVRE = /^(CC[- ]BY(-SA)?( \d\.\d)?.*|CC0|Public domain|PD.*|Attribution|GFDL.*)$/i;
const ents = new Map();
async function entidades(ids) {
  const faltam = ids.filter((i) => !ents.has(i));
  for (let k = 0; k < faltam.length; k += 40) {
    const r = await pede(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${faltam.slice(k, k + 40).join("|")}&props=labels|descriptions|claims|sitelinks|aliases&languages=pt|es|en&format=json`);
    for (const [id, e] of Object.entries(r.entities || {})) ents.set(id, e);
  }
  return ids.map((i) => ents.get(i)).filter(Boolean);
}
const vals = (e, p) => (e?.claims?.[p] || []).filter((c) => c.rank !== "deprecated").map((c) => c.mainsnak?.datavalue?.value).filter((v) => v != null);
const qid = (v) => (typeof v === "object" && v.id) || null;
const rotulo = (e) => e?.labels?.pt?.value || e?.labels?.es?.value || e?.labels?.en?.value || "";
function nomesDe(e) {
  const out = [rotulo(e)];
  for (const l of ["pt", "es", "en"]) for (const a of e?.aliases?.[l] || []) out.push(a.value);
  return out;
}
// verbetes errados achados na conferência à mão de 01/01/2027 (id na ESPN:verbete): o Tigre argentino não é o Tigres do México,
// o Paraná Clube (1989) não é o Pinheiros que o formou e a Decisão Goiana (Goiana) estava com a cidade de Bonito
const RECUSADOS = new Set(["7767:Q849823", "3453:Q1274277", "18425:Q2714209", "132492:Q10372660"]);
function confere(x, e) {
  if (!e || RECUSADOS.has(`${x.id}:${e.id}`)) return 0;
  if (/^(campeonato|copa|ta[cç]a|liga|torneio) /i.test(rotulo(e))) return 0; // "Rondoniense" não é o Campeonato Rondoniense
  const tipos = vals(e, "P31").map(qid);
  const desc = semAc(e.descriptions?.pt?.value || e.descriptions?.es?.value || e.descriptions?.en?.value || "").toLowerCase();
  const eClube = tipos.some((t) => CLUBE.has(t)) || /futebol|football|futbol|soccer/.test(desc);
  if (!eClube || /feminin|women|femenin|sub-?\d|u-?\d\d|basquete|volei|futsal|torcida/.test(desc + " " + semAc(rotulo(e)).toLowerCase())) return 0;
  // verbete de uma temporada do clube ("2025–26 VfL Osnabrück season") não é o clube
  if (/\b(18|19|20)\d\d\s*[–-]\s*\d{2,4}\b|\bseason\b|\btemporada\b/i.test(rotulo(e)) || tipos.includes("Q27020041")) return 0;
  // nem o estádio do clube ("Tottenham Hotspur Stadium")
  if (/\b(stadium|estádio|estadio|stadion|stade|arena|ground|park)\b/i.test(rotulo(e) + " " + desc) && !tipos.some((t) => CLUBE.has(t))) return 0;
  if (tipos.some((t) => ["Q483110", "Q1076486", "Q2310214"].includes(t))) return 0;
  // nem o time reserva ("Bilbao Athletic", o B do Athletic)
  if (/\b(reserve|reserva|filial|segundo equipo|b team)\b/i.test(desc)) return 0;
  const pais = vals(e, "P17").map(qid);
  if (x.br && pais.length && !pais.includes("Q155")) return 0;
  if (!x.br && pais.length && !pais.some((p) => PAISES[p])) return 0;
  if (x.paisLiga && !pais.some((p) => x.paisLiga.includes(p))) return 0;
  const tx = tokens(x.nome.replace(UFS, "")), uf = UFS.exec(x.nome)?.[1];
  if (!tx.length) return 0;
  let melhor = 0;
  // o nome oficial (rótulo) vale mais que um apelido: "América de Joinville" (apelido) não é o "Joinville"
  nomesDe(e).forEach((n, k) => {
    const tn = new Set(tokens(n));
    const comum = tx.filter((w) => tn.has(w) || [...tn].some((v) => v.length > 3 && (v.startsWith(w) || w.startsWith(v)))).length;
    melhor = Math.max(melhor, comum / tx.length - (k === 0 ? 0 : 0.25));
  });
  if (melhor < 0.5) return 0;
  // a sigla do estado no nome da ESPN ("Porta BA", "Primavera MG") precisa bater com a descrição ou o nome
  const outroUf = uf && Object.entries(UF_NOME).some(([k, re]) => k !== uf && new RegExp(`\\b(${re})`, "i").test(semAc(e.descriptions?.pt?.value || "")));
  if (outroUf) return 0;
  if (uf && !new RegExp(`\\b${uf}\\b|${UF_NOME[uf] || "@@"}`, "i").test(semAc(e.descriptions?.pt?.value || "") + " " + nomesDe(e).join(" "))) melhor -= 0.3;
  return melhor + (e.sitelinks?.ptwiki ? 0.1 : 0) + (vals(e, "P154").length ? 0.05 : 0);
}
const UF_NOME = { AC: "Acre", AL: "Alagoas", AP: "Amap", AM: "Amazon", BA: "Bahia|baian", CE: "Cear", DF: "Distrito Federal|Bras[ií]lia", ES: "Esp[ií]rito Santo|capixaba", GO: "Goi", MA: "Maranh", MT: "Mato Grosso(?! do Sul)", MS: "Mato Grosso do Sul|sul-mato", MG: "Minas|mineir", PA: "Par[áa]\\b|paraense", PB: "Para[ií]ba", PR: "Paran[áa]|paranaense", PE: "Pernambuc", PI: "Piau", RJ: "Rio de Janeiro|fluminense|carioca", RN: "Rio Grande do Norte|potiguar", RS: "Rio Grande do Sul|ga[úu]ch", RO: "Rond[ôo]nia", RR: "Roraima", SC: "Santa Catarina|catarinense", SP: "S[ãa]o Paulo|paulista", SE: "Sergipe", TO: "Tocantins" };
async function achaItem(x) {
  const base = x.nome.replace(/\s*U20$/i, "").trim(), semUf = base.replace(UFS, "").replace(/[()]/g, "").trim();
  const variantes = [...new Set([base, semUf, x.br ? `${semUf} futebol clube` : `${semUf} club`, x.br ? `${semUf} esporte clube` : null].filter(Boolean))];
  const cand = new Set();
  for (const q of variantes) {
    for (const lang of x.br ? ["pt"] : MUNDO ? ["en", "es", "pt"] : ["es", "pt"]) {
      const s = await pede(`https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(q)}&language=${lang}&uselang=${lang}&type=item&limit=8&format=json`);
      for (const r of s.search || []) cand.add(r.id);
    }
    if (cand.size >= 3) break;
  }
  // pela Wikipédia (pega "SE Gama" -> "Sociedade Esportiva do Gama")
  const wiki = x.br ? "pt" : MUNDO ? "en" : "es";
  const s = await pede(`https://${wiki}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(semUf + (x.br ? " clube de futebol " + (UF_NOME[UFS.exec(base)?.[1]]?.split("|")[0] || "") : MUNDO ? " football club" : " club de fútbol"))}&srlimit=5&format=json`);
  const titulos = (s.query?.search || []).map((r) => r.title);
  if (titulos.length) {
    const pp = await pede(`https://${wiki}.wikipedia.org/w/api.php?action=query&prop=pageprops&ppprop=wikibase_item&titles=${encodeURIComponent(titulos.join("|"))}&format=json`);
    for (const p of Object.values(pp.query?.pages || {})) if (p.pageprops?.wikibase_item) cand.add(p.pageprops.wikibase_item);
  }
  const es = await entidades([...cand]);
  let best = null, nota = 0;
  for (const e of es) { const n = confere(x, e); if (n > nota) { nota = n; best = e; } }
  return nota >= 0.6 ? best : null;
}

/* ---------- Commons ---------- */
async function arquivo(nome, largura) {
  const r = await pede(`https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent("File:" + nome)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=${largura}&format=json`);
  const ii = Object.values(r.query?.pages || {})[0]?.imageinfo?.[0];
  if (!ii) return null;
  const m = ii.extmetadata || {}, lic = (m.LicenseShortName?.value || "").trim();
  return { url: ii.thumburl || ii.url, livre: LIVRE.test(lic), licenca: lic, autor: String(m.Artist?.value || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 80), pagina: ii.descriptionurl };
}
async function cores(buf) {
  const { data, info } = await sharp(buf).resize(48, 48, { fit: "inside" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const caixas = new Map();
  for (let i = 0; i < data.length; i += info.channels) {
    const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
    if (a < 200) continue;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mn > 225) continue; // branco
    const k = `${r >> 5},${g >> 5},${b >> 5}`;
    const c = caixas.get(k) || { n: 0, r: 0, g: 0, b: 0, sat: mx - mn };
    c.n++; c.r += r; c.g += g; c.b += b; caixas.set(k, c);
  }
  const hex = (c) => "#" + [c.r / c.n, c.g / c.n, c.b / c.n].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  const lista = [...caixas.values()].sort((a, b) => b.n - a.n);
  const out = [];
  for (const c of lista) {
    const h = hex(c);
    if (out.every((o) => dist(o, h) > 90)) out.push(h);
    if (out.length === 2) break;
  }
  return out;
}
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const dist = (a, b) => { const [x, y] = [rgb(a), rgb(b)]; return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };

/* ---------- maior goleada (Wikipédia) ---------- */
const limpa = (s) => s.replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, "").replace(/\{\{[^{}]*\}\}/g, "").replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, "$1").replace(/'{2,}/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
export function goleada(texto, nomes) {
  const linhas = texto.split("\n");
  const toks = new Set(nomes.flatMap(tokens));
  const eNosso = (s) => tokens(s).some((w) => toks.has(w));
  for (let i = 0; i < linhas.length; i++) {
    if (!/maior(es)? goleada(s)?( aplicada| imposta| conseguida| a favor)?|mayor goleada (conseguida|a favor|lograda)|maior vit[óo]ria/i.test(linhas[i])) continue;
    if (/sofrida|recibida|em contra|en contra|derrota/i.test(linhas[i])) continue;
    for (const ln of linhas.slice(i, i + 4)) {
      if (/sofrida|recibida|derrota/i.test(ln)) break;
      const t = limpa(ln).replace(/^[*#:\s]+/, "");
      const m = /([A-ZÀ-Úa-zà-ú0-9 .'´-]{2,60}?)\s+(\d{1,2})\s*[–—x×-]\s*(\d{1,2})\s+([A-ZÀ-Úa-zà-ú0-9 .'´-]{2,60}?)(?=[\s(,.;]|$)/.exec(t.replace(/^.*?:\s*/, ""));
      if (!m) continue;
      let [, a, g1, g2, b] = m; a = a.trim(); b = b.trim(); g1 = +g1; g2 = +g2;
      let gp, gc, adv;
      if (eNosso(a) && !eNosso(b)) { gp = g1; gc = g2; adv = b; } else if (eNosso(b) && !eNosso(a)) { gp = g2; gc = g1; adv = a; } else continue;
      if (gp <= gc || gp - gc < 3 || gp > 40) continue;
      const ano = /\b(18[89]\d|19\d\d|20[0-2]\d)\b/.exec(t)?.[1];
      return [gp, gc, adv.replace(/^(o|a|el|la|contra)\s+/i, "").slice(0, 40), ano ? +ano : null];
    }
  }
  return null;
}

/* ---------- um clube ---------- */
async function salvaImg(url, pasta, nome, opts) {
  const buf = await pede(url, "bin");
  let s = sharp(buf, { density: 200 });
  s = opts.escudo ? s.resize(256, 256, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 88, alphaQuality: 90 }) : s.resize(1280, 720, { fit: "cover", position: "attention" }).webp({ quality: 68 });
  const out = await s.toBuffer();
  const h = crypto.createHash("sha1").update(out).digest("hex").slice(0, 6);
  const arq = `${nome}-${h}.webp`;
  fs.writeFileSync(path.join(pasta, arq), out);
  return { arq, buf };
}
async function processa(x) {
  const e = await achaItem(x);
  if (!e) return null;
  const nomeOficial = rotulo(e);
  const id = { qid: e.id, nome: x.nome, oficial: nomeOficial, espn: /^\d+$/.test(x.id) ? x.id : null, br: x.br, comps: [...x.comps] };
  const p = vals(e, "P17").map(qid).find((q) => PAISES[q]); if (p) id.pais = PAISES[p];
  const f = vals(e, "P571")[0]?.time; if (f) id.fundado = +f.slice(1, 5) || undefined;
  const ap = vals(e, "P1449").find((v) => v.language === "pt" || v.language === "es"); if (ap) id.apelido = ap.text;
  const [cidQ] = [...vals(e, "P159"), ...vals(e, "P131")].map(qid).filter(Boolean);
  const [estQ] = vals(e, "P115").map(qid);
  const corQ = vals(e, "P6364").map(qid).filter(Boolean);
  const rel = await entidades([cidQ, estQ, ...corQ].filter(Boolean));
  const cid = rel.find((r) => r.id === cidQ), est = rel.find((r) => r.id === estQ);
  if (cid) {
    id.cidade = rotulo(cid);
    // sede registrada no centro de treinamento ("Centre d'entraînement Henri-Guérin"): vale a cidade onde ele fica
    if (/centr|training|treinamento|entra[iî]nement|ciudad deportiva|campus/i.test(id.cidade)) { const [acima] = await entidades(vals(cid, "P131").map(qid).filter(Boolean).slice(0, 1)); if (acima) id.cidade = rotulo(acima); }
    const [ufQ] = vals(cid, "P131").map(qid);
    if (ufQ && x.br) { const [uf] = await entidades([ufQ]); const sigla = Object.entries(UF_NOME).find(([, re]) => new RegExp(`^(${re})`, "i").test(semAc(rotulo(uf))))?.[0]; if (sigla) id.uf = sigla; }
  }
  const ufNome = UFS.exec(x.nome.replace(/\s*U20$/i, ""))?.[1];
  if (ufNome && id.uf && id.uf !== ufNome) return null; // "Sampaio Correa RJ" não é o Sampaio Corrêa do Maranhão
  if (est) id.estadio = rotulo(est);
  id.cores = corQ.map((q) => vals(ents.get(q), "P465")[0]).filter((h) => /^[0-9a-f]{6}$/i.test(h || "")).map((h) => "#" + h.toLowerCase());
  // escudo: o da ESPN (já usado no site); sem ele, o do Commons guardado aqui
  const logo = vals(e, "P154")[0];
  let bufEscudo = null;
  if (x.logo && /espncdn/.test(x.logo)) { try { bufEscudo = await pede(x.logo, "bin"); } catch { /* sem escudo da ESPN */ } }
  if (logo && !MUNDO && !(x.logo && /espncdn/.test(x.logo))) {
    const a = await arquivo(logo, 250);
    if (a?.livre) { const s = await salvaImg(a.url, P_ESC, slug(x.nome), { escudo: true }); id.escudo = `img/escudos/${s.arq}`; bufEscudo = s.buf; }
  }
  if (id.cores.length < 2 && bufEscudo) { try { const c = await cores(bufEscudo); id.cores = [...new Set([...id.cores, ...c])].slice(0, 2); } catch { /* escudo em formato estranho */ } }
  // foto da cidade
  const fotoCid = cid && vals(cid, "P18")[0];
  if (fotoCid && !MUNDO) {
    const a = await arquivo(fotoCid, 1280);
    if (a?.livre) { const s = await salvaImg(a.url, P_CID, slug(id.cidade), {}); id.cidadeFoto = { src: `img/livres/cidades/${s.arq}`, autor: a.autor, licenca: a.licenca, pagina: a.pagina }; }
  }
  // maior goleada
  for (const w of x.br ? ["ptwiki"] : ["eswiki", "ptwiki"]) {
    const t = e.sitelinks?.[w]?.title;
    if (!t) continue;
    const r = await pede(`https://${w.slice(0, 2)}.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(t)}&prop=wikitext&format=json&formatversion=2`);
    const g = goleada(r.parse?.wikitext || "", [x.nome, nomeOficial, ...nomesDe(e)]);
    if (g) { id.goleada = [...g, `https://${w.slice(0, 2)}.wikipedia.org/wiki/${encodeURIComponent(t.replace(/ /g, "_"))}`]; break; }
  }
  return id;
}

/* ---------- laço ---------- */
const grava = () => {
  const txt = `/* Entre Linhas · autor: Alan Evangelista De Souza Martins · A.E.S.M — identidade visual dos clubes fora das Séries A e B feitas à mão
   (Wikidata, Wikipédia e Wikimedia Commons; fotos das cidades só com licença livre, com autor e licença).
   Gerado por: node scripts/identidades.mjs (não edite à mão: rode de novo). */
window.${MUNDO ? "IDENTIDADES_MUNDO" : "IDENTIDADES"} = /*JSON*/${JSON.stringify(antigo)}/*FIM*/;\n`;
  fs.writeFileSync(SAIDA + ".tmp", txt); fs.renameSync(SAIDA + ".tmp", SAIDA);
};
let ok = 0, n = 0;
for (const x of fila) {
  n++;
  try {
    const id = await processa(x);
    // o mesmo verbete do Wikidata não serve a dois clubes (o Al-Diriyah caía no verbete do Al-Hilal)
    if (id && Object.entries(antigo.clubes).some(([k, v]) => k !== x.id && v.qid === id.qid)) { antigo.sem[x.id] = Date.now(); console.log(`[${n}/${fila.length}] -- ${x.nome}: o verbete ${id.qid} já é de outro clube`); continue; }
    // a foto da cidade escolhida pelo dono (scripts/fotos-cidades-ligas.mjs) continua quando o verbete é o mesmo
    const velho = antigo.clubes[x.id];
    if (id && !id.cidadeFoto && velho?.cidadeFoto && velho.qid === id.qid) id.cidadeFoto = velho.cidadeFoto;
    if (id) { antigo.clubes[x.id] = id; delete antigo.sem[x.id]; ok++; console.log(`[${n}/${fila.length}] ok ${x.nome} -> ${id.oficial}${id.cidadeFoto ? " · cidade" : ""}${id.goleada ? ` · goleada ${id.goleada[0]}x${id.goleada[1]}` : ""}`); }
    else { antigo.sem[x.id] = Date.now(); if (antigo.clubes[x.id]?.qid) delete antigo.clubes[x.id]; /* a ficha mínima (sem verbete) guarda a foto da cidade */ console.log(`[${n}/${fila.length}] -- ${x.nome}: não achei no Wikidata`); }
  } catch (err) { console.log(`[${n}/${fila.length}] !! ${x.nome}: ${err.message}`); }
  if (n % 5 === 0) grava();
}
grava();
console.log(`pronto: ${ok} de ${fila.length}`);
