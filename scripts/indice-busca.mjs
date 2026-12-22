/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 8a79a811f3 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — índice da busca (dados/busca.json), refeito a cada montagem do site (scripts/montar-site.mjs)
   Clubes de todas as ligas de fora, jogadores de todos os elencos (ESPN) e técnicos (Brasil: js/tecnicos.js;
   fora: dados/tecnicos-mundo.json). Os clubes e jogadores do Brasil a busca já tem na página (js/data.js e o elenco).
   Formato enxuto, em listas (o arquivo vai inteiro para o aparelho só quando a busca abre):
     c: [id, nome, liga, código da ESPN]
     j: [código da ESPN, nome, id do clube, posição (G/D/M/F), número]
     t: [id do clube, nome, código do Wikidata, tem foto (1/0), desde (aaaa-mm-dd)]
   Uso direto: node scripts/indice-busca.mjs [pasta de saída]  (padrão: dados/)
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export function indiceBusca(raiz) {
  const lerJ = (f) => { try { return JSON.parse(fs.readFileSync(path.join(raiz, f), "utf8")); } catch { return null; } };
  const ix = lerJ("dados/ligas/clubes.json") || { nomes: {}, ids: {}, liga: {} };
  const c = Object.entries(ix.ids).map(([tid, id]) => [id, ix.nomes[tid] || id, ix.liga[id] || ix.liga[tid] || "", tid]); // o mapa de ligas usa o nome do clube no site
  const j = [], vistos = new Set();
  for (const f of fs.readdirSync(path.join(raiz, "dados/ligas")).filter((x) => x.startsWith("elencos-"))) {
    const d = lerJ(`dados/ligas/${f}`);
    for (const [tid, rows] of Object.entries(d?.times || {})) {
      const cid = ix.ids[tid]; if (!cid) continue;
      for (const [num, nome, pos, , , aid] of rows) {
        const k = `${aid}-${cid}`;
        if (!aid || vistos.has(k)) continue;
        vistos.add(k); j.push([String(aid), nome, cid, pos || "", num ?? null]);
      }
    }
  }
  const t = [];
  try {
    const tx = fs.readFileSync(path.join(raiz, "js/tecnicos.js"), "utf8"), br = JSON.parse(tx.slice(tx.indexOf("/*JSON*/") + 8, tx.lastIndexOf("}") + 1));
    for (const [cid, x] of Object.entries(br)) if (x?.nome) t.push([cid, x.nome, x.qid || "", x.foto ? 1 : 0, x.desde || ""]);
  } catch { /* sem técnicos do Brasil */ }
  const pm = lerJ("dados/tecnicos-mundo.json");
  for (const [cid, x] of Object.entries(pm?.tecnicos || {})) if (x?.nome && !t.some((y) => y[0] === cid)) t.push([cid, x.nome, x.qid || "", x.foto ? 1 : 0, x.desde || ""]);
  return { lido: new Date().toISOString().slice(0, 10), c, j, t };
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), dest = path.resolve(raiz, process.argv[2] || "dados");
  const d = indiceBusca(raiz);
  fs.writeFileSync(path.join(dest, "busca.json"), JSON.stringify(d));
  console.log(`busca: ${d.c.length} clubes de fora, ${d.j.length} jogadores, ${d.t.length} técnicos`);
}
