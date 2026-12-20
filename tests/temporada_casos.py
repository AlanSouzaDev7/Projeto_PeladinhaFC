# © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins.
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
antiga = set(P.CLUBS)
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
print(f"\n{ok} casos da temporada passaram")
