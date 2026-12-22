/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 766ae7b16a · Entre Linhas */
/* ==========================================================================
   Entre Linhas — monta a versão publicada do site em _site/ (Cloudflare Pages), sem framework e sem dependências.
     · versão em cada CSS e JS (E3): index.html passa a pedir css/base.css?v=<hash do conteúdo>. Depois de publicar,
       ninguém fica com código antigo em cache misturado a dados novos;
     · _headers (Cloudflare Pages): cache longo para fontes, marca e fotos; curto para dados; cabeçalhos de segurança;
     · robots.txt e sitemap.xml (E6);
     · só entra o que o site usa (nada de server/, tests/, node_modules/, .git/).
   Uso: node scripts/montar-site.mjs [pasta-de-saida]   (padrão: _site)
   ========================================================================== */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { geraPaginas, clubesDoSite } from "./paginas-busca.mjs";
import { gravaEmprestimos } from "./emprestimos-dados.mjs";
import { indiceBusca } from "./indice-busca.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SAIDA = path.resolve(RAIZ, process.argv[2] || "_site");
const SITE = process.env.SITE_URL || "https://entrelinhasfc.pages.dev/";
const ENTRA = ["index.html", "entrar-app.html", "sw.js", "manifest.webmanifest", "css", "js", "assets", "dados", "img", "media", "prints", "widget"];

fs.rmSync(SAIDA, { recursive: true, force: true });
fs.mkdirSync(SAIDA, { recursive: true });
for (const item of ENTRA) {
  const de = path.join(RAIZ, item);
  if (fs.existsSync(de)) fs.cpSync(de, path.join(SAIDA, item), { recursive: true });
}

// versão pelo conteúdo: muda só o arquivo que mudou
const hash = (arq) => createHash("sha1").update(fs.readFileSync(path.join(SAIDA, arq))).digest("hex").slice(0, 10);
let html = fs.readFileSync(path.join(SAIDA, "index.html"), "utf8");
html = html.replace(/(href|src)="((?:css|js)\/[^"?]+\.(?:css|js))"/g, (_, attr, arq) => `${attr}="${arq}?v=${hash(arq)}"`);
// núcleo pedido de uma vez: com a política de conteúdo (CSP) numa <meta>, o Chrome desliga a leitura antecipada do HTML e
// só descobria cada <script> quando o anterior terminava (21 arquivos em fila, com a rede parada entre um e outro).
// Prioridade baixa: estilos e fontes passam na frente, e o primeiro desenho não atrasa.
// As <link> ficam depois dos estilos e antes do primeiro <script> que trava a leitura
const NUCLEO = [...html.slice(html.indexOf("<body")).matchAll(/<script src="(js\/[^"]+)"><\/script>/g)].map((m) => m[1]);
const ANTES = /( *<!-- segurança e tema antes de desenhar a página)/;
if (NUCLEO.length < 10 || !ANTES.test(html)) throw new Error("index.html mudou: confira a lista do núcleo adiantado");
html = html.replace(ANTES, `${NUCLEO.map((f) => `  <link rel="preload" as="script" fetchpriority="low" href="${f}" />\n`).join("")}$1`);
fs.writeFileSync(path.join(SAIDA, "index.html"), html);
// páginas para buscadores e prévia de link: /jogo/..., /clube/..., /jogador/... (scripts/paginas-busca.mjs)
const PAGINAS = geraPaginas({ raiz: RAIZ, saida: SAIDA, site: SITE, html });
// o que a etapa seguinte desenha (scripts/imagens-compartilhar.mjs): fica ao lado da pasta, fora do que é publicado
fs.writeFileSync(`${SAIDA}.imagens.json`, JSON.stringify({ site: SITE, paginas: PAGINAS.imagens }));
// widget para outros sites: nome curto, sigla e cores de cada clube (widget/widget.js)
fs.writeFileSync(path.join(SAIDA, "widget", "clubes.json"), JSON.stringify(Object.fromEntries(clubesDoSite(RAIZ).map((c) => [c.id, { a: c.abbr, s: c.short, c: c.colors }]))));

