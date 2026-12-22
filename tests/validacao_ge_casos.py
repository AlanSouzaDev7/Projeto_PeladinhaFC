# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 255d3eb5f2 · Entre Linhas
"""Casos da validação das tabelas das competições com o ge (server/validacao_ge.py).
Uso: python -X utf8 tests/validacao_ge_casos.py"""
import json
import os
import sys
import types

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "server"))
import validacao_ge as V  # noqa: E402

falhas = 0


def caso(nome, ok, extra=""):
    global falhas
    print(("ok   " if ok else "FALHA"), nome, extra)
    falhas += 0 if ok else 1


# trecho no formato da página do ge (tabela embutida num <script>), com aspas e chaves dentro de textos
obj = {"edicao": {"nome": "Série B", "regulamento": "texto com \"aspas\" e {chaves}"}, "classificacao": [
    {"nome_popular": "Novorizontino", "sigla": "NOV", "pontos": 73, "jogos": 38, "vitorias": 21, "empates": 10, "derrotas": 7, "gols_pro": 67, "gols_contra": 32, "ordem": 1},
    {"nome_popular": "Juventude", "sigla": "JUV", "pontos": 71, "jogos": 38, "vitorias": 21, "empates": 8, "derrotas": 9, "gols_pro": 51, "gols_contra": 26, "ordem": 2},
    {"nome_popular": "Vila Nova", "sigla": "VIL", "pontos": 66, "jogos": 38, "vitorias": 19, "empates": 9, "derrotas": 10, "gols_pro": 53, "gols_contra": 39, "ordem": 3},
]}
html = "<html><script>var x = 1; const classificacao = " + json.dumps(obj) + ";\nconst outra = {};</script></html>"
linhas = V.linhas_ge(V._objeto(html))
caso("lê as linhas da tabela embutida", len(linhas) == 3 and linhas[0]["nome"] == "Novorizontino" and linhas[0]["p"] == 73)
caso("página sem tabela: nada", V.linhas_ge(V._objeto("<html></html>")) == [])

# tabela por grupos (Libertadores)
grupos = {"classificacao": [{"nome_grupo": "Grupo A", "classificacao": [{"nome_popular": "Flamengo", "pontos": 16, "jogos": 6, "ordem": 1}]},
                            {"nome_grupo": "Grupo B", "classificacao": [{"nome_popular": "Racing", "pontos": 12, "jogos": 6, "ordem": 1}]}]}
lg = V.linhas_ge(grupos)
caso("tabela por grupos", [x["grupo"] for x in lg] == ["Grupo A", "Grupo B"])

d = {"geral": [{"nome": "Novorizontino", "p": 73, "j": 38}, {"nome": "Juventude", "p": 71, "j": 38}, {"nome": "Vila Nova", "p": 66, "j": 38}]}
v = V.confere(d, linhas)
caso("tabelas iguais: conferida", v["status"] == "conferida" and v["conferidos"] == 3, str(v))
d["geral"][2]["p"] = 63
v = V.confere(d, linhas)
caso("diferença vira aviso", v["status"] == "divergente" and "Vila Nova" in v["divergencias"][0], str(v["divergencias"]))
caso("sem o ge: nada muda", V.confere(d, [])["status"] == "sem-ge")

# a ESPN sem a competição (Série C/D): a tabela do ge entra
V.P = types.SimpleNamespace(log=lambda *a: None, get=lambda url, **k: html.encode())
V._cache.clear()
comp = {"serie-c": {"geral": [], "grupos": []}, "serie-b": {"geral": d["geral"], "grupos": []}}
V.validar(comp)
caso("sem tabela da ESPN: vale a do ge", len(comp["serie-c"]["geral"]) == 3 and comp["serie-c"]["validacao"]["status"] == "so-ge")
caso("com tabela da ESPN: só a conferência", comp["serie-b"]["validacao"]["status"] == "divergente")

# o ge fora do ar não derruba nada
V._cache.clear()


def fora(url, **k):
    raise OSError("sem rede")


V.P = types.SimpleNamespace(log=lambda *a: None, get=fora)
comp = {"serie-b": {"geral": d["geral"], "grupos": []}}
V.validar(comp)
caso("ge fora do ar: segue com a ESPN", comp["serie-b"]["validacao"]["status"] == "sem-ge" and len(comp["serie-b"]["geral"]) == 3)

print("\n" + ("Tudo certo" if not falhas else f"{falhas} FALHA(S)"))
sys.exit(1 if falhas else 0)
