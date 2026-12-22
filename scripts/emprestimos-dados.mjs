/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 417e49521a · Entre Linhas */
/* Dados enxutos para a mesa de empréstimos da API (worker/emprestimo.mjs), montados na publicação do site.
   A API não carrega os arquivos grandes do mercado (3 MB): lê só este, com o que precisa para negociar e conferir:
   - clubes[cid].jogadores[id]: valor de mercado, salário, idade, situação no clube (titular/reserva/pouco usado),
     de quem está emprestado, fim do contrato e o desempenho nos últimos 10 jogos pelo clube (notas, gols, assistências);
   - global[id]: valor, idade, time e fim do contrato de cada jogador do mercado global (17 ligas).
   Usado por scripts/montar-site.mjs (grava em _site/dados/mercado/emprestimos/). Rodar à parte:
     node scripts/emprestimos-dados.mjs [pasta-de-saida] */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// pedaço do mercado global onde fica cada jogador (64 arquivos de ~25 KB): a API baixa só o do jogador negociado
export const PEDACOS = 64;
export function pedacoDe(id) { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return (h % PEDACOS).toString(16).padStart(2, "0"); }

const ler = (arq) => { try { return JSON.parse(fs.readFileSync(arq, "utf8")); } catch { return null; } };

// últimos 10 jogos do jogador pelo clube: campos de dados/jogadores/<cid>.json ("campos": eid, date, comp, opp, ... min, g, a, ... nota)
export function ultimos10(jog, campos) {
  if (!jog?.jogos?.length || !Array.isArray(campos)) return null;
  const ix = Object.fromEntries(campos.map((c, i) => [c, i]));
  const L = [...jog.jogos].sort((a, b) => String(a[ix.date]).localeCompare(String(b[ix.date]))).slice(-10);
  const notas = L.map((x) => x[ix.nota]).filter((n) => typeof n === "number");
  return {
    jogos: L.length,
    min: L.reduce((s, x) => s + (x[ix.min] || 0), 0),
    g: L.reduce((s, x) => s + (x[ix.g] || 0), 0),
    a: L.reduce((s, x) => s + (x[ix.a] || 0), 0),
    notas: notas.length,
    media: notas.length ? Math.round((notas.reduce((s, n) => s + n, 0) / notas.length) * 100) / 100 : null,
    de: L[0]?.[ix.date] || null,
    ate: L[L.length - 1]?.[ix.date] || null,
  };
}

export function geraEmprestimos(raiz) {
  const dir = path.join(raiz, "dados", "mercado");
  const clubes = {};
  for (const arq of fs.readdirSync(dir)) {
    if (!/^[a-z-]+\.json$/.test(arq) || /^(global|fichas)/.test(arq)) continue;
    const cid = arq.replace(/\.json$/, "");
    const m = ler(path.join(dir, arq));
    if (!m?.elenco) continue;
    const jg = ler(path.join(raiz, "dados", "jogadores", `${cid}.json`));
    const jogadores = {};
    for (const j of m.elenco) {
      if (!j?.id || !(j.valor > 0)) continue;
      jogadores[j.id] = {
        n: j.nome, v: j.valor, s: j.salario || 0, i: j.idade ?? null,
        st: j.situacao?.st || (j.tit > 10 ? "titular" : j.min > 300 ? "reserva" : "pouco"),
        de: j.emprestadoDe || null, ateQ: j.ateQuando || null, ct: j.tm?.ct || null,
        u10: ultimos10(jg?.jogadores?.[j.id], jg?.campos),
      };
    }
    clubes[cid] = { nome: m.clube || cid, eurBrl: m.eurBrl || null, jogadores };
  }
  const global = {};
  for (const nome of ["global", "global-tm", ...Array.from({ length: 9 }, (_, i) => `global-tm-${i + 2}`)]) {
    const g = ler(path.join(dir, `${nome}.json`));
    if (!g?.jogadores) continue;
    for (const r of g.jogadores) {
      const [id, n, idade, , , , tid, , valor, , , , , contrato] = r;
      if (!id || !(valor > 0) || global[id]) continue;
      global[id] = [n, valor, idade ?? null, g.times?.[tid]?.[0] || "", contrato || null];
    }
  }
  // sem clube (server/movimentos.py): não há de quem pegar emprestado
  const livres = Object.fromEntries((ler(path.join(dir, "livres.json"))?.jogadores || []).map((j) => [j.id, j.nome]));
  return { v: 1, gerado: new Date().toISOString(), clubes, global, livres };
}

// grava em <pasta>/clubes.json e <pasta>/g-00.json … g-3f.json
export function gravaEmprestimos(raiz, pasta) {
  const d = geraEmprestimos(raiz);
  fs.mkdirSync(pasta, { recursive: true });
  fs.writeFileSync(path.join(pasta, "clubes.json"), JSON.stringify({ v: d.v, gerado: d.gerado, clubes: d.clubes, livres: d.livres }));
  const ped = {};
  for (const [id, x] of Object.entries(d.global)) (ped[pedacoDe(id)] = ped[pedacoDe(id)] || {})[id] = x;
  for (let i = 0; i < PEDACOS; i++) { const k = i.toString(16).padStart(2, "0"); fs.writeFileSync(path.join(pasta, `g-${k}.json`), JSON.stringify(ped[k] || {})); }
  return { clubes: Object.keys(d.clubes).length, global: Object.keys(d.global).length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const pasta = process.argv[2] || path.join(raiz, "_site", "dados", "mercado", "emprestimos");
  const n = gravaEmprestimos(raiz, pasta);
  console.log(`${n.clubes} clubes e ${n.global} jogadores do mercado global → ${pasta}`);
}
