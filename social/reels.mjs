/* © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins. */
/* ==========================================================================
   Entre Linhas no Instagram — Reels (1080x1920, 30 quadros/s) com narração.
   1) narração: uma faixa por cena (social/voz.py, voz neural); a duração de cada cena é a da fala;
   2) vídeo: uma página HTML com todas as cenas e uma função render(t) determinística; cada quadro é uma captura
      do navegador no tempo exato (nada depende do relógio da máquina, então não "pula" quadro);
   3) ffmpeg junta quadros e voz (tratamento: corte de graves, compressão leve e volume padrão de Reels, -14 LUFS).
   Área segura: o Instagram cobre o rodapé (~330 px) e a lateral direita (~140 px); textos ficam fora disso.
   Visuais por cena: capa, formacao, morph (troca de esquemas), numeros, duelo, lista, split, cta.
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { chromium } from "playwright";
import { COR, clube, esc, destaque, simbolo, campo, posicoes, pagina, RAIZ, escudo, creditoEscudos, esperaImagens } from "./marca.mjs";

export const W = 1080, H = 1920, FPS = 30;
const LEAD = 0.25, GAP = 0.22, CAUDA = 1.6;

export function ffmpeg() {
  const r = spawnSync("py", ["-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"], { encoding: "utf8" });
  const exe = r.stdout.trim();
  if (!exe || !fs.existsSync(exe)) throw new Error("ffmpeg não encontrado: rode  py -m pip install --user imageio-ffmpeg");
  return exe;
}
const duracao = (ff, arq) => {
  const r = spawnSync(ff, ["-hide_banner", "-i", arq], { encoding: "utf8" });
  const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(r.stderr || "");
  if (!m) throw new Error(`sem duração: ${arq}`);
  return +m[1] * 3600 + +m[2] * 60 + +m[3];
};

/* ---------- visual de cada cena (HTML montado uma vez; o render(t) só mexe em estilos) ---------- */
function jogadores(formacao, c, cw, ch, cls = "") {
  return posicoes(formacao).map((p, k) => `<span class="jg ${cls}" data-k="${k}" style="left:${p.x * cw - 34}px;top:${p.y * ch - 34}px;background:${p.gol ? COR.creme : c.c1};box-shadow:inset 0 -8px 0 ${p.gol ? "#cfc9b8" : c.c2},0 12px 26px rgba(0,0,0,.55)"></span>`).join("");
}
function visual(v) {
  const cw = 740, ch = 880;
  switch (v.tipo) {
    case "capa":
      return `<div class="vis capa">${(v.clubes || []).map((id, k) => { const c = clube(id); return `<div class="bloco b${k}" style="box-shadow:inset 0 -18px 0 ${c.c1}">${escudo(id, 230)}</div>`; }).join(`<div class="vs man">x</div>`)}</div>`;
    case "formacao": {
      const c = clube(v.clube);
      return `<div class="vis quadro" style="width:${cw}px;height:${ch}px">${campo({ w: cw, h: ch, id: "q" })}${jogadores(v.formacao, c, cw, ch)}<span class="bola"></span><span class="esq num">${esc(v.formacao)}</span><span class="tag rot">${escudo(v.clube, 44)}${esc(c.nome)}</span></div>`;
    }
    case "morph": {
      const c = clube(v.clube);
      const forms = v.formacoes.map((f) => posicoes(f));
      return `<div class="vis quadro" data-morph='${JSON.stringify(forms.map((ps) => ps.map((p) => [p.x * cw - 34, p.y * ch - 34])))}' data-nomes='${JSON.stringify(v.formacoes)}' style="width:${cw}px;height:${ch}px">${campo({ w: cw, h: ch, id: "m" })}${jogadores(v.formacoes[0], c, cw, ch, "mv")}<span class="esq num">${esc(v.formacoes[0])}</span><span class="tag rot">${escudo(v.clube, 44)}${esc(c.nome)}</span></div>`;
    }
    case "numeros":
      return `<div class="vis nums">${v.itens.map((x) => `<div class="cart"><div class="num" data-alvo="${esc(x.n)}">${esc(x.n)}</div>${x.u ? `<small>${esc(x.u)}</small>` : ""}<p>${esc(x.t)}</p></div>`).join("")}</div>`;
    case "duelo": {
      const A = clube(v.a), B = clube(v.b);
      return `<div class="vis duelo"><div class="lados"><b>${escudo(v.a, 64)}${esc(A.sigla)}</b><span class="rot">vs</span><b>${esc(B.sigla)}${escudo(v.b, 64)}</b></div>${v.stats.map((x) => { const a = +x.a, b = +x.b, pa = (a / ((a + b) || 1)) * 100; return `<div class="lin"><div class="t"><span>${esc(x.fa ?? a)}</span><em>${esc(x.t)}</em><span>${esc(x.fb ?? b)}</span></div><div class="br"><i class="ba" style="width:${pa}%;background:${A.c1}"></i><i class="bb" style="width:${100 - pa}%;background:${B.c1}"></i></div></div>`; }).join("")}</div>`;
    }
    case "lista":
      return `<div class="vis lista">${v.itens.map((t) => `<div class="it"><i></i><span>${esc(t)}</span></div>`).join("")}</div>`;
    case "split": {
      const A = clube(v.a.clube), B = clube(v.b.clube);
      return `<div class="vis split"><div class="lado" style="border-color:${A.c1}"><b class="rot">${escudo(v.a.clube, 46)}${esc(A.nome)}</b><div class="man">${destaque(v.a.palavra)}</div><p>${esc(v.a.texto)}</p></div><div class="lado" style="border-color:${B.c1}"><b class="rot">${escudo(v.b.clube, 46)}${esc(B.nome)}</b><div class="man">${destaque(v.b.palavra)}</div><p>${esc(v.b.texto)}</p></div></div>`;
    }
    case "cta":
      return `<div class="vis cta">${simbolo({ tam: 300, raio: 76 })}<div class="site rot">${esc(v.site || "")}</div></div>`;
    default: return "";
  }
}

