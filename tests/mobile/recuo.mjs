/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura d81a9f4d90 · Entre Linhas */
// acha texto ou caixa com borda encostados na borda do cartão (sem recuo) e ícones cortados por quem rola
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://127.0.0.1:8775", L = (process.env.LARGURAS || "1366,375").split(",").map(Number);
const ROTAS = (process.env.ROTAS || "#/,#/tabela,#/clubes,#/clube/cruzeiro,#/partida/cruzeiro-x-internacional-r38,#/copa/champions-league,#/copa/premier-league,#/simulador,#/bolao,#/bora-pro-jogo/flamengo/palmeiras,#/sobre,#/widgets,#/status,#/clube/cruzeiro/elenco,#/copa/libertadores,#/copa/fa-cup").split(",");
const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
for (const w of L) for (const r of ROTAS) {
  const p = await b.newPage({ viewport: { width: w, height: 900 }, reducedMotion: "reduce" });
  await p.goto(`${BASE}/?s=${Date.now()}${r}`, { waitUntil: "load" }); await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelectorAll(".reveal").forEach((e) => e.classList.add("seen")));
  const achados = await p.evaluate(() => {
    const out = new Set(), vis = (e) => { const s = getComputedStyle(e); return s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0; };
    const nome = (e) => `${e.tagName.toLowerCase()}${e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : ""}`;
    for (const card of document.querySelectorAll(".card")) {
      const c = card.getBoundingClientRect(); if (!c.width || !vis(card)) continue;
      const cs = getComputedStyle(card); if (cs.borderStyle === "none" && cs.backgroundColor === "rgba(0, 0, 0, 0)") continue;
      const tw = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
      for (let n; (n = tw.nextNode());) {
        if (!n.textContent.trim()) continue; const el = n.parentElement; if (!vis(el) || el.closest("svg,table,.scroll-x,[data-rola]")) continue;
        // texto cortado com reticências: a medida do texto passa da caixa, mas o que aparece fica dentro dela
        if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).textOverflow === "ellipsis") continue;
        if ([...document.querySelectorAll("*")].length && el.closest("[style*='overflow'], .tabs, .sim-chips, .mu-trilho")?.scrollWidth > el.closest("[style*='overflow'], .tabs, .sim-chips, .mu-trilho")?.clientWidth + 1) continue;
        const rg = document.createRange(); rg.selectNodeContents(n); const t = rg.getBoundingClientRect(); if (!t.width) continue;
        if (t.left - c.left < 9 || c.right - t.right < 6) out.add(`texto colado: ${nome(card)} > ${nome(el)} "${n.textContent.trim().slice(0, 30)}" (${Math.round(t.left - c.left)}px)`);
      }
      for (const el of card.querySelectorAll("*")) {
        const s = getComputedStyle(el); if (!vis(el) || el.closest("svg")) continue;
        const borda = parseFloat(s.borderLeftWidth) > 0 && s.borderLeftStyle !== "none" && parseFloat(s.borderRadius) > 2;
        if (!borda) continue; const e = el.getBoundingClientRect(); if (!e.width || e.height > c.height - 4) continue;
        if (e.left - c.left < 6) out.add(`caixa colada: ${nome(card)} > ${nome(el)} (${Math.round(e.left - c.left)}px)`);
      }
    }
    // ícones e pontos cortados por um pai que rola ou corta
    for (const el of document.querySelectorAll("i, svg, img")) {
      const e = el.getBoundingClientRect(); if (!e.width || e.width > 60 || !vis(el)) continue;
      const s = getComputedStyle(el), sombra = s.boxShadow !== "none" ? 6 : 0;
      for (let p = el.parentElement, k = 0; p && k < 6; p = p.parentElement, k++) {
        const ps = getComputedStyle(p); if (!/(auto|hidden|scroll|clip)/.test(ps.overflow + ps.overflowX + ps.overflowY)) continue;
        const q = p.getBoundingClientRect(); if (e.top - sombra < q.top - 0.5 || e.bottom + sombra > q.bottom + 0.5) out.add(`cortado: ${nome(el)} em ${nome(p)} (${Math.round(q.top - (e.top - sombra))}px)`);
        break;
      }
    }
    return [...out];
  });
  if (achados.length) console.log(`\n== ${w} ${r}\n` + achados.slice(0, 25).join("\n"));
  await p.close();
}
await b.close();
