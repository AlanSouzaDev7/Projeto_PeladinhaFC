# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 8faef6ab78 · Entre Linhas
"""Entre Linhas — API dos técnicos: acompanha a troca de técnico de cada clube das Séries A e B e atualiza o site.

Regra do site (pedido do dono): quando um clube anuncia a SAÍDA do técnico, o técnico anterior continua aparecendo
(marcado como "saída anunciada") até o clube ANUNCIAR o novo. Quando o novo é anunciado, entra no lugar: nome, foto,
desde quando, e o anterior vai para o histórico.

Fontes, a cada 3 horas (no máximo), para cada clube:
1. o campo "treinador" do artigo do clube na Wikipédia (a comunidade troca no dia; diz "vago" na saída). É só a pista:
   nada muda no site com base só nela;
2. validação pelo SITE OFICIAL do clube (server/tecnicos-fontes.json): as notas publicadas no domínio oficial, lidas
   pelo Google Notícias com "site:<domínio>" (funciona mesmo com os sites que montam a página por JavaScript), e a
   própria página inicial do site, quando ela tem texto;
3. sem confirmação no site oficial: vale a imprensa, só com pelo menos dois veículos diferentes dizendo a mesma coisa
   (ge, ESPN, Lance, UOL, Terra, CNN...), e a fonte fica marcada como "imprensa".
Foto do técnico novo: a do Wikimedia Commons (licença livre) do item dele no Wikidata, quando houver; sem ela, as
iniciais nas cores do clube (o site não usa foto sem licença).
Saída: js/tecnicos.js (window.TECNICOS; o formato que o assistente do clube já lê) e o histórico em
server/cache/tecnicos-monitor.json. Rota da API: GET /api/tecnicos.
"""
import html
import json
import os
import re
import time
import unicodedata
import urllib.parse

P = None  # módulo placar_api
INTERVALO = 3 * 3600
WP = "https://pt.wikipedia.org/w/api.php"
WD = "https://www.wikidata.org/w/api.php"
NEWS = "https://news.google.com/rss/search?hl=pt-BR&gl=BR&ceid=BR:pt-419&q="
LIVRE = re.compile(r"^(CC[- ]BY(-SA)?( \d\.\d)?.*|CC0|Public domain|PD.*|Attribution|GFDL.*)$", re.I)
CHEGADA = re.compile(r"\b(anuncia|anunciado|contrata|contratado|acerta|acertou|fecha com|oficializa|apresenta|apresentado|e o novo|novo tecnico|novo treinador|assume|chega|comandar)\b")
SAIDA = re.compile(r"\b(saida|saidas|deixa|deixou|demite|demitido|demissao|nao e mais|desligad|rescind|se despede|despedida|fim do ciclo|encerra|afastad)\b")
TECNICO = re.compile(r"\b(tecnico|treinador|comandante|comissao tecnica|tecnica)\b")


def norm(s):
    s = unicodedata.normalize("NFD", html.unescape(str(s or ""))).encode("ascii", "ignore").decode().lower()
    return " " + re.sub(r"[^a-z0-9]+", " ", s).strip() + " "


def tem_nome(texto, nome):
    """O nome do técnico no texto: inteiro, ou o sobrenome (com 4+ letras) quando o nome tem mais de uma palavra."""
    t, n = norm(texto), norm(nome).strip()
    if not n:
        return False
    if f" {n} " in t:
        return True
    partes = [w for w in n.split() if len(w) >= 4]
    return len(n.split()) > 1 and bool(partes) and f" {partes[-1]} " in t


def _arq_cache():
    return os.path.join(P.ROOT, "server", "cache", "tecnicos-monitor.json")


def _ler_cache():
    try:
        return json.load(open(_arq_cache(), encoding="utf-8"))
    except (OSError, ValueError):
        return {"t": 0, "clubes": {}}