const CSS = `
body{background:${COR.fundo}}
.fundo{position:absolute;inset:0;background:radial-gradient(1100px 900px at 100% 0%, rgba(59,78,234,.30), transparent 60%),radial-gradient(900px 800px at 0% 100%, rgba(198,244,50,.07), transparent 60%),${COR.fundo}}
.fundo::after{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(241,237,225,.05) 1.4px, transparent 1.4px);background-size:30px 30px}
.marca{position:absolute;left:70px;top:96px;display:flex;align-items:center;gap:16px;font-family:"Saira Condensed";font-weight:800;font-size:30px;letter-spacing:4px;text-transform:uppercase;z-index:5}
.prog{position:absolute;left:70px;right:70px;top:70px;height:6px;border-radius:3px;background:rgba(241,237,225,.12);z-index:5}.prog i{display:block;height:100%;width:0;border-radius:3px;background:${COR.limao}}
.cena{position:absolute;inset:0;opacity:0}
.txt{position:absolute;left:70px;right:150px;top:200px}
.rotulo{display:inline-flex;align-items:center;gap:12px;font-size:28px;color:${COR.limao}}.rotulo::before{content:"";width:16px;height:16px;border-radius:5px;background:${COR.limao}}
.man.h{margin-top:18px;font-size:124px}.man.h span{display:block}
.vis{position:absolute;left:50%;transform:translateX(-50%)}
.quadro{top:560px}.jg{position:absolute;width:68px;height:68px;border-radius:20px}
.bola{position:absolute;width:30px;height:30px;border-radius:50%;background:${COR.limao};box-shadow:0 0 0 8px rgba(198,244,50,.18);left:0;top:0;opacity:0}
.esq{position:absolute;right:28px;top:22px;font-size:76px;color:${COR.limao}}
.tag{position:absolute;left:22px;top:20px;padding:8px 16px 8px 8px;border-radius:14px;font-size:26px;display:flex;align-items:center;gap:12px;background:rgba(11,15,21,.82);border:2px solid ${COR.linha}}
.capa{top:760px;display:flex;align-items:center;gap:40px}.capa .bloco{width:330px;height:330px;border-radius:84px;display:grid;place-items:center;background:${COR.cartao};border:2px solid ${COR.linha}}
.capa .vs{font-size:110px;color:${COR.texto3}}
.nums{top:640px;width:940px;display:grid;grid-template-columns:1fr 1fr;gap:26px}.nums .cart{background:${COR.cartao};border:2px solid ${COR.linha};border-radius:34px;padding:40px 38px}
.nums .num{font-size:180px;line-height:.9;color:${COR.creme};display:inline}.nums small{font-family:"Big Shoulders Display";font-weight:800;font-size:70px;color:${COR.limao};margin-left:6px}.nums p{margin-top:18px;font-size:38px;line-height:1.25;color:${COR.texto2}}
.nums .cart:only-child{grid-column:1/-1}
.duelo{top:640px;width:940px;background:${COR.cartao};border:2px solid ${COR.linha};border-radius:34px;padding:16px 0}
.duelo .lados{display:flex;justify-content:space-between;align-items:center;padding:24px 38px}.duelo .lados b{display:flex;align-items:center;gap:16px;font-family:"Saira Condensed";font-weight:800;font-size:40px;letter-spacing:2px}.duelo .lados span{font-size:30px;color:${COR.texto3}}
.duelo .lin{padding:24px 38px;border-top:2px solid ${COR.linha}}.duelo .t{display:flex;justify-content:space-between;align-items:baseline;font-family:"Big Shoulders Display";font-weight:800;font-size:64px}.duelo .t em{font-style:normal;font-family:"Saira Condensed";font-weight:700;font-size:28px;letter-spacing:2px;text-transform:uppercase;color:${COR.texto2}}
.duelo .br{display:flex;gap:10px;height:20px;margin-top:12px}.duelo .br i{display:block;height:100%;border-radius:10px;transform-origin:left}.duelo .br i.bb{transform-origin:right}
.lista{top:640px;width:940px;display:flex;flex-direction:column;gap:22px}.lista .it{display:flex;gap:26px;align-items:center;background:${COR.cartao};border:2px solid ${COR.linha};border-radius:30px;padding:34px 38px;font-size:44px;font-weight:700}.lista i{flex:none;width:30px;height:30px;border-radius:9px;background:${COR.limao}}
.split{top:640px;width:940px;display:grid;grid-template-columns:1fr 1fr;gap:24px}.split .lado{background:${COR.cartao};border:2px solid ${COR.linha};border-top:14px solid;border-radius:34px;padding:34px 30px 40px}
.split b{display:flex;align-items:center;gap:12px;font-size:26px}.split .man{margin-top:26px;font-size:96px}.split p{margin-top:18px;font-size:32px;line-height:1.3;color:${COR.texto2}}
.cta{top:760px;display:flex;flex-direction:column;align-items:center;gap:40px}.cta .site{font-size:44px;color:${COR.texto};padding:20px 34px;border-radius:20px;background:${COR.cartao};border:2px solid ${COR.linha}}
.cred{position:absolute;left:70px;right:150px;top:150px;font-size:20px;color:${COR.texto3};z-index:5}
.leg{position:absolute;left:70px;right:150px;bottom:360px;text-align:left;z-index:6}
.leg span{display:inline;padding:8px 14px;line-height:1.75;font-size:44px;font-weight:700;background:rgba(11,15,21,.88);color:${COR.creme};box-decoration-break:clone;-webkit-box-decoration-break:clone;border-radius:10px}
.leg span b{color:${COR.limao};font-weight:800;white-space:nowrap}
`;

