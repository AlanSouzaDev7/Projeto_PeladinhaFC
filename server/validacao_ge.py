# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 6db77437aa · Entre Linhas
"""Entre Linhas — validação das tabelas das competições com o ge (segunda fonte, além da ESPN).

A cada rodada do robô, para cada competição (Séries B, C e D, Copa do Brasil, Libertadores, Sul-Americana e
estaduais), lê a página pública da competição no ge (o robots.txt do ge permite /futebol/), onde a tabela vem
embutida ("const classificacao = {...}"), e confere clube a clube pontos e jogos com a tabela montada da ESPN:
- tudo igual: a tabela leva o selo "conferida com o ge" (hora da conferência);
- diferença: vira aviso de validação (aparece na checagem de qualidade dos dados) e o site mostra a tabela da ESPN
  com a observação; um número atrasado nunca é escondido em silêncio;
- sem tabela da ESPN (a ESPN não cobre a competição, como a Série C/D em 2026) e com a do ge: vale a do ge.
O ge fora do ar ou com a página mudada não para nada: a competição segue só com a ESPN (cache de 30 min por página).
"""
import json
import re
import time
import unicodedata

P = None  # módulo placar_api, ligado em placar_api.py

PAGINAS = {
    "serie-b": "https://ge.globo.com/futebol/brasileirao-serie-b/",
    "serie-c": "https://ge.globo.com/futebol/brasileirao-serie-c/",
    "serie-d": "https://ge.globo.com/futebol/brasileirao-serie-d/",
    "copa-do-brasil": "https://ge.globo.com/futebol/copa-do-brasil/",
    "libertadores": "https://ge.globo.com/futebol/libertadores/",
    "sul-americana": "https://ge.globo.com/futebol/copa-sul-americana/",
    "paulistao": "https://ge.globo.com/sp/futebol/campeonato-paulista/",
    "carioca": "https://ge.globo.com/rj/futebol/campeonato-carioca/",
    "mineiro": "https://ge.globo.com/mg/futebol/campeonato-mineiro/",
    "gauchao": "https://ge.globo.com/rs/futebol/campeonato-gaucho/",
}
MINUTOS = 30
_cache = {}


def norm(s):
    s = unicodedata.normalize("NFD", str(s or "")).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[^a-z0-9]+", " ", s)
    s = re.sub(r"\b(fc|ec|sc|ac|clube|club|futebol|esporte|de|da|do|la|cf|ca|sad|saf)\b", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def _objeto(texto, marca="const classificacao = "):
    i = texto.find(marca)
    if i < 0:
        return None
    i += len(marca)
    prof, dentro, esc = 0, False, False
    for j in range(i, min(len(texto), i + 3_000_000)):
        ch = texto[j]
        if dentro:
            if esc:
                esc = False
            elif ch == "\\":
                esc = True
            elif ch == '"':
                dentro = False
        elif ch == '"':
            dentro = True
        elif ch == "{":
            prof += 1
        elif ch == "}":
            prof -= 1
            if prof == 0:
                return json.loads(texto[i:j + 1])
    return None


def linhas_ge(obj):
    """Todas as linhas de tabela do objeto do ge (tabela única ou por grupos)."""
    out = []

    def anda(x, grupo=None):
        if isinstance(x, dict):
            if "nome_popular" in x and "pontos" in x:
                out.append({"nome": x["nome_popular"], "sigla": x.get("sigla"), "p": x.get("pontos"), "j": x.get("jogos"), "v": x.get("vitorias"),
                            "e": x.get("empates"), "d": x.get("derrotas"), "gp": x.get("gols_pro"), "gc": x.get("gols_contra"), "pos": x.get("ordem"), "grupo": grupo})
                return
            nome_g = x.get("nome_grupo") or x.get("grupo")
            g = nome_g if isinstance(nome_g, str) else grupo
            for k, v in x.items():
                if k in ("classificacao", "grupos", "lista") or isinstance(v, list):
                    anda(v, g)
        elif isinstance(x, list):
            for v in x:
                anda(v, grupo)

    anda((obj or {}).get("classificacao"))
    return out


def ler(cid, agora=None):
    """Linhas da tabela do ge para a competição (cache de 30 min). Falha: lista vazia."""
    url = PAGINAS.get(cid)
    if not url:
        return []
    agora = agora or time.time()
    c = _cache.get(cid)
    if c and agora - c[0] < MINUTOS * 60:
        return c[1]
    try:
        txt = P.get(url, timeout=25, headers={"accept": "text/html"})
        txt = txt.decode("utf-8", "replace") if isinstance(txt, bytes) else str(txt)
        linhas = linhas_ge(_objeto(txt))
    except Exception as ex:  # o ge fora do ar não para nada: vale a ESPN
        P.log("ge indisponível para", cid, ex)
        linhas = []
    _cache[cid] = (agora, linhas)
    return linhas


def confere(d, linhas):
    """Compara a tabela da competição (d["geral"] ou grupos) com a do ge. Devolve o resumo da validação."""
    if not linhas:
        return {"fonte": "ge", "status": "sem-ge"}
    nossa = {}
    for r in d.get("geral") or []:
        nossa[norm(r.get("nome"))] = r
    for g in d.get("grupos") or []:
        for r in g.get("linhas") or []:
            nossa.setdefault(norm(r.get("nome")), r)
    difs, ok = [], 0
    for x in linhas:
        k = norm(x["nome"])
        r = nossa.get(k) or next((v for n, v in nossa.items() if n and k and (n.startswith(k) or k.startswith(n))), None)
        if not r or not r.get("j"):
            continue
        if (r.get("p"), r.get("j")) == (x["p"], x["j"]):
            ok += 1
        else:
            difs.append(f"{x['nome']}: ESPN {r.get('p')} pts em {r.get('j')} jogos, ge {x['p']} pts em {x['j']} jogos")
    status = "conferida" if ok and not difs else "divergente" if difs else "sem-par"
    return {"fonte": "ge", "status": status, "conferidos": ok, "divergencias": difs[:12], "quando": time.strftime("%d/%m/%Y %H:%M")}


def tabela_do_ge(linhas):
    """Sem tabela da ESPN: a do ge vira a classificação (mesmo formato das linhas da ESPN)."""
    out = []
    for x in sorted(linhas, key=lambda r: (r.get("grupo") or "", r.get("pos") or 99)):
        out.append({"id": "ge-" + norm(x["nome"]).replace(" ", "-"), "clube": None, "nome": x["nome"], "abrev": (x.get("sigla") or x["nome"][:3]).upper()[:4],
                    "logo": None, "p": x["p"] or 0, "j": x["j"] or 0, "v": x["v"] or 0, "e": x["e"] or 0, "d": x["d"] or 0, "gp": x["gp"] or 0, "gc": x["gc"] or 0, "pos": x.get("pos")})
    return out


def validar(competicoes):
    """Chamado depois de cada atualização das competições: anota a validação em cada uma e completa o que faltar."""
    for cid, d in (competicoes or {}).items():
        if not d or cid not in PAGINAS:
            continue
        linhas = ler(cid)
        if linhas and not any(r.get("j") for r in d.get("geral") or []) and not d.get("grupos"):
            d["geral"] = tabela_do_ge(linhas)
            d["validacao"] = {"fonte": "ge", "status": "so-ge", "quando": time.strftime("%d/%m/%Y %H:%M")}
            continue
        v = confere(d, linhas)
        d["validacao"] = v
        if v["status"] == "divergente":
            P.log(f"validação {cid}: {len(v['divergencias'])} diferença(s) entre ESPN e ge:", "; ".join(v["divergencias"][:3]))
    return competicoes
