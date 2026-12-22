# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 9e179c418a · Entre Linhas
"""Entre Linhas — carreira de cada jogador do elenco (clubes por onde passou), para a linha do tempo da página do jogador.

Fonte: Wikidata (API oficial de consultas, dados CC0). A propriedade "jogou pelo time" (P54) traz cada clube com o ano
de entrada (P580) e de saída (P582). Seleções e times de base (sub-17, sub-20...) ficam de fora: a linha é de clubes.

Quem é quem: o mesmo cruzamento das fotos (server/jogadores.py): as pessoas ligadas ao clube atual no Wikidata, pelo nome
(ou todas as palavras do nome da ESPN dentro do nome completo) e pela idade (diferença de no máximo 1 ano).

Escudo de cada clube, nesta ordem (sempre por link; nenhum arquivo de escudo é copiado para o projeto):
  1. um dos 20 clubes do site: o escudo que o site já usa;
  2. o id do time na ESPN: pelo Wikidata (P13590) ou pela busca pública de times da ESPN (o nome tem que bater); o escudo
     vem do mesmo endereço da ESPN que o site usa para os outros clubes. Cada clube é buscado uma vez só (cache);
  3. o logotipo livre no Wikimedia Commons (P154);
  4. nada: o site desenha o escudo com as iniciais (GFX.crestOutro).

Transfermarkt (server/carreiras_tm.py, conjunto aberto CC0 das transferências): quando a carreira pelas transferências tem
clubes que a das outras fontes não tem (empréstimos e passagens que a Wikipédia/ogol/Wikidata não trazem), ela vira a
espinha da linha do tempo, herdando nomes e escudos dos trechos iguais. Vale na gravação de cada rodada, sem rede
(as transferências ficam no cache, chave "tm"; o arquivo só é baixado de novo quando muda).

Grava dados/carreiras/<clube>.json = {id ESPN do jogador: [{c, q, i, f, l, s}, ...]} (clube, item do Wikidata, ano de
entrada, ano de saída ou null, link do escudo, id do clube no site). Atualiza uma vez por semana, ou quando o elenco muda.
"""
import json
import re
import time
import unicodedata
import urllib.parse
from pathlib import Path

import escudos_locais as EL

P = None  # módulo placar_api, ligado em placar_api.py
RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / "dados" / "carreiras"
CACHE = RAIZ / "server" / "cache" / "carreiras.json"
VERSAO = 2  # 2: carreira montada jogador por jogador (Wikipédia, Wikidata, ESPN)
SPARQL = "https://query.wikidata.org/sparql?"
# seleções, olímpicos e times de base não entram na linha do tempo de clubes
FORA = re.compile(r"\b(sele[cç][aã]o|national|nacional|ol[ií]mpic|olympic|sub[- ]?\d\d|u[- ]?\d\d|under[- ]?\d\d)\b|\s(B|II)$", re.I)
# palavras genéricas tiradas do nome antes de buscar na ESPN ("Chelsea Football Club" -> "Chelsea")
GENERICO = re.compile(r"\b(f\.?c\.?|a\.?f\.?c\.?|a\.?c\.?|s\.?c\.?|c\.?f\.?|football club|futebol clube|f[uú]tbol club|club de f[uú]tbol|"
                      r"associazione calcio|calcio|esporte clube|sport club|club atl[eé]tico|clube atl[eé]tico|club|clube|sociedade esportiva)\b", re.I)
BUSCAS_POR_RODADA = 300