// motor de animação dentro da página: render(t) posiciona tudo no tempo t (segundos)
const MOTOR = `
const E = { out: (x) => 1 - Math.pow(1 - x, 3), inout: (x) => x < .5 ? 4*x*x*x : 1 - Math.pow(-2*x + 2, 3)/2, back: (x) => { const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); } };
const cl = (x) => Math.max(0, Math.min(1, x));
const T = window.TEMPOS, TOTAL = window.TOTAL;
const cenas = [...document.querySelectorAll('.cena')];
function num(el, p) { const alvo = el.dataset.alvo; const m = /^([^\\d-]*)(-?[\\d.,]+)(.*)$/.exec(alvo); if (!m) return; const v = parseFloat(m[2].replace(/\\./g, '').replace(',', '.')); const dec = (m[2].split(',')[1] || '').length; const atual = v * E.out(p); el.textContent = m[1] + atual.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + m[3]; }
window.render = (t) => {
  document.querySelector('.prog i').style.width = (cl(t / TOTAL) * 100) + '%';
  cenas.forEach((c, i) => {
    const { ini, fim } = T[i], u = t - ini, d = fim - ini;
    const vis = t >= ini - 0.001 && (t < fim || i === cenas.length - 1);
    if (!vis) { c.style.opacity = 0; return; }
    const entra = cl(u / 0.28), sai = i === cenas.length - 1 ? 1 : cl((fim - t) / 0.2);
    c.style.opacity = Math.min(entra, sai);
    c.style.transform = 'translateY(' + ((1 - E.out(entra)) * 40) + 'px)';
    const r = c.querySelector('.rotulo'); if (r) { const p = E.out(cl(u / 0.35)); r.style.opacity = p; r.style.transform = 'translateX(' + ((1 - p) * -40) + 'px)'; }
    c.querySelectorAll('.man.h span').forEach((s, k) => { const p = E.out(cl((u - 0.08 - k * 0.1) / 0.4)); s.style.opacity = p; s.style.transform = 'translateY(' + ((1 - p) * 60) + 'px)'; s.style.clipPath = p >= 1 ? 'none' : 'inset(-40% -5% ' + ((1 - p) * 100) + '% -5%)'; });
    c.querySelectorAll('.jg:not(.mv)').forEach((j) => { const k = +j.dataset.k; const p = cl((u - 0.25 - k * 0.05) / 0.35); j.style.transform = 'scale(' + (p ? E.back(p) : 0) + ')'; });
    const q = c.querySelector('[data-morph]');
    if (q) {
      const F = JSON.parse(q.dataset.morph), N = JSON.parse(q.dataset.nomes), seg = Math.max(0.6, (d - 0.4) / F.length);
      const idx = Math.min(F.length - 1, Math.floor(Math.max(0, u - 0.3) / seg)), loc = cl(((Math.max(0, u - 0.3) - idx * seg) / seg - 0.55) / 0.45);
      const de = F[idx], para = F[Math.min(F.length - 1, idx + 1)], p = idx === F.length - 1 ? 0 : E.inout(loc);
      q.querySelectorAll('.jg.mv').forEach((j, k) => { const pop = cl((u - 0.15 - k * 0.04) / 0.3); j.style.left = (de[k][0] + (para[k][0] - de[k][0]) * p) + 'px'; j.style.top = (de[k][1] + (para[k][1] - de[k][1]) * p) + 'px'; j.style.transform = 'scale(' + (pop ? E.back(pop) : 0) + ')'; });
      q.querySelector('.esq').textContent = N[p > 0.5 ? Math.min(N.length - 1, idx + 1) : idx];
    }
    const b = c.querySelector('.bola');
    if (b) { const js = [...c.querySelectorAll('.jg')]; const ordem = [1, 3, 6, 8, 9, 10].filter((k) => js[k]); const passo = 0.9; const s = Math.max(0, u - 1.0); const k = Math.floor(s / passo) % (ordem.length - 1); const f = E.inout(cl((s % passo) / (passo * 0.75)));
      const a = js[ordem[k]], z = js[ordem[k + 1]]; if (a && z) { const ax = a.offsetLeft + 19, ay = a.offsetTop + 19, zx = z.offsetLeft + 19, zy = z.offsetTop + 19; b.style.left = (ax + (zx - ax) * f) + 'px'; b.style.top = (ay + (zy - ay) * f - Math.sin(f * Math.PI) * 30) + 'px'; b.style.opacity = u > 1.0 ? 1 : 0; } }
    c.querySelectorAll('.nums .num').forEach((n, k) => num(n, cl((u - 0.3 - k * 0.12) / 0.9)));
    c.querySelectorAll('.nums .cart, .lista .it, .split .lado, .capa .bloco').forEach((x, k) => { const p = E.out(cl((u - 0.2 - k * 0.14) / 0.45)); x.style.opacity = p; x.style.transform = 'translateY(' + ((1 - p) * 70) + 'px)'; });
    c.querySelectorAll('.duelo .br i').forEach((x, k) => { const p = E.out(cl((u - 0.3 - Math.floor(k / 2) * 0.15) / 0.7)); x.style.transform = 'scaleX(' + p + ')'; });
    const cta = c.querySelector('.cta svg'); if (cta) { const p = cl(u / 0.6); cta.style.transform = 'scale(' + (p ? E.back(p) : 0) + ') rotate(' + ((1 - p) * -12) + 'deg)'; }
    const leg = c.querySelector('.leg');
    if (leg) { const blocos = JSON.parse(leg.dataset.b); const fala = T[i].fala; const k = Math.min(blocos.length - 1, Math.floor(cl((u - 0.05) / Math.max(0.3, fala)) * blocos.length)); if (leg.dataset.k != k) { leg.dataset.k = k; leg.innerHTML = '<span>' + blocos[k] + '</span>'; } leg.style.opacity = u < fala + 0.15 ? 1 : 0; }
  });
};
`;

