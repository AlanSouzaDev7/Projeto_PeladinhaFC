/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 274ca15028 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — "Descreva a jogada" e "Simular" no Bora pro jogo (window.JOGADAS), motor 2
   O torcedor escreve a jogada e o campinho mostra os 22 jogadores e a bola fazendo, segundo a segundo, com a narração.
     1. interpreta(texto): regras em português (sem IA paga). Entende quem ataca, os jogadores citados e quem faz o quê
        ("Arrascaeta cruza", "cabeçada do Pedro", "o lateral apoia"), o lado (pela esquerda, pela direita, pelo meio),
        as ações (beiradas, infiltração, chute de fora, cruzamento, cabeçada, tabela, lançamento, drible, apoio do
        lateral, troca de passes desde a defesa, pressão na saída de bola, contra-ataque), as bolas paradas (escanteio
        curto, na primeira ou na segunda trave, falta direta ou levantada na área, pênalti), o jeito de finalizar (no
        ângulo, cruzado, rasteiro, de cavadinha, de voleio, de primeira), o desfecho pedido e o contra-ataque em caso
        de falha.
     2. roteiro(plano): o "filme" da jogada. Cada corrida tem a velocidade de gente de verdade (pique, corrida, trote)
        e começa na hora certa; cada passe sai do pé de quem tem a bola e chega no pé de quem recebe, ONDE ele vai estar
        (o passe na frente do corredor); cruzamento e lançamento sobem (a bola ganha altura e sombra) e fazem curva; o
        chute vai no canto pedido e o goleiro pula.
     3. estado(roteiro, t): onde está cada um no instante t. Além do que foi combinado, o time inteiro se mexe com a
        bola (quem ataca sobe e abre, quem defende recua e fecha do lado da bola, com o atraso de quem reage), o
        marcador mais perto pressiona quem conduz e quem está parado "respira". Quem conduz leva a bola nos pés, com
        os toques à frente do corpo.
     4. anima: desenha no próprio campinho (fichas, bola e sombra) e numa camada de efeitos (setas das corridas,
        rastro de quem corre e do chute, a rede balançando e o papel picado no gol).
     5. simula: o botão Simular vira um jogo corrido, com jogadas dos dois times, uma depois da outra.
   Escala para milhões de visitas: a jogada é montada no aparelho (sem servidor); cada pedido vira uma chave (texto
   normalizado + clubes + formações + versão do motor). Antes de montar, procura a chave guardada no aparelho e depois
   no banco do site (Worker /jogadas, com cache na borda da Cloudflare); jogada nova vai para o banco. O banco só guarda
   códigos (posições de 0 a 10, ações, lado, bola parada), nunca o texto do torcedor.
   ========================================================================== */
