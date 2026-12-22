/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 5104c6b023 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — roda, ANTES de enviar, os mesmos testes que o GitHub roda (jobs "lint" e "rapidos" do
   .github/workflows/testes.yml). Os comandos são lidos do próprio workflow: teste novo no CI entra aqui sozinho.
   Assim um teste quebrado não chega ao GitHub e não vira notificação de "Run failed" no celular.
   Uso: node scripts/verificar.mjs        (o gancho .githooks/pre-push chama antes de cada git push)
   ========================================================================== */
import fs from "node:fs";
import { spawnSync } from "node:child_process";

const yml = fs.readFileSync(new URL("../.github/workflows/testes.yml", import.meta.url), "utf8").split(/\r?\n/);
const JOBS = new Set(["lint", "rapidos"]);
const passos = [];
let job = null, nome = null;
for (let i = 0; i < yml.length; i++) {
  const l = yml[i];
  const j = /^ {2}([a-z][\w-]*):\s*$/.exec(l);
  if (j) { job = j[1]; continue; }
  if (!JOBS.has(job)) continue;
  const n = /^ {6}- name:\s*(.+)$/.exec(l);
  if (n) { nome = n[1].trim(); continue; }
  const r = /^ {8}run:\s*(.+)$/.exec(l);
  if (r && r[1].trim() !== "|" && !/npm ci|pip install/.test(r[1])) passos.push({ job, nome: nome || r[1], cmd: r[1].trim() });
}

const bash = process.platform === "win32" ? "bash" : "/bin/bash";
const env = { ...process.env, PYTHONUTF8: "1", PYTHONIOENCODING: "utf-8" };
const falhas = [];
// alguns testes ligam o robô e ele regrava arquivos de dados/; no fim, o que estava limpo volta a ser como era (senão o
// próximo "git pull" entra em conflito com o robô de verdade). Alteração que já existia antes não é tocada.
const sujos = () => spawnSync("git", ["diff", "--name-only", "--", "dados"], { encoding: "utf8" }).stdout.split(/[^ -~]+/).filter(Boolean);
const jaSujos = new Set(sujos());
const t0 = Date.now();
for (const [i, p] of passos.entries()) {
  const ini = Date.now();
  const r = spawnSync(bash, ["-c", p.cmd], { env, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 10 * 60e3 });
  const ok = r.status === 0;
  process.stdout.write(`${ok ? "ok    " : "FALHOU"} [${i + 1}/${passos.length}] ${p.job} · ${p.nome} (${((Date.now() - ini) / 1000).toFixed(1)} s)\n`);
  if (!ok) falhas.push({ ...p, saida: `${r.stdout || ""}\n${r.stderr || ""}`.trim().split(/\r?\n/).slice(-15).join("\n") });
}
console.log(`\n${passos.length - falhas.length} de ${passos.length} passos do CI passaram em ${Math.round((Date.now() - t0) / 1000)} s`);
for (const f of falhas) console.log(`\n--- ${f.nome}\n$ ${f.cmd}\n${f.saida}`);
const devolve = sujos().filter((f) => !jaSujos.has(f));
if (devolve.length) spawnSync("git", ["checkout", "--", ...devolve]);
process.exitCode = falhas.length ? 1 : 0;