// legenda em blocos de ~6 palavras; números ficam em destaque
function blocosLegenda(fala) {
  const pal = String(fala).replace(/\s+/g, " ").trim().split(" ");
  const out = [];
  for (let i = 0; i < pal.length; i += 6) out.push(pal.slice(i, i + 6).join(" "));
  // números em destaque; esquemas como 4-2-3-1 ficam inteiros (não quebram de linha)
  return out.map((b) => esc(b).replace(/(\d[\d.,%]*(?:-\d+)*)/g, "<b>$1</b>"));
}

function htmlReel(reel, tempos, total, cfg) {
  const cenas = reel.cenas.map((c, i) => {
    const linhas = String(c.manchete || "").split("|").map((l) => `<span>${destaque(l)}</span>`).join("");
    const leg = c.legenda === false ? "" : `<div class="leg" data-b='${JSON.stringify(blocosLegenda(c.legendaTexto || c.fala)).replace(/'/g, "&#39;")}'></div>`;
    const vis = visual({ ...c.visual, site: cfg.site }); const cred = [creditoEscudos(vis), c.credito].filter(Boolean).join(" · ");
    return `<section class="cena" data-i="${i}">${cred ? `<div class="cred">${esc(cred)}</div>` : ""}<div class="txt">${c.rotulo ? `<div class="rot rotulo">${esc(c.rotulo)}</div>` : ""}${linhas ? `<h1 class="man h">${linhas}</h1>` : ""}</div>${vis}${leg}</section>`;
  }).join("");
  return pagina({ w: W, h: H, css: CSS, corpo: `<div class="fundo"></div><div class="prog"><i></i></div><div class="marca">${simbolo({ tam: 58, raio: 18 })}Entre Linhas</div>${cenas}`,
    script: `window.TEMPOS=${JSON.stringify(tempos)};window.TOTAL=${total};${MOTOR}` });
}

