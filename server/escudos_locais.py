# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura a3fe193427 · Entre Linhas
"""Entre Linhas — escudos guardados no próprio site (img/escudos/clubes/), com o cadastro server/escudos-locais.json.

Por quê: a Wikimedia recusa quem pede dezenas de imagens de uma vez (erro 429), e a Série D abre 60 escudos juntos; os que
falhavam viravam escudo desenhado. E centenas de clubes das carreiras e da origem não tinham escudo nenhum.
O robô só LÊ o cadastro, que tem três partes:
  "url"    endereço externo -> cópia do site;
  "nome"   nome do clube nas competições -> cópia (vale mais que o endereço: "Sampaio Correa RJ" vinha com o escudo do
           Sampaio Corrêa do Maranhão);
  "clube"  "<id do jogador>|<nome>" ou "*|<nome>" -> cópia, para carreira e origem. Com o id do jogador porque há vários
           "Nacional", "River" e "Independiente": cada um veio do histórico de transferências do próprio jogador.
"""
import json
import re
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
_cad = [None]


def chave(x):
    x = unicodedata.normalize("NFD", str(x or "")).encode("ascii", "ignore").decode().lower()
    return " ".join(re.sub(r"[^a-z0-9 ]", " ", x).split())


def cadastro():
    if _cad[0] is None:
        try:
            _cad[0] = json.loads((RAIZ / "server" / "escudos-locais.json").read_text(encoding="utf-8"))
        except (OSError, ValueError):
            _cad[0] = {}
    return _cad[0]


def de_clube(nome, aid=None):
    c, k = cadastro().get("clube") or {}, chave(nome)
    return (c.get(f"{aid}|{k}") if aid else None) or c.get(f"*|{k}")


def competicao(o):
    """Troca, em todo dicionário com "logo" da competição, o escudo externo ou vazio pela cópia do site."""
    if isinstance(o, dict):
        if "logo" in o and not o.get("clube"):
            c = cadastro()
            novo = (c.get("nome") or {}).get(chave(o.get("timeNome") or o.get("nome"))) or (c.get("url") or {}).get(o["logo"])
            if novo:
                o["logo"] = novo
        for v in o.values():
            competicao(v)
    elif isinstance(o, list):
        for v in o:
            competicao(v)
    return o


def trecho(x, aid=None):
    """Escudo de um trecho de carreira ou de uma origem ({"c": clube, "l": escudo, "s": clube do site})."""
    if isinstance(x, dict) and x.get("c") and not x.get("s"):
        novo = (cadastro().get("url") or {}).get(x.get("l")) if x.get("l") else de_clube(x["c"], aid)
        if novo:
            x["l"] = novo
    return x


def carreiras(d):
    for aid, lista in (d or {}).items():
        for x in lista if isinstance(lista, list) else []:
            trecho(x, aid)
    return d


def elencos(mercado):
    for d in mercado.values():
        for j in (d.get("elenco") or []) + (d.get("emprestados") or []):
            trecho(j.get("origem"), str(j.get("id")))
