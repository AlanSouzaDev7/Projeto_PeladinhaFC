# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 629e97d20d · Entre Linhas
"""Entre Linhas — calendário do Brasileirão por temporada (dados/temporadas/<ano>.json).

Um arquivo por ano, com os clubes de cada divisão, as 38 rodadas e os jogos. A troca de divisão é dado, não código: para a
próxima virada, basta acrescentar o ano em DIVISOES (lista oficial da CBF).

De onde vem: calendário de cada clube na ESPN, que já traz a tabela básica divulgada pela CBF em 19/12/2026 (um dia por
rodada, o que dá o número dela). O número da rodada fica guardado pelo id do jogo: quando a CBF detalhar dia, hora e
estádio, só isso muda, a mudança vai para "mudancas" e o jogo não troca de rodada.
"""
import json
import os
import time

P = None  # módulo placar_api

PASTA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "dados", "temporadas")
RODADAS, CLUBES_N = 38, 20
CADA = 6 * 3600  # a tabela muda pouco: relê no máximo a cada 6 h

# dia em que o site troca de campeonato. Até lá valem a tabela, os números e os clubes do ano anterior: usar o ano do
# calendário apagaria a temporada inteira em 1º de janeiro, quase um mês antes da 1ª rodada
VIRADA = {2027: "2027-01-25"}
PRIMEIRA = 2026
DIVISOES = {
    2026: {"a": ["athletico-pr", "atletico-mg", "bahia", "botafogo", "bragantino", "chapecoense", "corinthians", "coritiba", "cruzeiro", "flamengo",
                 "fluminense", "gremio", "internacional", "mirassol", "palmeiras", "remo", "santos", "sao-paulo", "vasco", "vitoria"]},
    2027: {
        "inicio": "2027-01-27", "fim": "2027-12-01",
        "pausa": {"de": "2027-06-24", "ate": "2027-07-25", "motivo": "Copa do Mundo Feminina no Brasil"},
        "estaduais": {"de": "2027-01-10", "ate": "2027-03-07"},
        "fonte": {"nome": "CBF", "titulo": "CBF divulga tabela do Campeonato Brasileiro Série A 2027", "data": "2026-12-19", "url": "https://www.cbf.com.br/"},
        "sobem": ["fortaleza", "juventude", "novorizontino", "vila-nova"],
        "caem": ["botafogo", "chapecoense", "internacional", "remo"],
        "a": ["athletico-pr", "atletico-mg", "bahia", "bragantino", "corinthians", "coritiba", "cruzeiro", "flamengo", "fluminense", "fortaleza",
              "gremio", "juventude", "mirassol", "novorizontino", "palmeiras", "santos", "sao-paulo", "vasco", "vila-nova", "vitoria"],
        "b": ["athletic", "atletico-go", "botafogo", "botafogo-sp", "ceara", "chapecoense", "crb", "criciuma", "cuiaba", "ferroviaria",
              "goias", "inter-limeira", "internacional", "maringa", "nautico", "operario-pr", "remo", "santa-cruz", "sao-bernardo", "sport"],
    },
}


def ano_brasileirao(hoje=None):
    """Ano do campeonato que está no site hoje (muda na VIRADA, não no réveillon)."""
    hoje = hoje or time.strftime("%Y-%m-%d", time.gmtime(time.time() - 3 * 3600))
    return max([PRIMEIRA] + [a for a, d in VIRADA.items() if hoje >= d])


def anos_jogos(hoje=None):
    """Temporadas lidas no calendário de cada clube: a do Brasileirão do site e a do ano corrente (estaduais de janeiro)."""
    hoje = hoje or time.strftime("%Y-%m-%d", time.gmtime(time.time() - 3 * 3600))
    return sorted({ano_brasileirao(hoje), int(hoje[:4])})


def serie_a(hoje=None):
    return DIVISOES[ano_brasileirao(hoje)]["a"]


def liga_de(cid, hoje=None):
    """Campeonato nacional do clube na temporada do site: quem não está na Série A disputa a Série B."""
    return "bra.1" if cid in serie_a(hoje) else "bra.2"


def rodadas_do_site(ano):
    """As 38 rodadas no formato de live-data: {rodada: [[casa, fora, gols, gols, data, hora, estádio, id, situação]]}."""
    out = {}
    for j in _ler(ano).get("jogos") or []:
        g = j.get("gols") or [None, None]
        out.setdefault(str(j["rodada"]), []).append([j["casa"], j["fora"], g[0], g[1], j["data"], j["hora"], j["local"], j["id"], {"state": j["estado"], "gols": []} if j["estado"] != "pre" else None])
    return out


def _ids():
    return {c: d["espn"] for c, d in P.CLUBS.items()}


