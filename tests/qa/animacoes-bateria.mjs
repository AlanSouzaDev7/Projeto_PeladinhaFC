/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 482969dafa · Entre Linhas */
/* ==========================================================================
   Entre Linhas — bateria de animações: cada animação do site medida sozinha, num celular simulado (390x844) com a CPU
   4x mais lenta (Android intermediário) ou 6x ("fraco", aparelho de entrada), e opcionalmente SOB CARGA ("carga"):
     · tráfego alto no servidor: 64 conexões simultâneas pedindo os arquivos de dados sem parar durante a medição;
     · aparelho ocupado: mais 5 abas do site abertas em páginas pesadas, todas animando ao mesmo tempo.
   Para cada animação, duas visões:
     · o que o OLHO vê: quadros que chegaram à tela e quadros perdidos enquanto havia animação (rastreamento do Chrome,
       o mesmo "dropped frames" do DevTools): é a fluidez real, inclusive das animações que rodam na GPU;
     · a thread principal: quadros de requestAnimationFrame acima de 50 ms (tranco), p95, tarefas longas e animações
       que repintam (mexem em algo além de transform/opacity). Mostra onde o JavaScript ou o layout seguram a página.
   Critério (CPU 4x): no máximo 10% de quadros perdidos durante a animação (6x: 20%). É SIMULAÇÃO no Chrome do
   computador, não medição em aparelho físico.
   Uso: BASE=http://localhost:5173 node tests/qa/animacoes-bateria.mjs [rotulo] [fraco] [carga]
   ========================================================================== */
import { chromium } from "playwright";
import http from "node:http";
import { writeFileSync, mkdirSync } from "node:fs";

const BASE = process.env.BASE || "http://localhost:5173";
const ROTULO = process.argv[2] || "bateria", FRACO = process.argv.includes("fraco"), CARGA = process.argv.includes("carga");
const CPU = +process.env.CPU || (FRACO ? 6 : 4); // CPU=1: computador sem freio (para comparar)
const OUT = new URL("./out/", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");
mkdirSync(OUT, { recursive: true });

/* ---------- tráfego alto: 64 conexões pedindo dados o tempo todo ---------- */
let trafego = null;
function ligaTrafego() {
  const u = new URL(BASE), agente = new http.Agent({ keepAlive: true, maxSockets: 64 });
  const alvos = ["/dados/live-data.json", "/js/squads.js", "/js/player-stats.js", "/index.html", "/css/paginas.css", "/js/app.js"];
  const st = { pedidos: 0, erros: 0, ms: [], vivo: true };
  const um = () => {
    if (!st.vivo) return;
    const t0 = performance.now();
    const req = http.get({ host: u.hostname, port: u.port, path: alvos[st.pedidos % alvos.length], agent: agente }, (r) => {
      r.resume(); r.on("end", () => { st.pedidos++; st.ms.push(performance.now() - t0); um(); });
    });
    req.on("error", () => { st.erros++; setTimeout(um, 50); });
  };
  for (let i = 0; i < 64; i++) um();
  return { st, para: () => { st.vivo = false; agente.destroy(); } };
}

const b = await chromium.launch({ channel: "chrome" });
const novoCtx = (extra = {}) => b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: "pt-BR", ...extra });
const medidor = () => {
  window.__q = { frames: [], longas: [] };
  let ult = performance.now();
  const f = (t) => { window.__q.frames.push(t - ult); ult = t; requestAnimationFrame(f); };
  requestAnimationFrame(f);
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__q.longas.push(e.duration); }).observe({ type: "longtask", buffered: true }); } catch { /* sem suporte */ }
};
const ctx = await novoCtx();
await ctx.addInitScript(medidor);
// CSSX="regras": CSS extra em todas as páginas (para achar qual efeito pesa, um por vez)
if (process.env.CSSX) await ctx.addInitScript((c) => addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = c; document.head.appendChild(s); }), process.env.CSSX);
// LEVE=1: já abre no modo leve (o que o site liga sozinho quando o aparelho engasga; js/movimento.js)
if (process.env.LEVE) await ctx.addInitScript(() => document.documentElement.classList.add("motion-leve"));

// aparelho ocupado: abas extras em páginas pesadas (mesmo navegador = mesma CPU)
const extras = [];
if (CARGA) {
  for (const h of ["#/clube/palmeiras", "#/partida/corinthians-x-botafogo-r35", "#/clube/corinthians", "#/", "#/copa/libertadores"]) {
    const p = await ctx.newPage(); await p.goto(`${BASE}/${h}`, { waitUntil: "load" }).catch(() => {}); extras.push(p);
  }
  trafego = ligaTrafego();
}

