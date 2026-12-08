/* © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins. */
/* ==========================================================================
   Entre Linhas no Instagram — pacote do dia (5 posts + 2 Reels) montado a partir dos dados do site.
   Lê do site no ar (com cópia local de reserva): tabela, raio-x dos clubes, escalações, artilharia, manchetes e o
   "em alta" (o que os torcedores mais buscaram no site nas últimas 24 h). Todo número sai desses dados.
   Variação: o clube do raio-x gira pelos 20 da Série A; o duelo usa os clubes em alta; a notícia é a manchete
   mais recente com clube; os Reels alternam o formato pelo dia da semana.
   Uso:
     node --use-system-ca social/rotina.mjs                 gera o pacote do dia (pasta, zip e ENVIAR.json para mandar ao celular)
     node --use-system-ca social/rotina.mjs --se-faltar     só gera se o pacote de hoje ainda não existe
     node --use-system-ca social/rotina.mjs --so-plano x.json   só escreve o plano (para revisar/enriquecer antes de gerar)
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RAIZ, clube } from "./marca.mjs";
import { gerarPacote, PASTA_ENTREGA } from "./gerar.mjs";

const SITE = "https://entrelinhasfc.pages.dev";
const API = "https://cazestats-api.alanmartinsdesouza07.workers.dev";
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

async function dado(rel) {
  try {
    const r = await fetch(`${SITE}/dados/${rel}?t=${Date.now()}`, { signal: AbortSignal.timeout(20000) });
    if (r.ok) return await r.json();
  } catch { /* sem rede: usa a cópia local */ }
  return JSON.parse(fs.readFileSync(path.join(RAIZ, "dados", rel), "utf8"));
}
async function emAlta() {
  try { const r = await fetch(`${API}/em-alta`, { signal: AbortSignal.timeout(15000) }); if (r.ok) return (await r.json()).itens || []; } catch { /* opcional */ }
  return [];
}

const pct = (x) => `${Math.round(x)}%`;
const num = (x, d = 1) => Number(x).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
const NUMS = ["zero", "um", "dois", "três", "quatro", "cinco", "seis"];
const formacaoFalada = (f) => String(f).split("-").map((n) => NUMS[+n] || n).join(", ");
const nomeCurto = (id) => clube(id).nome;
const FEM = new Set(["chapecoense", "ponte-preta", "portuguesa", "ferroviaria", "inter-de-limeira"]);
const de = (id) => `${FEM.has(id) ? "da" : "do"} ${nomeCurto(id)}`; // "do Flamengo", "da Chapecoense"
const o = (id) => `${FEM.has(id) ? "a" : "o"} ${nomeCurto(id)}`;
const ORD = ["", "primeiro", "segundo", "terceiro", "quarto", "quinto", "sexto", "sétimo", "oitavo", "nono", "décimo"];
const ordinal = (n) => (n <= 10 ? ORD[n] : n < 20 ? `décimo ${ORD[n - 10]}` : n === 20 ? "vigésimo" : `${n}º`);
const diaDoAno = () => { const d = new Date(); return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5); };

