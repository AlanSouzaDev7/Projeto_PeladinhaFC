/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 6557d7a67a · Entre Linhas */
/* ==========================================================================
   Entre Linhas — gerador de PDF próprio, sem biblioteca de fora (usado pelo assistente do clube: "me manda a última
   escalação em PDF"). Escreve o arquivo PDF direto no navegador: A4 deitado, faixa no alto com as cores do clube,
   título, subtítulo, tabelas com cabeçalho e linhas zebradas, quebra de página e rodapé com a fonte dos dados.
   Fonte Helvetica do próprio PDF com a codificação WinAnsi (acentos do português certos).
   Uso: PDF_MINI.relatorio({ titulo, subtitulo, blocos: [{ titulo, colunas, linhas }], fonte }, { cor: "#0033a0" }) -> Blob
   ========================================================================== */
(function (raiz) {
  "use strict";
  const W = 842, H = 595, M = 36; // A4 deitado, em pontos
  // texto -> bytes WinAnsi (cp1252): latin-1 direto e os poucos caracteres especiais que o português usa
  const ESPECIAIS = { "€": 0x80, "‚": 0x82, "„": 0x84, "…": 0x85, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95, "–": 0x96, "—": 0x97, "™": 0x99 };
  function bytes(txt) {
    const out = [];
    for (const ch of String(txt)) {
      const c = ch.codePointAt(0);
      if (c < 256) out.push(c);
      else out.push(ESPECIAIS[ch] ?? 0x3f);
    }
    return out;
  }
  const escapa = (b) => b.flatMap((c) => (c === 0x28 || c === 0x29 || c === 0x5c ? [0x5c, c] : [c]));
  // larguras aproximadas da Helvetica (em milésimos do tamanho), para medir e cortar texto
  const LARG = (c) => (/[il.,:;'|!]/.test(c) ? 280 : /[fjrt()\-\s]/.test(c) ? 333 : /[mwMW]/.test(c) ? 830 : /[A-Z]/.test(c) ? 670 : /[0-9]/.test(c) ? 556 : 520);
  const mede = (txt, tam) => [...String(txt)].reduce((s, c) => s + LARG(c), 0) * tam / 1000;
  function corta(txt, tam, max) {
    let s = String(txt ?? "");
    if (mede(s, tam) <= max) return s;
    while (s.length > 1 && mede(s + "…", tam) > max) s = s.slice(0, -1);
    return s + "…";
  }
  const rgb = (hex) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex || "")?.[1] || "1b2430"; return [0, 2, 4].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(" "); };
  const claro = (hex) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex || "")?.[1] || "1b2430"; const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.299 * r + 0.587 * g + 0.114 * b > 160; };

  function relatorio(rel, { cor = "#1b2430", bytes: soBytes = false } = {}) {
    const paginas = [];
    let ops = [], y = 0;
    const texto = (x, yy, tam, txt, negrito = false, corTxt = "0.08 0.1 0.13") => { ops.push(`BT /${negrito ? "F2" : "F1"} ${tam} Tf ${corTxt} rg ${x.toFixed(1)} ${yy.toFixed(1)} Td (`, { b: escapa(bytes(txt)) }, ") Tj ET"); };
    const ret = (x, yy, w, h, c) => ops.push(`${c} rg ${x.toFixed(1)} ${yy.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`);
    const novaPagina = () => {
      if (ops.length) paginas.push(ops);
      ops = [];
      const n = paginas.length + 1;
      ret(0, H - 70, W, 70, rgb(cor));
      const tinta = claro(cor) ? "0.08 0.1 0.13" : "1 1 1";
      texto(M, H - 38, 20, corta(rel.titulo, 20, W - 2 * M - 120), true, tinta);
      texto(M, H - 58, 10, corta(rel.subtitulo || "", 10, W - 2 * M), false, tinta);
      texto(W - M - 90, H - 38, 9, "Entre Linhas", true, tinta);
      texto(W - M - 40, 22, 8, `pág. ${n}`, false, "0.45 0.48 0.52");
      texto(M, 22, 8, corta(rel.fonte || "", 8, W - 2 * M - 60), false, "0.45 0.48 0.52");
      y = H - 96;
    };
    novaPagina();
    for (const bl of rel.blocos || []) {
      const nCol = bl.colunas.length, util = W - 2 * M;
      // primeira coluna (nome) mais larga; as outras dividem o resto
      const larg = bl.colunas.map((c, i) => (i === 0 ? util * (nCol > 6 ? 0.24 : 1 / nCol) : 0));
      const resto = (util - larg[0]) / (nCol - 1 || 1);
      for (let i = 1; i < nCol; i++) larg[i] = nCol > 6 ? resto : util / nCol;
      if (nCol <= 6) larg[0] = util / nCol;
      if (y < 120) novaPagina();
      texto(M, y, 12, bl.titulo, true);
      y -= 20;
      const cabecalho = () => {
        ret(M, y - 5, util, 18, "0.9 0.92 0.95");
        let x = M + 4;
        bl.colunas.forEach((c, i) => { texto(x, y, 8.5, corta(c, 8.5, larg[i] - 6), true, "0.3 0.33 0.38"); x += larg[i]; });
        y -= 18;
      };
      cabecalho();
      bl.linhas.forEach((ln, k) => {
        if (y < 50) { novaPagina(); cabecalho(); }
        if (k % 2) ret(M, y - 5, util, 16, "0.97 0.975 0.985");
        let x = M + 4;
        ln.forEach((v, i) => { texto(x, y, 9, corta(v ?? "", 9, larg[i] - 6), i === 0); x += larg[i]; });
        y -= 16;
      });
      y -= 18;
    }
    paginas.push(ops);

    // monta o arquivo: catálogo, páginas, fontes e um fluxo de conteúdo por página
    const objs = [];
    const add = (partes) => { objs.push(partes); return objs.length; };
    const fonte1 = add(["<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"]);
    const fonte2 = add(["<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"]);
    const idPaginas = objs.length + paginas.length * 2 + 1; // fontes + (fluxo e página de cada página) + este
    const filhos = [];
    for (const p of paginas) {
      const corpo = [];
      for (const o of p) { if (typeof o === "string") corpo.push(...bytes(o + "\n")); else corpo.push(...o.b); }
      const fluxo = add([`<< /Length ${corpo.length} >>\nstream\n`, { b: corpo }, "\nendstream"]);
      filhos.push(add([`<< /Type /Page /Parent ${idPaginas} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${fonte1} 0 R /F2 ${fonte2} 0 R >> >> /Contents ${fluxo} 0 R >>`]));
    }
    add([`<< /Type /Pages /Kids [${filhos.map((f) => `${f} 0 R`).join(" ")}] /Count ${filhos.length} >>`]);
    // metadados usam outra codificação (PDFDocEncoding): o travessão vira hífen para não sair um caractere estranho
    const info = add([`<< /Title (`, { b: escapa(bytes(String(rel.titulo).replace(/[—–]/g, "-"))) }, `) /Producer (Entre Linhas) /Creator (Entre Linhas) >>`]);
    const catalogo = add([`<< /Type /Catalog /Pages ${idPaginas} 0 R >>`]);
    const saida = [...bytes("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")], pos = [];
    objs.forEach((partes, i) => {
      pos.push(saida.length);
      saida.push(...bytes(`${i + 1} 0 obj\n`));
      for (const p of partes) { if (typeof p === "string") saida.push(...bytes(p)); else saida.push(...p.b); }
      saida.push(...bytes("\nendobj\n"));
    });
    const xref = saida.length;
    saida.push(...bytes(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${pos.map((p) => `${String(p).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objs.length + 1} /Root ${catalogo} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`));
    const u8 = new Uint8Array(saida);
    return !soBytes && typeof Blob === "function" ? new Blob([u8], { type: "application/pdf" }) : u8;
  }
  const api = { relatorio, _bytes: bytes };
  if (typeof module === "object" && module.exports) module.exports = api;
  raiz.PDF_MINI = api;
})(typeof window !== "undefined" ? window : globalThis);
