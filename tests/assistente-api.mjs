/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura c0ebce2222 · Entre Linhas */
/* Testes da API do assistente (worker/assistente.mjs) sem internet: ESPN e Wikipédia simuladas.
   Confere entradas validadas, que só os dois endereços permitidos são chamados, que a validação pega uma tabela que
   não bate com os jogos, a confiança da pesquisa e as respostas da rota (cache, método, parâmetros).
   Uso: node tests/assistente-api.mjs */
import { temporada, pesquisa, rotaAssistente } from "../worker/assistente.mjs";

let falhas = 0;
const caso = (nome, ok, extra = "") => { console.log(`${ok ? "ok   " : "FALHA"} ${nome}${extra ? ` — ${extra}` : ""}`); if (!ok) falhas++; };
const chamadas = [];
const resposta = (o) => new Response(JSON.stringify(o), { status: 200 });
// fonte simulada: Cruzeiro (ESPN 2022), 3 jogos no Brasileirão (2V 1E), tabela coerente
const jogo = (data, casa, gf, ga, adv = "Santos") => ({ date: `${data}T19:00Z`, competitions: [{ status: { type: { completed: true } }, competitors: [
  { team: { id: "2022", displayName: "Cruzeiro" }, homeAway: casa ? "home" : "away", score: { value: gf } }, { team: { id: "9", displayName: adv }, homeAway: casa ? "away" : "home", score: { value: ga } }] }] });
function fonte({ vitoriasTabela = 2 } = {}) {
  return async (url) => {
    chamadas.push(String(url));
    const u = String(url);
    if (u.includes("/standings")) return resposta({ children: [{ standings: { entries: [
      { team: { id: "2022", displayName: "Cruzeiro" }, stats: [["rank", 1], ["points", 3 * vitoriasTabela + 1], ["gamesPlayed", 3], ["wins", vitoriasTabela], ["ties", 1], ["losses", 3 - vitoriasTabela - 1], ["pointsFor", 5], ["pointsAgainst", 2]].map(([name, value]) => ({ name, value })) },
      { team: { id: "9", displayName: "Santos" }, stats: [["rank", 2], ["points", 1], ["gamesPlayed", 3], ["wins", 0], ["ties", 1], ["losses", 2], ["pointsFor", 2], ["pointsAgainst", 5]].map(([name, value]) => ({ name, value })) }] } }] });
    if (u.includes("/bra.1/teams/2022/schedule")) return resposta({ events: [jogo("2025-04-01", true, 2, 0), jogo("2025-05-01", false, 1, 1), jogo("2025-06-01", true, 2, 1)] });
    if (u.includes("/schedule")) return resposta({ events: [] });
    if (u.includes("/roster")) return resposta({ athletes: [{ displayName: "Kaio Jorge", statistics: { splits: { categories: [{ stats: [{ name: "totalGoals", value: 3 }, { name: "goalAssists", value: 1 }, { name: "appearances", value: 3 }] }] } } }] });
    if (u.startsWith("https://pt.wikipedia.org/")) return resposta({ query: { pages: [{ title: "Cruzeiro Esporte Clube", extract: "== História ==\nO Cruzeiro foi fundado em 1921 por imigrantes italianos em Belo Horizonte, com o nome de Palestra Itália. Com um time embalado, o Cruzeiro conquistou sua primeira Copa Libertadores no ano de 1976, em final contra o River Plate. O estádio Mineirão foi inaugurado em 1965 e virou a casa do clube nas grandes decisões do futebol mineiro." }] } });
    return new Response("não", { status: 404 });
  };
}

