# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 5d3dddd083 · Entre Linhas
"""Rotina das fotos que faltam (server/fotos_faltantes.py), sem internet: só vale a ficha da pessoa certa.
Rodar: python -X utf8 tests/fotos_faltantes_casos.py"""
import os
import sys
import tempfile
import types
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "server"))
import fotos_faltantes as F  # noqa: E402

pasta = tempfile.mkdtemp()
F.P = types.SimpleNamespace(ROOT=pasta, log=lambda *a: None)
casos = 0


def caso(nome):
    global casos
    casos += 1
    print("ok ", nome)


def ficha(nasc, *clubes):
    return (f'"birthDate":{{"utcTime":"{nasc}T00:00:00.000Z"}},' + ",".join(f'"teamName":"{c}"' for c in clubes)).encode()


FOTO = b"x" * 900
PAG = {"/players/1/kayke": ficha("2006-06-19", "Kawasaki Frontale", "Fortaleza", "Botafogo"), "/players/2/kayke": ficha("2004-04-28", "Corinthians"),
       "/players/3/kayke": ficha("1988-04-01", "Uberlândia", "Flamengo"), "playerimages/1.png": FOTO,
       "/players/4/gabriel": ficha("1992-07-10", "RB Bragantino"), "/players/5/eric-soares": ficha("2006-01-08", "Atlético-MG U20", "Atlético-MG"), "playerimages/5.png": b"",
       "/players/6/joao-silva": ficha("2007-01-01", "Santos"), "/players/7/joao-silva": ficha("2005-01-01", "Santos"), "/players/8/caio-lima": ficha("2006-02-02", "Goiás", "Santos")}
IND = {"kayke": ["1", "2", "3"], "gabriel": ["4"], "eric-soares": ["5"], "joao-silva": ["6", "7"], "caio-lima": ["8"]}


def pedir(url):
    return next((v for k, v in PAG.items() if url.endswith(k)), b"")


def alvo(nome, clube, nasc=None, destino=None, *outros):
    return {"cid": clube, "id": "1", "nomes": [nome, *outros], "nasc": nasc, "min": 0, "destino": destino, "clube": clube}


r = F.procura(alvo("Kayke", "botafogo", destino="Kawasaki Frontale"), IND, pedir)
assert r["st"] == "achou" and r["id"] == "1", r
caso("emprestado: entre três Kayke, o que passou pelo dono e pelo clube do empréstimo")
assert F.procura(alvo("João Gabriel Madeira", "bragantino"), IND, pedir)["st"] == "sem-ficha"
caso("nome composto não vira o 'Gabriel' do mesmo clube")
assert F.procura(alvo("Eric Soares", "atletico mineiro", "2006-01-08"), {"eric-soares": ["5"]}, lambda u: pedir(u).replace(b"MG", b"Mineiro"))["st"] == "sem-foto"
assert F.procura(alvo("Eric Soares", "atletico mineiro", "2006-01-09"), IND, pedir)["st"] == "sem-ficha"
caso("nascimento de outro dia é outra pessoa; ficha certa sem imagem é 'sem-foto'")
assert F.procura(alvo("João Silva", "santos"), IND, pedir)["st"] == "duvida"
assert F.procura(alvo("Caio Lima", "santos"), IND, pedir)["st"] == "sem-ficha"
caso("dois iguais no clube não se chuta; sem nascimento, o clube tem de ser o atual")
assert F.procura(alvo("Kayke", "botafogo", destino="Kawasaki Frontale"), IND, lambda u: None)["st"] == "falhou"
caso("fonte fora do ar não conta como 'não achei'")

linhas = [["1257133", "Gui Negão", "9", "CA", "2007-02-06", [], None, "", "", None, "", None, "a.png"],
          ["1221811", "João Victor", "1", "GOL", "2006-02-16", [], None, "", "", None, "", None, "b.png"]]
assert F.na_base(alvo("Yago Veloso", "corinthians", "2007-02-06"), linhas) is None
assert F.na_base(alvo("João Victor Castelo", "gremio", "2006-02-16"), linhas)[0] == "1221811"
assert F.na_base(alvo("João Victor", "gremio"), linhas)[0] == "1221811" and F.na_base(alvo("João", "gremio"), linhas) is None
caso("elenco de base: mesmo dia de nascimento sem nome em comum não vale")

XML = {F.SITE + "/sitemap/en/players.xml": b"<loc>https://www.fotmob.com/sitemap/en/a.xml</loc><loc>https://www.fotmob.com/sitemap/en/b.xml</loc>",
       F.SITE + "/sitemap/en/a.xml": b"".join(b"<loc>https://www.fotmob.com/players/%d/nome-%d</loc>" % (i, i) for i in range(1500))}
assert F.indice(pedir=lambda u: XML.get(u)) == {}, "índice pela metade não pode valer"
XML[F.SITE + "/sitemap/en/b.xml"] = b"<loc>https://www.fotmob.com/players/9/kayke</loc>"
assert F.indice(pedir=lambda u: XML.get(u))["kayke"] == ["9"]
assert os.path.exists(os.path.join(pasta, "server", "cache", F.INDICE))
caso("índice incompleto é recusado e tentado de novo")
os.remove(os.path.join(pasta, "server", "cache", F.INDICE))
passos = 0
while not (ind := F.indice(pedir=lambda u: XML.get(u), segundos=1e-9)) and passos < 9:
    passos += 1
assert ind.get("kayke") == ["9"] and 1 <= passos <= 4, passos
caso("índice lido em pedaços continua de onde parou e só vale inteiro")
print(f"{casos} casos da rotina das fotos que faltam passaram")
