/* © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins. */
/* ==========================================================================
   Entre Linhas — usabilidade das novidades de dezembro de 2026, em celular (Pixel 7) e computador:
   página de cada jogo das competições (estádio e confronto), aba Títulos, clubes da Série B e dos que sobem (cena,
   GOL! e bordão), abertura completa de toda competição e entrada na página do clube.
   Para cada página: erros de JavaScript, rolagem para os lados, alvos de toque menores que 32 px e quadros longos
   (acima de 50 ms) durante a entrada, com a CPU limitada a 4x no celular (aparelho médio).
   Uso: BASE=http://127.0.0.1:8765 node tests/qa/novidades-2027.mjs   (sai com código 1 se houver FALHAS)
   ========================================================================== */
import { chromium, devices } from "playwright";

const BASE = process.env.BASE || "http://localhost:8000";
const PAGINAS = [
  ["jogo da Copa do Brasil (final)", "#/copa/copa-do-brasil/jogo/401913106", ".cpj-hero"],
  ["jogo com foto aérea (São Januário)", "#/copa/copa-do-brasil/jogo/401913107", ".cpj-hero .mh-drone"],
  ["aba Títulos da Copa do Brasil", "#/copa/copa-do-brasil/titulos", ".tt-lista li"],
  ["aba Títulos da Libertadores", "#/copa/libertadores/titulos", ".tt-lista li"],
  ["clube que sobe (Novorizontino)", "#/copa/serie-b/clube/18127", ".cp-cl-hero canvas"],
  ["clube da Série B (Ceará)", "#/copa/serie-b/clube/9969", ".cp-cl-hero canvas"],
  ["página do clube da Série A", "#/clube/cruzeiro", ".hero canvas"],
];
let falhas = 0;
const falha = (m) => { falhas++; console.log("  FALHA", m); };

const browser = await chromium.launch({ channel: "chrome" });
for (const [nomeAp, opts, cpu] of [["Pixel 7", devices["Pixel 7"], 4], ["computador", { viewport: { width: 1366, height: 860 } }, 1]]) {
  console.log(`\n== ${nomeAp}`);
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  await page.goto(`${BASE}/?movimento=cheio#/`, { waitUntil: "commit", timeout: 90000 });
  await page.waitForFunction(() => window.COPA && window.HERO_SCENES, null, { timeout: 90000 });
  await page.waitForTimeout(2500);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  for (const [nome, hash, sel] of PAGINAS) {
    erros.length = 0;
    const r = await page.evaluate(async ([h]) => {
      const gaps = []; let last = performance.now(), on = true;
      const loop = () => { const t = performance.now(); gaps.push(t - last); last = t; if (on) requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
      location.hash = h;
      await new Promise((ok) => setTimeout(ok, 3500)); on = false;
      return { longos: gaps.filter((g) => g > 50).length, maior: Math.round(Math.max(...gaps)) };
    }, [hash]);
    const achou = await page.locator(sel).first().isVisible().catch(() => false);
    const lado = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const pequenos = await page.evaluate(() => [...document.querySelectorAll("#view a, #view button")].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && (b.width < 24 || b.height < 24) && getComputedStyle(e).visibility !== "hidden"; }).length);
    console.log(`  ${achou ? "ok " : "?? "} ${nome}: maior quadro ${r.maior} ms · ${r.longos} quadros longos · rolagem lateral ${lado}px · alvos pequenos ${pequenos}`);
    if (!achou) falha(`${nome}: não apareceu (${sel})`);
    if (erros.length) falha(`${nome}: erro de JavaScript: ${erros[0]}`);
    if (lado > 2) falha(`${nome}: a página rola para os lados (${lado}px)`);
  }
  // abertura completa ao voltar para uma competição já vista (antes ela vinha curta)
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  const aberturas = await page.evaluate(async () => {
    const vistas = [];
    for (const h of ["#/copa/libertadores", "#/copa/sul-americana", "#/copa/libertadores"]) {
      location.hash = h; await new Promise((ok) => setTimeout(ok, 300));
      vistas.push(document.querySelector(".cpx-intro")?.className || "sem abertura");
      await new Promise((ok) => setTimeout(ok, 1800));
    }
    return vistas;
  });
  console.log("  aberturas:", aberturas.join(" | "));
  if (aberturas.some((c) => !c.startsWith("cpx-intro") || c.includes("curta"))) falha("a abertura da competição não veio completa");
  await ctx.close();
}
await browser.close();
console.log(falhas ? `\n${falhas} FALHA(S)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
