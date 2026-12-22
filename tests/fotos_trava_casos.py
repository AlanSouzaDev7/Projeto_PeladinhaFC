# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 75e3993668 · Entre Linhas
"""Trava das fotos por clube (server/fotos.py: foto_clube): a foto que um clube já mostra só muda se o jogador trocar de
clube; a foto baixada para outro clube com um homônimo no elenco (mesmo id da ESPN) nunca aparece.
Sem rede, numa pasta temporária. Uso: python -X utf8 tests/fotos_trava_casos.py"""
import json
import os
import sys
import tempfile
import threading
import types
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "server"))
import fotos as F  # noqa: E402

raiz = tempfile.mkdtemp()
P = types.SimpleNamespace(ROOT=raiz, lock=threading.Lock(), state={}, silencioso=lambda *a: None, log=lambda *a: None)
F.P = P
os.environ.pop("MODO_VENDA", None)
os.environ.pop("FOTOS_PRIVADAS", None)
casos = 0


def caso(nome):
    global casos
    casos += 1
    print("ok ", nome)


def arquivo(rel, conteudo=b"x"):
    caminho = os.path.join(raiz, rel.replace("/", os.sep))
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    open(caminho, "wb").write(conteudo)


def publica(d):
    os.makedirs(os.path.join(raiz, "js"), exist_ok=True)
    open(os.path.join(raiz, "js", "fotos.js"), "w", encoding="utf-8").write("window.FOTOS = " + json.dumps(d) + ";\n")
    F._PUB[0] = None


arquivo("img/jogadores/botafogo/176810.webp", b"botafogo")
arquivo("img/jogadores/cruzeiro/176810-h.webp", b"cruzeiro-h")
arquivo("img/jogadores/cruzeiro/1.webp", b"antiga")
arquivo("img/jogadores/cruzeiro/2.webp", b"x")
arquivo("img/jogadores/flamengo/2.webp", b"nova")
P.state["mercado"] = {"cruzeiro": {"elenco": [{"id": "176810"}, {"id": "1"}]}, "botafogo": {"elenco": [{"id": "176810"}]}, "flamengo": {"elenco": [{"id": "2"}]}}
# o monitor (um registro por id) ficou com a foto do Botafogo para o id 176810 e com uma foto nova para o jogador 1
monitor = {"j": {"176810": {"u": "img/jogadores/botafogo/176810.webp?v=b", "f": "Clube"}, "1": {"u": "img/jogadores/cruzeiro/1.webp?v=nova", "f": "Clube"},
                 "2": {"u": "img/jogadores/flamengo/2.webp?v=fla", "f": "Clube"}}}

# 1) o erro de hoje: o Cruzeiro publicava a foto do Botafogo para o seu Lucas Villalba
publica({"cruzeiro": {"176810": {"u": "img/jogadores/botafogo/176810.webp?v=b", "f": "Clube"}}, "botafogo": {"176810": {"u": "img/jogadores/botafogo/176810.webp?v=b", "f": "Clube"}}})
f = F.foto_clube("cruzeiro", "176810", monitor)
assert f and f["u"].startswith("img/jogadores/cruzeiro/176810-h.webp?v="), f
assert F.foto_clube("botafogo", "176810", monitor)["u"].startswith("img/jogadores/botafogo/"), "o Botafogo fica com a dele"
caso("Lucas Villalba do Cruzeiro volta para a foto dele (não a do Botafogo); a do Botafogo continua lá")

# 1b) como no site: o homônimo do Botafogo nem está no elenco da janela, só nas estatísticas; a <id>-h do Cruzeiro vale
P.state["mercado"]["botafogo"]["elenco"] = []
f = F.foto_clube("cruzeiro", "176810", monitor)
assert f and f["u"].startswith("img/jogadores/cruzeiro/176810-h.webp?v="), f
P.state["mercado"]["botafogo"]["elenco"] = [{"id": "176810"}]
caso("foto própria do homônimo (<id>-h) vale mais que a da pasta de outro clube, mesmo fora do elenco da janela")

# 2) a foto travada não muda, mesmo com uma foto nova no monitor
publica({"cruzeiro": {"1": {"u": "img/jogadores/cruzeiro/1.webp?v=antiga", "f": "TheSportsDB"}}})
assert F.foto_clube("cruzeiro", "1", monitor) == {"u": "img/jogadores/cruzeiro/1.webp?v=antiga", "f": "TheSportsDB"}
caso("foto já publicada no clube não muda por uma mais nova ou melhor")

