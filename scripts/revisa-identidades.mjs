/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 37a8634466 · Entre Linhas */
/* Entre Linhas — revisão das identidades casadas (js/identidades.js): lista as suspeitas, onde o nome oficial achado
   tem palavras que não estão no nome da ESPN nem são genéricas ("Futebol Clube", "Esporte"...), para conferência à mão.
   Uso: node scripts/revisa-identidades.mjs [--remove id1,id2]  (remove as identidades erradas; voltam a ser procuradas) */
import fs from "node:fs";
const P = "js/identidades.js", t = fs.readFileSync(P, "utf8");
const d = JSON.parse(/\/\*JSON\*\/([\s\S]*)\/\*FIM\*\//.exec(t)[1]);
const semAc = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const GEN = new Set("fc ec sc ac cf ca cd cr club clube esporte esportivo esportiva futebol football sport sports sociedade associacao associação atletico atletica desportiva desportivo deportivo de da do dos das del la el e y recreativo recreativa social cultural esportes regatas futbol sporting".split(" "));
const tok = (s) => semAc(s).split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !GEN.has(w));
const i = process.argv.indexOf("--remove");
if (i > 0) {
  d.recusados ||= {};
  for (const id of process.argv[i + 1].split(",")) { console.log("removido", id, d.clubes[id]?.nome, "->", d.clubes[id]?.oficial); if (d.clubes[id]?.qid) (d.recusados[id] ||= []).push(d.clubes[id].qid); delete d.clubes[id]; delete d.sem[id]; }
  fs.writeFileSync(P, t.replace(/\/\*JSON\*\/[\s\S]*\/\*FIM\*\//, "/*JSON*/" + JSON.stringify(d) + "/*FIM*/"));
} else {
  for (const [id, c] of Object.entries(d.clubes)) {
    const a = new Set(tok(c.nome.replace(/\b[A-Z]{2}\b$/, ""))), extra = tok(c.oficial).filter((w) => !a.has(w) && ![...a].some((x) => x.startsWith(w) || w.startsWith(x)));
    const cid = semAc(c.cidade || ""), extraSemCidade = extra.filter((w) => !cid.includes(w));
    if (extraSemCidade.length) console.log(`${id.padEnd(7)} ${c.nome.padEnd(28)} -> ${c.oficial}  [${c.cidade || "?"}${c.uf ? "-" + c.uf : ""}]  sobra: ${extraSemCidade.join(" ")}`);
  }
}
