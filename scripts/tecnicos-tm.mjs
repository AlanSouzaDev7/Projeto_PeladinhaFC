/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura e0dc2d77dd · Entre Linhas */
/* ==========================================================================
   Entre Linhas — técnicos: segundo passo, pelo Transfermarkt (depois de scripts/tecnicos.mjs).
   Para cada clube das Séries A e B com página no Transfermarkt (server/dados-tm/elencos.json, BRA1 e BRA2), lê a
   página da comissão técnica (/<clube>/mitarbeiter/verein/<id>) e pega o técnico principal ("Manager"), a data em que
   foi contratado e o retrato oficial (o mesmo endereço de imagem que o site já usa para os jogadores):
     · o retrato entra como foto do técnico quando não há foto de licença livre (a livre, do Commons, tem preferência);
     · a data de contratação vira o "desde" (as respostas do assistente contam os jogos desde a chegada dele);
     · Wikipédia sem técnico (cargo vago ou não achado): vale o técnico do Transfermarkt, marcado como fonte;
     · nomes diferentes nas duas fontes: vale o mais recente (data de contratação do Transfermarkt depois do "desde" da
       Wikipédia, ou Wikipédia sem data) e a diferença fica anotada em "conferencia".
   Mesmas regras do robô (server/tm_elencos.py): identificado, uma página a cada 3 s, para no primeiro 403/429 ou desafio.
   Uso: node scripts/tecnicos-tm.mjs
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SAIDA = path.join(RAIZ, "js", "tecnicos.js");
const UA = "CazeStats/1.0 (+https://entrelinhasfc.pages.dev)";
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const semAc = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const VAZIAS = new Set(["esporte", "clube", "club", "futebol", "sport", "de", "da", "do", "e", "sc", "ec", "fc", "associacao", "atletica", "regatas", "recreativo", "sao"]);
const toks = (s) => semAc(s).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !VAZIAS.has(w));

const T = JSON.parse(/\/\*JSON\*\/([\s\S]*)\/\*FIM\*\//.exec(fs.readFileSync(SAIDA, "utf8"))[1]);
const TM = JSON.parse(fs.readFileSync(path.join(RAIZ, "server", "dados-tm", "elencos.json"), "utf8")).competicoes;
const clubesTM = ["BRA1", "BRA2"].flatMap((c) => Object.entries(TM[c]?.clubes || {}).map(([id, v]) => ({ id, slug: v.slug, nome: v.nome })));
// nomes dos nossos clubes (js/data.js e js/clubes-acesso.js)
const nossos = [...fs.readFileSync(path.join(RAIZ, "js", "data.js"), "utf8").matchAll(/\{ id: "([a-z-]+)", name: "([^"]+)"[^}]*?city: "([^"]+)"/g)].map((m) => ({ id: m[1], nome: m[2], cidade: m[3] }))
  .concat([...fs.readFileSync(path.join(RAIZ, "js", "clubes-acesso.js"), "utf8").matchAll(/\["([a-z-]+)", "([^"]+)", "[A-Z]{3}", "[^"]+", "([^"]+)", "[A-Z]{2}"/g)].map((m) => ({ id: m[1], nome: m[2], cidade: m[3] })));
// apelidos de nome do Transfermarkt para os nossos ids, onde o nome não basta
const FORCA = { "atletico-mg": "atletico-mineiro", "athletico-pr": "athletico-paranaense", bragantino: "red-bull-bragantino", "sao-paulo": "fc-sao-paulo", "botafogo-sp": "botafogo-futebol-clube-sp", "atletico-go": "atletico-goianiense", "operario-pr": "operario-ferroviario-ec", athletic: "athletic-club", sport: "sport-club-do-recife", crb: "clube-de-regatas-brasil" };
function acha(c) {
  if (FORCA[c.id]) { const f = clubesTM.find((x) => x.slug.startsWith(FORCA[c.id])); if (f) return f; }
  const tc = toks(c.nome), tcid = toks(c.cidade);
  let best = null, nota = 0;
  for (const x of clubesTM) {
    const tx = new Set(toks(x.nome + " " + x.slug.replace(/-/g, " ")));
    const n = tc.filter((w) => tx.has(w)).length / tc.length + (tcid.some((w) => tx.has(w)) ? 0.2 : 0);
    if (n > nota) { nota = n; best = x; }
  }
  return nota >= 1 ? best : null;
}
let ultimo = 0;
async function pagina(caminho) {
  const falta = 3000 - (Date.now() - ultimo);
  if (falta > 0) await espera(falta);
  ultimo = Date.now();
  const r = await fetch("https://www.transfermarkt.com" + caminho, { headers: { "user-agent": UA, "accept-language": "en" }, signal: AbortSignal.timeout(40000) });
  if (r.status === 403 || r.status === 429) throw Object.assign(new Error(`recusado (${r.status})`), { bloqueio: true });
  const h = await r.text();
  if (/Just a moment|challenge-platform/.test(h.slice(0, 8000)) || /captcha/i.test(h.slice(0, 6000))) throw Object.assign(new Error("desafio anti-robô"), { bloqueio: true });
  return h;
}
const dataBR = (s) => { const m = /(\d{2})[/.](\d{2})[/.](\d{4})/.exec(s || ""); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };
function tecnicoDaPagina(h) {
  // cada pessoa: <img ... portrait/small/<arq> title="Nome"> ... <td>Função</td> ... <td class="zentriert">dd/mm/aaaa</td> (contratado)
  // (a foto, o nome e a função ficam numa tabela interna: cada pessoa é o trecho entre uma foto e a próxima)
  const fotos = [...h.matchAll(/portrait\/(?:small|medium|header)\/([\w.-]+?\.(?:jpg|png))[^"]*" title="([^"]+)"/g)];
  for (let k = 0; k < fotos.length; k++) {
    const img = fotos[k], ln = h.slice(img.index, k + 1 < fotos.length ? fotos[k + 1].index : img.index + 4000);
    const funcao = (/<td>\s*([A-Za-z -]*Manager[A-Za-z -]*)\s*<\/td>/.exec(ln) || [])[1];
    if (!funcao || /assistant|goalkeeping|youth|fitness|analyst/i.test(funcao)) continue;
    const datas = [...ln.matchAll(/<td class="zentriert">\s*([\d/.]{10})\s*<\/td>/g)].map((m) => m[1]);
    return { nome: img[2], foto: `https://img.a.transfermarkt.technology/portrait/header/${img[1]}`, interino: /caretaker|interim/i.test(funcao), desde: dataBR(datas[0]) };
  }
  return null;
}
// a mesma pessoa com nomes diferentes nas duas fontes (nome de registro x nome de boleiro)
const MESMA_PESSOA = [["renato portaluppi", "renato gaucho"], ["dorival junior", "dorival silvestre junior"]];
const mesmo = (a, b) => {
  const na = semAc(a).trim(), nb = semAc(b).trim();
  if (MESMA_PESSOA.some((par) => par.includes(na) && par.includes(nb))) return true;
  const ta = toks(a), tb = new Set(toks(b));
  return ta.length && ta.filter((w) => tb.has(w)).length >= Math.min(2, ta.length);
};
const grava = () => fs.writeFileSync(SAIDA, `/* Entre Linhas · autor: Alan Evangelista De Souza Martins · A.E.S.M — técnico atual de cada clube (Wikipédia em português, campo
   "treinador", e Transfermarkt: técnico principal, data de contratação e retrato). Fotos livres do Commons têm preferência.
   Gerado por: node scripts/tecnicos.mjs e node scripts/tecnicos-tm.mjs */