def _gravar_cache(c):
    os.makedirs(os.path.dirname(_arq_cache()), exist_ok=True)
    tmp = _arq_cache() + ".tmp"
    json.dump(c, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    os.replace(tmp, _arq_cache())


def fontes():
    try:
        return json.load(open(os.path.join(P.ROOT, "server", "tecnicos-fontes.json"), encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def publicado():
    """O js/tecnicos.js publicado (o que o site mostra hoje)."""
    try:
        txt = open(os.path.join(P.ROOT, "js", "tecnicos.js"), encoding="utf-8").read()
        return json.loads(re.search(r"/\*JSON\*/([\s\S]*)/\*FIM\*/", txt).group(1))
    except (OSError, ValueError, AttributeError):
        return {}


def _get(url, timeout=20):
    """Pedido com espera e nova tentativa quando o site pede calma (429/503)."""
    for tentativa in range(4):
        try:
            b = P.get(url, timeout=timeout, headers={"User-Agent": "EntreLinhasTecnicos/1.0 (acompanha a troca de técnicos; contato via GitHub do projeto)"})
            return b.decode("utf-8", "ignore") if isinstance(b, bytes) else str(b)
        except Exception as ex:
            if ("429" in str(ex) or "503" in str(ex)) and tentativa < 3:
                time.sleep(6 * (tentativa + 1))
                continue
            raise


# ---------- leitura das fontes ----------
def le_rss(xml):
    """[{titulo, fonte, data(iso), link}] do RSS do Google Notícias."""
    out = []
    for item in re.findall(r"<item>([\s\S]*?)</item>", xml):
        tit = re.search(r"<title>([\s\S]*?)</title>", item)
        fonte = re.search(r"<source[^>]*>([\s\S]*?)</source>", item)
        data = re.search(r"<pubDate>([\s\S]*?)</pubDate>", item)
        link = re.search(r"<link>([\s\S]*?)</link>", item)
        if not tit:
            continue
        iso = None
        if data:
            try:
                iso = time.strftime("%Y-%m-%d", time.strptime(data.group(1).strip()[5:16], "%d %b %Y"))
            except ValueError:
                iso = None
        out.append({"titulo": html.unescape(tit.group(1)).strip(), "fonte": html.unescape(fonte.group(1)).strip() if fonte else "",
                    "data": iso, "link": link.group(1).strip() if link else ""})
    return out


def noticias(consulta, dias=30, agora=None):
    agora = agora or time.time()
    try:
        itens = le_rss(_get(NEWS + urllib.parse.quote(consulta)))
    except Exception as ex:
        P.log("técnicos: notícias indisponíveis", consulta, ex)
        return []
    limite = time.strftime("%Y-%m-%d", time.localtime(agora - dias * 86400))
    return [x for x in itens if not x["data"] or x["data"] >= limite]


def campo_treinador(wikitext):
    """O que diz o campo "treinador" da caixa do clube: {nome, link, vago, interino}."""
    m = re.search(r"\|\s*(?:treinador|técnico|tecnico)\s*=\s*([^\n]*)", wikitext or "", re.I)
    if not m:
        return None
    campo = re.sub(r"<ref[\s\S]*?(?:</ref>|/>)|<!--[\s\S]*?-->", "", m.group(1))
    campo = re.sub(r"\{\{[^{}]*\}\}", " ", campo).strip()
    campo = re.split(r"\s\|\s*[a-z_]+\s*=", campo)[0].strip()
    if re.match(r"^'*\s*(vago|a definir|indefinido|sem t[eé]cnico)\b", campo, re.I) or not campo:
        return {"nome": None, "vago": True}
    link = re.search(r"\[\[([^\]|]+)(?:\|([^\]]+))?\]\]", campo)
    nome = (link.group(2) or link.group(1)) if link else campo
    nome = re.sub(r"\s*\(.*?\)\s*", " ", nome).replace("'", "").strip()
    return {"nome": nome, "link": link.group(1) if link else None, "vago": False, "interino": bool(re.search(r"interino", campo, re.I))}


def treinador_wiki(artigo):
    try:
        d = json.loads(_get(WP + "?" + urllib.parse.urlencode({"action": "parse", "page": artigo, "prop": "wikitext", "format": "json", "formatversion": 2, "redirects": 1})))
        return campo_treinador(d.get("parse", {}).get("wikitext", ""))
    except Exception as ex:
        P.log("técnicos: wikipédia", artigo, ex)
        return None


def foto_livre(link_wiki):
    """Foto do técnico no Commons (licença livre), pelo item do Wikidata do artigo dele."""
    if not link_wiki:
        return None, None
    try:
        pp = json.loads(_get(WP + "?" + urllib.parse.urlencode({"action": "query", "prop": "pageprops", "ppprop": "wikibase_item", "redirects": 1, "titles": link_wiki, "format": "json", "formatversion": 2})))
        qid = ((pp.get("query", {}).get("pages") or [{}])[0].get("pageprops") or {}).get("wikibase_item")
        if not qid:
            return None, None
        e = json.loads(_get(WD + "?" + urllib.parse.urlencode({"action": "wbgetentities", "ids": qid, "props": "claims", "format": "json"})))["entities"][qid]
        p18 = [((c.get("mainsnak") or {}).get("datavalue") or {}).get("value") for c in e.get("claims", {}).get("P18", [])]
        if not p18 or not p18[0]:
            return qid, None
        r = json.loads(_get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "titles": "File:" + p18[0], "prop": "imageinfo", "iiprop": "url|extmetadata", "iiurlwidth": 330, "format": "json", "formatversion": 2})))
        ii = ((r.get("query", {}).get("pages") or [{}])[0].get("imageinfo") or [None])[0]
        if not ii:
            return qid, None
        meta = ii.get("extmetadata") or {}
        lic = (meta.get("LicenseShortName") or {}).get("value", "").strip()
        if not LIVRE.match(lic):
            return qid, None
        autor = re.sub(r"<[^>]+>", "", (meta.get("Artist") or {}).get("value", "")).strip()[:80]
        return qid, {"src": ii.get("thumburl") or ii.get("url"), "autor": autor, "licenca": lic, "pagina": ii.get("descriptionurl")}
    except Exception as ex:
        P.log("técnicos: foto", link_wiki, ex)
        return None, None


