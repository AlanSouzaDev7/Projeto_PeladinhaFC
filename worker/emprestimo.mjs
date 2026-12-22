/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 0ae2a400d1 · Entre Linhas */
/* Mesa de empréstimos da janela de transferências (o usuário é o dirigente; o clube dono do jogador responde).
   A conversa acontece em etapas, como uma negociação de verdade, e quem decide é a API (não o navegador):
     1. taxa de empréstimo: no mínimo 25% do valor de mercado (renovação: 35%);
     2. salário: quanto do salário o clube do usuário paga (o dono do jogador pede mais quando ele é importante lá);
     3. prazo: 6 a 24 meses (renovação: até 12), sem passar do fim do contrato do jogador;
   Renovação de quem já está emprestado ao clube do usuário: antes de negociar, a API olha os últimos 10 jogos dele pelo
   clube. Se o desempenho foi positivo, o dono do jogador exerce a OBRIGAÇÃO DE COMPRA: não há renovação, o clube do
   usuário fica obrigado a comprá-lo pelo valor de mercado.
   A API não guarda nada (o acordo fica na janela do usuário): cada pedido traz o que já foi acertado e ela confere de
   novo todas as etapas anteriores, então não dá para pular uma etapa nem mudar um valor já recusado.
   Dados: dados/mercado/emprestimos/ do site (scripts/emprestimos-dados.mjs, gerado a cada publicação).
     GET  /emprestimo/regras                 as regras (porcentagens, prazos, critério do desempenho)
     GET  /emprestimo/monitor?clube=<id>     os emprestados ao clube, com os últimos 10 jogos e se a compra seria obrigatória
     POST /emprestimo/negociar               uma rodada da conversa (corpo JSON de até 2 KB) */

export const SITE = "https://entrelinhasfc.pages.dev";
export const REGRAS = {
  taxaNovo: 0.25, // lance mínimo para pegar emprestado: 25% do valor de mercado
  taxaRenovacao: 0.35, // renovação: 35%
  pedidaExtra: 0.05, // o dono do jogador abre a conversa pedindo 5 pontos acima do mínimo
  quaseLa: 0.8, // lance a partir de 80% do mínimo recebe contraproposta; abaixo disso, recusa
  tentativas: 3, // três recusas seguidas na mesma etapa encerram a conversa
  mesesNovo: [6, 12, 18, 24],
  mesesRenovacao: [6, 12],
  // desempenho positivo nos últimos 10 jogos pelo clube (aciona a obrigação de compra)
  positivo: { notasMin: 5, mediaMin: 7.0, participacoesMin: 4, minutosMin: 450 },
};
const CLUBE_OK = /^[a-z][a-z-]{1,30}$/;
const ID_OK = /^[\w-]{1,24}$/;

