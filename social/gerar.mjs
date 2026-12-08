/* © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins. */
/* ==========================================================================
   Entre Linhas no Instagram — gera um pacote a partir de um plano (JSON) e entrega o .zip com a data do dia em
   "Área de Trabalho/Entre Linhas - Instagram".
   Plano: { data, titulo, perfil?: true, bio?: [..], posts: [{ id, formato: "carrossel"|"imagem", slides: [...],
            legenda, hashtags: [..], horario? }], reels: [{ id, titulo, voz?, velocidade?, tom?, cenas: [...],
            legenda, hashtags, horario? }] }
   Uso: node social/gerar.mjs <plano.json> [--sem-reels] [--manter]   (--manter deixa a pasta aberta ao lado do zip)
   ========================================================================== */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { slideHTML, perfilHTML, W, H } from "./posts.mjs";
import { gerarReel } from "./reels.mjs";
import { RAIZ } from "./marca.mjs";

export const PASTA_ENTREGA = process.env.ENTREGA || path.join(os.homedir(), "Desktop", "Entre Linhas - Instagram");
export const CFG = { site: "cazestats.pages.dev", ...(fs.existsSync(path.join(RAIZ, "social", "config.json")) ? JSON.parse(fs.readFileSync(path.join(RAIZ, "social", "config.json"), "utf8")) : {}) };

const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

async function imagens(paginas, pasta, nav) {
  const pg = await nav.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const tmp = path.join(pasta, "_tmp.html");
  for (const [html, destino, w, h] of paginas) {
    fs.writeFileSync(tmp, html);
    await pg.setViewportSize({ width: w || W, height: h || H });
    await pg.goto("file:///" + tmp.replace(/\\/g, "/"));
    await pg.evaluate(() => document.fonts.ready);
    await pg.screenshot({ path: destino, type: "png" });
  }
  fs.rmSync(tmp, { force: true });
  await pg.close();
}

function legendasTxt(plano) {
  const L = [];
  const linha = "=".repeat(60);
  L.push(`ENTRE LINHAS — PACOTE DO INSTAGRAM — ${plano.data}`, plano.titulo || "", "");
  if (plano.bio?.length) { L.push(linha, "BIO DO PERFIL (escolha uma; máx. 150 caracteres)", linha); plano.bio.forEach((b, i) => L.push(`Opção ${i + 1} (${[...b].length} caracteres):`, b, "")); }
  if (plano.perfil) L.push(linha, "FOTO DE PERFIL: perfil/foto-de-perfil.png (1080x1080; o Instagram recorta em círculo)", linha, "");
  const pecas = [...(plano.posts || []).map((p) => ({ ...p, tipoPeca: p.formato === "imagem" ? "POST (imagem única)" : `CARROSSEL (${p.slides.length} imagens)` })), ...(plano.reels || []).map((r) => ({ ...r, tipoPeca: "REELS" }))];
  for (const p of pecas) {
    L.push(linha, `${p.id.toUpperCase()} — ${p.tipoPeca}${p.horario ? ` — postar às ${p.horario}` : ""}`, `Pasta: ${p.id}/`, linha);
    if (p.objetivo) L.push(`Por que este post: ${p.objetivo}`, "");
    L.push("LEGENDA:", p.legenda.trim(), "");
    if (p.hashtags?.length) L.push(p.hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`)).join(" "), "");
    if (p.audio) L.push(`ÁUDIO: ${p.audio}`, "");
    if (p.fontes?.length) L.push(`Fontes dos dados: ${p.fontes.join(" · ")}`, "");
    L.push("");
  }
  L.push(linha, "Dados: Entre Linhas (cazestats.pages.dev), com fontes ESPN, ge e sites oficiais. Confira o placar do dia antes de postar.", "");
  return L.join("\r\n");
}

export async function gerarPacote(plano, { semReels = false, manter = false, log = console.log } = {}) {
  const data = plano.data || hoje();
  const trab = path.join(os.tmpdir(), `entrelinhas-${data}-${Date.now()}`);
  const pasta = path.join(trab, `Entre Linhas ${data}`);
  fs.mkdirSync(pasta, { recursive: true });
  const nav = await chromium.launch({ channel: "chrome" });
  try {
    if (plano.perfil) {
      fs.mkdirSync(path.join(pasta, "perfil"), { recursive: true });
      await imagens([[perfilHTML(), path.join(pasta, "perfil", "foto-de-perfil.png"), 1080, 1080]], pasta, nav);
      log("perfil: foto pronta");
    }
    for (const p of plano.posts || []) {
      const dir = path.join(pasta, p.id);
      fs.mkdirSync(dir, { recursive: true });
      const n = p.slides.length;
      await imagens(p.slides.map((s, i) => [slideHTML(s, i, n, CFG), path.join(dir, `${String(i + 1).padStart(2, "0")}.png`)]), pasta, nav);
      log(`${p.id}: ${n} imagem(ns)`);
    }
  } finally { await nav.close(); }
  if (!semReels) for (const r of plano.reels || []) {
    const dir = path.join(pasta, r.id);
    fs.mkdirSync(dir, { recursive: true });
    log(`${r.id}: gerando...`);
    const info = await gerarReel(r, path.join(trab, `_${r.id}`), path.join(dir, `${r.id}.mp4`), CFG, log);
    log(`${r.id}: ${info.duracao.toFixed(1)} s, ${info.cenas} cenas`);
  }
  fs.writeFileSync(path.join(pasta, "LEGENDAS E BIO.txt"), "﻿" + legendasTxt({ ...plano, data }), "utf8");
  // entrega: zip com a data em "Área de Trabalho/Entre Linhas - Instagram"
  fs.mkdirSync(PASTA_ENTREGA, { recursive: true });
  const zip = path.join(PASTA_ENTREGA, `Entre Linhas ${data}.zip`);
  fs.rmSync(zip, { force: true });
  const z = spawnSync("powershell", ["-NoProfile", "-Command", `Compress-Archive -LiteralPath '${pasta.replace(/'/g, "''")}' -DestinationPath '${zip.replace(/'/g, "''")}' -CompressionLevel Optimal`], { encoding: "utf8" });
  if (z.status !== 0) throw new Error(`zip falhou: ${z.stderr}`);
  if (manter) fs.cpSync(pasta, path.join(PASTA_ENTREGA, `Entre Linhas ${data}`), { recursive: true });
  fs.rmSync(trab, { recursive: true, force: true });
  log(`entregue: ${zip}`);
  return zip;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arq = process.argv[2];
  if (!arq) { console.error("uso: node social/gerar.mjs <plano.json> [--sem-reels] [--manter]"); process.exit(2); }
  const plano = JSON.parse(fs.readFileSync(arq, "utf8"));
  gerarPacote(plano, { semReels: process.argv.includes("--sem-reels"), manter: process.argv.includes("--manter") }).catch((e) => { console.error(e); process.exit(1); });
}
