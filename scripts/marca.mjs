/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 51a52908ec · Entre Linhas */
/* ==========================================================================
   Entre Linhas — gera todos os arquivos da marca a partir de um desenho só.
   Símbolo: a formação 4-3-3 lida de baixo para cima (1 + 4 + 3 + 3) e a bola (lima) no espaço entre o meio e o
   ataque, que é o "jogar entre linhas". Logotipo em Space Grotesk, com a bola no pingo do "i" de "Linhas".
   Saídas: assets/marca/*.svg e *.png, ícones, splash e banner do app Android.
   Uso: node scripts/marca.mjs   (renderiza no Chrome instalado, pelo Playwright dos testes)
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MARCA = path.join(RAIZ, "assets/marca");
const RES = path.join(RAIZ, "app/android/app/src/main/res");
const C = { azul: "#3B4EEA", noite: "#0B0B0D", cal: "#F1EDE1", refletor: "#C6F432" };

/* jogadores (chips 9×9, canto 3) e bola, num quadro de 100×100 */
const CHIPS = [
  [25.5, 15], [45.5, 15], [65.5, 15], //            ataque
  [25.5, 43], [45.5, 43], [65.5, 43], //            meio
  [18.5, 60], [36.5, 60], [54.5, 60], [72.5, 60], // defesa
  [45.5, 77], //                                    goleiro
];
const BOLA = { cx: 60, cy: 33.5, r: 5.5 };

/* desenho interno (sem fundo); escala opcional para o "foreground" do Android */
function miolo(jog, bola, { bolaR = BOLA.r } = {}) {
  const chips = CHIPS.map(([x, y]) => `<rect x="${x}" y="${y}" width="9" height="9" rx="3" fill="${jog}"/>`).join("");
  return `${chips}<circle cx="${BOLA.cx}" cy="${BOLA.cy}" r="${bolaR}" fill="${bola}"/>`;
}
const svg = (corpo, vb = "0 0 100 100", w = 100, h = 100) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${h}">${corpo}</svg>`;
const fundo = (cor, rx = 26) => `<rect width="100" height="100" rx="${rx}" fill="${cor}"/>`;

const SVGS = {
  "simbolo.svg": svg(fundo(C.azul) + miolo(C.cal, C.refletor)),
  "simbolo-pequeno.svg": svg(fundo(C.azul) + miolo(C.cal, C.refletor, { bolaR: 6.5 })),
  "simbolo-invertido.svg": svg(fundo(C.cal) + miolo(C.azul, C.noite)),
  "simbolo-mono-creme.svg": svg(fundo(C.cal) + miolo(C.noite, C.noite)),
  "simbolo-mono-preto.svg": svg(fundo(C.noite) + miolo(C.cal, C.cal)),
};
for (const [nome, s] of Object.entries(SVGS)) fs.writeFileSync(path.join(MARCA, nome), s + "\n");

/* ---------- renderização ---------- */
/* a fonte vai embutida: página em branco não pode ler arquivo local */
const fonte = "data:font/woff2;base64," + fs.readFileSync(path.join(RAIZ, "assets/fontes/space-grotesk-latin-wght-normal.woff2")).toString("base64");
const CSS = `@font-face{font-family:SG;font-weight:300 700;src:url(${fonte}) format("woff2")}
*{margin:0;padding:0;box-sizing:border-box}html,body{background:transparent;overflow:hidden}
.wm{font-family:SG;font-weight:700;letter-spacing:-0.02em;color:${C.cal};white-space:nowrap;line-height:1}
.i{position:relative;display:inline-block}.i b{position:absolute;left:50%;top:.03em;width:.22em;height:.22em;margin-left:-.11em;border-radius:50%;background:${C.refletor}}`;
const palavra = `Entre L<span class="i">ı<b></b></span>nhas`;

