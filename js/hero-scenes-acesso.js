/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura a965a85d61 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — cenas de abertura dos clubes da Série B e dos que sobem para a Série A (2027)
   Mesma linguagem das cenas da Série A (js/hero-scenes-clubes.js): céu em camadas, paralaxe, partículas e o mascote
   ou o símbolo do clube que viaja até formar o escudo. Cada clube tem a sua história, desenhada do zero em canvas:
   o Tigre do Vale no canavial, o Papo na serra das uvas, a Locomotiva da Fonte Luminosa, a Cobra Coral do Arruda...
   Ao fundo, a FOTO DA CIDADE de cada clube (Wikimedia Commons, licença livre, crédito na faixa), nas cores do clube
   (clube preto e branco ganha a cidade em preto e branco); o fundo desenhado fica de reserva enquanto a foto carrega.
   Depois da entrada, sobra o movimento de fundo em laço contínuo.
   ========================================================================== */
(() => {
  const K = window.HERO_SCENES?.kit;
  if (!K?.pecas) return;
  const { clamp, lerp, span, ease, rand } = K;
  const { sky, glow, starfield, stars, ridge, drawRidge, waves, shimmer, sun, bird, rooster, particles, raios, flare, nevoa, toCrest, reg, lionHead, caravel } = K.pecas;
  const TAU = Math.PI * 2;
  /* ---------- a foto da cidade de cada clube ----------
     Entra por cima do fundo desenhado da cena (a mesma camada das fotos da Série A: câmera se aproximando, a cidade
     "acendendo" com a luz da cena); os personagens e os efeitos continuam por cima. luz = a cor viva do clube. */
  const FOTOS_B = {
    "novorizontino": {"nome":"Rio Tietê em Novo Horizonte","w960":"img/livres/cenas/margem-do-gigante-rio-tiete-em-novo-horizonte-na-da3e112c.webp","autor":"MARCO AURÉLIO ESPARZ…","licenca":"CC BY-SA 3.0","pagina":"https://commons.wikimedia.org/wiki/File:Margem_do_gigante_Rio_Tiet%C3%AA_em_Novo_Horizonte,_na_SP-333_-_panoramio.jpg","luz":"#ffd200","sombra":"#1a1500","forca":0.3},
    "juventude": {"nome":"Caxias do Sul vista do Cristo","w960":"img/livres/cenas/vista-caxias-do-sul-a-partir-do-cristo2-dff49269.webp","autor":"Amanari","licenca":"CC BY-SA 4.0","pagina":"https://commons.wikimedia.org/wiki/File:Vista_Caxias_do_Sul,_a_partir_do_Cristo2.jpg","luz":"#00843d","sombra":"#021a0c","forca":0.36},
    "vila-nova": {"nome":"Goiânia à noite","w960":"img/livres/cenas/goiania2006-78efc392.webp","autor":"Guilherme Morais","licenca":"CC BY 2.0","pagina":"https://commons.wikimedia.org/wiki/File:Goi%C3%A2nia2006.jpg","luz":"#d2001f","sombra":"#2a0006","forca":0.34},
    "fortaleza": {"nome":"Praia do Mucuripe, Fortaleza","w960":"img/livres/cenas/praia-do-mucuripe-14419adb.webp","autor":"Rafael Ramos e David Andrade","licenca":"CC BY-SA 3.0","pagina":"https://commons.wikimedia.org/wiki/File:Praia_do_Mucuripe.jpg","luz":"#0b3c8c","sombra":"#050f26","forca":0.34},
    "criciuma": {"nome":"Criciúma","w960":"img/livres/cenas/criciuma-sc-brazil-panoramio-d1fa5355.webp","autor":"Josue Marinho","licenca":"CC BY 3.0","pagina":"https://commons.wikimedia.org/wiki/File:Crici%C3%BAma,_SC,_Brazil_-_panoramio.jpg","luz":"#f6c400","sombra":"#141000","forca":0.3},
    "atletico-go": {"nome":"Goiânia e o Zoológico","w960":"img/livres/cenas/goianiadozoo-d7fd1b39.webp","autor":"Dasneviano","licenca":"Public domain","pagina":"https://commons.wikimedia.org/wiki/File:Goianiadozoo.jpg","luz":"#c8102e","sombra":"#1c0206","forca":0.36},
    "crb": {"nome":"Orla de Maceió","w960":"img/livres/cenas/orla-de-maceio-2023-99691fb6.webp","autor":"PrimistaWiki","licenca":"CC BY 4.0","pagina":"https://commons.wikimedia.org/wiki/File:Orla_de_Macei%C3%B3_2023.jpg","luz":"#d2001f","sombra":"#2a0006","forca":0.32},
    "goias": {"nome":"Goiânia","w960":"img/livres/cenas/goiania-agosto-de-2019-bca9d021.webp","autor":"Boaventuravinicius","licenca":"CC BY-SA 3.0","pagina":"https://commons.wikimedia.org/wiki/File:Goi%C3%A2nia_Agosto_de_2019.jpg","luz":"#00843d","sombra":"#021a0c","forca":0.36},
    "sport": {"nome":"Avenida Boa Viagem, Recife","w960":"img/livres/cenas/recife-inicio-da-avenida-boa-viagem-f715888e.webp","autor":"Portal da Copa/ME","licenca":"CC BY 3.0 br","pagina":"https://commons.wikimedia.org/wiki/File:Recife_-_In%C3%ADcio_da_Avenida_Boa_Viagem.jpg","luz":"#d2001f","sombra":"#140203","forca":0.36},
    "operario-pr": {"nome":"Ponta Grossa","w960":"img/livres/cenas/ponta-grossa-brazil-5dfe17c3.webp","autor":"Jefo1234","licenca":"CC BY-SA 3.0","pagina":"https://commons.wikimedia.org/wiki/File:Ponta_Grossa,_Brazil.jpg","luz":"#8a8a8a","sombra":"#050505","forca":0.3,"mono":true},
    "sao-bernardo": {"nome":"São Bernardo do Campo do alto","w960":"img/livres/cenas/visao-panoramica-de-sao-bernardo-do-campo-8e1b6e54.webp","autor":"Jhlimones","licenca":"CC BY-SA 4.0","pagina":"https://commons.wikimedia.org/wiki/File:Vis%C3%A3o_Panor%C3%A2mica_de_S%C3%A3o_Bernardo_do_Campo.jpg","luz":"#ffd200","sombra":"#141000","forca":0.3},
    "botafogo-sp": {"nome":"Ribeirão Preto do alto","w960":"img/livres/cenas/ribeirao-preto-vista-da-zona-sul-ano-2026-026598a9.webp","autor":"And Ribeirão 1980","licenca":"CC0","pagina":"https://commons.wikimedia.org/wiki/File:Ribeir%C3%A3o_Preto_Vista_da_Zona_Sul_-_Ano_2026.jpg","luz":"#d2001f","sombra":"#140203","forca":0.34},
    "athletic": {"nome":"Centro histórico de São João del-Rei","w960":"img/livres/cenas/centro-historico-sao-joao-del-rei-thais-andressa-6ff1cc79.webp","autor":"Thais Andressa","licenca":"CC BY-SA 4.0","pagina":"https://commons.wikimedia.org/wiki/File:Centro_Hist%C3%B3rico_S%C3%A3o_Jo%C3%A3o_del-Rei-Thais_Andressa_-_2019-12-18.jpg","luz":"#9a9a9a","sombra":"#050505","forca":0.3,"mono":true},
    "cuiaba": {"nome":"Cuiabá","w960":"img/livres/cenas/cuiaba2-6d9fbf1a.webp","autor":"Mateus Hidalgo","licenca":"CC BY-SA 2.5 br","pagina":"https://commons.wikimedia.org/wiki/File:Cuiaba2.jpg","luz":"#f2c200","sombra":"#032012","forca":0.32},
    "nautico": {"nome":"Boa Viagem, Recife","w960":"img/livres/cenas/skyline-do-bairro-boa-viagem-recife-pernambuco-b-d1e57e34.webp","autor":"Lauro Moura","licenca":"CC BY-SA 2.0","pagina":"https://commons.wikimedia.org/wiki/File:Skyline_do_Bairro_Boa_Viagem_Recife_Pernambuco_Brasil.jpg","luz":"#d2001f","sombra":"#2a0006","forca":0.34},
    "ceara": {"nome":"Fortaleza vista do alto","w960":"img/livres/cenas/vista-de-fortaleza-2021-ffe9f9dc.webp","autor":"Esquilo","licenca":"CC BY-SA 3.0","pagina":"https://commons.wikimedia.org/wiki/File:Vista_de_Fortaleza,_2021.jpg","luz":"#7a7a7a","sombra":"#050505","forca":0.3,"mono":true},
    "maringa": {"nome":"Maringá","w960":"img/livres/cidades/maringa-dd6720.webp","autor":"Allice Hunter","licenca":"CC BY-SA 4.0","pagina":"https://commons.wikimedia.org/wiki/File:Montagem_Maring%C3%A1.jpg","luz":"#00843d","sombra":"#050505","forca":0.34},
    "santa-cruz": {"nome":"Zona Sul do Recife","w960":"img/livres/cenas/zona-sul-da-cidade-do-recife-pernambuco-brasil-b27c627c.webp","autor":"Luci Correia","licenca":"CC BY 2.0","pagina":"https://commons.wikimedia.org/wiki/File:Zona_Sul_da_Cidade_do_Recife,_Pernambuco,_Brasil.jpg","luz":"#d2001f","sombra":"#0b0b0b","forca":0.34},
    "ferroviaria": {"nome":"Araraquara ao entardecer","w960":"img/livres/cenas/araraquara-on-july-2016-02-6d7af705.webp","autor":"Sturm","licenca":"CC BY-SA 4.0","pagina":"https://commons.wikimedia.org/wiki/File:Araraquara_on_July_2016_02.jpg","luz":"#9c2236","sombra":"#1c0408","forca":0.36},
    "inter-limeira": {"nome":"Limeira","w960":"img/livres/cidades/limeira-7d28ec.webp","autor":"Nonotosko","licenca":"CC BY-SA 3.0","pagina":"https://commons.wikimedia.org/wiki/File:Mural_Limeira.png","luz":"#f39200","sombra":"#050505","forca":0.3,"mono":true},
  };
  if (K.cidade?.FOTOS) for (const [id, f] of Object.entries(FOTOS_B)) if (!K.cidade.FOTOS[id]) K.cidade.FOTOS[id] = { ar: 1.778, foco: [0.5, 0.5], cel: [0.5, 0.5, 1.2], ...f, w1920: f.w960 };

  /* ---------- personagens novos (silhuetas próprias) ---------- */
  // tigre correndo de lado: corpo, pernas em galope, cauda e listras
  function tigre(ctx, x, y, s, run, flip, corpo, listra) {
    ctx.save(); ctx.translate(x, y); ctx.scale(flip * s, s);
    const g = Math.sin(run), g2 = Math.sin(run + Math.PI);
    ctx.fillStyle = corpo;
    ctx.beginPath(); ctx.ellipse(0, 0, 34, 13, 0, 0, TAU); ctx.fill();               // corpo
    ctx.beginPath(); ctx.ellipse(36, -6, 12, 10, -0.2, 0, TAU); ctx.fill();         // cabeça
    ctx.beginPath(); ctx.moveTo(30, -14); ctx.lineTo(33, -22); ctx.lineTo(38, -15); ctx.moveTo(40, -15); ctx.lineTo(45, -21); ctx.lineTo(46, -12); ctx.fill(); // orelhas
    ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.strokeStyle = corpo;
    [[22, g], [14, g2], [-18, g2], [-26, g]].forEach(([px, k]) => { ctx.beginPath(); ctx.moveTo(px, 6); ctx.lineTo(px + k * 9, 24); ctx.stroke(); });
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-32, -4); ctx.quadraticCurveTo(-50, -12 + g * 5, -56, -26); ctx.stroke(); // cauda
    ctx.strokeStyle = listra; ctx.lineWidth = 3;
    for (let i = -24; i <= 24; i += 8) { ctx.beginPath(); ctx.moveTo(i, -12); ctx.lineTo(i + 3, -3); ctx.stroke(); }
    ctx.fillStyle = listra; ctx.beginPath(); ctx.arc(42, -8, 1.8, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // dragão de asas abertas
  function dragao(ctx, x, y, s, flap, cor, cor2) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const a = Math.sin(flap) * 0.5;
    ctx.fillStyle = cor2;
    for (const lado of [-1, 1]) { ctx.save(); ctx.scale(lado, 1); ctx.rotate(-a * lado * 0.2); ctx.beginPath(); ctx.moveTo(4, -2); ctx.quadraticCurveTo(30, -40 - a * 30, 62, -30 - a * 24); ctx.lineTo(50, -18); ctx.lineTo(56, -8); ctx.lineTo(40, -6); ctx.lineTo(44, 4); ctx.quadraticCurveTo(20, 2, 4, 6); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = cor;
    ctx.beginPath(); ctx.ellipse(0, 4, 10, 18, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-6, -10); ctx.quadraticCurveTo(0, -30, 10, -34); ctx.lineTo(18, -30); ctx.lineTo(8, -24); ctx.quadraticCurveTo(4, -16, 6, -8); ctx.fill(); // pescoço e cabeça
    ctx.beginPath(); ctx.moveTo(-4, 20); ctx.quadraticCurveTo(-10, 40, 6, 48); ctx.lineTo(0, 40); ctx.quadraticCurveTo(-2, 30, 4, 20); ctx.fill(); // cauda
    ctx.fillStyle = "#ffd200"; ctx.beginPath(); ctx.arc(11, -31, 1.6, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // fantasma (o Trem Fantasma de Vila Oficinas)
  function fantasma(ctx, x, y, s, t, a = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= a;
    ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.beginPath(); ctx.moveTo(-20, 24); ctx.lineTo(-20, -4); ctx.quadraticCurveTo(-20, -26, 0, -26); ctx.quadraticCurveTo(20, -26, 20, -4); ctx.lineTo(20, 24);
    for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(16 - i * 8, 18 + Math.sin(t * 6 + i) * 3, 12 - i * 8, 24);
    ctx.fill();
    ctx.fillStyle = "#111"; ctx.beginPath(); ctx.ellipse(-7, -6, 3.5, 5, 0, 0, TAU); ctx.ellipse(7, -6, 3.5, 5, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 6, 4, 3 + Math.sin(t * 4) * 1.2, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // locomotiva a vapor (de lado), com a fumaça
  function locomotiva(ctx, x, y, s, cor, t, farol = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = cor;
    ctx.fillRect(-60, -30, 40, 34); ctx.fillRect(-22, -20, 66, 24); ctx.fillRect(30, -34, 10, 14); // cabine, caldeira, chaminé
    ctx.beginPath(); ctx.moveTo(44, 4); ctx.lineTo(58, 4); ctx.lineTo(44, -10); ctx.fill();          // limpa-trilhos
    ctx.fillStyle = "#fff8d0"; ctx.fillRect(-54, -24, 12, 10);
    ctx.fillStyle = "#111";
    [-46, -14, 10, 34].forEach((wx, i) => { ctx.beginPath(); ctx.arc(wx, 8, i < 1 ? 10 : 8, 0, TAU); ctx.fill(); });
    ctx.strokeStyle = "#c9c9c9"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-14 + Math.cos(t * 8) * 6, 8 + Math.sin(t * 8) * 6); ctx.lineTo(34 + Math.cos(t * 8) * 6, 8 + Math.sin(t * 8) * 6); ctx.stroke();
    if (farol) { glow(ctx, 46, -12, 30, "rgba(255,240,180,A)", 0.7 * farol); ctx.fillStyle = "#fff6c8"; ctx.beginPath(); ctx.arc(46, -12, 4, 0, TAU); ctx.fill(); }
    for (let i = 0; i < 6; i++) { const k = ((t * 0.9 + i / 6) % 1); ctx.fillStyle = `rgba(235,235,235,${0.5 * (1 - k)})`; ctx.beginPath(); ctx.arc(35 - k * 90, -40 - k * 46 + Math.sin(i) * 6, 7 + k * 22, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  // peixe dourado saltando
  function dourado(ctx, x, y, s, rot, flip = 1) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(flip * s, s);
    const g = ctx.createLinearGradient(0, -14, 0, 14); g.addColorStop(0, "#ffe680"); g.addColorStop(0.5, "#f5b400"); g.addColorStop(1, "#c98a00");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(34, 0); ctx.quadraticCurveTo(12, -16, -18, -6); ctx.lineTo(-34, -16); ctx.lineTo(-28, 0); ctx.lineTo(-34, 16); ctx.lineTo(-18, 6); ctx.quadraticCurveTo(12, 16, 34, 0); ctx.fill();
    ctx.fillStyle = "#00843d"; ctx.beginPath(); ctx.moveTo(4, -10); ctx.quadraticCurveTo(-4, -22, -12, -8); ctx.fill();
    ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(24, -2, 2.2, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // cachorro (o Dogão), cabeça de frente
  function dogao(ctx, x, y, s, latido) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = "#111"; ctx.beginPath(); ctx.ellipse(-22, -4, 8, 18, 0.3, 0, TAU); ctx.ellipse(22, -4, 8, 18, -0.3, 0, TAU); ctx.fill(); // orelhas
    ctx.fillStyle = "#f4f4f4"; ctx.beginPath(); ctx.ellipse(0, 0, 20, 22, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#111"; ctx.beginPath(); ctx.ellipse(-8, -4, 5, 6, 0, 0, TAU); ctx.fill();               // mancha no olho
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-8, -4, 2, 0, TAU); ctx.fill();
    ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(8, -4, 2.6, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 8, 6, 4.5, 0, 0, TAU); ctx.fill();                                         // focinho
    ctx.fillStyle = "#c2185b"; if (latido > 0.1) { ctx.beginPath(); ctx.ellipse(0, 17 + latido * 4, 5, 4 + latido * 5, 0, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = "#00843d"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 4, 23, 0.55, Math.PI - 0.55); ctx.stroke();  // coleira verde
    ctx.restore();
  }
  // vela de jangada
  function jangada(ctx, x, y, s, rock, vela) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(rock) * 0.05); ctx.scale(s, s);
    ctx.fillStyle = "#3a2410"; ctx.fillRect(-30, 0, 60, 5);
    ctx.strokeStyle = "#3a2410"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-6, -58); ctx.stroke();
    ctx.fillStyle = vela; ctx.beginPath(); ctx.moveTo(-5, -56); ctx.quadraticCurveTo(22, -40, 26, -2); ctx.lineTo(-5, -2); ctx.fill();
    ctx.restore();
  }
  // cobra (corpo em S) com anéis vermelho, preto e branco: a Cobra Coral
  function cobraCoral(ctx, pts, larg) {
    const cores = ["#d2001f", "#111", "#fff", "#111"];
    for (let i = 0; i < pts.length - 1; i++) {
      ctx.strokeStyle = cores[Math.floor(i / 2) % 4]; ctx.lineWidth = larg * (0.55 + 0.45 * (i / pts.length)); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke();
    }
    const [hx, hy] = pts[pts.length - 1], [px, py] = pts[pts.length - 2], a = Math.atan2(hy - py, hx - px);
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(a); ctx.fillStyle = "#111"; ctx.beginPath(); ctx.ellipse(larg * 0.4, 0, larg * 0.9, larg * 0.62, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(larg * 0.7, -larg * 0.28, larg * 0.12, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#d2001f"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(larg * 1.25, 0); ctx.lineTo(larg * 1.7, -3); ctx.moveTo(larg * 1.25, 0); ctx.lineTo(larg * 1.7, 3); ctx.stroke();
    ctx.restore();
  }
  // céu com nuvens largas e lentas (laço contínuo)
  function nuvens(ctx, t, w, h, y, cor, n = 5, vel = 8) {
    ctx.fillStyle = cor;
    for (let i = 0; i < n; i++) { const x = ((i * w * 0.31 + t * vel * (0.6 + (i % 3) * 0.3)) % (w + 320)) - 160, yy = h * (y + (i % 3) * 0.05); ctx.beginPath(); ctx.ellipse(x, yy, 120 + (i % 2) * 60, 18, 0, 0, TAU); ctx.ellipse(x + 50, yy - 10, 70, 16, 0, 0, TAU); ctx.fill(); }
  }
  const fim = (t, a = 4.6, b = 5.1) => 1 - span(t, a, b);   // o personagem some quando o escudo aparece

  /* ======================================================================
     Novorizontino — o Tigre do Vale atravessa o canavial ao pôr do sol
     ====================================================================== */
  reg("novorizontino", {
    T: 4.6, ring: "255,220,60", halo: "rgba(255,210,0,A)",
    init: () => ({ cana: Array.from({ length: 70 }, (_, i) => ({ x: i / 70 + Math.random() * 0.01, h: 0.12 + Math.random() * 0.1, p: Math.random() * TAU })), p: particles(31, 60) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      fundo(() => {
        sky(ctx, w, h, [[0, "#1a0f00"], [0.5, "#7a4a00"], [0.8, "#e8a400"], [1, "#ffd200"]]);
        sun(ctx, w * 0.42, h * (0.72 - 0.05 * ease.out(span(t, 0, 4))), Math.min(w, h) * 0.09, "#fff2b0", "rgba(255,200,40,A)");
      });
      raios(ctx, w * 0.42, h * 0.7, w, h, "rgba(255,220,90,A)", 0.24 * span(t, 0.2, 2.5), t, 9);
      // canavial balançando ao vento (camadas: a de trás mais escura)
      for (const [camada, cor, base] of [[0.6, "#4a3000", 0.84], [1, "#1c1200", 0.94]]) {
        ctx.strokeStyle = cor; ctx.lineWidth = 2.2 * camada;
        for (const c of d.cana) { const x = (c.x * w * 1.1 - w * 0.05 + m.x * -10 * camada), top = h * (base - c.h * camada), sw = Math.sin(t * 1.4 + c.p) * 6 * camada; ctx.beginPath(); ctx.moveTo(x, h); ctx.quadraticCurveTo(x, top + 20, x + sw, top); ctx.stroke(); }
      }
      for (const p of d.p) { const yy = ((p.y * h - t * 14 * p.v) % h + h) % h; ctx.fillStyle = `rgba(255,220,120,${0.45 * (0.5 + 0.5 * Math.sin(t * 2 + p.p))})`; ctx.fillRect(p.x * w, yy, 1.6, 1.6); }
      // o tigre corre pelo canavial, salta e vira o escudo
      const corre = span(t, 0.3, 3.2), salto = ease.inOut(span(t, 3.1, 4.6));
      const tx = lerp(-w * 0.1, w * 0.55, corre), ty = h * 0.84 - Math.sin(corre * Math.PI * 6) * 4;
      const [x, y] = salto > 0 ? toCrest(salto, tx, ty, L, 0.6) : [tx, ty];
      ctx.globalAlpha = fim(t); tigre(ctx, x, y, lerp(1.6, 2.4, salto) * (L.cs / 260), t * 14, 1, "#f2b400", "#111"); ctx.globalAlpha = 1;
    },
  });

  /* ======================================================================
     Juventude — periquitos sobre os parreirais da Serra Gaúcha, na neblina de Caxias
     ====================================================================== */
  reg("juventude", {
    T: 4.6, ring: "220,255,220", halo: "rgba(80,220,120,A)",
    init: () => ({ far: ridge(41, 0.7, 0.18, 10), near: ridge(43, 0.82, 0.12, 14), bando: Array.from({ length: 9 }, (_, i) => ({ dx: (i % 3) * 26 - 26, dy: Math.floor(i / 3) * 18 - 18, p: i * 0.7 })) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const dia = ease.out(span(t, 0, 3));
      fundo(() => {
        sky(ctx, w, h, [[0, `rgb(${lerp(30, 120, dia)},${lerp(50, 170, dia)},${lerp(60, 200, dia)})`], [1, `rgb(${lerp(80, 230, dia)},${lerp(90, 240, dia)},${lerp(80, 220, dia)})`]]);
        drawRidge(ctx, d.far, w, h, "#3d6b4a", m.x * -8); drawRidge(ctx, d.near, w, h, "#24502f", m.x * -14);
        // fileiras de parreiras em perspectiva, com cachos roxos
        for (let r = 0; r < 7; r++) {
          const y = h * (0.84 + r * 0.025), esc = 0.5 + r * 0.12;
          ctx.strokeStyle = "#5a3b1c"; ctx.lineWidth = 1.2 * esc; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
          for (let x = (r % 2) * 18; x < w; x += 36 * esc) { ctx.fillStyle = "#2e7d32"; ctx.beginPath(); ctx.ellipse(x, y - 6 * esc, 12 * esc, 6 * esc, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#5b1f6b"; ctx.beginPath(); ctx.arc(x + 4 * esc, y - 1, 3 * esc, 0, TAU); ctx.fill(); }
        }
      });
      nevoa(ctx, t, w, h, 0.76, "rgba(235,245,240,A)", 0.4 * (1 - dia * 0.6));
      // o bando de periquitos sobe da parreira e voa em formação até o escudo
      const voo = ease.inOut(span(t, 0.6, 4.6)), cx0 = lerp(w * 0.08, L.cx, voo), cy0 = lerp(h * 0.8, L.cy, voo) - Math.sin(voo * Math.PI) * h * 0.25;
      ctx.globalAlpha = fim(t);
      d.bando.forEach((b, i) => { const junta = 1 - voo * 0.85; bird(ctx, cx0 + b.dx * junta * (L.cs / 200), cy0 + b.dy * junta * (L.cs / 200) + Math.sin(t * 3 + b.p) * 4, (0.75 + voo * 0.45) * (L.cs / 260), t * 9 + b.p, i % 3 ? "#00843d" : "#7ad36b"); });
      ctx.globalAlpha = 1;
    },
  });

  /* ======================================================================
     Vila Nova — três garras rasgam a tela de vermelho e o Tigrão colorado salta do meio delas
     ====================================================================== */
  reg("vila-nova", {
    T: 4.4, ring: "255,200,200", halo: "rgba(230,0,30,A)", veilA: 0.55,
    init: () => ({ p: particles(51, 90) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      fundo(() => {
        sky(ctx, w, h, [[0, "#140003"], [0.6, "#3d000a"], [1, "#6a0012"]]);
        // Goiânia: o traço art déco do centro (prédios escalonados) em silhueta
        ctx.fillStyle = "#24000a"; let x = -10 + m.x * -10;
        const r = rand(7);
        while (x < w + 20) { const bw = 30 + r() * 50, bh = h * (0.12 + r() * 0.2); ctx.fillRect(x, h - bh, bw, bh); ctx.fillRect(x + bw * 0.2, h - bh - 14, bw * 0.6, 14); ctx.fillRect(x + bw * 0.38, h - bh - 26, bw * 0.24, 12); x += bw + 6; }
      });
      for (const p of d.p) { const k = (t * 0.2 * p.v + p.y) % 1; ctx.fillStyle = `rgba(255,${60 + p.s * 60},60,${0.5 * (1 - k)})`; ctx.fillRect(p.x * w, h * (1 - k), 2, 2); }
      // as garras: três rasgos brancos com borda vermelha, um depois do outro
      for (let i = 0; i < 3; i++) {
        const k = ease.out(span(t, 0.3 + i * 0.18, 0.9 + i * 0.18)); if (!k) continue;
        const x0 = w * (0.18 + i * 0.12), y0 = h * 0.12, x1 = x0 + w * 0.22, y1 = h * 0.88;
        ctx.strokeStyle = "rgba(210,0,31,.9)"; ctx.lineWidth = 16; ctx.lineCap = "round"; ctx.globalAlpha = 1 - span(t, 3.2, 4.2);
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(lerp(x0, x1, k), lerp(y0, y1, k)); ctx.stroke();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 5; ctx.stroke(); ctx.globalAlpha = 1;
      }
      // o tigre (branco de listras vermelhas) salta de dentro dos rasgos até o escudo
      const k = ease.inOut(span(t, 1.6, 4.4)), [x, y] = toCrest(k, w * 0.3, h * 0.62, L, 0.5);
      ctx.globalAlpha = clamp(k * 4) * fim(t, 4.3, 4.8); tigre(ctx, x, y, lerp(1.4, 2.3, k) * (L.cs / 260), t * 12, 1, "#fff", "#d2001f"); ctx.globalAlpha = 1;
      glow(ctx, x, y, L.cs * 0.5, "rgba(255,40,60,A)", 0.3 * k);
    },
  });

  /* ======================================================================
     Fortaleza — jangadas tricolores no mar de Fortaleza; o Leão do Pici ruge e o rugido vira o escudo
     ====================================================================== */
  reg("fortaleza", {
    T: 4.8, ring: "255,255,255", halo: "rgba(40,90,220,A)",
    init: () => ({ velas: [["#d2232a", 0.12, 0.8], ["#0b3c8c", 0.32, 0.86], ["#fff", 0.55, 0.82]] }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const tarde = ease.out(span(t, 0, 3.5));
      fundo(() => {
        sky(ctx, w, h, [[0, "#0b2a6a"], [0.55, `rgb(${lerp(60, 210, tarde)},${lerp(80, 70, tarde)},${lerp(160, 70, tarde)})`], [1, "#ffb15a"]]);
        sun(ctx, w * 0.6, h * lerp(0.6, 0.72, tarde), Math.min(w, h) * 0.07, "#fff0c0", "rgba(255,150,80,A)");
        waves(ctx, t, w, h, 0.76, 5, "#0b3c8c", 0.9); waves(ctx, t, w, h, 0.85, 4, "#072659", 1.2, 0.016, 1); shimmer(ctx, t, w, h, 0.78, 0.98, "rgba(255,210,150,A)", 70);
      });
      d.velas.forEach(([cor, x0, y0], i) => jangada(ctx, ((x0 * w + t * 18 * (1 + i * 0.3)) % (w + 120)) - 60, h * y0 + Math.sin(t * 1.5 + i) * 3, 1.1 + i * 0.25, t * 1.6 + i, cor));
      // o leão aparece no horizonte, ruge (ondas do rugido em vermelho e azul) e voa até o escudo
      const surge = ease.out(span(t, 0.8, 2.2)), ruge = span(t, 2.2, 3.4), k = ease.inOut(span(t, 3.4, 4.8));
      const [x, y] = toCrest(k, w * 0.42, h * lerp(0.95, 0.5, surge), L, 0.3);
      if (ruge > 0 && ruge < 1) for (let i = 0; i < 4; i++) { const r = (ruge * 1.8 - i * 0.22); if (r > 0 && r < 1) { ctx.strokeStyle = i % 2 ? `rgba(11,60,140,${0.8 * (1 - r)})` : `rgba(210,35,42,${0.8 * (1 - r)})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, 40 + r * Math.max(w, h) * 0.35, 0, TAU); ctx.stroke(); } }
      ctx.globalAlpha = surge * fim(t, 4.7, 5.2); lionHead(ctx, x, y, lerp(1.4, 2.1, k) * (L.cs / 280), Math.sin(ruge * Math.PI), "#0b3c8c", "#d2232a"); ctx.globalAlpha = 1;
    },
  });

  /* ======================================================================
     Criciúma — a cidade do carvão: lanternas na mina, e o Tigre sai do túnel para a luz
     ====================================================================== */
  reg("criciuma", {
    T: 4.6, ring: "255,230,90", halo: "rgba(246,196,0,A)",
    init: () => ({ po: particles(61, 160) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      fundo(() => {
        sky(ctx, w, h, [[0, "#050505"], [1, "#1a1608"]]);
        // a boca da mina: arco de madeira e trilhos que somem no fundo
        const cx = w * 0.32 + m.x * -8, cy = h * 0.66;
        ctx.fillStyle = "#000"; ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.16, h * 0.26, 0, Math.PI, 0); ctx.lineTo(cx + w * 0.16, h); ctx.lineTo(cx - w * 0.16, h); ctx.fill();
        ctx.strokeStyle = "#6b4a1e"; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.17, h * 0.27, 0, Math.PI, 0); ctx.stroke();
        ctx.strokeStyle = "#555"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 20, cy); ctx.lineTo(cx - w * 0.2, h); ctx.moveTo(cx + 20, cy); ctx.lineTo(cx + w * 0.2, h); ctx.stroke();
      });
      // lanternas dos mineiros acendendo uma a uma, e o pó do carvão brilhando dourado na luz
      const luz = span(t, 0.2, 2.6);
      for (let i = 0; i < 5; i++) { const a = clamp(luz * 5 - i); if (a <= 0) continue; const lx = w * (0.16 + i * 0.07), ly = h * (0.5 + (i % 2) * 0.06); glow(ctx, lx, ly, 70, "rgba(255,220,120,A)", 0.5 * a); ctx.fillStyle = "#fff6c8"; ctx.beginPath(); ctx.arc(lx, ly, 3, 0, TAU); ctx.fill(); }
      for (const p of d.po) { const x = p.x * w + Math.sin(t * 0.5 + p.p) * 10, y = ((p.y * h + t * 6 * p.v) % h); ctx.fillStyle = `rgba(246,196,0,${0.55 * luz * (0.4 + 0.6 * Math.sin(t * 3 + p.p))})`; ctx.fillRect(x, y, 1.4, 1.4); }
      // o tigre sai do túnel em direção à luz e salta para o escudo
      const sai = ease.out(span(t, 1.4, 3.2)), k = ease.inOut(span(t, 3.2, 4.6));
      const [x, y] = toCrest(k, lerp(w * 0.32, w * 0.55, sai), h * 0.86, L, 0.55);
      ctx.globalAlpha = sai * fim(t); tigre(ctx, x, y, lerp(0.8, 2.3, Math.max(sai * 0.7, k)) * (L.cs / 260), t * 13, 1, "#f6c400", "#111"); ctx.globalAlpha = 1;
    },
  });

  /* ======================================================================
     Atlético-GO — o Dragão rubro-negro cruza o céu de Goiânia cuspindo fogo
     ====================================================================== */
  reg("atletico-go", {
    T: 4.6, ring: "255,170,120", halo: "rgba(230,40,30,A)",
    init: () => ({ brasa: particles(71, 140), stars: starfield(73, 90, 0.5) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      fundo(() => {
        sky(ctx, w, h, [[0, "#000"], [0.6, "#2a0606"], [1, "#5a0a0a"]]);
        stars(ctx, d.stars, t, w, h, 0.6);
        ctx.fillStyle = "#120202"; const r = rand(9); let x = -10; while (x < w) { const bw = 20 + r() * 40, bh = h * (0.08 + r() * 0.16); ctx.fillRect(x + m.x * -6, h - bh, bw, bh); x += bw + 4; }
      });
      // voo em arco; a cada passada, uma língua de fogo
      const k = ease.inOut(span(t, 0.2, 4.6)), fx = lerp(-w * 0.1, L.cx, k), fy = lerp(h * 0.25, L.cy, k) - Math.sin(k * Math.PI) * h * 0.18;
      const fogo = Math.max(0, Math.sin(t * 2.2)) * (1 - span(t, 3.8, 4.5));
      if (fogo > 0.05) { const g = ctx.createRadialGradient(fx + 50, fy - 30, 0, fx + 50, fy - 30, 140 * fogo); g.addColorStop(0, "rgba(255,240,170,.9)"); g.addColorStop(0.4, "rgba(255,120,20,.6)"); g.addColorStop(1, "rgba(200,16,46,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(fx + 20, fy - 30); ctx.arc(fx + 20, fy - 30, 160 * fogo, -0.5, 0.25); ctx.fill(); }
      for (const p of d.brasa) { const yy = ((p.y * h - t * 22 * p.v) % h + h) % h; ctx.fillStyle = `rgba(255,${100 + p.s * 80},30,${0.6 * (0.4 + 0.6 * Math.sin(t * 4 + p.p))})`; ctx.fillRect(p.x * w, yy, 2, 2); }
      ctx.globalAlpha = fim(t); dragao(ctx, fx, fy, lerp(1, 1.6, k) * (L.cs / 260), t * 6, "#111", "#c8102e"); ctx.globalAlpha = 1;
    },
  });

  /* ======================================================================
     CRB — o Galo de Campina canta num coqueiro da Pajuçara, sobre as piscinas naturais de Maceió
     ====================================================================== */
  reg("crb", {
    T: 4.6, ring: "255,255,255", halo: "rgba(255,60,60,A)", veil: "40,0,0", veilA: 0.5,
    init: () => ({ gulls: particles(81, 5) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      fundo(() => {
        sky(ctx, w, h, [[0, "#3a9be0"], [0.6, "#a8dcff"], [1, "#fff2d0"]]);
        waves(ctx, t, w, h, 0.72, 4, "#1fbfb8", 0.8); waves(ctx, t, w, h, 0.8, 4, "#0aa5a0", 1, 0.014, 1); waves(ctx, t, w, h, 0.9, 3, "#f3e2b0", 0.6, 0.01, 2);
        shimmer(ctx, t, w, h, 0.74, 0.88, "rgba(255,255,255,A)", 60);
      });
      d.gulls.forEach((g, i) => bird(ctx, ((g.x * w + t * 26) % (w + 60)) - 30, h * (0.12 + g.y * 0.2), 0.22, t * 5 + i, "rgba(30,50,80,.5)"));
      // coqueiro
      const bx = w * 0.18 + m.x * -6;
      ctx.strokeStyle = "#6b4a1e"; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(bx, h); ctx.quadraticCurveTo(bx + 30, h * 0.6, bx + 56, h * 0.36); ctx.stroke();
      for (let i = 0; i < 7; i++) { const a = -Math.PI + i * 0.5 + Math.sin(t + i) * 0.06; ctx.strokeStyle = "#1f6b2a"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(bx + 56, h * 0.36); ctx.quadraticCurveTo(bx + 56 + Math.cos(a) * 50, h * 0.36 + Math.sin(a) * 30 - 10, bx + 56 + Math.cos(a) * 90, h * 0.36 + Math.sin(a) * 20 + 30); ctx.stroke(); }
      // o galo de campina (cabeça vermelha) canta e voa até o escudo
      const canta = span(t, 1, 2.4), k = ease.inOut(span(t, 2.6, 4.6)), [x, y] = toCrest(k, bx + 60, h * 0.34, L, 0.4);
      if (canta > 0 && canta < 1) for (let i = 0; i < 3; i++) { const r = canta * 1.6 - i * 0.25; if (r > 0 && r < 1) { ctx.strokeStyle = `rgba(210,0,31,${0.8 * (1 - r)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + 14, y - 6, 12 + r * 60, -0.7, 0.4); ctx.stroke(); } }
      ctx.globalAlpha = fim(t);
      if (k > 0.02) bird(ctx, x, y, lerp(0.6, 1.4, k) * (L.cs / 260), t * 10, "#2b2b2b"); else rooster(ctx, x, y, 0.55 * (L.cs / 260), Math.sin(canta * Math.PI), t, "#2b2b2b", "rgba(255,255,255,.8)");
      ctx.fillStyle = "#d2001f"; ctx.beginPath(); ctx.arc(x + 10 * (L.cs / 260), y - 10 * (L.cs / 260), 6 * lerp(0.6, 1.4, k) * (L.cs / 260), 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    },
  });

  /* ======================================================================
     Goiás — o Esmeraldino: cristais de esmeralda nascem da Serra Dourada e se juntam no escudo
     ====================================================================== */
  reg("goias", {
    T: 4.6, ring: "200,255,220", halo: "rgba(0,200,110,A)",
    init: () => ({ serra: ridge(91, 0.78, 0.14, 12), cristais: Array.from({ length: 14 }, (_, i) => ({ x: 0.08 + (i % 7) * 0.13, y: 0.7 + Math.floor(i / 7) * 0.12, s: 0.6 + (i % 3) * 0.3, p: i * 0.6 })) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      fundo(() => {
        sky(ctx, w, h, [[0, "#021a0e"], [0.6, "#0a4a2a"], [1, "#d8b44a"]]);
        drawRidge(ctx, d.serra, w, h, "#06301a", m.x * -10);
      });
      raios(ctx, w * 0.5, h * 0.7, w, h, "rgba(120,255,170,A)", 0.16 * span(t, 0.5, 3), t, 10);
      // cada cristal: losango facetado que cresce, gira de leve e voa para o escudo
      const junta = ease.inOut(span(t, 2.4, 4.6));
      d.cristais.forEach((c) => {
        const nasce = ease.out(span(t, 0.2 + c.p * 0.12, 1.2 + c.p * 0.12)); if (!nasce) return;
        const x0 = c.x * w, y0 = c.y * h, [x, y] = toCrest(junta, x0, y0, L, 0.3), s = c.s * nasce * lerp(18, 6, junta) * (L.cs / 260);
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t + c.p) * 0.15); ctx.globalAlpha = fim(t);
        ctx.fillStyle = "#00843d"; ctx.beginPath(); ctx.moveTo(0, -s * 1.6); ctx.lineTo(s, -s * 0.4); ctx.lineTo(s * 0.6, s * 1.2); ctx.lineTo(-s * 0.6, s * 1.2); ctx.lineTo(-s, -s * 0.4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(160,255,200,.75)"; ctx.beginPath(); ctx.moveTo(0, -s * 1.6); ctx.lineTo(s * 0.35, -s * 0.4); ctx.lineTo(0, s * 1.2); ctx.lineTo(-s * 0.35, -s * 0.4); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-s, -s * 0.4); ctx.lineTo(s, -s * 0.4); ctx.stroke();
        ctx.restore();
      });
      ctx.globalAlpha = 1;
      glow(ctx, L.cx, L.cy, L.cs * 0.7, "rgba(0,220,120,A)", 0.35 * junta);
    },
  });

  /* ======================================================================
     Sport — o Leão da Ilha: as pontes do Recife sobre o Capibaribe e o leão dourado em listras rubro-negras
     ====================================================================== */
  reg("sport", {
    T: 4.8, ring: "255,230,150", halo: "rgba(217,177,74,A)",
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      fundo(() => {
        sky(ctx, w, h, [[0, "#120000"], [0.55, "#4a0008"], [1, "#a8001a"]]);
        // o rio com as pontes em arco (Recife, a Veneza brasileira)
        waves(ctx, t, w, h, 0.8, 3, "#1a0003", 0.6);
        ctx.strokeStyle = "#2a0006"; ctx.lineWidth = 8;
        for (let i = 0; i < 3; i++) { const x0 = w * (0.05 + i * 0.32) + m.x * -8; ctx.beginPath(); ctx.moveTo(x0, h * 0.8); ctx.quadraticCurveTo(x0 + w * 0.14, h * 0.66, x0 + w * 0.28, h * 0.8); ctx.stroke(); ctx.fillStyle = "#2a0006"; ctx.fillRect(x0, h * 0.72, w * 0.28, 6); }
        shimmer(ctx, t, w, h, 0.82, 0.98, "rgba(255,180,120,A)", 50);
      });
      // listras rubro-negras horizontais varrem a tela
      const ab = ease.inOut(span(t, 0, 1.6));
      if (ab < 1) for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? "#d2001f" : "#111"; ctx.fillRect((i % 2 ? 1 : -1) * ab * w * 1.1, (i / 8) * h, w, h / 8 + 1); }
      // o leão dourado surge e ruge
      const surge = ease.out(span(t, 1.2, 2.6)), ruge = span(t, 2.4, 3.4), k = ease.inOut(span(t, 3.4, 4.8)), [x, y] = toCrest(k, w * 0.4, h * 0.5, L, 0.25);
      glow(ctx, x, y, L.cs * 0.8, "rgba(217,177,74,A)", 0.4 * surge);
      ctx.globalAlpha = surge * fim(t, 4.7, 5.2); lionHead(ctx, x, y, lerp(1.6, 2.1, k) * (L.cs / 280), Math.sin(ruge * Math.PI), "#d9b14a", "#e8c76a"); ctx.globalAlpha = 1;
    },
  });

  /* ======================================================================
     Operário-PR — o Trem Fantasma: neblina sobre os arenitos de Vila Velha e o trem dos ferroviários passando
     ====================================================================== */
  reg("operario-pr", {
    T: 4.8, ring: "255,255,255", halo: "rgba(220,220,220,A)",
    init: () => ({ stars: starfield(101, 100, 0.45) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      fundo(() => {
        sky(ctx, w, h, [[0, "#000"], [0.7, "#1c1c1c"], [1, "#3a3a3a"]]);
        stars(ctx, d.stars, t, w, h, 0.5);
        // as taças de arenito de Vila Velha (Ponta Grossa), em silhueta
        ctx.fillStyle = "#0d0d0d";
        [[0.12, 0.2], [0.3, 0.26], [0.78, 0.22], [0.9, 0.17]].forEach(([x, hh]) => { const cx = x * w + m.x * -10, top = h * (0.84 - hh); ctx.beginPath(); ctx.moveTo(cx - 14, h * 0.84); ctx.quadraticCurveTo(cx - 8, top + 30, cx - 36, top); ctx.lineTo(cx + 36, top); ctx.quadraticCurveTo(cx + 8, top + 30, cx + 14, h * 0.84); ctx.fill(); });
        ctx.fillStyle = "#151515"; ctx.fillRect(0, h * 0.84, w, h * 0.16);
        ctx.strokeStyle = "#555"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, h * 0.86); ctx.lineTo(w, h * 0.86); ctx.moveTo(0, h * 0.9); ctx.lineTo(w, h * 0.9); ctx.stroke();
      });
      nevoa(ctx, t, w, h, 0.8, "rgba(220,220,220,A)", 0.35);
      // o trem atravessa a tela com o farol aceso
      const tr = span(t, 0, 3.4), tx = lerp(-w * 0.2, w * 1.2, tr);
      if (tr < 1) locomotiva(ctx, tx, h * 0.82, 1.1, "#1e1e1e", t, 1);
      // da fumaça sai o fantasma, que flutua até o escudo
      const sai = ease.out(span(t, 1.6, 2.8)), k = ease.inOut(span(t, 3, 4.8)), [x, y] = toCrest(k, w * 0.45, h * 0.5 - Math.sin(t * 2) * 8, L, 0.3);
      ctx.globalAlpha = fim(t, 4.7, 5.2); fantasma(ctx, x, y, lerp(1.2, 2, k) * (L.cs / 260), t, sai); ctx.globalAlpha = 1;
    },
  });

  /* ======================================================================
     São Bernardo — o Tigre do ABC: a linha de montagem acende, faíscas de solda e o tigre em listras de alerta
     ====================================================================== */
  reg("sao-bernardo", {
    T: 4.6, ring: "255,230,80", halo: "rgba(255,210,0,A)",
    init: () => ({ fagulha: Array.from({ length: 80 }, () => ({ a: Math.random() * TAU, v: 60 + Math.random() * 160, p: Math.random() })) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      fundo(() => {
        sky(ctx, w, h, [[0, "#0b0b0b"], [1, "#2a2410"]]);
        // galpões com telhado em serra (o ABC das fábricas)
        ctx.fillStyle = "#151309";
        for (let x = -20; x < w; x += 70) { ctx.beginPath(); ctx.moveTo(x + m.x * -6, h * 0.7); ctx.lineTo(x + 50 + m.x * -6, h * 0.6); ctx.lineTo(x + 50 + m.x * -6, h * 0.7); ctx.fill(); }
        ctx.fillRect(0, h * 0.7, w, h * 0.3);
      });
      // faixa de alerta amarela e preta correndo na esteira
      const off = (t * 60) % 40;
      ctx.save(); ctx.beginPath(); ctx.rect(0, h * 0.86, w, h * 0.05); ctx.clip(); ctx.fillStyle = "#ffd200"; ctx.fillRect(0, h * 0.86, w, h * 0.05);
      ctx.fillStyle = "#111"; for (let x = -40 + off; x < w + 40; x += 40) { ctx.beginPath(); ctx.moveTo(x, h * 0.91); ctx.lineTo(x + 20, h * 0.86); ctx.lineTo(x + 34, h * 0.86); ctx.lineTo(x + 14, h * 0.91); ctx.fill(); }
      ctx.restore();
      // solda: faíscas em leque, que acendem a cena
      const sx = w * 0.3, sy = h * 0.82, sol = Math.max(0, Math.sin(t * 5)) * (1 - span(t, 3, 3.8));
      glow(ctx, sx, sy, 90, "rgba(255,240,180,A)", 0.6 * sol);
      for (const f of d.fagulha) { const k = (t * 1.4 + f.p) % 1, x = sx + Math.cos(f.a) * f.v * k, y = sy + Math.sin(f.a) * f.v * k * 0.6 + k * k * 120; ctx.fillStyle = `rgba(255,${200 + k * 50},120,${sol * (1 - k)})`; ctx.fillRect(x, y, 2, 2); }
      // o tigre anda pela esteira e salta para o escudo
      const anda = span(t, 0.5, 3.2), k = ease.inOut(span(t, 3.2, 4.6)), [x, y] = toCrest(k, lerp(w * 0.05, w * 0.55, anda), h * 0.84, L, 0.6);
      ctx.globalAlpha = fim(t); tigre(ctx, x, y, lerp(1.6, 2.3, k) * (L.cs / 260), t * 10, 1, "#ffd200", "#111"); ctx.globalAlpha = 1;
    },
  });

  /* ======================================================================
     Botafogo-SP — a Pantera da Mogiana: noite no cafezal de Ribeirão Preto; dois olhos verdes e o salto
     ====================================================================== */
  reg("botafogo-sp", {
    T: 4.6, ring: "255,210,210", halo: "rgba(210,0,31,A)",
    init: () => ({ stars: starfield(111, 140, 0.55), cafe: Array.from({ length: 9 }, (_, i) => i) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      fundo(() => {
        sky(ctx, w, h, [[0, "#04060c"], [0.7, "#141a2a"], [1, "#2a1010"]]);
        stars(ctx, d.stars, t, w, h, 0.7);
        ctx.fillStyle = "#e9e9e9"; ctx.beginPath(); ctx.arc(w * 0.78, h * 0.2, Math.min(w, h) * 0.05, 0, TAU); ctx.fill();
        // fileiras do cafezal nas colinas
        d.cafe.forEach((i) => { const y = h * (0.66 + i * 0.04); ctx.fillStyle = i % 2 ? "#0b1a10" : "#0f2416"; for (let x = (i % 2) * 20 + m.x * -i; x < w + 30; x += 40) { ctx.beginPath(); ctx.ellipse(x, y, 22, 10 + i, 0, Math.PI, 0); ctx.fill(); } });
      });
      // dois olhos verdes piscando no meio do cafezal
      const olhos = span(t, 0.6, 1.2) * (1 - span(t, 2.4, 2.6)), pisca = Math.abs(Math.sin(t * 2.2)) > 0.08 ? 1 : 0.1;
      if (olhos > 0) for (const dx of [-12, 12]) { glow(ctx, w * 0.4 + dx, h * 0.72, 18, "rgba(124,240,106,A)", 0.8 * olhos); ctx.fillStyle = `rgba(160,255,140,${olhos})`; ctx.beginPath(); ctx.ellipse(w * 0.4 + dx, h * 0.72, 5, 3 * pisca, 0, 0, TAU); ctx.fill(); }
      // o salto da pantera (silhueta preta de borda vermelha) até o escudo
      const k = ease.inOut(span(t, 2.4, 4.6)), [x, y] = toCrest(k, w * 0.4, h * 0.72, L, 0.7);
      ctx.globalAlpha = clamp(k * 5) * fim(t);
      ctx.save(); ctx.shadowColor = "#d2001f"; ctx.shadowBlur = 8; tigre(ctx, x, y, lerp(1.6, 2.3, k) * (L.cs / 260), t * 12, 1, "#0a0a0a", "#0a0a0a"); ctx.restore();
      ctx.globalAlpha = 1;
    },
  });

  /* ======================================================================
     Athletic — o Esquadrão de Aço em São João del-Rei: os sinos das igrejas barrocas tocam e o escudo de aço se forja
     ====================================================================== */
  reg("athletic", {
    T: 4.8, ring: "255,255,255", halo: "rgba(230,230,230,A)",
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const dia = ease.out(span(t, 0, 3));
      fundo(() => {
        sky(ctx, w, h, [[0, "#0a0a0a"], [0.7, `rgb(${lerp(30, 120, dia)},${lerp(30, 110, dia)},${lerp(34, 100, dia)})`], [1, `rgb(${lerp(50, 230, dia)},${lerp(50, 200, dia)},${lerp(54, 160, dia)})`]]);
        // a igreja barroca de duas torres (o casario colonial de São João del-Rei)
        const cx = w * 0.36 + m.x * -8, base = h * 0.86;
        ctx.fillStyle = "#101010";
        ctx.fillRect(cx - 70, base - 110, 140, 110); ctx.fillRect(cx - 90, base - 170, 36, 170); ctx.fillRect(cx + 54, base - 170, 36, 170);
        ctx.beginPath(); ctx.moveTo(cx - 70, base - 110); ctx.quadraticCurveTo(cx, base - 170, cx + 70, base - 110); ctx.fill();
        [[cx - 72, base - 170], [cx + 72, base - 170]].forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(x - 18, y); ctx.quadraticCurveTo(x, y - 40, x + 18, y); ctx.fill(); ctx.fillRect(x - 1.5, y - 54, 3, 18); ctx.fillRect(x - 7, y - 47, 14, 3); });
        ctx.fillRect(0, base, w, h - base);
      });
      // os sinos balançam nas torres e o som se espalha em anéis
      const toca = span(t, 0.4, 3.2), cx = w * 0.36 + m.x * -8, base = h * 0.86;
      [cx - 72, cx + 72].forEach((x, i) => {
        const a = Math.sin(t * 5 + i) * 0.5 * (1 - span(t, 3.2, 3.8)); ctx.save(); ctx.translate(x, base - 150); ctx.rotate(a); ctx.fillStyle = "#c9a54a"; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(-8, 16, -12, 18); ctx.lineTo(12, 18); ctx.quadraticCurveTo(8, 16, 8, 0); ctx.fill(); ctx.restore();
        for (let j = 0; j < 3; j++) { const r = ((t * 0.9 + j / 3 + i * 0.15) % 1); ctx.strokeStyle = `rgba(255,255,255,${0.4 * toca * (1 - r)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, base - 140, 20 + r * 160, 0, TAU); ctx.stroke(); }
      });
      // o escudo de aço sobe do campanário com faíscas da forja
      const k = ease.inOut(span(t, 2.6, 4.8)), [x, y] = toCrest(k, cx, base - 200, L, 0.2), s = lerp(20, L.cs * 0.42, k);
      ctx.globalAlpha = clamp(span(t, 2.2, 2.8)) * fim(t, 4.7, 5.2);
      const g = ctx.createLinearGradient(x - s, y - s, x + s, y + s); g.addColorStop(0, "#f0f0f0"); g.addColorStop(0.5, "#8a8a8a"); g.addColorStop(1, "#e0e0e0");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.85, y - s * 0.66); ctx.lineTo(x + s * 0.85, y + s * 0.1); ctx.quadraticCurveTo(x + s * 0.8, y + s * 0.7, x, y + s); ctx.quadraticCurveTo(x - s * 0.8, y + s * 0.7, x - s * 0.85, y + s * 0.1); ctx.lineTo(x - s * 0.85, y - s * 0.66); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#111"; ctx.lineWidth = Math.max(2, s * 0.12); ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); ctx.stroke();
      ctx.globalAlpha = 1;
    },
  });

  /* ======================================================================
     Cuiabá — o Dourado salta do rio no Pantanal, entre aguapés e garças
     ====================================================================== */
  reg("cuiaba", {
    T: 4.6, ring: "255,240,150", halo: "rgba(255,210,0,A)",
    init: () => ({ garcas: particles(121, 4), aguape: Array.from({ length: 14 }, (_, i) => ({ x: i / 14, p: i })) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      fundo(() => {
        sky(ctx, w, h, [[0, "#f2a33a"], [0.5, "#ffcf6b"], [1, "#fff1c4"]]);
        sun(ctx, w * 0.5, h * 0.58, Math.min(w, h) * 0.08, "#fff6d6", "rgba(255,190,60,A)");
        ctx.fillStyle = "#1f4d22"; for (let x = -10; x < w; x += 26) { ctx.beginPath(); ctx.ellipse(x + m.x * -8, h * 0.66, 22, 30 + Math.sin(x) * 10, 0, Math.PI, 0); ctx.fill(); }  // mata ciliar
        waves(ctx, t, w, h, 0.7, 3, "#2a5a5a", 0.6); waves(ctx, t, w, h, 0.8, 3, "#1a4040", 0.9, 0.014, 1);
        shimmer(ctx, t, w, h, 0.72, 0.98, "rgba(255,230,160,A)", 60);
      });
      d.aguape.forEach((a) => { const x = ((a.x * w + t * 8) % (w + 40)) - 20; ctx.fillStyle = "#2e8b3a"; ctx.beginPath(); ctx.ellipse(x, h * 0.86 + Math.sin(t + a.p) * 2, 12, 4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#b388ff"; ctx.beginPath(); ctx.arc(x, h * 0.85, 2.4, 0, TAU); ctx.fill(); });
      d.garcas.forEach((g, i) => bird(ctx, ((g.x * w + t * 20) % (w + 60)) - 30, h * (0.18 + g.y * 0.2), 0.3, t * 3 + i, "rgba(255,255,255,.9)"));
      // o salto: arco para fora d'água, respingo, e o voo dourado até o escudo
      const s1 = span(t, 0.8, 2.4), k = ease.inOut(span(t, 2.6, 4.6));
      const px = lerp(w * 0.2, w * 0.5, s1), py = h * 0.78 - Math.sin(s1 * Math.PI) * h * 0.3;
      if (s1 > 0 && s1 < 0.12) for (let i = 0; i < 10; i++) { ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.beginPath(); ctx.arc(w * 0.2 + Math.cos(i) * 30 * s1 * 8, h * 0.78 - Math.abs(Math.sin(i * 1.7)) * 40 * s1 * 8, 2.5, 0, TAU); ctx.fill(); }
      const [x, y] = k > 0 ? toCrest(k, px, py, L, 0.2) : [px, py], rot = k > 0 ? 0 : Math.cos(s1 * Math.PI) * -0.9;
      ctx.globalAlpha = clamp(s1 * 6) * fim(t); dourado(ctx, x, y, lerp(1.3, 2.2, k) * (L.cs / 260), rot); ctx.globalAlpha = 1;
      glow(ctx, x, y, L.cs * 0.5, "rgba(255,210,0,A)", 0.3 * k);
    },
  });

  /* ======================================================================
     Náutico — o clube nasceu no remo: o barco alvirrubro desliza no Capibaribe ao amanhecer e o remo vira o escudo
     ====================================================================== */
  reg("nautico", {
    T: 4.6, ring: "255,220,220", halo: "rgba(210,0,31,A)",
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const dia = ease.out(span(t, 0, 3));
      fundo(() => {
        sky(ctx, w, h, [[0, "#1a0a14"], [0.6, `rgb(${lerp(80, 255, dia)},${lerp(40, 150, dia)},${lerp(60, 120, dia)})`], [1, "#ffd9b0"]]);
        sun(ctx, w * 0.7, h * lerp(0.8, 0.66, dia), Math.min(w, h) * 0.06, "#fff0d0", "rgba(255,140,110,A)");
        ctx.fillStyle = "#2a0a12"; const r = rand(13); let x = -10; while (x < w) { const bw = 16 + r() * 30, bh = h * (0.06 + r() * 0.14); ctx.fillRect(x + m.x * -6, h * 0.72 - bh, bw, bh); x += bw + 3; }
        waves(ctx, t, w, h, 0.72, 3, "#5a1020", 0.7); shimmer(ctx, t, w, h, 0.74, 0.98, "rgba(255,200,170,A)", 70);
      });
      // o barco a remo (oito remadores) desliza, com os remos batendo juntos
      const bx = lerp(-w * 0.1, w * 0.5, span(t, 0, 3.4)), by = h * 0.8, rema = Math.sin(t * 4);
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(bx - 90, by); ctx.lineTo(bx + 90, by); ctx.lineTo(bx + 70, by + 7); ctx.lineTo(bx - 70, by + 7); ctx.fill();
      ctx.fillStyle = "#d2001f"; ctx.fillRect(bx - 80, by - 2, 160, 3);
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) { const x = bx - 70 + i * 20, lado = i % 2 ? 1 : -1; ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x - 18 * Math.cos(rema * 0.6), by + lado * (16 + rema * 4)); ctx.stroke(); ctx.fillStyle = "#d2001f"; ctx.beginPath(); ctx.arc(x, by - 6, 3.4, 0, TAU); ctx.fill(); }
      // dois remos cruzados sobem do barco e viram o escudo
      const k = ease.inOut(span(t, 2.8, 4.6)), [x, y] = toCrest(k, bx, by - 30, L, 0.3), s = lerp(30, L.cs * 0.45, k);
      ctx.globalAlpha = clamp(span(t, 2.4, 3)) * fim(t);
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.4 * (1 - k)); ctx.strokeStyle = "#fff"; ctx.lineCap = "round";
      for (const a of [Math.PI / 4, -Math.PI / 4]) { ctx.save(); ctx.rotate(a); ctx.lineWidth = s * 0.08; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(0, s); ctx.stroke(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(0, -s, s * 0.12, s * 0.28, 0, 0, TAU); ctx.fill(); ctx.restore(); }
      ctx.fillStyle = "#d2001f"; ctx.beginPath(); ctx.arc(0, 0, s * 0.18, 0, TAU); ctx.fill(); ctx.restore();
      ctx.globalAlpha = 1;
    },
  });

  /* ======================================================================
     Ceará — o Vozão: o farol do Mucuripe varre a noite alvinegra; a luz desenha as listras e chega ao escudo
     ====================================================================== */
  reg("ceara", {
    T: 4.8, ring: "255,255,255", halo: "rgba(255,255,255,A)",
    init: () => ({ stars: starfield(131, 150, 0.6) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      fundo(() => {
        sky(ctx, w, h, [[0, "#000"], [0.8, "#121212"], [1, "#262626"]]);
        stars(ctx, d.stars, t, w, h, 0.7, m.x * -5);
        waves(ctx, t, w, h, 0.82, 3, "#0b0b0b", 0.7); shimmer(ctx, t, w, h, 0.84, 0.98, "rgba(255,255,255,A)", 40);
        ctx.fillStyle = "#1a1a1a"; ctx.beginPath(); ctx.moveTo(0, h * 0.84); ctx.quadraticCurveTo(w * 0.15, h * 0.74, w * 0.3, h * 0.84); ctx.fill();   // duna
      });
      // o farol listrado e o facho girando
      const fx = w * 0.16, fy = h * 0.5, giro = t * 1.3;
      for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? "#111" : "#f2f2f2"; ctx.fillRect(fx - 10 - i * 0.6, fy + i * (h * 0.05), 20 + i * 1.2, h * 0.05); }
      ctx.fillStyle = "#f2f2f2"; ctx.fillRect(fx - 12, fy - 16, 24, 16);
      const luz = span(t, 0.3, 1.2);
      ctx.save(); ctx.globalAlpha = 0.35 * luz; const fa = Math.cos(giro) > 0 ? 1 : 0.4;
      const gr = ctx.createLinearGradient(fx, fy, fx + Math.cos(Math.sin(giro) * 0.5) * w, fy); gr.addColorStop(0, "rgba(255,255,230,.95)"); gr.addColorStop(1, "rgba(255,255,230,0)");
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(fx, fy - 8); const ang = Math.sin(giro) * 0.5; ctx.lineTo(fx + Math.cos(ang - 0.08) * w * 1.2 * fa, fy + Math.sin(ang - 0.08) * w * 1.2 * fa); ctx.lineTo(fx + Math.cos(ang + 0.08) * w * 1.2 * fa, fy + Math.sin(ang + 0.08) * w * 1.2 * fa); ctx.fill(); ctx.restore();
      glow(ctx, fx, fy - 8, 40, "rgba(255,255,220,A)", 0.9 * luz);
      // por onde a luz passa, as listras alvinegras se acendem e correm até o escudo
      const k = ease.inOut(span(t, 1.4, 4.8));
      for (let i = 0; i < 7; i++) { const x = lerp(w * 0.3, L.cx - L.cs * 0.4, k) + i * lerp(28, L.cs * 0.12, k); ctx.fillStyle = i % 2 ? "rgba(17,17,17,.85)" : "rgba(242,242,242,.85)"; ctx.globalAlpha = clamp(k * 3) * fim(t, 4.5, 5); ctx.fillRect(x, lerp(h * 0.2, L.cy - L.cs * 0.5, k), lerp(28, L.cs * 0.12, k), lerp(h * 0.6, L.cs, k)); }
      ctx.globalAlpha = 1;
    },
  });

  /* ======================================================================
     Maringá — o Dogão: a Catedral de Maringá (o cone mais alto da América do Sul) entre os ipês, e o latido tricolor
     ====================================================================== */
  reg("maringa", {
    T: 4.6, ring: "220,255,220", halo: "rgba(0,180,90,A)",
    init: () => ({ flor: particles(141, 70), ipe: [[0.08, "#f5c400"], [0.62, "#e85fa8"], [0.9, "#f5c400"]] }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      fundo(() => {
        sky(ctx, w, h, [[0, "#0b2a1a"], [0.6, "#3c8a5a"], [1, "#d8f0c8"]]);
        // a catedral: cone alto com a cruz no topo
        const cx = w * 0.36 + m.x * -10, base = h * 0.88, alto = h * 0.62;
        const g = ctx.createLinearGradient(cx - 50, 0, cx + 50, 0); g.addColorStop(0, "#5a6a6a"); g.addColorStop(0.5, "#d8e0e0"); g.addColorStop(1, "#5a6a6a");
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 54, base); ctx.lineTo(cx, base - alto); ctx.lineTo(cx + 54, base); ctx.fill();
        ctx.fillStyle = "#e8e8e8"; ctx.fillRect(cx - 1.5, base - alto - 26, 3, 26); ctx.fillRect(cx - 9, base - alto - 18, 18, 3);
        ctx.fillStyle = "#123020"; ctx.fillRect(0, base, w, h - base);
        d.ipe.forEach(([x, cor]) => { const ix = x * w + m.x * -14; ctx.strokeStyle = "#3a2410"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(ix, base); ctx.lineTo(ix, base - 80); ctx.stroke(); ctx.fillStyle = cor; ctx.beginPath(); ctx.ellipse(ix, base - 96, 46, 30, 0, 0, TAU); ctx.fill(); });
      });
      // flores caindo dos ipês
      for (const p of d.flor) { const yy = ((p.y * h + t * 24 * p.v) % h), x = p.x * w + Math.sin(t + p.p) * 14; ctx.fillStyle = p.s > 1.2 ? "rgba(232,95,168,.85)" : "rgba(245,196,0,.85)"; ctx.beginPath(); ctx.ellipse(x, yy, 3, 2, t + p.p, 0, TAU); ctx.fill(); }
      // o Dogão aparece, late (ondas verdes, pretas e brancas) e vai até o escudo
      const surge = ease.out(span(t, 0.8, 2)), late = span(t, 2, 3.2), k = ease.inOut(span(t, 3.2, 4.6)), [x, y] = toCrest(k, w * 0.6, h * 0.62, L, 0.3);
      if (late > 0 && late < 1) for (let i = 0; i < 3; i++) { const r = late * 1.6 - i * 0.25; if (r > 0 && r < 1) { ctx.strokeStyle = ["#00843d", "#111", "#fff"][i]; ctx.globalAlpha = 0.8 * (1 - r); ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y + 10, 30 + r * 120, -0.6, 0.6); ctx.stroke(); ctx.globalAlpha = 1; } }
      ctx.globalAlpha = surge * fim(t); dogao(ctx, x, y, lerp(1.4, 2.2, k) * (L.cs / 260), Math.abs(Math.sin(late * Math.PI * 3))); ctx.globalAlpha = 1;
    },
  });

  /* ======================================================================
     Santa Cruz — a Cobra Coral desliza pelo gramado do Arruda e se enrola até formar o escudo
     ====================================================================== */
  reg("santa-cruz", {
    T: 4.6, ring: "255,220,220", halo: "rgba(210,0,31,A)",
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      fundo(() => {
        sky(ctx, w, h, [[0, "#050505"], [0.6, "#1a0a0a"], [1, "#2a1010"]]);
        // o gramado em listras e os refletores do Arruda
        for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? "#0f3d1a" : "#124a20"; ctx.fillRect(0, h * (0.6 + i * 0.05), w, h * 0.05 + 1); }
        [0.1, 0.9].forEach((x) => { ctx.fillStyle = "#222"; ctx.fillRect(x * w - 2, h * 0.2, 4, h * 0.4); ctx.fillStyle = "#fff8d6"; ctx.fillRect(x * w - 18, h * 0.18, 36, 10); });
      });
      [0.1, 0.9].forEach((x) => glow(ctx, x * w, h * 0.2, w * 0.3, "rgba(255,250,220,A)", 0.25 * span(t, 0, 1)));
      // a cobra serpenteia em S e a cabeça segue a curva até o escudo
      const k = ease.inOut(span(t, 0.2, 4.4)), n = 26, pts = [];
      for (let i = 0; i < n; i++) {
        const s = i / (n - 1), q = clamp(k * 1.25 - (1 - s) * 0.25);
        const hx = lerp(-w * 0.1, L.cx, q), hy = lerp(h * 0.8, L.cy, q * q) + Math.sin(q * 11 - t * 3) * h * 0.11 * (1 - q);
        pts.push([hx - (1 - s) * 30, hy]);
      }
      ctx.globalAlpha = fim(t, 4.3, 4.8); cobraCoral(ctx, pts, lerp(30, 34, k) * (L.cs / 260)); ctx.globalAlpha = 1;
    },
  });

  /* ======================================================================
     Ferroviária — a Locomotiva grená passa diante da Fonte Luminosa de Araraquara, com os jatos d'água coloridos
     ====================================================================== */
  reg("ferroviaria", {
    T: 4.8, ring: "255,220,220", halo: "rgba(160,30,50,A)",
    init: () => ({ stars: starfield(151, 110, 0.45) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      fundo(() => {
        sky(ctx, w, h, [[0, "#0a0205"], [0.7, "#2a0a12"], [1, "#4a1420"]]);
        stars(ctx, d.stars, t, w, h, 0.6);
        ctx.fillStyle = "#1a0408"; ctx.fillRect(0, h * 0.8, w, h * 0.2);
        ctx.strokeStyle = "#777"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, h * 0.86); ctx.lineTo(w, h * 0.86); ctx.stroke();
        for (let x = 0; x < w; x += 22) { ctx.fillStyle = "#3a2a1a"; ctx.fillRect(x, h * 0.855, 12, 6); }
      });
      // a fonte: jatos que sobem e descem em cores (grená, branco e dourado)
      const fx = w * 0.7 + m.x * -8;
      for (let i = 0; i < 9; i++) {
        const a = (i - 4) * 0.16, alto = h * (0.25 + 0.12 * Math.sin(t * 1.6 + i)), cor = ["rgba(255,255,255,", "rgba(200,40,70,", "rgba(255,210,120,"][i % 3];
        ctx.strokeStyle = cor + "0.55)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx, h * 0.8); ctx.quadraticCurveTo(fx + Math.sin(a) * 80, h * 0.8 - alto, fx + Math.sin(a) * 140, h * 0.8); ctx.stroke();
      }
      glow(ctx, fx, h * 0.62, 120, "rgba(255,200,200,A)", 0.25);
      // a locomotiva atravessa; o farol vira o escudo
      const tr = span(t, 0, 3.4), tx = lerp(-w * 0.25, w * 0.6, ease.out(tr)), k = ease.inOut(span(t, 3.2, 4.8));
      ctx.globalAlpha = fim(t, 4.6, 5.1); locomotiva(ctx, tx, h * 0.8, 1.2 * (L.cs / 260) + 0.4, "#7a1c2b", t, 1 - k * 0.5); ctx.globalAlpha = 1;
      const [x, y] = toCrest(k, tx + 55, h * 0.8 - 14, L, 0.3);
      if (k > 0) glow(ctx, x, y, L.cs * lerp(0.2, 0.7, k), "rgba(255,240,200,A)", 0.8 * fim(t, 4.6, 5.2));
    },
  });

  /* ======================================================================
     Inter de Limeira — o Leão da Paulista na capital da laranja: o pomar em flor e o leão alvinegro
     ====================================================================== */
  reg("inter-limeira", {
    T: 4.6, ring: "255,255,255", halo: "rgba(243,146,0,A)",
    init: () => ({ laranjas: Array.from({ length: 30 }, (_, i) => ({ x: (i % 10) / 10 + 0.05, y: 0.7 + Math.floor(i / 10) * 0.08, p: i })) }),
    draw({ t, ctx, w, h, L, m, d, fundo }) {
      const dia = ease.out(span(t, 0, 3));
      fundo(() => {
        sky(ctx, w, h, [[0, "#141414"], [0.6, `rgb(${lerp(40, 250, dia)},${lerp(40, 170, dia)},${lerp(40, 80, dia)})`], [1, "#ffe0a0"]]);
        sun(ctx, w * 0.5, h * lerp(0.82, 0.6, dia), Math.min(w, h) * 0.07, "#fff2c8", "rgba(243,146,0,A)");
      });
      // as árvores do pomar, carregadas de laranjas
      d.laranjas.forEach((o) => { const x = o.x * w + m.x * -10 * (o.y - 0.6) * 4, y = o.y * h; ctx.fillStyle = "#1e4d1e"; ctx.beginPath(); ctx.arc(x, y, 30, 0, TAU); ctx.fill(); ctx.fillStyle = "#f39200"; for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(x + Math.cos(j * 1.7 + o.p) * 16, y + Math.sin(j * 1.7 + o.p) * 14, 4.5, 0, TAU); ctx.fill(); } });
      // listras alvinegras abrem a cena como uma cortina vertical
      const ab = ease.inOut(span(t, 0, 1.5));
      if (ab < 1) for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? "#fff" : "#111"; ctx.fillRect((i / 12) * w, (i % 2 ? -1 : 1) * ab * h * 1.1, w / 12 + 1, h); }
      // o leão alvinegro sobe atrás do pomar, ruge e vai ao escudo
      const surge = ease.out(span(t, 1.2, 2.6)), ruge = span(t, 2.4, 3.4), k = ease.inOut(span(t, 3.4, 4.6)), [x, y] = toCrest(k, w * 0.5, h * lerp(0.9, 0.48, surge), L, 0.25);
      ctx.globalAlpha = surge * fim(t); lionHead(ctx, x, y, lerp(1.4, 2.1, k) * (L.cs / 280), Math.sin(ruge * Math.PI), "#111", "#f2f2f2"); ctx.globalAlpha = 1;
    },
  });
})();
