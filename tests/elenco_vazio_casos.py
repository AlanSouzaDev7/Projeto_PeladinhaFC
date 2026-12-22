# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 24b0fc4e3c · Entre Linhas
"""Lista de elenco vazia na ESPN (férias) não apaga posição nem idade de ninguém. Sem internet.
Uso: python -X utf8 tests/elenco_vazio_casos.py"""
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "server"))
import placar_api as a  # noqa: E402

ok = 0


def caso(nome, certo):
    global ok
    assert certo, nome
    ok += 1
    print("ok ", nome)


def atleta(i, pos):
    return {"id": str(i), "displayName": f"Jogador {i}", "jersey": str(i), "age": 25, "position": {"abbreviation": pos}}


CHEIO = [atleta(i, "G" if i < 3 else "D") for i in range(1, 25)]
pedidos = []


def fonte(respostas):
    def get_json(url):
        pedidos.append(url)
        for trecho, r in respostas:
            if trecho in url:
                return r
        return {"athletes": [], "events": [], "season": {"year": 2026}}
    return get_json


a.get_json = fonte([("bra.1/teams/819/roster?season=2026", {"athletes": CHEIO})])
caso("lista vazia: busca a da temporada atual", len(a.roster("bra.1", "819")["athletes"]) == 24)
a.get_json = fonte([("bra.2/teams/819/roster?season=2026", {"athletes": CHEIO})])
caso("clube que mudou de divisão: acha na outra", len(a.roster("bra.1", "819")["athletes"]) == 24)
pedidos.clear()
a.get_json = fonte([("roster", {"athletes": CHEIO})])
a.roster("bra.1", "819")
caso("lista normal: um pedido só", len(pedidos) == 1)

# a ESPN sem nada, em temporada nenhuma, e a súmula do último jogo com 2 nomes novos
antigo = {cid: [[r["id"] and int(r["id"]), r["displayName"], r["position"]["abbreviation"], 25, r["id"]] for r in CHEIO] for cid in a.CLUBS}
a._ler_squads_js = lambda: (antigo, {}, {})
FLA = a.CLUBS["flamengo"]["espn"]
lado = lambda t, m: {"team": {"id": t, "displayName": t}, "homeAway": m, "score": "1"}
novo = lambda i, p: {"starter": True, "formationPlace": "1", "jersey": str(i), "athlete": {"id": str(i), "displayName": f"Novo {i}"}, "position": {"abbreviation": p}}
a.get_json = fonte([
    ("scoreboard", {"events": [{"id": "9", "date": "2026-12-02T20:00Z", "status": {"type": {"completed": True}}, "competitions": [{"competitors": [lado(FLA, "home"), lado("1", "away")]}]}]}),
    ("summary", {"rosters": [{"team": {"id": FLA}, "roster": [novo(90, "G"), novo(91, "SUB")]}], "header": {"competitions": [{"competitors": [lado(FLA, "home"), lado("1", "away")]}]}})])
a.update_squads()
fla = a.state["squads"]["flamengo"]
caso("ESPN sem lista nenhuma: fica a anterior, com goleiros e idades", sum(1 for r in fla if r[2] == "G") == 3 and sum(1 for r in fla if r[3]) == 24)
caso("quem veio da súmula: goleiro entra como goleiro", next(r for r in fla if r[4] == "90")[2] == "G" and next(r for r in fla if r[4] == "91")[2] == "M")
print(f"\n{ok} casos passaram")