window.TECNICOS = /*JSON*/${JSON.stringify(T)}/*FIM*/;\n`);

const confirmados = new Set();
for (const c of nossos) {
  const x = acha(c);
  if (!x) { console.log(`-- ${c.id}: sem página no Transfermarkt (BRA1/BRA2)`); continue; }
  let tm;
  try { tm = tecnicoDaPagina(await pagina(`/${x.slug}/mitarbeiter/verein/${x.id}`)); } catch (e) {
    console.log(`!! ${c.id}: ${e.message}`);
    if (e.bloqueio) { console.log("Transfermarkt recusou: parando aqui (nunca contornar bloqueio)."); break; }
    continue;
  }
  if (!tm) { console.log(`-- ${c.id}: comissão técnica sem técnico principal`); continue; }
  const w = T[c.id] || {};
  const fonteTM = `https://www.transfermarkt.com/${x.slug}/mitarbeiter/verein/${x.id}`;
  let novo = { ...w };
  // cargo vago na Wikipédia (com nota oficial): o Transfermarkt costuma demorar a tirar o técnico que saiu; fica vago
  if (w.vago) {
    T[c.id] = { ...w, conferencia: `Transfermarkt ainda mostra ${tm.nome}${tm.desde ? ` (contratado em ${tm.desde})` : ""}; a Wikipédia registra o cargo vago` };
    console.log(`ok ${c.id}: cargo vago (Wikipédia) · Transfermarkt ainda mostra ${tm.nome}`); grava(); continue;
  }
  if (!w.nome) novo = { nome: tm.nome, interino: tm.interino, desde: tm.desde, fonte: fonteTM, lido: new Date().toISOString().slice(0, 10) };
  else if (!mesmo(w.nome, tm.nome)) {
    const tmMaisNovo = tm.desde && (!w.desde || tm.desde > w.desde);
    novo = tmMaisNovo ? { nome: tm.nome, interino: tm.interino, desde: tm.desde, fonte: fonteTM, lido: new Date().toISOString().slice(0, 10), conferencia: `Wikipédia: ${w.nome}; Transfermarkt: ${tm.nome} (contratado em ${tm.desde})` }
      : { ...w, conferencia: `Transfermarkt: ${tm.nome}${tm.desde ? ` (desde ${tm.desde})` : ""}` };
  } else if (!w.desde && tm.desde) novo.desde = tm.desde;
  delete novo.vago;
  if (mesmo(novo.nome, tm.nome)) { if (!novo.foto || novo.foto.fonte === "Transfermarkt") novo.foto = { src: tm.foto, fonte: "Transfermarkt", pagina: fonteTM }; novo.fonteTM = fonteTM; if (!novo.desde && tm.desde) novo.desde = tm.desde; }
  T[c.id] = novo;
  confirmados.add(c.id);
  console.log(`ok ${c.id}: ${novo.nome}${novo.desde ? ` (desde ${novo.desde})` : ""} · foto ${novo.foto?.fonte === "Transfermarkt" ? "Transfermarkt" : novo.foto ? "livre" : "—"}${novo.conferencia ? ` · ${novo.conferencia}` : ""}`);
  grava();
}
// a mesma pessoa em dois clubes (artigo de um deles desatualizado): fica no clube que o Transfermarkt confirma
const porPessoa = {};
for (const [id, t] of Object.entries(T)) if (t?.nome) (porPessoa[t.qid || semAc(t.nome)] ||= []).push(id);
for (const ids of Object.values(porPessoa)) if (ids.length > 1) {
  const fica = ids.find((id) => confirmados.has(id));
  for (const id of ids) if (fica && id !== fica) { console.log(`-- ${id}: ${T[id].nome} está no ${fica} (Transfermarkt); artigo do ${id} desatualizado`); delete T[id]; }
}
grava();
console.log("pronto");
