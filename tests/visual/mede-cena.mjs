/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 08258715a6 · Entre Linhas */
import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--ignore-gpu-blocklist"] }).catch(() => chromium.launch());
for (const [nome, q] of [["com mescla", ""], ["sem mescla", "?semmescla"]]) for (const w of [1366, 390]) {
  const p = await b.newPage({ viewport: { width: w, height: 860 }, deviceScaleFactor: w < 700 ? 2 : 1 });
  await p.goto(`http://127.0.0.1:8775/${q}#/clube/arsenal`, { waitUntil: "load" });
  await p.waitForSelector("canvas[data-hero-scene]"); await p.waitForTimeout(2500);
  const r = await p.evaluate(async () => new Promise((ok) => { const ts = []; let n = 0; const f = (t) => { ts.push(t); if (++n < 120) requestAnimationFrame(f); else { const d = ts.slice(1).map((v, i) => v - ts[i]).sort((a, b) => a - b); const st = document.querySelector("canvas[data-hero-scene]").__stage; ok({ med: d[d.length >> 1], p95: d[Math.floor(d.length * 0.95)], eco: !!st.lowPower }); } }; requestAnimationFrame(f); }));
  console.log(`${nome} · ${w}px: intervalo mediano ${r.med.toFixed(1)} ms, 95% ${r.p95.toFixed(1)} ms, modo econômico ${r.eco}`);
  await p.close();
}
await b.close();
