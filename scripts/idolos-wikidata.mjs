/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 220347c597 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — ídolo eterno dos clubes de fora do Brasil (dados/idolos-mundo.json)
   Critério, sempre o mesmo e dito na tela: o MAIOR ARTILHEIRO da história do clube registrado no Wikidata (passagens
   do jogador pelo clube com gols e jogos), conferido no artigo do clube na Wikipédia. Nada é escrito à mão.
   Travas contra erro de cadastro (o Wikidata tem: um goleiro com 120 gols, um volante com 318 gols sem jogos):
     - goleiro não entra;
     - precisa ter o número de jogos, entre 1 e 1000, e no máximo 1,8 gol por jogo;
     - 50 gols ou mais;
     - o sobrenome precisa aparecer no artigo do clube na Wikipédia (inglês ou a língua do país): segunda fonte.
   Sem candidato que passe em tudo, o clube fica sem ídolo (o cartão não aparece). Foto: Wikimedia Commons, só licença livre.
   Uso: node scripts/idolos-wikidata.mjs   (LIMITE_MIN=20 por padrão; os ídolos mudam raramente: uma vez por mês basta)
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SAIDA = path.join(RAIZ, "dados/idolos-mundo.json");
const UA = { "User-Agent": "EntreLinhasBot/1.0 (site de futebol sem fins lucrativos; dados públicos do Wikidata e da Wikipédia)" };
const LIMITE = +(process.env.LIMITE_MIN || 20) * 60e3, t0 = Date.now();
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const qid = (u) => String(u || "").split("/").pop();
const ano = (d) => (d ? +String(d).slice(0, 4) : null);
const GOLEIRO = "Q201330";
// a língua da Wikipédia de cada país (a segunda conferência, além da inglesa)
const LINGUA = { Argentina: "es", Espanha: "es", Itália: "it", Alemanha: "de", França: "fr", Portugal: "pt", "Estados Unidos": "en", Inglaterra: "en", "Reino Unido": "en", "Arábia Saudita": "ar" };

