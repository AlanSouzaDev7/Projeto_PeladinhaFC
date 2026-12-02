/* © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Autor: Alan Evangelista de Souza Martins. Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* ==========================================================================
   Entre Linhas — miniaturas vetoriais das taças de cada competição (window.TACAS)
   Redesenhadas em SVG a partir das taças reais, para ficarem nítidas do ícone de 22 px à abertura de 120 px, no site e
   no app, sem baixar imagem nenhuma. Metal com gradiente (prata e ouro) para parecer peça de verdade.
     · Série A: as duas "asas" de prata abertas para cima, a bola dourada e o arco dourado atrás, base com anel verde
     · Série B: lâmina dourada que se abre para cima, escudo escuro com a bola, base redonda
     · Série C: chama de prata fina e torcida, com a ponta dourada
     · Série D: torre de prata em ampulheta com o medalhão no alto e detalhe dourado embaixo
     · Libertadores: taça de prata com o jogador no alto, coluna de plaquetas e base de madeira
     · Sul-Americana: globo de prata com a faixa dourada, duas hastes com o medalhão, base preta
     · Copa do Brasil: taça larga de alças chatas, faixa dourada com verde, base em degraus
     · Paulistão: tulipa dourada com as fitas cruzadas na haste, base branca
     · Carioca: taça clássica de prata sobre base de madeira com plaqueta
     · Mineiro: taça larga de prata com a borda da tampa, base redonda
     · Gauchão: bojo fosco com a faixa dourada, moldura dourada até a haste, base preta
   Uso: TACAS.svg("serie-b", 44)  ·  TACAS.ids  (lista das taças desenhadas)
   ========================================================================== */
