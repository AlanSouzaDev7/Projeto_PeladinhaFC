# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura add8408cc3 · Entre Linhas
"""Entre Linhas — sugestões de fotos com licença livre (T16 do plano). SÓ SUGERE: não baixa, não troca e não publica nada.

Para cada jogador dos elencos cuja foto atual não é de licença livre, procura no Wikimedia Commons (API oficial) e grava uma
lista para o dono olhar e decidir: docs/privado/imagens/fotos-livres.html e .json (pasta fora do Git).
Licenças aceitas: CC0, domínio público, CC BY e CC BY-SA. As que proíbem uso comercial (NC) ou obra derivada (ND) ficam fora.
Nome igual não prova que é a mesma pessoa: cada sugestão diz o que foi conferido e a palavra final é sempre do dono.
  forte    nome completo do jogador E o clube (ou a seleção) citados no arquivo
  fraca    nome completo e futebol citados, sem o clube
Uso, no computador do dono: python -X utf8 server/fotos_livres.py [--limite 200] [--clube flamengo]
"""
import argparse
import html
import json
import os
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
API = "https://commons.wikimedia.org/w/api.php?"
UA = {"User-Agent": "EntreLinhasFotosLivres/1.0 (+https://entrelinhasfc.pages.dev)"}
FUTEBOL = re.compile(r"\b(futebol|football|footballers?|soccer|futbol|fussball|calcio|fifa|libertadores|brasileirao|copa|fc|sc)\b")
SELECAO = re.compile(r"national (football )?team|selecao|seleccion|world cup|copa america")


def norm(t):
    t = unicodedata.normalize("NFD", str(t or "")).encode("ascii", "ignore").decode().lower()
    return " ".join(re.sub(r"[^a-z0-9]+", " ", t).split())


def licenca_livre(nome):
    """True só para CC0, domínio público, CC BY e CC BY-SA."""
    n = str(nome or "").lower().replace("_", "-").strip()
    if re.search(r"\b(nc|nd)\b|noncommercial|non-commercial|noderiv", n.replace("-", " ")):
        return False
    return bool(re.match(r"^(cc0|cc[- ]zero|public domain|pd\b|dom[ií]nio p[úu]blico|cc[- ]by(-sa)?\b)", n))


def avalia(nome, clubes, pagina):
    """None quando não serve; senão a sugestão. pagina = item da API do Commons (title + imageinfo)."""
    ii = (pagina.get("imageinfo") or [{}])[0]
    md = ii.get("extmetadata") or {}
    v = lambda k: re.sub(r"<[^>]+>", " ", str((md.get(k) or {}).get("value") or ""))
    if not licenca_livre(v("LicenseShortName")) or not str(ii.get("mime") or "").startswith("image/") or ii.get("mime") == "image/svg+xml":
        return None
    if min(ii.get("width") or 0, ii.get("height") or 0) < 200:
        return None
    alvo, txt = norm(nome), norm(" ".join([pagina.get("title") or "", v("ImageDescription"), v("Categories"), v("ObjectName")]))
    if len(alvo.split()) < 2 or f" {alvo} " not in f" {txt} ":  # nome de uma palavra só ("Pedro") não identifica ninguém
        return None
    clube = next((c for c in clubes if f" {norm(c)} " in f" {txt} "), None)
    if not clube and not FUTEBOL.search(txt):
        return None
    sel = bool(SELECAO.search(txt))
    return {"arquivo": (pagina.get("title") or "")[5:], "pagina": ii.get("descriptionurl"), "miniatura": ii.get("thumburl"), "licenca": v("LicenseShortName").strip(),
            "autor": " ".join(v("Artist").split())[:90] or "autor não informado", "data": v("DateTimeOriginal").strip()[:20], "tamanho": f"{ii.get('width')}x{ii.get('height')}",
            "confianca": "forte" if clube or sel else "fraca", "conferido": f"nome completo e {clube}" if clube else "nome completo e seleção" if sel else "nome completo e futebol"}


def busca(nome):
    q = {"action": "query", "format": "json", "generator": "search", "gsrsearch": f'"{nome}" filetype:bitmap', "gsrnamespace": 6, "gsrlimit": 8, "prop": "imageinfo",
         "iiprop": "url|extmetadata|size|mime", "iiurlwidth": 240, "maxlag": 5}
    with urllib.request.urlopen(urllib.request.Request(API + urllib.parse.urlencode(q), headers=UA), timeout=30) as r:
        d = json.load(r)
    if d.get("error"):
        raise OSError(d["error"].get("code"))
    return sorted((d.get("query") or {}).get("pages", {}).values(), key=lambda p: p.get("index", 99))


