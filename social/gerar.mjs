/* © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins. */
/* ==========================================================================
   Entre Linhas no Instagram — gera um pacote a partir de um plano (JSON). Guarda a pasta e o .zip com a data do dia em
   %LOCALAPPDATA%EntreLinhasInstagram e escreve ENVIAR.json: a lista do que mandar para o celular (Claude), peça por
   peça, na ordem de postagem, com a legenda de cada envio.
   Plano: { data, titulo, perfil?: true, bio?: [..], posts: [{ id, formato: "carrossel"|"imagem", slides: [...],
            legenda, hashtags: [..], horario? }], reels: [{ id, titulo, voz?, velocidade?, tom?, cenas: [...],
            legenda, hashtags, horario? }] }
   Uso: node social/gerar.mjs <plano.json> [--sem-reels]
   ========================================================================== */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { slideHTML, perfilHTML, W, H } from "./posts.mjs";
import { gerarReel } from "./reels.mjs";
import { RAIZ, esperaImagens, clube } from "./marca.mjs";

export const PASTA_ENTREGA = process.env.ENTREGA || path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"), "EntreLinhas", "Instagram");
export const CFG = { site: "entrelinhasfc.pages.dev", ...(fs.existsSync(path.join(RAIZ, "social", "config.json")) ? JSON.parse(fs.readFileSync(path.join(RAIZ, "social", "config.json"), "utf8")) : {}) };

const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

async function imagens(paginas, pasta, nav) {
  const pg = await nav.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const tmp = path.join(pasta, "_tmp.html");
  for (const [html, destino, w, h] of paginas) {
    fs.writeFileSync(tmp, html);
    await pg.setViewportSize({ width: w || W, height: h || H });
    await pg.goto("file:///" + tmp.replace(/\\/g, "/"));
    await pg.evaluate(() => document.fonts.ready);
    await esperaImagens(pg);
    await pg.screenshot({ path: destino, type: "png" });
  }
  fs.rmSync(tmp, { force: true });
  await pg.close();
}

/* créditos de uma peça: escudos dos clubes que aparecem nela (com a fonte da imagem), dados e manchetes usados */
function creditosPeca(p) {
  const ids = new Set();
  const anda = (o) => { if (!o || typeof o !== "object") return; if (Array.isArray(o)) return o.forEach(anda);
    for (const [k, v] of Object.entries(o)) { if (["a", "b", "clube"].includes(k) && typeof v === "string") ids.add(v); else if (k === "clubes" && Array.isArray(v)) v.forEach((x) => ids.add(x)); else if (k === "id" && o.pos != null) ids.add(v); else anda(v); } };
  anda(p.slides || p.cenas);
  const fontes = [...new Set([...ids].map((id) => clube(id).escudo?.fonte).filter(Boolean))];
  const out = [];
  if (fontes.length) out.push(`Escudos: marcas registradas dos clubes (imagens: ${fontes.join(" e ")})`);
  out.push(...(p.fontes?.length ? p.fontes.map((f) => `Fonte: ${f}`) : ["Dados: Entre Linhas (entrelinhasfc.pages.dev)"]));
  return out;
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
    // legenda pronta para colar, já com os créditos no fim
    const cred = creditosPeca(p);
    L.push("LEGENDA (copie daqui até as hashtags):", p.legenda.trim(), "", ...cred.map((c) => `📌 ${c}`), "");
    if (p.hashtags?.length) L.push(p.hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`)).join(" "), "");
    if (p.audio) L.push(`ÁUDIO: ${p.audio}`, "");
    L.push("");
  }
  L.push(linha, "CRÉDITOS", linha,
    "Escudos: marcas registradas dos respectivos clubes, usados para identificar os times em conteúdo informativo. Imagens: Wikimedia Commons e ESPN.",
    "Dados: Entre Linhas (entrelinhasfc.pages.dev), conferidos com ESPN, ge e sites oficiais dos clubes. Manchetes: sempre com o veículo citado.",
    "Fontes tipográficas: Big Shoulders Display e Saira (SIL Open Font License). Narração: voz neural Microsoft (Edge).",
    "Confira o placar do dia antes de postar.", "");
  return L.join("\r\n");
}

export async function gerarPacote(plano, { semReels = false, manter = true, log = console.log } = {}) {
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
  const final = path.join(PASTA_ENTREGA, `Entre Linhas ${data}`);
  fs.rmSync(final, { recursive: true, force: true });
  if (manter) fs.cpSync(pasta, final, { recursive: true });
  fs.rmSync(trab, { recursive: true, force: true });
  // o que mandar para o celular, peça por peça (cada item vira um envio com legenda curta)
  const envios = [];
  const arqs = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => /.(png|jpg|mp4)$/i.test(n)).sort((a, b) => (/.mp4$/i.test(b) ? 1 : 0) - (/.mp4$/i.test(a) ? 1 : 0) || a.localeCompare(b)).map((n) => path.join(dir, n)) : []);
  envios.push({ legenda: `Entre Linhas ${data}: legendas, bios e horários de cada post`, arquivos: [path.join(final, "LEGENDAS E BIO.txt")] });
  if (plano.perfil) envios.push({ legenda: "Foto de perfil (1080x1080)", arquivos: arqs(path.join(final, "perfil")) });
  const pecas = [...(plano.posts || []).map((p) => ({ ...p, rot: p.formato === "imagem" ? "Post" : `Carrossel (${p.slides.length} imagens, nesta ordem)` })), ...(plano.reels || []).filter(() => !semReels).map((r) => ({ ...r, rot: "Reels" }))]
    .sort((a, b) => String(a.horario || "99").localeCompare(String(b.horario || "99")));
  for (const p of pecas) envios.push({ legenda: `${p.rot}${p.horario ? ` — postar às ${p.horario}` : ""}: ${p.titulo || p.id}`, arquivos: arqs(path.join(final, p.id)) });
  envios.push({ legenda: "Pacote completo (.zip)", arquivos: [zip] });
  fs.writeFileSync(path.join(PASTA_ENTREGA, `ENVIAR ${data}.json`), JSON.stringify(envios, null, 2));
  log(`pronto: ${final}`);
  log(`enviar ao celular: ${path.join(PASTA_ENTREGA, `ENVIAR ${data}.json`)}`);
  return zip;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arq = process.argv[2];
  if (!arq) { console.error("uso: node social/gerar.mjs <plano.json> [--sem-reels]"); process.exit(2); }
  const plano = JSON.parse(fs.readFileSync(arq, "utf8"));
  gerarPacote(plano, { semReels: process.argv.includes("--sem-reels") }).catch((e) => { console.error(e); process.exit(1); });
}
