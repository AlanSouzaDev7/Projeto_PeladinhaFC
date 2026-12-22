/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura dc8c2a0266 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — inventário das imagens do site (plano de melhorias, T14): só lê, não muda nenhuma imagem.
   Para cada arquivo: onde aparece, fonte, autor, licença e situação:
     livre                   licença livre registrada no próprio código (CC0, domínio público, CC BY, CC BY-SA) ou arquivo do Pexels
     propria                 arte do Entre Linhas (marca, taças, capturas de tela)
     marca_do_clube          escudo: marca registrada do clube, usada só para identificar o time
     sem_licenca_confirmada  fonte conhecida, sem licença livre nem permissão por escrito registradas
   Saída: docs/privado/imagens/ (fora do Git: o repositório é público). Não fica em dados/ porque dados/
   é publicado no site e copiado para o banco.
   Uso: node scripts/inventario-imagens.mjs            gera
        node scripts/inventario-imagens.mjs --conferir compara com o inventário guardado: imagem que sumiu dá erro
   ========================================================================== */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), DEST = path.join(RAIZ, "docs", "privado", "imagens");
const le = (f) => fs.readFileSync(path.join(RAIZ, f), "utf8"), json = (f) => JSON.parse(le(f));
const todos = (d) => fs.readdirSync(path.join(RAIZ, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? todos(`${d}/${e.name}`) : [`${d}/${e.name}`]));
const arquivos = ["img", "media", "assets", "prints"].flatMap(todos).filter((f) => /\.(webp|png|jpe?g|svg|gif|avif|mp4|webm|glb)$/i.test(f)).sort();

// créditos escritos no código: o menor objeto { ... } que cita o arquivo e traz autor ou licença
const FONTES = ["js/hero-scenes-clubes.js", "js/hero-scenes-acesso.js", "js/estadios.js", "js/drone.js", "js/tecnicos.js", "js/identidades.js", "js/data.js"].map((f) => [f, le(f)]);
const campo = (t, n) => (new RegExp(`["']?${n}["']?\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`).exec(t) || [])[1];
function credito(arq) {
  for (const [f, txt] of FONTES) {
    const i = txt.indexOf(arq);
    if (i < 0) continue;
    let ini = i;
    for (let nivel = 0; nivel < 3 && ini > 0; nivel++) {
      for (let p = 0, k = ini - 1; ; k--) { if (k < 0) { ini = 0; break; } if (txt[k] === "}") p++; else if (txt[k] === "{" && p-- === 0) { ini = k; break; } }
      let fim = ini, p = 0;
      for (; fim < txt.length; fim++) { if (txt[fim] === "{") p++; else if (txt[fim] === "}" && --p === 0) break; }
      const o = txt.slice(ini, fim + 1);
      if (o.length > 6000) break;
      if (campo(o, "licenca") || campo(o, "autor")) return { em: f, autor: campo(o, "autor") || null, licenca: campo(o, "licenca") || null, url: campo(o, "pagina") || null };
    }
    return { em: f };
  }
  return {};
}
const LIVRE = /^(CC0|CC BY(-SA)?( \d| |$)|dom[ií]nio p[uú]blico|public domain|Pexels)/i;
const fotos = json("dados/fotos.json"), artilharia = json("dados/fotos-artilharia.json").jogadores || {};
const porFoto = new Map();
for (const [cid, d] of Object.entries(fotos)) if (d && typeof d === "object") for (const [id, v] of Object.entries(d)) if (v?.u) porFoto.set(v.u.split("?")[0], { fonte: v.f, onde: `ficha e elenco (${cid}, jogador ${id})` });
for (const [id, v] of Object.entries(artilharia)) if (v?.u) porFoto.set(v.u.split("?")[0], { fonte: v.f, onde: `artilharia (${v.nome}, ${id})` });
const deOnde = new Map(Object.entries(json("server/escudos-locais.json").url || {}).map(([u, f]) => [f, u]));
const siteDe = (u) => { try { return new URL(u).hostname.replace(/^(www|upload|a|img\.a|r2|media)\./, ""); } catch { return null; } };

