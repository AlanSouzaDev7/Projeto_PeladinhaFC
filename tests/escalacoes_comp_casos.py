# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 2baa66647d · Entre Linhas
"""Casos das escalações das outras competições (server/escalacoes_comp.py): leitura da súmula da ESPN e último jogo de cada clube.
Uso: python -X utf8 tests/escalacoes_comp_casos.py"""
import json
import os
import re
import sys
import tempfile
import types

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "server"))
import escalacoes_comp as E  # noqa: E402

falhas = 0


def caso(nome, ok, extra=""):
    global falhas
    print(("ok   " if ok else "FALHA"), nome, extra)
    falhas += 0 if ok else 1


POS = ["G", "CD-L", "CD-R", "LB", "RB", "AM", "LM", "RM", "F", "AM-L", "AM-R"]


def roster(tid, base):
    tit = [{"starter": True, "jersey": str(i + 1), "formationPlace": i + 1, "position": {"abbreviation": POS[i]}, "athlete": {"id": f"{base}{i}", "displayName": f"Jogador {base}{i}"}} for i in range(11)]
    res = [{"starter": False, "jersey": str(20 + i), "formationPlace": 0, "position": {"abbreviation": "SUB"}, "athlete": {"id": f"{base}r{i}", "displayName": f"Reserva {base}{i}"}} for i in range(5)]
    return {"team": {"id": tid}, "formation": "4-2-3-1", "roster": tit + res}


raiz = tempfile.mkdtemp()
lidos = []


def get(url, **k):
    lidos.append(url)
    jid = re.search(r"event=(\d+)", url).group(1)
    return json.dumps({"rosters": [roster("10", "a" + jid), roster("20", "b" + jid)]}).encode()


E.P = types.SimpleNamespace(ROOT=raiz, log=lambda *a: None, get=get, clean_text=lambda s, n=80: str(s)[:n], clean_deep=lambda d: d)
s = E.le_sumula(json.loads(get("x?event=1")))
caso("lê os 11 titulares com a posição no campo", len(s["10"]["xi"]) == 11 and s["10"]["xi"][0] == [1, "a10"])
caso("esquema tático", s["10"]["formation"] == "4-2-3-1")
caso("reservas", len(s["10"]["bench"]) == 5)
caso("linha de cada titular (G/D/M/F)", [j[2] for j in s["10"]["jogadores"][:11]] == ["G", "D", "D", "D", "D", "M", "M", "M", "F", "M", "M"])
caso("súmula sem 11 titulares não entra", E.le_sumula({"rosters": [{"team": {"id": "9"}, "roster": []}]}) == {})

t = lambda i, n: {"id": i, "nome": n, "clube": None}  # noqa: E731
comps = {"serie-b": {"geral": [{"id": "10", "nome": "Time A", "j": 38, "gp": 60, "gc": 30, "p": 70}], "jogos": [
    {"id": "100", "lg": "bra.2", "data": "2026-11-01", "estado": "post", "casa": t("10", "Time A"), "fora": t("20", "Time B")},
    {"id": "101", "lg": "bra.2", "data": "2026-11-20", "estado": "post", "casa": t("20", "Time B"), "fora": t("10", "Time A")},
    {"id": "102", "lg": "bra.2", "data": "2026-12-20", "estado": "pre", "casa": t("10", "Time A"), "fora": t("20", "Time B")}]}}
d = E.atualizar(comps)
caso("usa o jogo encerrado mais recente de cada clube", d["times"]["10"]["data"] == "2026-11-20" and d["times"]["10"]["vs"] == "Time B")
caso("números da tabela junto (aproveitamento)", d["times"]["10"]["pct"] == round(100 * 70 / 114))
n = len(lidos)
E.atualizar(comps)
caso("súmula já lida não é baixada de novo", len(lidos) == n)

print("\n" + ("Tudo certo" if not falhas else f"{falhas} FALHA(S)"))
sys.exit(1 if falhas else 0)
