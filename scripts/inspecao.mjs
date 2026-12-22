#!/usr/bin/env node
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 73ec072b6c · Entre Linhas */
/* Inspeção diária do site no ar (roda às 17h pela tarefa agendada "Inspeção diária do Entre Linhas").
   Só LÊ: não muda nada no site. Confere o que um visitante veria e devolve cada problema com a gravidade:
     grave → o site, a API, o login ou a publicação estão quebrados para todo mundo (avisar o dono);
     menor → algo pontual que dá para consertar sozinho (imagem quebrada, dado atrasado, página que faltou).
   Saída: relatório legível na tela e JSON em --json <arquivo>. Código de saída 2 se houver problema grave.
     node --use-system-ca scripts/inspecao.mjs [--json saida.json] */
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const SITE = "https://entrelinhasfc.pages.dev";
const ANTIGO = "https://cazestats.pages.dev";
const API = "https://cazestats-api.alanmartinsdesouza07.workers.dev";
const UA = { "User-Agent": "Mozilla/5.0 (EntreLinhasInspecao/1.0)" };
const achados = [];
const ok = [];
const grave = (area, msg, dica) => achados.push({ gravidade: "grave", area, msg, dica });
const menor = (area, msg, dica) => achados.push({ gravidade: "menor", area, msg, dica });

async function pega(url, opt = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), opt.ms || 15000);
  const t0 = Date.now();
  try {
    const r = await fetch(url, { headers: UA, redirect: opt.redirect || "follow", signal: ctl.signal, method: opt.method || "GET" });
    const corpo = opt.corpo === false ? "" : await r.text();
    return { status: r.status, headers: r.headers, corpo, ms: Date.now() - t0, url: r.url };
  } catch (e) { return { status: 0, erro: e.name === "AbortError" ? "demorou mais de 15 s" : e.message, ms: Date.now() - t0, headers: new Headers(), corpo: "" }; }
  finally { clearTimeout(t); }
}
// "18/12/2026 às 17:52" → Date
const dataBR = (s) => { const m = /(\d{2})\/(\d{2})\/(\d{4})\D+(\d{2}):(\d{2})/.exec(String(s || "")); return m ? new Date(`${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}:00-03:00`) : null; };
const horasDesde = (d) => (Date.now() - d.getTime()) / 36e5;

// 1. o site abre, rápido, com as proteções
const home = await pega(`${SITE}/`);
if (home.status !== 200) grave("site", `a página inicial respondeu ${home.status || home.erro}`, "ver a publicação no Cloudflare Pages e a última execução de \"Publicar\" no GitHub");
else {
  ok.push(`página inicial ${home.ms} ms`);
  if (home.ms > 6000) menor("site", `a página inicial demorou ${home.ms} ms`, "ver se algum arquivo grande entrou na publicação");
  if (!/<title>[^<]*Entre Linhas/i.test(home.corpo)) grave("site", "a página inicial não tem o título do Entre Linhas (publicação errada?)", "comparar com o index.html do repositório");
  for (const [h, nome] of [["content-security-policy", "CSP"], ["strict-transport-security", "HSTS"], ["x-content-type-options", "nosniff"]]) if (!home.headers.get(h)) grave("segurança", `cabeçalho de proteção ${nome} sumiu`, "conferir o arquivo _headers gerado por scripts/montar-site.mjs");
}

// 2. arquivos essenciais
for (const arq of ["js/data.js", "js/app.js", "js/tecnico.js", "js/mercado.js", "css/recursos.css", "sitemap.xml", "robots.txt", ".well-known/security.txt", "manifest.webmanifest", "sw.js", "dados/live-data.json"]) {
  const r = await pega(`${SITE}/${arq}`, { corpo: arq.endsWith(".json") });
  if (r.status !== 200) (arq.startsWith("js/") || arq.startsWith("css/") ? grave : menor)("arquivos", `${arq} respondeu ${r.status || r.erro}`, "conferir se o arquivo está em ENTRA de scripts/montar-site.mjs e no repositório");
}

// 3. escudos da Série A (todos os 20, nos dois tamanhos)
try {
  const ids = [...fs.readFileSync("js/data.js", "utf8").matchAll(/^ {2}"([a-z-]+)": "img\/escudos\/serie-a\/\1\.png"/gm)].map((m) => m[1]);
  if (ids.length !== 20) menor("escudos", `js/data.js lista ${ids.length} escudos locais (deveriam ser 20)`, "rodar node tests/escudos.mjs");
  const quebrados = [];
  for (const id of ids) for (const f of [`${id}.png`, `${id}-120.png`]) { const r = await pega(`${SITE}/img/escudos/serie-a/${f}`, { method: "HEAD", corpo: false }); if (r.status !== 200) quebrados.push(`${f} (${r.status || r.erro})`); }
  if (quebrados.length) menor("escudos", `escudos que não abrem: ${quebrados.join(", ")}`, "rodar node --use-system-ca scripts/baixar-escudos.mjs e publicar");
  else ok.push(`${ids.length * 2} escudos ok`);
} catch (e) { menor("escudos", `não deu para conferir: ${e.message}`); }

// 4. dados frescos (o robô do GitHub atualiza a cada ~15 min em dia de jogo)
const live = await pega(`${SITE}/dados/live-data.json`);
try {
  const d = JSON.parse(live.corpo || "{}");
  const quando = dataBR(d.updated);
  if (!quando) menor("dados", "live-data.json sem data de atualização");
  else if (horasDesde(quando) > 48) grave("dados", `os dados do site estão parados desde ${d.updated}`, "ver as últimas execuções de \"Atualizar dados\" no GitHub Actions");
  else if (horasDesde(quando) > 12) menor("dados", `os dados do site não atualizam desde ${d.updated}`, "ver a última execução de \"Atualizar dados\"");
  else ok.push(`dados de ${d.updated}`);
  if (!Array.isArray(d.standings) || d.standings.length < 20) menor("dados", `a tabela tem ${d.standings?.length ?? 0} linhas`, "ver a coleta da tabela no robô");
} catch { grave("dados", "dados/live-data.json não é um JSON válido no ar"); }

