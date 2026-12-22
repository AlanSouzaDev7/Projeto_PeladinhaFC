# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura a9e6b70752 · Entre Linhas
"""Departamento médico dos clubes de fora (server/dm_mundo.py): quem é citado, situação, parte do corpo, confirmação em
dois veículos, volta ao time e expiração. Sem internet. Uso: python -X utf8 tests/dm_mundo_casos.py"""
import os
import sys
import time

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "server"))
import noticias_clubes as N  # noqa: E402
import dm_mundo as D  # noqa: E402

D.NC = N
ok = 0


def caso(nome, certo):
    global ok
    assert certo, nome
    ok += 1
    print("ok ", nome)


AGORA = time.time()
H = lambda h: int(AGORA - h * 3600)  # noqa: E731
ELENCO = [[7, "Bukayo Saka", "F", 25, "Inglaterra", "280555"], [2, "Ben White", "D", 29, "Inglaterra", "241077"], [8, "Martin Ødegaard", "M", 28, "Noruega", "203669"],
          [41, "Declan Rice", "M", 27, "Inglaterra", "238262"], [6, "Gabriel Magalhães", "D", 29, "Brasil", "236322"], [12, "Jurriën Timber", "D", 25, "Holanda", "352758"]]
ch = D.chaves_do_elenco(ELENCO)

caso("sobrenome único vale; palavra comum só com o nome completo", "saka" in ch and "white" not in ch and "ben white" in ch and "rice" not in ch)
caso("acento no nome não atrapalha", D.jogadores_citados("Odegaard ruled out of Arsenal's trip with ankle injury", ch) == ["203669"])
caso("acidente na cidade não cita ninguém do elenco", D.jogadores_citados("Teenage cyclist injured in Arsenal area collision", ch) == [])
caso("'White Hart Lane' não vira Ben White", D.jogadores_citados("Arsenal injury news before White Hart Lane derby", ch) == [])
a = D.analisa("Saka ruled out for months with hamstring injury, Arsenal confirm")
caso("situação e parte: meses na posterior da coxa", a == {"situacao": "longo prazo", "parte": "posterior da coxa"})
caso("ligamento cruzado é fora da temporada", D.analisa("Timber suffers ACL injury, out for the season")["situacao"] == "fora da temporada")
caso("volta aos treinos não é lesão nova", D.analisa("Saka returns to training after injury") is None)
caso("ficha de jogador não é notícia de lesão", D.analisa("Felix Nmecha: Alter, Größe, Statistik & Verletzung") is None)
caso("volta de lesão em alemão não é lesão nova", D.analisa("Nach langer Verletzungspause: Luis Diaz macht den Bayern-Fans Mut") is None)
caso("recaída é lesão nova", D.analisa("Saka returns, but suffers setback with hamstring injury") is not None)
caso("manchete sem lesão não conta", D.analisa("Saka scores twice as Arsenal beat Chelsea") is None)

itens = [{"title": "Bukayo Saka injury: Arsenal winger ruled out with hamstring problem", "link": "l1", "source": "BBC Sport", "ts": H(30)},
         {"title": "Saka sidelined with hamstring injury", "link": "l2", "source": "Sky Sports", "ts": H(20)},
         {"title": "Odegaard a doubt with ankle knock", "link": "l3", "source": "Blog do Gooner", "ts": H(10)}]
clube = D.junta({}, itens, ELENCO, AGORA)
pub = D.publica(clube, [])
saka = next(p for p in pub["ativos"] if p["id"] == "280555")
ode = next(p for p in pub["ativos"] if p["id"] == "203669")
caso("dois veículos conferidos de grupos diferentes: confirmado", saka["confirmado"] and saka["fontes"] == ["BBC Sport", "Sky Sports"] and saka["parte"] == "posterior da coxa")
caso("um blog só: rumor, com a fonte", not ode["confirmado"] and ode["fontes"] == ["Blog do Gooner"] and ode["status"] == "dúvida")
caso("a mesma manchete não conta duas vezes", len(D.junta(clube, itens, ELENCO, AGORA)["ativos"]["280555"]["noticias"]) == 2)

hoje = time.strftime("%Y-%m-%d", time.gmtime(AGORA + 86400))
D.fecha(clube, [(hoje, {"280555"})], AGORA)
caso("jogou depois da última manchete: vai para 'Voltaram ao time'", "280555" not in clube["ativos"] and clube["historico"][0]["id"] == "280555" and clube["historico"][0]["motivo"] == "voltou a jogar")
D.fecha(clube, [], AGORA + 25 * 86400)
caso("sem manchete nova há 3 semanas (lesão curta): sai sem dizer que voltou", "203669" not in clube["ativos"] and len(clube["historico"]) == 1)
longa = D.junta({}, [{"title": "Timber out for the season with ACL injury", "link": "l9", "source": "The Athletic", "ts": H(5)}], ELENCO, AGORA)
D.fecha(longa, [], AGORA + 40 * 86400)
caso("lesão longa não expira sozinha", "352758" in longa["ativos"])
caso("jogos fora contados pela súmula", D.publica(longa, [(time.strftime("%Y-%m-%d", time.gmtime(AGORA + 86400 * 3)), {"280555"})])["ativos"][0]["jogosFora"] == 1)
velho = D.junta({}, [{"title": "Rice: age, height, stats & injury history", "link": "x1", "source": "Site X", "ts": H(3)}], ELENCO + [[41, "Declan Rice Jr", "M", 20, "Inglaterra", "999"]], AGORA)
velho["ativos"]["238262"] = {"id": "238262", "name": "Declan Rice", "desde": H(3), "ultima": H(3), "situacao": "lesionado", "parte": None,
                             "noticias": [{"manchete": "Declan Rice: Alter, Größe, Statistik & Verletzung", "link": "x2", "fonte": "Tipphilfe", "ts": H(3), "grupo": None}]}
caso("regra nova limpa o que já estava guardado", "238262" not in D.junta(velho, [], ELENCO, AGORA)["ativos"])
print(f"\n{ok} casos ok")
