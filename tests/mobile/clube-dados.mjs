/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 2993e88ce1 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — números e datas da página do clube (plano de melhorias, K1 a K8) e bugs da Janela (J1 a J3)
   Uso: BASE=http://127.0.0.1:8771 node tests/mobile/clube-dados.mjs   (sem o banco: as respostas do Worker são simuladas)
   ========================================================================== */
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://127.0.0.1:5173";
const res = [];
const ok = (c, nome, extra = "") => { res.push(!!c); console.log(`${c ? "ok    " : "FALHOU"} · ${nome}${extra ? ` (${extra})` : ""}`); };
const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const jogo = (id, data, gc, gf, estado, fora = "Madureira") => ({ id, liga: "bra.1", competicao: "Carioca", temporada: data.slice(0, 4), data, hora: null, fase: null, casa_id: "flamengo", casa: "Flamengo", fora_id: "espn:1", fora, gols_casa: gc, gols_fora: gf, pen_casa: null, pen_fora: null, estado, local: null });
const amanha = new Date(Date.now() + 20 * 86400e3).toISOString().slice(0, 10);

for (const [dev, viewport] of [["PC", { width: 1366, height: 900 }], ["celular", { width: 390, height: 844 }]]) {
  const ctx = await b.newContext({ viewport, locale: "pt-BR", timezoneId: "America/Sao_Paulo", reducedMotion: "reduce", serviceWorkers: "block" });
  await ctx.route(/workers\.dev\//, (r) => r.fulfill({ status: 404, body: "" }));
  await ctx.route(/workers\.dev\/jogos/, (r) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" },
    body: JSON.stringify({ jogos: r.request().url().includes("temporada=2026") ? [jogo("900001", amanha, 0, 0, "post"), jogo("900002", "2026-11-04", 3, 1, "post", "Grêmio")] : [] }) }));
  await ctx.route(/espn\.com\/apis/, (r) => r.abort());
  const p = await ctx.newPage(), erros = [];
  p.on("pageerror", (e) => erros.push(e.message));
  const vai = async (rota, espera) => { await p.goto(`${BASE}/?x=${Math.random()}#/${rota}`, { waitUntil: "domcontentloaded" }); await p.waitForSelector(espera, { timeout: 40000 }); };

  // K1: jogo futuro marcado como encerrado não é resultado
  await vai("clube/flamengo/historico", ".hs-lista");
  const h = await p.evaluate(() => ({ jogos: document.querySelector(".hs-resumo b").textContent, lista: document.querySelector(".hs-lista").innerText }));
  ok(h.jogos === "1" && !/Madureira/.test(h.lista) && /Grêmio/.test(h.lista), `${dev}: jogo futuro fora do histórico`, JSON.stringify(h.jogos));

  // K2 e K6: próximo jogo com data futura; campeonato encerrado sem previsão nem pendurados
  await vai("clube/flamengo", "[data-proximo]:not([hidden]) .derby");
  const g = await p.evaluate(() => {
    const px = document.querySelector("[data-proximo]").innerText, hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
    const m = /(\d\d)\/(\d\d)\/(\d{4})/.exec(px);
    return { px, futuro: !!m && `${m[3]}-${m[2]}-${m[1]}` >= hoje, fim: window.PD.encerrado(), previsao: !!document.querySelector("[data-pv-clube]"), campeao: document.querySelector("[data-fim-temporada]")?.textContent || "", pend: !!document.querySelector(".ps-pend"), kpi: document.querySelector('[data-live="kpis"]').innerText,
      med: [...document.querySelectorAll(".season-grid b")].map((x) => x.textContent) };
  });
  ok(g.futuro, `${dev}: próximo jogo só com data futura`, g.px.replace(/\s+/g, " "));
  ok(g.fim ? !g.previsao && !g.pend && g.campeao : g.previsao, `${dev}: previsão e pendurados só com o campeonato em andamento`, g.campeao.replace(/\s+/g, " ").slice(0, 70));

  // K4: médias e aproveitamento iguais entre as abas
  const conta = await p.evaluate(() => { const r = window.PD.buildStandings().find((x) => x.id === "flamengo"); return { pct: Math.round((r.p / (r.j * 3)) * 100), gf: (r.gf / r.j).toFixed(2).replace(".", ","), ga: (r.ga / r.j).toFixed(2).replace(".", ",") }; });
  ok(g.kpi.includes(`${conta.pct}%`) && g.med.includes(conta.gf) && g.med.includes(conta.ga), `${dev}: visão geral com a conta certa`, JSON.stringify(conta));
  await vai("clube/flamengo/estatisticas", ".rx-heads");
  await p.waitForTimeout(1800);
  const rx = await p.evaluate(() => { const c = window.RAIO_X.clubs.flamengo, r = window.PD.buildStandings().find((x) => x.id === "flamengo"); return { igual: c.jogos !== r.j || (Math.round(c.aprov) === r.pct && c.golsPorJogo === +(r.gf / r.j).toFixed(2) && c.sofridosPorJogo === +(r.ga / r.j).toFixed(2)) }; });
  ok(rx.igual, `${dev}: raio-X com os mesmos números da visão geral`);

  // K7 e K8: nomes de estádio e títulos
  const est = await p.evaluate(() => ["Joao Havelange Stadium", "Estadio do Maracana", "Estadio Centenario"].map(window.RESUMO.nomeEstadio));
  ok(est.join("|") === "Estádio Nilton Santos|Maracanã|Estadio Centenario", `${dev}: estádios em português`, est.join(", "));
  for (const [rota, tit] of [["tabela", "Tabela"], ["clubes", "Clubes"], ["privacidade", "Privacidade"]]) {
    await vai(rota, "main h1, #view h1, h1");
    ok((await p.title()).startsWith(tit), `${dev}: título da página ${rota}`, await p.title());
  }

  // J1 a J3: selo, ordem e folha
  await vai("clube/flamengo/mercado/reforcos", '[data-jt="flamengo"] :is(.jt-tabela, .jt-escolha)');
  if (await p.locator(".jt-escolha").isVisible().catch(() => false)) await p.click('[data-jt-modo="real"]');
  await p.waitForSelector(".jt-as-f", { timeout: 40000 });
  await p.click('[data-jt-as-q="Laterais-esquerdos baratos que marcam bem"]');
  await p.waitForSelector(".jt-as-j");
  const as = await p.evaluate(() => ({ selos: [...document.querySelectorAll(".jt-as-j .jt-av b")].map((x) => x.textContent).filter((t) => !/^\d*$/.test(t)), texto: document.querySelector(".jt-as-bot p").innerText,
    idades: [...document.querySelectorAll(".jt-as-j small")].map((x) => +(/(\d+) anos/.exec(x.textContent) || [])[1]).filter(Boolean) }));
  ok(as.selos.every((s) => s === "LE"), `${dev}: selo com a posição real`, as.selos.join(",") || "todos com número");
  ok(/mais indicados primeiro/.test(as.texto) && as.idades.every((i) => i <= 31), `${dev}: assistente indica por adequação`, as.idades.join(","));
  // sem número de camisa, o selo é a posição real (a ESPN cadastra este lateral como "M")
  await p.fill(".jt-as-f input", "Cristian Blanco");
  await p.click(".jt-as-f .jt-btn");
  await p.waitForFunction(() => document.querySelectorAll(".jt-as-eu").length === 2);
  const selo = await p.evaluate(() => [...document.querySelectorAll(".jt-as-bot")].at(-1).querySelector(".jt-av b")?.textContent);
  ok(selo === "LE", `${dev}: lateral sem número leva o selo LE`, selo);
  const folha = () => p.evaluate(() => { const e = [...document.querySelectorAll(".jt-stat")].find((x) => /Folha/.test(x.innerText)); return { para: +e.querySelector(".jt-num").dataset.para, orig: e.querySelector(".jt-origem").textContent }; });
  const antes = await folha();
  const id = await p.evaluate(() => { const l = [...document.querySelectorAll(".jt-as-j [data-jt-add]:not([disabled])")]; return l.at(-1)?.dataset.jtAdd; });
  await p.evaluate((i) => document.querySelector(`.jt-as-j [data-jt-add="${i}"]`).click(), id);
  await p.waitForTimeout(900);
  const depois = await folha();
  ok(depois.para >= antes.para + 15000 && /com as mudanças/.test(depois.orig), `${dev}: folha soma o reforço e mostra`, `${antes.para} → ${depois.para} · ${depois.orig}`);
  ok(!erros.length, `${dev}: sem erros na página`, erros.slice(0, 2).join(" | "));
  await ctx.close();
}
await b.close();
console.log(`\n${res.filter(Boolean).length} de ${res.length} conferências passaram`);
process.exit(res.every(Boolean) ? 0 : 1);
