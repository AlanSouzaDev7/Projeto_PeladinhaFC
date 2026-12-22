# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 1758de0159 · Entre Linhas
"""Calendário da temporada seguinte (server/temporada.py), sem internet: rodadas, divisões e mudança de data.
Uso: python -X utf8 tests/temporada_casos.py"""
import json
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "server"))
import placar_api as P  # noqa: E402
import temporada as T  # noqa: E402

ok = 0


def caso(nome, certo):
    global ok
    assert certo, nome
    ok += 1
    print("ok ", nome)


D = T.DIVISOES[2027]
caso("20 clubes em cada divisão, nenhum nas duas", len(set(D["a"])) == 20 and len(set(D["b"])) == 20 and not set(D["a"]) & set(D["b"]))
caso("quem sobe está na A e quem cai está na B", set(D["sobem"]) <= set(D["a"]) and set(D["caem"]) <= set(D["b"]))
antiga = set(T.DIVISOES[2026]["a"])
caso("A de 2027 = A de 2026 - caíram + subiram", set(D["a"]) == (antiga - set(D["caem"])) | set(D["sobem"]))

with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "dados", "temporadas", "2027.json"), encoding="utf-8") as f:
    G = json.load(f)
caso("tabela publicada fecha: 380 jogos, 38 rodadas", T.confere(G["jogos"], D["a"]) == [])
r1 = {(j["casa"], j["fora"]) for j in G["jogos"] if j["rodada"] == 1}
caso("1ª rodada igual à divulgada pela CBF em 19/12/2026", r1 == {
    ("fluminense", "mirassol"), ("vasco", "corinthians"), ("palmeiras", "fortaleza"), ("sao-paulo", "bahia"), ("novorizontino", "coritiba"),
    ("atletico-mg", "juventude"), ("gremio", "bragantino"), ("athletico-pr", "santos"), ("vitoria", "cruzeiro"), ("vila-nova", "flamengo")})
novos = [{k: v for k, v in j.items() if k != "rodada"} for j in G["jogos"]]
alvo = next(j for j in novos if j["estado"] == "pre")
alvo.update(data="2027-12-30", hora="21:30")
rod = next(j["rodada"] for j in G["jogos"] if j["id"] == alvo["id"])
lista, mudou = T.junta(G, novos, "2027-01-10")
caso("jogo com data nova continua na mesma rodada e a mudança é registrada",
     next(j for j in lista if j["id"] == alvo["id"])["rodada"] == rod and {(m["campo"], m["para"]) for m in mudou} == {("data", "2027-12-30"), ("hora", "21:30")})
caso("leitura pela metade é recusada", bool(T.confere(lista[:200], D["a"])))
# virada: o site só troca de campeonato na semana da 1ª rodada, não no réveillon
caso("1º de janeiro continua em 2026; na semana da 1ª rodada passa para 2027",
     T.ano_brasileirao("2026-12-31") == 2026 and T.ano_brasileirao("2027-01-01") == 2026 and T.ano_brasileirao("2027-01-24") == 2026 and T.ano_brasileirao("2027-01-25") == 2027)
caso("em janeiro o calendário do clube lê as duas temporadas; depois da virada, só a nova", T.anos_jogos("2027-01-10") == [2026, 2027] and T.anos_jogos("2027-02-01") == [2027])
caso("quem sobe joga a Série B até a virada e a A depois; quem cai, o contrário",
     T.liga_de("fortaleza", "2026-12-20") == "bra.2" and T.liga_de("fortaleza", "2027-01-25") == "bra.1" and T.liga_de("remo", "2026-12-20") == "bra.1" and T.liga_de("remo", "2027-01-25") == "bra.2")
R = T.rodadas_do_site(2027)
caso("as 38 rodadas de 2027 no formato do site", len(R) == 38 and all(len(g) == 10 for g in R.values()) and P.current_round(R) == 1)
import competicoes as C  # noqa: E402
pub = {"temporada": "2026", "jogos": [{"data": "2026-11-28", "estado": "post"}]}
nova = {"temporada": "2027", "jogos": [{"data": "2027-03-20", "estado": "pre"}]}
caso("Série B: a edição de 2026 fica no site até 15 dias antes da de 2027", C.fica_a_anterior(nova, pub, "2027-01-02") and not C.fica_a_anterior(nova, pub, "2027-03-10") and C.fica_a_anterior({"temporada": "2027", "jogos": []}, pub, "2027-01-02"))
caso("competição que começou entra na hora", not C.fica_a_anterior({"temporada": "2027", "jogos": [{"data": "2027-01-10", "estado": "post"}]}, pub, "2027-01-10"))
agora = P.calendar.timegm((2027, 2, 1, 12, 0, 0))
caso("placar do dia: só jogos perto de hoje", P.perto(["a", "b", None, None, "2027-02-03"], agora) and not P.perto(["a", "b", None, None, "2027-06-01"], agora) and not P.perto(["a", "b", 1, 0, "2027-01-20"], agora))
print(f"\n{ok} casos da temporada passaram")