export async function montarPlano() {
  const [live, rx, ps] = await Promise.all([dado("live-data.json"), dado("raio-x.json"), dado("player-stats.json")]);
  const alta = await emAlta();
  const tab = (live.standings || []).map((r, i) => ({ pos: i + 1, id: r[0], p: r[1], j: r[2], v: r[3], e: r[4], d: r[5], gp: r[6], gc: r[7], sg: r[6] - r[7] }));
  if (tab.length < 20) throw new Error("tabela incompleta nos dados do site");
  const R = rx.clubs || {};
  const encerrado = tab.every((l) => l.j >= 38);
  const fase = encerrado ? "final" : `após ${live.round || Math.max(...tab.map((l) => l.j))} rodadas`;
  const temporada = String(new Date().getFullYear() - (new Date().getMonth() < 2 ? 1 : 0));

  // clubes do dia: em alta no site (ou os dois primeiros da tabela) e um da vez, girando pelos 20
  const altos = alta.filter((x) => x.t === "c" && R[x.id]).map((x) => x.id);
  const duelo = [...new Set([...altos, ...tab.map((l) => l.id)])].slice(0, 2);
  const daVez = tab.map((l) => l.id).filter((id) => !duelo.includes(id))[diaDoAno() % 18];
  const formacaoMaisUsada = async (id) => { try { const ej = await dado(`escalacoes-jogos/${id}.json`); const c = {}; for (const j of Object.values(ej)) if (j.f) c[j.f] = (c[j.f] || 0) + 1; const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return top ? { f: top[0], n: top[1], total: Object.keys(ej).length } : null; } catch { return null; } };
  const fVez = await formacaoMaisUsada(daVez), fAlta = await formacaoMaisUsada(duelo[0]);
  const posDe = (id) => tab.find((l) => l.id === id);
  const art = (ps.artilheiros || []).slice(0, 6);
  const artDo = (id) => (live.scorers || []).filter((s) => s[1] === id);

  // ---------- posts ----------
  const posts = [];
  posts.push({ id: "post-01-tabela", formato: "carrossel", horario: "09:00", objetivo: "Tabela é o post de estatística mais salvo e compartilhado: abre o dia com o retrato do campeonato.",
    slides: [
      { tipo: "capa", chip: `<b>Brasileirão</b> ${temporada}`, rotulo: encerrado ? "Classificação final" : "Classificação", titulo: encerrado ? "A tabela *final*" : "Como está *a tabela*", tam: 170, sub: encerrado ? `${nomeCurto(tab[0].id)} campeão com <b>${tab[0].p} pontos</b>. Arrasta e vê onde cada um terminou.` : `${nomeCurto(tab[0].id)} na frente com <b>${tab[0].p} pontos</b>. Arrasta e vê a sua posição.` },
      { tipo: "tabela", chip: "1º ao 10º", rotulo: `Brasileirão ${temporada} · ${fase}`, titulo: "Do *topo* ao meio", linhas: tab.slice(0, 10).map((l) => ({ ...l, nome: nomeCurto(l.id), dest: l.pos <= 4 })) },
      { tipo: "tabela", chip: "11º ao 20º", rotulo: `Brasileirão ${temporada} · ${fase}`, titulo: "Do meio *ao Z-4*", linhas: tab.slice(10).map((l) => ({ ...l, nome: nomeCurto(l.id), dest: l.pos > 16 })), nota: "Faixa em destaque: Z-4." },
      { tipo: "cta", titulo: "Tabela *ao vivo* no site", sub: "Classificação, jogos e estatísticas de cada clube.", botao: "Link na bio" } ],
    legenda: `${encerrado ? "Classificação final" : "Como está a classificação"} do Brasileirão ${temporada} 📊\n\n${nomeCurto(tab[0].id)} ${encerrado ? "terminou em 1º" : "lidera"} com ${tab[0].p} pontos, ${tab[0].p - tab[1].p} à frente do ${nomeCurto(tab[1].id)}. Melhor ataque: ${nomeCurto([...tab].sort((a, b) => b.gp - a.gp)[0].id)} (${Math.max(...tab.map((l) => l.gp))} gols). Melhor defesa: ${nomeCurto([...tab].sort((a, b) => a.gc - b.gc)[0].id)} (${Math.min(...tab.map((l) => l.gc))} sofridos).\n\nOnde o seu time ${encerrado ? "terminou" : "está"}? Comenta 👇\nTabela completa e atualizada no link da bio.`,
    hashtags: ["brasileirao", "tabela", "futebolbrasileiro", "estatistica", "entrelinhas"], fontes: ["Entre Linhas (dados ESPN conferidos com o ge)"] });

  posts.push({ id: "post-02-artilharia", formato: "imagem", horario: "12:00", objetivo: "Ranking de jogadores: alto engajamento de torcidas rivais nos comentários.",
    slides: [{ tipo: "ranking", chip: `Brasileirão ${temporada}`, rotulo: "Artilharia", titulo: "Quem mais *balançou a rede*", itens: art.map((a) => ({ nome: a.name, clube: a.club, valor: `${a.gols}`, extra: `${nomeCurto(a.club)} · ${a.jogos} jogos · ${a.assist ?? 0} assist.` })), }],
    legenda: `Artilharia do Brasileirão ${temporada} ⚽\n\n${art[0].name} (${nomeCurto(art[0].club)}) ${art[1] && art[1].gols === art[0].gols ? `divide a ponta com ${art[1].name} (${nomeCurto(art[1].club)}), os dois com ${art[0].gols} gols` : `lidera com ${art[0].gols} gols`}.\n\nQuem foi o melhor centroavante do ano pra você? Comenta 👇\nRanking completo no link da bio.`,
    hashtags: ["artilharia", "brasileirao", "futebolbrasileiro", "gols", "entrelinhas"], fontes: ["Entre Linhas: artilharia conferida nas súmulas"] });

  const [a, b] = duelo, A = R[a], B = R[b];
  posts.push({ id: "post-03-duelo", formato: "imagem", horario: "15:00", objetivo: altos.length ? "Duelo entre os clubes mais buscados no site nas últimas 24 h." : "Duelo entre os dois primeiros da tabela.",
    slides: [{ tipo: "duelo", chip: altos.length ? "<b>Em alta</b> no site" : `Brasileirão ${temporada}`, rotulo: "Duelo de números", titulo: `${nomeCurto(a)} x *${nomeCurto(b)}*`, a, b, stats: [
      { t: "Pontos", a: A.pontos, b: B.pontos },
      { t: "Gols marcados", a: A.gf, b: B.gf },
      { t: "Gols sofridos", a: A.ga, b: B.ga, menorMelhor: true },
      { t: "Posse média", a: A.media.posse, b: B.media.posse, fa: pct(A.media.posse), fb: pct(B.media.posse) },
      { t: "Precisão de passe", a: A.precisaoPasse, b: B.precisaoPasse, fa: pct(A.precisaoPasse), fb: pct(B.precisaoPasse) },
      { t: "Aproveitamento fora", a: A.fora.aprov, b: B.fora.aprov, fa: pct(A.fora.aprov), fb: pct(B.fora.aprov) } ], nota: `Brasileirão ${temporada}, ${A.jogos} jogos. Em destaque, quem leva a melhor.` }],
    legenda: `${nomeCurto(a)} x ${nomeCurto(b)} em números 🔢\n\n${nomeCurto(a)}: ${A.gf} gols marcados, ${A.ga} sofridos, ${pct(A.media.posse)} de posse.\n${nomeCurto(b)}: ${B.gf} gols marcados, ${B.ga} sofridos, ${pct(B.media.posse)} de posse.\n\nQuem foi melhor na temporada? Comenta 👇\nRaio-x completo dos dois no link da bio.`,
    hashtags: [a.replace(/-/g, ""), b.replace(/-/g, ""), "brasileirao", "estatistica", "entrelinhas"], fontes: ["Entre Linhas: raio-x do Brasileirão"] });

  const V = R[daVez], lv = posDe(daVez);
  posts.push({ id: "post-04-raio-x", formato: "carrossel", horario: "18:00", objetivo: "Raio-x de um clube por dia: cada torcida se vê no perfil ao longo do mês.",
    slides: [
      { tipo: "capa", chip: "<b>Raio-x</b> do dia", rotulo: `Brasileirão ${temporada}`, titulo: `O raio-x ${FEM.has(daVez) ? "da" : "do"} *${nomeCurto(daVez)}*`, tam: 150, sub: `${lv.pos}º lugar, <b>${lv.p} pontos</b> em ${lv.j} jogos.` },
      { tipo: "numeros", chip: nomeCurto(daVez), rotulo: "Em números", titulo: "Como o time *jogou*", itens: [
        { n: num(V.golsPorJogo, 2), t: "gols marcados por jogo" }, { n: num(V.sofridosPorJogo, 2), t: "gols sofridos por jogo" },
        { n: `${Math.round(V.casa.aprov)}`, u: "%", t: "de aproveitamento em casa" }, { n: `${Math.round(V.fora.aprov)}`, u: "%", t: "de aproveitamento fora" } ] },
      ...(fVez ? [{ tipo: "formacao", chip: nomeCurto(daVez), rotulo: "Desenho mais usado", titulo: "O esquema *da casa*", clube: daVez, formacao: fVez.f, nota: `${fVez.f} em ${fVez.n} de ${fVez.total} jogos com escalação registrada.` }] : []),
      { tipo: "cta", titulo: "Seu time *é o próximo*?", sub: "Todo dia um raio-x novo. O completo está no site.", botao: "Link na bio" } ],
    legenda: `Raio-x ${de(daVez)} no Brasileirão ${temporada} 🩻\n\n${lv.pos}º lugar, ${lv.p} pontos: ${V.golsPorJogo.toFixed(2).replace(".", ",")} gols por jogo, ${pct(V.casa.aprov)} de aproveitamento em casa e ${pct(V.fora.aprov)} fora.${fVez ? ` Esquema mais usado: ${fVez.f}.` : ""}\n\nTorcida ${de(daVez)}, os números batem com o que você viu? Comenta 👇`,
    hashtags: [daVez.replace(/-/g, ""), "brasileirao", "taticadefutebol", "estatistica", "entrelinhas"], fontes: ["Entre Linhas: raio-x e escalações por jogo"] });

  const manchete = (live.manchetes?.items || []).find((m) => (m.clubes || []).some((c) => R[c])) || (live.manchetes?.items || [])[0];
  if (manchete) {
    const cid = (manchete.clubes || []).find((c) => R[c]);
    const ctx = cid ? posDe(cid) : null;
    posts.push({ id: "post-05-noticia", formato: "imagem", horario: "21:00", objetivo: "Notícia do dia com contexto em números (o que o site acrescenta à manchete).",
      slides: [{ tipo: "noticia", clube: cid, credito: `Manchete: ${manchete.source}`, chip: "<b>Notícia</b> do dia", rotulo: cid ? nomeCurto(cid) : "Futebol brasileiro", titulo: manchete.title.length > 125 ? manchete.title.slice(0, 122).replace(/\s+\S*$/, "") + "…" : manchete.title, tam: manchete.title.length > 85 ? 62 : manchete.title.length > 50 ? 74 : 88,
        corpo: ctx ? `<b>Em números:</b> ${o(cid)} ${encerrado ? "terminou" : "está"} em ${ctx.pos}º no Brasileirão ${temporada}, com ${ctx.p} pontos, ${ctx.gp} gols marcados e ${ctx.gc} sofridos.` : "Mais contexto e números no site.", fonte: manchete.source }],
      legenda: `${manchete.title}\n\nVia ${manchete.source}.${ctx ? `\n\nContexto: ${o(cid)} ${encerrado ? "fechou" : "está"} o Brasileirão em ${ctx.pos}º, com ${ctx.p} pontos.` : ""}\n\nO que você acha? Comenta 👇`,
      hashtags: [...(cid ? [cid.replace(/-/g, "")] : []), "futebolbrasileiro", "noticias", "entrelinhas"], fontes: [`${manchete.source} (manchete)`, "Entre Linhas (números)"] });
  }

  // ---------- Reels ----------
  const reels = [];
  const AA = R[duelo[0]], la = posDe(duelo[0]), artA = artDo(duelo[0])[0];
  reels.push({ id: "reels-01-raio-x", horario: "13:00", titulo: `Raio-x ${de(duelo[0])} em 40 segundos`, objetivo: "Clube mais buscado no site: tema que a torcida já está procurando.",
    voz: "pt-BR-AntonioNeural", velocidade: "+16%", tom: "+3Hz",
    cenas: [
      { rotulo: "Raio-x em 40 segundos", manchete: `${nomeCurto(duelo[0])}|*em números*`, visual: { tipo: "capa", clubes: [duelo[0]] }, fala: `${o(duelo[0]).replace(/^./, (c) => c.toUpperCase())} em quarenta segundos. Só número. Bora?` },
      ...(fAlta ? [{ rotulo: "Desenho mais usado", manchete: `O ${fAlta.f}|*é a base*`, visual: { tipo: "formacao", clube: duelo[0], formacao: fAlta.f }, fala: `A base é o ${fAlta.f}. Usado em ${fAlta.n} de ${fAlta.total} jogos.`, falaTTS: `A base é o ${formacaoFalada(fAlta.f)}. Usado em ${fAlta.n} de ${fAlta.total} jogos.` }] : []),
      { rotulo: "Ataque e defesa", manchete: "Marca e|*sofre*", visual: { tipo: "numeros", itens: [{ n: `${AA.gf}`, t: "gols marcados" }, { n: `${AA.ga}`, t: "gols sofridos" }] }, fala: `Foram ${AA.gf} gols marcados e ${AA.ga} sofridos. Saldo de ${AA.gf - AA.ga > 0 ? "mais " : ""}${AA.gf - AA.ga}.` },
      { rotulo: "Com a bola", manchete: "Posse e|*passe*", visual: { tipo: "numeros", itens: [{ n: `${Math.round(AA.media.posse)}`, u: "%", t: "de posse média" }, { n: `${Math.round(AA.precisaoPasse)}`, u: "%", t: "de acerto nos passes" }] }, fala: `Com a bola: ${Math.round(AA.media.posse)}% de posse e ${Math.round(AA.precisaoPasse)}% de acerto nos passes.` },
      ...(artA ? [{ rotulo: "Artilheiro", manchete: `${artA[0]}|*${artA[2]} gols*`, visual: { tipo: "lista", itens: [`${artA[2]} gols no Brasileirão`, `${la.pos}º lugar na tabela`, `${la.p} pontos em ${la.j} jogos`] }, fala: `E o artilheiro: ${artA[0]}, com ${artA[2]} gols. O time ${encerrado ? "terminou" : "está"} em ${la.pos}º, com ${la.p} pontos.`, falaTTS: `E o artilheiro: ${artA[0]}, com ${artA[2]} gols. O time ${encerrado ? "terminou" : "está"} em ${ordinal(la.pos)} lugar, com ${la.p} pontos.` }] : []),
      { rotulo: "Comenta aí", manchete: "Nota de|*0 a 10*?", visual: { tipo: "cta" }, fala: `Que nota você dá pra temporada ${de(duelo[0])}? Comenta. O raio-x completo tá no Entre Linhas, link na bio.` } ],
    legenda: `Raio-x ${de(duelo[0])} em 40 segundos ⏱️\n\n${AA.gf} gols marcados, ${AA.ga} sofridos, ${pct(AA.media.posse)} de posse${fAlta ? ` e o ${fAlta.f} como base` : ""}.\n\nNota de 0 a 10 pra temporada? Comenta 👇`,
    hashtags: [duelo[0].replace(/-/g, ""), "brasileirao", "taticadefutebol", "entrelinhas"], audio: "Narração já no vídeo. Se quiser, adicione no app uma música em alta bem baixa (5 a 10%)." });

  const ataques = [...tab].sort((x, y) => y.gp - x.gp), defesas = [...tab].sort((x, y) => x.gc - y.gc);
  const fim15 = Object.entries(R).map(([id, c]) => [id, c.faixas?.pro?.[5] ?? 0]).sort((x, y) => y[1] - x[1])[0];
  reels.push({ id: "reels-02-numeros", horario: "20:00", titulo: `Os números que explicam o Brasileirão ${temporada}`, objetivo: "Formato de lista com dados curiosos: retenção alta até o fim.",
    voz: "pt-BR-AntonioNeural", velocidade: "+16%", tom: "+3Hz",
    cenas: [
      { rotulo: `Brasileirão ${temporada}`, manchete: "4 números|*que explicam tudo*", visual: { tipo: "capa", clubes: [ataques[0].id, defesas[0].id] }, fala: `Quatro números que explicam o Brasileirão. O último é o mais curioso.` },
      { rotulo: "Número 1", manchete: "O melhor|*ataque*", visual: { tipo: "numeros", itens: [{ n: `${ataques[0].gp}`, t: `gols ${de(ataques[0].id)}` }] }, fala: `Um: o melhor ataque é ${de(ataques[0].id)}. ${ataques[0].gp} gols.` },
      { rotulo: "Número 2", manchete: "A melhor|*defesa*", visual: { tipo: "numeros", itens: [{ n: `${defesas[0].gc}`, t: `gols sofridos ${FEM.has(defesas[0].id) ? "pela" : "pelo"} ${nomeCurto(defesas[0].id)}` }] }, fala: `Dois: a melhor defesa é ${de(defesas[0].id)}. Só ${defesas[0].gc} gols sofridos.` },
      { rotulo: "Número 3", manchete: "O|*artilheiro*", visual: { tipo: "numeros", itens: [{ n: `${art[0].gols}`, t: art[1] && art[1].gols === art[0].gols ? `gols de ${art[0].name} e de ${art[1].name}` : `gols de ${art[0].name}` }] }, fala: art[1] && art[1].gols === art[0].gols ? `Três: artilharia dividida. ${art[0].name}, ${de(art[0].club)}, e ${art[1].name}, ${de(art[1].club)}. ${art[0].gols} gols cada.` : `Três: ${art[0].name}, ${de(art[0].club)}, fez ${art[0].gols} gols.` },
      { rotulo: "Número 4", manchete: "Perigo|*no fim*", visual: { tipo: "numeros", itens: [{ n: `${fim15[1]}`, t: `gols ${de(fim15[0])} depois dos 75 minutos` }] }, fala: `E quatro: ${o(fim15[0])} fez ${fim15[1]} gols depois dos setenta e cinco minutos. Ninguém fez mais no fim.` },
      { rotulo: "Comenta aí", manchete: "Qual número|*te surpreendeu*?", visual: { tipo: "cta" }, fala: `Qual desses te surpreendeu? Comenta. Tem muito mais número no Entre Linhas, link na bio.` } ],
    legenda: `4 números que explicam o Brasileirão ${temporada} 📊\n\n1. Melhor ataque: ${nomeCurto(ataques[0].id)} (${ataques[0].gp} gols)\n2. Melhor defesa: ${nomeCurto(defesas[0].id)} (${defesas[0].gc} sofridos)\n3. Artilharia: ${art[1] && art[1].gols === art[0].gols ? `${art[0].name} e ${art[1].name}` : art[0].name} (${art[0].gols})\n4. Mais gols depois dos 75': ${nomeCurto(fim15[0])} (${fim15[1]})\n\nQual te surpreendeu? Comenta 👇`,
    hashtags: ["brasileirao", "estatistica", "futebolbrasileiro", "entrelinhas"], audio: "Narração já no vídeo. Se quiser, adicione no app uma música em alta bem baixa (5 a 10%)." });

  return { data: hoje(), titulo: `Pacote do dia ${hoje()}: 5 posts e 2 Reels com os dados do Entre Linhas${altos.length ? ` (em alta no site: ${altos.slice(0, 3).map(nomeCurto).join(", ")})` : ""}`, posts, reels };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const zipHoje = path.join(PASTA_ENTREGA, `Entre Linhas ${hoje()}.zip`);
  if (args.includes("--se-faltar") && fs.existsSync(zipHoje)) { console.log(`já entregue hoje: ${zipHoje}`); process.exit(0); }
  const plano = await montarPlano();
  const i = args.indexOf("--so-plano");
  if (i >= 0) { fs.writeFileSync(args[i + 1], JSON.stringify(plano, null, 2)); console.log(`plano escrito: ${args[i + 1]}`); process.exit(0); }
  await gerarPacote(plano);
}
