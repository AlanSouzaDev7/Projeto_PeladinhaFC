/* © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins. */
/* ==========================================================================
   Entre Linhas no Instagram — modelos de post (1080x1350, 4:5) para carrossel ou imagem única.
   Linguagem de dados inspirada nos cartões de app de estatística (números grandes, barras de comparação, linhas
   de tabela com a cor do clube), sempre com a marca do Entre Linhas: quadrados do símbolo, índigo, creme e limão.
   Tipos: capa, texto, pilares, numeros, identidade, tabela, ranking, duelo, formacao, noticia, cta.
   ========================================================================== */
import { COR, clube, esc, destaque, simbolo, campo, posicoes, pagina, escudo, creditoEscudos } from "./marca.mjs";

export const W = 1080, H = 1350;

const CSS = `
.slide{position:relative;isolation:isolate;width:${W}px;height:${H}px;padding:76px 80px 0;overflow:hidden;
  background:radial-gradient(1200px 700px at 110% -10%, rgba(59,78,234,.28), transparent 60%), radial-gradient(900px 600px at -20% 120%, rgba(198,244,50,.07), transparent 60%), ${COR.fundo}}
.slide::after{content:"";position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(rgba(241,237,225,.05) 1.2px, transparent 1.2px);background-size:26px 26px;mask-image:linear-gradient(180deg,#000,transparent 70%)}
.topo{display:flex;align-items:center;gap:18px;position:relative;z-index:2}
.marca{font-family:"Saira Condensed";font-weight:800;font-size:30px;letter-spacing:4px;text-transform:uppercase}
.chip{margin-left:auto;padding:10px 20px;border-radius:999px;border:2px solid ${COR.linha};font-size:22px;color:${COR.texto2}}
.chip b{color:${COR.limao}}
.rotulo{margin-top:64px;font-size:26px;color:${COR.limao};display:flex;align-items:center;gap:14px}
.rotulo::before{content:"";width:14px;height:14px;border-radius:4px;background:${COR.limao}}
h1.man{margin-top:22px;font-size:118px}
h2.man{margin-top:20px;font-size:92px}
.sub{margin-top:30px;font-size:36px;line-height:1.35;color:${COR.texto2};max-width:880px}
.sub b{color:${COR.texto};font-weight:700}
.rodape{position:absolute;left:80px;right:80px;bottom:56px;display:flex;align-items:center;gap:16px;font-size:24px;color:${COR.texto3};z-index:2}
.creditos{position:absolute;left:80px;right:80px;bottom:104px;font-size:19px;color:${COR.texto3};z-index:2}
.pontos{display:flex;gap:8px}.pontos i{width:12px;height:12px;border-radius:4px;background:${COR.linha}}.pontos i.on{background:${COR.limao};width:34px}
.arraste{margin-left:auto;display:flex;align-items:center;gap:10px;color:${COR.texto2};font-family:"Saira Condensed";font-weight:700;letter-spacing:2px;text-transform:uppercase}
.arraste span{display:inline-block;width:46px;height:46px;border-radius:14px;background:${COR.indigo};color:${COR.creme};text-align:center;line-height:46px;font-size:28px}
.cartao{background:${COR.cartao};border:2px solid ${COR.linha};border-radius:28px}
.grade{display:grid;gap:22px;margin-top:48px}
.g2{grid-template-columns:1fr 1fr}
.stat{padding:34px 34px 30px}.stat .num{font-size:110px;line-height:.9;color:${COR.creme}}.stat .num small{font-size:54px;color:${COR.limao}}
.stat p{margin-top:12px;font-size:28px;line-height:1.3;color:${COR.texto2}}
.pilar{display:flex;gap:28px;align-items:flex-start;padding:30px 34px}.pilar .ic{flex:none;width:84px;height:84px;border-radius:22px;background:${COR.indigo};display:grid;place-items:center}
.pilar h3{font-family:"Saira Condensed";font-weight:800;font-size:40px;text-transform:uppercase;letter-spacing:1px}.pilar p{margin-top:6px;font-size:28px;line-height:1.35;color:${COR.texto2}}
.tab{margin-top:40px;overflow:hidden}.tab .cab,.tab .ln{display:grid;grid-template-columns:70px 1fr repeat(4,84px) 110px;align-items:center;padding:0 30px}
.tab .cab{height:58px;font-size:22px;color:${COR.texto3}}.tab .ln{height:74px;border-top:2px solid ${COR.linha};font-size:32px}
.tab .ln .p{font-family:"Big Shoulders Display";font-weight:800;font-size:44px;text-align:right}.tab .c{text-align:center;color:${COR.texto2}}
.tab .ln.dest{background:linear-gradient(90deg,rgba(198,244,50,.13),transparent)}
.time{display:flex;align-items:center;gap:18px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sig{width:54px;height:54px;border-radius:15px;display:grid;place-items:center;font-family:"Saira Condensed";font-weight:800;font-size:20px;letter-spacing:1px}
.pos{font-family:"Big Shoulders Display";font-weight:800;font-size:38px;color:${COR.texto3}}
.rk{display:flex;align-items:center;gap:26px;padding:11px 30px;border-top:2px solid ${COR.linha}}.rk:first-child{border-top:0}
.rk .nome{font-size:34px;font-weight:700}.rk .ex{font-size:24px;color:${COR.texto3}}.rk .val{margin-left:auto;font-family:"Big Shoulders Display";font-weight:800;font-size:62px;color:${COR.limao}}
.duelo .lados{display:flex;justify-content:space-between;align-items:center;padding:30px 34px}
.duelo .lado{display:flex;align-items:center;gap:20px;font-family:"Saira Condensed";font-weight:800;font-size:40px;text-transform:uppercase}
.barra{padding:20px 34px;border-top:2px solid ${COR.linha}}.barra .t{display:flex;justify-content:space-between;font-size:30px;font-weight:700}.barra .t span:nth-child(2){font-size:24px;color:${COR.texto2};font-weight:500;text-transform:uppercase;letter-spacing:2px}
.barra .b{display:flex;gap:8px;margin-top:12px;height:16px}.barra .b i{display:block;border-radius:8px}
.noticia{margin-top:44px;padding:44px}.noticia p{font-size:34px;line-height:1.45;color:${COR.texto}}.noticia .fonte{margin-top:28px;font-size:24px;color:${COR.texto3}}
.paleta{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-top:40px}.paleta div{height:220px;border-radius:24px;padding:20px;display:flex;flex-direction:column;justify-content:flex-end;font-family:"Saira Condensed";font-weight:700;font-size:24px;letter-spacing:1px}
.tipos{margin-top:26px;padding:30px 34px;display:flex;gap:40px;align-items:baseline}
`;

