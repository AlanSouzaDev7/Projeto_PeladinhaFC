/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 10f68e06ec · Entre Linhas */
/* ==========================================================================
   Entre Linhas — páginas para buscadores e prévia de link (chamado por scripts/montar-site.mjs)
   Para cada jogo, clube e jogador, uma página estática com endereço próprio:
     /jogo/<id>   /clube/<id>   /jogador/<aid>-<clube>
   É o próprio index.html com título, descrição, prévia de link (Open Graph), endereço canônico, dados estruturados
   (schema.org) e um texto inicial dentro do <main>, que o Google lê e o app substitui ao carregar. O torcedor vê
   o site normal: o app converte o endereço na rota com # (js/app.js, primeiras linhas).
   Conteúdo no HTML, sem JavaScript: jogo (placar, gols, escalações, números), clube (campanha, jogos, elenco, artilheiros,
   departamento médico, mercado) e jogador (temporada e últimos jogos). A descrição só promete o que está na página.
   Temporada encerrada: arquivo/<ano>/ guarda todos os jogos; os que saíram da janela de rodadas do robô ficam em
   /jogo/<ano>/<mandante>-x-<visitante> e não somem quando a temporada seguinte começa.
   Confrontos: /comparar/<a>-x-<b> (ordem alfabética; a invertida redireciona). Elenco montado na Janela: /elenco/<clube>,
   que responde também por /elenco/<clube>/<código> (regra em _redirects, sem servidor).
   Páginas de entrada: /brasileirao-<ano>, /tabela-brasileirao-serie-a (b, c, d) e /artilharia-brasileirao.
   Escala: são arquivos estáticos na borda da Cloudflare, sem servidor no meio. Atualizam a cada publicação do robô.
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import zlib from "node:zlib";
import { createRequire } from "node:module";

const POS = { G: "Goleiro", D: "Defensor", M: "Meio-campista", F: "Atacante" };
const escA = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escH = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
const lerGz = (arq, padrao) => { try { return JSON.parse(zlib.gunzipSync(fs.readFileSync(arq))); } catch { return padrao; } };
const lerJSON = (arq, padrao) => { try { return JSON.parse(fs.readFileSync(arq, "utf8")); } catch { return padrao; } };

export function clubesDoSite(raiz) {
  const ctx = { window: {}, console };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(raiz, "js/config.js"), "utf8"), ctx); // escudos oficiais ligados ou não
  vm.runInContext(`${fs.readFileSync(path.join(raiz, "js/data.js"), "utf8")}\n;globalThis.__CLUBS = TODOS;`, ctx);
  return ctx.__CLUBS;
}

/* troca o cabeçalho do index.html e põe o texto inicial no <main> */
function pagina(base, { titulo, h1, descricao, url, imagem, tipoOg = "website", dados, corpo }) {
  let h = base
    .replace(/(<link rel="preload" as="script" fetchpriority="low" href=")js\//g, "$1/js/") // a partir da raiz: não depende do <base>
    .replace(/<title>[^<]*<\/title>/, `<title>${escH(titulo)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${escA(descricao)}" />`)
    .replace(/<meta property="og:type" content="[^"]*"\s*\/?>/, `<meta property="og:type" content="${tipoOg}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${escA(titulo)}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${escA(descricao)}" />`)
    .replace(/<meta property="og:image" content="[^"]*"\s*\/?>/, `<meta property="og:image" content="${escA(imagem)}" />\n  <meta property="og:url" content="${escA(url)}" />\n  <meta property="og:locale" content="pt_BR" />`)
    .replace(/<meta charset="utf-8"\s*\/?>/, `<meta charset="utf-8" />\n  <base href="/" />`)
    .replace("</head>", `  <link rel="canonical" href="${escA(url)}" />\n  ${[].concat(dados).map(ld).join("\n  ")}\n</head>`)
    .replace(/<main id="view" class="view" tabindex="-1"><\/main>/, `<main id="view" class="view" tabindex="-1"><article class="wrap seo-inicial"><h1>${escH(h1 || titulo)}</h1>${corpo}</article></main>`);
  return h;
}

/* descrição com no máximo 160 letras, cortada em palavra inteira */
const curta = (t, n = 160) => { t = t.replace(/\s+/g, " ").trim(); if (t.length <= n) return t; const c = t.slice(0, n - 1); return `${c.slice(0, c.lastIndexOf(" "))}…`; };
const dataBR = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d || "") ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : "data a definir");
const num = (v, casas = 0) => Number(v || 0).toFixed(casas).replace(".", ",");
const tab = (cab, linhas) => `<table><thead><tr>${cab.map((c) => `<th scope="col">${escH(c)}</th>`).join("")}</tr></thead><tbody>${linhas.map((l) => `<tr>${l.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const trilha = (site, itens) => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: itens.map(([nome, rel], i) => ({ "@type": "ListItem", position: i + 1, name: nome, item: `${site}${rel}` })) });