def _ler(ano):
    try:
        with open(os.path.join(PASTA, f"{ano}.json"), encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def ler_jogo(ev, por_espn, ano):
    """Um jogo da ESPN -> {id, data, hora, casa, fora, gols, estado, local}; None se não é da Série A do ano."""
    c = ev["competitions"][0]
    lados = {x.get("homeAway"): x for x in c.get("competitors") or []}
    casa, fora = (por_espn.get(str(((lados.get(k) or {}).get("team") or {}).get("id"))) for k in ("home", "away"))
    st = c["status"]["type"]
    estado = P.estado_jogo(st)
    t = time.gmtime(P.calendar.timegm(time.strptime(ev["date"][:16], "%Y-%m-%dT%H:%M")) - 3 * 3600)
    data = time.strftime("%Y-%m-%d", t)
    if not casa or not fora or data[:4] != str(ano):
        return None
    j = {"id": str(ev["id"]), "data": data, "hora": None if c.get("timeValid") is False or st.get("state") != estado else time.strftime("%H:%M", t),
         "casa": casa, "fora": fora, "estado": estado, "local": P.clean_text((c.get("venue") or {}).get("fullName") or "", 60) or None}
    if estado in ("in", "post"):
        j["gols"] = [P.score_of(lados["home"])[0], P.score_of(lados["away"])[0]]
    return j


def numera(jogos):
    """{id: rodada} da tabela básica: um dia nominal por rodada, dez jogos em cada. None se a tabela não fecha assim
    (já detalhada em vários dias): aí vale só o número guardado antes."""
    dias = {}
    for j in jogos:
        dias.setdefault(j["data"], []).append(j["id"])
    blocos = [dias[d] for d in sorted(dias)]
    if len(blocos) != RODADAS or any(len(b) != CLUBES_N // 2 for b in blocos):
        return None
    return {i: n for n, b in enumerate(blocos, 1) for i in b}


def confere(jogos, clubes):
    """Erros da tabela: 380 jogos, cada par uma vez em cada mando, cada clube uma vez por rodada."""
    erros = []
    if len(jogos) != RODADAS * CLUBES_N // 2:
        erros.append(f"{len(jogos)} jogos em vez de {RODADAS * CLUBES_N // 2}")
    if len({(j["casa"], j["fora"]) for j in jogos}) != len(jogos):
        erros.append("confronto repetido com o mesmo mando")
    if {c for j in jogos for c in (j["casa"], j["fora"])} != set(clubes):
        erros.append("clubes diferentes da lista da Série A")
    for r in range(1, RODADAS + 1):
        quem = [c for j in jogos if j.get("rodada") == r for c in (j["casa"], j["fora"])]
        if len(quem) != CLUBES_N or len(set(quem)) != CLUBES_N:
            erros.append(f"{r}ª rodada incompleta")
    return erros


def junta(antes, novos, hoje):
    """Jogos novos com a rodada guardada e a lista do que mudou (data, hora, estádio) desde a última leitura."""
    velhos = {j["id"]: j for j in antes.get("jogos") or []}
    rodada = {i: j["rodada"] for i, j in velhos.items() if j.get("rodada")} or numera(novos) or {}
    mudou = []
    for j in novos:
        j["rodada"] = rodada.get(j["id"])
        v = velhos.get(j["id"])
        for campo in ("data", "hora", "local"):
            if v and j.get(campo) and v.get(campo) != j[campo] and j["estado"] == "pre":
                mudou.append({"em": hoje, "id": j["id"], "campo": campo, "de": v.get(campo), "para": j[campo]})
    return sorted(novos, key=lambda j: (j["rodada"] or 99, j["data"], j["hora"] or "99", j["casa"])), mudou


def atualizar(ano=2027, agora=None, forcar=False):
    agora = agora or time.time()
    D, antes = DIVISOES[ano], _ler(ano)
    if not forcar and agora - antes.get("quando", 0) < CADA:
        return antes
    ids = _ids()
    por_espn, jogos = {ids[c]: c for c in D["a"]}, {}
    for c in D["a"]:
        d = P.get_json(f"{P.ESPN_WEB}/site/v2/sports/soccer/bra.1/teams/{ids[c]}/schedule?season={ano}&fixture=true")
        e = P.get_json(f"{P.ESPN_WEB}/site/v2/sports/soccer/bra.1/teams/{ids[c]}/schedule?season={ano}")
        for ev in (d.get("events") or []) + (e.get("events") or []):
            j = ler_jogo(ev, por_espn, ano)
            if j:
                jogos[j["id"]] = j
    lista, mudou = junta(antes, list(jogos.values()), time.strftime("%Y-%m-%d", time.gmtime(agora - 3 * 3600)))
    erros = confere(lista, D["a"])
    if erros:  # leitura pela metade não apaga a tabela boa
        P.log(f"temporada {ano}: tabela recusada ({'; '.join(erros[:3])}); fica a anterior")
        return antes
    out = {"ano": ano, "quando": int(agora), "atualizado": time.strftime("%d/%m/%Y às %H:%M", time.gmtime(agora - 3 * 3600)),
           **{k: D[k] for k in ("inicio", "fim", "pausa", "estaduais", "fonte", "sobem", "caem", "a", "b")},
           "mudancas": ((antes.get("mudancas") or []) + mudou)[-300:], "jogos": lista}
    os.makedirs(PASTA, exist_ok=True)
    with open(os.path.join(PASTA, f"{ano}.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    P.log(f"temporada {ano}: {len(lista)} jogos em {RODADAS} rodadas; {len(mudou)} mudança(s)")
    return out


if __name__ == "__main__":
    import placar_api
    P = placar_api
    r = atualizar(forcar=True)
    print(len(r.get("jogos") or []), "jogos;", [f"{j['casa']} x {j['fora']}" for j in r.get("jogos") or [] if j["rodada"] == 1])