/* ---------- regras puras (testadas em tests/emprestimo.mjs) ---------- */
// o jogador foi bem nos últimos 10 jogos? Bem = nota média 7,0+ em pelo menos 5 jogos com nota (a nota do site vai de
// 3 a 10, com 6,0 de partida), OU 4+ gols/assistências jogando pelo menos 450 minutos
export function desempenhoPositivo(u10, r = REGRAS.positivo) {
  if (!u10 || !u10.jogos) return { positivo: false, motivo: "sem jogos registrados pelo clube" };
  const ga = (u10.g || 0) + (u10.a || 0);
  const porNota = u10.notas >= r.notasMin && u10.media >= r.mediaMin;
  const porGols = ga >= r.participacoesMin && (u10.min || 0) >= r.minutosMin;
  const media = u10.media != null ? String(u10.media.toFixed(2)).replace(".", ",") : "—";
  const resumo = `${u10.jogos} jogos, ${u10.min || 0} min, ${u10.g || 0} gol${u10.g === 1 ? "" : "s"}, ${u10.a || 0} assistência${u10.a === 1 ? "" : "s"}, nota média ${media}${u10.notas ? ` (${u10.notas} com nota)` : ""}`;
  if (porNota || porGols) return { positivo: true, motivo: porNota ? `nota média ${media} (mínimo 7,0)` : `${ga} participações em gol em ${u10.min} minutos`, resumo };
  return { positivo: false, motivo: `nota média ${media} e ${ga} participações em gol: abaixo do critério`, resumo };
}
// quanto do salário o clube do usuário precisa pagar, no mínimo (o dono quer se livrar do salário de quem não usa,
// e só cede um titular se não pagar nada dele)
export function salarioMinimo(j, tipo) {
  if (tipo === "renovacao") return 70;
  if (j.st === "titular") return 100;
  if (j.st === "reserva") return 60;
  if (j.st) return 40; // pouco usado
  if (j.i != null && j.i <= 21) return 40; // jovem de fora: o dono quer que ele jogue
  return j.v >= 5e6 ? 80 : 60;
}
// meses até o fim do contrato ("2027-06" ou "2027-06-30"), contando de hoje
export function mesesDeContrato(ct, agora = new Date()) {
  const m = /^(\d{4})-(\d{2})/.exec(String(ct || ""));
  if (!m) return null;
  return (+m[1] - agora.getUTCFullYear()) * 12 + (+m[2] - (agora.getUTCMonth() + 1));
}
export function prazoMaximo(j, tipo, agora = new Date()) {
  const lista = tipo === "renovacao" ? REGRAS.mesesRenovacao : REGRAS.mesesNovo;
  let max = lista[lista.length - 1];
  if (tipo === "novo" && j.i != null && j.i > 23) max = 18; // passou dos 23: o dono não cede por dois anos
  // fim do contrato limita o empréstimo novo. Na renovação, a data que a fonte traz para um emprestado é o fim do
  // empréstimo atual (é justamente o que se renova), então não limita
  const ct = tipo === "novo" ? mesesDeContrato(j.ct, agora) : null;
  if (ct != null) max = Math.min(max, lista.filter((x) => x <= ct).pop() || 0);
  return max;
}
const arred = (v) => (v >= 1e6 ? Math.round(v / 5e4) * 5e4 : Math.round(v / 1e4) * 1e4);
export const taxaMinima = (j, tipo) => arred(j.v * (tipo === "renovacao" ? REGRAS.taxaRenovacao : REGRAS.taxaNovo));
export const pedidaInicial = (j, tipo) => arred(j.v * ((tipo === "renovacao" ? REGRAS.taxaRenovacao : REGRAS.taxaNovo) + REGRAS.pedidaExtra));

const eur = (v) => (v >= 1e6 ? `€ ${(v / 1e6).toFixed(2).replace(/\.?0+$/, "").replace(".", ",")} mi` : `€ ${Math.round(v / 1e3)} mil`);
const brl = (v) => (v >= 1e6 ? `R$ ${(v / 1e6).toFixed(1).replace(".", ",")} mi` : `R$ ${Math.round(v / 1e3)} mil`);

/* uma rodada da conversa. jogador = { id, n, v, s, i, st, de, ct, u10, origem }, p = o pedido do usuário.
   Devolve { fase, resultado, mensagem, ... }. Fases: taxa → salario → prazo → fechado; ou obrigacao (renovação com
   desempenho positivo); encerrada (três recusas). */