async function pede(url, json = true) {
  for (let i = 0; i < 4; i++) {
    if (Date.now() - t0 > LIMITE) throw new Error("tempo total esgotado");
    const ctrl = new AbortController(), tm = setTimeout(() => ctrl.abort(), 45e3);
    try {
      const r = await fetch(url, { headers: { ...UA, Accept: json ? "application/json" : "*/*" }, signal: ctrl.signal });
      if (r.status === 429 || r.status >= 500) { await dorme(4000 * (i + 1)); continue; }
      if (!r.ok) return null;
      return json ? await r.json() : await r.text();
    } catch { await dorme(3000 * (i + 1)); } finally { clearTimeout(tm); }
  }
  return null;
}
const sparql = (q) => pede(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(q)}`);
// n tarefas ao mesmo tempo (o Wikidata aceita poucas consultas simultâneas por endereço; a Wikipédia, algumas)
async function emParalelo(itens, n, fn) { const fila = [...itens]; await Promise.all(Array.from({ length: n }, async () => { while (fila.length) await fn(fila.shift()); })); }

/* ---------- regra: só o PRIMEIRO candidato (o de mais gols, depois das travas) pode ser o ídolo ----------
   Se o primeiro não se confirma, o clube fica sem ídolo: descer para o segundo fazia de um jogador menor "o maior"
   quando o Wikidata não tem os gols do verdadeiro artilheiro (Messi no Barcelona, Palermo no Boca, Agüero no City).
   Confirmação na Wikipédia: o sobrenome na MESMA FRASE de uma expressão de artilheiro DE TODOS OS TEMPOS ("all-time
   top scorer", "record goalscorer", "máximo goleador histórico", "miglior marcatore della storia",
   "Rekordtorschütze", "meilleur buteur de l'histoire", "maior artilheiro da história"); recorde de uma temporada
   ("most goals in a season") não vale, nem frase de recorde batido ("superou", "até 2012", "broke"). */
const ARTILHEIRO = new RegExp(["all ?time (top ?|leading |record )?(goal ?)?scorer\\b", "record (goal ?)?scorer\\b", "(top ?|leading |highest )(goal ?)?scorer (of all time|in (the )?(club s )?history|in the history of)",
  "most goals in (the )?(club s )?history", "player with (the )?most goals", "maximo goleador (historico|(de|en) (la|su) historia|de todos los tiempos)\\b", "goleador historico\\b",
  "maximo artillero (historico|(de|en) (la|su) historia)\\b", "jugador con mas goles\\b", "miglior marcatore (di sempre|della storia|di tutti i tempi)\\b", "(cannoniere|capocannoniere) (della storia|di sempre|di tutti i tempi)\\b",
  "giocatore con piu gol\\b", "rekordtorschutze\\b", "erfolgreichster torschutze (der vereinsgeschichte|aller zeiten)\\b", "meilleur buteur (de l histoire|historique|de tous les temps)\\b", "buteur historique\\b",
  "maior artilheiro (da historia|de sempre|historico|de todos os tempos)\\b", "artilheiro historico\\b", "jogador com mais gols\\b", "melhor marcador (de sempre|da historia)\\b"].join("|"), "g");
// perto da expressão (40 letras antes ou depois): recorde que mudou de dono ("até", "superado") ou outra posição
// ("segundo", "terceiro"). Longe dela não conta: "a tercera Copa" no fim da frase não desmente o artilheiro do começo
const MUDOU = /\b(until|till|hasta|bis|jusqu\w*|fino a|ate (que|ser)|surpass\w*|overtak\w*|overtook|superad\w*|superand\w*|supero|broke|broken|bateu|batid\w*|depass\w*|ubertroffen|uberholt|sorpass\w*|second|segundo|secondo|zweit\w*|deuxieme|third|tercer\w*|terceir\w*|terzo|dritt\w*|troisieme|fourth|cuarto|quarto|viert\w*|quatrieme|fifth|quinto|funft\w*|cinquieme)\b/;
// frases da Wikipédia (o espaço de largura zero também separa) e, em cada uma, onde a expressão válida aparece
function frasesComArtilheiro(textoWiki) {
  const out = [];
  for (const x of String(textoWiki || "").replace(/[\u200B-\u200D\uFEFF]/g, " ").split(/(?<=[.!?;])\s+|\n+/)) {
    const f = ` ${norm(x)} `, pos = [];
    for (const m of f.matchAll(ARTILHEIRO)) if (!MUDOU.test(f.slice(Math.max(0, m.index - 40), m.index + m[0].length + 40))) pos.push(m.index);
    if (pos.length) out.push({ f, pos });
  }
  return out;
}
export function escolhe(candidatos, textoWiki) {
  const frases = frasesComArtilheiro(textoWiki);
  const ok = [...candidatos].filter((c) => !c.goleiro && c.gols >= 50 && c.jogos >= 1 && c.jogos <= 1000 && c.gols <= c.jogos * 1.8) // 1,8: Peyroteo fez 331 em 197 pelo Sporting (1,68), de verdade
    .sort((a, b) => b.gols - a.gols);
  const c = ok[0];
  if (!c) return null;
  const sobrenome = norm(c.nome).split(" ").filter((w) => w.length >= 3).pop();
  // o sobrenome a até 140 letras da expressão, na mesma frase
  return sobrenome && frases.some(({ f, pos }) => { const i = f.indexOf(` ${sobrenome} `); return i >= 0 && pos.some((p) => Math.abs(p - i) <= 140); }) ? c : null;
}

/* segunda via: o Wikidata não tem os gols do artilheiro, mas a Wikipédia diz com todas as letras quem é. Entre os
   jogadores que o Wikidata registra no clube, vale o nome (completo, ou o sobrenome quando é único no clube) MAIS PERTO
   da expressão (até 90 letras). Jogador de nome de uma palavra só não entra (homônimos). Quem chama confere os gols. */
export function pelaWikipedia(jogadores, textoWiki) {
  const sobre = {};
  for (const j of jogadores) { const w = norm(j.nome).split(" "); if (w.length >= 2) { const s2 = w[w.length - 1]; sobre[s2] = (sobre[s2] || 0) + 1; } }
  for (const { f, pos } of frasesComArtilheiro(textoWiki)) {
    let melhor = null;
    for (const j of jogadores) {
      const n = norm(j.nome), ws = n.split(" ");
      if (ws.length < 2) continue;
      let i = f.indexOf(` ${n} `);
      const sb = ws[ws.length - 1];
      if (i < 0 && sb.length >= 4 && sobre[sb] === 1) i = f.indexOf(` ${sb} `);
      if (i < 0) continue;
      const dist = Math.min(...pos.map((p) => Math.abs(p - i)));
      if (dist > 90 + n.length) continue;
      if (!melhor || dist < melhor.dist) melhor = { ...j, dist };
    }
    if (melhor) { delete melhor.dist; return melhor; }
  }
  return null;
}

/* um arquivo pequeno por liga (dados/ligas/idolos-<liga>.json): a página do clube só baixa o da liga dele */
export function gravaPorLiga(o, raiz = RAIZ) {
  const liga = JSON.parse(fs.readFileSync(path.join(raiz, "dados/ligas/clubes.json"), "utf8")).liga || {};
  const por = {};
  for (const [cid, x] of Object.entries(o.clubes || {})) if (liga[cid]) (por[liga[cid]] ||= {})[cid] = x;
  for (const [lid, clubes] of Object.entries(por)) fs.writeFileSync(path.join(raiz, `dados/ligas/idolos-${lid}.json`), JSON.stringify({ lido: o.lido, criterio: o.criterio, fonte: o.fonte, clubes }));
  return Object.keys(por).length;
}

/* ---------- execução direta (não roda quando outro arquivo importa escolhe) ---------- */
if (process.argv.includes("--so-dividir")) console.log(`ligas: ${gravaPorLiga(JSON.parse(fs.readFileSync(SAIDA, "utf8")))}`);
else if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const txt = fs.readFileSync(path.join(RAIZ, "js/identidades-mundo.js"), "utf8");
  const ID = JSON.parse(txt.slice(txt.indexOf("/*JSON*/") + 8, txt.lastIndexOf("}") + 1));
  const indice = JSON.parse(fs.readFileSync(path.join(RAIZ, "dados/ligas/clubes.json"), "utf8"));
  const clubes = Object.entries(ID.clubes).filter(([tid, c]) => c.qid && indice.ids[tid]).map(([tid, c]) => ({ tid, qid: c.qid, id: indice.ids[tid], nome: c.nome, pais: c.pais }));
  console.log(`${clubes.length} clubes com código do Wikidata`);
  const ant = fs.existsSync(SAIDA) ? JSON.parse(fs.readFileSync(SAIDA, "utf8")) : {};
  const out = { lido: new Date().toISOString().slice(0, 10), criterio: "maior artilheiro da história do clube registrado no Wikidata e apontado como artilheiro no artigo do clube na Wikipédia",
    fonte: "Wikidata (CC0), Wikipédia e Wikimedia Commons (licenças livres)", clubes: ant.clubes || {} };
  out.tentados = ant.tentados || {};
  // fila: os nunca tentados e os conferidos há mais de 30 dias (ídolo não muda toda semana); --clubes=a,b força alguns
  const forca = (process.argv.find((a) => a.startsWith("--clubes=")) || "").split("=")[1]?.split(",").filter(Boolean);
  const vencido = (d) => !d || Date.now() - Date.parse(d) > 30 * 864e5;
  const fila = clubes.filter((c) => (forca ? forca.includes(c.id) : vencido(out.tentados[c.id])))
    .sort((a, b) => (out.tentados[a.id] || "").localeCompare(out.tentados[b.id] || "")); // nunca tentado ("") primeiro
  const cand = {}, artigos = {}, consultados = new Set();
  // candidatos: passagens com gols (P1351) e jogos (P1350), somadas por jogador; posição para tirar goleiros; artigos do clube
  const lotes = [];
  for (let i = 0; i < fila.length; i += 8) lotes.push(fila.slice(i, i + 8));
  await emParalelo(lotes, 2, async (lote) => {
    if (Date.now() - t0 > LIMITE * 0.55) return;
    const porQ = Object.fromEntries(lote.map((c) => [c.qid, c]));
    const r = await sparql(`SELECT ?club ?st ?p ?pLabel ?gols ?jogos ?ini ?fim ?img ?gk WHERE {
      VALUES ?club { ${lote.map((c) => `wd:${c.qid}`).join(" ")} }
      ?p p:P54 ?st. ?st ps:P54 ?club; pq:P1351 ?gols. FILTER(?gols >= 30)
      OPTIONAL { ?st pq:P1350 ?jogos } OPTIONAL { ?st pq:P580 ?ini } OPTIONAL { ?st pq:P582 ?fim } OPTIONAL { ?p wdt:P18 ?img }
      OPTIONAL { ?p wdt:P413 wd:${GOLEIRO}. BIND(true AS ?gk) }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "pt,en,es,it,de,fr". } }`);
    const vistos = new Set();
    for (const b of r?.results?.bindings || []) {
      const c = porQ[qid(b.club.value)]; if (!c || vistos.has(b.st.value)) continue;
      vistos.add(b.st.value);
      const q = qid(b.p.value), m = ((cand[c.id] ||= {})[q] ||= { qid: q, nome: b.pLabel.value, gols: 0, jogos: 0, de: null, ate: null, img: null, goleiro: false, semJogos: false });
      m.gols += +b.gols.value;
      if (b.jogos) m.jogos += +b.jogos.value; else m.semJogos = true;
      const i0 = ano(b.ini?.value), i1 = ano(b.fim?.value);
      if (i0 && (!m.de || i0 < m.de)) m.de = i0;
      if (i1 && (!m.ate || i1 > m.ate)) m.ate = i1;
      if (b.img) m.img = decodeURIComponent(b.img.value.split("/Special:FilePath/").pop());
      if (b.gk) m.goleiro = true;
    }
    const a = await sparql(`SELECT ?club ?art WHERE { VALUES ?club { ${lote.map((c) => `wd:${c.qid}`).join(" ")} }
      ?art schema:about ?club; schema:isPartOf ?w. FILTER(?w IN (<https://en.wikipedia.org/>, <https://es.wikipedia.org/>, <https://it.wikipedia.org/>, <https://de.wikipedia.org/>, <https://fr.wikipedia.org/>, <https://pt.wikipedia.org/>)) }`);
    for (const b of a?.results?.bindings || []) { const c = porQ[qid(b.club.value)]; if (c) (artigos[c.id] ||= []).push(b.art.value); }
    if (r && a) lote.forEach((c) => consultados.add(c.id));
    await dorme(800);
  });
  // escolha: candidato que passa nas travas e aparece no artigo (inglês ou da língua do país)
  const fotos = new Map();
  let com = 0, sem = 0;
  await emParalelo(fila.filter((c) => consultados.has(c.id)), 4, async (c) => {
    if (Date.now() - t0 > LIMITE * 0.9) return;
    const lista = Object.values(cand[c.id] || {}).map((m) => ({ ...m, jogos: m.semJogos ? 0 : m.jogos }));
    const lingua = LINGUA[c.pais] || "en";
    const urls = (artigos[c.id] || []).filter((u) => u.startsWith("https://en.") || u.startsWith(`https://${lingua}.`));
    let texto = "", conferido = [];
    for (const u of urls) {
      const [, host, titulo] = /^https:\/\/([a-z]+\.wikipedia\.org)\/wiki\/(.+)$/.exec(u) || [];
      if (!host) continue;
      const r = await pede(`https://${host}/w/api.php?action=query&format=json&prop=extracts&explaintext=1&redirects=1&titles=${titulo}`);
      const ex = Object.values(r?.query?.pages || {})[0]?.extract || "";
      if (ex) { texto += ` ${ex}`; conferido.push({ wiki: host.split(".")[0], url: u }); }
      await dorme(200);
    }
    // a Wikipédia não respondeu, ou só um dos artigos chegou (limite de pedidos, rede): nada muda; o clube volta na próxima rodada
    if (!texto || conferido.length < urls.length) return;
    out.tentados[c.id] = out.lido;
    let e = escolhe(lista, texto);
    if (!e) {
      // segunda via: todos os jogadores que o Wikidata registra no clube, e o nome que a Wikipédia aponta como artilheiro
      const r = await sparql(`SELECT ?p ?pLabel ?img ?gk WHERE { ?p wdt:P54 wd:${c.qid}; wdt:P106 wd:Q937857. OPTIONAL { ?p wdt:P18 ?img }
        OPTIONAL { ?p wdt:P413 wd:${GOLEIRO}. BIND(true AS ?gk) } SERVICE wikibase:label { bd:serviceParam wikibase:language "pt,en,es,it,de,fr". } } LIMIT 6000`);
      if (!r) return; // a consulta falhou: nada muda
      const todos = (r.results?.bindings || []).filter((b) => !b.gk).map((b) => ({ qid: qid(b.p.value), nome: b.pLabel.value, img: b.img ? decodeURIComponent(b.img.value.split("/Special:FilePath/").pop()) : null }));
      const w = pelaWikipedia(todos, texto);
      // só vale quem tem 50 gols ou mais registrados no clube (a Wikipédia cita fundadores e pioneiros perto dessas frases)
      // e ninguém pode ter mais gols registrados no clube (Alcántara, 142, não é "o maior" se Samitier tem 333 registrados)
      const d = w && lista.find((x) => x.qid === w.qid);
      const maisGols = Math.max(0, ...lista.filter((x) => !x.goleiro && x.jogos >= 1 && x.jogos <= 1000 && x.gols <= x.jogos * 1.8).map((x) => x.gols));
      if (d && d.gols >= 50 && d.gols >= maisGols) {
        const sao = d.jogos >= 1 && d.jogos <= 1000 && d.gols <= d.jogos * 1.8; // números só se forem possíveis
        e = { ...w, gols: d.gols, jogos: sao ? d.jogos : null, de: d.de ?? null, ate: d.ate ?? null, via: "wikipedia" };
      }
    }
    if (!e) { sem++; if (out.clubes[c.id]?.auto) delete out.clubes[c.id]; return; }
    const sob = norm(e.nome).split(" ").filter((w) => w.length >= 3).pop();
    conferido = conferido.filter((x) => texto && x.url); // as páginas lidas; o sobrenome está no texto somado delas
    out.clubes[c.id] = { auto: true, via: e.via || "wikidata", nome: e.nome, qid: e.qid, gols: e.gols, jogos: e.jogos, de: e.de, ate: e.ate, wikidata: `https://www.wikidata.org/wiki/${e.qid}`, wikipedia: conferido.map((x) => x.url), sobrenome: sob };
    if (e.img) (fotos.get(e.img) || fotos.set(e.img, []).get(e.img)).push(c.id);
    com++;
  });
  // foto: autor, licença e miniatura (Commons, 50 por pedido), só licença livre
  const arqs = [...fotos.keys()];
  for (let i = 0; i < arqs.length; i += 50) {
    if (Date.now() - t0 > LIMITE * 0.97) break;
    const lote = arqs.slice(i, i + 50);
    const r = await pede(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=480&titles=${encodeURIComponent(lote.map((a) => `File:${a}`).join("|"))}`);
    const norma = Object.fromEntries((r?.query?.normalized || []).map((x) => [x.to, x.from]));
    for (const pg of Object.values(r?.query?.pages || {})) {
      const ii = pg.imageinfo?.[0]; if (!ii?.thumburl) continue;
      const md = ii.extmetadata || {}, lic = md.LicenseShortName?.value || "";
      if (!lic || /fair use|non-free/i.test(lic)) continue;
      const autor = String(md.Artist?.value || "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim().replace(/^(.+?)\s*\1$/, "$1").replace(/^(unknown( author)?|anonymous|anonyme|unbekannt|autor desconocido)$/i, "autor desconhecido").slice(0, 120) || "autor no Commons";
      const nome = (norma[pg.title] || pg.title).replace(/^File:/, "");
      for (const cid of fotos.get(nome) || fotos.get(nome.replace(/ /g, "_")) || []) out.clubes[cid].foto = { url: ii.thumburl.split("?")[0], autor, licenca: lic, pagina: ii.descriptionurl };
    }
    await dorme(600);
  }
  fs.writeFileSync(SAIDA, JSON.stringify(out));
  gravaPorLiga(out);
  console.log(`ídolos: ${com} conferidos agora (${Object.keys(out.clubes).length} no arquivo), ${sem} clubes sem candidato que passe nas travas, ${Object.keys(out.tentados).length} de ${clubes.length} já tentados (fila desta rodada: ${fila.length}) · ${Object.values(out.clubes).filter((x) => x.foto).length} com foto · ${Math.round((Date.now() - t0) / 1000)} s`);
}
