/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura d5c3f3e17a · Entre Linhas */
/* ==========================================================================
   Entre Linhas — cartões grudados: percorre o site como um visitante (clubes do Brasil e de fora, ligas, copas, jogos,
   cada aba) e acusa todo par de cartões, um em cima do outro, com menos de 12 px entre eles ou um sobre o outro, e
   cartões lado a lado com o topo desalinhado.
   Parte de algumas páginas e segue os links que acha nelas, até LIMITE páginas por largura.
   Uso: BASE=http://127.0.0.1:8775 node tests/mobile/respiro.mjs   (LARGURAS=1366,375 LIMITE=140 por padrão)
   ========================================================================== */
import { chromium } from "playwright";

const BASE = process.env.BASE || "http://127.0.0.1:8775";
const LARGURAS = (process.env.LARGURAS || "1366,375").split(",").map(Number), LIMITE = +(process.env.LIMITE || 140);
const INICIO = ["#/", "#/tabela", "#/clubes", "#/simulador", "#/bolao", "#/bora-pro-jogo", "#/sobre", "#/widgets", "#/status", "#/copa/mundo",
  "#/clube/cruzeiro", "#/clube/flamengo/elenco", "#/clube/palmeiras/partidas", "#/partida/cruzeiro-x-internacional-r38",
  "#/copa/libertadores", "#/copa/copa-do-brasil", "#/copa/serie-b", "#/copa/serie-c", "#/copa/serie-d", "#/copa/paulistao",
  "#/copa/premier-league", "#/copa/laliga", "#/copa/serie-a-italia", "#/copa/bundesliga", "#/copa/ligue-1", "#/copa/liga-portugal",
  "#/copa/saudi-pro-league", "#/copa/mls", "#/copa/liga-argentina", "#/copa/champions-league", "#/copa/fa-cup",
  "#/tabela/campeonato/premier-league", "#/tabela/campeonato/libertadores", "#/tabela/campeonato/copa-do-brasil", "#/tabela/campeonato/serie-b",
  "#/clube/bayern-de-munique", "#/clube/arsenal", "#/jogador/253989-manchester-city", "#/tecnico/mikel-arteta", "#/tecnico/artur-jorge",
  "#/tecnico/frank-lampard/comparar/artur-jorge", "#/bora-pro-jogo/flamengo/palmeiras"];
// de cada tipo de página, quantas no máximo (o resto é igual por dentro)
const TIPOS = [[/^#\/clube\/[^/]+$/, 14], [/^#\/clube\/[^/]+\/[^/]+$/, 30], [/^#\/copa\/[^/]+\/clube\//, 24], [/^#\/copa\/[^/]+\/jogo\//, 16],
  [/^#\/partida\//, 8], [/^#\/copa\/[^/]+\/(classificacao|jogos|rankings|clubes|chave|simulador|bora)/, 40], [/^#\/copa\/[^/]+$/, 40], [/^#\/rodada\//, 3], [/^#\/jogador\//, 6], [/^#\/tabela\/campeonato\//, 30]];
const tipoDe = (h) => TIPOS.findIndex(([re]) => re.test(h));

const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
let total = 0, ruins = 0;
for (const w of LARGURAS) {
  const fila = [...INICIO], vistos = new Set(fila), porTipo = new Map();
  const p = await b.newPage({ viewport: { width: w, height: 900 }, reducedMotion: "reduce" });
  p.on("dialog", (d) => d.dismiss());
  let n = 0;
  while (fila.length && n < LIMITE) {
    const r = fila.shift(); n++;
    try { await p.goto(`${BASE}/?s=${Date.now()}${r}`, { waitUntil: "load", timeout: 30000 }); } catch { continue; }
    await p.waitForTimeout(2600);
    const res = await p.evaluate(() => {
      document.querySelectorAll(".reveal").forEach((e) => e.classList.add("seen"));
      const vis = (e) => { const s = getComputedStyle(e); return e.offsetParent !== null && s.visibility !== "hidden" && +s.opacity > 0; };
      const cards = [...document.querySelectorAll(".card")].filter((c) => vis(c) && !c.parentElement.closest(".card") && c.getBoundingClientRect().height > 8);
      const nome = (c) => (c.querySelector(".card-h")?.textContent || c.className).trim().replace(/\s+/g, " ").slice(0, 34);
      const achados = [];
      for (const a of cards) for (const c of cards) {
        if (a === c) continue;
        const A = a.getBoundingClientRect(), B = c.getBoundingClientRect(), sob = Math.min(A.right, B.right) - Math.max(A.left, B.left);
        if (sob < Math.min(A.width, B.width) * 0.5) continue;
        const gap = B.top - A.bottom;
        if (B.top > A.top && gap < 11.5 && gap > -A.height * 0.9) achados.push(`${gap.toFixed(0)} px: "${nome(a)}" → "${nome(c)}"`);
      }
      // e o contrário: cartões lado a lado (mesmo pai) com o topo desalinhado por uma margem que não devia estar ali
      for (const a of cards) for (const c of cards) {
        if (a === c || a.parentElement !== c.parentElement) continue;
        const A = a.getBoundingClientRect(), B = c.getBoundingClientRect();
        if (A.right <= B.left + 2 && Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > 40 && Math.abs(A.top - B.top) > 1.5 && Math.abs(A.top - B.top) < 30) achados.push(`desalinhados ${Math.abs(A.top - B.top).toFixed(0)} px: "${nome(a)}" | "${nome(c)}"`);
      }
      const links = [...new Set([...document.querySelectorAll('a[href^="#/"]')].map((a) => a.getAttribute("href").split("?")[0]))];
      return { achados, links };
    });
    total++;
    if (res.achados.length) { ruins++; console.log(`FALHOU · ${w}px · ${r}\n  ${res.achados.slice(0, 8).join("\n  ")}`); }
    for (const h of res.links) {
      if (vistos.has(h)) continue;
      const t = tipoDe(h); if (t < 0) continue;
      const q = porTipo.get(t) || 0; if (q >= TIPOS[t][1]) continue;
      porTipo.set(t, q + 1); vistos.add(h); fila.push(h);
    }
  }
  await p.close();
}
await b.close();
console.log(`\n${total - ruins} de ${total} páginas sem cartões grudados (${LARGURAS.join(" e ")} px)`);
process.exit(ruins ? 1 : 0);
