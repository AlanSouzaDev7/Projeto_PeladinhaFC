# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura fec2c9c535 · Entre Linhas
"""Coerência dos dados (server/coerencia.py, camisas únicas, anos das carreiras, campeões das competições). Sem rede.
Uso: python -X utf8 tests/coerencia_casos.py"""
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "server"))
import coerencia as K  # noqa: E402
import carreiras as CA  # noqa: E402
import placar_api as P  # noqa: E402

casos = 0


def caso(nome):
    global casos
    casos += 1
    print("ok ", nome)


# tabela x jogos: só compara quando todos os jogos do clube estão no arquivo
live = {"standings": [["a", 4, 2, 1, 1, 0, 3, 1], ["b", 1, 2, 0, 1, 1, 1, 3]],
        "fixtures": {"1": [["a", "b", 2, 0, "2026-01-01", None, None, "1", {"state": "post"}]], "2": [["b", "a", 1, 1, "2026-01-08", None, None, "2", {"state": "post"}]]}}
assert K.tabela_x_jogos(live) == []
live["standings"][0][1] = 7  # pontos errados
assert K.tabela_x_jogos(live) and "P 7≠4" in K.tabela_x_jogos(live)[0]["motivo"]
caso("tabela publicada que não bate com os jogos encerrados vira aviso")

rodada = {"fixtures": {"35": [["chape", "vasco", 0, 2, "", None, None, "x", {}, "adiado"]] + [[f"t{i}", f"u{i}", 1, 0, "", None, None, str(i), {}] for i in range(9)] + [["chape", "remo", 0, 1, "", None, None, "y", {}]]}}
assert not [a for a in K.rodadas(rodada) if "mais de uma vez" in a["motivo"]]
caso("jogo adiado marcado na rodada não conta como time repetido")

assert K.totais({"standings": [["a", 3, 1, 1, 0, 0, 2, 0], ["b", 0, 1, 0, 0, 1, 0, 1]]})
caso("gols pró diferentes dos gols contra no campeonato viram aviso")

sq = {"x": [[15, "A", "D", 19, "1"], [15, "B", "D", 20, "2"], [9, "C", "F", 25, "3"]], "y": [[9, "C", "F", 25, "3"]]}
av = K.elencos(sq, {"x": {"elenco": [{"nome": "C", "idade": 30, "nasc": "2001-01-01"}]}}, hoje=date(2026, 11, 30), homonimos=())
assert any("camisa 15" in a["motivo"] for a in av) and any("mesmo jogador" in a["motivo"] for a in av) and any("idade 30" in a["motivo"] for a in av)
assert not any("mesmo jogador" in a["motivo"] for a in K.elencos(sq, {}, homonimos={"3"}))
caso("camisa repetida, jogador em dois clubes (fora os homônimos) e idade errada viram aviso")

assert K.competicoes({"b": {"nome": "Série B", "encerrado": True, "campeao": None, "temporada": "2026", "jogos": []},
                      "c": {"nome": "Carioca", "temporada": "2026", "jogos": [{"data": "2027-01-13"}]}})[1]["motivo"].startswith("Carioca 2026: 1 jogos de outro ano")
caso("competição encerrada sem campeão e jogos de outro ano viram aviso")

# camisa única: o número fica com quem mais jogou
sq2 = {"cap": [[15, "Alemão", "D", 19, "a"], [15, "Gustavo", "D", 20, "b"], [15, "Kauan", "M", 19, "c"]]}
P.camisas_unicas(sq2, {"j": {"teams": {"1": [["c", "Kauan", True, 10], ["a", "Alemão", False, 0]]}}})
assert [r[0] for r in sq2["cap"]] == [None, None, 15]
caso("número repetido fica com quem jogou (Kauan, 10 min); os outros ficam sem número")

# carreiras: ano no futuro é impossível
c = CA.anos_coerentes([{"c": "Dansoman Wise", "i": None, "f": 2025}, {"c": "Internacional", "i": 2028, "f": None}], 2026)
assert c[1]["i"] == 2025
caso("chegada em 2028 vira a saída do clube anterior (2025)")
# departamento médico: no dia do jogo, só lesão NA partida conta; entrevista sobre lesão antiga, não
vale = lambda t: bool(P.DM_NA_PARTIDA.search(t)) and not P.DM_PASSADO.search(t)  # noqa: E731
assert not vale("Vitor Roque revela lesão escondida no Barça e se diz em casa no Palmeiras")
assert not vale("Antes da final, Vitor Roque revela cirurgia que deveria ter feito no Athletico")
assert vale("Vitor Roque sai lesionado da final da Libertadores") and vale("Piquerez sente a coxa e deixa o campo na final")
caso("departamento médico: entrevista sobre lesão antiga no dia do jogo não põe ninguém no DM")
print(f"{casos} casos de coerência passaram")