export function rodada(j, p, agora = new Date()) {
  const tipo = p.tipo === "renovacao" ? "renovacao" : "novo";
  const dono = j.origem;
  const base = { tipo, jogador: { id: j.id, nome: j.n, valor: j.v, salario: j.s, idade: j.i, origem: dono } };
  const tent = Math.max(0, Math.min(9, p.tentativa | 0));
  const minTaxa = taxaMinima(j, tipo), minSal = salarioMinimo(j, tipo), maxMeses = prazoMaximo(j, tipo, agora);
  const lista = (tipo === "renovacao" ? REGRAS.mesesRenovacao : REGRAS.mesesNovo).filter((m) => m <= maxMeses);

  // o que o clube do usuário ainda pode gastar (ausente no modo manager): nenhuma proposta fecha acima disso
  const caixa = p.caixa == null || !Number.isFinite(Number(p.caixa)) ? null : Number(p.caixa);
  const semCaixa = (v, fase) => (caixa != null && v > caixa ? { ...base, fase, resultado: "recusado", semCaixa: true, mensagem: `O seu clube só tem ${eur(Math.max(0, caixa))} para gastar; este negócio custa ${eur(v)}.` } : null);

  // renovação: primeiro o monitor olha os últimos 10 jogos
  if (tipo === "renovacao") {
    const d = desempenhoPositivo(j.u10);
    base.desempenho = { ...d, ultimos10: j.u10 || null };
    if (d.positivo) {
      const falta = p.etapa === "obrigacao" && p.aceita === true && semCaixa(arred(j.v), "obrigacao");
      if (falta) return { ...falta, preco: arred(j.v) };
      if (p.etapa === "obrigacao" && p.aceita === true) return { ...base, fase: "fechado", resultado: "aceito", acordo: { compra: true, preco: arred(j.v) }, mensagem: `Fechado. A compra definitiva de ${j.n} por ${eur(arred(j.v))} está registrada. Ele é seu.` };
      return { ...base, fase: "obrigacao", resultado: null, preco: arred(j.v),
        mensagem: `Acompanhamos os últimos 10 jogos de ${j.n} pelo seu clube: ${d.resumo}. O desempenho foi positivo, e isso aciona a cláusula do contrato: o ${dono} exerce a obrigação de compra. Não há renovação de empréstimo; o seu clube compra o jogador por ${eur(arred(j.v))}, o valor de mercado dele.` };
    }
  } else if (lista.length === 0) {
    return { ...base, fase: "encerrada", resultado: "recusado", mensagem: `O contrato de ${j.n} com o ${dono} acaba em menos de 6 meses. Não emprestamos quem está para sair.` };
  }
  if (tipo === "renovacao" && lista.length === 0) return { ...base, fase: "encerrada", resultado: "recusado", mensagem: `O contrato de ${j.n} acaba em menos de 6 meses: não há como renovar o empréstimo.` };

  const etapa = ["abrir", "taxa", "salario", "prazo"].includes(p.etapa) ? p.etapa : "abrir";
  const taxa = Number(p.taxa), sal = Number(p.salarioPct), meses = Number(p.meses);
  const abertura = tipo === "renovacao"
    ? `${base.desempenho?.resumo ? `Vimos os últimos 10 jogos de ${j.n} com vocês: ${base.desempenho.resumo}. Não chegou ao ponto da obrigação de compra, então dá para conversar sobre renovar. ` : ""}Para renovar o empréstimo, a taxa mínima é 35% do valor de mercado (${eur(j.v)}). Pedimos ${eur(pedidaInicial(j, tipo))}. Qual é a sua proposta?`
    : `Aqui é a diretoria do ${dono}. ${j.n} vale ${eur(j.v)} no mercado. Para emprestar, a taxa parte de 25% desse valor. Pedimos ${eur(pedidaInicial(j, tipo))}. Qual é a sua proposta?`;
  if (etapa === "abrir") return { ...base, fase: "taxa", resultado: null, pedida: pedidaInicial(j, tipo), mensagem: abertura };

  // cada etapa confere de novo as anteriores: não dá para pular nem mudar o que já foi acertado
  const negocia = (valor, minimo, fase, prox, textos) => {
    if (!Number.isFinite(valor) || valor < 0) return { ...base, fase, resultado: "recusado", mensagem: "Não entendi o valor. Mande um número." };
    if (valor >= minimo) return { ...base, fase: prox, resultado: "aceito", mensagem: textos.aceito };
    if (tent + 1 >= REGRAS.tentativas) return { ...base, fase: "encerrada", resultado: "recusado", mensagem: textos.encerra };
    if (valor >= minimo * REGRAS.quaseLa) return { ...base, fase, resultado: "contraproposta", contra: minimo, tentativa: tent + 1, mensagem: textos.contra };
    return { ...base, fase, resultado: "recusado", tentativa: tent + 1, mensagem: textos.recusa };
  };
  if (!Number.isFinite(taxa) || taxa < minTaxa) {
    if (etapa !== "taxa") return { ...base, fase: "taxa", resultado: "recusado", mensagem: "A taxa ainda não foi acertada. Vamos começar por ela." };
    return negocia(taxa, minTaxa, "taxa", "salario", {
      contra: `${eur(taxa)} não fecha, mas estamos perto. Fazemos por ${eur(minTaxa)}, e é o nosso limite.`,
      recusa: `${eur(taxa)} está muito abaixo do que ${j.n} vale. Abaixo de ${tipo === "renovacao" ? "35%" : "25%"} do valor de mercado nem conversamos.`,
      encerra: `Três propostas abaixo do mínimo. Vamos encerrar a conversa por aqui; se quiser, volte depois com outra proposta.`,
    });
  }
  const falta = semCaixa(taxa, "taxa");
  if (falta) return falta;
  if (etapa === "taxa") return { ...base, fase: "salario", resultado: "aceito", minimoSalario: null,
    mensagem: `Taxa de ${eur(taxa)} aceita. Agora o salário: ${j.n} ganha ${brl(j.s)} por mês aqui. Quanto desse salário o seu clube paga? (de 0% a 100%)` };

  if (!Number.isFinite(sal) || sal < minSal || sal > 100) {
    if (etapa !== "salario") return { ...base, fase: "salario", resultado: "recusado", mensagem: "Falta acertar o salário." };
    if (sal > 100) return { ...base, fase: "salario", resultado: "recusado", tentativa: tent, mensagem: "O máximo é 100%: vocês pagam o salário inteiro." };
    const motivo = j.st === "titular" ? `ele é titular aqui` : tipo === "renovacao" ? `ele já está adaptado aí e nós não vamos bancar quem joga por vocês` : `quem vai jogar por vocês, vocês pagam mais do salário`;
    return negocia(sal, minSal, "salario", "prazo", {
      contra: `${sal}% é pouco: ${motivo}. Aceitamos se vocês pagarem ${minSal}% (${brl(j.s * minSal / 100)} por mês).`,
      recusa: `${sal}% não dá: ${motivo}.`,
      encerra: `Sem acordo no salário depois de três tentativas. Encerramos por aqui.`,
    });
  }
  if (etapa === "salario") return { ...base, fase: "prazo", resultado: "aceito", opcoes: lista,
    mensagem: `Combinado: vocês pagam ${sal}% do salário (${brl(j.s * sal / 100)} por mês). Por quanto tempo? Podemos fazer ${lista.join(", ").replace(/, (\d+)$/, " ou $1")} meses.` };

  if (!lista.includes(meses)) {
    const maior = lista[lista.length - 1];
    return { ...base, fase: "prazo", resultado: "contraproposta", contra: maior, opcoes: lista,
      mensagem: meses > maior ? `${meses} meses é tempo demais${j.ct && tipo === "novo" ? ` (o contrato dele vai até ${String(j.ct).slice(0, 7).split("-").reverse().join("/")})` : ""}. O máximo é ${maior} meses.` : `Escolha um prazo entre ${lista.join(", ")} meses.` };
  }
  const salMes = Math.round(j.s * sal / 100);
  return { ...base, fase: "fechado", resultado: "aceito", acordo: { taxa, salarioPct: sal, meses, salarioMes: salMes, ateMes: addMeses(agora, meses), totalSalarios: salMes * meses },
    mensagem: `Negócio fechado! ${j.n} ${tipo === "renovacao" ? "segue emprestado" : "vai emprestado"} ao seu clube por ${meses} meses: taxa de ${eur(taxa)} e ${sal}% do salário (${brl(salMes)} por mês). Boa sorte com ele.` };
}
const addMeses = (d, n) => { const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1)); return `${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, "0")}`; };

