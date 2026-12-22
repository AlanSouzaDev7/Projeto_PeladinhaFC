/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura e12a9faa7b · Entre Linhas */
/* ==========================================================================
   Entre Linhas — guarda a temporada em arquivo/<ano>/, fora do alcance do robô (que regrava dados/ a cada rodada e vai
   passar a trazer o ano seguinte). Cada arquivo vai compactado e é conferido depois de gravado; resumo.json traz os
   campeões e a tabela final, para comparar com as próximas temporadas.
   Pode rodar de novo enquanto o ano não acaba (ex.: depois da final da Copa do Brasil). Nunca mistura anos: competição
   que já virou para outra temporada fica de fora, e a cópia guardada antes continua como está.
   Uso: node scripts/arquivar-temporada.mjs 2026
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), ano = process.argv[2];
if (!/^20\d\d$/.test(ano || "")) throw new Error("diga o ano: node scripts/arquivar-temporada.mjs 2026");
const DADOS = path.join(RAIZ, "dados"), DEST = path.join(RAIZ, "arquivo", ano), le = (f) => JSON.parse(fs.readFileSync(path.join(DADOS, f), "utf8"));
const vivo = le("live-data.json");
if (!vivo.updated.includes(`/${ano} `)) throw new Error(`os dados atuais são de ${vivo.updated}, não de ${ano}`);
if (vivo.standings.reduce((t, l) => t + l[2], 0) < 20 * 30) throw new Error("a tabela atual está no começo de uma temporada: nada foi arquivado");

const lista = ["live-data", "club-form", "player-stats", "notas-jogos", "heatmaps", "raio-x", "squads", "xg", "escalacoes", "departamento-medico"].map((n) => `${n}.json`);
for (const d of ["competicoes", "escalacoes-jogos", "jogadores"]) for (const f of fs.readdirSync(path.join(DADOS, d))) if (f.endsWith(".json")) lista.push(`${d}/${f}`);
let total = 0, n = 0;
const competicoes = {}, fora = [];
for (const f of lista) {
  const txt = fs.readFileSync(path.join(DADOS, f)), d = JSON.parse(txt);
  if (f.startsWith("competicoes/")) {
    if (String(d.temporada) !== ano) { fora.push(`${d.nome} (já é ${d.temporada})`); continue; }
    competicoes[d.id] = { nome: d.nome, encerrado: !!d.encerrado, campeao: d.campeao?.nome || d.campeao?.clube || null };
  }
  const alvo = path.join(DEST, `${f}.gz`), gz = zlib.gzipSync(txt, { level: 9 });
  fs.mkdirSync(path.dirname(alvo), { recursive: true }); fs.writeFileSync(alvo, gz);
  if (!zlib.gunzipSync(fs.readFileSync(alvo)).equals(txt)) throw new Error(`cópia diferente do original: ${f}`);
  total += gz.length; n++;
}
const tabela = vivo.standings.map((l, i) => ({ pos: i + 1, clube: l[0], pts: l[1], j: l[2], v: l[3], e: l[4], d: l[5], gp: l[6], gc: l[7] }));
competicoes["serie-a"] = { nome: "Brasileirão Série A", encerrado: tabela.every((t) => t.j === 38), campeao: tabela[0].clube };
fs.writeFileSync(path.join(DEST, "resumo.json"), `${JSON.stringify({ temporada: ano, arquivado: vivo.updated, competicoes, tabela }, null, 1)}\n`);
console.log(`${n} arquivos de ${ano} guardados em arquivo/${ano} (${(total / 1e6).toFixed(1)} MB), todos conferidos`);
for (const c of Object.values(competicoes)) console.log(`  ${c.encerrado ? "encerrado " : "EM ABERTO "} ${c.nome}${c.campeao ? `: ${c.campeao}` : ""}`);
if (fora.length) console.log("fora:", fora.join(", "));
