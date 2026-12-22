/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 274ca15028 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — "Descreva a jogada" no Bora pro jogo (window.JOGADAS)
   O torcedor escreve a jogada ("ataque do Flamengo com Samuel Lino e Arrascaeta pelas beiradas, Pedro infiltrando
   entre os zagueiros e um volante chutando de fora da área; se der errado, o contra-ataque") e o campinho mostra a
   jogada acontecendo, segundo a segundo, com a narração ao lado.
     1. interpreta(texto): regras em português (sem IA paga): clube que ataca, jogadores citados (pelo elenco do
        campinho), setores (volantes, zagueiros, laterais, pontas) e ações (abrir pelas beiradas, infiltrar entre os
        zagueiros, chute de fora da área, cruzamento, cabeçada, tabela, lançamento, drible), o desfecho pedido e se
        o torcedor quer ver o contra-ataque em caso de falha;
     2. roteiro(plano): posições de cada jogador e da bola em cada instante; no contra-ataque, procura a brecha (o
        corredor do campo com menos defensores na hora da perda) e o adversário ataca por ali;
     3. anima: move as fichas do próprio campinho (só transform/left/top) e a bola.
   Escala para milhões de visitas: a jogada é montada no aparelho (sem servidor); cada pedido vira uma chave (texto
   normalizado + clubes + formações). Antes de montar, procura a chave guardada no aparelho e depois no banco do site
   (Worker /jogadas, com cache na borda da Cloudflare); jogada nova vai para o banco para quem pedir a mesma depois.
   ========================================================================== */
(() => {
  "use strict";
  const esc = (t) => window.SEG.esc(t);
  const norm = (t) => ` ${String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
  const API = () => String(window.PLACAR_CONFIG?.api || window.PLACAR_CONFIG?.aoVivo || "").replace(/\/+$/, "");
  const VERSAO = 1; // muda quando o motor muda: jogadas antigas do banco são refeitas
  const EXEMPLOS = [
    "Ataque com os dois pontas abertos pelas beiradas, o centroavante infiltrando entre os zagueiros e um volante chutando de fora da área. Se der errado, quero ver o contra-ataque.",
    "Lateral apoia, cruza da linha de fundo e o centroavante cabeceia para o gol.",
    "Tabela entre o meia e o centroavante, drible no zagueiro e finalização cruzada.",
  ];

  /* ---------- 1. interpretar ---------- */
  const tem = (t, re) => re.test(t);
  function interpreta(texto, ctx) {
    const t = norm(texto);
    const nomes = (c) => [c.name, c.short, c.abbr].filter(Boolean).map((n) => norm(n).trim()).filter((n) => n.length >= 3);
    const pos = (n) => { const i = t.indexOf(` ${n} `); return i < 0 ? 1e9 : i; };
    const ma = Math.min(...nomes(ctx.A).map(pos)), mb = Math.min(...nomes(ctx.B).map(pos));
    const contraDe = /contra ?ataque d[oa] /.test(t);
    // quem ataca: o clube citado com "ataque do/da", "X ataca"; senão o primeiro citado; senão o mandante
    let lado = "a";
    // "contra-ataque do X" não é o ataque principal: X é quem responde
    const ataqueDe = (n) => new RegExp(`(?<!contra )(ataque|atacando|jogada|ofensiva) d[oa]s? ${n} | ${n} (ataca|atacando|com a bola)`).test(t);
    if (nomes(ctx.B).some(ataqueDe)) lado = "b"; else if (!nomes(ctx.A).some(ataqueDe) && mb < ma && !contraDe) lado = "b";
    const S = lado === "a" ? ctx.sa : ctx.sb;
    // jogadores citados (sobrenome ou nome com 4+ letras), na ordem em que aparecem
    const citados = [];
    S.forEach((s, i) => {
      if (!s.p) return;
      const partes = norm(s.p.name).trim().split(" ").filter((w) => w.length >= 4 && !["silva", "santos", "souza", "junior", "costa", "pereira"].includes(w) || norm(s.p.name).trim().split(" ").length === 1);
      const p = Math.min(...[norm(s.p.name).trim(), ...partes].map(pos));
      if (p < 1e9) citados.push([p, i]);
    });
    citados.sort((x, y) => x[0] - y[0]);
    const cit = citados.map((x) => x[1]);
    const papel = (re) => S.map((s, i) => [s, i]).filter(([s]) => re.test(s.role)).map(([, i]) => i);
    const a = {
      largos: tem(t, / (pelas? beiradas?|pelas? pontas?|pelos? lados?|abert[oa]s?|flancos?|corredor(es)?|amplitude|beirada) /),
      infiltra: tem(t, / (infiltr\w*|entre os (dois )?zagueiros|nas costas|ruptura|rompe\w*|diagonal) /),
      longe: tem(t, / (fora da (grande )?area|de longe|media distancia|bomba|chute de fora|chutando de fora) /),
      cruza: tem(t, / (cruz\w*|levanta\w* na area|linha de fundo) /),
      cabeca: tem(t, / (cabec\w*|testa\w*) /),
      tabela: tem(t, / (tabel\w*|um dois|1 2|parede) /),
      lanca: tem(t, / (lanc\w*|bola longa|profundidade|bola nas costas) /),
      dribla: tem(t, / (dribl\w*|passa pelo marcador|corta pra dentro|corta para dentro|caneta|chapeu) /),
      lateral: tem(t, / (lateral\w*|ala\w*) (apoia|sobe|passa|avanca)|apoio do lateral /),
    };
    if (!Object.values(a).some(Boolean)) { a.tabela = true; a.infiltra = true; } // pedido vago: uma jogada de construção pelo meio
    // quem chuta de fora: o volante citado, senão o volante do time, senão o meia
    const volantes = papel(/^(VOL|MC)$/), meias = papel(/^(MEI|MC)$/), centro = papel(/^(CA|SA)$/), laterais = papel(/^(LD|LE|ALD|ALE)$/);
    // quem pode abrir o campo: pontas; sem pontas na formação (3-4-2-1, 3-5-2), os alas e depois os meias
    const pontas = [...papel(/^(PE|PD|ME|MD)$/), ...papel(/^(ALE|ALD)$/), ...papel(/^MEI$/)];
    const citadoEm = (lista) => cit.find((i) => lista.includes(i));
    const chutador = a.longe ? (/ volante/.test(t) ? citadoEm(volantes) ?? volantes[0] : citadoEm([...volantes, ...meias]) ?? meias[0] ?? volantes[0]) : null;
    const abertos = a.largos ? [...cit.filter((i) => pontas.includes(i)), ...pontas].filter((v, k, l) => l.indexOf(v) === k && S[v].role !== "CA").slice(0, 2) : [];
    const infiltrador = a.infiltra ? citadoEm(centro) ?? cit.find((i) => !abertos.includes(i) && i !== chutador && S[i].g === "F") ?? centro[0] : null;
    // desfecho: o pedido manda; sem pedido, as chances de um chute desse tipo decidem (sorteio fixo pela chave)
    const pede = / gol /.test(t) && !/ (sem|nao|nao sai|nao sair) gol /.test(t) ? "gol" : / (defesa|goleiro defende|espalma|salva) /.test(t) ? "defesa" : / (trave|travessao) /.test(t) ? "trave" : / (pra fora|para fora|isola|linha de fundo e sai) /.test(t) ? "fora" : null;
    const contra = / (contra ataque|em caso de falha|se der errado|se nao (for|sair|der) gol|se falhar|se perder a bola|resposta do adversario|contragolpe) /.test(t);
    // o plano só tem códigos (posições de 0 a 10 e ações): é o que vai para o banco, nunca o texto
    return { v: VERSAO, lado, cit, a, chutador: chutador ?? null, abertos, infiltrador: infiltrador ?? null, pede, contra };
  }
  // o que o plano não guarda sai das formações do campinho
  function completa(pl, ctx) {
    const S = pl.lado === "a" ? ctx.sa : ctx.sb, D = pl.lado === "a" ? ctx.sb : ctx.sa;
    const papel = (re) => S.map((s, i) => [s, i]).filter(([s]) => re.test(s.role)).map(([, i]) => i);
    return { ...pl, S, D, volantes: papel(/^(VOL|MC)$/), meias: papel(/^(MEI|MC)$/), centro: papel(/^(CA|SA)$/), laterais: papel(/^(LD|LE|ALD|ALE)$/) };
  }

  /* ---------- 2. roteiro ---------- */
  // sorteio fixo: a mesma jogada pedida dá sempre o mesmo resultado (e o banco pode guardar a resposta)
  const semente = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 13), 1274126177)) >>> 0) / 4294967296; };
  function roteiro(plano, ctx, chave) {
    const pl = completa(plano, ctx), sorte = semente(chave);
    const atk = pl.lado, def = atk === "a" ? "b" : "a";
    // quadro do ataque: u = profundidade rumo ao gol adversário (0 a 100), v = largura; vira posição no campinho
    const xy = (lado, u, v) => (lado === "a" ? [u, v] : [100 - u, 100 - v]);
    const fichas = {}, bola = [], falas = [], marcas = [];
    const poe = (lado, i, t, u, v) => { (fichas[lado + i] ||= []).push([+t.toFixed(2), ...xy(lado, Math.max(1, Math.min(99, u)), Math.max(3, Math.min(97, v))).map((n) => +n.toFixed(1))]); };
    const B = (t, lado, u, v, tipo = "") => { bola.push([+t.toFixed(2), ...xy(lado, u, v).map((n) => +n.toFixed(1)), tipo]); };
    const fala = (t, txt) => falas.push([+t.toFixed(1), txt]);
    // nome curto como a torcida fala: "Samuel Lino", "Alex Sandro"; nomes longos pelo último ("Arrascaeta")
    const nome = (S, i) => { const n = S[i]?.p?.name || ""; if (!n) return S[i]?.role || ""; const w = n.split(" "); return w.length <= 2 && n.length <= 16 ? n : w[w.length - 1]; };
    const ondeA = {}, ondeD = {};
    // começo: quem ataca na posição com a bola; quem defende em bloco médio, fechado no meio
    pl.S.forEach((s, i) => { ondeA[i] = [s.da, s.l]; poe(atk, i, 0, s.da, s.l); });
    // defensores: guardados no quadro de quem ataca (u = 100 - profundidade deles); poe() converte pelo lado deles
    pl.D.forEach((s, i) => { const u = 100 - Math.max(4, s.dd - (s.g === "G" ? 0 : 6)), v = 100 - (50 + (s.l - 50) * 0.78); ondeD[i] = [u, v]; poe(def, i, 0, 100 - u, 100 - v); });
    const moveA = (i, t, u, v) => { ondeA[i] = [u, v]; poe(atk, i, t, u, v); };
    const moveD = (i, t, u, v) => { ondeD[i] = [u, v]; poe(def, i, t, 100 - u, 100 - v); };
    const zag = pl.D.map((s, i) => [s, i]).filter(([s]) => s.role === "ZAG").map(([, i]) => i), gol = pl.D.findIndex((s) => s.g === "G");
    let t = 0, dono = pl.volantes[0] ?? pl.meias[0] ?? 0;
    B(0, atk, ...ondeA[dono]);
    fala(0, `${ctx[atk === "a" ? "A" : "B"].name} com a bola no meio-campo, ${nome(pl.S, dono)} organiza.`);
    t = 0.8; // um respiro antes do primeiro movimento
    // pontas abrem pelas beiradas
    if (pl.abertos.length) {
      t = Math.max(t, 1.2);
      // dois abertos: um em cada beirada (o mais à esquerda na formação vai pela esquerda)
      const ord = [...pl.abertos].sort((x, y) => pl.S[x].l - pl.S[y].l);
      ord.forEach((i, k) => moveA(i, t + 0.6, 78, ord.length === 2 ? (k === 0 ? 6 : 94) : pl.S[i].l < 50 ? 6 : 94));
      // os laterais do adversário saem para acompanhar
      pl.D.forEach((s, i) => { if (/^(LD|LE|ALD|ALE)$/.test(s.role)) { const [u, v] = ondeD[i]; moveD(i, t + 0.8, u - 4, v < 50 ? 10 : 90); } });
      fala(t, `${pl.abertos.map((i) => nome(pl.S, i)).join(" e ")} abrem o campo pelas beiradas e puxam os laterais.`);
      const alvo = pl.abertos[0]; B(t + 0.9, atk, ...ondeA[alvo], "passe"); dono = alvo; t += 1.0;
    }
    if (pl.a.lateral && pl.laterais.length) { const i = pl.laterais[0]; moveA(i, t + 0.8, 80, pl.S[i].l < 50 ? 8 : 92); fala(t, `${nome(pl.S, i)} passa do meio-campo e vira mais um no ataque.`); t += 0.6; }
    if (pl.a.tabela) {
      const i = pl.meias[0] ?? dono, j = pl.centro[0] ?? pl.meias[1] ?? dono;
      moveA(i, t + 0.6, 70, 46); moveA(j, t + 0.6, 76, 54); B(t + 0.6, atk, 70, 46, "passe"); B(t + 1.1, atk, 76, 54, "passe"); B(t + 1.6, atk, 80, 44, "passe"); moveA(i, t + 1.6, 80, 44);
      fala(t, `Tabela entre ${nome(pl.S, i)} e ${nome(pl.S, j)} para quebrar a primeira linha.`); dono = i; t += 1.7;
    }
    if (pl.a.lanca) { const i = pl.infiltrador ?? pl.centro[0] ?? pl.abertos[0] ?? dono; moveA(i, t + 1.0, 84, 40); B(t + 1.0, atk, 84, 40, "lancamento"); fala(t, `Bola longa nas costas da zaga para ${nome(pl.S, i)}.`); dono = i; t += 1.1; }
    // o centroavante infiltra entre os zagueiros: os dois fecham nele e abrem a entrada da área
    if (pl.a.infiltra && pl.infiltrador != null) {
      const i = pl.infiltrador; moveA(i, t + 1.0, 88, 50);
      zag.forEach((z, k) => moveD(z, t + 1.1, 86, k === 0 ? 40 : 60)); // fecham nele, um de cada lado
      fala(t, `${nome(pl.S, i)} infiltra entre os zagueiros: os dois fecham nele e a defesa se embola.`);
      marcas.push(["confusao", t + 1.1, ...xy(atk, 88, 50)]);
      t += 1.2;
    }
    if (pl.a.dribla) { const [u, v] = ondeA[dono]; moveA(dono, t + 0.8, u + 6, v < 50 ? v + 8 : v - 8); B(t + 0.8, atk, u + 6, v < 50 ? v + 8 : v - 8, "conducao"); fala(t, `${nome(pl.S, dono)} parte para cima e passa pelo marcador.`); t += 0.9; }
    // finalização
    let quem = dono, de = ondeA[dono], tipo = "chute";
    if (pl.a.longe && pl.chutador != null) {
      quem = pl.chutador; moveA(quem, t + 0.7, 70, 50); de = [70, 50];
      B(t + 0.8, atk, 70, 50, "passe"); fala(t, `Com a zaga embolada, ${nome(pl.S, quem)} chega livre na entrada da área.`); t += 1.0;
    } else if (pl.a.cruza) {
      const ala = pl.abertos[0] ?? pl.laterais[0] ?? dono, alvo = pl.infiltrador ?? pl.centro[0] ?? dono;
      moveA(ala, t + 0.6, 92, pl.S[ala].l < 50 ? 6 : 94); B(t + 0.6, atk, 92, pl.S[ala].l < 50 ? 6 : 94, "conducao"); moveA(alvo, t + 1.4, 92, 50);
      B(t + 1.5, atk, 92, 50, "cruzamento"); fala(t, `${nome(pl.S, ala)} chega à linha de fundo e cruza na área.`); quem = alvo; de = [92, 50]; tipo = pl.a.cabeca ? "cabecada" : "chute"; t += 1.6;
    } else if (pl.infiltrador != null) { quem = pl.infiltrador; de = ondeA[quem]; B(t + 0.5, atk, ...de, "passe"); t += 0.6; }
    // desfecho
    const chanceGol = tipo === "cabecada" ? 0.4 : de[0] >= 86 ? 0.45 : 0.22;
    let res = pl.pede || (sorte() < chanceGol ? "gol" : sorte() < 0.6 ? "defesa" : "fora");
    if (pl.contra && !pl.pede) res = sorte() < 0.5 ? "defesa" : "fora"; // quem pede o contra-ataque quer ver a falha
    const fin = tipo === "cabecada" ? "cabeceia" : de[0] < 80 ? "solta a bomba de fora da área" : "finaliza";
    if (res === "gol") { B(t + 0.6, atk, 100, 52, "chute"); fala(t, `${nome(pl.S, quem)} ${fin}… GOL! A jogada sai exatamente como foi desenhada.`); marcas.push(["gol", t + 0.6, ...xy(atk, 100, 50)]); }
    else if (res === "defesa") { if (gol >= 0) moveD(gol, t + 0.5, 98, 56); B(t + 0.5, atk, 97, 56, "chute"); B(t + 0.9, atk, 95, 60, "defesa"); fala(t, `${nome(pl.S, quem)} ${fin}, mas o goleiro ${nome(pl.D, gol)} defende.`); }
    else if (res === "trave") { B(t + 0.5, atk, 100, 46, "chute"); B(t + 0.9, atk, 92, 40, "rebote"); fala(t, `${nome(pl.S, quem)} ${fin} e a bola explode na trave!`); }
    else { B(t + 0.6, atk, 100, 30, "chute"); fala(t, `${nome(pl.S, quem)} ${fin}, mas a bola passa por cima.`); }
    t += 1.1;
    // contra-ataque: procura o corredor com menos gente do time que atacou (na metade dele) e ataca por ali
    let brecha = null;
    if (pl.contra && res !== "gol") {
      const corredor = [0, 0, 0];
      Object.values(ondeA).forEach(([u, v]) => { if (u < 55) corredor[v < 34 ? 0 : v < 67 ? 1 : 2]++; });
      const lado = corredor.indexOf(Math.min(...corredor)), vAlvo = [18, 50, 82][lado], nomeLado = ["esquerdo", "central", "direito"][lado];
      const sD = pl.D, rap = sD.map((s, i) => [s, i]).filter(([s]) => s.g === "F").sort((x, y) => Math.abs((100 - x[0].l) - vAlvo) - Math.abs((100 - y[0].l) - vAlvo))[0]?.[1] ?? 0;
      const lanc = gol >= 0 ? gol : zag[0];
      brecha = { lado: nomeLado, defensores: corredor[lado] };
      fala(t, `A bola é do ${ctx[def === "a" ? "A" : "B"].name}. A brecha: no lado ${nomeLado} do campo do ${ctx[atk === "a" ? "A" : "B"].name} ${["não ficou ninguém", "ficou só 1 jogador"][corredor[lado]] || `ficaram só ${corredor[lado]} jogadores`}, porque o time subiu para a jogada.`);
      B(t + 0.4, atk, ...ondeD[lanc], "rebote");
      // no quadro do time que contra-ataca (u dele = 100 - u do ataque)
      // tudo no quadro de quem atacou: o contra-ataque corre para u = 0 (o gol de quem atacou) pelo corredor vazio
      const fim = vAlvo + (vAlvo < 50 ? 8 : vAlvo > 50 ? -8 : 0);
      moveD(rap, t + 0.4, 40, vAlvo);
      B(t + 1.4, atk, 40, vAlvo, "lancamento");
      moveD(rap, t + 2.6, 12, fim);
      // quem atacou volta correndo
      Object.keys(ondeA).forEach((k) => { const [u, v] = ondeA[k]; if (pl.S[k].g !== "G") moveA(+k, t + 2.6, Math.max(18, u - 38), v); });
      B(t + 2.6, atk, 12, fim, "conducao");
      const quemSubiu = [pl.abertos.length ? "os jogadores abertos" : "", pl.chutador != null ? "o volante que subiu para chutar" : "", pl.a.lateral ? "o lateral" : ""].filter(Boolean);
      fala(t + 1.2, `Bola longa para ${nome(sD, rap)}, que dispara pelo lado ${nomeLado}: o melhor caminho contra essa jogada é atacar o espaço que ${quemSubiu.length ? quemSubiu.join(" e ") + (quemSubiu.length > 1 || quemSubiu[0].startsWith("os ") ? " deixaram" : " deixou") : "o time deixou ao subir"}.`);
      const conta = sorte() < 0.4;
      B(t + 3.3, atk, 0, 50, "chute"); fala(t + 2.8, conta ? `${nome(sD, rap)} finaliza na saída do goleiro… GOL de contra-ataque!` : `${nome(sD, rap)} finaliza e o goleiro salva: o susto mostra o risco de subir tanta gente.`);
      if (conta) marcas.push(["gol", t + 3.3, ...xy(atk, 0, 50)]);
      t += 3.6;
    }
    return { lado: atk, dur: +(t + 0.6).toFixed(1), fichas, bola, falas, marcas, resultado: res, brecha };
  }

  /* ---------- 3. animar no campinho ---------- */
  const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
  function emT(kf, t) {
    if (!kf?.length) return null;
    if (t <= kf[0][0]) return kf[0];
    for (let i = 1; i < kf.length; i++) if (t <= kf[i][0]) { const a = kf[i - 1], b = kf[i], k = ease((t - a[0]) / (b[0] - a[0] || 1)); return [t, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
    return kf[kf.length - 1];
  }
  let rodando = 0;
  function anima(board, rot, lista, vel = 1) {
    cancelAnimationFrame(rodando);
    const campo = board.querySelector(".board"); if (!campo) return;
    let bolaEl = campo.querySelector(".jd-bola"); if (!bolaEl) { bolaEl = document.createElement("i"); bolaEl.className = "jd-bola"; bolaEl.setAttribute("aria-hidden", "true"); campo.appendChild(bolaEl); }
    const els = {}; board.querySelectorAll(".bt").forEach((el) => { els[el.dataset.side + el.dataset.i] = el; el.classList.add("jd-anim"); });
    // movimento reduzido: vai direto para o fim da jogada (as falas aparecem todas)
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) vel = 1e9;
    const t0 = performance.now();
    const falasEl = [...lista.querySelectorAll("li")], cap = board.querySelector(".board-cap");
    const passo = (agora) => {
      const t = Math.min(rot.dur, ((agora - t0) / 1000) * vel);
      for (const [k, kf] of Object.entries(rot.fichas)) { const p = emT(kf, t), el = els[k]; if (p && el) { el.style.left = `${p[1]}%`; el.style.top = `${p[2]}%`; } }
      const b = emT(rot.bola, t); if (b) { bolaEl.style.left = `${b[1]}%`; bolaEl.style.top = `${b[2]}%`; }
      let atual = "";
      falasEl.forEach((li) => { const on = +li.dataset.t <= t; li.classList.toggle("on", on); if (on && !li.classList.contains("jd-brecha")) atual = li.lastChild?.textContent || ""; });
      // a fala do momento aparece logo abaixo do campinho, sem precisar rolar a página
      if (cap && atual && cap.textContent !== atual) cap.textContent = atual;
      board.querySelectorAll(".jd-gol").forEach((x) => x.remove());
      for (const [tipo, tm, x, y] of rot.marcas) if (tipo === "gol" && t >= tm && t < tm + 1.4) { const g = document.createElement("b"); g.className = "jd-gol"; g.textContent = "GOL!"; g.style.left = `${Math.min(90, Math.max(10, x))}%`; g.style.top = `${y}%`; campo.appendChild(g); }
      if (t < rot.dur && board.isConnected) rodando = requestAnimationFrame(passo);
    };
    rodando = requestAnimationFrame(passo);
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
  function monta(root) {
    const board = root.querySelector(".board-card");
    if (!board || !window.LINEUP?.shape || board.parentElement.querySelector(".jd-card")) return;
    const ctx = contexto(board);
    const card = document.createElement("section");
    card.className = "card jd-card";
    card.innerHTML = `<div class="card-h">Descreva a jogada <small>o campinho mostra o time fazendo, segundo a segundo</small></div>
      <div class="card-b"><label class="sr-only" for="jd-texto">Jogada</label>
        <textarea id="jd-texto" class="jd-texto" rows="3" maxlength="600" placeholder="Ex.: ataque do ${esc(ctx.A.name)} com os pontas pelas beiradas, o centroavante infiltrando entre os zagueiros e um volante chutando de fora da área. Se der errado, o contra-ataque."></textarea>
        <div class="jd-acoes"><button type="button" class="bl-btn" data-jd-ver>${window.GFX.icone("tocar", 14)} Ver a jogada</button>
          <button type="button" class="emp-b" data-jd-repete hidden>De novo</button>
          <button type="button" class="emp-b" data-jd-falha hidden>E se der errado?</button>
          <label class="jd-lento"><input type="checkbox" data-jd-lento> Câmera lenta</label>
          <span class="jd-status" data-jd-status aria-live="polite"></span></div>
        <div class="chips jd-ex">${EXEMPLOS.map((e, i) => `<button type="button" class="chip" data-jd-ex="${i}">${["Beiradas e chute de fora", "Cruzamento e cabeçada", "Tabela e drible"][i]}</button>`).join("")}</div>
        <ol class="jd-falas" data-jd-falas></ol></div>`;
    board.after(card);
    const q = (s) => card.querySelector(s);
    const txt = q("#jd-texto"), st = q("[data-jd-status]"), falas = q("[data-jd-falas]"), rep = q("[data-jd-repete]"), falha = q("[data-jd-falha]"), lento = q("[data-jd-lento]");
    let ultimo = null;
    const vel = () => (lento.checked ? 0.5 : 1);
    const mostra = (plano, chave, origem) => {
      const rot = roteiro(plano, ctx, chave);
      ultimo = { plano, chave, rot };
      falas.innerHTML = rot.falas.map(([t, f]) => `<li data-t="${t}"><span>0:${String(Math.round(t)).padStart(2, "0")}</span>${esc(f)}</li>`).join("")
        + (rot.brecha ? `<li class="jd-brecha" data-t="${rot.dur}"><b>Leitura da brecha:</b> lado ${esc(rot.brecha.lado)}, ${["sem ninguém", "com 1 jogador"][rot.brecha.defensores] || `com ${rot.brecha.defensores} jogadores`} para cobrir na hora da perda.</li>` : "");
      st.textContent = { banco: "Jogada já pedida por outro torcedor: veio pronta.", aparelho: "Jogada que você já tinha pedido.", nova: "Jogada montada agora e guardada para quem pedir igual.", falha: "A mesma jogada, agora dando errado: o adversário responde." }[origem];
      rep.hidden = false;
      falha.hidden = plano.contra && rot.resultado !== "gol";
      anima(board, rot, falas, vel());
      const cap = board.querySelector(".board-cap");
      if (cap) cap.textContent = `Jogada descrita: ${ctx[rot.lado === "a" ? "A" : "B"].name} com a bola. A narração acompanha abaixo.`;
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
      if (e.target.closest("[data-jd-repete]") && ultimo) anima(board, ultimo.rot, falas, vel());
      // a mesma jogada falhando: o goleiro defende e o adversário contra-ataca pela brecha
      if (e.target.closest("[data-jd-falha]") && ultimo) mostra({ ...ultimo.plano, pede: "defesa", contra: true }, `${ultimo.chave}:falha`, "falha");
      const ex = e.target.closest("[data-jd-ex]"); if (ex) { txt.value = EXEMPLOS[+ex.dataset.jdEx]; ver(); }
    });
    txt.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) ver(); });
    // trocar a fase no campinho (Sem a bola, X ataca) para a jogada e devolve o desenho normal
    board.addEventListener("click", (e) => { if (e.target.closest("[data-phase], [data-phase-play], [data-board-reset]")) { cancelAnimationFrame(rodando); board.querySelector(".jd-bola")?.remove(); board.querySelectorAll(".jd-gol").forEach((x) => x.remove()); board.querySelectorAll(".bt").forEach((el) => el.classList.remove("jd-anim")); } });
  }
  window.JOGADAS = Object.freeze({ monta, interpreta, completa, roteiro, chaveDe, VERSAO });
})();