/* ---------- dados do site ---------- */
let memo = { ate: 0, clubes: null };
const pedacos = new Map();
export function pedacoDe(id) { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return (h % 64).toString(16).padStart(2, "0"); }
async function lerJson(url, fetcher) {
  const r = await fetcher(url, { cf: { cacheTtl: 600, cacheEverything: true } });
  if (!r.ok) throw new Error(`dados ${r.status}`);
  return r.json();
}
let livres = {}; // {id: nome}: quem está sem clube não se pede emprestado
async function clubes(fetcher, agora = Date.now()) {
  if (memo.clubes && agora < memo.ate) return memo.clubes;
  const d = await lerJson(`${SITE}/dados/mercado/emprestimos/clubes.json`, fetcher);
  memo = { ate: agora + 10 * 60e3, clubes: d.clubes || {} };
  livres = d.livres || {};
  return memo.clubes;
}
async function doGlobal(id, fetcher) {
  const k = pedacoDe(id);
  if (!pedacos.has(k)) { if (pedacos.size > 64) pedacos.clear(); pedacos.set(k, await lerJson(`${SITE}/dados/mercado/emprestimos/g-${k}.json`, fetcher)); }
  return pedacos.get(k)[id] || null;
}
// o jogador e quem é o dono dele, do ponto de vista do clube do usuário
export async function achaJogador(cid, id, tipo, fetcher) {
  const C = await clubes(fetcher);
  if (!C[cid]) return { erro: "clube desconhecido", status: 400 };
  if (tipo === "renovacao") {
    const j = C[cid].jogadores[id];
    if (!j) return { erro: "jogador não está no elenco do clube", status: 404 };
    if (!j.de) return { erro: `${j.n} não está emprestado ao clube: não há empréstimo para renovar`, status: 409 };
    return { ...j, id, origem: j.de };
  }
  if (C[cid].jogadores[id]) return { erro: "o jogador já é do seu clube", status: 409 };
  if (livres[id]) return { erro: `${livres[id]} está livre no mercado: contrate direto, sem pagar a outro clube`, status: 409 };
  for (const [outro, c] of Object.entries(C)) {
    const j = c.jogadores[id];
    if (j && !j.de) return { ...j, id, origem: c.nome || outro };
  }
  const g = await doGlobal(id, fetcher);
  if (!g) return { erro: "jogador não encontrado no mercado", status: 404 };
  const [n, v, i, time, ct] = g;
  // salário estimado como o da janela: ~10% do valor por ano, em reais
  return { id, n, v, i, ct, st: null, s: Math.max(15000, Math.round((v * 0.1 * 6) / 12 / 1000) * 1000), origem: time || "clube dele" };
}