def _ler(rel):
    with open(os.path.join(RAIZ, rel), encoding="utf-8") as f:
        return json.load(f)


def pagina_html(itens, quando):
    e = lambda t: html.escape(str(t or ""), quote=True)
    cartao = lambda j, s: (f'<li class="{e(s["confianca"])}"><img loading="lazy" src="{e(s["miniatura"])}" alt=""><div><b>{e(s["confianca"])}</b> · {e(s["conferido"])}<br>'
                           f'{e(s["autor"])} · {e(s["licenca"])} · {e(s["data"])} · {e(s["tamanho"])}<br><a href="{e(s["pagina"])}" target="_blank" rel="noopener noreferrer">{e(s["arquivo"])}</a></div></li>')
    blocos = "".join(f'<section><h2>{e(j["nome"])} <small>{e(j["clube"])} · foto de hoje: {e(j["hoje"] or "nenhuma")}</small></h2><ul>{"".join(cartao(j, s) for s in j["sugestoes"])}</ul></section>' for j in itens)
    return ('<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Fotos livres: sugestões</title><style>body{font:15px/1.5 system-ui;margin:24px auto;max-width:960px;padding:0 16px}'
            'ul{list-style:none;padding:0;display:grid;gap:12px}li{display:flex;gap:14px;align-items:center;border-left:4px solid #bbb;padding-left:10px}li.forte{border-color:#15803d}img{width:120px;height:120px;object-fit:cover;border-radius:8px}small{color:#666;font-weight:400}</style></head>'
            f'<body><h1>Fotos com licença livre: sugestões</h1><p>{len(itens)} jogadores com sugestão, em {e(quando)}. Nada foi trocado no site. Confira o rosto antes de aprovar: nome igual não garante que é a mesma pessoa.</p>{blocos}</body></html>')


def principal():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limite", type=int, default=2000)
    ap.add_argument("--clube")
    a = ap.parse_args()
    import placar_api as P
    squads, fotos = _ler("dados/squads.json")["SQUADS"], _ler("dados/fotos.json")
    livres = re.compile(r"wikimedia|commons|flickr", re.I)
    fila = [(cid, r[1], str(r[4]), (fotos.get(cid, {}).get(str(r[4])) or {}).get("f")) for cid, l in squads.items() if not a.clube or cid == a.clube for r in l if r[1] and r[4]]
    fila = [x for x in fila if len(norm(x[1]).split()) > 1 and not livres.search(x[3] or "")][: a.limite]
    out, erros = [], 0
    for i, (cid, nome, aid, hoje) in enumerate(fila, 1):
        c = P.CLUBS[cid]
        try:
            s = [x for x in (avalia(nome, [c.get("busca") or cid, cid.replace("-", " ")], p) for p in busca(nome)) if x]
            erros = 0
        except Exception as ex:  # fonte fora do ar ou pedindo calma: espera cada vez mais e desiste na quinta seguida
            erros += 1
            print("sem resposta:", nome, ex, flush=True)
            if erros >= 5:
                print("a fonte não respondeu: a lista anterior fica como está")
                return
            time.sleep(30 * erros)
            continue
        if s:
            out.append({"clube": cid, "id": aid, "nome": nome, "hoje": hoje, "sugestoes": sorted(s, key=lambda x: x["confianca"] != "forte")[:4]})
        if i % 100 == 0:
            print(f"{i} de {len(fila)}: {len(out)} com sugestão", flush=True)
        time.sleep(1)
    out.sort(key=lambda j: (j["sugestoes"][0]["confianca"] != "forte", j["clube"], j["nome"]))
    pasta = os.path.join(RAIZ, "docs", "privado", "imagens")
    os.makedirs(pasta, exist_ok=True)
    quando = time.strftime("%d/%m/%Y às %H:%M")
    with open(os.path.join(pasta, "fotos-livres.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump({"gerado": quando, "procurados": len(fila), "itens": out}, f, ensure_ascii=False, indent=1)
    with open(os.path.join(pasta, "fotos-livres.html"), "w", encoding="utf-8", newline="\n") as f:
        f.write(pagina_html(out, quando))
    print(f"{len(fila)} procurados, {len(out)} com sugestão, {sum(j['sugestoes'][0]['confianca'] == 'forte' for j in out)} fortes")


if __name__ == "__main__":
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    principal()
