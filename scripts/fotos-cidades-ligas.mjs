/* © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* ==========================================================================
   Entre Linhas — baixa a foto da cidade ESCOLHIDA PELO DONO para cada clube das ligas de fora
   Entrada: as sugestões (docs/privado/imagens/cidades-ligas.json, de scripts/cidades-ligas.mjs) e as escolhas do dono
   (docs/privado/imagens/escolhas-ligas.json: { "<id ESPN>": número da foto, começando em 1, ou "nenhuma" }).
   Regra aprovada pelo dono em 21/12/2026: sem escolha registrada, vale a 1ª sugestão; o dono corrige as exceções.
   Só foto com licença livre. Mesmo formato das fotos da Libertadores: 1280x720, webp, em img/livres/cidades/,
   e o crédito (autor, licença, página no Commons) vai em cidadeFoto da ficha do clube (js/identidades-mundo.js).
   Foto já baixada (mesma página no Commons) é reaproveitada, sem baixar de novo.
   Uso: SHARP_PATH=<pasta>/node_modules/sharp node scripts/fotos-cidades-ligas.mjs [--so <id ESPN>]
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const UA = "EntreLinhasIdentidades/1.0 (identidade visual de clubes de futebol; contato via GitHub do projeto)";
const SUG = path.join(RAIZ, "docs", "privado", "imagens", "cidades-ligas.json");
const ESC = path.join(RAIZ, "docs", "privado", "imagens", "escolhas-ligas.json");
const FICHAS = path.join(RAIZ, "js", "identidades-mundo.js");
const P_CID = path.join(RAIZ, "img", "livres", "cidades");
const sharp = require(process.env.SHARP_PATH || "sharp");
const so = process.argv.includes("--so") ? process.argv[process.argv.indexOf("--so") + 1] : null;

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const semAc = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const slug = (s) => semAc(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
// o campo de autor do Commons às vezes traz uma frase inteira: fica só o nome de quem fez a foto
export function limpaAutor(a) {
  let s = String(a || "").replace(/\s+/g, " ").trim();
  const m = s.match(/taken by ([^.]+?)\./i) || s.match(/No machine-readable author provided\. (.+?) assumed/i) || s.match(/original uploader was (.+?) at /i);
  if (m) return m[1].trim();
  if (/\(collage\)/i.test(s)) return `${s.split(/\s/)[0]} (colagem) e outros`;
  s = s.replace(/\s*\([^)]*\)/g, "").replace(/ at (\w+ )?Wikipedia.*$/i, "").trim();
  if (/derivative work|\.(jpe?g|png|tiff?):/i.test(s)) {
    const nomes = s.replace(/File:.*?\.(?:jpe?g|png|tiff?):/gi, "|").split(/derivative work:|\||[^\s:]+\.(?:jpe?g|png|tiff?):/i).map((x) => x.replace(/User:/g, "").trim()).filter(Boolean);
    s = [...new Set(nomes)].join(" e ");
  }
  if (s.length > 60) { const p = s.split(/,\s*/); s = p.length > 2 ? `${p.slice(0, 2).join(", ")} e outros` : s.slice(0, 60).replace(/\s\S*$/, "") + "…"; }
  return s;
}
const leFichas = () => { const t = fs.readFileSync(FICHAS, "utf8"); return { t, j: JSON.parse(t.slice(t.indexOf("/*JSON*/") + 8, t.indexOf("/*FIM*/"))) }; };

async function baixa(url) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(60000) });
      if (r.ok) return Buffer.from(await r.arrayBuffer());
      if (r.status === 404) throw new Error("404");
    } catch (e) { if (e.message === "404") throw e; }
    await espera(4000 * (i + 1));
  }
  throw new Error("sem resposta");
}

