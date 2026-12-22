#!/usr/bin/env node
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura e0d176b6cc · Entre Linhas */
/* Baixa os escudos oficiais dos 20 clubes da Série A para dentro do site (img/escudos/serie-a/).
   Por que guardar aqui: o site usava o link direto da Wikimedia. Em 13/12/2026 a Wikimedia renomeou o arquivo do
   Athletico ("Athletico Paranaense (Logo 2019).svg" → "Club_Athletico_Paranaense_logo.svg"), o link antigo passou a
   dar 404 e o escudo sumiu do site. Com a cópia local, renomear ou apagar lá fora não afeta mais o site.

   A fonte de cada escudo é o NOME do arquivo na Wikimedia (img/escudos/serie-a/fontes.json), não o link: a API segue
   o redirecionamento de um arquivo renomeado e devolve o endereço novo. Rodar de novo só quando um clube trocar de escudo:
     node --use-system-ca scripts/baixar-escudos.mjs            baixa os que faltam
     node --use-system-ca scripts/baixar-escudos.mjs --todos    baixa todos de novo */
import fs from "node:fs";
import path from "node:path";

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const PASTA = path.join(RAIZ, "img", "escudos", "serie-a");
const FONTES = path.join(PASTA, "fontes.json");
const UA = { "User-Agent": "EntreLinhasEscudos/1.0 (site de futebol gratuito; escudos com credito a Wikimedia Commons)" };
const TAMANHOS = [330, 120];

const fontes = JSON.parse(fs.readFileSync(FONTES, "utf8"));
const todos = process.argv.includes("--todos");

// a Wikimedia limita pedidos seguidos (429): espera e tenta de novo, cada vez mais devagar
async function pega(url) {
  for (let t = 0; ; t++) {
    const r = await fetch(url, { headers: UA });
    if (r.status !== 429 || t >= 5) return r;
    await new Promise((ok) => setTimeout(ok, 3000 * 2 ** t));
  }
}

async function info(wiki, arquivo, largura) {
  const api = `https://${wiki}/w/api.php?action=query&format=json&redirects=1&prop=imageinfo&iiprop=url&iiurlwidth=${largura}&titles=${encodeURIComponent(`File:${arquivo}`)}`;
  const r = await pega(api);
  if (!r.ok) throw new Error(`${wiki} respondeu ${r.status}`);
  const pg = Object.values((await r.json()).query?.pages || {})[0];
  const ii = pg?.imageinfo?.[0];
  if (!ii?.thumburl) throw new Error(`arquivo não encontrado: ${arquivo}`);
  return { url: ii.thumburl, pagina: ii.descriptionurl, titulo: pg.title.replace(/^(File|Ficheiro|Arquivo):/, "") };
}

let falhas = 0;
for (const [id, f] of Object.entries(fontes)) {
  for (const w of TAMANHOS) {
    const destino = path.join(PASTA, w === 330 ? `${id}.png` : `${id}-${w}.png`);
    if (!todos && fs.existsSync(destino)) continue;
    try {
      const i = await info(f.wiki, f.arquivo, w);
      const r = await pega(i.url);
      const buf = Buffer.from(await r.arrayBuffer());
      // PNG de verdade: assinatura \x89PNG e tamanho de escudo (nem página de erro, nem arquivo gigante)
      if (!r.ok || buf.subarray(0, 4).toString("hex") !== "89504e47" || buf.length < 500 || buf.length > 400_000) throw new Error(`imagem inválida (${r.status}, ${buf.length} bytes)`);
      fs.writeFileSync(destino, buf);
      if (i.titulo !== f.arquivo.replace(/_/g, " ")) { f.arquivo = i.titulo.replace(/ /g, "_"); console.log(`  ${id}: arquivo renomeado na Wikimedia → ${f.arquivo}`); }
      f.pagina = i.pagina;
      console.log(`ok ${id} ${w}px (${Math.round(buf.length / 1024)} KB)`);
    } catch (e) { falhas++; console.error(`FALHOU ${id} ${w}px: ${e.message}`); }
    await new Promise((r) => setTimeout(r, 1500)); // educado com a Wikimedia
  }
}
fs.writeFileSync(FONTES, `${JSON.stringify(fontes, null, 2)}\n`);
if (falhas) { console.error(`${falhas} escudo(s) não baixaram; os que já existiam continuam no lugar.`); process.exit(1); }