# ---------- validação ----------
def valida(clube, nome, fonte, tipo, agora=None):
    """Confirma a CHEGADA ("chegada") ou a SAÍDA ("saida") de um técnico. Devolve {por, link, data} ou None."""
    verbo = CHEGADA if tipo == "chegada" else SAIDA
    dominio = fonte.get("dominio")
    sobrenome = [w for w in norm(nome).split() if len(w) >= 4][-1:] or norm(nome).split()[-1:]
    # 1) site oficial: notas publicadas no domínio do clube
    if dominio:
        for x in noticias(f"site:{dominio} {' '.join(sobrenome)}", agora=agora):
            t = norm(x["titulo"])
            if tem_nome(x["titulo"], nome) and (verbo.search(t) or (tipo == "chegada" and TECNICO.search(t))):
                return {"por": "site oficial", "link": x["link"], "data": x["data"], "titulo": x["titulo"][:160]}
        # a página inicial, quando o site tem texto (os montados por JavaScript não têm)
        try:
            h = _get(fonte["site"], timeout=15)
            texto = re.sub(r"<[^>]+>", " ", h)
            if len(texto) > 2000 and tem_nome(texto, nome) and (verbo.search(norm(texto)) or TECNICO.search(norm(texto))):
                return {"por": "site oficial", "link": fonte["site"], "data": time.strftime("%Y-%m-%d")}
        except Exception:
            pass
    # 2) imprensa: pelo menos dois veículos diferentes
    veiculos = {}
    for x in noticias(f'"{nome}" {fonte.get("nome") or clube} técnico', agora=agora):
        t = norm(x["titulo"])
        if tem_nome(x["titulo"], nome) and verbo.search(t) and norm(fonte.get("nome") or clube).strip().split()[0] in t:
            veiculos.setdefault(x["fonte"], x)
    if len(veiculos) >= 2:
        prim = sorted(veiculos.values(), key=lambda x: x["data"] or "")[0]
        return {"por": "imprensa", "fontes": sorted(veiculos)[:5], "link": prim["link"], "data": prim["data"], "titulo": prim["titulo"][:160]}
    return None