const nav = await chromium.launch({ channel: "chrome" }); // o Chrome instalado, como nos testes de tela
const pag = await nav.newPage();
async function png(destino, w, h, corpo) {
  await pag.setViewportSize({ width: w, height: h });
  await pag.setContent(`<!doctype html><meta charset="utf-8"><style>${CSS}</style><body style="width:${w}px;height:${h}px">${corpo}</body>`);
  await pag.evaluate(() => document.fonts.ready);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  await pag.screenshot({ path: destino, omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
  console.log("ok", path.relative(RAIZ, destino), `${w}×${h}`);
}
const tela = (w, h, s) => `<div style="width:${w}px;height:${h}px">${s.replace(/width="100" height="100"/, `width="${w}" height="${h}"`)}</div>`;

/* site: ícones (PWA, compartilhamento) e logotipo */
for (const n of [1024, 512, 192]) await png(path.join(MARCA, `icone-${n}.png`), n, n, tela(n, n, SVGS["simbolo.svg"]));
await png(path.join(MARCA, "logotipo-noite.png"), 760, 144,
  `<div style="width:760px;height:144px;background:${C.noite};display:flex;align-items:center;gap:26px;padding:0 28px">${SVGS["simbolo.svg"].replace(/width="100" height="100"/, 'width="96" height="96"')}<span class="wm" style="font-size:78px">${palavra}</span></div>`);

/* Android: ícone legado (quadrado de canto 26%), redondo, adaptativo (frente e monocromático) */
const DENS = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [d, k] of Object.entries(DENS)) {
  const n = 48 * k, f = 108 * k;
  await png(path.join(RES, `mipmap-${d}/ic_launcher.png`), n, n, tela(n, n, SVGS["simbolo.svg"]));
  await png(path.join(RES, `mipmap-${d}/ic_launcher_round.png`), n, n, tela(n, n, svg(`<circle cx="50" cy="50" r="50" fill="${C.azul}"/>` + miolo(C.cal, C.refletor))));
  /* adaptativo: o quadro 108 tem zona segura de 66; o desenho (≈ 63×71 no quadro 100) ocupa ~44% do quadro */
  const fr = (j, b) => svg(`<g transform="translate(54 54) scale(0.62) translate(-50 -50.5)">${miolo(j, b)}</g>`, "0 0 108 108", f, f);
  await png(path.join(RES, `mipmap-${d}/ic_launcher_foreground.png`), f, f, `<div style="width:${f}px;height:${f}px">${fr(C.cal, C.refletor)}</div>`);
  await png(path.join(RES, `mipmap-${d}/ic_launcher_monochrome.png`), f, f, `<div style="width:${f}px;height:${f}px">${fr(C.cal, C.cal)}</div>`);
}

/* splash do Android 12+ (ícone centralizado em fundo transparente, 44% do quadro) */
await png(path.join(RES, "drawable-nodpi/splash_icone.png"), 1152, 1152,
  `<div style="width:1152px;height:1152px;display:grid;place-items:center">${SVGS["simbolo.svg"].replace(/width="100" height="100"/, 'width="507" height="507"')}</div>`);

/* splash clássico: Noite com o brilho azul no canto, símbolo e nome */
const splash = (w, h) => {
  const m = Math.min(w, h), ic = Math.round(m * 0.22), fs_ = Math.round(m * 0.085);
  return `<div style="width:${w}px;height:${h}px;background:${C.noite};background-image:radial-gradient(circle at 85% 100%, rgb(59 78 234 / .55), rgb(59 78 234 / .12) 45%, transparent 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${Math.round(m * 0.06)}px">${SVGS["simbolo.svg"].replace(/width="100" height="100"/, `width="${ic}" height="${ic}"`)}<span class="wm" style="font-size:${fs_}px">${palavra}</span></div>`;
};
const SPL = { drawable: [480, 320], "drawable-port-mdpi": [320, 480], "drawable-port-hdpi": [480, 800], "drawable-port-xhdpi": [720, 1280], "drawable-port-xxhdpi": [960, 1600], "drawable-port-xxxhdpi": [1280, 1920], "drawable-land-mdpi": [480, 320], "drawable-land-hdpi": [800, 480], "drawable-land-xhdpi": [1280, 720], "drawable-land-xxhdpi": [1600, 960], "drawable-land-xxxhdpi": [1920, 1280] };
for (const [d, [w, h]] of Object.entries(SPL)) await png(path.join(RES, `${d}/splash.png`), w, h, splash(w, h));

/* banner da TV (Android TV / Google TV) */
await png(path.join(RES, "drawable-xhdpi/banner.png"), 640, 360,
  `<div style="width:640px;height:360px;background:${C.noite};display:flex;align-items:center;justify-content:center;gap:26px">${SVGS["simbolo.svg"].replace(/width="100" height="100"/, 'width="132" height="132"')}<span class="wm" style="font-size:64px">${palavra}</span></div>`);

await nav.close();
