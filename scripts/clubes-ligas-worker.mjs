/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura a6cfe3b6ce · Entre Linhas */
/* Gera worker/clubes-ligas.mjs: id da ESPN -> [id do clube no site, liga na ESPN] dos clubes das ligas de fora
   (dados/ligas/clubes.json, server/ligas_mundo.py). A API usa para aceitar alertas e agenda desses clubes.
   Rodar de novo quando a lista de clubes mudar (acesso e rebaixamento): node scripts/clubes-ligas-worker.mjs */
import fs from "node:fs";
const ix = JSON.parse(fs.readFileSync(new URL("../dados/ligas/clubes.json", import.meta.url), "utf8"));
const lgDe = {};
for (const f of fs.readdirSync(new URL("../dados/ligas/", import.meta.url))) {
  if (!/^site-/.test(f)) continue;
  const d = JSON.parse(fs.readFileSync(new URL(`../dados/ligas/${f}`, import.meta.url), "utf8")), lg = JSON.parse(fs.readFileSync(new URL(`../dados/ligas/${d.liga}.json`, import.meta.url), "utf8")).lg;
  for (const c of Object.values(d.cadastro)) lgDe[c.espn] = lg;
}
const linhas = Object.entries(ix.ids).filter(([e]) => lgDe[e]).sort((a, b) => a[1].localeCompare(b[1])).map(([e, s]) => `  ${JSON.stringify(e)}: [${JSON.stringify(s)}, ${JSON.stringify(lgDe[e])}],`);
fs.writeFileSync(new URL("../worker/clubes-ligas.mjs", import.meta.url), `/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Clubes das ligas de fora: id da ESPN -> [id do clube no site, liga na ESPN]. Gerado por scripts/clubes-ligas-worker.mjs (não edite à mão). */
export const CLUBES_LIGAS = {
${linhas.join("\n")}
};
`);
console.log(`${linhas.length} clubes em worker/clubes-ligas.mjs`);
