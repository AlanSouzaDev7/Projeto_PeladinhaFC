/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura e1a2ba621c · Entre Linhas */
/* ==========================================================================
   Entre Linhas — SUGESTÕES de foto da cidade para os clubes das ligas de fora. SÓ SUGERE: não baixa, não publica nada.
   1) o clube no Wikidata, pela busca com trava (tem de ser clube de futebol, Q476028, do país da liga);
   2) a cidade dele: sede (P159); sem sede, a cidade do estádio (P115 -> P131);
   3) fotos: a imagem da cidade no Wikidata (P18, escolhida pela comunidade), a faixa panorâmica do Wikivoyage (P948) e
      até 2 do Wikimedia Commons ("<cidade> skyline"), só deitadas, com 1.600 px ou mais e licença livre (CC0, domínio
      público, CC BY, CC BY-SA). Autor, licença e página ficam guardados para o crédito.
   Saída para o dono decidir: docs/privado/imagens/cidades-ligas.html e .json (fora do Git).
   Uso: node scripts/cidades-ligas.mjs [liga ...] [--refaz id,id]   (padrão: as primeiras divisões)
   Cidade errada no Wikidata (CT, livro, outra cidade): CIDADE_FIXA dá a cidade certa, conferida à mão.
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SAIDA = path.join(RAIZ, "docs", "privado", "imagens");
const UA = "EntreLinhasCidades/1.0 (fotos livres de cidades para um site de futebol)";
const PAIS = { "premier-league": "Q145", laliga: "Q29", "serie-a-italia": "Q38", bundesliga: "Q183", "ligue-1": "Q142", "liga-portugal": "Q45", "saudi-pro-league": "Q851", mls: "Q30", "liga-argentina": "Q414",
  championship: "Q145", "laliga-2": "Q29", "serie-b-italia": "Q38", "bundesliga-2": "Q183", "ligue-2": "Q142", "usl-championship": "Q30", "primera-nacional": "Q414" };
const OUTRO_PAIS = { "Q142": ["Q235"], "Q30": ["Q16"] }; // Monaco joga a Ligue 1; clubes do Canadá jogam a MLS
// --galeria: só monta a página com o que já foi achado (não procura nada)
const SO_GALERIA = process.argv.includes("--galeria");
// --so-cidade: só as fotos escolhidas pela comunidade (imagem da cidade no Wikidata e faixa do Wikivoyage), sem a busca extra no Commons
const SO_CIDADE = process.argv.includes("--so-cidade");
const REFAZ = process.argv.includes("--refaz") ? process.argv[process.argv.indexOf("--refaz") + 1].split(",") : [];
const ARGS = process.argv.slice(2).filter((a, i, l) => !a.startsWith("--") && l[i - 1] !== "--refaz");
// id ESPN -> cidade certa (nome em inglês, para achar no Wikidata), conferida em 21/12/2026
export const CIDADE_FIXA = {
  "112": "Rome",
  "166": "Lille",
  "167": "Lyon",
  "3751": "Elche",
  "169": "Rennes",
  "176": "Marseille",
  "18": "Buenos Aires",
  "11989": "Santiago del Estero",
  "17702": "Buenos Aires",
  "7767": "Tigre Partido",
  "21964": "Ar Rass",
  "22028": "Ar Rass",
  "93": "Bilbao",
  "362": "Birmingham",
  "393": "Nottingham",
  "2925": "Cagliari",
  "273": "Lorient",
  "10060": "Buenos Aires",
  "4": "Córdoba, Argentina",
  "7764": "Vicente López Partido",
  "10158": "Junín, Buenos Aires",
  "19685": "Río Cuarto",
  "21833": "Abha",
  "131746": "Diriyah",
  "21446": "Harmah",
  "18459": "Buraidah",
  "165": "Nantes",
  "6994": "Grenoble",
  "274": "Montpellier",
  "11884": "Saint-Ouen-sur-Seine",
  "22164": "Pawtucket, Rhode Island",
  "131579": "Brooklyn",
  "10162": "Temperley",
  "11978": "Maipú, Mendoza",
  "10743": "Salta",
  "21799": "San Carlos de Bolívar",
  "17352": "Caseros, Buenos Aires",
  "9747": "Rafaela",
  "17814": "San Miguel de Tucumán",
  "10157": "Dock Sud",
  "9786": "Buenos Aires",
  "10374": "Paraná, Entre Ríos",
  "11993": "Salta",
  "10145": "San Isidro, Buenos Aires",
  "18284": "Santiago del Estero",
  "3842": "Cádiz",
  "10163": "Ezeiza Partido",
};
const LIGAS = SO_GALERIA ? [] : ARGS.length ? ARGS : ["premier-league", "laliga", "serie-a-italia", "bundesliga", "ligue-1", "liga-portugal", "saudi-pro-league", "mls", "liga-argentina"];
const LIC_OK = /^(cc0|public domain|pd|cc by(-sa)? \d|cc by(-sa)?$|cc-by(-sa)?-\d)/i, LIC_NAO = /nc|nd|fair use|non-free/i;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function pede(url) {
  for (let i = 0; i < 6; i++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(40000) });
      if (r.status === 429 || r.status >= 500) { await espera(4000 * 2 ** i); continue; }
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      if (j.error?.code?.includes("too-busy") || j.error?.code === "maxlag") { await espera(5000 * (i + 1)); continue; }
      return j;
    } catch (e) { if (i === 5) throw e; await espera(3000 * (i + 1)); }
  }
  throw new Error("sem resposta");
}
const WD = "https://www.wikidata.org/w/api.php?format=json&origin=*&", CM = "https://commons.wikimedia.org/w/api.php?format=json&origin=*&";
const tira = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 120);
const ent = async (ids) => (await pede(`${WD}action=wbgetentities&ids=${ids.join("|")}&props=labels|claims|sitelinks&languages=pt|en`)).entities;
const rot = (e) => e?.labels?.pt?.value || e?.labels?.en?.value || "";
const val = (e, p) => (e?.claims?.[p] || []).filter((c) => c.rank !== "deprecated").map((c) => c.mainsnak?.datavalue?.value).filter(Boolean);

async function achaClube(nome, pais) {
  const paises = [pais, ...(OUTRO_PAIS[pais] || [])];
  for (const q of [nome, nome.replace(/\b(FC|CF|SC|AC|AS|CD|SV|FK)\b/g, "").trim()]) {
    for (const p of paises) {
      const r = await pede(`${WD}action=query&list=search&srlimit=3&srsearch=${encodeURIComponent(`${q} haswbstatement:P31=Q476028 haswbstatement:P17=${p}`)}`);
      const id = r.query?.search?.[0]?.title;
      if (id) return id;
    }
  }
  return null;
}
async function foto(arquivo, origem) {
  const r = await pede(`${CM}action=query&prop=imageinfo&iiprop=url|size|extmetadata|mime&iiurlwidth=900&titles=${encodeURIComponent(`File:${arquivo}`)}`);
  const ii = Object.values(r.query?.pages || {})[0]?.imageinfo?.[0];
  if (!ii || !/jpeg|png|webp/.test(ii.mime)) return null;
  const m = ii.extmetadata || {}, lic = tira(m.LicenseShortName?.value);
  return { origem, arquivo, larg: ii.width, alt: ii.height, mini: ii.thumburl, pagina: ii.descriptionurl, licenca: lic, autor: tira(m.Artist?.value) || "autor no Commons",
    livre: LIC_OK.test(lic) && !LIC_NAO.test(lic), deitada: ii.width >= 1.25 * ii.height, grande: ii.width >= 1600 };
}
async function achaCidade(nome) {
  const r = await pede(`${WD}action=wbsearchentities&type=item&language=en&limit=1&search=${encodeURIComponent(nome)}`);
  return r.search?.[0]?.id || null;
}
async function doCommons(cidade, pais, mais = false) {
  const out = [];
  for (const q of mais ? ["skyline", "panorama", "aerial view", "city centre"] : ["skyline"]) {
  const r = await pede(`${CM}action=query&list=search&srnamespace=6&srlimit=12&srsearch=${encodeURIComponent(`${cidade} ${q} filetype:bitmap`)}`);
  for (const s of r.query?.search || []) {
    if (out.length >= (mais ? 4 : 2)) break;
    if (out.some((f) => f.arquivo === s.title.replace(/^File:/, ""))) continue;
    const nome = s.title.replace(/^File:/, "");
    if (!cidade || !nome.toLowerCase().includes(cidade.toLowerCase().split(/[ ,]/)[0])) continue; // a cidade tem de estar no nome do arquivo (sem nome, nada de busca extra)
    const f = await foto(nome, "Commons: busca");
    if (f?.livre && f.deitada && f.grande) out.push(f);
  }
  }
  return out;
}

const res = fs.existsSync(path.join(SAIDA, "cidades-ligas.json")) ? JSON.parse(fs.readFileSync(path.join(SAIDA, "cidades-ligas.json"), "utf8")) : {};
const porCidade = {};
for (const liga of LIGAS) {
  const D = JSON.parse(fs.readFileSync(path.join(RAIZ, "dados", "ligas", `${liga}.json`), "utf8"));
  for (const t of D.geral) {
    if (res[t.id] && !REFAZ.includes(String(t.id))) { console.log("já feito", t.nome); continue; }
    const o = { id: t.id, liga, nome: t.nome, logo: t.logo, clubeWd: null, cidade: null, cidadeWd: null, fotos: [], aviso: null };
    try {
      o.clubeWd = await achaClube(t.nome, PAIS[liga]);
      const fixa = CIDADE_FIXA[t.id];
      if (!o.clubeWd && !fixa) throw new Error("clube não achado no Wikidata");
      const C = o.clubeWd ? (await ent([o.clubeWd]))[o.clubeWd] : null;
      o.clubeNome = rot(C);
      let cid = fixa ? await achaCidade(fixa) : val(C, "P159")[0]?.id;
      if (fixa) o.cidadeFixa = fixa;
      if (!cid && C) { const est = val(C, "P115")[0]?.id; if (est) cid = val((await ent([est]))[est], "P131")[0]?.id; o.aviso = "cidade pelo estádio (o clube não tem sede no Wikidata)"; }
      if (!cid) throw new Error("sem cidade no Wikidata");
      o.cidadeWd = cid;
      const chave = cid + (fixa ? ":mais" : "");
      if (!porCidade[chave]) {
        const E = (await ent([cid]))[cid], fotos = [];
        for (const [p, nomeP] of [["P18", "Wikidata: imagem da cidade"], ["P948", "Wikivoyage: faixa panorâmica"]]) for (const a of val(E, p).slice(0, 1)) { const f = await foto(a, nomeP); if (f?.livre) fotos.push(f); }
        const en = E?.labels?.en?.value || rot(E);
        porCidade[chave] = { nome: rot(E), fotos: [...fotos, ...(SO_CIDADE ? [] : await doCommons(en, PAIS[liga], !!fixa))] };
        await espera(600);
      }
      o.cidade = porCidade[chave].nome || (fixa ? fixa.split(",")[0] : "");
      o.fotos = porCidade[chave].fotos;
    } catch (e) { o.aviso = String(e.message || e); }
    res[t.id] = o;
    console.log(`${liga} · ${t.nome} → ${o.cidade || "?"} (${o.fotos.length} fotos)${o.aviso ? ` · ${o.aviso}` : ""}`);
    fs.mkdirSync(SAIDA, { recursive: true });
    fs.writeFileSync(path.join(SAIDA, "cidades-ligas.json"), JSON.stringify(res, null, 1));
  }
}

/* ---------- galeria para o dono ---------- */
const e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const NOME = { "premier-league": "Premier League", laliga: "LaLiga", "serie-a-italia": "Serie A (Itália)", bundesliga: "Bundesliga", "ligue-1": "Ligue 1", "liga-portugal": "Liga Portugal", "saudi-pro-league": "Saudi Pro League", mls: "MLS", "liga-argentina": "Liga Profesional (Argentina)",
  championship: "Championship", "laliga-2": "LaLiga 2", "serie-b-italia": "Serie B (Itália)", "bundesliga-2": "2. Bundesliga", "ligue-2": "Ligue 2", "usl-championship": "USL Championship", "primera-nacional": "Primera Nacional (Argentina)" };