// 1) entradas
caso("clube fora da lista é recusado", (await temporada("time-falso", 2025, { fetcher: fonte() })).status === 400);
caso("ano muito antigo é recusado", (await temporada("cruzeiro", 1990, { fetcher: fonte() })).status === 400);
caso("ano no futuro é recusado", (await temporada("cruzeiro", 2099, { fetcher: fonte(), agora: new Date("2026-12-10") })).status === 400);
// 2) temporada coerente: valida
chamadas.length = 0;
const t = await temporada("cruzeiro", 2025, { fetcher: fonte() });
caso("temporada montada: 3 jogos, 2V 1E 0D, 5 x 2", t.competicoes?.["Brasileirão"]?.jogos === 3 && t.competicoes["Brasileirão"].v === 2 && t.competicoes["Brasileirão"].gp === 5 && t.competicoes["Brasileirão"].gc === 2, JSON.stringify(t.competicoes?.["Brasileirão"] && { j: t.competicoes["Brasileirão"].jogos, v: t.competicoes["Brasileirão"].v }));
caso("validação passa quando tabela e jogos batem", t.validacao?.ok === true, t.validacao?.checagens?.filter((c) => !c.ok).map((c) => c.nome).join("; "));
caso("artilheiro do clube na temporada", t.artilheiros?.[0]?.nome === "Kaio Jorge" && t.artilheiros[0].gols === 3);
caso("só chama a ESPN (site.api.espn.com)", chamadas.length > 0 && chamadas.every((u) => u.startsWith("https://site.api.espn.com/apis/")), chamadas.find((u) => !u.startsWith("https://site.api.espn.com/apis/")) || "");
// 3) tabela que não bate com os jogos: a validação pega
const ruim = await temporada("cruzeiro", 2025, { fetcher: fonte({ vitoriasTabela: 1 }) });
caso("tabela diferente dos jogos: validação reprova", ruim.validacao?.ok === false && ruim.validacao.checagens.some((c) => !c.ok && /vitórias/.test(c.nome)), ruim.validacao?.checagens?.filter((c) => !c.ok).map((c) => c.detalhe).join("; "));
// 4) fonte fora do ar: não quebra
const fora = await temporada("cruzeiro", 2025, { fetcher: async () => { throw new Error("sem rede"); } });
caso("fonte fora do ar: erro controlado (sem quebrar)", fora.erro && fora.status === 404);
// 5) pesquisa: frases relevantes, confiança, só a Wikipédia
chamadas.length = 0;
const p1 = await pesquisa("cruzeiro", "quando o Cruzeiro ganhou a primeira Libertadores?", { fetcher: fonte() });
caso("pesquisa acha a frase que responde (1976)", p1.frases.length === 1 && p1.frases[0].includes("1976") && p1.confianca === "alta", `${p1.confianca}: ${p1.frases[0]?.slice(0, 60)}`);
caso("títulos de seção não entram nas frases", !p1.frases.some((f) => f.includes("==")));
caso("pesquisa só chama a Wikipédia em português", chamadas.length === 1 && chamadas[0].startsWith("https://pt.wikipedia.org/w/api.php"), chamadas[0]);
const p2 = await pesquisa("cruzeiro", "quem foi o técnico campeão da Libertadores?", { fetcher: fonte() });
caso("\"quem\" sem nome de pessoa na frase: confiança baixa", p2.confianca === "baixa", p2.frases[0]?.slice(0, 60));
const p3 = await pesquisa("cruzeiro", "<script>alert(1)</script> https://evil.example/x estadio", { fetcher: fonte() });
caso("pergunta com script ou endereço não muda o destino", chamadas.every((u) => u.startsWith("https://pt.wikipedia.org/")) && !p3.frases.some((f) => /script|evil/.test(f)));
caso("pesquisa de clube fora da lista é recusada", (await pesquisa("time-falso", "historia", { fetcher: fonte() })).status === 400);
// 6) rota: método, parâmetros, cache
const env = {}, cors = { "access-control-allow-origin": "*" };
const rota = (q, m = "GET") => rotaAssistente(new Request(`https://w.test${q}`, { method: m }), env, cors, { fetcher: fonte() });
caso("POST recusado (405)", (await rota("/assistente/temporada?clube=cruzeiro&ano=2025", "POST")).status === 405);
caso("parâmetro inválido (400)", (await rota("/assistente/temporada?clube=../../x&ano=2025")).status === 400);
caso("pergunta gigante recusada (400)", (await rota(`/assistente/pesquisa?clube=cruzeiro&q=${"a".repeat(500)}`)).status === 400);
const ok = await rota("/assistente/temporada?clube=cruzeiro&ano=2025");
caso("temporada encerrada fica em cache por 7 dias", ok.status === 200 && /max-age=604800/.test(ok.headers.get("cache-control") || ""), ok.headers.get("cache-control"));

console.log(falhas ? `\n${falhas} FALHA(S)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