const cdpDe = new WeakMap();
async function abre(hash, ctxUsado = ctx) {
  const p = await ctxUsado.newPage();
  const cdp = await ctxUsado.newCDPSession(p);
  cdpDe.set(p, cdp);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });
  await p.goto(`${BASE}/${hash}`, { waitUntil: "load", timeout: 90000 });
  await p.waitForTimeout(2200);
  return p;
}
const zera = (p) => p.evaluate(() => { window.__q.frames = []; window.__q.longas = []; });
const repintam = (p) => p.evaluate(() => {
  const ok = new Set(["transform", "opacity", "offset", "composite", "easing", "computedOffset", "translate", "scale", "rotate", "clipPath", "clip-path"]);
  const l = new Set();
  for (const a of document.getAnimations()) {
    if (a.playState !== "running") continue;
    for (const k of a.effect?.getKeyframes?.() || []) for (const pr of Object.keys(k)) if (!ok.has(pr)) l.add(`${a.animationName || a.transitionProperty || "js"}:${pr}`);
    if (a.transitionProperty && !ok.has(a.transitionProperty)) l.add(`transição:${a.transitionProperty}`);
  }
  return [...l];
});
// quadros que chegaram à tela (PipelineReporter do compositor): apresentados e perdidos enquanto havia animação
async function rastreia(cdp, fn) {
  const ev = [];
  const coleta = (d) => ev.push(...d.value);
  cdp.on("Tracing.dataCollected", coleta);
  const fim = new Promise((r) => cdp.once("Tracing.tracingComplete", r));
  await cdp.send("Tracing.start", { categories: "cc,benchmark", transferMode: "ReportEvents" });
  await fn();
  await cdp.send("Tracing.end"); await fim;
  cdp.off("Tracing.dataCollected", coleta);
  let vistos = 0, perdidos = 0;
  for (const e of ev) {
    const f = e.name === "PipelineReporter" && e.ph === "b" && e.args?.frame_reporter;
    if (!f || !(f.affects_smoothness || f.has_compositor_animation || f.has_main_animation)) continue;
    if (/PRESENTED/.test(f.state)) vistos++; else if (/DROPPED/.test(f.state)) perdidos++;
  }
  return { vistos, perdidos };
}
async function mede(p, nome, dispara, janela) {
  await zera(p);
  let rep = [];
  const cdp = cdpDe.get(p);
  let olho = { vistos: 0, perdidos: 0 };
  const corre = async () => {
  await dispara(p);
  const meio = p.waitForTimeout(Math.min(janela / 2, 600)).then(() => repintam(p)).then((r) => (rep = r)).catch(() => {});
  await p.waitForTimeout(janela);
  await meio;
  };
  if (cdp) olho = await rastreia(cdp, corre); else await corre();
  const q = await p.evaluate(() => window.__q);
  const fr = q.frames.filter((x) => x < 3000).sort((a, b) => a - b);
  const r = {
    animacao: nome, quadros: fr.length, meioQuadro: fr.filter((x) => x > 33.4).length, trancos: fr.filter((x) => x > 50).length,
    p95: Math.round(fr[Math.floor(fr.length * 0.95)] || 0), pior: Math.round(fr.at(-1) || 0), longas: q.longas.length,
    bloqueio: Math.round(q.longas.reduce((t, x) => t + Math.max(0, x - 50), 0)), repintam: rep,
    vistos: olho.vistos, perdidos: olho.perdidos, pctPerdidos: olho.vistos + olho.perdidos ? Math.round((100 * olho.perdidos) / (olho.vistos + olho.perdidos)) : 0,
  };
  r.ok = r.pctPerdidos <= (FRACO ? 20 : 10);
  console.log(`${r.ok ? "ok    " : "LENTO "} ${nome.padEnd(22)} tela ${String(r.vistos).padStart(3)} vistos/${String(r.perdidos).padStart(3)} perdidos (${String(r.pctPerdidos).padStart(2)}%) · rAF quadros ${String(r.quadros).padStart(3)} · >33ms ${String(r.meioQuadro).padStart(3)} · >50ms ${String(r.trancos).padStart(2)} · p95 ${String(r.p95).padStart(3)} · pior ${String(r.pior).padStart(4)} · longas ${r.longas} (${r.bloqueio} ms)${rep.length ? ` · repinta ${rep.slice(0, 4).join(", ")}` : ""}`);
  return r;
}

