/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 82dfefb00e · Entre Linhas */
/* ==========================================================================
   Entre Linhas — API de validação dos dados que entram no banco (defesa em profundidade)
   Mesmo com a chave do robô, um arquivo de dados só é gravado se:
     1) o nome está na lista fechada (DADOS_NOME, plataforma.mjs) e o tamanho cabe;
     2) é JSON de verdade (objeto ou lista), com profundidade e número de itens limitados (sem "bomba" de JSON);
     3) o x-hash enviado é o SHA-256 do conteúdo (prova de que chegou inteiro e é o mesmo que o robô validou);
     4) nenhum texto dentro dele carrega código para o navegador: <script>, <iframe>, javascript:, onerror= ...
        (a checagem é feita nos textos já decodificados do JSON: <script não escapa).
   Assim, se a chave do robô vazar, ou se uma fonte da internet (ESPN, sites de clubes, notícias) vier envenenada, o
   conteúdo malicioso para aqui, antes de chegar a qualquer torcedor. O site ainda limpa tudo de novo ao exibir (SEG).
   A mesma regra roda no robô antes do envio (server/validador_dados.py), para o erro aparecer lá primeiro.
   ========================================================================== */

// marcadores de código para o navegador dentro de um texto de dados (nenhum dado legítimo do site tem isso)
export const SUSPEITO = /<\s*\/?\s*(script|iframe|frame|object|embed|applet|svg|math|link|meta|style|base|form|input|button|textarea|img|video|audio|source|template)\b|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\bon[a-z]{3,20}\s*=\s*["'`]?[^\s"'`>]|-moz-binding|expression\s*\(|srcdoc\s*=/i;
export const PROFUNDIDADE_MAX = 40, NOS_MAX = 400_000;
import { CLUBES_OFICIAIS } from "./clubes-oficiais.mjs";

/* trava dos nomes: um time que é um dos 20 clubes da Série A (pelo id da ESPN ou pelo escudo da ESPN) só pode
   aparecer com um dos seus nomes oficiais e ligado ao próprio clube. Contra a desfiguração ("Raposa Hackeada" no lugar
   do Cruzeiro) mesmo com credenciais válidas. */
const normNome = (t) => String(t || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const OFICIAIS = Object.fromEntries(Object.entries(CLUBES_OFICIAIS).map(([id, c]) => [id, { clube: c.clube, nomes: new Set(c.nomes.map(normNome)) }]));
// quem subiu para 2027 entrou na lista em 19/12/2026: os arquivos de antes trazem o time sem a ligação ao clube (clube: null).
// Ligado a OUTRO clube ou com outro nome continua recusado
const RECEM = new Set(["fortaleza", "juventude", "novorizontino", "vila-nova"]);
const idDoEscudo = (u) => (/\/teamlogos\/soccer\/500\/(\d+)\.png/.exec(String(u || "")) || [])[1];
export function procuraNomeTrocado(valor) {
  const pilha = [[valor, "$", 0]];
  let nos = 0;
  while (pilha.length) {
    const [v, onde, prof] = pilha.pop();
    if (++nos > NOS_MAX || prof > PROFUNDIDADE_MAX) return null; // estrutura já conferida por procuraInjecao
    if (Array.isArray(v)) { v.forEach((x, i) => pilha.push([x, `${onde}[${i}]`, prof + 1])); continue; }
    if (!v || typeof v !== "object") continue;
    const of = ("abrev" in v && OFICIAIS[String(v.id)]) || (("abrev" in v || "timeNome" in v) && OFICIAIS[idDoEscudo(v.logo)]);
    if (of) {
      const nome = "abrev" in v ? v.nome : v.timeNome;
      if (nome != null && !of.nomes.has(normNome(nome))) return { onde, trecho: `${of.clube}: ${String(nome).slice(0, 40)}` };
      if ("clube" in v && v.clube !== of.clube && !(v.clube == null && ("timeNome" in v || RECEM.has(of.clube)))) return { onde, trecho: `${of.clube} desligado do clube (${String(v.clube).slice(0, 20)})` };
    }
    for (const [k, x] of Object.entries(v)) if (x && typeof x === "object") pilha.push([x, `${onde}.${k.slice(0, 40)}`, prof + 1]);
  }
  return null;
}

export async function sha256hex(txt) {
  const b = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt)));
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}

/* percorre o JSON já lido: devolve { onde, trecho } do primeiro texto suspeito, ou o motivo de estrutura inválida */
export function procuraInjecao(valor) {
  let nos = 0;
  const pilha = [[valor, "$", 0]];
  while (pilha.length) {
    const [v, onde, prof] = pilha.pop();
    if (++nos > NOS_MAX) return { estrutura: "itens demais" };
    if (prof > PROFUNDIDADE_MAX) return { estrutura: "profundidade demais" };
    if (typeof v === "string") {
      const m = SUSPEITO.exec(v);
      if (m) return { onde, trecho: v.slice(Math.max(0, m.index - 20), m.index + 40) };
    } else if (Array.isArray(v)) {
      for (let i = v.length - 1; i >= 0; i--) pilha.push([v[i], `${onde}[${i}]`, prof + 1]);
    } else if (v && typeof v === "object") {
      for (const [k, x] of Object.entries(v)) {
        if (SUSPEITO.test(k) || k === "__proto__" || k === "constructor" || k === "prototype") return { onde: `${onde}.${k.slice(0, 40)}`, trecho: k.slice(0, 60) };
        pilha.push([x, `${onde}.${k.slice(0, 40)}`, prof + 1]);
      }
    }
  }
  return null;
}

/* valida um arquivo de dados antes de gravar: { ok: true } ou { ok: false, status, erro } (erro sem detalhe sensível) */
export async function validaArquivo(nome, txt, hash) {
  if (!txt || !/^\s*[[{]/.test(txt)) return { ok: false, status: 400, erro: "não parece JSON" };
  if ((await sha256hex(txt)) !== hash) return { ok: false, status: 400, erro: "x-hash não confere com o conteúdo" };
  let d;
  try { d = JSON.parse(txt); } catch { return { ok: false, status: 400, erro: "JSON inválido" }; }
  if (!d || typeof d !== "object") return { ok: false, status: 400, erro: "JSON inválido" };
  const achado = procuraInjecao(d);
  if (achado?.estrutura) return { ok: false, status: 400, erro: `estrutura recusada: ${achado.estrutura}` };
  if (achado) return { ok: false, status: 422, erro: `conteúdo recusado: código para navegador em ${achado.onde}`, suspeito: achado };
  const trocado = procuraNomeTrocado(d);
  if (trocado) return { ok: false, status: 422, erro: `conteúdo recusado: nome de clube da Série A trocado em ${trocado.onde}`, suspeito: trocado };
  if (nome === "meta" && !Number.isFinite(d.quando)) return { ok: false, status: 400, erro: "meta sem o campo quando" };
  return { ok: true };
}
