# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 950cadc171 · Entre Linhas
"""Entre Linhas — ranking de títulos da Copa do Brasil, Libertadores, Sul-Americana e estaduais.

Base: a tabela "títulos por clube" de cada competição na Wikipédia em português (clube, número de títulos e os anos),
relida uma vez por semana (a comunidade corrige e completa).
Monitor: a cada rodada do robô, a competição que acabou de ser encerrada com campeão (server/competicoes.py) entra no
ranking NA HORA, mesmo antes de a Wikipédia ser editada: o ano vai para a lista do clube, a contagem sobe e o ranking
é refeito. Um ano que já está creditado a algum clube nunca é contado de novo (a releitura semanal não duplica).

Saída: js/titulos.js (window.TITULOS) e dados/titulos.json (pelo exportador de server/dados_json.py); cache em
server/cache/titulos.json. Rota da API: GET /api/titulos.
"""
import html as htmlmod
import json
import os
import re
import time
import unicodedata
import urllib.parse

P = None  # módulo placar_api, ligado em placar_api.py

PAGINAS = {
    "copa-do-brasil": ("Copa do Brasil", "Copa do Brasil de Futebol"),
    "libertadores": ("Libertadores", "Copa Libertadores da América"),
    "sul-americana": ("Sul-Americana", "Copa Sul-Americana"),
    "paulistao": ("Paulistão", "Campeonato Paulista de Futebol"),
    "carioca": ("Carioca", "Campeonato Carioca de Futebol"),
    "mineiro": ("Mineiro", "Campeonato Mineiro de Futebol"),
    "gauchao": ("Gauchão", "Campeonato Gaúcho de Futebol"),
}
WP = "https://pt.wikipedia.org/w/api.php?"
SEMANA = 7 * 86400
# nome da ESPN -> nome da Wikipédia (o resto casa pelo nome normalizado)
APELIDOS = {
    "atletico-mg": "atletico mineiro", "atletico mineiro": "atletico mineiro", "athletico-pr": "athletico paranaense",
    "vasco": "vasco da gama", "red bull bragantino": "bragantino", "estudiantes de la plata": "estudiantes",
    "ldu quito": "ldu quito", "liga de quito": "ldu quito", "sao paulo": "sao paulo", "inter": "internacional",
}


def _cache():
    return os.path.join(P.ROOT, "server", "cache", "titulos.json")


def _ler():
    try:
        return json.load(open(_cache(), encoding="utf-8"))
    except (OSError, ValueError):
        pass
    # sem o cache (rodada nova no GitHub Actions): parte do js/titulos.js publicado, que guarda o que o monitor somou.
    # Fica fora da lista do cache principal de propósito (mexer nela zera o cache inteiro; veja .github/workflows/dados.yml)
    try:
        txt = open(os.path.join(P.ROOT, "js", "titulos.js"), encoding="utf-8").read()
        d = json.loads(txt[txt.index("=", txt.index("window.TITULOS")) + 1:].strip().rstrip(";"))
        return {"comps": d.get("comps", {}), "semeado": d.get("semeado", 0)}
    except (OSError, ValueError):
        return {"comps": {}, "semeado": 0}


