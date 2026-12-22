# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 7767b1f938 · Entre Linhas
"""Robôs de manutenção (server/manutencao.py): cada defeito plantado numa pasta de dados de mentira é achado e consertado.
Sem internet e sem tocar nos dados de verdade. Uso: python -X utf8 tests/manutencao_casos.py"""
import json
import os
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "server"))
import manutencao as M  # noqa: E402

ok = 0


def caso(nome, certo):
    global ok
    assert certo, nome
    ok += 1
    print("ok ", nome)


tmp = Path(tempfile.mkdtemp())
(tmp / "dados" / "ligas").mkdir(parents=True)
(tmp / "dados" / "competicoes").mkdir(parents=True)
M.RAIZ, M.DADOS = tmp, tmp / "dados"
gravados = {}
relidas = []


class FakeLM:
    LIGAS = {"premier-league": {}}
    COPAS = {"fa-cup": {}}

    @staticmethod
    def publicado(k):
        p = tmp / "dados" / "ligas" / f"{k}.json"
        return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}

    @staticmethod
    def grava(k, v):
        gravados[k] = v
        (tmp / "dados" / "ligas" / f"{k}.json").write_text(json.dumps(v), encoding="utf-8")

    @staticmethod
    def atualizar(ls):
        relidas.extend(ls)

    @staticmethod
    def atualizar_copas(ls):
        relidas.extend(ls)


class FakeP:
    @staticmethod
    def log(*a):
        pass


M.LM, M.P = FakeLM, FakeP
agora = time.time()
hoje = time.strftime("%Y-%m-%d", time.gmtime(agora - 3 * 3600))
velho = time.strftime("%Y-%m-%d", time.gmtime(agora - 5 * 86400))


def jogo(i, data, estado="post", logo="https://a.espncdn.com/x.png", lances=0):
    return {"id": str(i), "data": data, "hora": "12:00", "estado": estado, "lances": [{}] * lances,
            "casa": {"id": "1", "nome": "A", "logo": logo}, "fora": {"id": "2", "nome": "B", "logo": None}}


# 1) liga com jogo duplicado, escudo suspeito e jogo "ao vivo" de dias atrás
liga = {"mundo": True, "lido": int(agora), "jogos": [jogo(1, velho, lances=1), jogo(1, velho, lances=3), jogo(2, velho, "in", logo="http://site-estranho.com/e.png")],
        "geral": [{"nome": "A", "v": 1, "e": 0, "d": 0, "j": 1, "p": 3}]}
(tmp / "dados" / "ligas" / "premier-league.json").write_text(json.dumps(liga), encoding="utf-8")
# 2) copa com tabela boa; 3) arquivo quebrado sem versão no git (vira aviso, não é apagado)
(tmp / "dados" / "ligas" / "fa-cup.json").write_text(json.dumps({"mundo": True, "lido": int(agora), "jogos": [jogo(9, velho)]}), encoding="utf-8")
(tmp / "dados" / "competicoes" / "serie-b.json").write_text("{quebrado", encoding="utf-8")

rep, av = M.atualizar(agora)
tipos = {r["tipo"] for r in rep}
d = json.loads((tmp / "dados" / "ligas" / "premier-league.json").read_text(encoding="utf-8"))
caso("jogo duplicado: fica um, o da leitura mais completa", len([j for j in d["jogos"] if j["id"] == "1"]) == 1 and len(d["jogos"][0]["lances"]) == 3)
caso("escudo de endereço suspeito sai (o site desenha o escudo)", all(t["logo"] is None or t["logo"].startswith("https://a.espncdn.com/") for j in d["jogos"] for t in (j["casa"], j["fora"])) and "escudo-suspeito" in tipos)
caso("jogo travado 'ao vivo' de dias atrás: a liga é lida de novo", "premier-league" in relidas and "jogo-travado" in tipos)
caso("copa sem defeito não é relida", "fa-cup" not in relidas)
caso("arquivo quebrado sem versão anterior: aviso, e o arquivo não é apagado", any(a["tipo"] == "arquivo-quebrado" for a in av) and (tmp / "dados" / "competicoes" / "serie-b.json").exists())
caso("relatório gravado com o histórico", gravados["manutencao"]["reparos"] and gravados["manutencao"]["historico"][0]["reparos"] == len(rep))

# 4) tabela incoerente (pontos que não fecham com 3V + E) é relida; com punição, não
relidas.clear()
liga = {"mundo": True, "lido": int(agora), "jogos": [jogo(5, velho)], "geral": [{"nome": "A", "v": 2, "e": 1, "d": 0, "j": 3, "p": 6}]}
(tmp / "dados" / "ligas" / "premier-league.json").write_text(json.dumps(liga), encoding="utf-8")
M.atualizar(agora)
caso("tabela incoerente: a liga é lida de novo", "premier-league" in relidas)
relidas.clear()
liga["geral"][0]["pun"] = 1
(tmp / "dados" / "ligas" / "premier-league.json").write_text(json.dumps(liga), encoding="utf-8")
M.atualizar(agora)
caso("ponto a menos por punição não é erro", "premier-league" not in relidas)
print(f"\n{ok} casos dos robôs de manutenção passaram")