// mesa de empréstimos da API (worker/emprestimo.mjs): valores, salários e os últimos 10 jogos de cada jogador
gravaEmprestimos(RAIZ, path.join(SAIDA, "dados", "mercado", "emprestimos"));
// índice da busca: clubes, jogadores e técnicos de todas as ligas (refeito a cada montagem, com os dados do robô)
fs.writeFileSync(path.join(SAIDA, "dados", "busca.json"), JSON.stringify(indiceBusca(RAIZ)));

// política de conteúdo também no cabeçalho (vale antes do HTML ser lido e permite frame-ancestors, que a <meta> não
// aceita): a mesma do index.html, para nunca divergirem
const CSP_META = (/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html) || [])[1];
if (!CSP_META) throw new Error("index.html sem a política de conteúdo (Content-Security-Policy)");
// base-uri 'self' no cabeçalho: as páginas para buscadores (/clube/..., /jogo/...) usam <base href="/">; base de outro
// endereço continua proibida (a <meta> do index.html segue com 'none', que vale só depois do <base>)
const CSP = `${CSP_META.replace("base-uri 'none'", "base-uri 'self'")}; frame-ancestors 'none'; upgrade-insecure-requests`;
fs.writeFileSync(path.join(SAIDA, "_headers"), `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: geolocation=(), camera=(), microphone=(self), payment=(), usb=(), interest-cohort=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  Cross-Origin-Opener-Policy: same-origin-allow-popups
  X-Permitted-Cross-Domain-Policies: none
  Content-Security-Policy: ${CSP}
/index.html
  Cache-Control: no-cache
/sw.js
  Cache-Control: no-cache
/jogo/*
  Cache-Control: public, max-age=300
/widget/*
  ! X-Frame-Options
  ! Content-Security-Policy
  ! Cross-Origin-Opener-Policy
  Content-Security-Policy: frame-ancestors *
  Cache-Control: public, max-age=300
/clube/*
  Cache-Control: public, max-age=3600
/jogador/*
  Cache-Control: public, max-age=3600
/
  Cache-Control: no-cache
/css/*
  Cache-Control: public, max-age=3600
/js/*
  Cache-Control: public, max-age=3600
/assets/*
  Cache-Control: public, max-age=2592000
/img/*
  Cache-Control: public, max-age=604800
/media/*
  Cache-Control: public, max-age=2592000
/dados/*
  Cache-Control: public, max-age=60
`);
// os .js de dados não podem ficar presos por um ano: a versão do index.html só cobre os scripts que ele cita
for (const dado of ["live-data", "player-stats", "departamento-medico", "squads", "club-form", "heatmaps", "raio-x", "fotos", "escalacoes"]) {
  fs.appendFileSync(path.join(SAIDA, "_headers"), `/js/${dado}.js\n  Cache-Control: public, max-age=60\n`);
}
fs.appendFileSync(path.join(SAIDA, "_headers"), "/js/jogadores/*\n  Cache-Control: public, max-age=300\n/js/mercado/*\n  Cache-Control: public, max-age=300\n/js/competicoes/*\n  Cache-Control: public, max-age=300\n");