export async function rotaEmprestimo(req, env, cors, { fetcher = fetch, agora = new Date() } = {}) {
  const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: cors });
  const url = new URL(req.url), path = url.pathname.replace(/\/+$/, "");
  try {
    if (path === "/emprestimo/regras") {
      if (req.method !== "GET") return json({ erro: "método não permitido" }, 405);
      return json({ regras: REGRAS });
    }
    if (path === "/emprestimo/monitor") {
      if (req.method !== "GET") return json({ erro: "método não permitido" }, 405);
      const cid = url.searchParams.get("clube") || "";
      if (!CLUBE_OK.test(cid)) return json({ erro: "clube inválido" }, 400);
      const C = await clubes(fetcher);
      if (!C[cid]) return json({ erro: "clube desconhecido" }, 404);
      const emprestados = Object.entries(C[cid].jogadores).filter(([, j]) => j.de).map(([id, j]) => {
        const d = desempenhoPositivo(j.u10);
        return { id, nome: j.n, dono: j.de, valor: j.v, ultimos10: j.u10, positivo: d.positivo, motivo: d.motivo,
          situacao: d.positivo ? `obrigação de compra: o ${j.de} pode exigir a compra por ${eur(arred(j.v))}` : `renovação possível, com taxa mínima de ${eur(taxaMinima(j, "renovacao"))}` };
      });
      return json({ clube: cid, emprestados, criterio: REGRAS.positivo });
    }
    if (path === "/emprestimo/negociar") {
      if (req.method !== "POST") return json({ erro: "método não permitido" }, 405);
      const txt = await req.text();
      if (!txt || txt.length > 2000) return json({ erro: "corpo inválido" }, 400);
      let p;
      try { p = JSON.parse(txt); } catch { return json({ erro: "corpo inválido" }, 400); }
      if (!p || typeof p !== "object" || Array.isArray(p)) return json({ erro: "corpo inválido" }, 400);
      if (!CLUBE_OK.test(String(p.clube || "")) || !ID_OK.test(String(p.jogador || ""))) return json({ erro: "clube ou jogador inválido" }, 400);
      if (!["novo", "renovacao"].includes(p.tipo)) return json({ erro: "tipo inválido" }, 400);
      const j = await achaJogador(p.clube, String(p.jogador), p.tipo, fetcher);
      if (j.erro) return json({ erro: j.erro }, j.status);
      return json(rodada(j, p, agora));
    }
    return json({ erro: "rota desconhecida" }, 404);
  } catch {
    return json({ erro: "a mesa de negociação está fora do ar; tente de novo em instantes" }, 503);
  }
}
export const _emprestimo = { reset: () => { memo = { ate: 0, clubes: null }; pedacos.clear(); } };