const res = [];
// cada cena roda REPETE vezes (padrão 3), sempre numa aba nova; vale a mediana dos quadros perdidos (o computador tem ruído)
const REPETE = Math.max(1, +(process.env.REPETE || 3));
// SO=nome1,nome2 roda só essas cenas (para comparar uma mudança sem esperar a bateria inteira)
const SO = process.env.SO ? process.env.SO.split(",") : null;
const cena = async (hash, nome, dispara, janela, ctxUsado) => {
  if (SO && !SO.includes(nome)) return;
  const vezes = [];
  for (let k = 0; k < REPETE; k++) {
    const p = await abre(hash, ctxUsado);
    try { vezes.push(await mede(p, REPETE > 1 ? `${nome} #${k + 1}` : nome, dispara, janela)); } catch (e) { console.log(`ERRO   ${nome}: ${e.message.split("\n")[0]}`); vezes.push({ animacao: nome, ok: false, erro: e.message, pctPerdidos: 100 }); }
    await p.close();
  }
  const med = vezes.slice().sort((a, b) => a.pctPerdidos - b.pctPerdidos)[Math.floor(vezes.length / 2)];
  res.push({ ...med, animacao: nome, rodadas: vezes.map((v) => v.pctPerdidos) });
  if (REPETE > 1) console.log(`  => ${med.ok ? "FLUIDA" : "LENTA "} ${nome}: mediana ${med.pctPerdidos}% de quadros perdidos (rodadas: ${vezes.map((v) => `${v.pctPerdidos}%`).join(", ")})`);
};

await cena("#/tabela", "abertura-competicao", (p) => p.evaluate(() => { sessionStorage.removeItem("placar:intros"); location.hash = "#/copa/libertadores"; }), 2200);
await cena("#/copa/serie-b", "troca-de-serie", (p) => p.locator('.cpx-series a[href="#/copa/serie-c"]').click(), 1400);
await cena("#/copa/serie-c", "troca-de-serie-volta", (p) => p.locator('.cpx-series a[href="#/"]').click(), 1400);
await cena("#/tabela", "cortina-do-clube", (p) => p.evaluate(() => { location.hash = "#/clube/flamengo"; }), 3200);
await cena("#/clube/flamengo", "gol-do-clube", (p) => p.locator(".gb").first().click({ timeout: 5000 }), 3400);
await cena("#/clube/cruzeiro", "cena-do-clube", async () => {}, 3000);
await cena("#/tabela", "escudos-da-partida", (p) => p.evaluate(() => { location.hash = "#/partida/corinthians-x-botafogo-r35"; }), 2200);
await cena("#/", "faixa-de-noticias", async () => {}, 3000);
await cena("#/", "troca-de-pagina", (p) => p.locator('.bottom-nav a[href="#/tabela"]').click(), 1500);
await cena("#/", "rolagem", async (p) => { for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, 420); await p.waitForTimeout(180); } }, 2000);
await cena("#/copa/estaduais", "trilho-de-competicoes", (p) => p.locator('.cp-bar-i[data-cp-ir="copa-do-brasil"]').click(), 2000);
// abertura do app (camada nativa ligada pelo user agent)
const ctxApp = await novoCtx({ userAgent: "Mozilla/5.0 (Linux; Android 16) Chrome/140 Mobile CazeStatsApp/3.1.0" });
await ctxApp.addInitScript(medidor);
{
  const p = await ctxApp.newPage();
  const cdp = await ctxApp.newCDPSession(p);
  cdpDe.set(p, cdp);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });
  await p.goto(`${BASE}/#/`, { waitUntil: "domcontentloaded" });
  res.push(await mede(p, "abertura-do-app", async () => {}, 3000));
  await p.close();
}

if (trafego) trafego.para();
for (const p of extras) await p.close();
await b.close();

const lentos = res.filter((r) => !r.ok);
const ms = trafego ? trafego.st.ms.sort((a, b) => a - b) : [];
const resumoTrafego = trafego ? { pedidos: trafego.st.pedidos, erros: trafego.st.erros, p50: Math.round(ms[Math.floor(ms.length / 2)] || 0), p95: Math.round(ms[Math.floor(ms.length * 0.95)] || 0) } : null;
console.log(`\n${res.length - lentos.length} de ${res.length} animações fluidas (CPU ${CPU}x${CARGA ? ", sob carga" : ""})${resumoTrafego ? ` · tráfego: ${resumoTrafego.pedidos} pedidos, ${resumoTrafego.erros} erros, p50 ${resumoTrafego.p50} ms, p95 ${resumoTrafego.p95} ms` : ""}`);
writeFileSync(`${OUT}bateria-${ROTULO}${FRACO ? "-fraco" : ""}${CARGA ? "-carga" : ""}.json`, JSON.stringify({ quando: new Date().toISOString(), cpu: CPU, carga: CARGA, trafego: resumoTrafego, res }, null, 2));
process.exitCode = lentos.length ? 1 : 0;
