# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 8909c44948 · Entre Linhas
"""Jogo adiado não é empate (K1) e o dia é o de Brasília, não o de UTC (K3). Sem internet.
Uso: python -X utf8 tests/jogo_estado_casos.py"""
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


def evento(quando, tipo, gols=("0", "0")):
    lado = lambda tid, mando, g: {"team": {"id": tid, "displayName": tid}, "homeAway": mando, "score": g}
    return {"id": "1", "date": quando, "competitions": [{"status": {"type": tipo}, "competitors": [lado(a.CLUBS["flamengo"]["espn"], "home", gols[0]), lado("99999", "away", gols[1])]}]}


ADIADO = {"name": "STATUS_POSTPONED", "state": "post", "completed": False}
FIM = {"name": "STATUS_FULL_TIME", "state": "post", "completed": True}
ESPN = a.CLUBS["flamengo"]["espn"]
e = a.form_event(evento("2027-01-23T20:00Z", ADIADO), ESPN, "bra.camp.carioca")
caso("adiado volta a ser jogo por vir, sem placar nem resultado", e["state"] == "pre" and "res" not in e and "gf" not in e and e["time"] is None)
e = a.form_event(evento("2026-12-03T00:30Z", FIM), ESPN, "bra.1")
caso("encerrado em 0 a 0 continua empate", e["state"] == "post" and e["res"] == "E")
caso("21h30 de 02/12 em Brasília não vira 03/12", e["date"] == "2026-12-02" and e["time"] == "21:30" and a.dia_br("2026-12-03T00:30Z") == "2026-12-02")
caso("jogo da tarde fica no mesmo dia", a.dia_br("2026-11-29T19:00Z") == "2026-11-29")
m = a.datas_certas({"1": {"date": "2026-12-03"}, "2": {"date": "2026-11-29"}}, {"clubs": {"flamengo": {"all": [{"id": "1", "date": "2026-12-02"}]}}})
caso("súmula antiga é corrigida pelo calendário; a que não está nele fica como estava", m["1"]["date"] == "2026-12-02" and m["2"]["date"] == "2026-11-29")
print(f"\n{ok} casos de adiamento e fuso passaram")