const blocos = Object.keys(NOME).map((l) => [l, Object.values(res).filter((o) => o.liga === l)]).filter(([, l]) => l.length);
const ficha = (o) => `<section class="c"><header><img src="${e(o.logo)}" width="40" height="40" alt=""><div><b>${e(o.nome)}</b><small>${e(o.cidade || "cidade não achada")}${o.clubeWd ? ` · <a href="https://www.wikidata.org/wiki/${e(o.clubeWd)}">clube no Wikidata</a>` : ""}${o.cidadeWd ? ` · <a href="https://www.wikidata.org/wiki/${e(o.cidadeWd)}">cidade</a>` : ""}${o.aviso ? ` · <em>${e(o.aviso)}</em>` : ""}</small></div></header>
  <div class="f">${o.fotos.map((f, i) => `<figure><img loading="lazy" src="${e(f.mini)}" alt=""><figcaption><b>${i + 1}. ${e(f.origem)}</b> · ${f.larg}×${f.alt}${f.deitada ? "" : " · <em>em pé</em>"}${f.grande ? "" : " · <em>pequena</em>"}<br>${e(f.autor)} · ${e(f.licenca)} · <a href="${e(f.pagina)}">página</a></figcaption></figure>`).join("") || "<p>Nenhuma foto livre encontrada: o clube fica com a cena desenhada.</p>"}</div></section>`;