# 3) transferência: no clube novo a foto pode mudar (a publicada era da pasta do clube antigo)
publica({"flamengo": {"2": {"u": "img/jogadores/cruzeiro/2.webp?v=x", "f": "Clube"}}})
assert F.foto_clube("flamengo", "2", monitor)["u"] == "img/jogadores/flamengo/2.webp?v=fla"
caso("jogador transferido: no clube novo entra a foto nova")

# 4) foto bloqueada (de outra pessoa) sai mesmo travada
F._bloq[0] = {"1": {"img/jogadores/cruzeiro/1.webp?v=antiga"}}
publica({"cruzeiro": {"1": {"u": "img/jogadores/cruzeiro/1.webp?v=antiga", "f": "TheSportsDB"}}})
assert F.travada("cruzeiro", "1") is None
F._bloq[0] = {}
caso("foto em fotos-bloqueadas.json não fica travada")

# 5) o monitor não baixa foto para quem já tem a travada (não sobrescreve o arquivo)
publica({"cruzeiro": {"1": {"u": "img/jogadores/cruzeiro/1.webp?v=antiga", "f": "TheSportsDB"}}})
assert F.travada("cruzeiro", "1") and not F.travada("cruzeiro", "999")
caso("trava reconhecida para o monitor pular o download")
# 6) as fotos conferidas (server/fotos-conferidas.json) valem mesmo quando outra rodada regravou js/fotos.js sem elas
RAIZ = Path(__file__).resolve().parent.parent
raiz_do_teste, F.P.ROOT, F._CONF[0] = F.P.ROOT, str(RAIZ), None
lista = json.loads((RAIZ / "server" / "fotos-conferidas.json").read_text(encoding="utf-8"))["clubes"]
conf = F.conferidas()
faltam = [f"{c}/{a}" for c, fs in lista.items() for a in fs if a not in conf.get(c, {})]
assert not faltam, f"foto conferida sem arquivo: {faltam}"
F._PUB[0] = None
pub = F.publicadas_por_clube()
assert all(pub[c][a]["u"] == f["u"] for c, fs in conf.items() for a, f in fs.items())
F.P.ROOT = raiz_do_teste
caso("fotos conferidas sobrevivem a uma rodada que regrava o cadastro")
# 7) o id do emprestado é só o nome: a foto do "emp-romulo" de um clube nunca vale para o "emp-romulo" de outro
F._PUB[0], F._CONF[0] = None, {}
publica({"palmeiras": {}})
assert F.foto_clube("palmeiras", "emp-fulano", {"j": {"emp-fulano": {"u": "img/jogadores/cruzeiro/1.webp?v=antiga", "f": "Transfermarkt"}}}, {}, {}) is None
F._CONF[0] = None
caso("emprestado de mesmo nome em outro clube não empresta a foto")

# 8) a mesma imagem em duas pessoas: só quando o nome é o mesmo (o jogador e o registro dele no clube que o emprestou)
import hashlib  # noqa: E402

import escudos_locais as EL  # noqa: E402
nomes, donos = {}, {}
for arq in (RAIZ / "dados" / "mercado").glob("*.json"):
    d = json.loads(arq.read_text(encoding="utf-8"))
    if isinstance(d, dict) and "elenco" in d:
        for j in d["elenco"] + d["emprestados"]:
            nomes[(arq.stem, str(j["id"]))] = set(EL.chave(f"{j['nome']} {j.get('nomeCompleto') or ''}").split())
MESMA = {("sao-paulo", "383041"), ("corinthians", "417419"), ("bragantino", "381286")}  # Paulo Sérgio é o Paulinho; Alexandre Cesar é o Alexandre Pena; Luiz Fabio é o Favela
for c, fs in json.loads((RAIZ / "dados" / "fotos.json").read_text(encoding="utf-8")).items():
    for a, f in fs.items():
        arq = RAIZ / f["u"].split("?")[0]
        if (c, a) in nomes and (c, a) not in MESMA and arq.exists():
            donos.setdefault(hashlib.sha1(arq.read_bytes()).hexdigest(), []).append((c, a))
cruzadas = [v for v in donos.values() if any(not nomes[x] & nomes[v[0]] for x in v)]
assert not cruzadas, f"a mesma foto em pessoas diferentes: {cruzadas[:5]}"
caso("nenhuma foto repetida em pessoas de nomes diferentes")
print(f"{casos} casos da trava das fotos passaram")