fs.writeFileSync(path.join(SAIDA, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /dados/\nSitemap: ${SITE}sitemap.xml\n`);
const hoje = new Date().toISOString().slice(0, 10);
// um sitemap por tipo de página e o índice (sitemap.xml continua sendo o endereço do robots.txt e do Search Console);
// lastmod é o dia em que o conteúdo mudou: a data do jogo encerrado ou do último jogo do jogador
const CREDITO = "<!-- Entre Linhas · autor: Alan Evangelista De Souza Martins · A.E.S.M (scripts/paginas-busca.mjs). -->";
const tipoDe = (u) => (/\/(jogo|clube|jogador)\//.exec(u)?.[1] || "paginas");
const MAPAS = { paginas: [SITE], clube: [], jogo: [], jogador: [] };
for (const u of PAGINAS) MAPAS[tipoDe(u)].push(u);
const NOME_MAPA = { paginas: "sitemap-paginas.xml", clube: "sitemap-clubes.xml", jogo: "sitemap-jogos.xml", jogador: "sitemap-jogadores.xml" };
const mapas = Object.entries(MAPAS).filter(([, l]) => l.length).map(([t, l]) => {
  const mod = (u) => PAGINAS.quando?.[u] || hoje;
  fs.writeFileSync(path.join(SAIDA, NOME_MAPA[t]), `<?xml version="1.0" encoding="UTF-8"?>\n${CREDITO}\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${l.map((u) => `  <url><loc>${u}</loc><lastmod>${mod(u)}</lastmod></url>`).join("\n")}\n</urlset>\n`);
  return `  <sitemap><loc>${SITE}${NOME_MAPA[t]}</loc><lastmod>${l.map(mod).sort().at(-1)}</lastmod></sitemap>`;
});
fs.writeFileSync(path.join(SAIDA, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n${CREDITO}\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${mapas.join("\n")}\n</sitemapindex>\n`);
// 404 de verdade: o Cloudflare Pages devolvia a página inicial com "200 OK" para qualquer endereço (/.env, /.git/config,
// /wrangler.toml...), e robôs de varredura insistiam achando que o arquivo existia. Com o 404.html, endereço inexistente
// responde 404 (as rotas do site são por # e as páginas /jogo/, /clube/ e /jogador/ são arquivos gerados acima)
fs.writeFileSync(path.join(SAIDA, "404.html"), `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Página não encontrada — Entre Linhas</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0f14;color:#e8edf3;font:16px system-ui,sans-serif;text-align:center}a{color:#7aa7ff;font-weight:700}</style></head><body><main><h1>Página não encontrada</h1><p>Esse endereço não existe no Entre Linhas.</p><p><a href="/">Voltar ao início</a></p></main></body></html>
`);
// canal para quem achar uma falha avisar (RFC 9116), com validade de um ano a partir de cada publicação
fs.mkdirSync(path.join(SAIDA, ".well-known"), { recursive: true });
const validade = new Date(Date.now() + 360 * 864e5).toISOString().replace(/\.\d{3}Z$/, "Z");
const securityTxt = `Contact: https://github.com/AlanSouzaDev7
Expires: ${validade}
Preferred-Languages: pt, en
Policy: ${SITE}#/privacidade
Canonical: ${SITE}.well-known/security.txt
`;
fs.writeFileSync(path.join(SAIDA, ".well-known", "security.txt"), securityTxt);
// o pacote do GitHub Pages (upload-pages-artifact) deixa de fora pastas com ponto: uma cópia na raiz e uma reescrita
// da Cloudflare (_redirects, status 200) fazem /.well-known/security.txt responder mesmo assim
fs.writeFileSync(path.join(SAIDA, "security.txt"), securityTxt);
fs.writeFileSync(path.join(SAIDA, "_redirects"), [
  "/.well-known/security.txt /security.txt 200",
  ...(PAGINAS.redireciona || []).map(([de, para]) => `${de} ${para} 301`), // confronto na ordem invertida
  "/elenco/:clube/* /elenco/:clube 200", // elenco montado por um torcedor: a página do clube, e o app lê o código do endereço
].join("\n") + "\n");
console.log(`páginas para buscadores: ${PAGINAS.length}`);
const tam = (dir) => fs.readdirSync(dir, { withFileTypes: true }).reduce((s, e) => s + (e.isDirectory() ? tam(path.join(dir, e.name)) : fs.statSync(path.join(dir, e.name)).size), 0);
console.log(`site montado em ${path.relative(RAIZ, SAIDA)} (${(tam(SAIDA) / 1e6).toFixed(1)} MB)`);
