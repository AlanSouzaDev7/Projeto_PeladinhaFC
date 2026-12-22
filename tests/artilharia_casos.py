# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura f5dc6a386c · Entre Linhas
"""API da artilharia (server/artilharia.py): súmulas + ESPN + ge, com o ge como referência. Sem rede.
Uso: python -X utf8 tests/artilharia_casos.py"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "server"))
import artilharia as A  # noqa: E402

casos = 0


def caso(nome):
    global casos
    casos += 1
    print("ok ", nome)


CLUBS = {"flamengo": {"busca": "Flamengo", "apelidos": ["Flamengo", "Mengão"]}, "botafogo": {"busca": "Botafogo", "apelidos": ["Botafogo"]},
         "vitoria": {"busca": "Vitória", "apelidos": ["Vitória"]}, "athletico-pr": {"busca": "Athletico-PR", "apelidos": ["Athletico-PR", "Athletico Paranaense"]},
         "cruzeiro": {"busca": "Cruzeiro", "apelidos": ["Cruzeiro"]}, "santos": {"busca": "Santos", "apelidos": ["Santos"]}}


def item(clube, nome, gols):
    return (f'<div class="jogador-escudo"> <img src="x.png" width="30" height="30" alt="{clube}"> </div> <div class="jogador-info"> '
            f'<div class="jogador-nome">{nome}</div> <div class="jogador-posicao">Atacante</div> </div> <div class="jogador-gols"> {gols} </div>')


PAGINA = "".join(item(c, n, g) for c, n, g in [("Athletico-PR", "Viveros", 21), ("Flamengo", "Pedro", 21), ("Santos", "Gabriel", 16), ("Cruzeiro", "Kaio Jorge", 15),
                                                ("Vitória", "Renê", 13), ("Botafogo", "Danilo", 10), ("Clube de Fora", "Fulano", 30)])
ge = A.interpreta_ge(PAGINA, CLUBS)
assert ge[0] == ("Viveros", "athletico-pr", 21) and ("Renê", "vitoria", 13) in ge and not any(n == "Fulano" for n, _, _ in ge), ge
caso("lê a artilharia da página do ge e ignora clube que não é do site")

# súmulas (P) e a artilharia "oficial" da ESPN atrasada
P = {"1": {"name": "Pedro", "clubes": {"flamengo": [37, 20]}, "min": 2900}, "2": {"name": "Kevin Viveros", "clubes": {"athletico-pr": [32, 21]}, "min": 2800},
     "3": {"name": "Renê", "clubes": {"vitoria": [29, 13]}, "min": 2000}, "4": {"name": "Danilo", "clubes": {"botafogo": [3, 0]}, "min": 90},
     "5": {"name": "Danilo Santos", "clubes": {"botafogo": [27, 10]}, "min": 2200}, "6": {"name": "Kaio Jorge", "clubes": {"cruzeiro": [29, 15]}, "min": 2300},
     "7": {"name": "Gabriel Barbosa", "clubes": {"santos": [20, 12], "flamengo": [5, 2]}, "min": 2000}}
oficial = {("1", "flamengo"): ("Pedro", 18, 2), ("3", "vitoria"): ("Rene", 10, 9), ("2", "athletico-pr"): ("Kevin Viveros", 21, 1)}


def casa(nome, cid, gols):
    w = A._norm(nome)
    hits = [pid for pid, q in P.items() if cid in q["clubes"] and (w in A._norm(q["name"]))]
    return max(hits, key=lambda p: (P[p]["clubes"][cid][1] > 0, -abs(P[p]["clubes"][cid][1] - gols))) if hits else None


val, div = A.reconcilia(P, oficial, ge, casa)
assert val[("1", "flamengo")][1] == 21 and val[("1", "flamengo")][2] == "ge"
caso("Pedro: 21 do ge, não os 18 atrasados da ESPN nem os 20 das súmulas")
assert val[("3", "vitoria")][:2] == ("Renê", 13)
caso("Renê: número do ge e a grafia com acento")
assert ("4", "botafogo") not in val and val[("5", "botafogo")][1] == 10
caso("homônimo: o 'Danilo' do ge vai para o Danilo Santos (10 gols), não para o Danilo de 0 gols")
assert val[("7", "santos")][1] == 14 and val[("7", "flamengo")][1] == 2
caso("transferido no ano: o total do ge (16) desconta os gols pelo outro clube (2) e ficam 14 pelo Santos")
assert any(d["nome"] == "Pedro" and d["espn"] == 18 and d["ge"] == 21 for d in div)
caso("divergência entre as fontes vira aviso de validação")

val2, div2 = A.reconcilia(P, oficial, [], casa)
assert val2[("1", "flamengo")][1] == 20 and val2[("3", "vitoria")][1] == 13 and not div2
caso("sem o ge: vale o maior entre súmulas e ESPN (o atrasado nunca rebaixa)")

A._cache.update(t=0, dados=[])
assert A.ler_ge(lambda u: (_ for _ in ()).throw(OSError("fora do ar")), CLUBS, log=lambda *a: None) == []
assert A.ler_ge(lambda u: b"<html>pagina nova sem artilharia</html>", CLUBS, log=lambda *a: None) == []
caso("ge fora do ar ou com página mudada: não valida errado (lista vazia, valem as súmulas)")
assert len(A.ler_ge(lambda u: PAGINA.encode(), CLUBS, log=lambda *a: None)) == 6
chamadas = []
A.ler_ge(lambda u: chamadas.append(u) or PAGINA.encode(), CLUBS, log=lambda *a: None)
assert not chamadas
caso("a página do ge é relida no máximo a cada 30 minutos (cache)")
print(f"{casos} casos da artilharia passaram")