const sug = JSON.parse(fs.readFileSync(SUG, "utf8"));
const esc = fs.existsSync(ESC) ? JSON.parse(fs.readFileSync(ESC, "utf8")) : {};
const { t: texto, j: fichas } = leFichas();
// fotos já no site (Libertadores e ligas): página do Commons -> arquivo salvo
const ja = new Map();
for (const f of ["identidades.js", "identidades-mundo.js"]) {
  const t = fs.readFileSync(path.join(RAIZ, "js", f), "utf8");
  for (const m of t.matchAll(/"cidadeFoto":(\{[^}]*\})/g)) { const c = JSON.parse(m[1]); if (fs.existsSync(path.join(RAIZ, c.src))) ja.set(c.pagina, c); }
}
// a cidade da sugestão tem que ser a da ficha do clube (San Lorenzo é de Buenos Aires, não de Catamarca) e não um centro de treinamento
const toks = (s) => semAc(s).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !["commune", "comuna", "city", "cidade", "ciudad"].includes(w));
// cidade conferida à mão nas identidades (js/clubes-*.js): vale mais que a do Wikidata, que às vezes traz o CT ou o estádio
const CONFERIDA = (() => {
  const ids = JSON.parse(fs.readFileSync(path.join(RAIZ, "dados", "ligas", "clubes.json"), "utf8")).ids, porSid = {}, out = {};
  for (const f of fs.readdirSync(path.join(RAIZ, "js")).filter((n) => /^clubes-[a-z-]+\.js$/.test(n))) {
    const t = fs.readFileSync(path.join(RAIZ, "js", f), "utf8");
    for (const m of t.matchAll(/^\s+\[(?:"[a-z0-9]+", )?"([a-z0-9-]+)", "[^"]*", "[A-Z0-9]{3}", "[^"]*", "([^"]+)", \d{4},/gm)) porSid[m[1]] = m[2];
  }
  for (const [espn, sid] of Object.entries(ids)) if (porSid[sid]) out[espn] = porSid[sid];
  return out;
})();
const nomeDe = (x) => x.cidadeFixa || x.cidade || "";
const naoCidade = (s) => /entra[iî]nement|training|centro de treino|ciudad deportiva|\b(parc|park|parque|stade|stadium|estadio|estádio|arena)\b/i.test(s);
const casa = (a, b) => toks(a).some((w) => toks(b).includes(w));
const cidadeOk = (x, ficha) => !naoCidade(x.cidade || "") && (CONFERIDA[x.id] && (casa(x.cidade || "", CONFERIDA[x.id]) || casa(x.cidadeFixa || "", CONFERIDA[x.id])) || (!x.cidadeFixa || !CONFERIDA[x.id]) && (!/entra[iî]nement|training|centro de treino|ciudad deportiva/i.test(x.cidade || "") && (!ficha.cidade || !x.cidade || toks(x.cidade).some((w) => toks(ficha.cidade).includes(w)))));
// recusadas na conferência (21/12/2026), por id ESPN
const RECUSA = {
  "112": "Lazio: a sugestão é de Formello, onde fica o CT; o clube é de Roma",
  "17702": "Deportivo Riestra: a cidade no Wikidata é um livro e a foto é de Kuala Lumpur",
  "7767": "Tigre: não dá para garantir que a foto é de Victoria",
  "21964": "Al-Hazem: foto de satélite, não da cidade",
  "22028": "Al-Kholood: foto de satélite, não da cidade",
};
// fotos recusadas uma a uma ("<id ESPN>:<número da sugestão>"): o clube passa para a seguinte
const RECUSA_FOTO = {
  "189:2": "New England Revolution: torcida no estádio, não a cidade",
  "9723:2": "Portland Timbers: close de rosas, não a cidade",
  "18:1": "San Lorenzo: foto de satélite",
  "4:1": "Belgrano (Córdoba): colagem com placa de texto",
  "336:1": "Stoke City: colagem com placa de texto",
  "273:2": "Lorient: estrutura de ferro, não a cidade",
  "274:1": "Montpellier: colagem com close de estátua",
  "352:2": "Wrexham: foto de um cavalo",
  "374:2": "Derby County: fachada com placa",
  "381:2": "Norwich City: rua com pessoas de perto",
  "3243:1": "Reims: colagem com estádio",
  "4050:2": "Cremonese: close de detalhe de pedra",
  "7732:1": "Dunkerque: colagem com placa de memorial",
  "7845:2": "San Martín (San Juan): interior com pessoas",
  "9786:1": "All Boys: foto de satélite",
  "10060:1": "Barracas Central: foto de satélite",
  "11989:2": "Central Córdoba: close de escultura",
  "11990:2": "Mitre (Santiago del Estero): close de escultura",
  "17702:1": "Deportivo Riestra: foto de satélite",
  "17832:1": "Louisville City FC: colagem com corrida de cavalos",
  "18284:2": "Güemes: close de escultura",
  "19145:1": "Racing (Córdoba): colagem com placa de texto",
  "18459:1": "Al-Taawoun: campo vazio, não a cidade",
  "21833:2": "Abha: praça em baixa qualidade",
  "21964:1": "Al-Hazem: foto de satélite",
  "22028:1": "Al-Kholood: foto de satélite",
  "18:2": "San Lorenzo: troncos de árvore",
  "9786:2": "All Boys: troncos de árvore",
  "10060:2": "Barracas Central: troncos de árvore",
  "17702:2": "Deportivo Riestra: troncos de árvore",
  "274:2": "Montpellier: fachada de perto",
  "336:2": "Stoke City: eclusa de canal, não a cidade",
  "18:3": "San Lorenzo: telhados com árvores secas",
  "10060:3": "Barracas Central: telhados com árvores secas",
  "17702:3": "Deportivo Riestra: telhados com árvores secas",
  "18:1": "San Lorenzo: a busca caiu na província de Buenos Aires, não na capital",
  "18:4": "San Lorenzo: a busca caiu na província de Buenos Aires, não na capital",
  "18:5": "San Lorenzo: a busca caiu na província de Buenos Aires, não na capital",
  "18:6": "San Lorenzo: a busca caiu na província de Buenos Aires, não na capital",
  "10060:1": "Barracas Central: a busca caiu na província de Buenos Aires, não na capital",
  "10060:4": "Barracas Central: a busca caiu na província de Buenos Aires, não na capital",
  "10060:5": "Barracas Central: a busca caiu na província de Buenos Aires, não na capital",
  "10060:6": "Barracas Central: a busca caiu na província de Buenos Aires, não na capital",
  "17702:1": "Deportivo Riestra: a busca caiu na província de Buenos Aires, não na capital",
  "17702:4": "Deportivo Riestra: a busca caiu na província de Buenos Aires, não na capital",
  "17702:5": "Deportivo Riestra: a busca caiu na província de Buenos Aires, não na capital",
  "17702:6": "Deportivo Riestra: a busca caiu na província de Buenos Aires, não na capital",
};
const MIN_LARG = 960; // menor que isso fica borrada no fundo da cena
let novas = 0, reuso = 0, nenhuma = 0, semFicha = [], erros = [], recusadas = [];
// clube sem sugestão que já tem foto aprovada no site (Libertadores, js/identidades.js): usa a mesma
{
  const t = fs.readFileSync(path.join(RAIZ, "js", "identidades.js"), "utf8"), lib = JSON.parse(t.slice(t.indexOf("/*JSON*/") + 8, t.indexOf("/*FIM*/"))).clubes;
  for (const [id, x] of Object.entries(sug)) {
    const f = fichas.clubes[id], l = lib[id];
    if (!x.fotos?.length && esc[id] !== "nenhuma" && f && l?.cidadeFoto && f.qid === l.qid) { f.cidadeFoto = { ...l.cidadeFoto, autor: limpaAutor(l.cidadeFoto.autor) }; reuso++; console.log(`ok ${x.liga} · ${x.nome} · mesma foto da Libertadores`); }
  }
}
for (const [id, x] of Object.entries(sug)) {
  if (so && id !== so) continue;
  // sem escolha do dono: a 1ª sugestão; se ela for pequena demais, a próxima com licença livre e tamanho bom (aprovado em 21/12/2026)
  const n = esc[id] ?? Math.max(1, (x.fotos || []).findIndex((p, i) => p.livre && p.larg >= MIN_LARG && !RECUSA_FOTO[`${id}:${i + 1}`]) + 1);
  // clube sem ficha do Wikidata (verbete não achado ou recusado): ficha mínima, só com nome, cidade e foto
  const ficha = fichas.clubes[id] || (x.fotos?.length && esc[id] !== "nenhuma" ? (fichas.clubes[id] = { nome: x.nome, espn: id, br: false, comps: [x.liga], cidade: x.cidade }) : null);
  if (n === "nenhuma") { if (ficha) delete ficha.cidadeFoto; nenhuma++; continue; }
  const f = x.fotos?.[n - 1];
  if (!f || !f.livre) continue;
  const algumaBoa = (x.fotos || []).some((p, i) => p.livre && p.larg >= MIN_LARG && !RECUSA_FOTO[`${id}:${i + 1}`]);
  if (!algumaBoa && esc[id] == null && ficha && CONFERIDA[id]) {
    const viz = Object.entries(fichas.clubes).find(([k, v]) => k !== id && v.cidadeFoto && CONFERIDA[k] && semAc(CONFERIDA[k]).toLowerCase() === semAc(CONFERIDA[id]).toLowerCase() && !Object.keys(RECUSA_FOTO).some((r) => r.startsWith(`${k}:`) && fichas.clubes[k].cidadeFoto.pagina === (sug[k]?.fotos?.[Number(r.split(":")[1]) - 1]?.pagina)));
    if (viz) { ficha.cidadeFoto = { ...viz[1].cidadeFoto }; reuso++; console.log(`ok ${x.liga} · ${x.nome} · mesma foto de ${viz[1].nome || viz[0]} (mesma cidade)`); continue; }
  }
  // cidade corrigida à mão (scripts/cidades-ligas.mjs, CIDADE_FIXA): a busca foi refeita e a recusa antiga não vale mais
  if (ficha && esc[id] == null && RECUSA[id] && !x.cidadeFixa) { delete ficha.cidadeFoto; recusadas.push(RECUSA[id]); continue; }
  if (ficha && esc[id] == null && RECUSA_FOTO[`${id}:${n}`]) { delete ficha.cidadeFoto; recusadas.push(RECUSA_FOTO[`${id}:${n}`]); continue; }
  if (ficha && (!x.cidade || !cidadeOk(x, ficha) || f.larg < MIN_LARG)) { delete ficha.cidadeFoto; recusadas.push(`${x.nome} (${f.larg < MIN_LARG ? `foto ${n} com ${f.larg} px` : `cidade ${x.cidade || "vazia"} não confere`})`); continue; }
  if (!ficha) { semFicha.push(x.nome); continue; }
  try {
    if (ficha.cidadeFoto?.pagina === f.pagina && fs.existsSync(path.join(RAIZ, ficha.cidadeFoto.src))) { ficha.cidadeFoto.autor = limpaAutor(f.autor); reuso++; continue; }
    let c = ja.get(f.pagina);
    if (c) reuso++;
    else {
      // o Wikimedia só aceita miniaturas em tamanhos padrão (https://w.wiki/GHai): 1280 px quando a foto tem, senão a de 960 px
      const mini = f.mini.split("?")[0], url = f.larg >= 1280 && /\/960px-/.test(mini) ? mini.replace("/960px-", "/1280px-") : mini;
      const out = await sharp(await baixa(url)).rotate().resize(1280, 720, { fit: "cover", position: "attention" }).webp({ quality: 68 }).toBuffer();
      const arq = `${slug(x.cidade || x.nome)}-${crypto.createHash("sha1").update(out).digest("hex").slice(0, 6)}.webp`;
      fs.writeFileSync(path.join(P_CID, arq), out);
      c = { src: `img/livres/cidades/${arq}`, autor: f.autor, licenca: f.licenca, pagina: f.pagina };
      ja.set(f.pagina, c); novas++;
      await espera(3000);
    }
    ficha.cidadeFoto = { src: c.src, autor: limpaAutor(f.autor), licenca: c.licenca, pagina: c.pagina };
    if (x.cidade && !ficha.cidade) ficha.cidade = x.cidade;
    console.log(`ok ${x.liga} · ${x.nome} · ${x.cidade} · foto ${n}`);
  } catch (e) { erros.push(`${x.nome}: ${e.message}`); console.log(`!! ${x.nome}: ${e.message}`); }
}
const novo = texto.slice(0, texto.indexOf("/*JSON*/") + 8) + JSON.stringify(fichas) + texto.slice(texto.indexOf("/*FIM*/"));
fs.writeFileSync(FICHAS + ".tmp", novo); fs.renameSync(FICHAS + ".tmp", FICHAS);
if (recusadas.length) console.log(`recusadas (ficam com a cena desenhada): ${recusadas.join("; ")}`);
console.log(`pronto: ${novas} fotos novas, ${reuso} reaproveitadas, ${nenhuma} sem foto por escolha; sem ficha: ${semFicha.join(", ") || "nenhum"}; erros: ${erros.length}`);