(() => {
  "use strict";
  const esc = (t) => window.SEG.esc(t);
  const norm = (t) => ` ${String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
  const API = () => String(window.PLACAR_CONFIG?.api || window.PLACAR_CONFIG?.aoVivo || "").replace(/\/+$/, "");
  const VERSAO = 2; // muda quando o motor muda: jogadas antigas do banco são refeitas
  const ACOES = ["largos", "infiltra", "longe", "cruza", "cabeca", "tabela", "lanca", "dribla", "lateral", "toques", "saida", "pressao", "contragolpe"];
  const EXEMPLOS = [
    ["Beiradas e chute de fora", "Ataque com os dois pontas abertos pelas beiradas, o centroavante infiltrando entre os zagueiros e um volante chutando de fora da área. Se der errado, quero ver o contra-ataque."],
    ["Cruzamento e cabeçada", "Lateral apoia pela direita, cruza da linha de fundo no segundo pau e o centroavante cabeceia para o gol."],
    ["Tabela e drible", "Tabela entre o meia e o centroavante, drible no zagueiro e finalização cruzada."],
    ["Escanteio na 1ª trave", "Escanteio pela esquerda, cobrança fechada na primeira trave e o zagueiro cabeceia."],
    ["Falta no ângulo", "Falta frontal na entrada da área: o meia bate direto, por cima da barreira, no ângulo."],
    ["Contra-ataque", "Contra-ataque em velocidade pela direita depois de roubar a bola no meio-campo, com chute rasteiro no canto."],
  ];

  /* ---------- 1. interpretar ---------- */
  const tem = (t, re) => re.test(t);
  const POUCO = new Set(["silva", "santos", "souza", "junior", "costa", "pereira", "oliveira", "lima", "alves", "rodrigues", "ferreira", "gomes", "neto", "filho"]);
  // onde cada jogador do time é citado no texto (todas as vezes): nome inteiro, sobrenome ou apelido de 4+ letras
  function mencoes(t, S) {
    const out = [];
    S.forEach((s, i) => {
      if (!s.p?.name) return;
      const cheio = norm(s.p.name).trim(), w = cheio.split(" ");
      const formas = new Set([cheio, ...w.filter((x) => x.length >= 4 && !POUCO.has(x))]);
      if (w.length === 1 && w[0].length >= 3) formas.add(w[0]);
      for (const n of formas) for (let j = t.indexOf(` ${n} `); j >= 0; j = t.indexOf(` ${n} `, j + 1)) out.push({ i, p: j + 1, n: n.length });
    });
    return out;
  }
  // a função citada no lugar do nome ("o lateral cruza", "o zagueiro cabeceia"): vira o jogador daquela posição
  const PAPEIS = [
    [/ (lateral|ala) esquerd\w* /g, /^(LE|ALE)$/], [/ (lateral|ala) direit\w* /g, /^(LD|ALD)$/],
    [/ ponta esquerd\w* /g, /^(PE|ME|ALE)$/], [/ ponta direit\w* /g, /^(PD|MD|ALD)$/],
    [/ (laterais|lateral|alas|ala) /g, /^(LD|LE|ALD|ALE)$/],
    [/ (zagueir\w*|beques?|xerifes?) /g, /^ZAG$/],
    [/ (volantes?|cabeca de area|primeiro homem) /g, /^(VOL|MC)$/],
    [/ (meias?|meio campistas?|armador\w*|camisa 10|meia atacante) /g, /^(MEI|MC|ME|MD)$/],
    [/ (pontas?|extremos?) /g, /^(PE|PD|ME|MD)$/],
    [/ (centroavante|centro avante|camisa 9|atacantes?|homem de area|artilheiro) /g, /^(CA|SA)$/],
  ];
  function papeisCitados(t, S, setor) {
    const out = [], usado = [];
    for (const [re, papel] of PAPEIS) {
      re.lastIndex = 0;
      for (let m = re.exec(t); m; m = re.exec(t)) {
        const p = m.index + 1, n = m[0].length - 2;
        re.lastIndex = m.index + 1;
        if (usado.some(([a, b]) => p < b && p + n > a)) continue;
        const l = S.map((s, i) => [s, i]).filter(([s]) => papel.test(s.role)).map(([, i]) => i);
        if (!l.length) continue;
        out.push({ i: setor === "esq" || setor === "dir" ? l.find((x) => (S[x].l < 50) === (setor === "esq")) ?? l[0] : l[0], p, n });
        usado.push([p, p + n]);
      }
    }
    return out;
  }
  // quem faz cada ação: o citado mais perto do verbo (antes vale mais: "Arrascaeta cruza"; depois: "cabeçada do Pedro")
  const VERBOS = {
    cruza: / (cruza|cruzar|cruzando|cruzamento|cruzamentos|cruzou|cruze|levant\w* na area|alca\w* na area) /g,
    cabeca: / (cabec(eia|eio|ear|eando|ada|ou)\w*|testa\w*|testad\w*) /g,
    chute: / (chut\w*|finaliz\w*|bomba|arremat\w*|emend\w*|fuzil\w*|bate\w*|faz o gol|marca o gol) /g,
    lanca: / (lanc\w*|enfia\w*|bola longa|bola nas costas) /g,
    dribla: / (dribl\w*|corta (para|pra) dentro|caneta|chapeu|passa pelo marcador|parte para cima|vai para cima) /g,
    cobra: / (cobr\w*|bate o escanteio|bate a falta|bate o penalti) /g,
    tabela: / (tabel\w*|um dois|faz a parede) /g,
  };
  function quemFaz(t, men) {
    const quem = {};
    for (const [acao, re] of Object.entries(VERBOS)) {
      re.lastIndex = 0;
      for (let m = re.exec(t); m && quem[acao] == null; m = re.exec(t)) {
        const pv = m.index + 1, fimV = m.index + m[0].length - 1;
        re.lastIndex = m.index + 1;
        let melhor = null, dist = 71;
        for (const x of men) { const depois = x.p - fimV, d = x.p <= pv ? pv - (x.p + x.n) : depois <= 18 ? depois * 1.4 + 3 : 1e9; if (d >= 0 && d < dist) { dist = d; melhor = x.i; } }
        if (melhor != null) quem[acao] = melhor;
      }
    }
    // a parede da tabela: o próximo citado depois de quem começa a tabela
    if (quem.tabela != null) {
      for (const m of t.matchAll(VERBOS.tabela)) {
        const depois = men.filter((x) => x.p > m.index && x.i !== quem.tabela).sort((a, b) => a.p - b.p);
        if (depois.length && depois[0].p - m.index < 60) { quem.parede = depois[0].i; break; }
      }
    }
    // quem cobra o escanteio não é quem cabeceia
    if (quem.cobra != null && quem.cobra === quem.cabeca) delete quem.cobra;
    return quem;
  }
  function setorDe(t) {
    if (/ (pel[oa]|na|no|para a|pra|pelo lado|pela beirada|pela ponta|pelo flanco) (lado |beirada |ponta |flanco |faixa |corredor )?esquerd/.test(t) || / lado esquerdo /.test(t)) return "esq";
    if (/ (pel[oa]|na|no|para a|pra|pelo lado|pela beirada|pela ponta|pelo flanco) (lado |beirada |ponta |flanco |faixa |corredor )?direit/.test(t) || / lado direito /.test(t)) return "dir";
    if (/ (pelo meio|por dentro|pelo centro|corredor central|pela faixa central) /.test(t)) return "meio";
    if (/ (lateral|ala|ponta) esquerd/.test(t)) return "esq";
    if (/ (lateral|ala|ponta) direit/.test(t)) return "dir";
    return null;
  }
  // abertos, infiltrador e chutador (o mesmo cálculo serve ao texto do torcedor e ao Simular)
  function escolhas(S, a, cit, quem, t = " ") {
    const papel = (re) => S.map((s, i) => [s, i]).filter(([s]) => re.test(s.role)).map(([, i]) => i);
    const volantes = papel(/^(VOL|MC)$/), meias = papel(/^(MEI|MC)$/), centro = papel(/^(CA|SA)$/);
    // quem pode abrir o campo: pontas; sem pontas na formação (3-4-2-1, 3-5-2), os alas e depois os meias
    const pontas = [...papel(/^(PE|PD|ME|MD)$/), ...papel(/^(ALE|ALD)$/), ...papel(/^MEI$/)];
    const citadoEm = (lista) => cit.find((i) => lista.includes(i));
    const chutador = a.longe ? quem.chute ?? (/ volante/.test(t) ? citadoEm(volantes) ?? volantes[0] : citadoEm([...volantes, ...meias]) ?? meias[0] ?? volantes[0]) ?? null : null;
    const abertos = a.largos ? [...cit.filter((i) => pontas.includes(i)), ...pontas].filter((v, k, l) => l.indexOf(v) === k && S[v].role !== "CA").slice(0, 2) : [];
    const infiltrador = a.infiltra ? citadoEm(centro) ?? cit.find((i) => !abertos.includes(i) && i !== chutador && S[i].g === "F") ?? centro[0] ?? null : null;
    return { chutador, abertos, infiltrador };
  }
  function interpreta(texto, ctx) {
    const t = norm(texto);
    const nomes = (c) => [c.name, c.short, c.abbr].filter(Boolean).map((n) => norm(n).trim()).filter((n) => n.length >= 3);
    const pos = (n) => { const i = t.indexOf(` ${n} `); return i < 0 ? 1e9 : i; };
    const ma = Math.min(...nomes(ctx.A).map(pos)), mb = Math.min(...nomes(ctx.B).map(pos));
    // contra-ataque: "se der errado" = o adversário responde depois; sem isso, o contra-ataque É a jogada
    const falha = / (em caso de falha|se der errado|e se der errado|se nao (for|sair|der) gol|se falhar|se perder a bola|resposta do adversario) /.test(t);
    const falaContra = / (contra ataque|contra ataques|contragolpe|contra golpe|transicao rapida|puxa o contra|sai no contra|puxando o contra) /.test(t);
    const contraDe = /contra ?ataque d[oa] /.test(t);
    // quem ataca: o clube citado com "ataque do/da", "X ataca"; senão o primeiro citado; senão o mandante
    let lado = "a";
    const ataqueDe = (n) => new RegExp(`(?<!contra )(ataque|atacando|jogada|ofensiva) d[oa]s? ${n} | ${n} (ataca|atacando|com a bola)`).test(t);
    if (nomes(ctx.B).some(ataqueDe)) lado = "b"; else if (!nomes(ctx.A).some(ataqueDe) && mb < ma && !contraDe) lado = "b";
    const contragolpe = falaContra && !falha;
    if (contragolpe) {
      const cgDe = (n) => new RegExp(` (contra ataque|contragolpe|contra golpe) d[oa]s? ${n} | ${n} (puxa|sai|saindo|puxando) (o |no |em )?(contra|velocidade)`).test(t);
      if (nomes(ctx.B).some(cgDe)) lado = "b"; else if (nomes(ctx.A).some(cgDe)) lado = "a"; else if (mb < ma) lado = "b";
    }
    const S = lado === "a" ? ctx.sa : ctx.sb;
    const setor = setorDe(t);
    const men = mencoes(t, S);
    const prim = {};
    men.forEach((x) => { if (prim[x.i] == null || x.p < prim[x.i]) prim[x.i] = x.p; });
    const cit = Object.keys(prim).map(Number).sort((x, y) => prim[x] - prim[y]);
    const quem = quemFaz(t, [...men, ...papeisCitados(t, S, setor)]);
    const a = {
      largos: tem(t, / (pelas? beiradas?|pelas? pontas?|pelos? lados?|abert[oa]s?|flancos?|amplitude|beirada) /),
      infiltra: tem(t, / (infiltr\w*|entre os (dois )?zagueiros|nas costas da zaga|ruptura|rompe\w*|diagonal|invade a area|entra na area) /),
      longe: tem(t, / (fora da (grande )?area|de longe|media distancia|bomba|chute de fora|chutando de fora) /),
      cruza: tem(t, / (cruza|cruzar|cruzando|cruzamento|cruzamentos|cruzou|cruze|levanta\w* na area|linha de fundo|bola na area) /),
      cabeca: tem(t, / (cabec(eia|eio|ear|eando|ada|adas|ou)\w*|testa\w*|testad\w*) /),
      tabela: tem(t, / (tabel\w*|um dois|1 2|parede|triangula\w*) /),
      lanca: tem(t, / (lanc\w*|bola longa|profundidade|bola nas costas|enfia\w*) /),
      dribla: tem(t, / (dribl\w*|passa pelo marcador|corta pra dentro|corta para dentro|caneta|chapeu|parte para cima|vai para cima|um contra um|1 contra 1) /),
      lateral: tem(t, / (lateral\w*|ala\w*) (esquerdo |direito )?(apoia|sobe|passa|avanca|ultrapassa|chega|vai ao fundo)|apoio do lateral|ultrapassagem /),
      toques: tem(t, / (troca de passes|trocando passes|toque de bola|toques curtos|tiki taka|posse de bola|roda a bola|rodando a bola|construcao|paciencia|passes curtos) /),
      saida: tem(t, / (saida de bola|sai jogando|saindo jogando|desde o goleiro|goleiro sai|goleiro inicia|tiro de meta|desde a defesa|desde tras) /),
      pressao: tem(t, / (pression\w*|pressao|marcacao alta|marca em cima|marcando em cima|rouba\w*|roubo|recupera\w*|erro na saida|bote) /),
      contragolpe,
    };
    // bola parada
    const bp = / (escanteio|escanteios|corner|tiro de canto|cobranca de canto) /.test(t) ? "escanteio"
      : / (falta|tiro livre) /.test(t) && !/ (falta de|em falta|faltando|faltam) /.test(t) ? "falta"
      : / (penalti|penalty|penalidade|marca da cal) /.test(t) ? "penalti" : null;
    let bpd = null;
    if (bp === "escanteio" && / (curto|curta|toque curto|rolado curto) /.test(t)) bpd = "curto";
    else if (/ (primeiro|primeira|1) (pau|trave|poste) | (pau|trave) de perto /.test(t)) bpd = "primeiro";
    else if (/ (segundo|segunda|2) (pau|trave|poste) | (pau|trave) de longe /.test(t)) bpd = "segundo";
    else if (bp !== "penalti" && / (marca do penalti|marca da cal|meio da area) /.test(t)) bpd = "marca";
    if (bp === "falta") bpd = / (na area|levantad\w*|cruzad\w* na area|alcad\w*|na cabeca|cabec\w*) /.test(t) ? "area" : "direto";
    // o jeito de finalizar
    const fin = / (angulo|gaveta|forquilha|onde a coruja dorme) /.test(t) ? "angulo"
      : / (cavadinha|cobertura|encobr\w*|por cima do goleiro) /.test(t) ? "cavadinha"
      : / (voleio|sem deixar cair|bicicleta) /.test(t) ? "voleio"
      : / (finalizacao cruzada|chute cruzado|bate cruzado|tiro cruzado|cruzado no canto|canto oposto|contrape|cruzado) /.test(t) ? "cruzado"
      : / (rasteir\w*|no chao|chute baixo) /.test(t) ? "rasteiro"
      : / de primeira /.test(t) ? "primeira"
      : / (colocad\w*|chapa|tirando do goleiro|no canto|caprichad\w*) /.test(t) ? "colocado"
      : / (forte|pancada|petardo|chutaco|chutasso|queima roupa) /.test(t) ? "forte" : null;
    if (!Object.values(a).some(Boolean) && !bp) { a.tabela = true; a.infiltra = true; } // pedido vago: uma jogada de construção pelo meio
    const { chutador, abertos, infiltrador } = escolhas(S, a, cit, quem, t);
    // desfecho: o pedido manda; sem pedido, as chances de um chute desse tipo decidem (sorteio fixo pela chave)
    const pede = / gol /.test(t) && !/ (sem|nao|nao sai|nao sair) gol /.test(t) ? "gol" : / (defesa|goleiro defende|espalma|salva) /.test(t) ? "defesa" : / (trave|travessao) /.test(t) ? "trave" : / (pra fora|para fora|isola|por cima do gol) /.test(t) ? "fora" : null;
    // o plano só tem códigos (posições de 0 a 10 e ações): é o que vai para o banco, nunca o texto
    return { v: VERSAO, lado, cit, a, chutador, abertos, infiltrador, pede, contra: falha, setor, bp, bpd, fin, quem };
  }
  // o que o plano não guarda sai das formações do campinho
  function completa(pl, ctx) {
    const S = pl.lado === "a" ? ctx.sa : ctx.sb, D = pl.lado === "a" ? ctx.sb : ctx.sa;
    const papel = (re) => S.map((s, i) => [s, i]).filter(([s]) => re.test(s.role)).map(([, i]) => i);
    return { setor: null, bp: null, bpd: null, fin: null, quem: {}, ...pl, a: { ...pl.a }, S, D, volantes: papel(/^(VOL|MC)$/), meias: papel(/^(MEI|MC)$/), centro: papel(/^(CA|SA)$/), laterais: papel(/^(LD|LE|ALD|ALE)$/) };
  }

  /* ---------- 2. roteiro ---------- */
  // sorteio fixo: a mesma jogada pedida dá sempre o mesmo resultado (e o banco pode guardar a resposta)
  const semente = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 13), 1274126177)) >>> 0) / 4294967296; };
  // o campinho anda 1,45 vez mais rápido que o jogo de verdade: a jogada inteira cabe em 10 a 15 segundos
  const ESCALA = 1.45;
  // velocidades de verdade, em metros por segundo: gente (pique, corrida, trote) e bola (passe rasteiro, lançamento, cruzamento, chute)
  const VEL = { pique: 7.8, corre: 6.2, trote: 4.2, passe: 15.5, alto: 19, cruz: 21, chute: 28, desvio: 11 };
  const MIN = { passe: 0.3, alto: 0.75, cruz: 0.7, chute: 0.26, desvio: 0.35 };
  const ALTO = { passe: 0, alto: 1, cruz: 0.85, chute: 0.1, desvio: 0.3 };
  const lim = (x, a, b) => Math.max(a, Math.min(b, x));
  const metros = (du, dv) => Math.hypot(du * 1.05, dv * 0.68); // o campo tem 105 x 68 m; as posições vão de 0 a 100 nos dois sentidos
  const suave = (a, b, x) => { const k = lim((x - a) / (b - a || 1e-6), 0, 1); return k * k * (3 - 2 * k); };
  const fase = (k) => { let h = 7; for (const c of k) h = (h * 31 + c.charCodeAt(0)) % 9973; return h / 9973; };
  // corrida de gente: arranca, mantém a velocidade e freia ("c"); deslocamento curto e suave ("s")
  function perfil(e, k) {
    if (e === "l") return k;
    if (e === "c") { const a = 0.22, vm = 1 / (1 - a); return k < a ? (vm * k * k) / (2 * a) : k < 1 - a ? (vm * a) / 2 + vm * (k - a) : 1 - (vm * (1 - k) ** 2) / (2 * a); }
    return 0.5 - 0.5 * Math.cos(Math.PI * k);
  }
  function trilha(kf, t) {
    if (!kf?.length) return [50, 50];
    if (t <= kf[0][0]) return [kf[0][1], kf[0][2]];
    for (let i = 1; i < kf.length; i++) if (t < kf[i][0]) { const a = kf[i - 1], b = kf[i], k = perfil(b[3], (t - a[0]) / (b[0] - a[0] || 1)); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
    const z = kf[kf.length - 1];
    return [z[1], z[2]];
  }
  // a bola no pé de quem conduz: parado, à frente do corpo; correndo, empurrada à frente a cada toque
  function pe(rot, k, t) {
    const tr = rot.ancora[k], a = trilha(tr, t);
    if (rot.papel?.[k] === "G") return a; // o goleiro segura a bola nas mãos (sem toques à frente)
    const b = trilha(tr, t - 0.12);
    const mu = (a[0] - b[0]) * 1.05, mv = (a[1] - b[1]) * 0.68, n = Math.hypot(mu, mv), m = suave(0.5, 2.4, n / 0.12);
    const ritmo = (t * 2.1 + fase(k)) % 1, toque = 0.6 + 0.9 * Math.sin(Math.PI * Math.pow(ritmo, 0.55));
    const frente = k[0] === "A" ? 1 : -1;
    const lu = ((1 - m) * 0.85 * frente + (n ? m * (mu / n) * toque * 1.35 : 0)) / 1.05, lv = (n ? m * (mv / n) * toque * 1.35 : 0) / 0.68;
    return [a[0] + lu, a[1] + lv];
  }
  // o roteiro fica todo no "quadro de quem ataca": u = profundidade rumo ao gol adversário (0 a 100), v = largura (0 = esquerda)
  // A0..A10 = quem ataca, D0..D10 = quem defende; estado() converte para as fichas do campinho
  function roteiro(plano, ctx, chave) {
    const pl = completa(plano, ctx), sorte = semente(chave), atk = pl.lado, def = atk === "a" ? "b" : "a";
    const SA = pl.S, SD = pl.D;
    const R = { v: VERSAO, lado: atk, ancora: {}, ocupa: {}, papel: {}, bola: [], pressao: [], setas: [], falas: [], marcas: [], resultado: null, brecha: null, dur: 0 };
    SA.forEach((s, i) => { R.papel["A" + i] = s.g; });
    SD.forEach((s, i) => { R.papel["D" + i] = s.g; });
    const tA = ctx[atk === "a" ? "A" : "B"].name, tD = ctx[def === "a" ? "A" : "B"].name;
    // nome curto como a torcida fala: "Samuel Lino", "Alex Sandro"; nomes longos pelo último ("Arrascaeta")
    const nomeDe = (S, i) => { const n = S[i]?.p?.name || ""; if (!n) return S[i]?.role || ""; const w = n.split(" "); return w.length <= 2 && n.length <= 16 ? n : w[w.length - 1]; };
    const nome = (k) => (k[0] === "A" ? nomeDe(SA, +k.slice(1)) : nomeDe(SD, +k.slice(1)));
    const junta = (l) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} e ${l[l.length - 1]}` : l[0] || "");
    const fala = (t, txt) => R.falas.push([+Math.max(0, t).toFixed(1), txt]);
    const papelA = (re) => SA.map((s, i) => [s, i]).filter(([s]) => re.test(s.role)).map(([, i]) => i);
    const papelD = (re) => SD.map((s, i) => [s, i]).filter(([s]) => re.test(s.role)).map(([, i]) => i);
    const gkA = Math.max(0, SA.findIndex((s) => s.g === "G")), gkD = Math.max(0, SD.findIndex((s) => s.g === "G")), GK = "D" + gkD;
    const zagA = papelA(/^ZAG$/), zagD = papelD(/^ZAG$/), latD = papelD(/^(LD|LE|ALD|ALE)$/);
    const ladoPedido = pl.setor === "esq" ? 0 : pl.setor === "dir" ? 1 : null;
    const doLado = (lista, lado) => (lado == null ? undefined : lista.find((i) => (SA[i].l < 50) === (lado === 0)));
    const vDo = (lado) => (lado === 0 ? 0 : 1);

    /* ---- movimentos ---- */
    const ult = (k) => R.ancora[k][R.ancora[k].length - 1];
    const pos = (k, t) => trilha(R.ancora[k], t);
    const poe = (k, t, u, v, e = "c") => {
      const tr = (R.ancora[k] ||= []), z = tr[tr.length - 1];
      tr.push([+Math.max(t, z ? z[0] : 0).toFixed(3), +lim(u, 1, 99).toFixed(2), +lim(v, 2.5, 97.5).toFixed(2), e]);
    };
    const ocupa = (k, t0, t1) => { if (t1 > t0) (R.ocupa[k] ||= []).push([+t0.toFixed(3), +t1.toFixed(3)]); };
    // corre de onde está até (u, v), saindo em t0 (ou quando acabar o movimento anterior); devolve a hora da chegada
    const corre = (k, t0, u, v, vel = VEL.corre, seta = false) => {
      const z = ult(k), ini = Math.max(t0, z[0]), d = metros(u - z[1], v - z[2]);
      if (d < 0.4) return ini;
      const dur = Math.max(0.35, d / vel / ESCALA);
      poe(k, ini, z[1], z[2], "c"); poe(k, ini + dur, u, v, "c"); ocupa(k, ini - 0.05, ini + dur);
      if (seta && d > 6) R.setas.push([+ini.toFixed(2), +(ini + dur).toFixed(2), k, [z[1], z[2]], [lim(u, 1, 99), lim(v, 2.5, 97.5)]]);
      return ini + dur;
    };
    const perto = (u, v, t, quais = "D", fora = []) => {
      let m = null, d = 1e9;
      (quais === "D" ? SD : SA).forEach((s, i) => { const k = quais + i; if (s.g === "G" || fora.includes(k)) return; const p = pos(k, t), x = metros(p[0] - u, p[1] - v); if (x < d) { d = x; m = k; } });
      return m;
    };

    /* ---- bola ---- */
    let dono = null, tb = 0, viva = true;
    const segura = (k, t, bolaViva = true) => { dono = k; tb = t; viva = bolaViva; };
    const fechaPosse = (t1) => { if (dono && t1 > tb + 1e-3) { R.bola.push({ t0: +tb.toFixed(3), t1: +t1.toFixed(3), tipo: "posse", k: dono, viva }); ocupa(dono, tb, t1); } };
    // o voo da bola: curva = efeito (o ponto de controle sai de lado), h = altura no meio do caminho, zf = altura na chegada
    const voa = (t0, t1, de, para, tipo, curva = 0, h = ALTO[tipo], zf = 0) => {
      const du = para[0] - de[0], dv = para[1] - de[1];
      R.bola.push({ t0: +t0.toFixed(3), t1: +t1.toFixed(3), tipo, de: [+de[0].toFixed(2), +de[1].toFixed(2)], para: [+para[0].toFixed(2), +para[1].toFixed(2)],
        cu: +(-dv * curva * 0.6476).toFixed(2), cv: +(du * curva * 1.5441).toFixed(2), h, zf });
      dono = null; tb = t1;
    };
    const parada = (t0, t1, p) => { if (t1 > t0 + 1e-3) R.bola.push({ t0: +t0.toFixed(3), t1: +t1.toFixed(3), tipo: "parada", de: [+p[0].toFixed(2), +p[1].toFixed(2)] }); tb = Math.max(tb, t1); };
    // voo até um jogador: chega no pé dele, onde ele vai estar quando a bola chegar
    const ate = (de, t0, k, tipo, curva = 0) => {
      let t1 = t0 + 0.5;
      for (let it = 0; it < 4; it++) { const b = pe(R, k, t1); t1 = t0 + Math.max(MIN[tipo], metros(b[0] - de[0], b[1] - de[1]) / VEL[tipo] / ESCALA); }
      voa(t0, t1, de, pe(R, k, t1), tipo, curva);
      ocupa(k, t1 - 0.45, t1); segura(k, t1);
      return t1;
    };
    const nasMaos = (t0, de, k, vel, curva = 0, h = ALTO.chute, zf = 0) => {
      let t1 = t0 + 0.4;
      for (let it = 0; it < 4; it++) { const b = pe(R, k, t1); t1 = t0 + Math.max(MIN.chute, metros(b[0] - de[0], b[1] - de[1]) / vel / ESCALA); }
      voa(t0, t1, de, pe(R, k, t1), "chute", curva, h, zf); ocupa(k, t1 - 0.4, t1); segura(k, t1);
      return t1;
    };
    const toque = (k, t0, tipo = "passe", curva = 0) => { if (!dono) return t0; fechaPosse(t0); return ate(pe(R, dono, t0), t0, k, tipo, curva); };
    const daBola = (p0, t0, k, tipo, curva = 0) => { parada(tb, t0, p0); return ate(p0, t0, k, tipo, curva); }; // bola parada: sai do lugar dela
    const desviaPara = (t0, de, k, minimo = 0.45) => {
      if (!k) { voa(t0, t0 + minimo, de, [de[0] - 6, de[1]], "desvio"); return t0 + minimo; }
      let t1 = t0 + minimo;
      for (let it = 0; it < 3; it++) { const b = pe(R, k, t1); t1 = t0 + Math.max(minimo, metros(b[0] - de[0], b[1] - de[1]) / VEL.desvio / ESCALA); }
      voa(t0, t1, de, pe(R, k, t1), "desvio"); ocupa(k, t1 - 0.4, t1); segura(k, t1);
      return t1;
    };
    const ultimaBola = () => { const s = R.bola[R.bola.length - 1]; return s ? (s.tipo === "parada" ? s.de : s.tipo === "posse" ? pe(R, s.k, s.t1) : s.para) : [50, 50]; };

    /* ---- posições de partida ---- */
    const comBola = (i) => [SA[i].dd + (SA[i].da - SA[i].dd) * 0.75, SA[i].l];
    const semBolaA = (i) => [Math.max(4, SA[i].dd + 4), SA[i].l];
    const blocoD = (i) => { const s = SD[i]; return [100 - Math.max(4, s.dd - (s.g === "G" ? 0 : 6)), 100 - (50 + (s.l - 50) * 0.78)]; };
    const inicia = (fa, fd) => { SA.forEach((s, i) => poe("A" + i, 0, ...fa(i), "s")); SD.forEach((s, i) => poe("D" + i, 0, ...fd(i), "s")); };

    /* ---- finalização: o canto pedido, o goleiro e o desfecho ---- */
    const verboChute = (jeito, u) => {
      const base = jeito === "cabecada" ? "cabeceia" : jeito === "voleio" ? "emenda de voleio" : jeito === "penalti" ? "bate o pênalti" : jeito === "falta" ? "bate a falta" : u < 80 ? "solta a bomba de fora da área" : "finaliza";
      const como = { angulo: "no ângulo", cruzado: "cruzado", rasteiro: "rasteiro, no canto", cavadinha: "de cavadinha", colocado: "colocado, tirando do goleiro", primeira: "de primeira", forte: "com muita força" }[pl.fin];
      return como && jeito !== "voleio" ? `${base} ${como}` : base;
    };
    function chute(t, jeito, origem = null, quemBate = null) {
      const k = dono;
      if (!k && !origem) return t;
      if (origem) parada(tb, t, origem);
      const de = origem || pe(R, k, t), quem = quemBate || k;
      const cab = jeito === "cabecada";
      const chance = jeito === "penalti" ? 0.76 : jeito === "falta" ? 0.18 : cab ? 0.4 : de[0] >= 86 ? 0.45 : 0.22;
      let res = pl.pede || (sorte() < chance ? "gol" : sorte() < 0.6 ? "defesa" : "fora");
      if (pl.contra && !pl.pede) res = sorte() < 0.5 ? "defesa" : "fora"; // quem pede o contra-ataque quer ver a falha
      R.resultado = res;
      // o canto: o jeito pedido manda; senão, sorteado (-1 = trave de cima no desenho, 1 = de baixo)
      const canto = sorte() < 0.5 ? -1 : 1, pertoPoste = de[1] < 50 ? -1 : 1;
      let lado = canto, h = cab ? 0.25 : 0.1, zf = 0, curva = 0, vel = VEL.chute;
      if (pl.fin === "cruzado") lado = -pertoPoste;
      if (pl.fin === "angulo" || jeito === "falta") { zf = 0.55; h = jeito === "falta" ? 0.8 : 0.28; curva = (jeito === "falta" ? 0.16 : 0.05) * -lado; }
      if (pl.fin === "rasteiro") h = 0;
      if (pl.fin === "cavadinha") { h = 1.15; zf = 0.12; vel *= 0.55; }
      if (pl.fin === "colocado") { h = 0.15; curva = 0.06 * -lado; vel *= 0.85; }
      if (pl.fin === "forte") vel *= 1.15;
      if (cab) vel *= 0.62;
      if (jeito === "falta") vel *= 0.8;
      const vGol = pl.fin === "cavadinha" ? 50 + canto * 1.2 : 50 + lado * 3.9; // dentro das traves (44,6 a 55,4)
      const g0 = pos(GK, t), verbo = verboChute(jeito, de[0]);
      // dono pode ser nulo na bola parada (pênalti e falta saem do lugar da bola): quem bate é o citado
      const bate = (alvo, hh = h, zz = zf, cv = curva) => { if (dono) fechaPosse(t); const t1 = t + Math.max(MIN.chute, metros(alvo[0] - de[0], alvo[1] - de[1]) / vel / ESCALA); voa(t, t1, de, alvo, "chute", cv, hh, zz); return t1; };
      const nomeQuem = quem ? nome(quem) : "";
      if (res === "gol") {
        const t1 = bate([99.6, vGol]);
        // o goleiro pula atrasado (na cavadinha, pula para o lado e a bola passa pelo meio)
        const salto = pl.fin === "cavadinha" ? g0[1] - canto * 4.5 : g0[1] + (vGol - g0[1]) * 0.55;
        corre(GK, t + 0.1, 97.9, salto, VEL.pique * 1.7);
        R.marcas.push(["gol", +t1.toFixed(2), 99.6, vGol, "A"]);
        fala(t - 0.4, `${nomeQuem} ${verbo}… GOL! A jogada sai exatamente como foi desenhada.`);
        return t1 + 1.6;
      }
      if (res === "defesa") {
        const ponto = [97.5, 50 + (pl.fin === "cavadinha" ? canto : lado) * 3.1];
        corre(GK, t + 0.05, ponto[0], ponto[1], VEL.pique * 1.9); // o goleiro voa no canto
        if (cab || pl.fin === "cavadinha" || jeito === "penalti" || sorte() < 0.35) {
          if (dono) fechaPosse(t);
          const t1 = nasMaos(t, de, GK, vel, curva, Math.min(h, 0.35), Math.min(zf, 0.3));
          R.marcas.push(["defesa", +t1.toFixed(2), ...pos(GK, t1), "D"]);
          fala(t - 0.4, `${nomeQuem} ${verbo}, mas o goleiro ${nome(GK)} defende e segura firme.`);
          return t1 + 0.8;
        }
        const t1 = bate(ponto, Math.min(h, 0.35), Math.min(zf, 0.3));
        R.marcas.push(["defesa", +t1.toFixed(2), ...ponto, "D"]);
        // espalma para o lado: a sobra fica com um defensor
        const sobra = [91.5, lim(ponto[1] + lado * 16, 22, 78)], quemSobra = perto(...sobra, t1, "D");
        if (quemSobra) corre(quemSobra, t1 - 0.35, sobra[0] - 0.6, sobra[1], VEL.pique);
        const t2 = desviaPara(t1, ponto, quemSobra);
        fala(t - 0.4, `${nomeQuem} ${verbo}, mas o goleiro ${nome(GK)} espalma para o lado.`);
        return t2 + 0.5;
      }
      if (res === "trave") {
        const poste = [99.05, lado < 0 ? 44.6 : 55.4];
        const t1 = bate(poste, 0.3, 0.2);
        corre(GK, t + 0.1, 97.7, g0[1] + (poste[1] - g0[1]) * 0.6, VEL.pique * 1.6);
        R.marcas.push(["trave", +t1.toFixed(2), ...poste, "A"]);
        const sobra = [91.5, lim(poste[1] + lado * 12, 22, 78)], quemSobra = perto(...sobra, t1, "D");
        if (quemSobra) corre(quemSobra, t1 - 0.35, ...sobra, VEL.pique);
        const t2 = desviaPara(t1, poste, quemSobra, 0.5);
        fala(t - 0.4, `${nomeQuem} ${verbo} e a bola explode na trave!`);
        return t2 + 0.5;
      }
      // para fora: por cima do travessão ou ao lado da trave
      const porCima = cab || h > 0.3 || zf > 0.3 || sorte() < 0.5;
      const t1 = bate(porCima ? [99.9, vGol] : [99.9, 50 + lado * 8.5], porCima ? 0.6 : 0.1, porCima ? 1.1 : 0);
      corre(GK, t + 0.1, 97.8, g0[1] + ((porCima ? vGol : 50 + lado * 8.5) - g0[1]) * 0.3, VEL.corre);
      fala(t - 0.4, `${nomeQuem} ${verbo}, mas a bola passa ${porCima ? "por cima" : "ao lado da trave"}.`);
      return t1 + 0.6;
    }

    /* ---- jogada corrida ---- */
    function aberta() {
      const baixo = pl.a.saida || pl.a.toques;
      inicia(baixo ? semBolaA : comBola, blocoD);
      const i0 = pl.a.saida ? gkA : pl.volantes[0] ?? pl.meias[0] ?? 0;
      segura("A" + i0, 0);
      fala(0, pl.a.saida ? `${tA} sai jogando desde o goleiro ${nome("A" + gkA)}.` : `${tA} com a bola no meio-campo, ${nome("A" + i0)} organiza.`);
      let t = 0.7;
      if (baixo) t = construcao(t);
      if (pl.a.largos && pl.abertos.length) t = beiradas(t);
      if (pl.a.lateral && pl.laterais.length) t = apoio(t);
      if (pl.a.tabela) t = tabela(t);
      if (pl.a.lanca) t = lancamento(t);
      if (pl.a.infiltra && pl.infiltrador != null) t = infiltra(t);
      if (pl.a.dribla) t = drible(t);
      return finaliza(t);
    }
    // troca de passes desde a defesa: o time sobe junto, em trote, enquanto a bola passa de pé em pé
    function construcao(t) {
      const t0 = t, lado = ladoPedido ?? (sorte() < 0.5 ? 0 : 1);
      SA.forEach((s, i) => { const k = "A" + i; if (s.g !== "G" && k !== dono) corre(k, t + 0.3 + (i % 4) * 0.12, ...comBola(i), VEL.trote); });
      const seq = [];
      if (dono === "A" + gkA) seq.push(doLado(zagA, lado) ?? zagA[0]);
      seq.push(pl.volantes[0], doLado(pl.laterais, lado) ?? pl.volantes[1], pl.meias[0] ?? pl.volantes[1] ?? pl.centro[0]);
      const passou = [];
      for (const i of seq.filter((x, k, l) => x != null && l.indexOf(x) === k)) {
        if ("A" + i === dono) continue;
        t = toque("A" + i, t + 0.45, "passe", (sorte() - 0.5) * 0.06);
        passou.push(nome("A" + i));
      }
      if (passou.length) fala(t0, `Troca de passes desde a defesa: ${junta(passou)} tiram a bola da pressão e o time sobe junto.`);
      return t + 0.3;
    }
    // os pontas abrem pelas beiradas e puxam os laterais; a bola vai para o do lado pedido, já no fim da corrida dele
    function beiradas(t) {
      const ord = [...pl.abertos].sort((x, y) => SA[x].l - SA[y].l), chega = {};
      ord.forEach((i, k) => { const v = ord.length === 2 ? (k === 0 ? 6 : 94) : SA[i].l < 50 ? 6 : 94; chega[i] = corre("A" + i, t, 78, v, VEL.pique, true); });
      latD.forEach((j) => { const z = ult("D" + j); corre("D" + j, t + 0.4, z[1] - 3, z[2] < 50 ? 12 : 88, VEL.corre); });
      if (R.papel[dono] !== "G") { const z = ult(dono); corre(dono, t, Math.min(z[1] + 6, 60), z[2], VEL.trote); }
      fala(t, `${pl.abertos.map((i) => nome("A" + i)).join(" e ")} abrem o campo pelas beiradas e puxam os laterais.`);
      const alvo = doLado(pl.abertos, ladoPedido) ?? pl.abertos[0], sai = Math.max(t + 0.8, chega[alvo] - 1.0);
      const a0 = pos(dono, sai), a1 = pos("A" + alvo, chega[alvo]), longe = metros(a1[0] - a0[0], a1[1] - a0[1]) > 30;
      return toque("A" + alvo, sai, longe ? "alto" : "passe", longe ? 0.05 : 0.03) + 0.25;
    }
    // o lateral passa por fora (ultrapassagem) e, se é para cruzar, recebe na corrida
    function apoio(t) {
      const lado = ladoPedido ?? (pos(dono, t)[1] < 50 ? 0 : 1), i = doLado(pl.laterais, lado) ?? pl.laterais[0], k = "A" + i;
      const chega = corre(k, t, 84, lado === 0 ? 5 : 95, VEL.pique, true);
      R.lateral = k;
      fala(t, `${nome(k)} passa por fora e vira mais um no ataque.`);
      if (pl.a.cruza && pl.quem.cruza == null && dono !== k) return toque(k, Math.max(t + 0.9, chega - 0.8), "passe", 0.03) + 0.1;
      return t + 0.7;
    }
    // tabela: toca na parede, corre para o espaço e recebe de volta de primeira, na frente
    function tabela(t) {
      const t0 = t, i = "A" + (pl.quem.tabela ?? pl.meias[0] ?? +dono.slice(1));
      const jIdx = pl.quem.parede ?? pl.centro[0] ?? pl.meias[1], j = "A" + (jIdx != null && "A" + jIdx !== i ? jIdx : pl.centro[0] ?? 0);
      if (dono !== i) t = toque(i, t + 0.35, "passe") + 0.15;
      const [ui, vi] = pos(i, t), dir = vi < 50 ? 1 : -1;
      corre(j, t - 0.4, Math.min(ui + 8, 86), lim(vi + dir * 7, 8, 92), VEL.corre);
      t = toque(j, t + 0.3, "passe");
      corre(i, t - 0.25, Math.min(ui + 17, 86), lim(vi - dir * 2, 8, 92), VEL.pique, true);
      t = toque(i, t + 0.12, "passe", -dir * 0.04);
      fala(t0, `Tabela entre ${nome(i)} e ${nome(j)}: o toque de primeira quebra a primeira linha.`);
      return t + 0.15;
    }
    // lançamento nas costas da zaga: quem recebe dispara e a bola sobe por cima da defesa
    function lancamento(t) {
      const t0 = t;
      if (pl.quem.lanca != null && dono !== "A" + pl.quem.lanca) t = toque("A" + pl.quem.lanca, t + 0.3, "passe") + 0.2;
      const r = "A" + (pl.infiltrador ?? pl.centro[0] ?? pl.abertos[0] ?? 0), p = pos(r, t);
      const v = ladoPedido === 0 ? 30 : ladoPedido === 1 ? 70 : lim(p[1], 30, 70), chega = corre(r, t, 87, v, VEL.pique, true);
      zagD.forEach((z, n) => corre("D" + z, t + 0.45, 90, v + (n ? 5 : -5), VEL.corre));
      fala(t0, `${nome(dono)} lança nas costas da zaga para ${nome(r)}.`);
      return toque(r, Math.max(t + 0.5, chega - 1.25), "alto", 0.04) + 0.1;
    }
    // o centroavante infiltra entre os zagueiros: os dois fecham nele e abrem a entrada da área
    function infiltra(t) {
      const k = "A" + pl.infiltrador, v = 50 + (ladoPedido === 0 ? -3 : ladoPedido === 1 ? 3 : 0), chega = corre(k, t, 87, v, VEL.pique, true);
      zagD.forEach((z, n) => corre("D" + z, t + 0.3, 89, v + (n === 0 ? -5 : 5), VEL.corre));
      fala(t, `${nome(k)} infiltra entre os zagueiros: os dois fecham nele e a defesa se embola.`);
      R.marcas.push(["confusao", +chega.toFixed(2), 88, v, "A"]);
      if (!pl.a.longe && !pl.a.cruza && dono !== k) return toque(k, Math.max(t + 0.6, chega - 0.7), "passe", 0.02) + 0.1;
      return Math.max(t + 0.8, chega - 0.4);
    }
    // drible: o marcador dá o bote, quem conduz corta para dentro e deixa o marcador para trás
    function drible(t) {
      const t0 = t;
      if (pl.quem.dribla != null && dono !== "A" + pl.quem.dribla) t = toque("A" + pl.quem.dribla, t + 0.3, "passe") + 0.2;
      const k = dono, [u, v] = pos(k, t), dentro = v < 50 ? 1 : -1, j = perto(u + 4, v, t) ?? "D" + (zagD[0] ?? 1);
      corre(j, t, u + 3.5, v, VEL.pique);
      const t1 = corre(k, t + 0.2, u + 2, lim(v + dentro * 6, 6, 94), VEL.corre);
      const t2 = corre(k, t1, Math.min(u + 11, 88), lim(v + dentro * 7, 8, 92), VEL.pique, true);
      corre(j, t1 + 0.05, u + 1.5, lim(v + dentro * 2.5, 4, 96), VEL.trote);
      fala(t0, `${nome(k)} parte para cima, corta ${nome(j)} e passa.`);
      return t2 - 0.25;
    }
    function finaliza(t) {
      if (pl.a.longe && pl.chutador != null) {
        const c = "A" + pl.chutador, vc = 50 + (ladoPedido === 0 ? -8 : ladoPedido === 1 ? 8 : 0), chega = corre(c, t - 0.6, 71, vc, VEL.pique, true);
        fala(t, `Com a zaga embolada, ${nome(c)} chega livre na entrada da área.`);
        if (dono !== c) t = toque(c, Math.max(t + 0.2, chega - 0.55), "passe", 0.02);
        return chute(t + (pl.fin === "primeira" ? 0.02 : 0.16), "longe");
      }
      if (pl.a.cruza) {
        const ab = doLado(pl.abertos, ladoPedido) ?? pl.abertos[0], la = doLado(pl.laterais, ladoPedido ?? 1) ?? pl.laterais[0];
        const c = pl.quem.cruza != null ? "A" + pl.quem.cruza : R.lateral ?? (ab != null ? "A" + ab : la != null ? "A" + la : dono);
        if (dono !== c) t = toque(c, t + 0.3, "passe") + 0.1;
        const lado = ladoPedido ?? (pos(c, t)[1] < 50 ? 0 : 1), fundo = corre(c, t, 93.5, lado === 0 ? 7 : 93, VEL.corre); // o lado pedido manda
        const alvo = "A" + (pl.quem.cabeca ?? pl.quem.chute ?? pl.infiltrador ?? pl.centro[0] ?? pl.meias[0] ?? 0);
        const det = ["primeiro", "segundo", "marca"].includes(pl.bpd) ? pl.bpd : null;
        const ponto = det === "primeiro" ? [93.8, lado === 0 ? 45.5 : 54.5] : det === "segundo" ? [92.6, lado === 0 ? 57 : 43] : det === "marca" ? [89, 50] : [91.4, lado === 0 ? 51.5 : 48.5];
        const sai = fundo - 0.1, chegaBola = sai + metros(ponto[0] - 93.5, ponto[1] - (lado === 0 ? 7 : 93)) / VEL.cruz / ESCALA;
        // o alvo ataca o ponto na hora certa; outro atacante vai na outra trave; o zagueiro acompanha
        corre(alvo, chegaBola - 1.15, ...ponto, VEL.pique, true);
        const outro = [pl.infiltrador, ...pl.centro, ...pl.meias].filter((i) => i != null).map((i) => "A" + i).find((k) => k !== alvo && k !== c);
        if (outro) corre(outro, chegaBola - 1.3, det === "segundo" ? 93.6 : 92.6, det === "segundo" ? (lado === 0 ? 46 : 54) : lado === 0 ? 58 : 42, VEL.pique);
        const marc = zagD.length ? "D" + zagD[0] : perto(...ponto, sai);
        if (marc) corre(marc, chegaBola - 1.1, ponto[0] + 1.6, ponto[1] + (lado === 0 ? 1.5 : -1.5), VEL.corre);
        fala(t, `${nome(c)} chega à linha de fundo e cruza ${det === "primeiro" ? "fechado na primeira trave" : det === "segundo" ? "no segundo pau" : det === "marca" ? "na marca do pênalti" : "na área"}.`);
        // cruzamento com efeito para dentro (a bola foge do goleiro e vai na direção do gol)
        t = toque(alvo, sai, "cruz", lado === 0 ? -0.1 : 0.1);
        return chute(t + 0.03, pl.a.cabeca ? "cabecada" : pl.fin === "voleio" ? "voleio" : "area");
      }
      if (pl.infiltrador != null && dono !== "A" + pl.infiltrador) t = toque("A" + pl.infiltrador, t + 0.2, "passe") + 0.08;
      return chute(t + 0.15, "area");
    }

    /* ---- bolas paradas ---- */
    // marcação por ordem de função: quem costuma ir na área, na barreira e no contra-ataque
    const ordemD = (prior) => SD.map((s, i) => [s, i]).filter(([s]) => s.g !== "G").sort((x, y) => ((prior.findIndex((re) => re.test(x[0].role)) + 99) % 100) - ((prior.findIndex((re) => re.test(y[0].role)) + 99) % 100)).map(([, i]) => "D" + i);
    const P_AREA = [/^ZAG$/, /^(VOL|MC)$/, /^(LD|LE|ALD|ALE)$/, /^(MEI|ME|MD)$/, /^(PE|PD)$/, /^(CA|SA)$/];
    function escanteio() {
      const lado = ladoPedido ?? (sorte() < 0.5 ? 0 : 1), canto = [98.75, lado === 0 ? 2.2 : 97.8];
      const pontas = papelA(/^(PE|PD|ME|MD|MEI)$/);
      const cob = "A" + (pl.quem.cobra ?? doLado(pontas, lado) ?? pl.meias[0] ?? pontas[0] ?? 0);
      const cab = "A" + (pl.quem.cabeca ?? pl.quem.chute ?? zagA[0] ?? pl.centro[0] ?? 0);
      // quem ataca: zagueiros e centroavante na área, meias na entrada, dois fazem a cobertura atrás
      const area = [cab, ...[...zagA, ...pl.centro].map((i) => "A" + i)].filter((k, n, l) => k !== cob && l.indexOf(k) === n).slice(0, 4);
      const SLOT_AREA = [[87.8, lado === 0 ? 47 : 53], [88.6, lado === 0 ? 55 : 45], [86.4, 50], [90.4, lado === 0 ? 59 : 41]];
      const SLOT_FORA = [[81.5, 36], [80.5, 64], [82.5, 50]], SLOT_ATRAS = [[64, 32], [62, 68], [55, 50], [50, 30], [50, 70]];
      const ini = {};
      let nf = 0, na = 0;
      SA.forEach((s, i) => {
        const k = "A" + i;
        if (k === cob) ini[k] = [97, lado === 0 ? 4.6 : 95.4];
        else if (s.g === "G") ini[k] = [6, 50];
        else if (area.includes(k)) ini[k] = SLOT_AREA[area.indexOf(k)];
        else if (/^(MEI|MC|ME|MD|PE|PD|VOL)$/.test(s.role) && nf < 3) ini[k] = SLOT_FORA[nf++];
        else ini[k] = SLOT_ATRAS[na++ % SLOT_ATRAS.length];
      });
      // quem defende: um marcador para cada atacante da área, zona na pequena área, dois na entrada e um lá na frente
      const ord = ordemD(P_AREA), marca = {}, iniD = {};
      area.forEach((k, n) => { const d = ord[n]; if (d) { marca[k] = d; iniD[d] = [ini[k][0] + 1.4, ini[k][1] + (n % 2 ? 0.9 : -0.9)]; } });
      const ZONA = [[98.2, lado === 0 ? 45.6 : 54.4], [95.6, lado === 0 ? 49 : 51], [94.6, lado === 0 ? 56 : 44], [84.5, 44], [84.5, 57], [62, 48]];
      ord.slice(area.length).forEach((d, n) => { iniD[d] = ZONA[n] || [70, 30 + n * 8]; });
      iniD[GK] = [98.4, lado === 0 ? 51.5 : 48.5];
      inicia((i) => ini["A" + i], (i) => iniD["D" + i]);
      fala(0, `Escanteio para o ${tA} pela ${lado === 0 ? "esquerda" : "direita"}: ${nome(cob)} vai para a bola.`);
      const tc = 1.7;
      corre(cob, 0.7, canto[0] - 0.6, canto[1] + (lado === 0 ? 1 : -1), VEL.trote);
      const det = ["curto", "primeiro", "segundo", "marca"].includes(pl.bpd) ? pl.bpd : ["primeiro", "segundo", "marca"][Math.floor(sorte() * 3)];
      const ponto = det === "primeiro" ? [95.4, lado === 0 ? 45.2 : 54.8] : det === "segundo" ? [93.2, lado === 0 ? 57.5 : 42.5] : [89.3, 50];
      let t = tc, de = canto;
      if (det === "curto") {
        // escanteio curto: um companheiro vem, recebe e devolve; o cobrador cruza da entrada da área
        const ap = Object.keys(ini).find((k) => ini[k] === SLOT_FORA[0]) || "A" + (pl.meias[0] ?? 0);
        corre(ap, 0.6, 95.5, lado === 0 ? 9 : 91, VEL.corre);
        t = daBola(canto, tc, ap, "passe");
        corre(cob, tc + 0.1, 93.5, lado === 0 ? 12 : 88, VEL.corre);
        t = toque(cob, t + 0.35, "passe") + 0.15;
        fala(tc - 0.2, `${nome(cob)} cobra curto, tabela com ${nome(ap)} e cruza da entrada da área.`);
        de = null;
      } else fala(tc - 0.2, `${nome(cob)} cobra ${det === "primeiro" ? "fechado, na primeira trave" : det === "segundo" ? "no segundo pau" : "na marca do pênalti"}.`);
      // a corrida de quem cabeceia: sai da marcação na hora certa; o marcador vai junto; o goleiro dá um passo
      const origem = de || pe(R, dono, t), voo = metros(ponto[0] - origem[0], ponto[1] - origem[1]) / VEL.cruz / ESCALA;
      corre(cab, t + voo - 1.05, ...ponto, VEL.pique, true);
      if (marca[cab]) corre(marca[cab], t + voo - 1.0, ponto[0] + 1.3, ponto[1] + (lado === 0 ? 0.9 : -0.9), VEL.corre);
      area.filter((k) => k !== cab).forEach((k, n) => corre(k, t - 0.1 + n * 0.1, n % 2 ? 94.5 : 91, n % 2 ? (lado === 0 ? 58 : 42) : 47 + n * 3, VEL.corre));
      corre(GK, t + 0.2, 97.7, 50 + (ponto[1] - 50) * 0.35, VEL.corre);
      t = de ? daBola(canto, t, cab, "cruz", lado === 0 ? -0.12 : 0.12) : toque(cab, t, "cruz", lado === 0 ? -0.1 : 0.1);
      return chute(t + 0.03, pl.fin === "voleio" ? "voleio" : pl.quem.chute != null && pl.quem.cabeca == null ? "area" : "cabecada");
    }
    function falta() {
      const direto = pl.bpd !== "area";
      const ladoF = ladoPedido ?? (direto ? null : sorte() < 0.5 ? 0 : 1);
      const bolaP = direto ? [74.5, ladoF === 0 ? 41 : ladoF === 1 ? 59 : 50] : [80, ladoF === 0 ? 16 : 84];
      const cob = "A" + (pl.quem.cobra ?? pl.quem.chute ?? pl.meias[0] ?? pl.centro[0] ?? 0);
      // a barreira a 9,15 m, entre a bola e o gol (no direto, cobrindo a trave mais perto)
      const alvoB = direto ? [99.05, bolaP[1] < 50 ? 46.5 : bolaP[1] > 50 ? 53.5 : 47.5] : [99.05, 50];
      const mu = (alvoB[0] - bolaP[0]) * 1.05, mv = (alvoB[1] - bolaP[1]) * 0.68, dm = Math.hypot(mu, mv), ux = mu / dm, uy = mv / dm;
      const centro = [bolaP[0] + (ux * 9.15) / 1.05, bolaP[1] + (uy * 9.15) / 0.68], nb = direto ? 4 : 2;
      const ord = ordemD([/^(PE|PD|CA|SA)$/, /^(MEI|ME|MD)$/, /^(VOL|MC)$/, /^(LD|LE|ALD|ALE)$/, /^ZAG$/]), iniD = {}, ini = {};
      ord.slice(0, nb).forEach((d, n) => { const o = (n - (nb - 1) / 2) * 0.75; iniD[d] = [centro[0] + (-uy * o) / 1.05, centro[1] + (ux * o) / 0.68]; });
      const atacantes = SA.map((s, i) => "A" + i).filter((k) => k !== cob && R.papel[k] !== "G");
      const SLOT = direto ? [[85, 44], [85, 56], [88, 50], [83, 62], [70, 50], [60, 30], [60, 70], [50, 50], [45, 40]] : [[88, 44], [89.5, 52], [87, 58], [90.5, 48], [80, 40], [80, 60], [62, 35], [62, 65], [52, 50]];
      atacantes.forEach((k, n) => { ini[k] = SLOT[n] || [55, 50]; });
      ini[cob] = [bolaP[0] - 2.6, bolaP[1] + (bolaP[1] <= 50 ? -1.6 : 1.6)];
      ini["A" + gkA] = [6, 50];
      ord.slice(nb).forEach((d, n) => { const a = atacantes[n]; iniD[d] = a ? [ini[a][0] + 1.3, ini[a][1] + (n % 2 ? 0.8 : -0.8)] : [70, 50]; });
      // o goleiro fica do lado que a barreira não cobre
      iniD[GK] = [98.3, direto ? (alvoB[1] < 50 ? 52.6 : 47.4) : 50];
      inicia((i) => ini["A" + i], (i) => iniD["D" + i]);
      fala(0, `Falta para o ${tA} ${direto ? "na entrada da área" : "pelo lado do campo"}: ${nome(cob)} ajeita a bola e a barreira se forma.`);
      const tc = 1.9;
      corre(cob, tc - 0.75, bolaP[0] - 0.7, bolaP[1] + (bolaP[1] <= 50 ? -0.3 : 0.3), VEL.corre);
      if (direto) {
        R.marcas.push(["barreira", +tc.toFixed(2), centro[0], centro[1], "D"]);
        return chute(tc, "falta", bolaP, cob);
      }
      const alvo = "A" + (pl.quem.cabeca ?? zagA[0] ?? pl.centro[0] ?? 0), ponto = [92.4, 50 + (ladoF === 0 ? -2 : 2)];
      const voo = metros(ponto[0] - bolaP[0], ponto[1] - bolaP[1]) / VEL.cruz / ESCALA;
      corre(alvo, tc + voo - 1.05, ...ponto, VEL.pique, true);
      fala(tc - 0.2, `${nome(cob)} levanta na área.`);
      const t = daBola(bolaP, tc, alvo, "cruz", ladoF === 0 ? -0.1 : 0.1);
      return chute(t + 0.03, "cabecada");
    }
    function penalti() {
      const marca = [88.6, 50], cob = "A" + (pl.quem.cobra ?? pl.quem.chute ?? pl.centro[0] ?? pl.meias[0] ?? 0);
      // todos fora da área e da meia-lua; o goleiro na linha
      const fora = [[80.5, 30], [80.5, 70], [79, 40], [79, 60], [81.5, 22], [81.5, 78], [72, 50], [60, 35], [60, 65], [50, 50]];
      let n = 0;
      inicia((i) => ("A" + i === cob ? [85.6, 48.6] : SA[i].g === "G" ? [6, 50] : fora[n++ % fora.length].map((x, j) => x + (j ? 1.2 : 0))), (i) => (SD[i].g === "G" ? [98.7, 50] : fora[i % fora.length].map((x, j) => x + (j ? -1.2 : 0.6))));
      fala(0, `Pênalti para o ${tA}! ${nome(cob)} pega a bola e ajeita na marca.`);
      const tc = 2.1;
      corre(cob, tc - 0.85, marca[0] - 0.9, 49.6, VEL.corre);
      // depois da batida, todo mundo entra na área atrás do rebote
      SA.forEach((s, i) => { const k = "A" + i; if (k !== cob && s.g !== "G" && pos(k, 0)[0] > 70) corre(k, tc + 0.15, 88 + (i % 3), 40 + (i * 7) % 20, VEL.pique); });
      SD.forEach((s, i) => { const k = "D" + i; if (s.g !== "G" && pos(k, 0)[0] > 70) corre(k, tc + 0.15, 90 + (i % 3), 38 + (i * 5) % 24, VEL.pique); });
      return chute(tc, "penalti", marca, cob);
    }

    /* ---- pressão na saída de bola e contra-ataque como jogada principal ---- */
    function pressao() {
      // o adversário sai jogando lá atrás (no quadro de quem ataca, perto do gol dele) e quem ataca marca em cima
      inicia((i) => { const s = SA[i]; return s.g === "G" ? [10, 50] : [Math.min(86, s.da + 4), 50 + (s.l - 50) * 0.9]; },
        (i) => { const s = SD[i]; return s.g === "G" ? [96.5, 50] : [100 - Math.max(8, s.dd + 2), 100 - s.l]; });
      const zag = "D" + (zagD[ladoPedido === 1 ? zagD.length - 1 : 0] ?? 1), vol = "D" + (papelD(/^(VOL|MC)$/)[0] ?? 5);
      segura(GK, 0);
      fala(0, `${tD} tenta sair jogando e o ${tA} marca em cima.`);
      let t = toque(zag, 0.8, "passe");
      const caca = "A" + (pl.centro[0] ?? pl.abertos[0] ?? 0), pz = pos(zag, t);
      corre(caca, 0.9, pz[0] - 2.4, pz[1] + (pz[1] < 50 ? 1.5 : -1.5), VEL.pique, true);
      // o passe para o volante sai apertado e o meia lê a jogada: corta no meio do caminho
      const rouba = "A" + (pl.quem.dribla ?? pl.meias[0] ?? pl.volantes[0] ?? 0), pv = pos(vol, t + 0.6), meio = [(pz[0] + pv[0]) / 2 - 1, (pz[1] + pv[1]) / 2];
      const chegaR = corre(rouba, t - 0.2, ...meio, VEL.pique, true);
      t = toque(rouba, Math.max(t + 0.55, chegaR - 0.35), "passe");
      fala(t - 0.6, `${nome(caca)} pressiona ${nome(zag)}, o passe sai apertado e ${nome(rouba)} rouba no campo de ataque.`);
      R.roubada = true;
      // roubou: ataca rápido; o centroavante (ou o infiltrador) entra na área para receber
      const fin = "A" + (pl.infiltrador ?? pl.centro[0] ?? 0), alvoFin = fin === rouba ? null : fin;
      const pr = pos(rouba, t);
      corre(rouba, t, Math.min(pr[0] + 6, 84), pr[1] + (50 - pr[1]) * 0.4, VEL.pique);
      if (alvoFin) { const ch = corre(alvoFin, t, 89, 50 + (pr[1] < 50 ? 3 : -3), VEL.pique, true); t = toque(alvoFin, Math.max(t + 0.7, ch - 0.6), "passe", 0.02); }
      else t += 0.9;
      return chute(t + 0.12, "area");
    }
    function contragolpe() {
      // começa com o adversário atacando, perto da área de quem vai contra-atacar
      inicia((i) => { const s = SA[i]; return [Math.max(4, s.dd - 2), 50 + (s.l - 50) * 0.82]; }, (i) => { const s = SD[i]; return s.g === "G" ? [94, 50] : [100 - s.da + 6, 100 - s.l]; });
      const lado = ladoPedido ?? (sorte() < 0.5 ? 0 : 1), nomeL = lado === 0 ? "esquerda" : "direita";
      const comD = "D" + (papelD(/^(MEI|MC)$/)[0] ?? papelD(/^(VOL)$/)[0] ?? 5), caD = "D" + (papelD(/^(CA|SA)$/)[0] ?? 10);
      segura(comD, 0);
      fala(0, `${tD} ataca e chega perto da área do ${tA}.`);
      // o passe para o centroavante deles é lido pelo volante (ou zagueiro), que rouba
      const ladrao = "A" + (pl.volantes[0] ?? zagA[0] ?? 0), pc = pos(caD, 1.2), meio = [(pos(comD, 1)[0] + pc[0]) / 2, (pos(comD, 1)[1] + pc[1]) / 2];
      const ch = corre(ladrao, 0.5, ...meio, VEL.pique);
      let t = toque(ladrao, Math.max(0.9, ch - 0.3), "passe");
      R.roubada = true;
      // quem puxa o contra-ataque dispara pelo lado pedido; os outros acompanham; quem atacava volta correndo
      const pontas = papelA(/^(PE|PD|ME|MD|ALE|ALD)$/);
      const corredor = "A" + (pl.abertos.length ? doLado(pl.abertos, lado) ?? pl.abertos[0] : doLado(pontas, lado) ?? pl.centro[0] ?? 0);
      const ca = "A" + (pl.centro[0] ?? pl.meias[0] ?? 0);
      fala(t - 0.3, `${nome(ladrao)} rouba e o ${tA} sai em velocidade pela ${nomeL}!`);
      const ch2 = corre(corredor, t - 0.2, 58, lado === 0 ? 12 : 88, VEL.pique, true);
      if (ca !== corredor) corre(ca, t, 62, 50 + (lado === 0 ? 6 : -6), VEL.pique, true);
      SD.forEach((s, i) => { const k = "D" + i; if (s.g === "G") return; const p = pos(k, t); corre(k, t + 0.3 + (i % 3) * 0.12, Math.min(94, p[0] + 34), p[1] + (50 - p[1]) * 0.2, VEL.pique); });
      t = toque(corredor, Math.max(t + 0.35, ch2 - 1.1), "alto", lado === 0 ? 0.05 : -0.05);
      // conduz em velocidade até a área
      const t2 = corre(corredor, t, 84, lado === 0 ? 22 : 78, VEL.pique, true);
      if (ca !== corredor) {
        const chCa = corre(ca, t, 90, 50 + (lado === 0 ? -2 : 2), VEL.pique, true);
        fala(t, `${nome(corredor)} conduz em velocidade e acha ${nome(ca)} na área.`);
        t = toque(ca, Math.max(t2 - 0.2, chCa - 0.6), "passe", 0.02);
      } else t = t2;
      return chute(t + 0.1, "area");
    }

    /* ---- contra-ataque depois da falha ---- */
    function contra(t) {
      // a brecha: o corredor com menos gente de quem atacou, na metade dele
      const corredor = [0, 0, 0];
      SA.forEach((s, i) => { if (s.g === "G") return; const [u, v] = pos("A" + i, t); if (u < 55) corredor[v < 34 ? 0 : v < 67 ? 1 : 2]++; });
      const lado = corredor.indexOf(Math.min(...corredor)), vAlvo = [18, 50, 82][lado], nomeLado = ["esquerdo", "central", "direito"][lado];
      R.brecha = { lado: nomeLado, defensores: corredor[lado] };
      fala(t, `A bola é do ${tD}. A brecha: no lado ${nomeLado} do campo do ${tA} ${["não ficou ninguém", "ficou só 1 jogador"][corredor[lado]] || `ficaram só ${corredor[lado]} jogadores`}, porque o time subiu para a jogada.`);
      // a bola saiu: tiro de meta rápido (a bola volta para o goleiro e ele repõe)
      if (!dono || dono[0] === "A") {
        const saiu = ultimaBola();
        corre(GK, t, 95, 50, VEL.trote);
        parada(tb, t + 0.25, saiu);
        const t1 = desviaPara(t + 0.25, saiu, GK, 0.6);
        t = t1;
      }
      const rapI = SD.map((s, i) => [s, i]).filter(([s]) => s.g === "F").sort((x, y) => Math.abs(100 - x[0].l - vAlvo) - Math.abs(100 - y[0].l - vAlvo))[0]?.[1] ?? 0, rap = "D" + rapI;
      const t0 = t + 0.25;
      corre(rap, t0 - 0.3, 46, vAlvo, VEL.pique, true);
      // quem atacou volta correndo
      SA.forEach((s, i) => { const k = "A" + i; if (s.g === "G") return; const [u, v] = pos(k, t0); corre(k, t0 + 0.25 + (i % 3) * 0.1, Math.max(16, u - 36), v + (50 - v) * 0.15, VEL.pique); });
      let t1 = toque(rap, t0 + 0.35, "alto", 0.03);
      const quemSubiu = [pl.abertos.length ? "os jogadores abertos" : "", pl.chutador != null ? "o volante que subiu para chutar" : "", pl.a.lateral ? "o lateral" : ""].filter(Boolean);
      fala(t0 + 0.3, `Bola longa para ${nome(rap)}, que dispara pelo lado ${nomeLado}: o melhor caminho contra essa jogada é atacar o espaço que ${quemSubiu.length ? quemSubiu.join(" e ") + (quemSubiu.length > 1 || quemSubiu[0].startsWith("os ") ? " deixaram" : " deixou") : "o time deixou ao subir"}.`);
      const fim = vAlvo + (vAlvo < 50 ? 10 : vAlvo > 50 ? -10 : 0);
      const t2 = corre(rap, t1, 15, fim, VEL.pique, true);
      corre("A" + gkA, t2 - 1, 7, 50 + (fim - 50) * 0.25, VEL.corre); // o goleiro sai do gol
      const conta = sorte() < 0.4, tc = t2 - 0.15, alvo = conta ? [0.4, 50 + (fim < 50 ? 3.5 : -3.5)] : [2.4, 50 + (fim < 50 ? 2 : -2)];
      fechaPosse(tc);
      const de = pe(R, rap, tc);
      let t3;
      if (conta) { t3 = tc + Math.max(MIN.chute, metros(alvo[0] - de[0], alvo[1] - de[1]) / VEL.chute / ESCALA); voa(tc, t3, de, alvo, "chute", 0, 0.12, 0); R.marcas.push(["gol", +t3.toFixed(2), ...alvo, "D"]); }
      else { corre("A" + gkA, tc, alvo[0] + 0.6, alvo[1], VEL.pique * 1.8); t3 = nasMaos(tc, de, "A" + gkA, VEL.chute, 0, 0.12, 0); R.marcas.push(["defesa", +t3.toFixed(2), ...pos("A" + gkA, t3), "A"]); }
      fala(tc - 0.3, conta ? `${nome(rap)} finaliza na saída do goleiro… GOL de contra-ataque!` : `${nome(rap)} finaliza e o goleiro salva: o susto mostra o risco de subir tanta gente.`);
      return t3 + (conta ? 1.5 : 0.8);
    }

    /* ---- monta o filme ---- */
    let t = pl.bp === "escanteio" ? escanteio() : pl.bp === "falta" ? falta() : pl.bp === "penalti" ? penalti() : pl.a.contragolpe ? contragolpe() : pl.a.pressao ? pressao() : aberta();
    if (pl.contra && R.resultado !== "gol") t = contra(t);
    R.dur = +(t + 0.6).toFixed(2);
    if (dono) fechaPosse(R.dur); else parada(tb, R.dur, ultimaBola());
    // o marcador mais perto pressiona quem conduz a bola viva (o goleiro com a bola nas mãos fica de fora)
    for (const s of R.bola) {
      if (s.tipo !== "posse" || s.viva === false || s.t1 - s.t0 < 0.45 || R.papel[s.k] === "G") continue;
      const p = pos(s.k, s.t0), j = perto(p[0], p[1], s.t0, s.k[0] === "A" ? "D" : "A");
      if (j) { const q = pos(j, s.t0); if (metros(q[0] - p[0], q[1] - p[1]) < 15) R.pressao.push([s.t0, s.t1, j, s.k]); }
    }
    R.falas.sort((x, y) => x[0] - y[0]);
    return R;
  }

  /* ---------- 3. estado: onde está cada um no instante t ---------- */
  const EASE = { passe: (k) => 1 - (1 - k) ** 1.9, alto: (k) => k * (1.1 - 0.1 * k), cruz: (k) => k * (1.12 - 0.12 * k), chute: (k) => 1 - (1 - k) ** 1.3, desvio: (k) => 1 - (1 - k) ** 2 };
  function bolaEm(rot, t) {
    const S = rot.bola;
    if (!S.length) return [50, 50, 0, null];
    let s = S[S.length - 1];
    if (t < S[0].t0) s = S[0]; else for (const x of S) if (t < x.t1) { s = x; break; }
    if (s.tipo === "posse") { const p = pe(rot, s.k, lim(t, s.t0, s.t1)); return [p[0], p[1], 0, s.k]; }
    if (s.tipo === "parada") return [s.de[0], s.de[1], 0, null];
    const k = lim((t - s.t0) / (s.t1 - s.t0 || 1), 0, 1), e = (EASE[s.tipo] || EASE.passe)(k);
    const cu = (s.de[0] + s.para[0]) / 2 + s.cu, cv = (s.de[1] + s.para[1]) / 2 + s.cv, a = (1 - e) ** 2, b = 2 * (1 - e) * e, c = e * e;
    return [a * s.de[0] + b * cu + c * s.para[0], a * s.de[1] + b * cv + c * s.para[1], s.h * 4 * k * (1 - k) + (s.zf || 0) * k, null];
  }
  // quanto o jogador está livre para acompanhar o time (0 = está numa corrida combinada ou com a bola)
  function peso(ws, t) {
    if (!ws) return 1;
    let b = 0;
    for (const [a, z] of ws) if (t > a - 0.8 && t < z + 1.1) b = Math.max(b, suave(a - 0.8, a, t) * (1 - suave(z, z + 1.1, t)));
    return 1 - b;
  }
  function estado(rot, t) {
    const atk = rot.lado, def = atk === "a" ? "b" : "a", inv = atk === "b";
    const B = bolaEm(rot, t);
    // a bola que o time "lê": com o atraso de quem reage (média do último meio segundo)
    let su = B[0], sv = B[1];
    for (let i = 1; i < 4; i++) { const b = bolaEm(rot, t - i * 0.2); su += b[0]; sv += b[1]; }
    const bu = su / 4, bv = sv / 4, f = {};
    for (const k in rot.ancora) {
      const [u0, v0] = trilha(rot.ancora[k], t), w = peso(rot.ocupa[k], t), g = rot.papel[k], A = k[0] === "A";
      let du, dv;
      if (g === "G") { if (A) { du = Math.max(0, bu - 50) * 0.12; dv = (bv - 50) * 0.08; } else { du = -Math.max(0, bu - 80) * 0.14; dv = lim((bv - 50) * 0.3, -5, 5); } }
      else if (A) { du = (bu - 50) * 0.16; dv = (bv - 50) * 0.14; }
      else { du = (bu - 50) * 0.12; dv = (bv - v0) * 0.22 + (bv - 50) * 0.05; }
      const h = fase(k) * 6.283, s = 0.22 * w;
      let u = u0 + w * du + Math.sin(t * 1.6 + h) * s, v = v0 + w * dv + Math.cos(t * 1.25 + h) * s * 1.4;
      // o marcador mais perto pressiona quem conduz (do lado do próprio gol)
      for (const [p0, p1, kp, ka] of rot.pressao) {
        if (kp !== k || t < p0 - 0.6 || t > p1 + 0.9) continue;
        const q = suave(p0 - 0.6, p0 + 0.6, t) * (1 - suave(p1, p1 + 0.9, t)) * w, alvo = trilha(rot.ancora[ka], t); // o corpo de quem conduz (a bola vai e volta nos toques)
        let ou = (alvo[0] + 3.2 * (ka[0] === "A" ? 1 : -1) - u) * 0.8, ov = (alvo[1] - v) * 0.7;
        const tam = metros(ou, ov);
        if (tam > 6) { ou *= 6 / tam; ov *= 6 / tam; }
        u += ou * q; v += ov * q;
      }
      u = lim(u, 1, 99); v = lim(v, 2.5, 97.5);
      f[(A ? atk : def) + k.slice(1)] = inv ? [100 - u, 100 - v] : [u, v];
    }
    const x = lim(inv ? 100 - B[0] : B[0], 0, 100), y = lim(inv ? 100 - B[1] : B[1], 0, 100);
    return { f, bola: [x, y, Math.max(0, B[2])], dono: B[3] ? (B[3][0] === "A" ? atk : def) + B[3].slice(1) : null };
  }
  // marcas e setas no desenho do campinho (o roteiro guarda no quadro de quem ataca)
  const noCampo = (rot, u, v) => (rot.lado === "b" ? [100 - u, 100 - v] : [u, v]);
  const ladoDe = (rot, quem) => (quem === "A" ? rot.lado : rot.lado === "a" ? "b" : "a");

  /* ---------- 4. animar no campinho ---------- */
  let rodando = 0;
  function anima(board, rot, lista, vel = 1, opc = {}) {
    cancelAnimationFrame(rodando);
    const campo = board.querySelector(".board");
    if (!campo) return;
    const pega = (cls, tag = "i") => { let e = campo.querySelector(`:scope > .${cls}`); if (!e) { e = document.createElement(tag); e.className = cls; e.setAttribute("aria-hidden", "true"); campo.appendChild(e); } return e; };
    const fx = pega("jd-fx", "canvas"), sombra = pega("jd-sombra"), bolaEl = pega("jd-bola"), golEl = pega("jd-gol", "b");
    golEl.textContent = "GOL!"; golEl.hidden = true;
    const els = {};
    board.querySelectorAll(".bt").forEach((el) => { els[el.dataset.side + el.dataset.i] = el; el.classList.add("jd-anim"); });
    // de onde cada ficha sai: a posição em que está agora (a jogada começa sem pulo)
    const de = {};
    for (const [k, el] of Object.entries(els)) de[k] = [parseFloat(el.style.left) || 50, parseFloat(el.style.top) || 50];
    const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const falasEl = lista ? [...lista.querySelectorAll("li")] : [], cap = board.querySelector(".board-cap");
    const css = getComputedStyle(board), cor = { a: css.getPropertyValue("--ca").trim() || "#e5484d", b: css.getPropertyValue("--cb").trim() || "#3e63dd" };
    const marcas = rot.marcas.map(([tipo, tm, u, v, q]) => [tipo, tm, ...noCampo(rot, u, v), ladoDe(rot, q)]);
    const chaveCampo = (k) => ladoDe(rot, k[0]) + k.slice(1);
    const setas = rot.setas.map(([s0, s1, k, a, b]) => [s0, s1, ladoDe(rot, k[0]), noCampo(rot, ...a), noCampo(rot, ...b), chaveCampo(k)]);
    const g = fx.getContext("2d");
    let W = 0, H = 0, dpr = 1, ultFala = -2, tAnt = null;
    const antes = {}, rastro = [];
    const t0 = performance.now();
    const passo = (agora) => {
      const real = (agora - t0) / 1000, t = reduz ? rot.dur : Math.min(rot.dur, real * vel), E = estado(rot, t), ent = reduz ? 1 : suave(0, 0.85, real);
      // só os protagonistas do lance mostram o nome (quem tem a bola, quem vai receber e quem faz a corrida combinada);
      // os outros ficam só com o número, como nos gráficos da TV — na área cheia, os nomes não se encavalam
      const atores = new Set(E.dono ? [E.dono] : []);
      if (t < rot.dur) {
        const sg = rot.bola.findIndex((x) => t < x.t1), prox = sg >= 0 ? rot.bola.slice(sg).find((x) => x.tipo === "posse") : null;
        if (prox) atores.add(chaveCampo(prox.k));
        for (const st of setas) if (t >= st[0] - 0.2 && t <= st[1] + 0.4) atores.add(st[5]);
      }
      for (const k in els) {
        const p = E.f[k];
        if (!p) continue;
        const el = els[k], x = de[k][0] + (p[0] - de[k][0]) * ent, y = de[k][1] + (p[1] - de[k][1]) * ent;
        el.style.left = `${x.toFixed(2)}%`; el.style.top = `${y.toFixed(2)}%`;
        el.classList.toggle("jd-dono", E.dono === k);
        el.classList.toggle("jd-mudo", t < rot.dur && !reduz && !atores.has(k));
      }
      // a bola sobe na tela e cresce com a altura; a sombra fica no chão e se afasta
      const [bx, by, bz] = E.bola;
      bolaEl.style.left = `${bx.toFixed(2)}%`; bolaEl.style.top = `${(by - bz * 4.2).toFixed(2)}%`;
      bolaEl.style.transform = `translate(-50%, -50%) scale(${(1 + bz * 0.42).toFixed(3)})`;
      bolaEl.style.opacity = ent.toFixed(2);
      sombra.style.left = `${bx.toFixed(2)}%`; sombra.style.top = `${by.toFixed(2)}%`;
      sombra.style.opacity = (ent * 0.6 * (1 - Math.min(0.7, bz * 0.55))).toFixed(2);
      sombra.style.transform = `translate(-50%, -50%) scale(${(1 + bz * 0.3).toFixed(3)})`;
      if (!reduz) efeitos(t, E, bx, by, bz);
      // a narração: o trecho do momento aparece logo abaixo do campinho
      let idx = -1;
      for (let i = 0; i < rot.falas.length; i++) if (rot.falas[i][0] <= t) idx = i;
      if (idx !== ultFala) {
        ultFala = idx;
        falasEl.forEach((li) => li.classList.toggle("on", +li.dataset.t <= t));
        if (cap && idx >= 0) cap.textContent = rot.falas[idx][1];
      }
      if (t >= rot.dur) falasEl.forEach((li) => li.classList.toggle("on", +li.dataset.t <= t + 0.01));
      // GOL!: aparece no gol e some depois
      const gol = marcas.find(([tipo, tm]) => tipo === "gol" && t >= tm && t < tm + 1.6);
      golEl.hidden = !gol;
      if (gol) { golEl.style.left = `${lim(gol[2], 10, 90)}%`; golEl.style.top = `${gol[3]}%`; golEl.style.setProperty("--gc", cor[gol[4]]); }
      if (t < rot.dur && board.isConnected) rodando = requestAnimationFrame(passo);
      else { g.clearRect(0, 0, fx.width, fx.height); golEl.hidden = true; opc.fim?.(); }
    };
    // camada de efeitos (canvas por cima do gramado, por baixo das fichas)
    function efeitos(t, E, bx, by, bz) {
      const w = campo.clientWidth, h = campo.clientHeight, d = Math.min(2, devicePixelRatio || 1);
      if (w !== W || h !== H || d !== dpr) { W = w; H = h; dpr = d; fx.width = Math.round(w * d); fx.height = Math.round(h * d); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      const X = (x) => (x / 100) * W, Y = (y) => (y / 100) * H, dt = tAnt == null ? 0 : t - tAnt;
      tAnt = t;
      g.lineCap = "round";
      // 1. a seta da corrida combinada aparece quando ela começa e some
      for (const [s0, , q, a, b] of setas) {
        if (t < s0 || t > s0 + 1.3) continue;
        const al = suave(s0, s0 + 0.2, t) * (1 - suave(s0 + 0.75, s0 + 1.3, t));
        const ax = X(a[0]), ay = Y(a[1]), bxp = X(b[0]), byp = Y(b[1]), ang = Math.atan2(byp - ay, bxp - ax), cab = Math.max(6, W * 0.009);
        g.globalAlpha = al * 0.9; g.strokeStyle = cor[q]; g.lineWidth = Math.max(1.5, W * 0.0025); g.setLineDash([W * 0.008, W * 0.006]);
        g.beginPath(); g.moveTo(ax, ay); g.lineTo(bxp, byp); g.stroke(); g.setLineDash([]);
        g.fillStyle = cor[q]; g.beginPath(); g.moveTo(bxp, byp); g.lineTo(bxp - cab * Math.cos(ang - 0.45), byp - cab * Math.sin(ang - 0.45)); g.lineTo(bxp - cab * Math.cos(ang + 0.45), byp - cab * Math.sin(ang + 0.45)); g.fill();
      }
      // 2. rastro de quem corre forte
      if (dt > 0) for (const k in E.f) {
        const p = E.f[k], q = antes[k];
        antes[k] = p;
        if (!q) continue;
        const ms = metros(p[0] - q[0], p[1] - q[1]) / dt;
        if (ms < 8) continue;
        const ux = (p[0] - q[0]) / (Math.hypot(p[0] - q[0], p[1] - q[1]) || 1), uy = (p[1] - q[1]) / (Math.hypot(p[0] - q[0], p[1] - q[1]) || 1), L = Math.min(4.5, (ms - 6) * 0.35);
        const gr = g.createLinearGradient(X(p[0]), Y(p[1]), X(p[0] - ux * L), Y(p[1] - uy * L));
        gr.addColorStop(0, "rgba(255,255,255,.38)"); gr.addColorStop(1, "rgba(255,255,255,0)");
        g.globalAlpha = 1; g.strokeStyle = gr; g.lineWidth = Math.max(2, W * 0.006);
        g.beginPath(); g.moveTo(X(p[0]), Y(p[1])); g.lineTo(X(p[0] - ux * L), Y(p[1] - uy * L)); g.stroke();
      }
      else for (const k in E.f) antes[k] = E.f[k];
      // 3. rastro da bola rápida (chute, lançamento)
      rastro.push([X(bx), Y(by - bz * 4.2), t]);
      while (rastro.length && rastro[0][2] < t - 0.16) rastro.shift();
      if (rastro.length > 2) {
        const [x0, y0] = rastro[0], [x1, y1] = rastro[rastro.length - 1];
        if (Math.hypot(x1 - x0, y1 - y0) > W * 0.035) {
          g.globalAlpha = 1;
          for (let i = 1; i < rastro.length; i++) { const k = i / rastro.length; g.strokeStyle = `rgba(255,255,255,${(0.5 * k).toFixed(3)})`; g.lineWidth = Math.max(1, W * 0.007 * k); g.beginPath(); g.moveTo(rastro[i - 1][0], rastro[i - 1][1]); g.lineTo(rastro[i][0], rastro[i][1]); g.stroke(); }
        }
      }
      // 4. marcas: a rede balança e o papel picado sobe no gol; estouro na defesa; a trave treme; a área se embola
      for (const [tipo, tm, x, y, q] of marcas) {
        const k = t - tm;
        if (tipo === "gol" && k >= 0 && k < 1.8) {
          const dir = x > 50 ? 1 : -1, gx = dir > 0 ? X(99.05) : X(0.95), ge = dir > 0 ? W : 0, y0 = Y(44.6), y1 = Y(55.4), am = Math.exp(-k * 2.6) * Math.sin(k * 26) * W * 0.004;
          g.globalAlpha = Math.min(1, 1.8 - k); g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 1;
          for (let i = 0; i <= 6; i++) { const yy = y0 + ((y1 - y0) * i) / 6; g.beginPath(); g.moveTo(gx, yy); g.quadraticCurveTo((gx + ge) / 2 + am * dir * 2, yy + am, ge, yy); g.stroke(); }
          for (let i = 0; i <= 3; i++) { const xx = gx + ((ge - gx) * i) / 3; g.beginPath(); g.moveTo(xx + am * dir, y0); g.lineTo(xx - am * dir, y1); g.stroke(); }
          for (let r = 0; r < 2; r++) { const kk = k - r * 0.25; if (kk < 0 || kk > 0.9) continue; g.globalAlpha = 0.8 * (1 - kk / 0.9); g.strokeStyle = cor[q]; g.lineWidth = 3; g.beginPath(); g.arc(X(x), Y(y), W * (0.02 + kk * 0.09), 0, 6.283); g.stroke(); }
          const sr = semente(`${tm}`);
          for (let i = 0; i < 28; i++) {
            const ang = (dir > 0 ? Math.PI : 0) + (sr() - 0.5) * 2.4, vv = 0.22 + sr() * 0.35, px = X(x) + Math.cos(ang) * vv * W * k * 0.5, py = Y(y) + Math.sin(ang) * vv * W * k * 0.5 + W * 0.06 * k * k;
            g.globalAlpha = Math.max(0, 1 - k / 1.8); g.fillStyle = i % 3 === 0 ? "#fff" : i % 3 === 1 ? cor[q] : "#ffd54a";
            g.save(); g.translate(px, py); g.rotate(k * 9 + i); g.fillRect(-W * 0.004, -W * 0.0025, W * 0.008, W * 0.005); g.restore();
          }
        }
        if ((tipo === "defesa" || tipo === "trave") && k >= 0 && k < 0.55) {
          g.globalAlpha = 0.9 * (1 - k / 0.55); g.strokeStyle = tipo === "trave" ? "#fff" : "rgba(255,255,255,.9)"; g.lineWidth = 2.5;
          for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, r0 = W * (0.008 + k * 0.03), r1 = W * (0.016 + k * 0.05); g.beginPath(); g.moveTo(X(x) + Math.cos(a) * r0, Y(y) + Math.sin(a) * r0); g.lineTo(X(x) + Math.cos(a) * r1, Y(y) + Math.sin(a) * r1); g.stroke(); }
        }
        if (tipo === "confusao" && k > -0.6 && k < 1.1) {
          const al = suave(-0.6, -0.2, k) * (1 - suave(0.7, 1.1, k));
          g.globalAlpha = al * 0.75; g.strokeStyle = "#ffb020"; g.lineWidth = 2;
          for (let r = 0; r < 2; r++) { g.beginPath(); g.arc(X(x), Y(y), W * (0.025 + 0.012 * Math.sin(t * 9 + r * 2) + r * 0.018), 0, 6.283); g.stroke(); }
        }
        if (tipo === "barreira" && k > -1.6 && k < 0.6) {
          const al = suave(-1.6, -1.1, k) * (1 - suave(0.1, 0.6, k));
          g.globalAlpha = al * 0.55; g.strokeStyle = "#fff"; g.setLineDash([3, 4]); g.lineWidth = 1.2;
          g.beginPath(); g.arc(X(x), Y(y), W * 0.022, 0, 6.283); g.stroke(); g.setLineDash([]);
        }
      }
      g.globalAlpha = 1;
    }
    rodando = requestAnimationFrame(passo);
  }

  /* ---------- 5. Simular: um jogo corrido, uma jogada depois da outra ---------- */
  const MODELOS = [
    { a: ["largos", "cruza", "cabeca"] }, { a: ["tabela", "infiltra"] }, { a: ["lanca"] }, { a: ["lateral", "cruza"], bpd: "segundo" },
    { a: ["largos", "infiltra", "longe"] }, { a: ["dribla", "infiltra"] }, { a: ["toques", "saida", "tabela"] }, { bp: "escanteio" },
    { a: ["pressao"] }, { a: ["contragolpe"], fin: "rasteiro" }, { a: ["infiltra", "dribla"], fin: "cavadinha" }, { bp: "falta", bpd: "direto", fin: "angulo" },
  ];
  function planoAuto(m, lado, ctx, sorte) {
    const S = lado === "a" ? ctx.sa : ctx.sb, a = Object.fromEntries(ACOES.map((k) => [k, (m.a || []).includes(k)]));
    const setor = ["esq", "dir", null][Math.floor(sorte() * 3)];
    return { v: VERSAO, lado, cit: [], a, ...escolhas(S, a, [], {}), pede: null, contra: false, setor, bp: m.bp || null, bpd: m.bpd || null, fin: m.fin || null, quem: {} };
  }
  const simulando = new Set();
  function simula(board) {
    para();
    if (!board?.isConnected || !window.LINEUP?.shape) return false;
    const ctx = contexto(board), est = { n: 0, vivo: true, timer: 0 };
    simulando.add(est);
    // a ordem das jogadas muda de confronto para confronto (sorteio fixo pelo par)
    const so = semente(`${ctx.a}|${ctx.b}|ordem`), ordem = MODELOS.map((_, i) => i);
    for (let i = ordem.length - 1; i > 0; i--) { const j = Math.floor(so() * (i + 1)); [ordem[i], ordem[j]] = [ordem[j], ordem[i]]; }
    const proxima = () => {
      if (!est.vivo || !board.isConnected) { simulando.delete(est); return; }
      const lado = est.n % 2 ? "b" : "a", chave = `${ctx.a}|${ctx.b}|sim|${est.n}`, sorte = semente(chave);
      const rot = roteiro(planoAuto(MODELOS[ordem[est.n % ordem.length]], lado, ctx, sorte), ctx, chave);
      est.n++;
      anima(board, rot, null, 1, { fim: () => { if (est.vivo) est.timer = setTimeout(proxima, 1300); } });
    };
    proxima();
    return true;
  }
  function para() {
    for (const e of simulando) { e.vivo = false; clearTimeout(e.timer); }
    simulando.clear();
    cancelAnimationFrame(rodando);
  }

  /* ---------- banco: aparelho, depois o banco do site ---------- */
  async function chaveDe(texto, ctx) {
    const base = `${VERSAO}|${norm(texto).trim()}|${ctx.a}|${ctx.b}|${ctx.fa}|${ctx.fb}`;
    try { const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(base)); return [...new Uint8Array(h)].slice(0, 16).map((x) => x.toString(16).padStart(2, "0")).join(""); }
    catch { let h = 0; for (const ch of base) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return `l${h.toString(16)}`; }
  }
  const LOCAL = "placar:jogadas";
  const lerLocal = () => { try { return JSON.parse(localStorage.getItem(LOCAL) || "{}"); } catch { return {}; } };
  function gravaLocal(k, plano) { try { const d = lerLocal(); d[k] = { t: Date.now(), plano }; const ks = Object.keys(d).sort((a, b) => d[b].t - d[a].t); for (const x of ks.slice(25)) delete d[x]; localStorage.setItem(LOCAL, JSON.stringify(d)); } catch { /* sem espaço */ } }
  async function doBanco(k) {
    const api = API(); if (!api) return null;
    const ctrl = new AbortController(), tm = setTimeout(() => ctrl.abort(), 4000);
    try { const r = await fetch(`${api}/jogadas/${k}`, { signal: ctrl.signal }); if (!r.ok) return null; const d = await window.SEG.json(r); return d?.plano?.v === VERSAO ? d.plano : null; } catch { return null; } finally { clearTimeout(tm); }
  }
  function paraBanco(k, ctx, plano) {
    const api = API(); if (!api || !/^[0-9a-f]{32}$/.test(k)) return;
    try { fetch(`${api}/jogadas/${k}`, { method: "POST", body: JSON.stringify({ a: ctx.a, b: ctx.b, plano }), keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(() => {}); } catch { /* sem banco, fica só no aparelho */ }
  }

  /* ---------- a área no Bora pro jogo ---------- */
  function contexto(board) {
    const [a, b] = board.dataset.board.split("|"), L = window.LINEUP;
    return { a, b, A: L.clubeDe(a), B: L.clubeDe(b), sa: L.shape(a), sb: L.shape(b), fa: L.load(a).f, fb: L.load(b).f };
  }
  // devolve o campinho ao desenho normal (fase escolhida): tira a bola, os efeitos e o modo de animação
  function limpa(board) {
    para();
    board.querySelectorAll(".jd-bola, .jd-sombra").forEach((x) => x.remove());
    const fx = board.querySelector(".jd-fx"); if (fx) fx.getContext("2d").clearRect(0, 0, fx.width, fx.height);
    const gol = board.querySelector(".jd-gol"); if (gol) gol.hidden = true;
    board.querySelectorAll(".bt").forEach((el) => el.classList.remove("jd-anim", "jd-dono", "jd-mudo"));
  }
  function monta(root) {
    const board = root.querySelector(".board-card");
    if (!board || !window.LINEUP?.shape || board.parentElement.querySelector(".jd-card")) return;
    const ctx = contexto(board);
    const card = document.createElement("section");
    card.className = "card jd-card";
    card.innerHTML = `<div class="card-h">Descreva a jogada <small>o campinho mostra o time fazendo, segundo a segundo</small></div>
      <div class="card-b"><label class="sr-only" for="jd-texto">Jogada</label>
        <textarea id="jd-texto" class="jd-texto" rows="3" maxlength="600" placeholder="Ex.: ataque do ${esc(ctx.A.name)} pela esquerda, o ponta cruza no segundo pau e o centroavante cabeceia. Ou: escanteio curto, falta no ângulo, pênalti de cavadinha. Se der errado, o contra-ataque."></textarea>
        <div class="jd-acoes"><button type="button" class="bl-btn" data-jd-ver>${window.GFX.icone("tocar", 14)} Ver a jogada</button>
          <button type="button" class="emp-b" data-jd-repete hidden>De novo</button>
          <button type="button" class="emp-b" data-jd-falha hidden>E se der errado?</button>
          <label class="jd-lento"><input type="checkbox" data-jd-lento> Câmera lenta</label>
          <span class="jd-status" data-jd-status aria-live="polite"></span></div>
        <div class="chips jd-ex">${EXEMPLOS.map(([rot], i) => `<button type="button" class="chip" data-jd-ex="${i}">${esc(rot)}</button>`).join("")}</div>
        <ol class="jd-falas" data-jd-falas></ol></div>`;
    board.after(card);
    const q = (s) => card.querySelector(s);
    const txt = q("#jd-texto"), st = q("[data-jd-status]"), falas = q("[data-jd-falas]"), rep = q("[data-jd-repete]"), falha = q("[data-jd-falha]"), lento = q("[data-jd-lento]");
    let ultimo = null;
    const vel = () => (lento.checked ? 0.5 : 1);
    const paraSim = () => { if (simulando.size) { para(); window.LINEUP?.stopSim?.(); } };
    const mostra = (plano, chave, origem) => {
      paraSim();
      const rot = roteiro(plano, ctx, chave);
      ultimo = { plano, chave, rot };
      falas.innerHTML = rot.falas.map(([t, f]) => `<li data-t="${t}"><span>0:${String(Math.round(t)).padStart(2, "0")}</span>${esc(f)}</li>`).join("")
        + (rot.brecha ? `<li class="jd-brecha" data-t="${rot.dur}"><b>Leitura da brecha:</b> lado ${esc(rot.brecha.lado)}, ${["sem ninguém", "com 1 jogador"][rot.brecha.defensores] || `com ${rot.brecha.defensores} jogadores`} para cobrir na hora da perda.</li>` : "");
      st.textContent = { banco: "Jogada já pedida por outro torcedor: veio pronta.", aparelho: "Jogada que você já tinha pedido.", nova: "Jogada montada agora e guardada para quem pedir igual.", falha: "A mesma jogada, agora dando errado: o adversário responde." }[origem];
      rep.hidden = false;
      falha.hidden = plano.contra && rot.resultado !== "gol";
      anima(board, rot, falas, vel());
      board.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    };
    async function ver() {
      const texto = txt.value.trim();
      if (texto.length < 8) { st.textContent = "Escreva a jogada com um pouco mais de detalhe."; txt.focus(); return; }
      st.textContent = "Montando a jogada…";
      const k = await chaveDe(texto, ctx);
      const local = lerLocal()[k]?.plano;
      if (local?.v === VERSAO) return mostra(local, k, "aparelho");
      const banco = await doBanco(k);
      if (banco) { gravaLocal(k, banco); return mostra(banco, k, "banco"); }
      const plano = interpreta(texto, ctx);
      gravaLocal(k, plano); paraBanco(k, ctx, plano); mostra(plano, k, "nova");
    }
    card.addEventListener("click", (e) => {
      if (e.target.closest("[data-jd-ver]")) ver();
      if (e.target.closest("[data-jd-repete]") && ultimo) { paraSim(); anima(board, ultimo.rot, falas, vel()); }
      // a mesma jogada falhando: o goleiro defende e o adversário contra-ataca pela brecha
      if (e.target.closest("[data-jd-falha]") && ultimo) mostra({ ...ultimo.plano, pede: "defesa", contra: true }, `${ultimo.chave}:falha`, "falha");
      const ex = e.target.closest("[data-jd-ex]"); if (ex) { txt.value = EXEMPLOS[+ex.dataset.jdEx][1]; ver(); }
    });
    txt.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) ver(); });
    // trocar a fase no campinho (Sem a bola, X ataca) para a jogada e devolve o desenho normal
    board.addEventListener("click", (e) => { if (e.target.closest("[data-phase], [data-board-reset]")) limpa(board); });
  }
  window.JOGADAS = Object.freeze({ monta, interpreta, completa, roteiro, estado, bolaEm, chaveDe, simula, para, limpa, VERSAO, ACOES, EXEMPLOS });
})();
