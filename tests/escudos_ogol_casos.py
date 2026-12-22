# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 7a61acf057 · Entre Linhas
"""Casos do escudo pelo ogol (server/escudos.py): leitura da pesquisa e escolha do clube certo.
Uso: python -X utf8 tests/escudos_ogol_casos.py"""
import os
import re
import sys
import types
import unicodedata

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "server"))
import escudos as E  # noqa: E402

E.P = types.SimpleNamespace(norm_txt=lambda x: re.sub(r"[^a-z0-9 ]", " ", unicodedata.normalize("NFD", str(x or "")).encode("ascii", "ignore").decode().lower()))
falhas = 0


def caso(nome, ok, extra=""):
    global falhas
    print(("ok   " if ok else "FALHA"), nome, extra)
    falhas += 0 if ok else 1


def item(i, nome, oficial, info, logo=True, base=""):
    img = f'<img alt="{nome}" src="https://cdn-img.staticzz.com/img/logos/equipas/{i}_imgbank_1.png">' if logo else ""
    return (f'<div class="zz-search-item team status-0" data-type="3" data-id="{i}" data-index="1"><div class="logo"><a href="/equipe/x/{i}">{img}</a></div>'
            f'<div class="content"><a class="title" href="/equipe/x/{i}">{nome}</a>{f"<span>{base}</span>" if base else ""}<div>{oficial}</div><div>{info}</div></div></div>')


# o país vem embaralhado para robôs ("Martinica"): vale a sigla do estado entre parênteses
h = "<html>" + item(3196, "Cianorte", "Cianorte Futebol Clube", "Martinica · Cianorte (PR) · 2002") + item(97173, "Cianorte", "Cianorte Futebol Clube", "Irã · Cianorte (PR) · 2002", base="S20") + "</html>"
it = E.itens_pesquisa_ogol(h)
caso("lê nome, nome oficial, cidade e escudo", it[0]["nome"] == "Cianorte" and it[0]["logo"].endswith("/img/logos/equipas/3196_imgbank_1.png") and "(PR)" in it[0]["info"], str(it[0]))
caso("time de base marcado", it[1]["base"])
caso("escolhe o clube adulto mesmo com o país embaralhado", (E.escolhe_ogol(it, "Cianorte") or {}).get("id") == "3196")
caso("estado errado: nenhum", E.escolhe_ogol(it, "Cianorte", "SP") is None)
# dois clubes com o mesmo nome (FC Cascavel x Cascavel CR): na dúvida, nenhum
h2 = item(43195, "FC Cascavel", "Futebol Clube Cascavel", "Brasil · Cascavel (PR)") + item(3201, "Cascavel CR", "Cascavel Clube Recreativo", "Brasil · Cascavel (PR)")
caso("dois clubes iguais: nenhum", E.escolhe_ogol(E.itens_pesquisa_ogol(h2), "Cascavel") is None)
# nome de cidade com vários clubes: vale o de nome exatamente igual
h3 = item(1, "Joinville", "Joinville Esporte Clube", "Brasil · Joinville (SC)") + item(2, "Caxias Joinville", "Caxias Futebol Clube", "Brasil · Joinville (SC)")
caso("nome de cidade: o de nome igual", (E.escolhe_ogol(E.itens_pesquisa_ogol(h3), "Joinville") or {}).get("id") == "1")
# clube estrangeiro (sem sigla de estado brasileira) não entra
h4 = item(9, "Nacional", "Club Nacional de Football", "Uruguai · Montevidéu · 1899")
caso("estrangeiro não entra", E.escolhe_ogol(E.itens_pesquisa_ogol(h4), "Nacional") is None)
# prefixo "SE" (Sociedade Esportiva) não precisa estar no nome do ogol
h5 = item(5, "Gama", "Sociedade Esportiva do Gama", "Brasil · Gama (DF) · 1975")
caso("prefixo SE ignorado", (E.escolhe_ogol(E.itens_pesquisa_ogol(h5), "SE Gama") or {}).get("id") == "5")

print("\n" + ("Tudo certo" if not falhas else f"{falhas} FALHA(S)"))
sys.exit(1 if falhas else 0)
