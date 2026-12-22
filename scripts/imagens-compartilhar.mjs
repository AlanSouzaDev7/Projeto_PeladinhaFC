/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 61345066d5 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — imagem de compartilhamento (1200 x 630) de jogos, clubes, confrontos e elencos
   Uso, depois de scripts/montar-site.mjs: node scripts/imagens-compartilhar.mjs <pasta do site> [pasta do cache]
   Modelo aprovado pelo dono em 20/12/2026. O que desenhar vem de <pasta do site>.imagens.json (scripts/paginas-busca.mjs).
   O nome do arquivo sai do conteúdo: placar novo = imagem nova = prévia nova no WhatsApp; igual = vem do cache.
   Rede de segurança: as páginas nascem com a imagem geral do site, e só trocam quando a delas ficou pronta. Sem navegador,
   sem escudo ou sem tempo, o site é publicado do mesmo jeito.
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

const VERSAO = 2; // mudou o desenho: some 1, e todas são refeitas
const e = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const cor = (c) => (/^#[0-9a-f]{3,8}$/i.test(c || "") ? c : "#3a4ceb");
const MARCA = '<img src="assets/marca/simbolo-invertido.svg" alt="">Entre Lınhas';
const BASE = `*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;background:#0B0B0D;color:#F3EFE2;font-family:"Space Grotesk",sans-serif;position:relative}
.marca{position:absolute;left:56px;bottom:44px;display:flex;align-items:center;gap:16px;font-size:34px;font-weight:700}.marca img{width:52px}.url{position:absolute;right:56px;bottom:52px;font-size:26px;opacity:.72}
.faixa{position:absolute;inset:0 0 auto 0;height:16px;display:flex}.faixa i{flex:1}[data-cabe]{white-space:nowrap}`;

export const modelo = {
  jogo: (d) => `<style>${BASE}.m{position:absolute;inset:96px 56px 130px;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:32px;text-align:center}.m img{width:200px;height:200px;object-fit:contain;filter:drop-shadow(0 0 1px rgba(243,239,226,.85)) drop-shadow(0 0 2px rgba(243,239,226,.55))}.m b{display:block;font-size:52px;margin-top:20px;line-height:1.05}.p{font-size:168px;font-weight:700;letter-spacing:-6px;line-height:1}.s{position:absolute;top:56px;left:0;right:0;text-align:center;font-size:30px;opacity:.8}</style>
<div class="faixa"><i style="background:${cor(d.a.cor)}"></i><i style="background:${cor(d.b.cor)}"></i></div><div class="s">${e(d.sub)}</div><div class="m"><div><img src="${e(d.a.escudo)}"><b data-cabe>${e(d.a.nome)}</b></div><div class="p">${e(d.placar)}</div><div><img src="${e(d.b.escudo)}"><b data-cabe>${e(d.b.nome)}</b></div></div>
<div class="marca">${MARCA}</div><div class="url">entrelinhasfc.pages.dev</div>`,
  clube: (d) => `<style>${BASE}body{background:linear-gradient(115deg,${cor(d.a.cor)} 0 38%,#0B0B0D 38.2%)}.e{position:absolute;left:78px;top:130px;width:300px;height:300px;object-fit:contain;filter:drop-shadow(0 0 1px rgba(255,255,255,.9)) drop-shadow(0 0 2px rgba(255,255,255,.6))}.t{position:absolute;left:520px;top:96px;right:56px}.t h1{font-size:92px;line-height:1.05}.t p{font-size:32px;opacity:.82;margin-top:14px}.n{display:flex;gap:44px;margin-top:48px}.n b{display:block;font-size:76px;line-height:1}.n span{font-size:26px;opacity:.75}</style>
<img class="e" src="${e(d.a.escudo)}"><div class="t"><h1 data-cabe>${e(d.a.nome)}</h1><p data-cabe>${e(d.sub)}</p><div class="n">${d.numeros.map(([a, b]) => `<div><b>${e(a)}</b><span>${e(b)}</span></div>`).join("")}</div></div>
<div class="marca" style="left:520px">${MARCA}</div>`,
};
const nomeDe = (d, raiz) => {
  const h = createHash("sha1").update(`${VERSAO}${JSON.stringify(d)}`);
  for (const t of [d.a, d.b]) if (t?.escudo && !/^https?:/.test(t.escudo)) { const f = path.join(raiz, t.escudo.split("?")[0]); if (fs.existsSync(f)) h.update(fs.readFileSync(f)); }
  return `${h.digest("hex").slice(0, 14)}.jpg`;
};
/* troca a imagem geral pela da página (e o cartão pequeno pelo grande) */
export const troca = (html, url) => html.replace(/<meta property="og:image" content="[^"]*"\s*\/?>/, `<meta property="og:image" content="${url}" />\n  <meta property="og:image:width" content="1200" />\n  <meta property="og:image:height" content="630" />`)
  .replace(/<meta name="twitter:card" content="[^"]*"\s*\/?>/, '<meta name="twitter:card" content="summary_large_image" />');

async function principal() {
  const SITE = path.resolve(process.argv[2] || "_site"), CACHE = path.resolve(process.argv[3] || `${SITE}.imagens-cache`), LIMITE = Date.now() + (Number(process.env.SEGUNDOS) || 240) * 1000;
  const { site, paginas } = JSON.parse(fs.readFileSync(`${SITE}.imagens.json`, "utf8"));
  const saida = path.join(SITE, "img", "compartilhar");
  fs.mkdirSync(saida, { recursive: true }); fs.mkdirSync(CACHE, { recursive: true });
  const unicas = new Map();
  for (const p of paginas) { p.arq = nomeDe(p.d, SITE); unicas.set(p.arq, p.d); }
  const falta = [...unicas].filter(([arq]) => !fs.existsSync(path.join(CACHE, arq)));
  let feitas = 0, falhas = 0;
  const b = !falta.length ? null : await import("playwright").then(({ chromium }) => chromium.launch({ channel: "chrome" }).catch(() => chromium.launch()))
    .catch((ex) => { console.log(`sem navegador para desenhar, fica a imagem geral: ${String(ex.message).split("\n")[0]}`); return null; });
  if (b) {
    const estilos = ["css/fontes-identidade.css", "css/fontes.css"].map((f) => `<link rel="stylesheet" href="${f}">`).join("");
    const fila = [...falta];
    await Promise.all(Array.from({ length: 4 }, async () => {
      const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
      await p.goto(pathToFileURL(path.join(SITE, "404.html")).href);
      for (let x; (x = fila.shift()) && Date.now() < LIMITE;) {
        const [arq, d] = x;
        try {
          await p.setContent(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">${estilos}</head><body>${modelo[d.tipo](d)}</body></html>`, { waitUntil: "load", timeout: 15000 });
          const ok = await p.evaluate(async () => {
            await document.fonts.load('700 50px "Space Grotesk"'); await document.fonts.ready;
            for (const t of document.querySelectorAll("[data-cabe]")) { let px = parseFloat(getComputedStyle(t).fontSize); while (t.scrollWidth > t.clientWidth && px > 24) t.style.fontSize = `${(px -= 2)}px`; }
            return document.fonts.check('700 50px "Space Grotesk"') && [...document.images].every((i) => i.complete && i.naturalWidth > 0);
          });
          if (!ok) throw new Error("escudo ou fonte não carregou");
          await p.screenshot({ path: path.join(CACHE, arq), type: "jpeg", quality: 88 });
          feitas++;
        } catch (ex) { falhas++; if (falhas < 4) console.log(`imagem ${d.a.nome}: ${String(ex.message).split("\n")[0]}`); }
      }
    }));
    await b.close();
  }
  let trocadas = 0;
  for (const p of paginas) {
    const pronta = path.join(CACHE, p.arq), arq = path.join(SITE, `${p.rel}.html`);
    if (!fs.existsSync(pronta) || !fs.existsSync(arq)) continue;
    fs.copyFileSync(pronta, path.join(saida, p.arq));
    fs.writeFileSync(arq, troca(fs.readFileSync(arq, "utf8"), `${site}img/compartilhar/${p.arq}`));
    trocadas++;
  }
  for (const f of fs.readdirSync(CACHE)) if (f.endsWith(".jpg") && !unicas.has(f)) fs.unlinkSync(path.join(CACHE, f)); // placar antigo não fica guardado
  console.log(`imagens de compartilhamento: ${unicas.size} (${feitas} novas, ${falhas} falharam), ${trocadas} de ${paginas.length} páginas`);
}
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) await principal();