const sigla = (id, nome, tam = 54) => escudo(id, tam);
const icone = (nome) => ({
  aovivo: `<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="${COR.creme}" stroke-width="2.2"><circle cx="12" cy="12" r="3" fill="${COR.limao}" stroke="none"/><path d="M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7"/></svg>`,
  dados: `<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="${COR.creme}" stroke-width="2.2"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/><circle cx="16" cy="9" r="2" fill="${COR.limao}" stroke="none"/></svg>`,
  tatica: `<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="${COR.creme}" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 12h18"/><rect x="7" y="6" width="3" height="3" rx="1" fill="${COR.creme}"/><rect x="14" y="15" width="3" height="3" rx="1" fill="${COR.creme}"/><circle cx="15" cy="7.5" r="1.6" fill="${COR.limao}" stroke="none"/></svg>`,
  gratis: `<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="${COR.creme}" stroke-width="2.2"><path d="M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7S10 2 7 3s0 4 5 4zM12 7s2-5 5-4 0 4-5 4z"/></svg>`,
}[nome] || simbolo({ tam: 52, fundo: null }));

function moldura(s, i, n, cfg, miolo) {
  const ultimo = i === n - 1;
  return `<div class="slide">
    <div class="topo">${simbolo({ tam: 64, raio: 20 })}<span class="marca">Entre Linhas</span>${s.chip ? `<span class="chip">${s.chip}</span>` : ""}</div>
    ${miolo}
    <div class="rodape">${n > 1 ? `<div class="pontos">${Array.from({ length: n }, (_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div>` : ""}
      <span>${esc(cfg.site)}</span>${n > 1 && !ultimo ? `<span class="arraste">arrasta <span>›</span></span>` : ""}</div>
  </div>`;
}

const MODELOS = {
  capa: (s) => `<div style="position:absolute;right:-120px;top:250px;opacity:.95;transform:rotate(-8deg)">${simbolo({ tam: 620, raio: 120 })}</div>
    <div style="position:absolute;left:80px;right:80px;bottom:150px;z-index:2">
      ${s.rotulo ? `<div class="rot rotulo">${esc(s.rotulo)}</div>` : ""}
      <h1 class="man" style="font-size:${s.tam || 150}px">${destaque(s.titulo)}</h1>
      ${s.sub ? `<p class="sub">${s.sub}</p>` : ""}</div>`,
  texto: (s) => `${s.rotulo ? `<div class="rot rotulo">${esc(s.rotulo)}</div>` : ""}<h2 class="man">${destaque(s.titulo)}</h2>
    ${s.corpo ? `<p class="sub">${s.corpo}</p>` : ""}
    ${s.itens ? `<div class="grade">${s.itens.map((t) => `<div class="cartao pilar"><div class="ic" style="width:22px;height:22px;border-radius:7px;background:${COR.limao};margin-top:14px"></div><p style="margin:0;color:${COR.texto};font-size:32px">${t}</p></div>`).join("")}</div>` : ""}`,
  pilares: (s) => `<div class="rot rotulo">${esc(s.rotulo || "")}</div><h2 class="man">${destaque(s.titulo)}</h2>
    <div class="grade">${s.itens.map((p) => `<div class="cartao pilar"><div class="ic">${icone(p.icone)}</div><div><h3>${esc(p.t)}</h3><p>${p.d}</p></div></div>`).join("")}</div>`,
  numeros: (s) => `<div class="rot rotulo">${esc(s.rotulo || "")}</div><h2 class="man">${destaque(s.titulo)}</h2>${s.sub ? `<p class="sub" style="font-size:30px">${s.sub}</p>` : ""}
    <div class="grade g2">${s.itens.map((x) => `<div class="cartao stat"><div class="num">${esc(x.n)}${x.u ? `<small>${esc(x.u)}</small>` : ""}</div><p>${x.t}</p></div>`).join("")}</div>`,
  identidade: (s) => `<div class="rot rotulo">${esc(s.rotulo || "Identidade visual")}</div><h2 class="man" style="font-size:84px">${destaque(s.titulo)}</h2>
    <div class="cartao" style="margin-top:36px;padding:30px;display:flex;gap:34px;align-items:center"><div style="flex:none">${simbolo({ tam: 200 })}</div>
      <p style="font-size:30px;line-height:1.4;color:${COR.texto2}">${s.corpo}</p></div>
    <div class="paleta">${s.cores.map(([hex, nome, tinta]) => `<div style="background:${hex};color:${tinta || COR.fundo};border:2px solid ${COR.linha}">${esc(nome)}<br>${esc(hex)}</div>`).join("")}</div>
    <div class="cartao tipos"><span class="man" style="font-size:84px;text-transform:none">Aa</span><span style="font-size:28px;color:${COR.texto2}">${s.fontes}</span></div>`,
  tabela: (s) => `<div class="rot rotulo">${esc(s.rotulo || "")}</div><h2 class="man" style="font-size:84px">${destaque(s.titulo)}</h2>
    <div class="cartao tab"><div class="cab rot"><span>#</span><span>Clube</span><span class="c">J</span><span class="c">V</span><span class="c">E</span><span class="c">SG</span><span style="text-align:right">PTS</span></div>
    ${s.linhas.map((l) => `<div class="ln ${l.dest ? "dest" : ""}"><span class="pos">${l.pos}</span><span class="time">${sigla(l.id, l.nome, 48)}${esc(clube(l.id, l.nome).nome)}</span><span class="c">${l.j}</span><span class="c">${l.v}</span><span class="c">${l.e}</span><span class="c">${l.sg > 0 ? "+" : ""}${l.sg}</span><span class="p">${l.p}</span></div>`).join("")}</div>
    ${s.nota ? `<p class="sub" style="font-size:26px;margin-top:22px">${s.nota}</p>` : ""}`,
  ranking: (s) => `<div class="rot rotulo">${esc(s.rotulo || "")}</div><h2 class="man" style="font-size:84px">${destaque(s.titulo)}</h2>
    <div class="cartao" style="margin-top:40px">${s.itens.map((x, k) => `<div class="rk"><span class="pos">${k + 1}</span>${sigla(x.clube, x.clubeNome, 62)}<div><div class="nome">${esc(x.nome)}</div><div class="ex">${esc(x.extra || "")}</div></div><span class="val">${esc(x.valor)}</span></div>`).join("")}</div>
    ${s.nota ? `<p class="sub" style="font-size:26px;margin-top:22px">${s.nota}</p>` : ""}`,
  duelo: (s) => {
    const A = clube(s.a), B = clube(s.b);
    return `<div class="rot rotulo">${esc(s.rotulo || "")}</div><h2 class="man" style="font-size:84px">${destaque(s.titulo)}</h2>
    <div class="cartao duelo" style="margin-top:36px"><div class="lados"><span class="lado">${sigla(s.a)}${esc(A.nome)}</span><span class="rot" style="color:${COR.texto3};font-size:24px">vs</span><span class="lado">${esc(B.nome)}${sigla(s.b)}</span></div>
    ${s.stats.map((x) => { const a = Number(x.a), b = Number(x.b), tot = (x.menorMelhor ? 1 / a + 1 / b : a + b) || 1, pa = ((x.menorMelhor ? 1 / a : a) / tot) * 100; const ganhaA = x.menorMelhor ? a < b : a > b, ganhaB = x.menorMelhor ? b < a : b > a;
      return `<div class="barra"><div class="t"><span style="color:${ganhaA ? COR.limao : COR.texto}">${esc(x.fa ?? a)}</span><span>${esc(x.t)}</span><span style="color:${ganhaB ? COR.limao : COR.texto}">${esc(x.fb ?? b)}</span></div>
      <div class="b"><i style="width:${pa}%;background:${ganhaA ? A.c1 : COR.linha};outline:${ganhaA ? `2px solid ${COR.limao}` : "none"}"></i><i style="width:${100 - pa}%;background:${ganhaB ? B.c1 : COR.linha};outline:${ganhaB ? `2px solid ${COR.limao}` : "none"}"></i></div></div>`; }).join("")}</div>
    ${s.nota ? `<p class="sub" style="font-size:26px;margin-top:22px">${s.nota}</p>` : ""}`;
  },
  formacao: (s) => {
    const c = clube(s.clube), pts = posicoes(s.formacao), cw = 700, ch = 820;
    return `<div class="rot rotulo">${esc(s.rotulo || "")}</div><h2 class="man" style="font-size:84px">${destaque(s.titulo)}</h2>
    <div style="position:relative;margin:36px auto 0;width:${cw}px;height:${ch}px">${campo({ w: cw, h: ch, id: "f" })}
    ${pts.map((p) => `<span style="position:absolute;left:${p.x * cw - 30}px;top:${p.y * ch - 30}px;width:60px;height:60px;border-radius:18px;background:${p.gol ? COR.creme : c.c1};box-shadow:inset 0 -7px 0 ${p.gol ? "#cfc9b8" : c.c2},0 10px 24px rgba(0,0,0,.5)"></span>`).join("")}
    <span class="num" style="position:absolute;right:26px;top:22px;font-size:64px;color:${COR.limao}">${esc(s.formacao)}</span></div>
    ${s.nota ? `<p class="sub" style="font-size:28px;margin-top:22px">${s.nota}</p>` : ""}`;
  },
  noticia: (s) => `${s.clube ? `<div style="position:absolute;right:-60px;bottom:150px;opacity:.16;z-index:-1">${escudo(s.clube, 520)}</div>` : ""}<div class="rot rotulo">${esc(s.rotulo || "Notícia")}</div><h2 class="man" style="font-size:${s.tam || 88}px">${destaque(s.titulo)}</h2>
    <div class="cartao noticia"><p>${s.corpo}</p>${s.fonte ? `<div class="fonte">Fonte: ${esc(s.fonte)}</div>` : ""}</div>`,
  cta: (s) => `<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 90px;z-index:2">
    ${simbolo({ tam: 240, raio: 60 })}<h2 class="man" style="font-size:110px;margin-top:50px">${destaque(s.titulo)}</h2>${s.sub ? `<p class="sub" style="text-align:center">${s.sub}</p>` : ""}
    ${s.botao ? `<div style="margin-top:46px;padding:26px 46px;border-radius:22px;background:${COR.limao};color:${COR.fundo};font-family:'Saira Condensed';font-weight:800;font-size:38px;letter-spacing:2px;text-transform:uppercase">${esc(s.botao)}</div>` : ""}</div>`,
};

export function slideHTML(s, i, n, cfg) {
  const m = MODELOS[s.tipo];
  if (!m) throw new Error(`tipo de slide desconhecido: ${s.tipo}`);
  const miolo = m(s);
  const cred = [creditoEscudos(miolo), s.credito].filter(Boolean).join(" · ");
  return pagina({ w: W, h: H, css: CSS, corpo: moldura(s, i, n, cfg, miolo + (cred ? `<div class="creditos">${esc(cred)}</div>` : "")) });
}

/* foto de perfil: símbolo centralizado, com folga para o recorte redondo do Instagram */
export function perfilHTML() {
  return pagina({ w: 1080, h: 1080, css: `body{background:${COR.indigo};display:grid;place-items:center}`, corpo: simbolo({ tam: 860, fundo: COR.indigo, raio: 0 }) });
}