# ---------- regra de cada clube ----------
def decide(atual, wiki, valida_fn, hoje):
    """Novo registro do técnico do clube.
    atual: o que o site mostra; wiki: campo da Wikipédia; valida_fn(nome, tipo) -> confirmação ou None."""
    atual = dict(atual or {})
    mudou = None
    nome_atual = atual.get("nome")
    if not wiki:
        return atual, None
    # a Wikipédia já mostra outro técnico (ou o mesmo): confirma a chegada antes de trocar
    if wiki.get("nome") and (not nome_atual or not tem_nome(wiki["nome"], nome_atual) and not tem_nome(nome_atual, wiki["nome"])):
        ok = valida_fn(wiki["nome"], "chegada")
        if ok:
            anterior = {k: atual[k] for k in ("nome", "desde") if atual.get(k)} if nome_atual else None
            novo = {"nome": wiki["nome"], "interino": wiki.get("interino", False), "desde": ok.get("data") or hoje, "status": "no-cargo",
                    "validado": ok, "link": wiki.get("link"), "lido": hoje}
            if anterior:
                novo["anterior"] = anterior
                novo["historico"] = ([anterior] + (atual.get("historico") or []))[:10]
            return novo, f"novo técnico: {wiki['nome']} ({ok['por']})"
        # ainda sem confirmação: fica o atual, com a pista anotada
        atual["pendente"] = {"nome": wiki["nome"], "visto": hoje}
        return atual, None
    # a Wikipédia diz "vago": a saída do atual. Ele continua aparecendo, marcado, até o novo ser anunciado
    if wiki.get("vago") and nome_atual and atual.get("status") != "saida-anunciada":
        ok = valida_fn(nome_atual, "saida")
        if ok:
            atual.update({"status": "saida-anunciada", "saida": ok})
            atual.pop("vago", None)
            mudou = f"saída anunciada: {nome_atual} ({ok['por']})"
    elif wiki.get("nome") and nome_atual and tem_nome(wiki["nome"], nome_atual):
        atual.pop("pendente", None)
        if atual.get("status") == "saida-anunciada":  # a saída foi revertida (fica no cargo)
            atual["status"] = "no-cargo"
            atual.pop("saida", None)
            mudou = f"{nome_atual} segue no cargo"
    return atual, mudou


def atualizar(forcar=False, agora=None):
    agora = agora or time.time()
    cache, pub = _ler_cache(), publicado()
    # a hora da última verificação também fica no arquivo publicado (no GitHub Actions o cache começa vazio)
    ultima = max(cache.get("t", 0), (pub.get("_monitor") or {}).get("t", 0))
    if not forcar and agora - ultima < INTERVALO:
        return None
    hoje = time.strftime("%Y-%m-%d", time.localtime(agora))
    F = fontes()
    mudancas = []
    for cid, fonte in F.items():
        if not fonte.get("artigo"):
            continue
        wiki = treinador_wiki(fonte["artigo"])
        novo, mudou = decide(pub.get(cid), wiki, lambda nome, tipo, f=fonte, c=cid: valida(c, nome, f, tipo, agora), hoje)
        if mudou and novo.get("nome") and novo.get("nome") != (pub.get(cid) or {}).get("nome"):
            qid, foto = foto_livre(novo.get("link"))
            if qid:
                novo["qid"] = qid
            novo["foto"] = foto  # sem foto livre: iniciais nas cores do clube
        if mudou:
            mudancas.append(f"{fonte.get('nome') or cid}: {mudou}")
            cache.setdefault("clubes", {}).setdefault(cid, []).insert(0, {"quando": hoje, "o_que": mudou})
        if novo:
            pub[cid] = novo
        time.sleep(1.0)
    cache["t"] = agora
    pub["_monitor"] = {"t": agora, "quando": time.strftime("%d/%m/%Y %H:%M", time.localtime(agora)), "mudancas": mudancas[:20]}
    _gravar_cache(cache)
    if mudancas:
        P.log("técnicos:", "; ".join(mudancas))
    return pub


def gravar_js(dados):
    if not dados:
        return
    # a marca d'água de autoria (scripts/marca-dagua.py) vai junto em toda gravação, na 2ª linha (o arquivo é refeito pelo robô)
    txt = ("/* Entre Linhas · autor: Alan Evangelista De Souza Martins · A.E.S.M — técnico atual de cada clube. Monitorado pelo robô "
           "(server/tecnicos_api.py): Wikipédia como pista, confirmação pelo site oficial do clube ou por dois veículos de imprensa; "
           "saída anunciada mantém o técnico até o novo ser anunciado. Fotos livres do Commons ou do Transfermarkt. */\n"
           "/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 835350685a · Entre Linhas */\n"
           "window.TECNICOS = /*JSON*/" + json.dumps(dados, ensure_ascii=False, separators=(",", ":")) + "/*FIM*/;\n")
    open(os.path.join(P.ROOT, "js", "tecnicos.js"), "w", encoding="utf-8", newline="\n").write(txt)
    P.log("técnicos gravados em js/tecnicos.js")