/* ---------- monta o Reel ---------- */
export async function gerarReel(reel, pastaTrab, destinoMp4, cfg, log = console.log) {
  const ff = ffmpeg();
  fs.mkdirSync(pastaTrab, { recursive: true });
  // 1) narração
  const cenasJson = path.join(pastaTrab, "cenas.json");
  fs.writeFileSync(cenasJson, JSON.stringify({ voz: reel.voz || "pt-BR-AntonioNeural", velocidade: reel.velocidade || "+8%", tom: reel.tom || "+3Hz", falas: reel.cenas.map((c) => c.falaTTS || c.fala) }));
  const v = spawnSync("py", [path.join(RAIZ, "social", "voz.py"), cenasJson, pastaTrab], { encoding: "utf8" });
  if (v.status !== 0) throw new Error(`narração falhou: ${v.stderr.slice(-400)}`);
  const durs = reel.cenas.map((_, i) => duracao(ff, path.join(pastaTrab, `cena-${String(i + 1).padStart(2, "0")}.mp3`)));
  // 2) linha do tempo: cada cena dura a sua fala + respiro
  let t = 0;
  const tempos = durs.map((d, i) => { const ini = i === 0 ? 0 : t; const fim = (i === 0 ? LEAD : ini) + d + GAP + (reel.cenas[i].pausa || 0); t = fim; return { ini, fim, fala: d }; });
  const total = t + CAUDA;
  // áudio final: falas com os atrasos certos, tratadas e no volume de Reels
  const entradas = durs.flatMap((_, i) => ["-i", path.join(pastaTrab, `cena-${String(i + 1).padStart(2, "0")}.mp3`)]);
  const atrasos = tempos.map((tp, i) => `[${i}:a]adelay=${Math.round(((i === 0 ? LEAD : tp.ini)) * 1000)}|${Math.round(((i === 0 ? LEAD : tp.ini)) * 1000)}[a${i}]`).join(";");
  const mix = `${atrasos};${tempos.map((_, i) => `[a${i}]`).join("")}amix=inputs=${tempos.length}:normalize=0,highpass=f=75,equalizer=f=160:t=q:w=1.1:g=2.5,equalizer=f=3000:t=q:w=1.3:g=3.5,equalizer=f=7500:t=q:w=1.5:g=-2,acompressor=threshold=-20dB:ratio=3:attack=6:release=110:makeup=2,loudnorm=I=-14:TP=-1.5:LRA=9,apad=whole_dur=${total.toFixed(2)}[out]`;
  const voz = path.join(pastaTrab, "narracao.m4a");
  const a = spawnSync(ff, ["-y", "-hide_banner", "-loglevel", "error", ...entradas, "-filter_complex", mix, "-map", "[out]", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-t", total.toFixed(2), voz], { encoding: "utf8" });
  if (a.status !== 0) throw new Error(`áudio falhou: ${a.stderr.slice(-400)}`);
  log(`  narração: ${durs.length} cenas, ${total.toFixed(1)} s`);
  // 3) quadros
  const html = path.join(pastaTrab, "reel.html");
  fs.writeFileSync(html, htmlReel(reel, tempos, total, cfg));
  const nav = await chromium.launch({ channel: "chrome" });
  const pg = await nav.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await pg.goto("file:///" + html.replace(/\\/g, "/"));
  await pg.evaluate(() => document.fonts.ready);
  await esperaImagens(pg);
  await pg.waitForTimeout(300);
  const quadros = Math.ceil(total * FPS);
  const enc = spawn(ff, ["-y", "-hide_banner", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-i", voz,
    "-vf", "scale=in_range=full:out_range=limited,format=yuv420p", "-color_range", "tv", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-profile:v", "high", "-r", String(FPS), "-c:a", "copy", "-shortest", "-movflags", "+faststart", destinoMp4], { stdio: ["pipe", "ignore", "pipe"] });
  let erroEnc = ""; enc.stderr.on("data", (d) => (erroEnc += d));
  const fimEnc = new Promise((res) => enc.on("close", res));
  for (let f = 0; f < quadros; f++) {
    await pg.evaluate((tt) => window.render(tt), f / FPS);
    const img = await pg.screenshot({ type: "jpeg", quality: 92 });
    if (!enc.stdin.write(img)) await new Promise((r) => enc.stdin.once("drain", r));
    if (f % (FPS * 10) === 0) log(`  quadros: ${f}/${quadros}`);
  }
  enc.stdin.end();
  const cod = await fimEnc;
  // capa do Reel (quadro da primeira cena, já montada)
  await pg.evaluate((tt) => window.render(tt), Math.min(1.4, tempos[0].fim - 0.1));
  await pg.screenshot({ path: destinoMp4.replace(/\.mp4$/, "-capa.jpg"), type: "jpeg", quality: 92 });
  await nav.close();
  if (cod !== 0) throw new Error(`vídeo falhou: ${erroEnc.slice(-400)}`);
  return { duracao: total, cenas: tempos.length };
}