def _gravar(d):
    os.makedirs(os.path.dirname(_cache()), exist_ok=True)
    tmp = _cache() + ".tmp"
    json.dump(d, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    os.replace(tmp, _cache())


def _base(s):
    s = unicodedata.normalize("NFD", str(s or "")).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[^a-z0-9]+", " ", s)
    s = re.sub(r"\b(fc|ec|sc|ac|clube|club|futebol|esporte|sport|de|da|do|la|cf|ca)\b", " ", s)
    return re.sub(r"\s+", " ", s).strip()


_APELIDOS = {_base(k): _base(v) for k, v in APELIDOS.items()}


def norm(s):
    s = _base(s)
    return _APELIDOS.get(s, s)


def _texto(cel):
    cel = re.sub(r"<sup[\s\S]*?</sup>|<style[\s\S]*?</style>", "", cel)
    return re.sub(r"\s+", " ", htmlmod.unescape(re.sub(r"<[^>]+>", " ", cel))).strip()


def tabela_titulos(html):
    """A primeira tabela com colunas "Clube" e "Títulos": [{nome, titulos, anos}] (respeita células com rowspan)."""
    for t in re.findall(r"<table[^>]*wikitable[^>]*>([\s\S]*?)</table>", html):
        linhas = re.findall(r"<tr[\s\S]*?</tr>", t)
        if not linhas:
            continue
        cab = [_texto(c).lower() for c in re.findall(r"<t[hd][^>]*>([\s\S]*?)</t[hd]>", linhas[0])]
        # dois formatos na Wikipédia: "Clube | Títulos (com os anos)" (copas) e "Clube | Campeão | Anos dos Títulos" (estaduais)
        e_clube = lambda c: c.startswith("clube") or c in ("equipe", "time")  # noqa: E731
        e_tit = lambda c: c.startswith("título") or c.startswith("titulo") or c in ("campeão", "campeao", "conquistas")  # noqa: E731
        if not any(e_clube(c) for c in cab) or not any(e_tit(c) for c in cab):
            continue
        ic = next(i for i, c in enumerate(cab) if e_clube(c))
        it = next(i for i, c in enumerate(cab) if e_tit(c))
        iy = next((i for i, c in enumerate(cab) if c.startswith("anos") and "vice" not in c), it)
        pend = {}  # coluna -> [texto, linhas que ainda ocupa]
        out = []
        for ln in linhas[1:]:
            cels = re.findall(r"<t[hd]([^>]*)>([\s\S]*?)</t[hd]>", ln)
            row, j, herdada = [], 0, set()  # célula mesclada (rowspan): vale o número de títulos, não os anos
            for col in range(max(len(cab), len(cels) + len(pend))):
                if col in pend and pend[col][1] > 0:
                    row.append(pend[col][0]); pend[col][1] -= 1; herdada.add(col)
                    continue
                if j >= len(cels):
                    break
                attrs, conteudo = cels[j]; j += 1
                txt = _texto(conteudo)
                m = re.search(r'rowspan="?(\d+)', attrs)
                if m and int(m.group(1)) > 1:
                    pend[col] = [txt, int(m.group(1)) - 1]
                row.append(txt)
            if len(row) <= max(ic, it):
                continue
            nome, tit = row[ic], row[it]
            m = re.match(r"\s*(\d+)", tit)
            if not nome or not m:
                continue
            txt_anos = row[iy] if iy < len(row) else ""
            anos = [] if iy in herdada else sorted({int(a) for a in re.findall(r"\b(1[89]\d\d|20\d\d)\b", txt_anos)})
            out.append({"nome": re.sub(r"\s*\(.*?\)\s*$", "", nome).strip(), "titulos": int(m.group(1)), "anos": anos})
        if len(out) >= 3:
            return out
    return []


def semear(forcar=False):
    """Relê a Wikipédia (uma vez por semana, ou forçado). Mantém os títulos que o monitor já somou e a Wikipédia ainda não tem."""
    d = _ler()
    if not forcar and time.time() - d.get("semeado", 0) < SEMANA:
        return d
    for cid, (nome, pagina) in PAGINAS.items():
        try:
            r = json.loads(P.get(WP + urllib.parse.urlencode({"action": "parse", "page": pagina, "prop": "text", "redirects": 1, "format": "json", "formatversion": 2}), timeout=40))
            lista = tabela_titulos(r.get("parse", {}).get("text", ""))
            if not lista:
                P.log("títulos: tabela não encontrada em", pagina)
                continue
            velho = d["comps"].get(cid, {})
            base = {"nome": nome, "pagina": f"https://pt.wikipedia.org/wiki/{urllib.parse.quote(pagina.replace(' ', '_'))}", "clubes": lista, "monitor": velho.get("monitor", [])}
            # o que o monitor somou e a Wikipédia ainda não registrou continua valendo
            for m in base["monitor"]:
                _credita(base, m["ano"], m["nome"], m.get("clube"), registrar=False)
            d["comps"][cid] = base
            time.sleep(1)
        except Exception as ex:
            P.log("títulos:", pagina, ex)
    d["semeado"] = time.time()
    _ordena(d)
    _gravar(d)
    return d


def _credita(comp, ano, nome, clube=None, registrar=True):
    """Soma o título do ano ao clube (se o ano ainda não estiver creditado a ninguém). Devolve True se mudou."""
    if any(ano in c.get("anos", []) for c in comp["clubes"]):
        return False
    alvo = norm(nome)
    c = next((x for x in comp["clubes"] if norm(x["nome"]) == alvo), None)
    if not c:  # nome parecido (ex.: "Atlético-MG" x "Atlético Mineiro" já caiu nos apelidos; aqui, palavras em comum)
        pal = set(alvo.split())
        c = max(comp["clubes"], key=lambda x: len(pal & set(norm(x["nome"]).split())), default=None)
        if c and not (pal & set(norm(c["nome"]).split())):
            c = None
    if not c:
        c = {"nome": nome, "titulos": 0, "anos": []}
        comp["clubes"].append(c)
    c["titulos"] += 1
    c["anos"] = sorted(set(c.get("anos", [])) | {ano})
    if clube:
        c["clube"] = clube
    if registrar:
        comp.setdefault("monitor", []).append({"ano": ano, "nome": nome, "clube": clube, "quando": time.strftime("%Y-%m-%d %H:%M")})
    return True


def _ordena(d):
    for comp in d["comps"].values():
        comp["clubes"].sort(key=lambda c: (-c["titulos"], -(max(c["anos"]) if c.get("anos") else 0), c["nome"]))
        pos = 0
        for i, c in enumerate(comp["clubes"]):
            if i == 0 or c["titulos"] != comp["clubes"][i - 1]["titulos"]:
                pos = i + 1
            c["pos"] = pos


def monitorar(competicoes):
    """Chamado depois de cada atualização das competições: campeão novo entra no ranking na hora."""
    d = semear()
    novos = []
    for cid, comp in (competicoes or {}).items():
        if cid not in d["comps"] or not comp or not comp.get("encerrado") or not comp.get("campeao"):
            continue
        try:
            ano = int(comp.get("temporada"))
        except (TypeError, ValueError):
            continue
        camp = comp["campeao"]
        if _credita(d["comps"][cid], ano, camp.get("nome") or camp.get("clube") or "?", camp.get("clube")):
            novos.append(f"{d['comps'][cid]['nome']} {ano}: {camp.get('nome')}")
            d["comps"][cid]["ultimo"] = {"ano": ano, "nome": camp.get("nome"), "clube": camp.get("clube")}
    if novos:
        _ordena(d)
        _gravar(d)
        P.log("títulos: ranking atualizado com", "; ".join(novos))
    return d


def dados():
    d = _ler()
    return {"atualizado": time.strftime("%d/%m/%Y às %H:%M"), "fonte": "Wikipédia (tabelas de títulos por clube) e o robô do Entre Linhas (campeões da temporada, na hora)",
            "semeado": d.get("semeado", 0), "comps": d.get("comps", {})}


def gravar_js():
    d = dados()
    if not d["comps"]:
        return
    txt = ("/* Entre Linhas · autor: Alan Evangelista De Souza Martins · A.E.S.M — ranking de títulos (Copa do Brasil, Libertadores, Sul-Americana e "
           "estaduais). Fonte: Wikipédia e o robô do site. Gerado por: python server/placar_api.py --snapshot */\n"
           "window.TITULOS = " + json.dumps(P.clean_deep(d), ensure_ascii=False, separators=(",", ":")) + ";\n")
    open(os.path.join(P.ROOT, "js", "titulos.js"), "w", encoding="utf-8", newline="\n").write(txt)
    P.log("ranking de títulos gravado em js/titulos.js")