fs.writeFileSync(path.join(SAIDA, "cidades-ligas.html"), `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fotos das cidades — ligas de fora</title>
<style>body{font:15px system-ui,sans-serif;margin:0 auto;max-width:1200px;padding:20px;background:#111;color:#eee}a{color:#8cf}h2{margin:34px 0 10px;border-bottom:1px solid #333;padding-bottom:6px}
.c{background:#1b1b1f;border-radius:12px;padding:12px;margin:10px 0}header{display:flex;gap:10px;align-items:center}header small{display:block;color:#aaa}em{color:#fb6}
.f{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px;margin-top:10px}figure{margin:0}figure img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:8px}figcaption{font-size:12.5px;color:#bbb;margin-top:4px}</style>
<h1>Fotos das cidades: ligas de fora</h1><p>Sugestões, nada foi baixado nem publicado. Para cada clube, diga o número da foto escolhida, ou "nenhuma" para ficar com a cena desenhada. Todas têm licença livre e o crédito vai na faixa do clube, como no Brasileirão.
Confira também a cidade: ela vem da sede do clube no Wikidata.</p>
${blocos.map(([l, os]) => `<h2>${e(NOME[l])} <small>${os.length} clubes</small></h2>${os.map(ficha).join("")}`).join("")}</html>`);
console.log(`\n${Object.keys(res).length} clubes · galeria em docs/privado/imagens/cidades-ligas.html`);
