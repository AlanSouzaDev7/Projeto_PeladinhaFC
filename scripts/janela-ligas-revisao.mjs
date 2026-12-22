/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura e40aeec539 · Entre Linhas */
/* Página para o dono conferir caixa, folha e valor do elenco de cada clube das ligas de fora ANTES de publicar a Janela deles.
   Lê dados/mercado/<clube>.json dos clubes de dados/ligas/clubes.json e grava docs/privado/janela-ligas.html (fora do Git).
   Uso: node scripts/janela-ligas-revisao.mjs */
import fs from "node:fs";
const R = new URL("../", import.meta.url), le = (f) => JSON.parse(fs.readFileSync(new URL(f, R), "utf8"));
const ix = le("dados/ligas/clubes.json"), NOME = {};
for (const f of fs.readdirSync(new URL("dados/ligas/", R))) if (/^site-/.test(f)) { const d = le(`dados/ligas/${f}`); for (const c of Object.values(d.cadastro)) NOME[c.id] = [c.name, d.liga]; }
const eur = (v) => `€ ${(v / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`, brl = (v) => `R$ ${(v / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`;
const linhas = [];
for (const sid of Object.keys(ix.liga)) {
  const f = new URL(`dados/mercado/${sid}.json`, R);
  if (!fs.existsSync(f)) continue;
  const d = JSON.parse(fs.readFileSync(f, "utf8")), reais = d.elenco.filter((j) => j.fontes.includes("Transfermarkt (valor)")).length;
  linhas.push([ix.liga[sid], NOME[sid]?.[0] || sid, d.elenco.length, reais, d.valorTotal, Math.round(d.valorTotal * 0.08), d.folhaMensal]);
}
linhas.sort((a, b) => a[0].localeCompare(b[0]) || b[4] - a[4]);
const e = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
fs.mkdirSync(new URL("docs/privado/", R), { recursive: true });
fs.writeFileSync(new URL("docs/privado/janela-ligas.html", R), `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Janela: caixa e folha das ligas de fora</title>
<style>body{font:14px system-ui,sans-serif;max-width:1100px;margin:0 auto;padding:20px;background:#111;color:#eee}table{border-collapse:collapse;width:100%}td,th{padding:6px 8px;border-bottom:1px solid #333;text-align:right}td:nth-child(1),td:nth-child(2),th:nth-child(1),th:nth-child(2){text-align:left}th{position:sticky;top:0;background:#1b1b1f}.baixo{color:#fb6}</style>
<h1>Janela das ligas de fora: caixa e folha para você conferir</h1>
<p>Como cada número é feito (o mesmo critério para todos os clubes, porque nenhum deles publica o caixa disponível):</p>
<ul><li><b>Valor do elenco</b>: valor de mercado do Transfermarkt de cada jogador, quando existe; sem ele, a estimativa do Entre Linhas (idade, posição, liga e minutos jogados). A coluna "com valor real" diz quantos vieram do Transfermarkt.</li>
<li><b>Caixa para reforços</b>: 8% do valor do elenco (é o que o site já usa quando um clube não tem orçamento divulgado).</li>
<li><b>Folha mensal</b>: a soma dos salários estimados pelo valor de mercado de cada jogador (9% a 15% do valor por ano, conforme a liga), em reais. Tende a ficar <b>abaixo</b> da folha real dos clubes muito ricos.</li></ul>
<p>Diga se aprova este critério, ou se prefere que algum clube (ou liga) use outro número. Até você aprovar, a Janela dos clubes de fora não vai para o site oficial.</p>
<table><thead><tr><th>Liga</th><th>Clube</th><th>Jogadores</th><th>Com valor real</th><th>Valor do elenco</th><th>Caixa para reforços</th><th>Folha mensal</th></tr></thead><tbody>
${linhas.map(([l, n, j, r, v, c, f]) => `<tr><td>${e(l)}</td><td>${e(n)}</td><td>${j}</td><td class="${r < j / 2 ? "baixo" : ""}">${r}</td><td>${eur(v)}</td><td>${eur(c)}</td><td>${brl(f)}</td></tr>`).join("")}
</tbody></table></html>`);
console.log(`${linhas.length} clubes em docs/privado/janela-ligas.html`);
