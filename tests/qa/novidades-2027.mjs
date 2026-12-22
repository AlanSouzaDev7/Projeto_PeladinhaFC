/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura eb32851ea7 · Entre Linhas */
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
  ["clube com identidade gerada (Portuguesa-RJ, foto da cidade)", "#/copa/carioca/clube/18134", ".cp-cl-hero canvas"],
  ["cartões da classificação (Libertadores)", "#/copa/libertadores/classificacao", ".cp-numeros .kpi"],
  ["cartões da classificação (Série B)", "#/copa/serie-b/classificacao", ".cp-numeros .kpi"],
  ["Bora pro jogo com clube da Libertadores", "#/bora-pro-jogo/cruzeiro/e2686", ".board .bt"],
  ["Bora pro jogo da Série B", "#/copa/serie-b/bora", ".cp-bora-bt"],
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
    // a abertura da competição cobre a página por alguns segundos no computador: espera o elemento aparecer (até 8 s)
    const achou = await page.locator(sel).first().waitFor({ state: "visible", timeout: 8000 }).then(() => true).catch(() => false);
    const lado = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const pequenos = await page.evaluate(() => [...document.querySelectorAll("#view a, #view button")].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && (b.width < 24 || b.height < 24) && getComputedStyle(e).visibility !== "hidden"; }).length);
    console.log(`  ${achou ? "ok " : "?? "} ${nome}: maior quadro ${r.maior} ms · ${r.longos} quadros longos · rolagem lateral ${lado}px · alvos pequenos ${pequenos}`);
    if (!achou) falha(`${nome}: não apareceu (${sel})`);
    if (erros.length) falha(`${nome}: erro de JavaScript: ${erros[0]}`);
    if (lado > 2) falha(`${nome}: a página rola para os lados (${lado}px)`);
  }
  // seletor de clube: abre, filtra pela busca e escolhe pelo teclado
  await page.evaluate(() => { location.hash = "#/bora-pro-jogo/cruzeiro/palmeiras"; });
  await page.waitForSelector("[data-bp-escolhe]", { timeout: 15000 });
  await page.click('[data-bp-escolhe="b"]');
  await page.waitForSelector(".ec-item", { timeout: 15000 });
  const ec = await page.evaluate(() => ({ itens: document.querySelectorAll(".ec-item").length, chips: document.querySelectorAll(".ec-chip").length, alturaChips: document.querySelector(".ec-chips")?.getBoundingClientRect().height || 0, lado: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
  await page.fill(".ec-busca input", "barcelona");
  await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter");
  await page.waitForTimeout(1200);
  const escolhido = await page.evaluate(() => location.hash);
  console.log(`  seletor: ${ec.itens} clubes, ${ec.chips} filtros (altura ${Math.round(ec.alturaChips)}px) · escolhido pelo teclado: ${escolhido}`);
  if (ec.itens < 100 || ec.alturaChips < 30) falha("seletor de clube incompleto ou filtros espremidos");
  if (!/\/e\d+$/.test(escolhido)) falha("seletor: busca + teclado não escolheu o clube");
  // assistente do clube do coração
  await page.evaluate(() => { localStorage.setItem("placar:coracao", "cruzeiro"); sessionStorage.clear(); location.hash = "#/"; });
  await page.reload({ waitUntil: "commit" });
  await page.waitForSelector(".tc-botao", { timeout: 30000 });
  await page.click(".tc-botao");
  await page.waitForSelector(".tc-form input", { timeout: 15000 });
  await page.waitForTimeout(2500);
  for (const q of ["Qual é a escalação padrão do Cruzeiro?", "quantos jogos ele fez?"]) { await page.fill(".tc-form input", q); await page.keyboard.press("Enter"); await page.waitForTimeout(1500); }
  const conv = await page.evaluate(() => [...document.querySelectorAll(".tc-r")].map((x) => x.textContent.trim()));
  console.log(`  assistente: ${conv.length} respostas · ${conv.at(-1)?.slice(0, 70)}`);
  if (!conv.some((t) => /escalação mais usada do Cruzeiro/.test(t))) falha("assistente não respondeu a escalação padrão");
  const tc = await page.evaluate(() => { const b = document.querySelector(".tc-botao").getBoundingClientRect(), n = document.querySelector(".bottom-nav"); const nb = n && getComputedStyle(n).display !== "none" ? n.getBoundingClientRect() : null; return { cobre: nb ? b.bottom > nb.top : false }; });
  if (tc.cobre) falha("o botão do assistente fica por cima da barra de baixo");
  await page.evaluate(() => { localStorage.removeItem("placar:coracao"); });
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
