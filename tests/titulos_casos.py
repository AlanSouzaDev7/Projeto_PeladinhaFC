# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 7bcecec309 · Entre Linhas
"""Casos do ranking de títulos (server/titulos.py): leitura da tabela da Wikipédia e o monitor de campeões.
Uso: python -X utf8 tests/titulos_casos.py"""
import os
import sys
import tempfile
import types

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "server"))
import titulos as T  # noqa: E402

falhas = 0


def caso(nome, ok, extra=""):
    global falhas
    print(("ok   " if ok else "FALHA"), nome, extra)
    falhas += 0 if ok else 1


raiz = tempfile.mkdtemp()
os.makedirs(os.path.join(raiz, "js"))
T.P = types.SimpleNamespace(ROOT=raiz, log=lambda *a: None, clean_deep=lambda d: d, get=None)

# tabela no formato da Wikipédia em português, com uma célula de "Títulos" em rowspan (dois clubes empatados)
HTML = """<table class="wikitable sortable"><tr><th>Clube</th><th>Títulos</th><th>Vices</th></tr>
<tr><td><a>Cruzeiro</a></td><td>6 ( <a>1993</a> , 1996 , 2000 , 2003 , 2017 e 2018 )<sup>[1]</sup></td><td>2</td></tr>
<tr><td>Grêmio</td><td rowspan="2">5 ( 1989 , 1994 , 1997 , 2001 e 2016 )</td><td>5</td></tr>
<tr><td>Flamengo</td><td>4</td></tr>
<tr><td>Palmeiras</td><td>4 ( 1998 , 2012 , 2015 e 2020 )</td><td>2</td></tr>
</table>"""
lista = T.tabela_titulos(HTML)
caso("lê clube, títulos e anos", lista[0] == {"nome": "Cruzeiro", "titulos": 6, "anos": [1993, 1996, 2000, 2003, 2017, 2018]}, lista[0])
caso("célula com rowspan: o número vale para a linha de baixo, os anos não", lista[2]["nome"] == "Flamengo" and lista[2]["titulos"] == 5 and lista[2]["anos"] == [], lista[2])
caso("tabela sem colunas Clube/Títulos é ignorada", T.tabela_titulos("<table class='wikitable'><tr><th>Ano</th><th>Gols</th></tr><tr><td>1</td><td>2</td></tr></table>") == [])

# formato dos estaduais: "Clube | Campeão | Anos dos Títulos | Vice | Anos dos Vices"
EST = """<table class="wikitable"><tr><th>Clube</th><th>Campeão</th><th>Anos dos Títulos</th><th>Vice</th><th>Anos dos Vices</th></tr>
<tr><td><b>Corinthians</b> ( São Paulo )</td><td><b>31</b></td><td>1914, 1916, 1922</td><td>22</td><td>1915, 1917</td></tr>
<tr><td>Palmeiras ( São Paulo )</td><td>27</td><td>1920, 2026</td><td>20</td><td>1919</td></tr>
<tr><td>Santos ( Santos )</td><td>22</td><td>1935, 2016</td><td>13</td><td>1927</td></tr></table>"""
est = T.tabela_titulos(EST)
caso("formato dos estaduais: número na coluna Campeão e anos na coluna própria (sem os vices)", est[0] == {"nome": "Corinthians", "titulos": 31, "anos": [1914, 1916, 1922]}, est[0])

comp = {"nome": "Copa do Brasil", "clubes": [dict(c) for c in lista[:1]] + [{"nome": "Palmeiras", "titulos": 4, "anos": [1998, 2012, 2015, 2020]}]}
caso("campeão novo soma título e ano", T._credita(comp, 2026, "Palmeiras", "palmeiras") and comp["clubes"][1]["titulos"] == 5 and 2026 in comp["clubes"][1]["anos"])
caso("o mesmo ano nunca é contado duas vezes", not T._credita(comp, 2026, "Palmeiras") and comp["clubes"][1]["titulos"] == 5)
caso("nome da ESPN casa com o da Wikipédia (Atlético-MG = Atlético Mineiro)", T.norm("Atlético-MG") == T.norm("Atlético Mineiro"))
caso("campeão inédito entra no ranking", T._credita(comp, 2027, "Clube Novo") and comp["clubes"][-1]["nome"] == "Clube Novo" and comp["clubes"][-1]["titulos"] == 1)

# monitor: competição encerrada com campeão entra; em andamento, não
d = {"comps": {"copa-do-brasil": comp}, "semeado": 9e12}
T._gravar(d)
T.monitorar({"copa-do-brasil": {"encerrado": True, "temporada": "2028", "campeao": {"nome": "Cruzeiro", "clube": "cruzeiro"}},
             "libertadores": {"encerrado": False, "temporada": "2028", "campeao": None}})
d2 = T._ler()["comps"]["copa-do-brasil"]
cru = next(c for c in d2["clubes"] if c["nome"] == "Cruzeiro")
caso("monitor credita a competição encerrada", cru["titulos"] == 7 and 2028 in cru["anos"] and d2["ultimo"]["ano"] == 2028)
caso("ranking reordenado com posição", d2["clubes"][0]["nome"] == "Cruzeiro" and d2["clubes"][0]["pos"] == 1)
caso("monitor registra o que somou", any(m["ano"] == 2028 for m in d2["monitor"]))

print("\nOK" if not falhas else f"\n{falhas} falha(s)")
sys.exit(1 if falhas else 0)
