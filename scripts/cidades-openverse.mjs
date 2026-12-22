/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 7bda3e2a61 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — foto da cidade para os clubes que ficaram sem foto livre no Wikimedia Commons (js/identidades.js).
   Fonte: Openverse (api.openverse.org), o buscador aberto de imagens com licença Creative Commons (Flickr e outros),
   sem chave. Só entram licenças que permitem uso e modificação (CC BY, CC BY-SA, CC0, domínio público), com autor,
   licença e página guardados para o crédito na faixa. Trava contra foto errada: a cidade tem de estar no título ou nas
   etiquetas da foto (e o estado ou o país na busca), foto deitada e com pelo menos 1.200 px de largura.
   Pinterest não entra (imagens de terceiros, sem licença). Pexels e Pixabay entram quando houver chave da API
   (PEXELS_KEY / PIXABAY_KEY no ambiente), com a licença deles.
   Uso: SHARP_PATH=<pasta>/node_modules/sharp node scripts/cidades-openverse.mjs
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const sharp = require(process.env.SHARP_PATH || "sharp");
const UA = "EntreLinhasCidades/1.0 (fotos livres de cidades para um site de futebol; contato via GitHub do projeto)";
const SAIDA = path.join(RAIZ, "js", "identidades.js"), PASTA = path.join(RAIZ, "img", "livres", "cidades");
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const semAc = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const slug = (s) => semAc(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
const UF = { AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas", BA: "Bahia", CE: "Ceará", DF: "Distrito Federal", ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MT: "Mato Grosso", MS: "Mato Grosso do Sul", MG: "Minas Gerais", PA: "Pará", PB: "Paraíba", PR: "Paraná", PE: "Pernambuco", PI: "Piauí", RJ: "Rio de Janeiro", RN: "Rio Grande do Norte", RS: "Rio Grande do Sul", RO: "Rondônia", RR: "Roraima", SC: "Santa Catarina", SP: "São Paulo", SE: "Sergipe", TO: "Tocantins" };
const LIC = { by: "CC BY", "by-sa": "CC BY-SA", cc0: "CC0", pdm: "Domínio público" };
async function pede(url, bin = false) {
  for (let i = 0; i < 5; i++) {
    let r;
    try { r = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(40000) }); } catch { await espera(3000 * (i + 1)); continue; }
    if (r.status === 429 || r.status >= 500) { await espera(Math.min(60000, (+r.headers.get("retry-after") || 0) * 1000 || 4000 * 2 ** i)); continue; }
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return bin ? Buffer.from(await r.arrayBuffer()) : r.json();
  }
  throw new Error("sem resposta");
}
const ler = () => JSON.parse(/\/\*JSON\*\/([\s\S]*)\/\*FIM\*\//.exec(fs.readFileSync(SAIDA, "utf8"))[1]);
// grava só a foto nova de cada clube, relendo o arquivo (a coleta das identidades pode estar gravando ao mesmo tempo)
function grava(fotos) {
  const t = fs.readFileSync(SAIDA, "utf8"), d = ler();
  for (const [id, f] of Object.entries(fotos)) if (d.clubes[id] && !d.clubes[id].cidadeFoto) d.clubes[id].cidadeFoto = f;
  fs.writeFileSync(SAIDA + ".ov", t.replace(/\/\*JSON\*\/[\s\S]*\/\*FIM\*\//, "/*JSON*/" + JSON.stringify(d) + "/*FIM*/"));
  fs.renameSync(SAIDA + ".ov", SAIDA);
}
const porCidade = new Map(), fotos = {};
const sem = Object.entries(ler().clubes).filter(([, c]) => !c.cidadeFoto && c.cidade);
console.log(`${sem.length} clubes sem foto da cidade`);
for (const [id, c] of sem) {
  const chave = `${c.cidade}|${c.uf || c.pais}`;
  if (!porCidade.has(chave)) {
    let achou = null;
    const regiao = c.uf ? UF[c.uf] : c.pais;
    try {
      const r = await pede(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(`${c.cidade} ${regiao || ""}`.trim())}&license=by,by-sa,cc0,pdm&aspect_ratio=wide&size=large&page_size=20`);
      const alvo = semAc(c.cidade);
      achou = (r.results || []).find((f) => (f.width || 0) >= 1200 && LIC[f.license]
        && (semAc(f.title).includes(alvo) || (f.tags || []).some((t) => semAc(t.name) === alvo))
        && !/futebol|football|soccer|estadio|stadium|jogo|match|torcida|people|portrait|retrato/.test(semAc(`${f.title} ${(f.tags || []).map((t) => t.name).join(" ")}`)));
    } catch (e) { console.log(`!! ${c.cidade}: ${e.message}`); }
    if (achou) {
      try {
        const buf = await sharp(await pede(achou.url, true)).resize(1280, 720, { fit: "cover", position: "attention" }).webp({ quality: 68 }).toBuffer();
        const arq = `${slug(c.cidade)}-${crypto.createHash("sha1").update(buf).digest("hex").slice(0, 6)}.webp`;
        fs.writeFileSync(path.join(PASTA, arq), buf);
        porCidade.set(chave, { src: `img/livres/cidades/${arq}`, autor: String(achou.creator || "autor desconhecido").slice(0, 80), licenca: `${LIC[achou.license]}${achou.license_version && !/cc0|pdm/.test(achou.license) ? " " + achou.license_version : ""}`, pagina: achou.foreign_landing_url, fonte: achou.source === "flickr" ? "Flickr" : achou.provider || "Openverse" });
      } catch (e) { console.log(`!! ${c.cidade}: ${e.message}`); porCidade.set(chave, null); }
    } else porCidade.set(chave, null);
    await espera(1200);
  }
  const f = porCidade.get(chave);
  if (f) { fotos[id] = f; console.log(`ok ${c.nome} -> ${c.cidade}: ${f.autor} · ${f.licenca} · ${f.fonte}`); }
  else console.log(`-- ${c.nome} (${c.cidade}): nenhuma foto livre confiável`);
  if (Object.keys(fotos).length % 5 === 0) grava(fotos);
}
grava(fotos);
console.log(`pronto: ${Object.keys(fotos).length} fotos novas`);
