/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 68398d17cf · Entre Linhas */
/* Vídeo da cidade na página do clube: toca em conexão boa; em internet lenta ou com economia de dados fica a foto, com o
   crédito da foto, e o vídeo nem é pedido. Uso: BASE=http://127.0.0.1:8775 node tests/mobile/video-rede.mjs */
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://127.0.0.1:8775";
const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
let falhas = 0;
for (const [nome, mbps, economia, esperaVideo] of [["conexão boa", 0, false, true], ["4G bom (8 Mbps, arquivos dividindo a conexão)", 8, false, true], ["4G lento", 1.5, false, false], ["economia de dados", 0, true, false]]) {
  const ctx = await b.newContext({ viewport: { width: 412, height: 823 }, isMobile: true, hasTouch: true, serviceWorkers: "block" }), p = await ctx.newPage(), videos = [], erros = [];
  if (economia) await p.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true, effectiveType: "4g", addEventListener() {} } }));
  if (mbps) { const c = await ctx.newCDPSession(p); await c.send("Network.enable"); await c.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (mbps * 1e6) / 8, uploadThroughput: 80000 }); }
  p.on("request", (r) => { if (/\.mp4/.test(r.url())) videos.push(r.url()); });
  p.on("pageerror", (e) => erros.push(e.message));
  await p.goto(`${BASE}/#/clube/flamengo`, { waitUntil: "load" }); await p.waitForSelector(".hero-credit", { timeout: 60000 }); await p.waitForTimeout(6000);
  const r = await p.evaluate(() => ({ credito: document.querySelector(".hero-credit").textContent, tag: !!document.querySelector(".hero-video"), pintado: (() => { const c = document.querySelector(".hero-canvas"), d = c.getContext("2d")?.getImageData(0, 0, c.width, c.height).data; if (!d) return true; let n = 0; for (let i = 3; i < d.length; i += 4001 * 4) n += d[i] > 0; return n > 5; })() }));
  const certo = esperaVideo ? videos.length > 0 && /^Vídeo/.test(r.credito) : !videos.length && /^Foto/.test(r.credito) && !r.tag && r.pintado;
  if (!certo || erros.length) falhas++;
  console.log(`${certo && !erros.length ? "ok    " : "FALHOU"} · ${nome}: ${videos.length ? "vídeo" : "foto"} (${r.credito.slice(0, 60)})${erros.length ? ` ${erros[0]}` : ""}`);
  if (!mbps && !economia) { // visitas repetidas, quase tudo no cache: continua com vídeo, mesmo se o navegador estimar uma rede lenta
    await p.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: false, effectiveType: "4g", downlink: 1.5, addEventListener() {} } }));
    const ruins = [], lista = ["santos", "bahia", "botafogo", "gremio", "palmeiras", "remo"];
    for (const c of lista) {
      await p.goto(`${BASE}/?v=${c}#/clube/${c}`, { waitUntil: "load" }); await p.waitForSelector(".hero-credit", { timeout: 20000 }); await p.waitForTimeout(800);
      if (!/^Vídeo/.test(await p.textContent(".hero-credit"))) ruins.push(c);
    }
    if (ruins.length) falhas++;
    console.log(`${ruins.length ? "FALHOU" : "ok    "} · visitas repetidas, quase tudo no cache: vídeo nos ${lista.length} clubes${ruins.length ? `, menos ${ruins.join(", ")}` : ""}`);
  }
  await ctx.close();
}
await b.close();
console.log(falhas ? `${falhas} falha(s)` : "Vídeo e foto conforme a conexão: tudo certo.");
process.exit(falhas ? 1 : 0);