const itens = arquivos.map((arquivo) => {
  const bytes = fs.readFileSync(path.join(RAIZ, arquivo)), base = { arquivo, hash: createHash("sha1").update(bytes).digest("hex").slice(0, 12), kb: Math.round(bytes.length / 1024) };
  if (arquivo.startsWith("img/jogadores/")) { const f = porFoto.get(arquivo); return { ...base, tipo: "foto de jogador", onde: f?.onde || "guardada, sem uso hoje", fonte: f?.fonte || "não registrada", autor: null, licenca: null, situacao: "sem_licenca_confirmada" }; }
  if (arquivo.startsWith("img/escudos/")) { const u = deOnde.get(arquivo); return { ...base, tipo: "escudo", onde: "placares, tabelas e páginas de clube", fonte: siteDe(u) || (arquivo.includes("/serie-a/") ? "ESPN e Wikimedia" : "não registrada"), url: u || null, autor: null, licenca: null, situacao: "marca_do_clube" }; }
  if (/^(assets|prints)\//.test(arquivo)) return { ...base, tipo: "arte do site", onde: arquivo.startsWith("prints") ? "README e página Sobre" : "marca e taças", fonte: "Entre Linhas", autor: "Alan Evangelista de Souza Martins", licenca: null, situacao: "propria" };
  const video = arquivo.startsWith("media/"), c = credito(arquivo);
  if (arquivo.startsWith("img/livres/idolos/")) return { ...base, tipo: "foto de ídolo", onde: "página do clube", fonte: "Wikimedia Commons", autor: null, licenca: null, situacao: "sem_licenca_confirmada", nota: "veio do Commons, mas o autor e a licença não estão escritos no código" };
  const lic = c.licenca || (video ? "Pexels" : null);
  return { ...base, tipo: video ? "vídeo de cidade" : `foto livre (${arquivo.split("/")[2]})`, onde: c.em || (video ? "fundo da página do clube" : "não citada no código"), fonte: video ? "Pexels" : "Wikimedia Commons", url: c.url || null, autor: c.autor || null, licenca: lic, situacao: LIVRE.test(lic || "") ? "livre" : "sem_licenca_confirmada" };
});

const guardado = path.join(DEST, "creditos-imagens.json");
if (process.argv.includes("--conferir")) {
  const antes = JSON.parse(fs.readFileSync(guardado, "utf8")).itens, hoje = new Map(itens.map((x) => [x.arquivo, x]));
  const sumiu = antes.filter((x) => !hoje.has(x.arquivo)), mudou = antes.filter((x) => hoje.has(x.arquivo) && hoje.get(x.arquivo).hash !== x.hash);
  console.log(`${antes.length} no inventário, ${itens.length} agora: ${sumiu.length} sumiram, ${mudou.length} mudaram, ${itens.length - antes.length + sumiu.length} novas`);
  for (const x of [...sumiu, ...mudou].slice(0, 30)) console.log(`  ${hoje.has(x.arquivo) ? "mudou" : "sumiu"} ${x.arquivo}`);
  process.exit(sumiu.length ? 1 : 0);
}
const conta = (f, l = itens) => Object.entries(l.reduce((s, x) => ((s[f(x)] = (s[f(x)] || 0) + 1), s), {})).sort((a, b) => b[1] - a[1]);
const tabela = (cab, ls) => `| ${cab.join(" | ")} |\n|${cab.map(() => "---").join("|")}|\n${ls.map((l) => `| ${l.join(" | ")} |`).join("\n")}\n`;
const dia = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
fs.mkdirSync(DEST, { recursive: true });
fs.writeFileSync(guardado, `{"gerado":"${dia}","itens":[\n${itens.map((x) => JSON.stringify(x)).join(",\n")}\n]}\n`);
const sem = itens.filter((x) => x.situacao === "sem_licenca_confirmada");
fs.writeFileSync(path.join(DEST, "RELATORIO.md"), `# Inventário de imagens do Entre Linhas

Gerado em ${dia.split("-").reverse().join("/")} por \`node scripts/inventario-imagens.mjs\`. Nenhuma imagem foi mudada.

## Por situação (${itens.length} arquivos)

${tabela(["Situação", "Arquivos"], conta((x) => x.situacao))}
## Por tipo

${tabela(["Tipo", "Situação", "Arquivos"], conta((x) => `${x.tipo}|${x.situacao}`).map(([k, n]) => [...k.split("|"), n]))}
## Sem licença confirmada, por fonte (${sem.length})

${tabela(["Tipo", "Fonte", "Arquivos"], conta((x) => `${x.tipo}|${x.fonte}`, sem).map(([k, n]) => [...k.split("|"), n]))}
## Decisão do dono (T15)

Para cada grupo acima, escolher uma opção. Sem resposta, tudo continua como está.

1. Manter como está.
2. Procurar substituta com licença livre (o script só sugere; a troca depende de aprovação).
3. Pedir autorização ao clube (modelo de e-mail no Anexo A do plano).
4. Usar o avatar ilustrado do site.
`);
console.log(conta((x) => x.situacao), "\n", conta((x) => `${x.tipo}|${x.fonte}|${x.situacao}`).slice(0, 40).map((x) => x.join(" ")).join("\n "));
