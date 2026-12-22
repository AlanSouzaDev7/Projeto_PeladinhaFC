/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 37b2347ae0 · Entre Linhas */
/* Capturas de tela das páginas principais em várias larguras, para comparar antes e depois de uma mudança visual.
   Uso: BASE=http://127.0.0.1:8775 SAIDA=<pasta> [LARGURAS=360,1366] [TEMA=dark|light] node tests/visual/capturas.mjs
   Grava <pasta>/<rota>-<largura>.png (a página inteira, com "reduzir movimento" ligado para não pegar animação no meio). */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE || "http://127.0.0.1:8775";
const SAIDA = process.env.SAIDA || "capturas";
const LARGURAS = (process.env.LARGURAS || "360,1366").split(",").map(Number);
const TEMA = process.env.TEMA || "dark";
export const ROTAS = {
  inicio: "#/", tabela: "#/tabela", clubes: "#/clubes", clube: "#/clube/cruzeiro", elenco: "#/clube/cruzeiro/elenco", janela: "#/clube/cruzeiro/mercado",
  jogo: "#/partida/cruzeiro-x-internacional-r38", premier: "#/copa/premier-league", "jogo-fora": "#/copa/serie-a-italia/jogo/401875044", mundo: "#/copa/mundo",
  simulador: "#/simulador", bolao: "#/bolao", bora: "#/bora-pro-jogo", sobre: "#/sobre", widgets: "#/widgets", status: "#/status", privacidade: "#/privacidade",
  creditos: "#/creditos", autor: "#/autor", pergunte: "#/pergunte",
};
const so = process.env.ROTAS ? process.env.ROTAS.split(",") : Object.keys(ROTAS);
fs.mkdirSync(SAIDA, { recursive: true });
const b = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
for (const w of LARGURAS) {
  const movel = w < 768;
  const ctx = await b.newContext({ viewport: { width: w, height: movel ? 800 : 900 }, isMobile: movel, hasTouch: movel, colorScheme: TEMA, reducedMotion: "reduce", serviceWorkers: "block" });
  const p = await ctx.newPage();
  for (const nome of so) {
    await p.goto(`${BASE}/?estatico&v=${Date.now()}${ROTAS[nome]}`, { waitUntil: "load" });
    await p.waitForTimeout(2600);
    // o que entra ao aparecer na tela (cartões com efeito de entrada) já aparece na captura da página inteira, sem rolar
    // (rolar esconderia o cabeçalho, que some ao descer a página)
    await p.evaluate(() => document.querySelectorAll(".reveal").forEach((e) => e.classList.add("seen")));
    await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(SAIDA, `${nome}-${w}.png`), fullPage: true });
  }
  await ctx.close();
}
await b.close();
console.log(`capturas em ${SAIDA}: ${so.length} páginas × ${LARGURAS.length} larguras`);
