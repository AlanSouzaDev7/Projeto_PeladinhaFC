/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 6c0154204a · Entre Linhas */
/* ==========================================================================
   Entre Linhas — API de cotas: protege a cota diária de gravações do banco (D1 grátis: 100 mil linhas por dia)
   Sem isto, quem quisesse derrubar o site não precisaria invadir nada: bastava repetir pedidos de gravação (sem login,
   ou com uma conta Google qualquer) até a cota do dia acabar. Aí o robô não gravava mais os dados, o banco continuava
   respondendo com os dados velhos, login e bolão paravam, até a meia-noite (UTC).
   Três camadas:
     1) por origem, por minuto: rotas sem login (erros, buscas, avisos, votos) têm um limite próprio e baixo
        (binding LIMITE_ANONIMO no wrangler.toml; sem ele, contador na memória);
     2) teto global por hora para cada rota sem login, somando todo mundo (contagem no banco guardada 1 minuto em cada
        instância, para a própria checagem não virar um ataque à cota de leitura);
     3) orçamento diário de linhas gravadas por conta (sincronização, palpites, apelido, ligas).
   No pior caso, todas as rotas sem login juntas gastam ~40 mil gravações por dia: sobra sempre a maior parte para o robô.
   ========================================================================== */

export const ANONIMO_POR_MINUTO = 20;
// teto por hora (todas as origens juntas) e como contar no banco
export const TETOS = {
  erro: { porHora: 120, sql: "SELECT COUNT(*) AS n FROM erros WHERE quando > ?1", desde: (t) => t - 3600e3 },
  busca: { porHora: 3000, sql: "SELECT COALESCE(SUM(n), 0) AS n FROM buscas WHERE hora = ?1", desde: (t) => new Date(t).toISOString().slice(0, 13).replace(/[-T]/g, "") },
  alerta: { porHora: 300, sql: "SELECT COUNT(*) AS n FROM alertas WHERE criado > ?1", desde: (t) => t - 3600e3 },
  janela: { porHora: 400, sql: "SELECT COUNT(*) AS n FROM janela_elencos WHERE quando > ?1", desde: (t) => t - 3600e3 },
  jogada: { porHora: 1500, sql: "SELECT COUNT(*) AS n FROM jogadas WHERE quando > ?1", desde: (t) => t - 3600e3 },
  voto: { porHora: 800, sql: "SELECT COUNT(*) AS n FROM torcida_votos WHERE quando > ?1", desde: (t) => t - 3600e3 },
};
export const CONTA_LINHAS_DIA = 3000; // uma pessoa de verdade grava algumas dezenas por dia

let memoria = new Map(), cache = {};

/* camada 1: limite por origem para as rotas sem login */
export async function limiteAnonimo(env, origem) {
  if (env.LIMITE_ANONIMO?.limit) {
    try { return (await env.LIMITE_ANONIMO.limit({ key: `anon:${origem}` })).success; } catch { /* cai na memória */ }
  }
  const min = Math.floor(Date.now() / 60e3), k = `${origem}:${min}`;
  if (memoria.size > 5000) memoria = new Map([...memoria].filter(([kk]) => kk.endsWith(`:${min}`)));
  const n = (memoria.get(k) || 0) + 1;
  memoria.set(k, n);
  return n <= ANONIMO_POR_MINUTO;
}

/* camada 2: teto global por hora; true = ainda pode gravar */
export async function dentroDoTeto(env, rota, agora = Date.now()) {
  const t = TETOS[rota];
  if (!t || !env.DB) return true;
  const c = cache[rota];
  if (!c || agora > c.ate) {
    try {
      const r = await env.DB.prepare(t.sql).bind(t.desde(agora)).first();
      cache[rota] = { n: Number(r?.n) || 0, ate: agora + 60e3 };
    } catch { cache[rota] = { n: 0, ate: agora + 60e3 }; }
  }
  if (cache[rota].n >= t.porHora) return false;
  cache[rota].n++; // conta localmente até a próxima leitura
  return true;
}

/* as duas camadas juntas, para as rotas sem login */
export async function cotaAnonima(env, rota, origem) {
  if (!(await limiteAnonimo(env, origem))) return { ok: false, status: 429, erro: "Muitos pedidos em pouco tempo. Tente de novo em 1 minuto." };
  if (!(await dentroDoTeto(env, rota))) return { ok: false, status: 503, erro: "Serviço ocupado agora. Tente mais tarde." };
  return { ok: true };
}

/* camada 3: gasta n linhas do orçamento diário da conta; false = acabou o orçamento de hoje */
export async function gastaCotaConta(env, usuario, n, agora = Date.now()) {
  if (!n) return true;
  const dia = new Date(agora).toISOString().slice(0, 10);
  try {
    const r = await env.DB.prepare(`UPDATE usuarios SET cota_n = CASE WHEN cota_dia = ?2 THEN cota_n + ?3 ELSE ?3 END, cota_dia = ?2
      WHERE id = ?1 RETURNING cota_n`).bind(usuario, dia, n).first();
    return !r || Number(r.cota_n) <= CONTA_LINHAS_DIA;
  } catch { return true; } // sem as colunas novas (migração não aplicada): não trava a conta
}

export const _cotas = { reset: () => { memoria = new Map(); cache = {}; } };