/* código da página (js/modulos.js) pedido já na leitura do HTML: sem isto, ele só começaria a baixar depois do núcleo */
function adianta(raiz, html) {
  const fontes = new Map([...html.matchAll(/data-mod="([a-z0-9-]+)" src="([^"]+)"/g)].map((m) => [m[1], m[2]]));
  const ctx = { window: {}, document: { querySelectorAll: () => [] } };
  vm.runInNewContext(fs.readFileSync(path.join(raiz, "js/modulos.js"), "utf8"), ctx);
  const rotas = ctx.window.MODULOS._rotas;
  return (rota) => html.replace("</head>", `${rotas[rota].filter((n) => fontes.has(n)).map((n) => `  <link rel="preload" as="script" href="/${fontes.get(n)}" />\n` /* com "/": a leitura antecipada do navegador às vezes ignora o <base> e pediria /clube/js/... */).join("")}</head>`);
}

export function geraPaginas({ raiz, saida, site, html }) {
  const com = adianta(raiz, html), htmlJogo = com("partida"), htmlClube = com("clube"), htmlJogador = com("jogador");
  const require = createRequire(import.meta.url);
  const RESUMO = require(path.join(raiz, "js/resumo.js"));
  const CLUBS = clubesDoSite(raiz), byId = Object.fromEntries(CLUBS.map((c) => [c.id, c]));
  const dado = (n, padrao = {}) => lerJSON(path.join(raiz, "dados", `${n}.json`), padrao);
  const live = dado("live-data"), squads = dado("squads").SQUADS || {}, forma = dado("club-form").clubs || {};
  const linhasTab = (live.standings || []).map((r, i) => ({ id: r[0], pos: i + 1, p: r[1], j: r[2], v: r[3], e: r[4], d: r[5], gp: r[6], gc: r[7] }));
  const tabela = new Map(linhasTab.map((r) => [r.id, r]));
  const TEMPORADA = /\/(20\d\d) /.exec(live.updated || "")?.[1] || String(new Date().getFullYear());
  // quem ainda não está na Série A do site (os que sobem, até a virada) tem a campanha da Série B
  const sb = dado("competicoes/serie-b"), linhasB = (sb.grupos?.length === 1 ? sb.grupos[0].linhas : sb.geral) || [], ESPN_B = { fortaleza: "6272", juventude: "6270", novorizontino: "18127", "vila-nova": "9973" };
  const tabelaB = new Map(linhasB.map((r) => [r.clube || Object.keys(ESPN_B).find((c) => ESPN_B[c] === String(r.id)), r]));
  const jogadores = Object.fromEntries(CLUBS.map((c) => [c.id, dado(`jogadores/${c.id}`)]));
  const ctx = {
    nome: (c) => byId[c]?.abbr || c,
    tabela: (c) => tabela.get(c),
    forma: (c) => (forma[c]?.last || []).filter((e) => e.res).slice(0, 5).map((e) => e.res).join(""),
  };
  const imagem = `${site}assets/marca/icone-1024.png`;
  const urls = [];
  const grava = (rel, conteudo, quando) => {
    const arq = path.join(saida, `${rel}.html`);
    fs.mkdirSync(path.dirname(arq), { recursive: true });
    fs.writeFileSync(arq, conteudo);
    urls.push(`${site}${rel}`);
    if (/^\d{4}-\d{2}-\d{2}$/.test(quando || "")) urls.quando[`${site}${rel}`] = quando;
  };
  /* o que desenhar na imagem de compartilhamento de cada página (scripts/imagens-compartilhar.mjs) */
  urls.imagens = [];
  const claro = (h) => { const n = parseInt(String(h).slice(1), 16); return (((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };
  const PAINEL = { "athletico-pr": "#ffffff" }; // o escudo é da mesma cor da camisa: no vermelho ele some
  const naImagem = (c) => ({ nome: c.abbr, escudo: c.logo, cor: PAINEL[c.id] || c.colors.find((x) => claro(x) > 0.1) || "#F3EFE2" }); // preto some no fundo escuro
  const imgJogo = (rel, A, B, placar, sub) => { if (A?.logo && B?.logo) urls.imagens.push({ rel, d: { tipo: "jogo", a: naImagem(A), b: naImagem(B), placar, sub } }); };
  urls.redireciona = []; // [endereço invertido, endereço certo] dos confrontos
  urls.quando = {}; // endereço -> dia em que o conteúdo mudou pela última vez (sitemap)
  const ehJogador = new Set(Object.entries(squads).filter(([cid]) => byId[cid]).flatMap(([cid, l]) => l.filter((r) => r[4] && r[1]).map((r) => `${r[4]}-${cid}`)));
  const linkJ = (aid, cid, nome) => (ehJogador.has(`${aid}-${cid}`) ? `<a href="/jogador/${aid}-${cid}">${escH(nome)}</a>` : escH(nome));
  const linkC = (cid, nome) => (byId[cid] ? `<a href="/clube/${cid}">${escH(nome || byId[cid].abbr)}</a>` : escH(nome || cid));

  /* ---------- jogos ---------- */
  // a janela de rodadas que o robô mantém: endereço com a rodada (/jogo/vasco-x-vitoria-r38)
  const jogos = [], porEspn = new Map(), pares = new Set(); // par: cada confronto tem um só jogo por mando na temporada
  const par = (ano, h, a) => `${ano}|${h}|${a}`;
  for (const [rodada, lista] of Object.entries(live.fixtures || {})) {
    for (const g of lista || []) {
      const [home, away, hs, as, date, time, venue, espn, info] = g;
      if (!byId[home] || !byId[away]) continue;
      const st = info?.state === "post" || (hs != null && !info) ? "ft" : info?.state === "in" ? "progress" : "ns";
      const m = { id: `${home}-x-${away}-r${rodada}`, round: Number(rodada), home, away, hs, as, date, time, venue, espn: String(espn || ""), status: st, clock: info?.clock,
        gols: (info?.gols || []).map((x) => ({ aid: x[0], nome: x[1], clube: x[2], pen: !!x[3], contra: !!x[4] })) };
      jogos.push(m); porEspn.set(m.espn, m); pares.add(par(String(date || TEMPORADA).slice(0, 4), home, away));
    }
  }
  // o resto da temporada: do calendário de cada clube; e as temporadas guardadas em arquivo/<ano>/
  const doCalendario = (clubes, ano, arquivado) => {
    for (const [cid, d] of Object.entries(clubes || {})) {
      for (const e of d.all || []) {
        if (!e.home || e.lg !== "bra.1" || e.state !== "post" || !byId[cid] || !byId[e.oppId] || porEspn.has(String(e.id)) || pares.has(par(ano, cid, e.oppId)) || e.date.slice(0, 4) !== ano) continue;
        const m = { id: `${ano}/${cid}-x-${e.oppId}`, ano, arquivado, home: cid, away: e.oppId, hs: e.gf, as: e.ga, date: e.date, time: e.time, venue: e.venue, espn: String(e.id), status: "ft", gols: [] };
        jogos.push(m); porEspn.set(m.espn, m); pares.add(par(ano, cid, e.oppId));
      }
    }
  };
  doCalendario(forma, TEMPORADA, false);
  const guardados = {}; // ano -> { jogadores, escalacoes } do arquivo
  const ARQ = path.join(raiz, "arquivo");
  for (const ano of fs.existsSync(ARQ) ? fs.readdirSync(ARQ).filter((x) => /^20\d\d$/.test(x) && x !== TEMPORADA) : []) {
    const gz = (n) => lerGz(path.join(ARQ, ano, `${n}.json.gz`), {});
    guardados[ano] = { jogadores: (c) => gz(`jogadores/${c}`), escalacoes: (c) => gz(`escalacoes-jogos/${c}`) };
    for (const [rodada, lista] of Object.entries(gz("live-data").fixtures || {})) for (const g of lista || []) {
      const [home, away, hs, as, date, time, venue, espn, info] = g;
      if (!byId[home] || !byId[away] || hs == null || porEspn.has(String(espn)) || pares.has(par(ano, home, away))) continue;
      const m = { id: `${home}-x-${away}-r${rodada}`, ano, arquivado: true, round: Number(rodada), home, away, hs, as, date, time, venue, espn: String(espn || ""), status: "ft",
        gols: (info?.gols || []).map((x) => ({ aid: x[0], nome: x[1], clube: x[2], pen: !!x[3], contra: !!x[4] })) };
      jogos.push(m); porEspn.set(m.espn, m); pares.add(par(ano, home, away));
    }
    doCalendario(gz("club-form").clubs, ano, true);
  }
  const memoria = new Map();
  const uma = (k, f) => { if (!memoria.has(k)) memoria.set(k, f()); return memoria.get(k); };
  const fonteJ = (m, c) => (m.arquivado ? uma(`j|${m.ano}|${c}`, () => guardados[m.ano].jogadores(c)) : jogadores[c]) || {};
  const fonteE = (m, c) => (m.arquivado ? uma(`e|${m.ano}|${c}`, () => guardados[m.ano].escalacoes(c)) : uma(`e|${c}`, () => dado(`escalacoes-jogos/${c}`))) || {};
  // números de um time no jogo, somando as linhas dos jogadores na súmula
  function numeros(m, cid) {
    const f = fonteJ(m, cid), iC = Object.fromEntries((f.campos || []).map((c, i) => [c, i]));
    const lista = [];
    for (const [aid, j] of Object.entries(f.jogadores || {})) {
      const l = (j.jogos || []).find((x) => String(x[iC.eid]) === m.espn);
      if (l) lista.push({ aid, nome: j.n, ...Object.fromEntries(["min", "g", "a", "ch", "alvo", "ca", "cv", "nota", "xg", "passes", "desarmes"].map((c) => [c, Number(l[iC[c]]) || 0])) });
    }
    if (!lista.length) return null;
    const soma = (c) => lista.reduce((t, x) => t + x[c], 0);
    return { lista, ch: soma("ch"), alvo: soma("alvo"), ca: soma("ca"), cv: soma("cv"), xg: soma("xg"), passes: soma("passes"), desarmes: soma("desarmes"), melhor: lista.filter((x) => x.nota).sort((a, b) => b.nota - a.nota)[0] };
  }
  function escalacao(m, cid) {
    const e = fonteE(m, cid)[m.espn];
    if (!e?.xi?.length) return "";
    const nomes = e.xi.map((x) => linkJ(x[1], cid, x[2])).join(", ");
    const entrou = (e.entraram || []).map((x) => linkJ(x[0], cid, x[1])).join(", ");
    return `<h3>${escH(byId[cid].name)}${e.f ? ` (${escH(e.f)})` : ""}</h3><p>${nomes}.${entrou ? ` Entraram: ${entrou}.` : ""}</p>`;
  }
  const ultimos = (cid, antes, n = 5) => jogos.filter((x) => x.status === "ft" && (x.home === cid || x.away === cid) && x.date && x.date < antes).sort((a, b) => b.date.localeCompare(a.date)).slice(0, n);
  const linhaJogo = (x) => `<li>${dataBR(x.date)}: <a href="/jogo/${x.id}">${escH(`${byId[x.home].abbr} ${x.hs} x ${x.as} ${byId[x.away].abbr}`)}</a></li>`;
  for (const m of jogos) {
    const H = byId[m.home], A = byId[m.away], nh = numeros(m, m.home), na = numeros(m, m.away);
    if (m.status === "ft" && !m.gols.length) { // temporada inteira: quem marcou sai da súmula dos jogadores
      for (const [c, n] of [[m.home, nh], [m.away, na]]) for (const x of n?.lista || []) for (let k = 0; k < x.g; k++) m.gols.push({ aid: x.aid, nome: x.nome, clube: c, pen: false, contra: false });
    }
    const passado = m.arquivado || !m.round; // sem rodada conhecida, a posição de hoje não diz nada daquele dia
    const r = RESUMO.partida(m, passado ? { ...ctx, tabela: () => null, forma: () => "" } : ctx);
    const rotulo = m.round ? `${m.round}ª rodada do Brasileirão` : `Brasileirão ${m.ano}`;
    const url = `${site}jogo/${m.id}`;
    const placar = m.status === "ft" ? `${H.abbr} ${m.hs} x ${m.as} ${A.abbr}` : `${H.abbr} x ${A.abbr}`;
    const estadio = RESUMO.nomeEstadio(m.venue);
    const inicio = /^\d{4}-\d{2}-\d{2}$/.test(m.date || "") ? `${m.date}T${/^\d{2}:\d{2}$/.test(m.time || "") ? m.time : "00:00"}:00-03:00` : undefined;
    const partes = [`<p>${escH(r.texto)}</p>`, `<ul><li>Data: ${dataBR(m.date)}${m.time ? `, ${escH(m.time)} (Brasília)` : ""}</li>${estadio ? `<li>Estádio: ${escH(estadio)}</li>` : ""}<li>Competição: ${escH(rotulo)}</li></ul>`];
    if (m.status === "ft" && m.gols.length) partes.push(`<h2>Gols</h2><ul>${m.gols.map((g) => `<li>${linkJ(g.aid, g.clube, g.nome)} (${escH(byId[g.clube]?.abbr || "")})${g.pen ? ", de pênalti" : ""}${g.contra ? ", contra" : ""}</li>`).join("")}</ul>`);
    const es = [escalacao(m, m.home), escalacao(m, m.away)].filter(Boolean);
    if (es.length) partes.push(`<h2>Escalações</h2>${es.join("")}`);
    if (nh && na) partes.push(`<h2>Números do jogo</h2>${tab(["", H.abbr, A.abbr], [["Finalizações", nh.ch, na.ch], ["No alvo", nh.alvo, na.alvo], ["Gols esperados (xG)", num(nh.xg, 2), num(na.xg, 2)], ["Desarmes", nh.desarmes, na.desarmes], ["Cartões amarelos", nh.ca, na.ca], ["Cartões vermelhos", nh.cv, na.cv]])}`
      + (nh.melhor && na.melhor ? `<p>Melhores notas: ${linkJ(nh.melhor.aid, m.home, nh.melhor.nome)} (${num(nh.melhor.nota, 1)}) e ${linkJ(na.melhor.aid, m.away, na.melhor.nome)} (${num(na.melhor.nota, 1)}).</p>` : ""));
    const volta = jogos.find((x) => x !== m && x.home === m.away && x.away === m.home && x.date?.slice(0, 4) === m.date?.slice(0, 4) && x.status === "ft");
    if (volta) partes.push(`<h2>Outro jogo entre os dois na temporada</h2><ul>${linhaJogo(volta)}</ul>`);
    if (m.status !== "ft" && m.date) for (const c of [m.home, m.away]) { const u = ultimos(c, m.date); if (u.length) partes.push(`<h2>Últimos jogos: ${escH(byId[c].name)}</h2><ul>${u.map(linhaJogo).join("")}</ul>`); }
    partes.push(`<p>${linkC(m.home, H.name)} · ${linkC(m.away, A.name)} · <a href="/tabela-brasileirao-serie-a">Tabela do Brasileirão</a></p>`);
    const tem = [es.length ? "escalações" : "", nh && na ? "finalizações, xG e notas" : ""].filter(Boolean).join(", ");
    imgJogo(`jogo/${m.id}`, H, A, m.status === "ft" ? `${m.hs}–${m.as}` : "x", `Brasileirão ${m.ano || m.date?.slice(0, 4) || TEMPORADA}${m.round ? ` · ${m.round}ª rodada` : ""}${m.date ? ` · ${dataBR(m.date)}` : ""}`);
    grava(`jogo/${m.id}`, pagina(m.round && !m.arquivado ? htmlJogo : html, {
      titulo: `${placar} — ${rotulo} | Entre Linhas`, h1: `${placar}: ${rotulo}`, descricao: curta(`${r.texto}${tem ? ` Veja ${tem}.` : ""}`), url, imagem, tipoOg: "article",
      dados: [{ "@context": "https://schema.org", "@type": "SportsEvent", name: `${H.name} x ${A.name}`, sport: "Futebol", url, startDate: inicio,
        eventStatus: "https://schema.org/EventScheduled", location: estadio ? { "@type": "Place", name: estadio, address: { "@type": "PostalAddress", addressCountry: "BR" } } : undefined,
        homeTeam: { "@type": "SportsTeam", name: H.name, url: `${site}clube/${m.home}` }, awayTeam: { "@type": "SportsTeam", name: A.name, url: `${site}clube/${m.away}` }, description: r.texto,
        superEvent: { "@type": "SportsEvent", name: "Campeonato Brasileiro Série A" } }, trilha(site, [["Início", ""], ["Tabela do Brasileirão", "tabela-brasileirao-serie-a"], [placar, `jogo/${m.id}`]])],
      corpo: partes.join(""),
    }), m.status === "ft" ? m.date : undefined);
  }

  /* ---------- clubes ---------- */
  const art = dado("player-stats").artilheiros || [], golsClube = dado("player-stats").artilhariaClubes || {}, dm = dado("departamento-medico").clubs || {};
  const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  for (const c of CLUBS) {
    const t = tabela.get(c.id) || tabelaB.get(c.id), serie = tabela.has(c.id) ? "no Brasileirão" : `na Série B de ${sb.temporada}`, url = `${site}clube/${c.id}`, f = c.id === "chapecoense";
    const prox = (forma[c.id]?.all || []).filter((e) => e.state !== "post" && e.date >= hoje).slice(0, 5);
    const ult = (forma[c.id]?.all || []).filter((e) => e.state === "post" && e.res).slice(-8).reverse();
    const campanha = t ? `${c.name} é ${t.pos}${f ? "ª" : "º"} ${serie}, com ${t.p} pontos em ${t.j} jogos (${t.v} vitórias, ${t.e} empates e ${t.d} derrotas; ${t.gp} gols marcados e ${t.gc} sofridos).` : "";
    const adv = (e) => (byId[e.oppId] ? linkC(e.oppId) : escH(e.opp || "a definir"));
    const elenco = (squads[c.id] || []).filter((r) => r[1]);
    const partes = [`<p>${escH(`${c.nick} · ${c.city} (${c.uf}) · fundado em ${c.founded} · ${c.stadium}`)}</p>`];
    if (t) partes.push(`<h2>Campanha</h2><p>${escH(campanha)}</p>${tab(["Pos.", "Pontos", "Jogos", "Vitórias", "Empates", "Derrotas", "Gols pró", "Gols contra", "Saldo", "Aproveitamento"], [[`${t.pos}º`, t.p, t.j, t.v, t.e, t.d, t.gp, t.gc, t.gp - t.gc, `${t.j ? Math.round((t.p / (t.j * 3)) * 100) : 0}%`]])}`);
    if (prox.length) partes.push(`<h2>Próximos jogos</h2><ul>${prox.map((e) => `<li>${dataBR(e.date)}${e.time ? `, ${escH(e.time)}` : ""}: ${e.home ? "em casa contra" : "fora contra"} ${adv(e)} (${escH(e.comp)})</li>`).join("")}</ul>`);
    if (ult.length) partes.push(`<h2>Últimos resultados</h2><ul>${ult.map((e) => { const m = porEspn.get(String(e.id)), txt = `${e.gf} x ${e.ga}`; return `<li>${dataBR(e.date)}: ${{ V: "vitória", E: "empate", D: "derrota" }[e.res]} por ${m ? `<a href="/jogo/${m.id}">${txt}</a>` : txt} ${e.home ? "em casa contra" : "fora contra"} ${adv(e)} (${escH(e.comp)})</li>`; }).join("")}</ul>`);
    const goleadores = (Array.isArray(golsClube[c.id]) ? golsClube[c.id] : art.filter((x) => x.club === c.id)).slice(0, 5);
    if (goleadores.length) partes.push(`<h2>Artilheiros</h2><ul>${goleadores.map((x) => `<li>${linkJ(x.id, c.id, x.name)}: ${x.gols} gols</li>`).join("")}</ul>`);
    const fora = (dm[c.id]?.ativos || []).filter((x) => x.oficial || (x.fontes || []).length >= 2);
    partes.push(`<h2>Departamento médico</h2>${fora.length ? `<ul>${fora.map((x) => `<li>${linkJ(x.id, c.id, x.name)}: ${escH(x.status)}${x.parte ? ` (${escH(x.parte)})` : ""}, desde ${dataBR(x.desde)}</li>`).join("")}</ul>` : "<p>Nenhuma lesão confirmada por duas fontes.</p>"}`);
    if (elenco.length) partes.push(`<h2>Elenco</h2><ul>${elenco.map((r) => `<li>${linkJ(r[4], c.id, r[1])}${POS[r[2]] ? `, ${POS[r[2]].toLowerCase()}` : ""}${r[3] ? `, ${r[3]} anos` : ""}</li>`).join("")}</ul>`);
    const mc = dado(`mercado/${c.id}`), vt = mc.valorTotal;
    if (vt) partes.push(`<h2>Mercado</h2><p>Valor estimado do elenco: € ${num(vt / 1e6, 1)} milhões. <a href="/elenco/${c.id}">Monte a janela de transferências</a>.</p>`);
    partes.push(`<h2>Comparar com outro clube</h2><ul>${CLUBS.filter((x) => x.id !== c.id).map((x) => `<li><a href="/comparar/${[c.id, x.id].sort().join("-x-")}">${escH(`${c.abbr} x ${x.abbr}`)}</a></li>`).join("")}</ul>`);
    const desenhoClube = (sub) => ({ tipo: "clube", a: naImagem(c), sub, numeros: t ? [[t.p, "pontos"], [t.v, "vitórias"], [`${t.gp - t.gc > 0 ? "+" : ""}${t.gp - t.gc}`, "saldo"]] : [] });
    const colocado = t && t.pos === 1 && t.j === 38 ? (tabela.has(c.id) ? `Campeão brasileiro de ${TEMPORADA}` : `Campeão da Série B de ${sb.temporada}`) : t ? `${t.pos}º ${tabela.has(c.id) ? `no Brasileirão de ${TEMPORADA}` : `na Série B de ${sb.temporada}`}` : c.nick;
    if (c.logo) urls.imagens.push({ rel: `clube/${c.id}`, d: desenhoClube(colocado) }, { rel: `elenco/${c.id}`, d: desenhoClube("Monte o elenco de 2027") }, { rel: `janela/${c.id}`, d: { ...desenhoClube("Os reforços que a torcida quer"), numeros: [] } });
    grava(`clube/${c.id}`, pagina(htmlClube, {
      titulo: `${c.name}: elenco, jogos e estatísticas no Brasileirão | Entre Linhas`, h1: c.name, descricao: curta(`${campanha} Próximos jogos, últimos resultados, elenco e artilheiros.`), url, imagem,
      dados: [{ "@context": "https://schema.org", "@type": "SportsTeam", name: c.name, alternateName: c.nick, sport: "Futebol", url, foundingDate: String(c.founded),
        location: { "@type": "Place", name: `${c.city}, ${c.uf}` }, memberOf: { "@type": "SportsOrganization", name: `Campeonato Brasileiro Série ${tabela.has(c.id) ? "A" : "B"}` } }, trilha(site, [["Início", ""], [c.name, `clube/${c.id}`]])],
      corpo: partes.join(""),
    }));
  }

  /* ---------- jogadores ---------- */
  for (const [cid, elenco] of Object.entries(squads)) {
    const c = byId[cid];
    if (!c) continue;
    const carreiras = lerJSON(path.join(raiz, `dados/carreiras/${cid}.json`), {});
    const fj = jogadores[cid] || {}, iC = Object.fromEntries((fj.campos || []).map((k, i) => [k, i]));
    for (const [nCamisa, nome, pos, idade, aid] of elenco) {
      if (!aid || !nome) continue;
      const chave = `${aid}-${cid}`, url = `${site}jogador/${chave}`;
      const passagens = (carreiras[aid] || []).map((x) => x.c).filter(Boolean);
      const unicos = passagens.filter((x, i) => passagens.indexOf(x) === i);
      const sobre = `${nome} é ${(POS[pos] || "jogador").toLowerCase()} do ${c.name}${nCamisa != null ? `, camisa ${nCamisa}` : ""}${idade ? `, ${idade} anos` : ""}.`;
      const lista = (fj.jogadores?.[aid]?.jogos || []).filter((l) => l[iC.min] > 0);
      const soma = (k) => lista.reduce((s2, l) => s2 + (Number(l[iC[k]]) || 0), 0);
      const notas = lista.map((l) => Number(l[iC.nota]) || 0).filter(Boolean), media = notas.length ? notas.reduce((a, b2) => a + b2, 0) / notas.length : 0;
      const partes = [], gols = soma("g"), ass = soma("a");
      const temporada = lista.length ? `Na temporada ${TEMPORADA}, jogou ${lista.length} ${lista.length === 1 ? "partida" : "partidas"} (${soma("tit")} como titular), com ${gols} ${gols === 1 ? "gol" : "gols"} e ${ass} ${ass === 1 ? "assistência" : "assistências"}.` : `Ainda não entrou em campo pelo clube na temporada ${TEMPORADA}.`;
      partes.push(`<p>${escH(`${sobre} ${temporada}`)}</p>`);
      if (lista.length) {
        const porComp = new Map();
        for (const l of lista) { const k = l[iC.comp] || "Outras"; if (!porComp.has(k)) porComp.set(k, []); porComp.get(k).push(l); }
        const linha = (rot, ls) => { const s3 = (k) => ls.reduce((x, l) => x + (Number(l[iC[k]]) || 0), 0); return [escH(rot), ls.length, s3("tit"), s3("min"), s3("g"), s3("a"), s3("ch"), num(s3("xg"), 2), s3("ca"), s3("cv")]; };
        partes.push(`<h2>Estatísticas em ${TEMPORADA}</h2>${tab(["Competição", "Jogos", "Titular", "Minutos", "Gols", "Assistências", "Finalizações", "xG", "Amarelos", "Vermelhos"], [...[...porComp].map(([k, ls]) => linha(k, ls)), ...(porComp.size > 1 ? [linha("Total", lista)] : [])])}${media ? `<p>Nota média: ${num(media, 2)}.</p>` : ""}`);
        partes.push(`<h2>Últimos jogos</h2><ul>${lista.slice().sort((a, b2) => String(b2[iC.date]).localeCompare(String(a[iC.date]))).slice(0, 5).map((l) => { const m = porEspn.get(String(l[iC.eid])), op = l[iC.opp], txt = `${l[iC.gf]} x ${l[iC.ga]}`; return `<li>${dataBR(l[iC.date])}: ${m ? `<a href="/jogo/${m.id}">${txt}</a>` : txt} contra ${byId[op] ? linkC(op) : escH(op || "adversário")} (${escH(l[iC.comp] || "")}), ${l[iC.min]} minutos${l[iC.g] ? `, ${l[iC.g]} gol${l[iC.g] > 1 ? "s" : ""}` : ""}${l[iC.nota] ? `, nota ${num(l[iC.nota], 1)}` : ""}</li>`; }).join("")}</ul>`);
      }
      if (unicos.length > 1) partes.push(`<h2>Carreira</h2><p>${escH(unicos.join(", "))}.</p>`);
      partes.push(`<p>${linkC(cid, c.name)}</p>`);
      grava(`jogador/${chave}`, pagina(htmlJogador, {
        titulo: `${nome} (${c.abbr}): estatísticas e carreira | Entre Linhas`, h1: nome,
        descricao: curta(`${sobre} ${temporada}`), url, imagem, tipoOg: "profile",
        dados: [{ "@context": "https://schema.org", "@type": "Person", name: nome, jobTitle: POS[pos] || "Jogador de futebol", url, memberOf: { "@type": "SportsTeam", name: c.name, url: `${site}clube/${cid}` } }, trilha(site, [["Início", ""], [c.name, `clube/${cid}`], [nome, `jogador/${chave}`]])],
        corpo: partes.join(""),
      }), lista.length ? lista.map((l) => String(l[iC.date])).sort().at(-1) : undefined);
    }
  }

  /* ---------- páginas de entrada: o que as pessoas procuram ---------- */
  const entrada = (rel, titulo, h1, descricao, corpo, quando) => grava(rel, pagina(html, { titulo: `${titulo} | Entre Linhas`, h1, descricao: curta(descricao), url: `${site}${rel}`, imagem,
    dados: [{ "@context": "https://schema.org", "@type": "WebPage", name: titulo, url: `${site}${rel}`, inLanguage: "pt-BR" }, trilha(site, [["Início", ""], [h1, rel]])], corpo }), quando);
  const CAB = ["Pos.", "Clube", "P", "J", "V", "E", "D", "GP", "GC", "SG"];
  const linhaT = (r, nome) => [r.pos, nome, r.p, r.j, r.v, r.e, r.d, r.gp, r.gc, r.gp - r.gc];
  if (linhasTab.length) entrada("tabela-brasileirao-serie-a", `Tabela do Brasileirão Série A ${TEMPORADA}`, `Tabela do Brasileirão Série A ${TEMPORADA}`, `Classificação do Brasileirão Série A ${TEMPORADA}: ${linhasTab.slice(0, 3).map((r) => `${r.pos}º ${byId[r.id]?.abbr} (${r.p})`).join(", ")}. Pontos, vitórias e saldo dos 20 clubes.`,
    `<p>Atualizada em ${escH(live.updated)}.</p>${tab(CAB, linhasTab.map((r) => linhaT(r, linkC(r.id))))}<p><a href="/artilharia-brasileirao">Artilharia</a> · <a href="/brasileirao-2027">Calendário de 2027</a></p>`);
  for (const l of ["b", "c", "d"]) {
    const d = dado(`competicoes/serie-${l}`), ls = d.grupos?.length === 1 ? d.grupos[0].linhas : d.geral?.length ? d.geral : null; // "geral" soma os mata-matas
    if (!ls?.length) continue;
    const L = l.toUpperCase(), camp = d.encerrado && d.campeao?.nome ? ` Campeão: ${d.campeao.nome}.` : "";
    entrada(`tabela-brasileirao-serie-${l}`, `Tabela do Brasileirão Série ${L} ${d.temporada}`, `Tabela do Brasileirão Série ${L} ${d.temporada}`, `Classificação do Brasileirão Série ${L} ${d.temporada}.${camp} Pontos, vitórias e saldo de cada clube.`,
      `<p>Atualizada em ${escH(d.updated)}.${escH(camp)}</p>${tab(CAB, ls.map((r, i) => linhaT({ ...r, pos: r.pos || i + 1 }, escH(r.nome))))}`);
  }
  if (art.length) entrada("artilharia-brasileirao", `Artilharia do Brasileirão ${TEMPORADA}`, `Artilharia do Brasileirão ${TEMPORADA}`, `Artilheiros do Brasileirão Série A ${TEMPORADA}: ${art.slice(0, 3).map((x) => `${x.name} (${x.gols})`).join(", ")}.`,
    tab(["Pos.", "Jogador", "Clube", "Gols", "Jogos", "Assistências"], art.slice(0, 30).map((x) => [x.pos, linkJ(x.id, x.club, x.name), linkC(x.club), x.gols, x.jogos, x.assist])));
  /* estaduais que o site acompanha: campeão, tabela da última edição e jogos que vêm aí */
  const ESTADOS = { carioca: ["rio-de-janeiro", "Campeonato Carioca"], paulistao: ["sao-paulo", "Campeonato Paulista"], mineiro: ["minas-gerais", "Campeonato Mineiro"], gauchao: ["rio-grande-do-sul", "Campeonato Gaúcho"] };
  const todosClubes = Object.entries(forma).flatMap(([cid, d]) => (d.all || []).map((e) => ({ ...e, cid })));
  const ehJogo = (e) => { const eu = linkC(e.cid), adv = byId[e.oppId] ? linkC(e.oppId) : escH(e.opp || "a definir"); return e.home ? `${eu} x ${adv}` : `${adv} x ${eu}`; };
  const semRepetir = (l) => [...new Map(l.map((e) => [String(e.id), e])).values()].sort((a, b) => (a.date + (a.time || "99")).localeCompare(b.date + (b.time || "99")));
  for (const [cid, [uf, nomeC]] of Object.entries(ESTADOS)) {
    const d = dado(`competicoes/${cid}`);
    if (!d.jogos?.length) continue;
    const vem = semRepetir(todosClubes.filter((e) => e.comp === d.nome && e.state !== "post" && e.date >= hoje)).slice(0, 30), camp = d.encerrado && d.campeao?.nome ? d.campeao.nome : "";
    const grupos = (d.grupos || []).filter((g) => g.linhas?.length);
    entrada(`estaduais/${uf}`, `${nomeC}: tabela, jogos e campeão`, nomeC, `${nomeC} ${d.temporada}${camp ? `: ${camp} campeão` : ""}. Tabela, jogos e ${vem.length ? "próximas datas" : "resultados"}.`,
      `${camp ? `<p>${escH(`${camp} é o campeão do ${nomeC} de ${d.temporada}.`)}</p>` : ""}${vem.length ? `<h2>Próximos jogos dos clubes do site</h2><ul>${vem.map((e) => `<li>${dataBR(e.date)}${e.time ? `, ${escH(e.time)}` : ""}: ${ehJogo(e)}</li>`).join("")}</ul>` : ""}${grupos.map((g) => `<h2>${escH(g.nome)} (${escH(d.temporada)})</h2>${tab(CAB, g.linhas.map((r, i) => linhaT({ ...r, pos: r.pos || i + 1 }, r.clube ? linkC(r.clube) : escH(r.nome))))}`).join("")}`);
  }
  /* clubes por divisão: o menu por liga (js/ligas.js) aberto na divisão pedida */
  const divisoes = [["serie-a", "Série A", CLUBS.filter((c) => tabela.has(c.id)).map((c) => [c.name, linkC(c.id, c.name)])], ...["b", "c", "d"].map((l) => { const d = dado(`competicoes/serie-${l}`); return [`serie-${l}`, `Série ${l.toUpperCase()}`, (d.participantes?.length ? d.participantes : d.geral || []).map((t) => [t.nome, t.clube ? linkC(t.clube, t.nome) : escH(t.nome)])]; })].filter(([, , l]) => l.length);
  for (const [id, nome, l] of divisoes) entrada(`clubes/${id}`, `Clubes do Brasileirão ${nome}`, `Clubes do Brasileirão ${nome}`, `Os ${l.length} clubes do Brasileirão ${nome}, com campanha, jogos e elenco de cada um.`, `<ul>${l.sort((a, b) => a[0].localeCompare(b[0], "pt-BR")).map(([, h]) => `<li>${h}</li>`).join("")}</ul>`);
  entrada("clubes", "Clubes do futebol brasileiro por divisão", "Clubes", "Todos os clubes das Séries A, B, C e D do Brasileirão, por divisão.", `<ul>${divisoes.map(([id, nome, l]) => `<li><a href="/clubes/${id}">Brasileirão ${nome}</a>: ${l.length} clubes</li>`).join("")}</ul>`);
  /* Mercado da torcida: o ranking é ao vivo (js/mercado-torcida.js); as páginas dos clubes existem para a prévia do link e
     ficam fora do sitemap, porque sem JavaScript todas diriam quase a mesma coisa */
  const oQueE = "Os reforços e as saídas que mais aparecem nos elencos que os torcedores montam na Janela e compartilham.";
  entrada("janela", "Mercado da torcida: os reforços que a torcida quer", "Os reforços que a torcida quer", `${oQueE} Veja por clube e monte o seu.`, `<p>${oQueE}</p><ul>${CLUBS.map((c) => `<li><a href="/janela/${c.id}">${escH(c.name)}</a></li>`).join("")}</ul>`);
  for (const c of CLUBS) {
    const do_ = c.id === "chapecoense" ? "da" : "do";
    entrada(`janela/${c.id}`, `Os reforços que a torcida ${do_} ${c.name} quer`, `Os reforços que a torcida ${do_} ${c.name} quer`, `${oQueE} Veja o ranking ${do_} ${c.name}.`, `<p>${oQueE}</p><p><a href="/elenco/${c.id}">Monte o seu ${escH(c.abbr)}</a> · <a href="/janela">Todos os clubes</a></p>`);
    urls.pop();
  }
  /* o projeto e o autor (os textos são os das páginas do app) */
  entrada("sobre", "Sobre o Entre Linhas", "Sobre o projeto", "Acompanhe o futebol brasileiro de graça e sem cadastro: placar ao vivo, tabela, escalações e a página do seu clube.",
    '<p>Acompanhe o futebol brasileiro de graça e sem cadastro: placar ao vivo, tabela, escalações, números de cada jogador e a página do seu clube com as cores dele. Dê seu palpite no Bolão, simule a tabela e monte a janela de transferências do seu time.</p><p>Feito por <a href="/autor">Alan Evangelista de Souza Martins</a>.</p>');
  entrada("autor", "Alan Evangelista de Souza Martins, autor do Entre Linhas", "Alan Evangelista de Souza Martins", "Alan Evangelista de Souza Martins é o autor do Entre Linhas: placar, tabela e números do futebol brasileiro.",
    '<p>O Entre Linhas mostra o futebol brasileiro como a arquibancada acompanha: o placar primeiro, a tabela logo depois e os números de cada jogador e de cada clube da Série A, com a cara de cada time.</p><p><a href="/sobre">Sobre o projeto</a></p>');
  /* jogos de hoje e dos próximos dias (a publicação diária das 5h40 refaz a página) */
  const semana = semRepetir(todosClubes.filter((e) => e.state !== "post" && e.date >= hoje)).slice(0, 60), deHoje = semana.filter((e) => e.date === hoje), depois = semana.filter((e) => e.date > hoje);
  const li = (e) => `<li>${e.time ? `${escH(e.time)} · ` : ""}${ehJogo(e)} (${escH(e.comp)})</li>`;
  const dias = [...new Set(depois.map((e) => e.date))].slice(0, 7);
  entrada("jogos-de-hoje", "Jogos de hoje: futebol brasileiro", "Jogos de hoje", deHoje.length ? `Jogos de hoje, ${dataBR(hoje)}: ${deHoje.length} ${deHoje.length === 1 ? "partida" : "partidas"} dos clubes do site. Horários de Brasília e os próximos dias.` : `Sem jogos dos clubes do site em ${dataBR(hoje)}.${dias.length ? ` Os próximos são em ${dataBR(dias[0])}.` : ""}`,
    `<h2>Hoje, ${dataBR(hoje)}</h2>${deHoje.length ? `<ul>${deHoje.map(li).join("")}</ul>` : "<p>Nenhum clube do site joga hoje.</p>"}${dias.map((d) => `<h2>${dataBR(d)}</h2><ul>${depois.filter((e) => e.date === d).map(li).join("")}</ul>`).join("")}<p><a href="/">Placar ao vivo</a> · <a href="/brasileirao-2027">Calendário do Brasileirão 2027</a></p>`);
  /* "quando o Flamengo joga?" */
  for (const c of CLUBS) {
    const l = (forma[c.id]?.all || []).filter((e) => e.state !== "post" && e.date >= hoje).sort((a, b) => (a.date + (a.time || "99")).localeCompare(b.date + (b.time || "99")));
    if (!l.length) continue;
    const e = l[0], adv = byId[e.oppId]?.name || e.opp || "adversário a definir", f = c.id === "chapecoense", art2 = f ? "A" : "O", quando = `${RESUMO.quando(e.date, e.time) || dataBR(e.date)}${e.time ? "" : ", com horário a definir"}`;
    const frase = `${art2} ${c.name} joga ${e.home ? "em casa" : "fora"} contra ${adv}, ${quando} (${e.comp}).`;
    const rivalImg = byId[e.oppId];
    if (rivalImg) imgJogo(`${c.id}/proximo-jogo`, e.home ? c : rivalImg, e.home ? rivalImg : c, "x", `${e.comp} · ${dataBR(e.date)}${e.time ? `, ${e.time}` : ""}`);
    entrada(`${c.id}/proximo-jogo`, `Próximo jogo ${f ? "da" : "do"} ${c.name}: data, horário e adversário`, `Próximo jogo ${f ? "da" : "do"} ${c.name}`, frase,
      `<p>${escH(frase)}</p>${e.venue ? `<p>Estádio: ${escH(RESUMO.nomeEstadio(e.venue))}.</p>` : ""}${l.length > 1 ? `<h2>Depois</h2><ul>${l.slice(1, 8).map((x) => `<li>${dataBR(x.date)}${x.time ? `, ${escH(x.time)}` : ""}: ${x.home ? "em casa contra" : "fora contra"} ${byId[x.oppId] ? linkC(x.oppId) : escH(x.opp || "a definir")} (${escH(x.comp)})</li>`).join("")}</ul>` : ""}<p>${linkC(c.id, `Página ${f ? "da" : "do"} ${c.name}`)} · <a href="/jogos-de-hoje">Jogos de hoje</a></p>`);
  }
  /* confronto entre dois clubes: campanhas lado a lado, jogos entre eles, próximos encontros e títulos */
  const formaDe = (id) => (forma[id]?.all || []), comps = dado("titulos").comps || {}, futuro = dado("temporadas/2027").jogos || [];
  const ESTADUAL = { RJ: "carioca", SP: "paulistao", MG: "mineiro", RS: "gauchao" };
  const tit = (c, k) => { const l = comps[k]?.clubes || [], x = l.find((y) => y.nome === c.name || y.nome === c.abbr || (k === "mineiro" && c.id === "atletico-mg" && y.nome === "Atlético")); return x ? x.titulos : 0; };
  const campanhaDe = (c) => tabela.get(c.id) || tabelaB.get(c.id);
  const confrontos = {};
  const porId = [...CLUBS].sort((a, b) => (a.id < b.id ? -1 : 1));
  for (const [i, A] of porId.entries()) for (const B of porId.slice(i + 1)) {
    const rel = `comparar/${A.id}-x-${B.id}`, ta = campanhaDe(A), tb = campanhaDe(B), mesma = tabela.has(A.id) === tabela.has(B.id);
    urls.redireciona.push([`/comparar/${B.id}-x-${A.id}`, `/${rel}`]);
    const placar = (e) => (e.home ? `${linkC(A.id)} ${e.gf} x ${e.ga} ${linkC(B.id)}` : `${linkC(B.id)} ${e.ga} x ${e.gf} ${linkC(A.id)}`);
    const entre = formaDe(A.id).filter((e) => e.oppId === B.id), foram = entre.filter((e) => e.state === "post" && e.res), n = (r) => foram.filter((e) => e.res === r).length;
    const vem = semRepetir([...entre.filter((e) => e.state !== "post" && e.date >= hoje).map((e) => ({ ...e, casa: e.home ? A : B })),
      ...futuro.filter((j) => j.estado === "pre" && j.data >= hoje && ((j.casa === A.id && j.fora === B.id) || (j.casa === B.id && j.fora === A.id))).map((j) => ({ id: j.id, date: j.data, time: j.hora, comp: `Brasileirão, ${j.rodada}ª rodada`, casa: byId[j.casa] }))]);
    const cam = [A, B].map((c) => [c, campanhaDe(c)]).filter(([, t]) => t);
    const titulos = [["copa-do-brasil"], ["libertadores"], ["sul-americana"], ...(A.uf === B.uf && ESTADUAL[A.uf] ? [[ESTADUAL[A.uf]]] : [])].map(([k]) => [comps[k]?.nome, tit(A, k), tit(B, k)]).filter(([nm, x, y]) => nm && x + y > 0);
    const resumo = [ta && tb && mesma ? `${ta.pos < tb.pos ? A.abbr : B.abbr} terminou na frente: ${Math.min(ta.pos, tb.pos)}º contra ${Math.max(ta.pos, tb.pos)}º.` : "",
      foram.length ? `${foram.length === 1 ? "Um jogo" : `${foram.length} jogos`} entre os dois na temporada ${TEMPORADA}: ${n("V")} ${n("V") === 1 ? "vitória" : "vitórias"} do ${A.abbr}, ${n("E")} ${n("E") === 1 ? "empate" : "empates"} e ${n("D")} do ${B.abbr}.` : `Os dois não se enfrentaram na temporada ${TEMPORADA}.`,
      vem.length ? `Próximo encontro: ${dataBR(vem[0].date)}.` : ""].filter(Boolean).join(" ").replace(/do Chapecoense/g, "da Chapecoense");
    imgJogo(rel, A, B, "x", "Quem está melhor? Campanha, jogos e títulos");
    entrada(rel, `${A.abbr} x ${B.abbr}: comparação, jogos e títulos`, `${A.abbr} x ${B.abbr}`, resumo,
      `<p>${escH(resumo)}</p>${cam.length ? `<h2>Campanha em ${TEMPORADA}</h2>${tab(["Clube", "Campeonato", "Pos.", "P", "J", "V", "E", "D", "GP", "GC", "SG"], cam.map(([c, t]) => [linkC(c.id), tabela.has(c.id) ? "Série A" : "Série B", t.pos, t.p, t.j, t.v, t.e, t.d, t.gp, t.gc, t.gp - t.gc]))}` : ""}${
        foram.length ? `<h2>Jogos entre os dois em ${TEMPORADA}</h2><ul>${foram.map((e) => { const m = porEspn.get(String(e.id)); return `<li>${dataBR(e.date)}: ${placar(e)} (${escH(e.comp)})${m ? ` · <a href="/jogo/${m.id}">ficha do jogo</a>` : ""}</li>`; }).join("")}</ul>` : ""}${
        vem.length ? `<h2>Próximos encontros</h2><ul>${vem.slice(0, 6).map((e) => `<li>${dataBR(e.date)}${e.time ? `, ${escH(e.time)}` : ""}: ${linkC(e.casa.id)} x ${linkC(e.casa.id === A.id ? B.id : A.id)} (${escH(e.comp)})</li>`).join("")}</ul>` : ""}${
        titulos.length ? `<h2>Títulos</h2>${tab(["Competição", A.abbr, B.abbr], titulos.map(([nm, x, y]) => [escH(nm), x, y]))}<p>Fonte dos títulos: Wikipédia e os campeões registrados pelo site.</p>` : ""}`);
  }
  /* elenco da Janela: o que aparece quando alguém abre (ou manda no WhatsApp) o link de um elenco montado */
  for (const c of CLUBS) {
    const l = (squads[c.id] || []).filter((r) => r[1]), vt = dado(`mercado/${c.id}`).valorTotal, do_ = c.id === "chapecoense" ? "da" : "do";
    if (!l.length) continue;
    const porPos = ["G", "D", "M", "F"].map((p) => [p, l.filter((r) => r[2] === p)]).filter(([, x]) => x.length);
    entrada(`elenco/${c.id}`, `Monte o elenco ${do_} ${c.name} para 2027`, `Monte o elenco ${do_} ${c.name}`, `Contrate, venda e escale ${c.id === "chapecoense" ? "a" : "o"} ${c.name} de 2027 na janela de transferências do Entre Linhas, com o caixa e a folha do clube. Depois mande para os amigos.`,
      `<p>Na janela de transferências do Entre Linhas você decide quem fica, quem sai e quem chega.${vt ? ` Hoje o elenco vale cerca de € ${num(vt / 1e6, 1)} milhões.` : ""}</p>${porPos.map(([p, x]) => `<h2>${{ G: "Goleiros", D: "Defensores", M: "Meio-campistas", F: "Atacantes" }[p]}</h2><ul>${x.map((r) => `<li>${linkJ(r[4], c.id, r[1])}${r[3] ? `, ${r[3]} anos` : ""}</li>`).join("")}</ul>`).join("")}<p>${linkC(c.id, `Página ${do_} ${c.name}`)}</p>`);
  }
  urls.confrontos = confrontos;

  /* ---------- ligas e copas de fora do Brasil (dados/ligas/<id>.json, server/ligas_mundo.py) e os clubes delas ----------
     /liga/<id>: tabela, jogos que vêm aí, últimos resultados e artilharia; /clube/<id>: posição, jogos e elenco */
  const pastaLigas = path.join(raiz, "dados", "ligas");
  const ixL = dado("ligas/clubes"), configLigas = (() => { const m = /ligas:\s*\[([^\]]*)\]/.exec(fs.readFileSync(path.join(raiz, "js/config.js"), "utf8")); return m ? [...m[1].matchAll(/"([a-z0-9-]+)"/g)].map((x) => x[1]) : []; })();
  const ligasLigadas = new Set(configLigas);
  const arquivosMundo = fs.existsSync(pastaLigas) ? fs.readdirSync(pastaLigas).filter((f) => /^[a-z0-9-]+\.json$/.test(f)).map((f) => [f.replace(/\.json$/, ""), lerJSON(path.join(pastaLigas, f), {})]).filter(([, d]) => d.mundo && d.jogos?.length) : [];
  const sidDe = (espn) => ixL.ids?.[String(espn)];
  const linkM = (t) => (sidDe(t.id) ? `<a href="/clube/${sidDe(t.id)}">${escH(t.nome)}</a>` : escH(t.nome));
  const jogoM = (j) => `<li>${dataBR(j.data)}${j.hora ? `, ${escH(j.hora)}` : ""}: ${linkM(j.casa)} ${j.estado === "post" ? `${j.casa.gols ?? 0} x ${j.fora.gols ?? 0}` : "x"} ${linkM(j.fora)}${j.faseNome && j.faseNome !== "Pontos corridos" ? ` (${escH(j.faseNome)})` : ""}${j.local ? ` · ${escH(RESUMO.nomeEstadio(j.local))}` : ""}</li>`;
  const ligasFeitas = [];
  for (const [lid, D] of arquivosMundo) {
    // liga desligada no site não ganha página; copa entra se o país dela tem liga ligada (o mesmo critério de js/mundo.js)
    if (!D.copa && !ligasLigadas.has(lid)) continue;
    const rows = (D.grupos?.length === 1 ? D.grupos[0].linhas : D.geral || []).filter((r) => r.j), vem = D.jogos.filter((j) => j.estado !== "post" && j.data >= hoje).slice(0, 20), foram = D.jogos.filter((j) => j.estado === "post").slice(-12).reverse();
    const camp = D.encerrado && D.campeao?.nome ? `${D.campeao.nome} é o ${D.rotuloCampeao === "Vencedor" ? "vencedor" : "campeão"} de ${D.temporada}. ` : "";
    const lider = !D.copa && rows[0] ? `${rows[0].nome} lidera com ${rows[0].p} pontos. ` : "";
    const desc = `${D.nome} ${D.temporada}: ${camp}${lider}${D.copa ? `Fase atual: ${D.faseAtual}. ` : ""}Tabela, jogos e artilharia, com placar ao vivo.`;
    ligasFeitas.push([lid, D.nome, D.copa]);
    grava(`liga/${lid}`, pagina(html, { titulo: `${D.nome} ${D.temporada}: tabela, jogos e artilharia | Entre Linhas`, h1: `${D.nome} ${D.temporada}`, descricao: curta(desc), url: `${site}liga/${lid}`, imagem,
      dados: [{ "@context": "https://schema.org", "@type": "SportsOrganization", name: D.nome, sport: "Futebol", url: `${site}liga/${lid}` }, trilha(site, [["Início", ""], [D.nome, `liga/${lid}`]])],
      corpo: `<p>${escH(desc)}</p><p>Atualizado em ${escH(D.updated || "")}.</p>
        ${rows.length && !D.copa ? `<h2>Classificação</h2>${tab(CAB, rows.map((r, i) => linhaT({ ...r, pos: r.pos || i + 1 }, linkM(r))))}` : ""}
        ${(D.grupos || []).length && D.copa ? D.grupos.map((g) => `<h2>${escH(g.nome)}</h2>${tab(CAB, g.linhas.map((r, i) => linhaT({ ...r, pos: r.pos || i + 1 }, linkM(r))))}`).join("") : ""}
        ${vem.length ? `<h2>Próximos jogos</h2><ul>${vem.map(jogoM).join("")}</ul>` : ""}${foram.length ? `<h2>Últimos resultados</h2><ul>${foram.map(jogoM).join("")}</ul>` : ""}
        ${(D.artilharia || []).length ? `<h2>Artilharia</h2>${tab(["Jogador", "Clube", "Gols"], D.artilharia.slice(0, 15).map((a) => [escH(a.nome), escH(a.timeNome || ""), a.gols]))}` : ""}
        <p>Fonte: ${escH(D.fonte || "ESPN")}.</p>` }), (foram[0] || {}).data);
  }
  if (ligasFeitas.length) entrada("ligas", "Campeonatos de fora do Brasil: ligas e copas", "Ligas e copas pelo mundo", `Tabela, jogos e artilharia de ${ligasFeitas.length} ligas e copas de fora do Brasil, com placar ao vivo.`,
    `<h2>Ligas</h2><ul>${ligasFeitas.filter((x) => !x[2]).map(([id, nm]) => `<li><a href="/liga/${id}">${escH(nm)}</a></li>`).join("")}</ul><h2>Copas e torneios</h2><ul>${ligasFeitas.filter((x) => x[2]).map(([id, nm]) => `<li><a href="/liga/${id}">${escH(nm)}</a></li>`).join("")}</ul>`);
  // clubes de fora: só os das ligas ligadas (o cadastro de cada liga em dados/ligas/site-<liga>.json)
  for (const lid of configLigas) {
    const S = dado(`ligas/site-${lid}`), D = arquivosMundo.find(([x]) => x === lid)?.[1];
    if (!S.cadastro || !D) continue;
    for (const [sid, c] of Object.entries(S.cadastro)) {
      if (byId[sid]) continue; // homônimo de um clube do Brasil: a página do Brasil vale
      const r = (D.geral || []).find((x) => String(x.id) === String(c.espn)), f = S.form?.[sid] || {}, el = S.squads?.[sid] || [];
      const vem = (f.all || []).filter((e) => e.state !== "post" && e.date >= hoje).slice(0, 6), foram = (f.all || []).filter((e) => e.state === "post").slice(-6).reverse();
      const li = (e) => `<li>${dataBR(e.date)}${e.time && e.state !== "post" ? `, ${escH(e.time)}` : ""}: ${e.home ? "em casa" : "fora"} contra ${e.oppId && ixL.liga?.[e.oppId] ? `<a href="/clube/${e.oppId}">${escH(e.opp)}</a>` : escH(e.opp)}${e.state === "post" ? ` (${e.gf} x ${e.ga})` : ""} · ${escH(e.comp || "")}</li>`;
      const frase = `${c.name} ${r ? `está em ${r.pos}º na ${D.nome}, com ${r.p} pontos em ${r.j} jogos` : `joga a ${D.nome}`}.${vem[0] ? ` Próximo jogo: ${dataBR(vem[0].date)}, contra ${vem[0].opp}.` : ""}`;
      grava(`clube/${sid}`, pagina(htmlClube, { titulo: `${c.name}: tabela, jogos e elenco | Entre Linhas`, h1: c.name, descricao: curta(`${frase} Jogos, resultados e elenco.`), url: `${site}clube/${sid}`, imagem,
        dados: [{ "@context": "https://schema.org", "@type": "SportsTeam", name: c.name, sport: "Futebol", memberOf: { "@type": "SportsOrganization", name: D.nome }, url: `${site}clube/${sid}` },
          trilha(site, [["Início", ""], [D.nome, `liga/${lid}`], [c.name, `clube/${sid}`]])],
        corpo: `<p>${escH(frase)}</p>${c.stadium ? `<p>Estádio: ${escH(c.stadium)}.</p>` : ""}
          ${vem.length ? `<h2>Próximos jogos</h2><ul>${vem.map(li).join("")}</ul>` : ""}${foram.length ? `<h2>Últimos resultados</h2><ul>${foram.map(li).join("")}</ul>` : ""}
          ${el.length ? `<h2>Elenco</h2><ul>${el.slice(0, 40).map((x) => `<li>${escH(x[1])}${x[2] ? ` (${{ G: "goleiro", D: "defensor", M: "meio-campo", F: "atacante" }[x[2]] || escH(x[2])})` : ""}</li>`).join("")}</ul>` : ""}
          <p><a href="/liga/${lid}">${escH(D.nome)}: tabela completa</a></p>` }), (foram[0] || {}).date);
    }
  }
  for (const ano of fs.existsSync(path.join(raiz, "dados/temporadas")) ? fs.readdirSync(path.join(raiz, "dados/temporadas")).map((f) => f.replace(/\.json$/, "")).filter((x) => /^20\d\d$/.test(x)) : []) {
    const T = dado(`temporadas/${ano}`), extra = { fortaleza: "Fortaleza", juventude: "Juventude", novorizontino: "Novorizontino", "vila-nova": "Vila Nova" };
    if (!T.jogos?.length) continue;
    const nome = (c) => byId[c]?.abbr || extra[c] || c, rodadas = [...new Set(T.jogos.map((j) => j.rodada))];
    const lado = (c) => linkC(c, nome(c));
    entrada(`brasileirao-${ano}`, `Brasileirão ${ano}: tabela de jogos, datas e clubes`, `Brasileirão ${ano}`, `Brasileirão Série A ${ano}: começa em ${dataBR(T.inicio)} e termina em ${dataBR(T.fim)}. As 38 rodadas, os 20 clubes e quem subiu e caiu.`,
      `<p>${escH(`O campeonato começa em ${dataBR(T.inicio)} e termina em ${dataBR(T.fim)}, com 38 rodadas e 20 clubes. Pausa de ${dataBR(T.pausa.de)} a ${dataBR(T.pausa.ate)}: ${T.pausa.motivo}. Os estaduais vão de ${dataBR(T.estaduais.de)} a ${dataBR(T.estaduais.ate)}.`)}</p>
      <p>Subiram: ${T.sobem.map((c) => escH(nome(c))).join(", ")}. Caíram para a Série B: ${T.caem.map(lado).join(", ")}.</p><p>${escH(`Fonte: ${T.fonte.nome}, ${dataBR(T.fonte.data)}. Dias e horários exatos saem em blocos, com a tabela detalhada.`)}</p>
      ${rodadas.map((r) => { const js = T.jogos.filter((j) => j.rodada === r); return `<h2>${r}ª rodada (${dataBR(js[0].data)})</h2><ul>${js.map((j) => `<li>${lado(j.casa)}${j.gols ? ` ${j.gols[0]} x ${j.gols[1]} ` : " x "}${lado(j.fora)}${j.hora ? `, ${dataBR(j.data)} às ${escH(j.hora)}` : ""}</li>`).join("")}</ul>`; }).join("")}`);
  }
  return urls;
}