// 5. a API (Worker): saúde, assistente e mercado
const st = await pega(`${API}/status`);
if (st.status !== 200) grave("api", `a API respondeu ${st.status || st.erro} em /status`, "ver o Worker cazestats-api no painel da Cloudflare (npx wrangler tail)");
else ok.push(`API ${st.ms} ms`);
const asst = await pega(`${API}/assistente/temporada?clube=cruzeiro&ano=2025`, { ms: 20000 });
if (asst.status !== 200) menor("api", `o assistente (temporadas) respondeu ${asst.status || asst.erro}`, "ver worker/assistente.mjs e a API da ESPN");
const emp = await pega(`${API}/emprestimo/regras`);
if (emp.status !== 200) menor("api", `o empréstimo (regras) respondeu ${emp.status || emp.erro}`, "ver worker/emprestimo.mjs e se o Worker foi publicado");

// 6. endereço antigo continua levando ao novo
const ant = await pega(`${ANTIGO}/`, { redirect: "manual", corpo: false });
if (![301, 302, 307, 308].includes(ant.status) || !String(ant.headers.get("location") || "").startsWith(SITE)) menor("domínio", `o endereço antigo respondeu ${ant.status || ant.erro} sem levar ao novo`, "conferir o _redirects/Function do projeto cazestats no Cloudflare");

// 7. CI do GitHub na main
try {
  const runs = JSON.parse(execFileSync("gh", ["run", "list", "-L", "20", "--branch", "main", "--json", "name,conclusion,status,createdAt,url"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
  const ultimo = {};
  for (const r of runs) if (r.status === "completed" && !ultimo[r.name]) ultimo[r.name] = r;
  for (const r of Object.values(ultimo)) {
    if (r.conclusion === "success" || r.conclusion === "skipped") continue;
    (/Publicar|Testes|Segurança/.test(r.name) ? grave : menor)("ci", `a última execução de "${r.name}" terminou em ${r.conclusion}`, r.url);
  }
  ok.push(`CI: ${Object.keys(ultimo).length} fluxos conferidos`);
} catch { menor("ci", "não deu para ler o GitHub Actions (gh sem login?)"); }

// 8. fotos dos jogadores (guardadas no site ou de fora; amostra): link quebrado vira foto/escudo desenhado, mas é sinal de dado velho
try {
  const fotos = JSON.parse(fs.readFileSync("dados/fotos.json", "utf8"));
  const urls = Object.values(fotos).flatMap((c) => Object.values(c || {}).map((f) => f?.u)).filter(Boolean).map((u) => (/^https:/.test(u) ? u : `${SITE}/${u}`));
  const amostra = urls.sort(() => Math.random() - 0.5).slice(0, 25);
  const ruins = [];
  for (const u of amostra) { const r = await pega(u, { method: "HEAD", corpo: false, ms: 8000 }); if (r.status >= 400) ruins.push(`${r.status} ${u}`); }
  if (ruins.length >= 3) menor("fotos", `${ruins.length} de ${amostra.length} fotos de jogador (amostra) não abrem`, ruins.slice(0, 5).join(" | "));
  else ok.push(`fotos: ${amostra.length - ruins.length}/${amostra.length} da amostra ok`);
} catch { /* sem fotos guardadas */ }

// 9. quem está sem foto (relatório da rotina server/fotos_faltantes.py, refeito pelo robô a cada rodada)
try {
  const r = await pega(`${API}/dados/fotos-faltantes.json`);
  const d = JSON.parse(r.status === 200 ? r.corpo : fs.readFileSync("dados/fotos-faltantes.json", "utf8"));
  const jogaram = d.faltam.filter((j) => j.min > 0);
  const dica = "rodar python -X utf8 server/fotos_faltantes.py neste computador (FotMob e elencos de base do Transfermarkt), olhar as fotos novas, testar e publicar";
  if (jogaram.length) menor("fotos", `${jogaram.length} jogador(es) que já entraram em campo estão sem foto: ${jogaram.slice(0, 8).map((j) => `${j.nome} (${j.clube})`).join(", ")}`, dica);
  if (Date.now() - new Date(d.atualizado).getTime() > 2 * 864e5) menor("fotos", `a rotina das fotos que faltam não roda desde ${d.atualizado}`, "ver \"fotos que faltam\" no registro de \"Atualizar dados\"");
  ok.push(`fotos: ${d.comFoto} de ${d.total} jogadores (${d.faltam.length} sem, ${jogaram.length} deles já jogaram)`);
} catch (e) { menor("fotos", `não deu para ler o relatório de fotos que faltam: ${e.message}`); }

const relatorio = { quando: new Date().toISOString(), site: SITE, graves: achados.filter((a) => a.gravidade === "grave").length, menores: achados.filter((a) => a.gravidade === "menor").length, achados, ok };
const i = process.argv.indexOf("--json");
if (i > 0 && process.argv[i + 1]) fs.writeFileSync(process.argv[i + 1], JSON.stringify(relatorio, null, 2));
console.log(`Inspeção ${relatorio.quando}: ${relatorio.graves} grave(s), ${relatorio.menores} menor(es)`);
for (const a of achados) console.log(`  [${a.gravidade}] ${a.area}: ${a.msg}${a.dica ? `\n      → ${a.dica}` : ""}`);
console.log(`  ok: ${ok.join(" · ")}`);
process.exit(relatorio.graves ? 2 : 0);
