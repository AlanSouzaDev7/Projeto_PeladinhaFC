/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura a5c243a6b5 · Entre Linhas */
/* Escudos da Série A: impede que um escudo suma de novo.
   Em 12/2026 o escudo do Athletico sumiu porque o site apontava para um link da Wikimedia e o arquivo foi renomeado lá.
   Agora os 20 escudos ficam no próprio site, e este teste (no CI, antes de publicar) garante que:
   - todo clube da Série A tem escudo e ele é um caminho do próprio site (nunca um link de fora, que pode quebrar);
   - os dois tamanhos existem (330 px e 120 px) e são PNG de verdade, com tamanho de escudo;
   - cada escudo tem fonte e crédito registrados (img/escudos/serie-a/fontes.json).
   Rodar: node tests/escudos.mjs */
import fs from "node:fs";
import vm from "node:vm";

const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync("js/data.js", "utf8").replace(/^const CLUBS/m, "var CLUBS").replace(/^const CRESTS/m, "var CRESTS"), ctx);
const fontes = JSON.parse(fs.readFileSync("img/escudos/serie-a/fontes.json", "utf8"));

const erros = [];
const png = (arq) => {
  if (!fs.existsSync(arq)) return "arquivo não existe";
  const b = fs.readFileSync(arq);
  if (b.subarray(0, 4).toString("hex") !== "89504e47") return "não é PNG";
  if (b.length < 500) return `pequeno demais (${b.length} bytes)`;
  if (b.length > 400_000) return `grande demais (${b.length} bytes)`;
  // largura no cabeçalho IHDR (bytes 16–19): escudo de verdade, não um pixel
  if (b.readUInt32BE(16) < 60) return `largura ${b.readUInt32BE(16)} px`;
  return null;
};

if (ctx.CLUBS.length !== 20) erros.push(`a Série A deveria ter 20 clubes, tem ${ctx.CLUBS.length}`);
for (const c of ctx.CLUBS) {
  const u = ctx.CRESTS[c.id];
  if (!u) { erros.push(`${c.id}: sem escudo`); continue; }
  if (u !== `img/escudos/serie-a/${c.id}.png`) { erros.push(`${c.id}: o escudo precisa ficar no site (img/escudos/serie-a/${c.id}.png), não em "${u}"`); continue; }
  for (const arq of [u, u.replace(/\.png$/, "-120.png")]) { const e = png(arq); if (e) erros.push(`${c.id}: ${arq} — ${e}`); }
  const f = fontes[c.id];
  if (!f?.arquivo || !f?.wiki || !f?.credito) erros.push(`${c.id}: sem fonte/crédito em fontes.json`);
}
for (const id of Object.keys(ctx.CRESTS)) if (!ctx.CLUBS.some((c) => c.id === id)) erros.push(`escudo sobrando para "${id}", que não está na Série A`);

if (erros.length) { console.error(`Escudos com problema (${erros.length}):\n- ${erros.join("\n- ")}`); process.exit(1); }
console.log(`Escudos ok: ${ctx.CLUBS.length} clubes, 2 tamanhos cada, todos no próprio site.`);
