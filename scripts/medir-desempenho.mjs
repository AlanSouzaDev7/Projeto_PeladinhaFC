/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 1fa4856008 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — mede o carregamento num celular médio (CPU 4x mais lenta, 4G lento: 1,6 Mbps e 150 ms, os mesmos valores
   do Lighthouse para celular), sem instalar nada: só o Playwright do projeto.
     LCP  quando o maior elemento da tela aparece (bom: até 2,5 s)      CLS  quanto a página pula (bom: até 0,1)
     TBT  tempo em que o toque fica preso (bom: até 200 ms)             JS   código lido até a página parar de carregar
   Uso: node scripts/medir-desempenho.mjs [https://endereço] [vezes]
   ========================================================================== */
import { chromium } from "playwright";
const BASE = (process.argv[2] || "https://entrelinhasfc.pages.dev").replace(/\/$/, ""), VEZES = +process.argv[3] || 3;
const PAGINAS = [["início", "/"], ["jogo", "/jogo/vasco-x-vitoria-r38"], ["clube", "/clube/flamengo"], ["jogador", "/jogador/235017-flamengo"], ["janela", "/#/clube/flamengo/mercado"]];
const meio = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
console.log(`${BASE} · mediana de ${VEZES}\n${"página".padEnd(10)}${"LCP".padStart(8)}${"CLS".padStart(8)}${"TBT".padStart(9)}${"JS".padStart(9)}${"na rede".padStart(9)}${"pedidos".padStart(9)}  maior elemento`);
for (const [nome, u] of PAGINAS) {
  const r = [];
  for (let i = 0; i < VEZES; i++) {
    const ctx = await b.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true, locale: "pt-BR", serviceWorkers: "block" });
    const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6e6 / 8) * 0.9, uploadThroughput: (750e3 / 8) * 0.9 });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    let pedidos = 0, rede = 0; const js = new Map(), urls = new Map();
    cdp.on("Network.responseReceived", (e) => { pedidos++; if (/\.js(\?|$)/.test(e.response.url)) urls.set(e.requestId, e.response.url); });
    cdp.on("Network.dataReceived", (e) => { if (urls.has(e.requestId)) js.set(e.requestId, (js.get(e.requestId) || 0) + e.dataLength); });
    cdp.on("Network.loadingFinished", (e) => { rede += e.encodedDataLength; });
    await p.addInitScript(() => {
      window.__m = { lcp: 0, cls: 0, tbt: 0, el: "" };
      new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__m.lcp = e.startTime; window.__m.el = e.element ? `${e.element.tagName.toLowerCase()}.${String(e.element.className).split(" ")[0]}` : e.url; } }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.tbt += Math.max(0, e.duration - 50); }).observe({ type: "longtask", buffered: true });
    });
    await p.goto(BASE + u, { waitUntil: "load", timeout: 90000 }).catch(() => {});
    const noLoad = [...js.values()].reduce((s, x) => s + x, 0);
    await p.waitForTimeout(5000);
    r.push({ ...(await p.evaluate(() => window.__m)), js: noLoad, rede, pedidos });
    await ctx.close();
  }
  const m = (k) => meio(r.map((x) => x[k]));
  console.log(`${nome.padEnd(10)}${`${(m("lcp") / 1000).toFixed(1)} s`.padStart(8)}${m("cls").toFixed(3).padStart(8)}${`${Math.round(m("tbt"))} ms`.padStart(9)}${`${Math.round(m("js") / 1024)} KB`.padStart(9)}${`${Math.round(m("rede") / 1024)} KB`.padStart(9)}${String(m("pedidos")).padStart(9)}  ${r.at(-1).el}`);
}
await b.close();
