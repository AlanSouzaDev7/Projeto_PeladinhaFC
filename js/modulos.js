/* © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins. */
/* ==========================================================================
   Entre Linhas — carrega o código de cada página só quando ela abre
   O index.html lista todos os arquivos. Os do núcleo são <script> comuns; os outros, <script type="text/plain" data-mod>:
   o navegador não baixa, e o endereço (com a versão ?v=... posta por scripts/montar-site.mjs) fica guardado ali.
     MODULOS.pronto(rota)   o que a rota precisa já está na página?
     MODULOS.para(rota)     baixa o que falta, na ordem certa, e resolve quando estiver pronto
     MODULOS.ocioso()       com a página parada: o que aparece em qualquer tela (assistente, GOL!, busca) e, em conexão boa,
                            deixa o resto no cache para a próxima página abrir na hora e funcionar sem internet
   ========================================================================== */
(() => {
  "use strict";
  // ordem importa: cada arquivo usa os que vêm antes dele
  const CENAS = ["scenes", "hero-scenes", "hero-scenes-clubes", "goal-bug", "clubes-acesso-gol", "hero-scenes-acesso", "identidades", "clubes-mundo"];
  const ELENCO = ["heatmap", "nota", "jogador", "campo", "escolhe-clube", "lineup"];
  const DRONE = ["estadios", "drone"], CARTAO = ["chance", "compartilhar", "arte-artilharia"];
  const ROTAS = {
    "": ["pergunte", ...CARTAO],
    clubes: CENAS,
    clube: [...CENAS, ...ELENCO, "mercado-torcida", "taticas", "historico", "alertas", "agenda", "previsao", ...CARTAO],
    partida: [...ELENCO, "taticas", "confronto", ...CARTAO, "previsao", "bolao", "torcida", "pressao", "pressao-card", "chutes", "chutes-card", "replay", ...DRONE],
    jogador: [...ELENCO, ...CARTAO],
    copa: [...CENAS, "heatmap", "escolhe-clube", "confronto", "clube-liga", "mercado-torcida", ...CARTAO, ...DRONE],
    "bora-pro-jogo": [...CENAS, ...ELENCO, ...CARTAO],
    tabela: CARTAO,
    bolao: ["bolao", ...CARTAO],
    galeria: [...CENAS, "clubes-inglaterra", "hero-scenes-inglaterra", "clubes-espanha", "hero-scenes-espanha", "clubes-italia", "hero-scenes-italia", "clubes-alemanha", "hero-scenes-alemanha", "clubes-franca", "hero-scenes-franca", "clubes-portugal", "hero-scenes-portugal", "clubes-arabia", "hero-scenes-arabia", "clubes-eua", "hero-scenes-eua", "clubes-argentina", "hero-scenes-argentina", "clubes-acesso-mundo", "hero-scenes-acesso-mundo", "galeria"], // só na prévia (js/galeria.js)
    janela: ["mercado-torcida"],
    xg: ["xg"], previsao: ["chance", "previsao"], rodada: ["chutes", "rodada", ...CARTAO], pergunte: ["chance", "previsao", "pergunte"],
    status: ["status"], creditos: ["status"], widgets: ["widgets"], privacidade: ["privacidade"],
  };
  const JANELA = ["emprestimo", "mercado", "assistente-reforcos", "mercado-torcida"];
  // dados grandes (js/dados.js: do banco, com a cópia do site de reserva) que a página usa já no primeiro desenho
  const DADOS_DE = { tabela: ["player-stats"], clube: ["squads", "player-stats"], partida: ["squads"], jogador: ["squads"], "bora-pro-jogo": ["squads"] };
  // Janela aberta direto: só o topo do clube e ela; o código das outras abas vem quando a pessoa troca de aba
  const SO_JANELA = [...CENAS.filter((n) => n !== "identidades" && n !== "clubes-mundo"), "heatmap", "campo", ...JANELA]; // mercado.js lê o CAMPO ao carregar
  // página do jogo das outras competições: as mesmas peças da partida da Série A
  const JOGO = ["chance", "torcida", "pressao", "pressao-card", "chutes", "chutes-card", "replay", "jogo-liga"];
  // com as ligas de fora ligadas, a página de clube também atende os clubes delas (js/clubes-ligas.js)
  const comLigas = (l) => (window.MUNDO?.ids.length ? [...l, "clube-liga", "clubes-ligas"] : l);
  const precisa = (r) => (r.page === "clube" && r.tab === "mercado" ? comLigas(SO_JANELA) : r.page === "clube" ? comLigas(ROTAS.clube) : r.page === "copa" && r.tab === "jogo" ? [...JOGO, ...ROTAS.copa, ...(window.MUNDO?.tem(r.id) ? ["estadios-mundo"] : [])] : r.page === "copa" && r.id === "mundo" ? [] : ROTAS[r.page] || []);
  const dadosDe = (r) => DADOS_DE[r.page] || [];

  const fontes = new Map([...document.querySelectorAll("script[data-mod]")].map((s) => [s.dataset.mod, s.getAttribute("src")]));
  const feitos = new Set(), pedidos = new Map(), dadosOk = new Set();
  function baixa(nome) {
    if (pedidos.has(nome)) return pedidos.get(nome);
    const p = new Promise((ok, erro) => {
      const s = document.createElement("script");
      s.src = fontes.get(nome);
      s.async = false; // baixam juntos, rodam na ordem em que foram pedidos
      s.onload = () => { feitos.add(nome); ok(); };
      s.onerror = () => { pedidos.delete(nome); s.remove(); erro(new Error(`não carregou: ${nome}`)); };
      document.head.appendChild(s);
    });
    pedidos.set(nome, p);
    return p;
  }
  const modulos = (lista) => Promise.all([...new Set(lista)].filter((n) => fontes.has(n)).map(baixa));
  const dados = (lista) => Promise.all(lista.map((n) => (dadosOk.has(n) ? null : window.DADOS.carrega(n).then(() => dadosOk.add(n)))));
  const pronto = (r) => precisa(r).every((n) => feitos.has(n) || !fontes.has(n)) && dadosDe(r).every((n) => dadosOk.has(n));
  const para = (r) => Promise.all([modulos(precisa(r)), dados(dadosDe(r))]);

  // assistente do clube do coração (botão em toda página), GOL! ao vivo e busca de jogadores
  let pedido = false;
  function ocioso(depois) {
    if (pedido) return;
    pedido = true;
    const espera = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 4000 }) : (f) => setTimeout(f, 1500);
    const quando = () => setTimeout(() => espera(async () => {
      try {
        await modulos(["goal-bug", "clubes-acesso-gol", "pergunte", "pdf-mini", "tecnico"]);
        await dados(["player-stats"]);
        depois?.();
      } catch { /* sem rede agora: a página que precisar pede de novo */ }
      const c = navigator.connection;
      if (c?.saveData || /2g|3g/.test(c?.effectiveType || "")) return;
      for (const [nome, src] of fontes) {
        if (pedidos.has(nome) || /galeria|inglaterra|espanha|italia|alemanha|franca|portugal|arabia|eua|argentina|acesso-mundo|estadios-mundo/.test(nome)) continue; // liga de fora ainda desligada (e o catálogo grande de estádios de fora): não baixa
        const l = document.createElement("link");
        l.rel = "prefetch"; l.as = "script"; l.href = src;
        document.head.appendChild(l);
      }
    }), 2500);
    if (document.readyState === "complete") quando(); else addEventListener("load", quando, { once: true });
  }
  // a busca acha jogadores: o elenco e a ficha chegam quando a pessoa toca no campo
  const busca = () => Promise.all([modulos(ELENCO), dados(["squads", "player-stats"])]);
  /* a página pedida no endereço já começa a baixar daqui, sem esperar o app.js: só baixa (preload); quem roda os arquivos,
     na ordem certa, continua sendo para() */
  function adianta() {
    const [, page = "", id, tab] = location.hash.replace(/^#/, "").split("?")[0].split("/");
    if (!location.hash || !Object.hasOwn(ROTAS, page)) return;
    for (const n of precisa({ page, tab })) {
      if (!fontes.has(n)) continue;
      const l = document.createElement("link");
      l.rel = "preload"; l.as = "script"; l.href = fontes.get(n);
      document.head.appendChild(l);
    }
    const D = window.DADOS;
    if (!D?.carrega) return;
    for (const n of [...(DADOS_DE[page] || []), ...(page === "clube" && tab === "mercado" && /^[a-z-]{2,30}$/.test(id) ? [`mercado/${id}`] : [])]) D.carrega(n).catch(() => {});
  }
  try { adianta(); } catch { /* o caminho normal carrega do mesmo jeito */ }
  window.MODULOS = { pronto, para, ocioso, busca, carrega: modulos, _rotas: ROTAS, _fontes: fontes };
})();
