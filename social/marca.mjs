/* © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins. */
/* ==========================================================================
   Entre Linhas no Instagram — identidade visual dos posts e Reels
   Base: o símbolo do site (assets/marca/simbolo.svg) — 11 quadrados arredondados = 11 jogadores numa formação,
   e a bola verde-limão. No post, os jogadores do quadro tático são esses mesmos quadrados.
   Cores: índigo #3B4EEA (marca), creme #F1EDE1 (texto/peças), limão #C6F432 (destaque/bola), fundo grafite do site.
   Fontes do próprio site (licença OFL, assets/fontes): Big Shoulders Display (manchete), Saira (texto),
   Saira Condensed (rótulos).
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath, pathToFileURL } from "node:url";

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const COR = Object.freeze({
  fundo: "#0b0f15", fundo2: "#10161f", cartao: "#151c26", cartao2: "#1b2431", linha: "#283445",
  texto: "#F1EDE1", texto2: "#a9b3c2", texto3: "#7d899b",
  indigo: "#3B4EEA", indigo2: "#2a39c4", limao: "#C6F432", creme: "#F1EDE1",
  vitoria: "#19c37d", empate: "#8b95a7", derrota: "#ff4d5e",
});
// cores dos clubes usadas nas peças (sem escudo: o post usa a cor e a sigla, nunca a marca do clube)
export const CLUBE = {
  flamengo: { nome: "Flamengo", sigla: "FLA", c1: "#d1121b", c2: "#111111", t: "#ffffff" },
  palmeiras: { nome: "Palmeiras", sigla: "PAL", c1: "#0b7a3e", c2: "#ffffff", t: "#ffffff" },
  "athletico-pr": { nome: "Athletico-PR", sigla: "CAP", c1: "#c8102e", c2: "#111111", t: "#ffffff" },
  vitoria: { nome: "Vitória", sigla: "VIT", c1: "#e30613", c2: "#111111", t: "#ffffff" },
  cruzeiro: { nome: "Cruzeiro", sigla: "CRU", c1: "#0033a0", c2: "#ffffff", t: "#ffffff" },
  fluminense: { nome: "Fluminense", sigla: "FLU", c1: "#7a1f3d", c2: "#0b6e4f", t: "#ffffff" },
  gremio: { nome: "Grêmio", sigla: "GRE", c1: "#0d80bf", c2: "#111111", t: "#ffffff" },
  corinthians: { nome: "Corinthians", sigla: "COR", c1: "#111111", c2: "#ffffff", t: "#ffffff" },
  "sao-paulo": { nome: "São Paulo", sigla: "SAO", c1: "#d1121b", c2: "#111111", t: "#ffffff" },
  internacional: { nome: "Internacional", sigla: "INT", c1: "#c8102e", c2: "#ffffff", t: "#ffffff" },
  "atletico-mg": { nome: "Atlético-MG", sigla: "CAM", c1: "#111111", c2: "#ffffff", t: "#ffffff" },
  botafogo: { nome: "Botafogo", sigla: "BOT", c1: "#111111", c2: "#ffffff", t: "#ffffff" },
  vasco: { nome: "Vasco", sigla: "VAS", c1: "#111111", c2: "#ffffff", t: "#ffffff" },
  bahia: { nome: "Bahia", sigla: "BAH", c1: "#0062b0", c2: "#d1121b", t: "#ffffff" },
  santos: { nome: "Santos", sigla: "SAN", c1: "#f2f2f2", c2: "#111111", t: "#111111" },
  bragantino: { nome: "Bragantino", sigla: "RBB", c1: "#e8e8e8", c2: "#d1121b", t: "#111111" },
};
// os 20 da Série A com cores e sigla do próprio site (js/data.js); a tabela acima ajusta nome curto e contraste
let DADOS = null, ESCUDOS = null;
function dadosClubes() {
  if (DADOS) return DADOS;
  try {
    const ctx = { window: {}, console };
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(RAIZ, "js", "data.js"), "utf8").replace(/^const CLUBS/m, "var CLUBS").replace(/^const CRESTS/m, "var CRESTS"), ctx);
    DADOS = Object.fromEntries(ctx.CLUBS.map((c) => [c.id, c]));
    ESCUDOS = Object.fromEntries(Object.entries(ctx.CRESTS || {}).map(([id, u]) => [id, { url: u, fonte: "Wikimedia Commons" }]));
  } catch { DADOS = {}; ESCUDOS = {}; }
  // demais clubes: escudo oficial publicado pela ESPN, como aparece nos dados das competições do site
  try {
    const dir = path.join(RAIZ, "dados", "competicoes");
    for (const arq of fs.readdirSync(dir)) {
      const d = JSON.parse(fs.readFileSync(path.join(dir, arq), "utf8"));
      for (const j of d.jogos || []) for (const lado of [j.casa, j.fora]) if (lado?.clube && lado.logo && !ESCUDOS[lado.clube] && /^https:\/\/a\.espncdn\.com\//.test(lado.logo)) ESCUDOS[lado.clube] = { url: lado.logo, fonte: "ESPN" };
    }
  } catch { /* sem dados das competições: fica a sigla nas cores do clube */ }
  return DADOS;
}
const claro = (hex) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex || "")?.[1]; if (!h) return false; const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.299 * r + 0.587 * g + 0.114 * b > 165; };
/* clube: nome, sigla, cores e o escudo oficial (com a fonte da imagem, para o crédito) */
export function clube(id, nome) {
  const d = dadosClubes()[id];
  const escudo = ESCUDOS[id] || null;
  if (CLUBE[id]) return { ...CLUBE[id], escudo };
  if (d) { const [c1, c2] = d.colors || []; return { nome: d.name, sigla: d.short || d.name.slice(0, 3).toUpperCase(), c1: c1 || COR.indigo, c2: c2 || COR.creme, t: claro(c1) ? "#111111" : "#ffffff", escudo }; }
  return { nome: nome || id, sigla: String(nome || id).slice(0, 3).toUpperCase(), c1: COR.indigo, c2: COR.creme, t: "#ffffff", escudo };
}
/* escudo oficial em tamanho fixo (a imagem cabe inteira, sem distorcer); sem escudo, a sigla nas cores do clube */
export function escudo(id, tam = 54, extra = "") {
  const c = clube(id);
  if (c.escudo) return `<img class="esc" src="${esc(c.escudo.url)}" alt="${esc(c.nome)}" data-fonte="${esc(c.escudo.fonte)}" style="width:${tam}px;height:${tam}px;object-fit:contain;flex:none;filter:drop-shadow(0 6px 14px rgba(0,0,0,.45));${extra}">`;
  return `<span class="sig" style="width:${tam}px;height:${tam}px;border-radius:${Math.round(tam * 0.28)}px;display:grid;place-items:center;flex:none;background:${c.c1};color:${c.t};box-shadow:inset 0 -${Math.round(tam / 9)}px 0 ${c.c2};font-family:'Saira Condensed';font-weight:800;font-size:${Math.round(tam * 0.36)}px;letter-spacing:1px;${extra}">${esc(c.sigla)}</span>`;
}
/* espera os escudos (imagens da internet) carregarem antes de fotografar a página */
export const esperaImagens = (pg) => pg.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 15000); })))));
/* crédito das imagens usadas numa peça: os escudos são marcas registradas dos clubes */
export function creditoEscudos(html) {
  const fontes = [...new Set([...String(html).matchAll(/class="esc"[^>]*data-fonte="([^"]+)"/g)].map((m) => m[1]))];
  return fontes.length ? `Escudos: marcas registradas dos clubes · imagens: ${fontes.join(" e ")}` : "";
}

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// *trecho* na manchete vira destaque em limão
export const destaque = (s) => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');

/* símbolo da marca: os 11 quadrados (3-3-4-1) e a bola */
export function simbolo({ tam = 100, fundo = COR.indigo, peca = COR.creme, bola = COR.limao, raio = 26 } = {}) {
  const q = [[25.5, 15], [45.5, 15], [65.5, 15], [25.5, 43], [45.5, 43], [65.5, 43], [18.5, 60], [36.5, 60], [54.5, 60], [72.5, 60], [45.5, 77]];
  // canto do símbolo em unidades do desenho (0–100): 26 é o oficial; 0 = quadrado (foto de perfil)
  const rx = raio === 0 ? 0 : 26;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${tam}" height="${tam}">${fundo ? `<rect width="100" height="100" rx="${rx}" fill="${fundo}"/>` : ""}${q.map(([x, y]) => `<rect x="${x}" y="${y}" width="9" height="9" rx="3" fill="${peca}"/>`).join("")}<circle cx="60" cy="33.5" r="5.5" fill="${bola}"/></svg>`;
}

/* formação "4-2-3-1" -> posições (x, y em 0..1, goleiro embaixo; ataque para cima) */
export function posicoes(formacao) {
  const linhas = String(formacao).split("-").map(Number).filter(Boolean);
  const pts = [{ x: 0.5, y: 0.93, gol: true }];
  const n = linhas.length;
  linhas.forEach((qtd, i) => {
    const y = 0.78 - (i * (0.6 / Math.max(1, n - 1)));
    for (let k = 0; k < qtd; k++) {
      const larg = qtd === 1 ? 0 : Math.min(0.78, 0.2 + qtd * 0.15);
      pts.push({ x: qtd === 1 ? 0.5 : 0.5 - larg / 2 + (larg * k) / (qtd - 1), y });
    }
  });
  return pts;
}

/* campo em SVG (vertical), com textura de faixas e linhas discretas */
export function campo({ w = 860, h = 1100, id = "c" } = {}) {
  const L = "rgba(241,237,225,.16)";
  return `<svg class="campo" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
    <defs><pattern id="${id}f" width="${w}" height="${h / 7}" patternUnits="userSpaceOnUse"><rect width="${w}" height="${h / 14}" fill="#121a24"/><rect y="${h / 14}" width="${w}" height="${h / 14}" fill="#0f161f"/></pattern></defs>
    <rect x="0" y="0" width="${w}" height="${h}" rx="28" fill="url(#${id}f)"/>
    <g fill="none" stroke="${L}" stroke-width="3">
      <rect x="20" y="20" width="${w - 40}" height="${h - 40}" rx="14"/>
      <line x1="20" y1="${h / 2}" x2="${w - 20}" y2="${h / 2}"/><circle cx="${w / 2}" cy="${h / 2}" r="${w * 0.12}"/>
      <rect x="${w * 0.22}" y="20" width="${w * 0.56}" height="${h * 0.15}"/><rect x="${w * 0.36}" y="20" width="${w * 0.28}" height="${h * 0.055}"/>
      <rect x="${w * 0.22}" y="${h - 20 - h * 0.15}" width="${w * 0.56}" height="${h * 0.15}"/><rect x="${w * 0.36}" y="${h - 20 - h * 0.055}" width="${w * 0.28}" height="${h * 0.055}"/>
    </g></svg>`;
}

/* cabeça de todo HTML: fontes do site e tokens */
export function pagina({ w, h, css = "", corpo = "", script = "" }) {
  const fontes = pathToFileURL(path.join(RAIZ, "css", "fontes.css")).href;
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><link rel="stylesheet" href="${fontes}"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:${w}px;height:${h}px;overflow:hidden;background:${COR.fundo};color:${COR.texto};font-family:"Saira",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
  .man{font-family:"Big Shoulders Display","Saira Condensed",sans-serif;font-weight:900;text-transform:uppercase;line-height:.88;letter-spacing:.5px}
  .man em{font-style:normal;color:${COR.limao}}
  .rot{font-family:"Saira Condensed",sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:3px}
  .num{font-family:"Big Shoulders Display",sans-serif;font-weight:800;font-variant-numeric:tabular-nums}
  ${css}</style></head><body>${corpo}${script ? `<script>${script}</script>` : ""}</body></html>`;
}
