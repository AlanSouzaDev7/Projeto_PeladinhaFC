/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 4d0c134e1b · Entre Linhas */
/* ==========================================================================
   Entre Linhas — QA automático (plano, Fase 8) sobre o site montado (node scripts/montar-site.mjs <pasta>):
     1. varredura de links: todo link interno das páginas estáticas e todo endereço dos sitemaps existe na pasta;
     2. dados: em cada liga e copa de fora, pontos = 3V + E (sem punição), jogos = V + E + D, data no formato certo e
        nenhum jogo do futuro com placar final;
     3. imagens: nenhuma imagem do site principal foi apagada nesta branch (git, contra origin/main);
     4. segunda fonte: quais ligas já têm 3 rodadas conferidas com o TheSportsDB (plano 7.6);
     5. páginas para buscadores: título, canônico, dados estruturados e texto no HTML.
   Grava docs/relatorio-qa.md. Uso: node scripts/qa.mjs <pasta do site montado>   (sai com erro se algo falhar)
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = path.resolve(process.argv[2] || "");
if (!process.argv[2] || !fs.existsSync(path.join(SITE, "index.html"))) { console.error("uso: node scripts/qa.mjs <pasta do site montado>"); process.exit(2); }
const le = (arq, padrao = null) => { try { return JSON.parse(fs.readFileSync(arq, "utf8")); } catch { return padrao; } };
const secoes = [], falhas = [];
const secao = (titulo, ok, linhas) => { secoes.push({ titulo, ok, linhas }); if (!ok) falhas.push(titulo); console.log(`${ok ? "ok    " : "FALHOU"} · ${titulo}`); };

/* 1. links */
const htmls = [];
const anda = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (!/^(img|assets|dados|js|css|node_modules)$/.test(f.name)) anda(p); } else if (f.name.endsWith(".html")) htmls.push(p); } };
anda(SITE);
const existe = (u) => {
  const c = decodeURI(u.split(/[?#]/)[0]).replace(/^\//, "");
  if (!c) return true;
  return [c, `${c}.html`, path.join(c, "index.html")].some((x) => fs.existsSync(path.join(SITE, x)));
};
const quebrados = new Map();
let nLinks = 0;
for (const h of htmls) {
  const t = fs.readFileSync(h, "utf8");
  for (const m of t.matchAll(/<a [^>]*href="(\/[^"#]*)"/g)) {
    nLinks++;
    if (/^\/(api|widget)\b/.test(m[1])) continue;
    if (!existe(m[1])) quebrados.set(m[1], path.relative(SITE, h));
  }
}
const sitemaps = fs.readdirSync(SITE).filter((f) => /^sitemap.*\.xml$/.test(f));
let nSitemap = 0;
for (const s of sitemaps) for (const m of fs.readFileSync(path.join(SITE, s), "utf8").matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)) { nSitemap++; if (!/\.xml$/.test(m[1]) && !existe(m[1])) quebrados.set(m[1], s); }
secao("Varredura de links", quebrados.size === 0, [`${htmls.length} páginas estáticas, ${nLinks} links internos e ${nSitemap} endereços em ${sitemaps.length} sitemaps conferidos.`,
  ...(quebrados.size ? [...quebrados].slice(0, 20).map(([u, de]) => `Quebrado: \`${u}\` (em ${de})`) : ["Nenhum link quebrado."])]);

/* 2. dados das ligas e copas de fora */
const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const problemas = [];
let nComp = 0, nJogos = 0;
for (const f of fs.readdirSync(path.join(RAIZ, "dados/ligas")).filter((x) => /^[a-z0-9-]+\.json$/.test(x))) {
  const d = le(path.join(RAIZ, "dados/ligas", f), {});
  if (!d.mundo || !d.jogos) continue;
  nComp++; nJogos += d.jogos.length;
  for (const r of d.copa ? [] : d.geral || []) {
    if (r.j !== r.v + r.e + r.d) problemas.push(`${d.nome}: ${r.nome} com ${r.j} jogos e ${r.v}V ${r.e}E ${r.d}D`);
    if (r.p !== 3 * r.v + r.e && !r.pun) problemas.push(`${d.nome}: ${r.nome} com ${r.p} pontos e ${r.v}V ${r.e}E`);
  }
  for (const j of d.jogos) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(j.data || "")) problemas.push(`${d.nome}: jogo ${j.id} sem data válida`);
    if (j.data > hoje && j.estado === "post") problemas.push(`${d.nome}: jogo ${j.id} de ${j.data} já encerrado`);
  }
}
secao("Dados das ligas e copas de fora", problemas.length === 0, [`${nComp} competições e ${nJogos} jogos conferidos (pontos = 3V + E, jogos = V + E + D, datas).`,
  ...(problemas.length ? problemas.slice(0, 20) : ["Nenhuma inconsistência."])]);

/* 3. imagens apagadas */
let apagadas = [];
try {
  apagadas = execFileSync("git", ["diff", "--diff-filter=D", "--name-only", "origin/main...HEAD", "--", "img", "assets"], { cwd: RAIZ, encoding: "utf8" }).split("\n").filter(Boolean);
} catch { apagadas = null; }
secao("Imagens (nenhuma removida sem aprovação)", apagadas !== null && apagadas.length === 0, [apagadas === null ? "Não deu para consultar o git." : apagadas.length ? `Apagadas: ${apagadas.slice(0, 20).join(", ")}` : "Nenhuma imagem apagada em relação ao site principal."]);

/* 4. segunda fonte, 3 rodadas */
const conf = le(path.join(RAIZ, "dados/ligas/conferencia.json"), {}) || {};
const ok3 = Object.entries(conf).filter(([, v]) => v.tresRodadas).map(([k]) => k), parcial = Object.entries(conf).filter(([, v]) => !v.tresRodadas).map(([k, v]) => `${k}: ${(v.rodadasConferidas || []).length} rodada(s) conferida(s), último estado ${v.status}`);
secao("Conferência com a segunda fonte (3 rodadas por liga)", !Object.values(conf).some((v) => v.status === "divergente"), [
  `Com 3 rodadas conferidas: ${ok3.length ? ok3.join(", ") : "nenhuma ainda (o histórico por rodada começou agora; cada liga é conferida a cada 6 horas)"}.`, ...parcial.slice(0, 20)]);

/* 5. SEO */
const amostra = htmls.filter((h) => /[\\/](liga|clube|jogo|jogador)[\\/]/.test(h));
const semSEO = amostra.filter((h) => { const t = fs.readFileSync(h, "utf8"); return !/<link rel="canonical"/.test(t) || !/application\/ld\+json/.test(t) || !/<article class="wrap seo-inicial"><h1>/.test(t); });
secao("Páginas para buscadores", semSEO.length === 0, [`${amostra.length} páginas de liga, clube, jogo e jogador com título, canônico, dados estruturados e texto no HTML.`, ...semSEO.slice(0, 10).map((h) => `Incompleta: ${path.relative(SITE, h)}`)]);

const md = `# Relatório de QA do Entre Linhas

Gerado por \`node scripts/qa.mjs\` em ${new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}, sobre o site montado da branch de desenvolvimento.
Os testes automáticos (unitários, de navegador e de interface) rodam no GitHub a cada envio; este relatório cobre o roteiro
da Fase 8 que não é teste de unidade.

${secoes.map((s) => `## ${s.ok ? "✅" : "❌"} ${s.titulo}\n\n${s.linhas.map((l) => `- ${l}`).join("\n")}\n`).join("\n")}
## Pendências que dependem do dono

- Conferência manual de 10 jogos e 10 jogadores por liga com a fonte oficial (o robô já confere a tabela com uma
  segunda fonte, mas a amostra manual é do dono).
- Capturas de referência da regressão visual: aprovar na primeira execução.
`;
fs.writeFileSync(path.join(RAIZ, "docs/relatorio-qa.md"), md);
console.log(`\nrelatório em docs/relatorio-qa.md · ${falhas.length} seção(ões) com falha`);
if (falhas.length) process.exit(1);
