/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura b9e9977035 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — junta o visualizador (viva.js), os modelos e a parte usada do three.js em js/taca-viva.js, que o site só
   baixa quando alguém toca numa taça. Também atualiza a versão do arquivo em js/tacas.js (o navegador guarda o antigo).
   three e esbuild ficam fora do projeto: npm i three@0.180.0 esbuild@0.25.10 numa pasta à parte.
   Uso: FERRAMENTAS=/pasta/node_modules node scripts/tacas-3d/empacotar.mjs
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { createHash } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url)), NM = process.env.FERRAMENTAS, SITE = path.resolve(AQUI, "../../js");
if (!NM) throw new Error("defina FERRAMENTAS com a pasta node_modules");
const { default: esbuild } = await import(pathToFileURL(path.join(NM, "esbuild/lib/main.js")).href);
const tudo = JSON.parse(fs.readFileSync(path.join(NM, "three/examples/fonts/helvetiker_bold.typeface.json"), "utf8"));
const fonte = { ...tudo, original_font_information: undefined, glyphs: Object.fromEntries([..."ABCDEFGHIJKLMNOPQRSTUVWXYZ~?"].map((c) => [c, tudo.glyphs[c]])) };
const r = await esbuild.build({
  entryPoints: [path.join(AQUI, "viva.js")], bundle: true, minify: true, format: "iife", target: "es2021", write: false, legalComments: "none",
  alias: { three: path.join(NM, "three/build/three.module.js") },
  banner: { js: "/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Gerado por scripts/tacas-3d/empacotar.mjs. Inclui three.js (© 2010-2025 three.js authors, licença MIT). */" },
  plugins: [{ name: "pecas", setup(b) {
    b.onResolve({ filter: /^three\/addons\// }, (a) => ({ path: path.join(NM, "three/examples/jsm", a.path.slice(13)) }));
    b.onResolve({ filter: /^fonte-reduzida$/ }, () => ({ path: "fonte", namespace: "fonte" }));
    b.onLoad({ filter: /.*/, namespace: "fonte" }, () => ({ contents: JSON.stringify(fonte), loader: "json" }));
  } }],
});
const js = r.outputFiles[0].contents, v = createHash("sha256").update(js).digest("hex").slice(0, 8);
fs.writeFileSync(path.join(SITE, "taca-viva.js"), js);
const t = path.join(SITE, "tacas.js");
fs.writeFileSync(t, fs.readFileSync(t, "utf8").replace(/taca-viva[.]js[?]v=[0-9a-z]+/, `taca-viva.js?v=${v}`));
console.log(`js/taca-viva.js: ${Math.round(js.length / 1024)} KB (${Math.round(zlib.brotliCompressSync(js).length / 1024)} KB na rede), versão ${v}`);