def _norm(x):
    x = unicodedata.normalize("NFD", str(x or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9 ]", " ", x).split()


def _consulta(sparql, tentativas=3):
    """Consulta ao Wikidata com nova tentativa (o serviço responde 502/503 de vez em quando)."""
    import jogadores as J  # helpers do Wikidata (identificador, cabeçalhos) já usados pelas fotos
    J.P = J.P or P
    for n in range(tentativas):
        try:
            r = J._wjson(SPARQL + urllib.parse.urlencode({"query": sparql}))
            time.sleep(1)  # a Wikimedia pede ritmo baixo
            return r.get("results", {}).get("bindings", [])
        except Exception:
            if n == tentativas - 1:
                raise
            time.sleep(5 * (n + 1))


def _qid(uri):
    return str(uri or "").rsplit("/", 1)[-1]


def _ano(v):
    v = str((v or {}).get("value") or "")
    return int(v[:4]) if v[:4].isdigit() else None


def candidatos(q_clube):
    """Pessoas que o Wikidata liga ao clube (em qualquer época), com nomes e ano de nascimento."""
    sp = ("SELECT ?p ?pLabel ?nasc (GROUP_CONCAT(DISTINCT ?alt; separator='|') AS ?alts) WHERE { ?p wdt:P54 wd:%s; wdt:P106 wd:Q937857. "
          "OPTIONAL { ?p wdt:P569 ?nasc } OPTIONAL { ?p skos:altLabel ?alt FILTER(LANG(?alt) IN ('pt','en','es')) } "
          "SERVICE wikibase:label { bd:serviceParam wikibase:language 'pt,en,es'. } } GROUP BY ?p ?pLabel ?nasc" % q_clube)
    out = []
    for b in _consulta(sp):
        nomes = [b.get("pLabel", {}).get("value", "")] + [a for a in (b.get("alts", {}).get("value") or "").split("|") if a]
        out.append({"q": _qid(b["p"]["value"]), "nomes": [" ".join(_norm(n)) for n in nomes if n], "ano": _ano(b.get("nasc"))})
    return out


def casar(cand, elenco, ano_atual=None):
    """{id ESPN: item do Wikidata} só quando há um único candidato com o nome e a idade certos."""
    ano_atual = ano_atual or int(time.strftime("%Y"))
    achados = {}
    for _num, nome, _pos, idade, aid in elenco:
        alvo = " ".join(_norm(nome))
        if not aid or not alvo:
            continue

        def mesma_idade(c):
            return bool(idade and c["ano"] and abs((ano_atual - c["ano"]) - idade) <= 1)

        # com a idade do jogador conhecida, o candidato precisa ter nascimento conhecido e compatível (sem data não vale)
        exato = {c["q"] for c in cand if alvo in c["nomes"] and (mesma_idade(c) if idade else True)}
        exato_idade = {c["q"] for c in cand if alvo in c["nomes"] and mesma_idade(c)}
        palavras = set(alvo.split())
        contido = {c["q"] for c in cand if mesma_idade(c) and any(palavras <= set(n.split()) for n in c["nomes"])}
        if len(exato_idade) == 1:  # nome e idade: o mais seguro ("Fábio" de 46 anos, entre vários Fábios do clube)
            achados[aid] = exato_idade.pop()
        elif len(exato) == 1:
            achados[aid] = exato.pop()
        elif not exato and len(contido) == 1:
            achados[aid] = contido.pop()
    return achados


def por_nome(faltam, ano_atual=None):
    """Quem o Wikidata ainda não liga ao clube atual (contratação recente): nome exato + jogador de futebol + idade.
    faltam = [(nome, idade, id ESPN)]. Só aceita quando há uma única pessoa com aquele nome e aquela idade."""
    ano_atual = ano_atual or int(time.strftime("%Y"))
    achados = {}
    for i in range(0, len(faltam), 40):
        lote = faltam[i:i + 40]
        vals = " ".join(f'"{n}"@pt "{n}"@en' for n in {x[0].replace(chr(34), "") for x in lote})
        sp = ("SELECT ?n ?p ?nasc WHERE { VALUES ?n { %s } { ?p rdfs:label ?n } UNION { ?p skos:altLabel ?n } "
              "?p wdt:P106 wd:Q937857; wdt:P569 ?nasc. }" % vals)
        try:
            linhas = _consulta(sp)
        except Exception as ex:
            P.log("carreiras (nome)", ex)
            continue
        pessoas = {}
        for b in linhas:
            pessoas.setdefault(b["n"]["value"], set()).add((_qid(b["p"]["value"]), _ano(b.get("nasc"))))
        for nome, idade, aid in lote:
            ok = {q for q, ano in pessoas.get(nome.replace(chr(34), ""), set()) if ano and abs((ano_atual - ano) - idade) <= 1}
            if len(ok) == 1:
                achados[aid] = ok.pop()
    return achados


def _logo_commons(uri):
    if not uri:
        return None
    arquivo = urllib.parse.unquote(str(uri).rsplit("/", 1)[-1]).replace(" ", "_")
    import escudos as ESC
    return ESC.thumb(arquivo, 120)


def espn_por_nome(nome, busca_cache):
    """Id do time na ESPN pela busca pública de times, só se o nome bater (palavras da ESPN dentro do nome do clube)."""
    chave = " ".join(_norm(nome))
    if chave in busca_cache:
        return busca_cache[chave]
    if busca_cache.get("_feitas", 0) >= BUSCAS_POR_RODADA:
        return None  # o resto fica para a próxima rodada
    busca_cache["_feitas"] = busca_cache.get("_feitas", 0) + 1
    termo = re.sub(r"\s+", " ", GENERICO.sub(" ", nome)).strip() or nome
    achado = None
    try:
        d = P.get_json("https://site.web.api.espn.com/apis/common/v3/search?" + urllib.parse.urlencode({"query": termo, "limit": 8, "type": "team"}))
        alvo = set(_norm(nome)) | set(_norm(termo))
        for it in d.get("items") or []:
            nm = it.get("displayName") or ""
            if it.get("sport") != "soccer" or not str(it.get("id") or "").isdigit() or re.search(r"women|feminin|femenin", nm, re.I):
                continue
            pal = set(_norm(GENERICO.sub(" ", nm))) or set(_norm(nm))
            if pal and len(pal & alvo) / len(pal) >= 0.6:
                achado = str(it["id"])
                break
    except Exception as ex:
        P.log("carreiras (busca ESPN)", nome, ex)
        return None  # erro de rede: tenta de novo noutra rodada
    busca_cache[chave] = achado
    time.sleep(0.3)
    return achado


def carreiras(qids, site_por_qid, busca_cache=None):
    """{item do jogador: [clubes em ordem]} para uma lista de itens do Wikidata."""
    out = {}
    for i in range(0, len(qids), 40):
        lote = qids[i:i + 40]
        sp = ("SELECT ?p ?st ?club ?clubLabel ?en ?ini ?fim ?espn ?logo WHERE { VALUES ?p { %s } ?p p:P54 ?st. ?st ps:P54 ?club. "
              "FILTER NOT EXISTS { ?st wikibase:rank wikibase:DeprecatedRank } FILTER NOT EXISTS { ?club wdt:P31 wd:Q6979593 } "
              "OPTIONAL { ?st pq:P580 ?ini } OPTIONAL { ?st pq:P582 ?fim } OPTIONAL { ?club wdt:P13590 ?espn } OPTIONAL { ?club wdt:P154 ?logo } "
              "OPTIONAL { ?club rdfs:label ?en FILTER(LANG(?en) = 'en') } "
              "SERVICE wikibase:label { bd:serviceParam wikibase:language 'pt,en,es'. } }" % " ".join(f"wd:{q}" for q in lote))
        linhas = _consulta(sp)  # falhou mesmo depois das tentativas: o clube inteiro fica para a próxima rodada
        por_st = {}
        for b in linhas:
            st = b["st"]["value"]
            if st in por_st:
                continue  # o mesmo vínculo repete quando o clube tem mais de um id/logotipo
            nome = P.clean_text(b.get("clubLabel", {}).get("value", ""), 50)
            q = _qid(b["club"]["value"])
            if not nome or re.fullmatch(r"Q\d+", nome) or FORA.search(nome):
                continue
            espn = str(b.get("espn", {}).get("value") or "")
            site = site_por_qid.get(q)
            if not site and not espn.isdigit() and busca_cache is not None:
                espn = espn_por_nome(b.get("en", {}).get("value") or nome, busca_cache) or ""

            logo = None if site else (f"https://a.espncdn.com/i/teamlogos/soccer/500/{espn}.png" if espn.isdigit() else _logo_commons(b.get("logo", {}).get("value")))
            por_st[st] = (_qid(b["p"]["value"]), {"c": nome, "q": q, "i": _ano(b.get("ini")), "f": _ano(b.get("fim")), "l": logo, "s": site})
        for p, x in por_st.values():
            out.setdefault(p, []).append(x)
    return {p: ordena(v) for p, v in out.items()}


def ordena(lista):
    """Em ordem de entrada; vínculos sem data nenhuma saem; idas e voltas seguidas ao mesmo clube viram um só trecho."""
    com_data = [x for x in lista if x["i"] or x["f"]]
    com_data.sort(key=lambda x: (x["i"] or x["f"], x["f"] or 9999))
    for a, b in zip(com_data, com_data[1:]):
        if a["f"] is None and a["q"] != b["q"] and b["i"]:
            a["f"] = b["i"]  # vínculo sem data de saída termina quando começa o seguinte
    final = []
    for x in com_data:
        if final and final[-1]["q"] == x["q"]:
            a = final[-1]
            a["i"] = min(v for v in (a["i"], x["i"]) if v) if (a["i"] or x["i"]) else None
            a["f"] = None if (a["f"] is None or x["f"] is None) else max(a["f"], x["f"])
        else:
            final.append(dict(x))
    return final


def _ler_cache():
    try:
        return json.loads(CACHE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


POR_RODADA = 150  # pesquisas de jogador por rodada do robô (a primeira carga completa é feita fora do robô)
VALIDADE = 30 * 86400  # cada carreira é pesquisada de novo a cada 30 dias (ou quando o jogador muda de clube)


def _site_do_clube(titulo, nome, nomes_site):
    import carreiras_wiki as W
    for cid, oficial in nomes_site.items():
        if W.clube_bate(titulo, oficial) or W.clube_bate(nome, oficial):
            return cid
    return None


def _logo_da_espn(titulo, nome, espn):
    """Escudo exato pela lista de times da ESPN do próprio jogador (o nome do clube tem que bater)."""
    import carreiras_wiki as W
    alvo = W.distintivas(titulo) | W.distintivas(nome)
    for _i, _f, nm, logo in espn:
        pal = W.distintivas(nm)
        if logo and pal and len(pal & alvo) / len(pal) >= 0.6:
            return logo
    return None


def junta(lista):
    """Passagens seguidas pelo mesmo clube viram um trecho só (Corinthians 2014 + 2015–2026 = 2014–2026)."""
    out = []
    for x in lista:
        if out and out[-1]["q"] == x["q"]:
            a = out[-1]
            a["i"] = min(v for v in (a["i"], x["i"]) if v) if (a["i"] or x["i"]) else None
            a["f"] = None if (a["f"] is None or x["f"] is None) else max(a["f"], x["f"])
            a["e"] = a.get("e") and x.get("e")
        else:
            out.append(dict(x))
    return out


def _escudo_fora(titulo, nm, espn, busca, reserva=None):
    """Escudo de um clube que não está no site: ESPN do atleta > busca na ESPN > o da fonte."""
    logo = _logo_da_espn(titulo, nm, espn)
    if not logo and busca is not None:
        e = espn_por_nome(titulo, busca)
        logo = f"https://a.espncdn.com/i/teamlogos/soccer/500/{e}.png" if e else None
    return logo or reserva


def fecha(lista, cid, nome_atual):
    """O clube atual fecha a linha (contratação recente que a fonte ainda não tem; ou volta de empréstimo).
    Vale com 2+ trechos, ou com 1 só se for o clube atual com ano de início (profissional de um clube só).
    Sem isso (só o clube atual, sem data), é jogador da base: fica sem linha do tempo."""
    lista = junta(lista)
    if lista and lista[-1]["s"] != cid:
        lista.append({"c": nome_atual, "q": cid, "i": None, "f": None, "l": None, "s": cid, "e": 0})
    elif lista and lista[-1]["s"] == cid:
        lista[-1]["f"] = None  # o trecho atual continua aberto
    if len(lista) >= 2 or (len(lista) == 1 and lista[0]["s"] == cid and lista[0]["i"]):
        return lista
    return []


def monta_jogador(aid, nome, idade, cid, nomes_site, qid=None, wikidata=None, busca=None, ogol=None):
    """Carreira de um jogador: Wikipédia (pt/en) > ogol > Wikidata > ESPN; escudos do site, da ESPN, do ogol ou desenhados.
    ogol = {nome: (slug, id)} do elenco do clube no ogol (carreiras_ogol.elenco).
    Vale a primeira fonte com 2+ clubes; se nenhuma tiver, a primeira com a passagem pelo clube atual (um clube só).
    Devolve (lista, fonte); lista vazia = jogador da base (nenhuma fonte o mostra jogando como profissional)."""
    import carreiras_wiki as W
    W.P = W.P or P
    espn = W.pela_espn(aid)
    candidatas = []  # (fonte, lista já fechada), na ordem de preferência

    def pela_wiki():
        wiki = W.pela_wikipedia(nome, idade, nomes_site[cid], W.titulo_do_wikidata(qid) if qid else None)
        if not wiki and qid:  # o item do Wikidata não tem artigo: tenta a busca
            wiki = W.pela_wikipedia(nome, idade, nomes_site[cid])
        if not wiki:
            return None
        lista = []
        for i, f, titulo, nm, emp in wiki["clubes"]:
            site = _site_do_clube(titulo, nm, nomes_site)
            logo = None if site else _escudo_fora(titulo, nm, espn, busca)
            lista.append({"c": P.clean_text(nm, 50), "q": site or " ".join(sorted(W.distintivas(titulo))) or titulo, "i": i, "f": f, "l": logo, "s": site, "e": 1 if emp else 0})
        return wiki["fonte"], lista

    def pelo_ogol():
        if not ogol:
            return None
        import carreiras_ogol as O
        O.P = O.P or P
        achado = O.acha(nome, ogol)
        if not achado:
            return None
        try:
            og = O.carreira(*achado, nascido=(int(time.strftime("%Y")) - idade) if idade else None)
        except Exception as ex:  # página sem a tabela: segue para as outras fontes (antes perdia o jogador inteiro)
            P.log("carreiras (ogol)", nome, ex)
            return None
        if not og or not O.nome_bate(og[-1][2], nomes_site[cid], W.distintivas):  # a temporada mais recente é no clube do site
            return None
        lista = []
        for i, f, nm, _eq, logo_ogol in og:
            site = _site_do_clube(nm, nm, nomes_site) or (cid if O.nome_bate(nm, nomes_site[cid], W.distintivas) else None)
            logo = None if site else _escudo_fora(nm, nm, espn, busca, logo_ogol)
            lista.append({"c": nm, "q": site or " ".join(sorted(W.distintivas(nm))) or nm, "i": i, "f": f, "l": logo, "s": site, "e": 0})
        return "ogol", lista

    def pelo_wikidata():
        return ("wikidata", [dict(x) for x in wikidata]) if wikidata else None

    def pela_espn():
        lista = []
        for i, f, nm, logo in espn:
            site = _site_do_clube(nm, nm, nomes_site)
            lista.append({"c": nm, "q": site or " ".join(sorted(W.distintivas(nm))) or nm, "i": i, "f": f, "l": None if site else logo, "s": site, "e": 0})
        return ("espn", lista) if lista else None

    for fonte_de in (pela_wiki, pelo_ogol, pelo_wikidata, pela_espn):
        r = fonte_de()
        if not r:
            continue
        lista = fecha(r[1], cid, nomes_site[cid])
        if len(lista) >= 2:
            return lista, r[0]
        if lista:
            candidatas.append((r[0], lista))
    return (candidatas[0][1], candidatas[0][0]) if candidatas else ([], None)


def nao_encolhe(antes, novo):
    """Pesquisa refeita que volta vazia ou com menos clubes, para quem segue no mesmo clube, não troca a carreira que já se
    tinha: fonte fora do ar não apaga passado (19/12/2026: o ogol passou a exigir desafio anti-robô e, conforme as pesquisas
    de 30 dias venciam, 55 jogadores perderam a carreira, e com ela a origem, em um dia)."""
    if antes and antes.get("cid") == novo["cid"] and len(antes.get("lista") or []) > len(novo.get("lista") or []):
        return {**antes, "t": novo["t"]}
    return novo


def mescla_publicados(jog, publicados, agora):
    """Carreiras já publicadas (dados/carreiras/*.json) entram no cache quando o cache não tem lista para o jogador.
    Assim uma carreira encontrada nunca é trocada por "vazio" (em 19/11 o robô, com um cache antigo, apagou 271 delas).
    publicados = {clube: {aid: lista}}. Devolve quantas entraram."""
    n = 0
    for cid, d in publicados.items():
        for aid, lista in (d or {}).items():
            atual = jog.get(str(aid))
            if lista and (not atual or not atual.get("lista") or (atual.get("cid") == cid and len(atual["lista"]) < len(lista))):
                jog[str(aid)] = {"cid": cid, "t": (atual or {}).get("t", agora), "fonte": (atual or {}).get("fonte") or "arquivo", "lista": lista}
                n += 1
    return n


def _ler_json(caminho, padrao=None):
    try:
        return json.loads(Path(caminho).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return padrao


def anos_coerentes(lista, ano=None):
    """Nenhum ano no futuro: uma fonte que dá o fim do contrato (2028) como ano de chegada faria o jogador "chegar"
    daqui a dois anos. Chegada no futuro vira a saída do clube anterior (ou fica sem ano); saída no futuro, aberta."""
    ano = ano or int(time.strftime("%Y"))
    out = []
    for k, x in enumerate(lista or []):
        x = dict(x)
        if isinstance(x.get("i"), int) and x["i"] > ano:
            ant = out[-1].get("f") if out else None
            x["i"] = ant if isinstance(ant, int) and ant <= ano else None
        if isinstance(x.get("f"), int) and x["f"] > ano + 1:
            x["f"] = None
        out.append(x)
    return out


def melhor_com_tm(lista, tm, cid, nome_atual, escudos=None, nomes_site=None):
    return anos_coerentes(_melhor_com_tm(lista, tm, cid, nome_atual, escudos, nomes_site))


def _melhor_com_tm(lista, tm, cid, nome_atual, escudos=None, nomes_site=None):
    """A carreira mais completa: a das transferências do Transfermarkt (com nomes/escudos herdados) quando ela tem clubes
    que `lista` não tem; senão `lista` como está. tm = carreira validada de carreiras_tm.carreiras_tm (ou None)."""
    import carreiras_tm as T
    if not tm or (lista and not T.faltando(lista, tm)):
        return lista
    nova = T.mescla(lista or [], tm, cid, nome_atual, escudos, nomes_site)
    return nova or lista


def preparar_tm(cache, squads, arquivo=None, publicados=None):
    """(carreiras TM por id ESPN, escudos) para a gravação. As transferências ficam em cache["tm"] (baixadas só quando o
    arquivo muda). Sem rede e sem nada guardado: ({}, None), e as carreiras saem como antes."""
    import carreiras_tm as T
    T.P = T.P or P
    try:
        mapa = T.mapa_espn_tm(RAIZ)
        ids = {mapa[str(r[4])] for el in squads.values() for r in el if r[4] and str(r[4]) in mapa}
        linhas = T.transferencias(cache.setdefault("tm", {}), ids, arquivo=arquivo)
        if not linhas:
            return {}, None
        indice = (_ler_json(RAIZ / "server" / "cache" / "valores-tm.json", {}) or {}).get("indice")
        tm = T.carreiras_tm(squads, linhas, mapa, T.elencos_tm(RAIZ), indice=indice)
        listas = [x.get("lista") for x in (cache.get("jogadores") or {}).values()]
        for d in (publicados or {}).values():
            listas += list((d or {}).values())
        times = (_ler_json(RAIZ / "dados" / "mercado" / "global.json", {}) or {}).get("times") or {}
        return tm, T.Escudos(listas, times, cache.get("busca_espn") or {})
    except Exception as ex:
        if P:
            P.log("carreiras (Transfermarkt)", ex)
        return {}, None


def refazer_com_tm(arquivo=None, gravar_arquivos=True):
    """Aplica o Transfermarkt às carreiras já publicadas (dados/carreiras/*.json), sem pesquisar nada de novo nas outras
    fontes. arquivo = transfers.csv.gz local (sem rede). Devolve {clube: {id ESPN: lista}}."""
    import jogadores as J
    squads = (_ler_json(RAIZ / "dados" / "squads.json", {}) or {}).get("SQUADS") or {}
    publicados = {f.stem: _ler_json(f, {}) for f in SAIDA.glob("*.json")}
    cache = _ler_cache()
    tm, escudos = preparar_tm(cache, squads, arquivo, publicados)
    nomes_site = {cid: J.NOME_OFICIAL.get(cid, cid) for cid in squads}
    out = {}
    for cid, elenco in squads.items():
        pub = publicados.get(cid) or {}
        saida = {}
        for r in elenco:
            aid = str(r[4] or "")
            if not aid:
                continue
            lista = melhor_com_tm(pub.get(aid) or [], tm.get(aid), cid, nomes_site[cid], escudos, nomes_site)
            if lista:
                saida[aid] = lista
        out[cid] = saida
        if gravar_arquivos:
            SAIDA.mkdir(parents=True, exist_ok=True)
            (SAIDA / f"{cid}.json").write_text(json.dumps(EL.carreiras(saida), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return out


def gravar(forcar=False, limite=POR_RODADA, refazer_vazios=False):
    """Atualiza dados/carreiras/*.json, jogador por jogador (limite de pesquisas por rodada; None = todos)."""
    import jogadores as J
    J.P = J.P or P
    squads = (json.loads((RAIZ / "dados" / "squads.json").read_text(encoding="utf-8")) or {}).get("SQUADS") or {}
    cache = {} if forcar else _ler_cache()
    agora = time.time()
    if cache.get("v") != VERSAO:
        cache = {"busca_espn": cache.get("busca_espn") or {}, "clubes_wd": {}, "jogadores": {}}
        if not forcar and SAIDA.exists():
            # primeira vez com esta versão (ou robô sem cache): parte dos arquivos publicados, que valem por 30 dias
            for f in SAIDA.glob("*.json"):
                try:
                    for aid, lista in json.loads(f.read_text(encoding="utf-8")).items():
                        cache["jogadores"][aid] = {"cid": f.stem, "t": agora, "fonte": "arquivo", "lista": lista}
                except ValueError:
                    continue
    if not forcar and SAIDA.exists():
        publicados = {}
        for f in SAIDA.glob("*.json"):
            try:
                publicados[f.stem] = json.loads(f.read_text(encoding="utf-8"))
            except ValueError:
                continue
        mescla_publicados(cache.setdefault("jogadores", {}), publicados, agora)
    busca = dict(cache.get("busca_espn") or {})
    busca["_feitas"] = 0
    jog = cache.setdefault("jogadores", {})
    wd = cache.setdefault("clubes_wd", {})
    nomes_site = {cid: J.NOME_OFICIAL.get(cid, cid) for cid in P.CLUBS}
    site_por_qid = {}
    for cid in P.CLUBS:
        try:
            q = J.qid_clube(cid)
            if q:
                site_por_qid[q] = cid
        except Exception as ex:
            P.log("carreiras (clube)", cid, ex)
    feitas = 0
    for cid, elenco in squads.items():
        pendentes = [r for r in elenco if r[4] and (forcar or not jog.get(str(r[4])) or jog[str(r[4])].get("cid") != cid or jog[str(r[4])].get("t", 0) < agora - VALIDADE
                                                    or (refazer_vazios and not jog[str(r[4])].get("lista")))]
        if not pendentes or (limite is not None and feitas >= limite):
            continue
        # Wikidata do clube (uma consulta por clube): dá o item de cada jogador (link do artigo) e a carreira de reserva
        ids = sorted(str(r[4]) for r in elenco if r[4])
        if wd.get(cid, {}).get("ids") != ids or wd.get(cid, {}).get("t", 0) < agora - VALIDADE:
            q = next((k for k, v in site_por_qid.items() if v == cid), None)
            try:
                achados = casar(candidatos(q), elenco) if q else {}
                faltam = [(r[1], r[3], str(r[4])) for r in elenco if r[4] and str(r[4]) not in achados and r[3] and len(r[1]) > 3]
                achados.update(por_nome(faltam))
                car = carreiras(sorted(set(achados.values())), site_por_qid, busca)
                wd[cid] = {"ids": ids, "t": agora, "qids": achados, "listas": {a: car.get(qq, []) for a, qq in achados.items()}}
            except Exception as ex:
                P.log("carreiras (Wikidata)", cid, ex)
                wd.setdefault(cid, {"ids": [], "t": 0, "qids": {}, "listas": {}})
        import carreiras_ogol as O
        O.P = O.P or P
        try:
            ogol = O.elenco(cid)
        except Exception as ex:
            P.log("carreiras (ogol)", cid, ex)
            ogol = {}
        for num, nome, pos, idade, aid in pendentes:
            if limite is not None and feitas >= limite:
                break
            aid = str(aid)
            try:
                lista, fonte = monta_jogador(aid, nome, idade, cid, nomes_site, wd[cid]["qids"].get(aid), wd[cid]["listas"].get(aid), busca, ogol)
            except Exception as ex:
                P.log("carreiras (jogador)", nome, ex)
                continue
            jog[aid] = nao_encolhe(jog.get(aid), {"cid": cid, "t": agora, "fonte": fonte, "lista": lista})
            feitas += 1
        # progresso gravado a cada clube: se a pesquisa for interrompida, a próxima continua daqui (não recomeça do zero)
        CACHE.parent.mkdir(parents=True, exist_ok=True)
        CACHE.write_text(json.dumps({**cache, "v": VERSAO, "busca_espn": {k: v for k, v in busca.items() if k != "_feitas"}}, ensure_ascii=False), encoding="utf-8")
        print(f"carreiras: {cid} pronto ({feitas} jogadores pesquisados nesta rodada)", flush=True)
    busca.pop("_feitas", None)
    cache.update(v=VERSAO, busca_espn=busca)
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    CACHE.write_text(json.dumps(cache, ensure_ascii=False), encoding="utf-8")
    SAIDA.mkdir(parents=True, exist_ok=True)
    # Transfermarkt (transferências): completa as carreiras que as outras fontes deixaram com clubes faltando
    publicados = {f.stem: _ler_json(f, {}) for f in SAIDA.glob("*.json")}
    tm, escudos = preparar_tm(cache, squads, publicados=publicados)
    if tm:
        CACHE.write_text(json.dumps(cache, ensure_ascii=False), encoding="utf-8")  # guarda as transferências baixadas
    total = 0
    for cid, elenco in squads.items():
        saida = {}
        for r in elenco:
            x = jog.get(str(r[4]))
            lista = x["lista"] if x and x.get("cid") == cid and x.get("lista") else []  # já validada em fecha() (2+ trechos ou um clube só com data)
            lista = melhor_com_tm(lista, tm.get(str(r[4])), cid, nomes_site.get(cid, cid), escudos, nomes_site)
            if lista:
                saida[str(r[4])] = lista
        (SAIDA / f"{cid}.json").write_text(json.dumps(EL.carreiras(saida), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        total += len(saida)
    return total


if __name__ == "__main__":
    # python -X utf8 server/carreiras.py --tm [transfers.csv.gz]: refaz dados/carreiras/*.json com o Transfermarkt, sem rede
    import sys
    if "--tm" in sys.argv:
        k = sys.argv.index("--tm")
        arq = sys.argv[k + 1] if len(sys.argv) > k + 1 else None
        res = refazer_com_tm(arq)
        print("carreiras refeitas com o Transfermarkt:", sum(len(v) for v in res.values()), "jogadores")