(() => {
  let n = 0; // cada desenho tem gradientes com id próprio: várias taças na mesma página não se misturam

  const defs = (u) => `<defs>
    <linearGradient id="${u}p" x1="0" x2="1"><stop offset="0" stop-color="#7c848e"/><stop offset=".28" stop-color="#eef1f4"/><stop offset=".5" stop-color="#ffffff"/><stop offset=".72" stop-color="#b9c0c8"/><stop offset="1" stop-color="#6c737c"/></linearGradient>
    <linearGradient id="${u}o" x1="0" x2="1"><stop offset="0" stop-color="#8a5a0c"/><stop offset=".3" stop-color="#f3c94f"/><stop offset=".5" stop-color="#fff0b0"/><stop offset=".72" stop-color="#d9a22c"/><stop offset="1" stop-color="#7a4f0a"/></linearGradient>
    <linearGradient id="${u}f" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f7f8fa"/><stop offset="1" stop-color="#c7ccd2"/></linearGradient>
    <radialGradient id="${u}b" cx=".38" cy=".32" r=".7"><stop offset="0" stop-color="#fff3c0"/><stop offset=".45" stop-color="#e8b23a"/><stop offset="1" stop-color="#8a5a0c"/></radialGradient>
  </defs>`;

  // gomos da bola (sobre um círculo de raio r em cx, cy)
  const gomos = (cx, cy, r, cor = "#7a4f0a") => {
    const k = r / 7;
    return `<path d="M${cx} ${cy - 2.6 * k}l${2.5 * k} ${1.8 * k}-${0.95 * k} ${2.9 * k}h-${3.1 * k}l-${0.95 * k}-${2.9 * k}z" fill="${cor}" opacity=".75"/><path d="M${cx} ${cy - 2.6 * k}V${cy - r}M${cx + 2.5 * k} ${cy - 0.8 * k}l${4.1 * k}-${1.3 * k}M${cx + 1.55 * k} ${cy + 2.1 * k}l${2.6 * k} ${3.4 * k}M${cx - 1.55 * k} ${cy + 2.1 * k}l-${2.6 * k} ${3.4 * k}M${cx - 2.5 * k} ${cy - 0.8 * k}l-${4.1 * k}-${1.3 * k}" stroke="${cor}" stroke-width="${0.7 * k}" opacity=".6" fill="none"/>`;
  };
  const brilho = (d) => `<path d="${d}" fill="#fff" opacity=".55"/>`; // reflexo vertical do metal

  const T = {
    brasileirao: (u) => `
      <rect x="21" y="50" width="22" height="10" rx="2" fill="url(#${u}p)"/><rect x="21" y="48.6" width="22" height="2.6" fill="#13a24a"/>
      <ellipse cx="32" cy="48.6" rx="11" ry="1.6" fill="url(#${u}p)"/>
      <path d="M32 15 41.5 42h-19z" fill="url(#${u}o)"/>
      <path d="M31 48.4C26.5 39 19 25 12.5 7.5L23.5 9C25.6 22 28.6 34 32 43.5z" fill="url(#${u}p)"/>
      <path d="M33 48.4C37.5 39 45 25 51.5 7.5L40.5 9C38.4 22 35.4 34 32 43.5z" fill="url(#${u}p)"/>
      ${brilho("M15.5 9.5 18 9.8C20 18 23.5 28 27 37 23 30 19 20 15.5 9.5z")}
      <circle cx="32" cy="35.5" r="7" fill="url(#${u}b)"/>${gomos(32, 35.5, 7)}`,
    "serie-b": (u) => `
      <path d="M17 5h30l-6.5 40h-17z" fill="url(#${u}o)"/>${brilho("M21 6.5h3.4l-4.6 33z")}
      <path d="M32 19 39.2 41H24.8z" fill="#1d1d20"/><circle cx="32" cy="35" r="5.4" fill="url(#${u}b)"/>${gomos(32, 35, 5.4)}
      <path d="M24 45h16l1.5 4h-19z" fill="url(#${u}o)"/><path d="M19.5 49h25c1.2 0 2 .9 2 2v6.2c0 1.6-1.3 2.8-2.8 2.8H20.3c-1.5 0-2.8-1.2-2.8-2.8V51c0-1.1.9-2 2-2z" fill="url(#${u}o)"/>
      <rect x="17.5" y="52.5" width="29" height="1.6" fill="#7a4f0a" opacity=".55"/>`,
    "serie-c": (u) => `
      <path d="M27 50C26 38 28.5 22 31 6.5c3.2-1 7.2.6 9 3.8C37.6 24 34.4 37 36 50z" fill="url(#${u}p)"/>
      ${brilho("M31.6 9.5c.9-.3 1.8-.3 2.6 0-1.6 12-3.4 26-3.4 38.5h-1.6c-.3-12 .9-25 2.4-38.5z")}
      <path d="M31 6.5c3.2-1 7.2.6 9 3.8-3 .9-6.2-.4-8.6-.6z" fill="url(#${u}o)"/>
      <rect x="25.5" y="47.5" width="12" height="3" rx="1" fill="url(#${u}o)"/>
      <path d="M22 51h20l1.6 8.6H20.4z" fill="url(#${u}p)"/><rect x="20" y="58" width="24" height="2.4" rx="1" fill="#4e555d"/>`,
    "serie-d": (u) => `
      <path d="M21.5 7c3-2.2 18-2.2 21 0-1.2 13-7.2 22-7.2 34 0 6 3.6 9.5 4.8 13.5H23.9c1.2-4 4.8-7.5 4.8-13.5 0-12-6-21-7.2-34z" fill="url(#${u}p)"/>
      ${brilho("M24.5 7.6c.9-.3 1.9-.4 2.8-.4 1 11 5 19 5 31h-1.8c-.4-11-4.6-19.5-6-30.6z")}
      <circle cx="32" cy="11.5" r="4.2" fill="url(#${u}o)"/><circle cx="32" cy="11.5" r="2.3" fill="#2a2d33"/>
      <ellipse cx="32" cy="46" rx="4.6" ry="2.2" fill="url(#${u}o)"/>
      <path d="M22 54.5h20l1.2 5.5H20.8z" fill="url(#${u}o)"/>`,
    libertadores: (u) => `
      <circle cx="32" cy="3.6" r="1.7" fill="url(#${u}p)"/><path d="M30.6 5.4h2.8l.8 4.4 1.8 2.6h-8l1.8-2.6z" fill="url(#${u}p)"/>
      <ellipse cx="32" cy="14" rx="11.5" ry="2.4" fill="url(#${u}p)"/>
      <path d="M20.5 14c0 7.6 5 12.4 11.5 12.4S43.5 21.6 43.5 14z" fill="url(#${u}p)"/>${brilho("M24 15.5h2.4c.3 4 1.6 7 3.8 9-3.4-1.4-5.8-4.6-6.2-9z")}
      <path d="M30.4 26.2h3.2l.6 5.4 3 2.6H26.8l3-2.6z" fill="url(#${u}p)"/>
      <rect x="19.5" y="34" width="25" height="19.5" rx="1.4" fill="url(#${u}p)"/>
      <g fill="#59616b" opacity=".75">${[37, 41.4, 45.8, 50.2].map((y) => [21.5, 26.3, 31.1, 35.9, 40.7].map((x) => `<rect x="${x}" y="${y}" width="3.4" height="2.4" rx=".4"/>`).join("")).join("")}</g>
      <rect x="17" y="53.5" width="30" height="6.5" rx="1.2" fill="#5b2f17"/><rect x="17" y="53.5" width="30" height="1.4" fill="#8a4a24"/>`,
    "sul-americana": (u) => `
      <circle cx="32" cy="19" r="13" fill="url(#${u}p)"/>${brilho("M24.5 11c2-2 4.6-3.2 7-3.4-3.6 2-6 6-6.6 10.6-1-2.6-1.2-5-.4-7.2z")}
      <path d="M18.6 17.8c4.4 1.6 22.4 1.6 26.8 0l.4 3.4c-4.6 1.8-23 1.8-27.6 0z" fill="url(#${u}o)"/>
      <path d="M25 30.5c-1 5 1 10 3.6 15.5M39 30.5c1 5-1 10-3.6 15.5" stroke="url(#${u}p)" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <circle cx="32" cy="38" r="3.8" fill="url(#${u}o)"/><circle cx="32" cy="38" r="2.4" fill="#1d1d20"/>
      <ellipse cx="32" cy="47" rx="10" ry="2" fill="#2d2d31"/><path d="M22 47h20v10.5c0 1.4-1.1 2.5-2.5 2.5h-15c-1.4 0-2.5-1.1-2.5-2.5z" fill="#1b1b1e"/>
      <rect x="22" y="49" width="20" height="1" fill="#3c3c42"/>`,
    "copa-do-brasil": (u) => `
      <path d="M16.5 12c-7.8-.6-10.4 6.6-6 12.6l4.6 2.4c-2-3.2-3-8.4 2.4-9.8zM47.5 12c7.8-.6 10.4 6.6 6 12.6l-4.6 2.4c2-3.2 3-8.4-2.4-9.8z" fill="url(#${u}p)"/>
      <ellipse cx="32" cy="11.8" rx="16" ry="2.4" fill="url(#${u}p)"/>
      <path d="M16 12h32c-.6 13.4-6.6 21.6-16 22.4C22.6 33.6 16.6 25.4 16 12z" fill="url(#${u}p)"/>
      <path d="M17.4 22.4h29.2l-.9 3.8H18.3z" fill="url(#${u}o)"/><path d="M18.3 26.2h27.4l-.4 1H18.7z" fill="#13a24a"/>
      ${brilho("M20.5 13.5H23c.3 6.5 2.4 12.5 6 17-5-2.4-8-8.6-8.5-17z")}
      <path d="M29 34.2h6l-.6 8h-4.8z" fill="url(#${u}p)"/>
      <rect x="22" y="42" width="20" height="5" rx="1.4" fill="url(#${u}p)"/><rect x="19" y="47" width="26" height="12.5" rx="2.2" fill="url(#${u}p)"/>
      <rect x="19" y="50" width="26" height="1.2" fill="#6c737c" opacity=".6"/>`,
    paulistao: (u) => `
      <path d="M19.5 6h25c0 12-4.8 20-10 24v13.5c0 2 3.4 3.8 5.6 5.5H23.9c2.2-1.7 5.6-3.5 5.6-5.5V30c-5.2-4-10-12-10-24z" fill="url(#${u}o)"/>
      ${brilho("M23 7.5h2.6c.4 8.6 3 15.6 6.6 20.4-5-3-8.6-10-9.2-20.4z")}
      <path d="M29.5 31c5 3 5 9 0 13M34.5 31c-5 3-5 9 0 13" stroke="#8a5a0c" stroke-width="1.3" fill="none" opacity=".8"/>
      <rect x="20.5" y="49" width="23" height="11" rx="1.6" fill="#f3f3f1"/><rect x="20.5" y="49" width="23" height="11" rx="1.6" fill="none" stroke="#c9c9c4" stroke-width=".8"/>
      <circle cx="27" cy="55" r="2.2" fill="#13814a"/><circle cx="37" cy="55" r="2.2" fill="#d6202f"/>`,
    carioca: (u) => `
      <path d="M20 9c-6 0-6.4 8.6.4 10.4M44 9c6 0 6.4 8.6-.4 10.4" stroke="url(#${u}p)" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <ellipse cx="32" cy="9" rx="12" ry="2" fill="url(#${u}p)"/>
      <path d="M20 9h24c0 11.4-5 18.4-12 18.6C25 27.4 20 20.4 20 9z" fill="url(#${u}p)"/>${brilho("M23.5 10.5H26c.3 6 2 10.8 4.8 14.4-4-1.8-6.8-7-7.3-14.4z")}
      <path d="M30.6 27.6h2.8l.4 6.6h-3.6z" fill="url(#${u}p)"/><ellipse cx="32" cy="35.4" rx="3.6" ry="2" fill="url(#${u}p)"/>
      <path d="M30.4 37h3.2l1.4 6.4 5 3H24l5-3z" fill="url(#${u}p)"/>
      <rect x="21" y="46.4" width="22" height="13.6" rx="1" fill="#6b3a1f"/><rect x="21" y="46.4" width="22" height="1.6" fill="#8d4f2b"/>
      <rect x="27" y="51.4" width="10" height="5" rx=".6" fill="url(#${u}o)"/>`,
    mineiro: (u) => `
      <rect x="16" y="9" width="32" height="5" rx="2.5" fill="url(#${u}p)"/>
      <path d="M17 14h30c-.8 12.4-6.6 19.4-15 19.6-8.4-.2-14.2-7.2-15-19.6z" fill="url(#${u}p)"/>${brilho("M21 15.5h2.6c.4 7 2.6 12.4 6.2 15.6-5-1.8-8.2-7.4-8.8-15.6z")}
      <path d="M29.6 33.6h4.8l-.6 4.4h-3.6z" fill="url(#${u}p)"/><ellipse cx="32" cy="39.6" rx="4.4" ry="2.2" fill="url(#${u}p)"/>
      <path d="M30 41.6h4l.8 6.4h-5.6z" fill="url(#${u}p)"/>
      <path d="M23.5 48h17l3 10.4c.2 1-.5 1.6-1.4 1.6H21.9c-.9 0-1.6-.6-1.4-1.6z" fill="url(#${u}p)"/><rect x="21.6" y="52" width="20.8" height="1.2" fill="#6c737c" opacity=".55"/>`,
    gauchao: (u) => `
      <path d="M22 8h20c0 11.4-4 18.4-10 18.6C26 26.4 22 19.4 22 8z" fill="url(#${u}f)"/>
      <g stroke="#ffffff" stroke-width=".5" opacity=".5">${[12, 15, 18, 21, 24].map((y) => `<path d="M${22.4 + (y - 8) * 0.25} ${y}H${41.6 - (y - 8) * 0.25}"/>`).join("")}</g>
      <rect x="21.4" y="8" width="21.2" height="3.6" rx="1" fill="url(#${u}o)"/>
      <path d="M21.6 11.6c-4 9.4.6 19.6 8.4 27.4M42.4 11.6c4 9.4-.6 19.6-8.4 27.4" stroke="url(#${u}o)" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M29.4 38.4h5.2l.8 8.6h-6.8z" fill="url(#${u}o)"/><ellipse cx="32" cy="47.4" rx="7" ry="2" fill="url(#${u}o)"/>
      <rect x="23" y="48.4" width="18" height="11" rx="2" fill="#19191c"/><rect x="23" y="50.4" width="18" height="1.4" fill="#13a24a"/>`,
  };
  // "Estaduais" (todos juntos): a taça do Mineiro em ouro, com a estrela do campeão
  T.estaduais = (u) => T.mineiro(u).replaceAll(`url(#${u}p)`, `url(#${u}o)`) + `<path d="m32 18.4 1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill="#7a4f0a" opacity=".8"/>`;
  T.estadual = T.estaduais;

  /* desenho da taça; opts.titulo vira o nome acessível (sem ele, a taça é decorativa) */
  function svg(id, tam = 44, opts = {}) {
    const f = T[id] || T.brasileirao, u = `tc${(n = (n + 1) % 1e6)}`;
    const nome = opts.titulo ? `role="img" aria-label="${String(opts.titulo).replace(/[<>&"]/g, "")}"` : 'aria-hidden="true"';
    return `<svg class="taca taca-${T[id] ? id : "brasileirao"}${opts.classe ? ` ${opts.classe}` : ""}" width="${tam}" height="${tam}" viewBox="0 0 64 64" ${nome}>${defs(u)}${f(u)}${opts.extra || ""}</svg>`;
  }
  window.TACAS = { svg, ids: Object.keys(T) };
})();
