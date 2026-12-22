/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura a3c931bc74 · Entre Linhas */
/* Padrões de interface (docs/padroes-interface.md, plano 8.3) nas páginas principais, em 10 larguras (320 a 1920 px) e 2 temas:
     1. nada sai da tela de lado (sem rolagem horizontal);
     2. todo botão visível fica dentro da largura da tela (os que estão em faixas que rolam de lado não contam);
     3. botão com pelo menos 24 × 24 px (WCAG 2.2, 2.5.8); no celular, os botões principais com 44 px de altura (aviso);
     4. botão visível recebe o clique: nada cobre o centro dele (document.elementFromPoint);
     5. sem erro de JavaScript.
   Sem dependência nova (só o Playwright que o projeto já usa). No GitHub (CI) roda uma amostra: os 6 tamanhos no tema
   escuro e 2 tamanhos no claro. Uso: BASE=http://127.0.0.1:8775 node tests/mobile/interface.mjs  (TUDO=1: todas as combinações) */
import { chromium } from "playwright";

const BASE = process.env.BASE || "http://127.0.0.1:8775";
const TAMANHOS = [["celular mínimo", 320, 640], ["celular pequeno", 360, 640], ["iPhone SE", 375, 667], ["iPhone", 390, 844], ["celular grande", 430, 932], ["tablet", 768, 1024],
  ["tablet deitado", 1024, 768], ["notebook", 1280, 800], ["notebook grande", 1440, 900], ["desktop", 1920, 1080]];
// no GitHub (CI): 6 larguras no tema escuro e 2 no claro
const AMOSTRA = { dark: [320, 375, 768, 1024, 1440, 1920], light: [390, 1280] };
const TODAS = ["#/", "#/tabela", "#/tabela/campeonato/premier-league", "#/clubes", "#/clube/cruzeiro", "#/clube/criciuma/mercado", "#/copa/premier-league", "#/copa/fa-cup/chave", "#/copa/mundo", "#/bora-pro-jogo", "#/simulador", "#/bolao",
  "#/widgets", "#/sobre", "#/status", "#/privacidade", "#/creditos", "#/autor", "#/pergunte"];
// ROTAS=#/bora-pro-jogo,#/tabela confere só essas (para repetir uma correção sem rodar tudo)
const ROTAS = process.env.ROTAS ? process.env.ROTAS.split(",") : TODAS;
const amostra = process.env.CI && !process.env.TUDO;
const res = [], avisos = [];
const ok = (c, n, x = "") => { res.push(!!c); if (!c || !amostra) console.log(`${c ? "ok    " : "FALHOU"} · ${n}${x ? ` (${x})` : ""}`); };

const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const combinacoes = [];
for (const [nome, w, h] of TAMANHOS) for (const tema of ["dark", "light"]) if (!amostra || AMOSTRA[tema].includes(w)) combinacoes.push([nome, w, h, tema]);

for (const [nome, w, h, tema] of combinacoes) {
  const movel = w < 768;
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: movel, hasTouch: movel, colorScheme: tema, reducedMotion: "reduce", serviceWorkers: "block" });
  const p = await ctx.newPage(), erros = [];
  p.on("pageerror", (e) => erros.push(e.message));
  for (const rota of ROTAS) {
    const tag = `${nome} ${w}×${h} · ${tema === "dark" ? "escuro" : "claro"} · ${rota}`;
    await p.goto(`${BASE}/?estatico&v=${Date.now()}${rota}`, { waitUntil: "load" });
    await p.waitForTimeout(2200);
    const r = await p.evaluate((movel) => {
      const W = innerWidth, H = innerHeight;
      const roladores = (el) => { for (let x = el.parentElement; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (/(auto|scroll|hidden)/.test(s.overflowX) && x.scrollWidth > x.clientWidth + 1) return true; } return false; };
      const visivel = (el) => { const s = getComputedStyle(el); if (s.visibility === "hidden" || s.display === "none" || +s.opacity === 0) return false; const q = el.getBoundingClientRect(); return q.width > 0 && q.height > 0; };
      const botoes = [...document.querySelectorAll("button, [role=button], .tab, .chip")].filter((el) => visivel(el) && !el.closest("[hidden], [aria-hidden=true], .sr-only, .ticker, .mu-trilho, .cp-bar") && !(el.closest("details:not([open])") && !el.closest("summary")));
      const fora = [], pequenos = [], baixos = [], cobertos = [];
      const nomeDe = (el) => (el.getAttribute("aria-label") || el.textContent || el.className || el.tagName).trim().replace(/\s+/g, " ").slice(0, 40);
      const cab = document.querySelector(".header")?.getBoundingClientRect().bottom || 0, bn = document.querySelector(".bottom-nav"), rodape = bn && getComputedStyle(bn).display !== "none" ? bn.getBoundingClientRect().top : H; // a barra de baixo aparece também no tablet
      for (const el of botoes) {
        const q = el.getBoundingClientRect();
        if (!roladores(el) && (q.left < -1 || q.right > W + 1)) fora.push(nomeDe(el));
        if (Math.min(q.width, q.height) < 24 && !el.closest(".ac-esq")) pequenos.push(`${nomeDe(el)} ${Math.round(q.width)}×${Math.round(q.height)}`);
        if (movel && q.height < 44 && el.matches(".tab, .bottom-nav a, .pg-enviar, .bl-btn")) baixos.push(nomeDe(el));
        // clique: só quem está inteiro na tela, abaixo do cabeçalho fixo e acima da barra de baixo
        if (q.top > cab + 2 && q.bottom < rodape - 2 && q.left >= 0 && q.right <= W && !roladores(el)) {
          const t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
          if (t && t !== el && !el.contains(t) && !t.contains(el) && !t.closest(".cpx-intro, .toast, .gb-wrap, [role=dialog]")) cobertos.push(`${nomeDe(el)} ← ${(t.className?.baseVal ?? t.className ?? t.tagName).toString().slice(0, 30)}`);
        }
      }
      return { largura: document.documentElement.scrollWidth, W, fora, pequenos, baixos, cobertos };
    }, movel);
    ok(r.largura <= r.W + 1, `${tag} · nada sai de lado`, `${r.largura} > ${r.W}`);
    ok(!r.fora.length, `${tag} · botões dentro da tela`, r.fora.slice(0, 3).join(" | "));
    ok(!r.pequenos.length, `${tag} · botões com 24 px ou mais`, r.pequenos.slice(0, 3).join(" | "));
    ok(!r.cobertos.length, `${tag} · nada cobre os botões`, r.cobertos.slice(0, 3).join(" | "));
    if (r.baixos.length) avisos.push(`${tag}: ${r.baixos.length} botão(ões) com menos de 44 px (${r.baixos.slice(0, 2).join(", ")})`);
  }
  ok(!erros.length, `${nome} · ${tema} · sem erros de JavaScript`, erros[0]);
  await ctx.close();
}
await b.close();
for (const a of [...new Set(avisos)].slice(0, 12)) console.log(`aviso  · ${a}`);
const n = res.filter(Boolean).length;
console.log(`\n${n} de ${res.length} conferências de interface passaram (${combinacoes.length} combinações de tela e tema × ${ROTAS.length} páginas)`);
if (n !== res.length) process.exit(1);
