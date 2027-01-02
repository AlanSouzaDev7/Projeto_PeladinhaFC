# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 70b51f16dc · Entre Linhas
"""PLACAR — outras competições: Libertadores, Sul-Americana, Copa do Brasil e estaduais.

Para cada competição, da temporada atual:
- fases com datas (calendário da ESPN) e a fase em que o torneio está;
- todos os jogos (placar, pênaltis, local, fase, grupo), com os gols (autor e minuto) e os cartões de cada jogo;
- tabelas dos grupos (ESPN; sem elas, calculadas dos jogos);
- chaveamento do mata-mata (ida e volta somadas, pênaltis);
- artilharia, números de cada clube (gols, sofridos, cartões) e uma classificação geral de todos os jogos;
- manchetes da competição (Google Notícias: só título, veículo, data e link).
Fonte dos jogos: placar do dia da ESPN (um dia por consulta). Dias que já passaram ficam guardados para sempre;
os próximos dias são relidos de 12 em 12 h e os de hoje/ontem a cada execução.
Saída: js/competicoes/<id>.js (baixado só na página da competição).
"""
import json
import os
import re
import time
import calendar as cal
from concurrent.futures import ThreadPoolExecutor

P = None  # módulo placar_api, ligado em placar_api.py

COMPETICOES = {
    "libertadores": {"lg": "conmebol.libertadores", "nome": "Libertadores", "tipo": "copa"},
    "sul-americana": {"lg": "conmebol.sudamericana", "nome": "Sul-Americana", "tipo": "copa"},
    "copa-do-brasil": {"lg": "bra.copa_do_brazil", "nome": "Copa do Brasil", "tipo": "mata"},
    "paulistao": {"lg": "bra.camp.paulista", "nome": "Paulistão", "tipo": "estadual", "uf": "SP"},
    "carioca": {"lg": "bra.camp.carioca", "nome": "Carioca", "tipo": "estadual", "uf": "RJ"},
    "mineiro": {"lg": "bra.camp.mineiro", "nome": "Mineiro", "tipo": "estadual", "uf": "MG"},
    "gauchao": {"lg": "bra.camp.gaucho", "nome": "Gauchão", "tipo": "estadual", "uf": "RS"},
    # Brasileirão Séries B, C e D (a Série A tem o site principal). B: ESPN, com placar ao vivo; C e D: a ESPN não tem
    # 2026, então classificação, participantes e artilharia vêm da Wikipédia e os jogos da API-Football (se houver chave)
    "serie-b": {"lg": "bra.2", "nome": "Série B", "tipo": "liga",
                # desde 2026: 1º e 2º sobem direto, 3º ao 6º disputam as outras duas vagas em playoffs (regulamento da CBF)
                "zonas": [[1, 2, "acesso", "Acesso à Série A"], [3, 6, "pre", "Playoffs do acesso"], [17, 20, "queda", "Rebaixamento à Série C"]]},
    "serie-c": {"lg": "bra.3", "nome": "Série C", "tipo": "liga", "wiki": "Campeonato Brasileiro de Futebol de {ano} - Série C", "af": 75,
                "zonas": [[1, 8, "acesso", "2ª fase (briga pelo acesso)"], [19, 20, "queda", "Rebaixamento à Série D"]]},
    "serie-d": {"lg": "bra.4", "nome": "Série D", "tipo": "liga", "wiki": "Campeonato Brasileiro de Futebol de {ano} - Série D", "af": 76,
                "zonas": [[1, 4, "acesso", "Mata-mata (2ª fase)"]]},
}
# zonas que mudam com o número de clubes: a Série C passa de 20 para 24 em 2027 (CBF, 09/10/2026), ainda com 2 rebaixados
ZONAS_ANO = {("serie-c", "2027"): [[1, 8, "acesso", "2ª fase (briga pelo acesso)"], [23, 24, "queda", "Rebaixamento à Série D"]]}


def zonas_de(cid, ano):
    return ZONAS_ANO.get((cid, str(ano))) or COMPETICOES[cid].get("zonas")


SERIES = ("serie-b", "serie-c", "serie-d")
SB = "https://site.api.espn.com/apis/site/v2/sports/soccer"
ST = "https://site.web.api.espn.com/apis/v2/sports/soccer"

# fases: nome da ESPN -> nome em português e se é mata-mata
FASES = [
    (r"first[- ]stage|first[- ]round|1st", "1ª fase"), (r"second[- ]stage|second[- ]round", "2ª fase"), (r"third[- ]stage|third[- ]round", "3ª fase"),
    (r"fourth[- ]round", "4ª fase"), (r"fifth[- ]round", "5ª fase"), (r"knockout[- ]round[- ]playoffs|playoff", "Playoffs"),
    (r"round[- ]of[- ]16|rd of 16", "Oitavas de final"), (r"quarter", "Quartas de final"), (r"semi", "Semifinal"), (r"^finals?$|^final$", "Final"),
    (r"group|league[- ]phase|taca[- ]guanabara$|^first[- ]phase", "Fase de grupos"), (r"relegation", "Rebaixamento"),
]
FASE_ESPECIAL = {"league-phase": "Primeira fase", "regular-season": "Primeira fase", "relegation-stage": "Grupo do rebaixamento"}
# nomes próprios de taças e troféus dos estaduais (o que vem antes de "---" no nome da fase da ESPN)
TACAS = {"taca-guanabara": "Taça Guanabara", "taca-rio": "Taça Rio", "trofeu-inconfidencia": "Troféu Inconfidência", "farroupilha": "Taça Farroupilha",
         "interior": "Troféu do Interior", "trofeu-do-interior": "Troféu do Interior"}
MATA = re.compile(r"stage$|round|playoff|16|quarter|semi|final", re.I)


def fase_pt(slug_ou_rotulo):
    s = str(slug_ou_rotulo or "").strip().lower()
    if re.match(r"^\d{4}-brasileiro-serie-[a-d]$", s):
        return "Pontos corridos"
    if s in FASE_ESPECIAL:
        return FASE_ESPECIAL[s]
    if s in TACAS:
        return TACAS[s]
    if "---" in s:  # "taca-rio---final" -> "Taça Rio · final"
        a, b = s.split("---", 1)
        return f"{TACAS.get(a, a.replace('-', ' ').capitalize())} · {fase_pt(b).lower()}"
    for rx, pt in FASES:
        if re.search(rx, s):
            return pt
    return s.replace("-", " ").strip().capitalize() or "Fase"


def eh_mata(slug):
    s = str(slug or "").lower()
    return bool(MATA.search(s)) and not re.search(r"group|league|relegation|taca-guanabara$", s)


def _cache(nome):
    return os.path.join(P.HERE, "cache", nome)


def _ler(nome):
    try:
        return json.load(open(_cache(nome), encoding="utf-8"))
    except Exception as ex:
        P.silencioso("competicoes:87", ex)
        return {}


def _gravar(nome, d):
    os.makedirs(os.path.dirname(_cache(nome)), exist_ok=True)
    tmp = _cache(nome) + ".tmp"
    json.dump(d, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, _cache(nome))


def _brt(iso):
    t = cal.timegm(time.strptime(iso[:16], "%Y-%m-%dT%H:%M")) - 3 * 3600
    return time.strftime("%Y-%m-%d", time.gmtime(t)), time.strftime("%H:%M", time.gmtime(t))


# ---------------------------------------------------------------------------
# Jogos de um dia (placar do dia da ESPN)
# ---------------------------------------------------------------------------
def _num(v):
    try:
        return int(float(v))
    except (TypeError, ValueError) as ex:
        P.silencioso("competicoes:109", ex)
        return None


def jogo(ev, lg):
    c = ev["competitions"][0]
    lados = {x.get("homeAway"): x for x in c.get("competitors", [])}
    st = (c.get("status") or {}).get("type") or {}
    estado = P.estado_jogo(st)  # adiado não é encerrado

    def time_(x):
        t = x.get("team") or {}
        tid = str(t.get("id") or "")
        sc = x.get("score")
        gols = _num(sc.get("value") if isinstance(sc, dict) else sc)
        pen = _num(sc.get("shootoutScore")) if isinstance(sc, dict) else _num(x.get("shootoutScore"))
        return {"id": tid, "clube": P.BY_ESPN.get(tid), "nome": P.clean_text(t.get("displayName") or t.get("name") or "", 40),
                "abrev": P.clean_text(t.get("abbreviation") or "", 6), "logo": ((t.get("logo") or "") if str(t.get("logo") or "").startswith("https://a.espncdn.com/") else None),
                "gols": gols if estado in ("in", "post") else None, "pen": pen, "venceu": bool(x.get("winner"))}
    data, hora = _brt(ev["date"])
    slug = (ev.get("season") or {}).get("slug") or ""
    grupo = c.get("group")
    grupo = (grupo.get("name") or grupo.get("shortName")) if isinstance(grupo, dict) else grupo
    det = []
    for x in c.get("details", []) or []:
        tipo = ((x.get("type") or {}).get("text") or "").lower()
        a = (x.get("athletesInvolved") or [{}])[0]
        base = {"min": P.clean_text((x.get("clock") or {}).get("displayValue") or "", 10), "nome": P.clean_text(a.get("displayName") or "", 40),
                "atleta": str(a.get("id") or ""), "time": str((x.get("team") or {}).get("id") or "")}
        if x.get("scoringPlay") or "goal" in tipo:
            det.append({**base, "t": "gol", "contra": bool(x.get("ownGoal")) or "own" in tipo, "pen": bool(x.get("penaltyKick")) or "penalty" in tipo})
        elif "red card" in tipo:
            det.append({**base, "t": "vermelho"})
        elif "yellow card" in tipo:
            # a ESPN às vezes repete o mesmo amarelo (mesmo jogador, 1-2 min depois): conta uma vez só
            if any(d["t"] == "amarelo" and d["atleta"] and d["atleta"] == base["atleta"] and abs(_minuto(d["min"]) - _minuto(base["min"])) <= 2 for d in det):
                continue
            det.append({**base, "t": "amarelo"})
    if (lados.get("home") or {}).get("team") is None or (lados.get("away") or {}).get("team") is None:
        return None
    # jogos com adversário "a definir" (TBD) ainda não têm clubes: ficam de fora até a ESPN preencher
    if any(re.match(r"^TBD( |$)", str((lados[k].get("team") or {}).get("displayName") or "")) for k in ("home", "away")):
        return None
    return {"id": ev["id"], "lg": lg, "data": data, "hora": hora if c.get("timeValid", True) is not False else None, "estado": estado,
            "relogio": P.clock_label(c.get("status") or {}) if estado == "in" else None,
            "fase": slug, "faseNome": fase_pt(slug), "mata": eh_mata(slug), "grupo": P.clean_text(grupo or "", 30) or None,
            "local": P.clean_text((c.get("venue") or {}).get("fullName") or "", 60) or None,
            "cidade": P.clean_text(((c.get("venue") or {}).get("address") or {}).get("city") or "", 40) or None,
            "casa": time_(lados["home"]), "fora": time_(lados["away"]), "lances": det}


def dias_competicao(lg, sb0):
    """Dias em que pode haver jogo: datas do calendário (estaduais) ou todos os dias das janelas de cada fase (copas)."""
    calend = ((sb0.get("leagues") or [{}])[0]).get("calendar") or []
    fases, dias = [], set()
    if calend and isinstance(calend[0], dict):
        for f in calend[0].get("entries", []):
            ini, fim = f.get("startDate", "")[:10], f.get("endDate", "")[:10]
            if not ini or not fim:
                continue
            fases.append({"rotulo": fase_pt(f.get("label")), "detalhe": P.clean_text(f.get("detail") or "", 30), "ini": ini, "fim": fim, "valor": f.get("value")})
            t = cal.timegm(time.strptime(ini, "%Y-%m-%d"))
            while time.strftime("%Y-%m-%d", time.gmtime(t)) <= fim:
                dias.add(time.strftime("%Y%m%d", time.gmtime(t)))
                t += 86400
    else:
        for c in calend:
            if isinstance(c, str):
                dias.add(c[:10].replace("-", ""))
    return sorted(dias), fases


def jogos_temporada(cid, lg):
    """Todos os jogos da temporada (com cache por dia)."""
    sb0 = P.get_json(f"{SB}/{lg}/scoreboard")
    dias, fases = dias_competicao(lg, sb0)
    cache = _ler(f"comp-{cid}.json")
    if cache.get("ano") != time.strftime("%Y"):
        cache = {"ano": time.strftime("%Y"), "dias": {}}
    hoje = time.strftime("%Y%m%d", time.gmtime(time.time() - 3 * 3600))
    ontem = time.strftime("%Y%m%d", time.gmtime(time.time() - 27 * 3600))
    agora = time.time()

    def precisa(d):
        c = cache["dias"].get(d)
        if not c:
            return True
        if d in (hoje, ontem):
            return True
        if d > hoje:  # dias futuros: relidos de 12 em 12 h (jogos marcados, horário definido)
            return agora - c.get("t", 0) > 12 * 3600
        return c.get("t", 0) < cal.timegm(time.strptime(d, "%Y%m%d")) + 2 * 86400  # lido antes do jogo terminar de vez

    falta = [d for d in dias if precisa(d)]

    def ler(d):
        try:
            sb = P.get_json(f"{SB}/{lg}/scoreboard?dates={d}")
            return d, [j for j in (jogo(e, lg) for e in sb.get("events", [])) if j]
        except Exception as ex:
            P.log("competição", cid, d, ex)
            return d, None
    with ThreadPoolExecutor(max_workers=8) as ex:
        for d, js in ex.map(ler, falta):
            if js is not None:
                cache["dias"][d] = {"t": agora, "jogos": js}
    _gravar(f"comp-{cid}.json", cache)
    vistos = {}
    for d in sorted(cache["dias"]):
        for j in cache["dias"][d]["jogos"]:
            vistos[j["id"]] = j
    jogos = sorted(vistos.values(), key=lambda j: (j["data"], j["hora"] or "99:99"))
    P.log(f"competição {cid}: {len(falta)} dias lidos, {len(jogos)} jogos")
    return jogos, fases


# ---------------------------------------------------------------------------
# Tabelas, chave, artilharia, números
# ---------------------------------------------------------------------------
def tabelas(lg, jogos):
    """Grupos: da ESPN; sem eles, calculados dos jogos de grupo."""
    out = []
    try:
        d = P.get_json(f"{ST}/{lg}/standings")
        for g in d.get("children") or []:
            linhas = []
            for e in (g.get("standings") or {}).get("entries", []):
                t = e.get("team") or {}
                s = {x.get("name"): x.get("value") for x in e.get("stats", [])}
                tid = str(t.get("id") or "")
                logo = ((t.get("logos") or [{}])[0]).get("href") or ""
                linhas.append({"id": tid, "clube": P.BY_ESPN.get(tid), "nome": P.clean_text(t.get("displayName") or "", 40), "abrev": P.clean_text(t.get("abbreviation") or "", 6),
                               "logo": logo if logo.startswith("https://a.espncdn.com/") else None, "pos": _num(s.get("rank")), "p": _num(s.get("points")) or 0,
                               "j": _num(s.get("gamesPlayed")) or 0, "v": _num(s.get("wins")) or 0, "e": _num(s.get("ties")) or 0, "d": _num(s.get("losses")) or 0,
                               "gp": _num(s.get("pointsFor")) or 0, "gc": _num(s.get("pointsAgainst")) or 0})
            linhas.sort(key=lambda r: (r["pos"] or 99))
            nome = P.clean_text(g.get("name") or "", 40).replace("Group", "Grupo").replace("League Phase", "Primeira fase").replace("Relegation", "Rebaixamento")
            if linhas:
                out.append({"nome": nome, "linhas": linhas})
    except Exception as ex:
        P.log("tabelas", lg, ex)
    if out:
        return out
    grupos = {}
    for j in jogos:
        if j["mata"] or not j["grupo"] and j["fase"] not in ("league-phase",):
            continue
        grupos.setdefault(j["grupo"] or "Primeira fase", []).append(j)
    for nome, js in grupos.items():
        out.append({"nome": nome.replace("Group", "Grupo"), "linhas": classificar(js)})
    return out


def _linha(t):
    return {"id": t["id"], "clube": t["clube"], "nome": t["nome"], "abrev": t["abrev"], "logo": t["logo"], "p": 0, "j": 0, "v": 0, "e": 0, "d": 0, "gp": 0, "gc": 0, "ca": 0, "cv": 0}


def classificar(jogos):
    """Tabela pelos jogos encerrados (3 pontos por vitória): pontos, vitórias, saldo, gols pró."""
    T = {}
    for j in jogos:
        for t in (j["casa"], j["fora"]):
            T.setdefault(t["id"], _linha(t))
        if j["estado"] != "post" or j["casa"]["gols"] is None:
            continue
        for me, op in ((j["casa"], j["fora"]), (j["fora"], j["casa"])):
            r = T[me["id"]]
            r["j"] += 1; r["gp"] += me["gols"]; r["gc"] += op["gols"]
            if me["gols"] > op["gols"]:
                r["v"] += 1; r["p"] += 3
            elif me["gols"] == op["gols"]:
                r["e"] += 1; r["p"] += 1
            else:
                r["d"] += 1
        for l in j["lances"]:
            if l["t"] in ("amarelo", "vermelho") and l["time"] in T:
                T[l["time"]]["ca" if l["t"] == "amarelo" else "cv"] += 1
    linhas = sorted(T.values(), key=lambda r: (-r["p"], -r["v"], -(r["gp"] - r["gc"]), -r["gp"], r["nome"]))
    for i, r in enumerate(linhas):
        r["pos"] = i + 1
    return linhas


def chave(jogos, fases):
    """Mata-mata: confrontos de cada fase (ida e volta somadas), quem avançou e por quê."""
    out = []
    ordem = {f["rotulo"]: i for i, f in enumerate(fases)}
    por_fase = {}
    for j in jogos:
        if j["mata"]:
            por_fase.setdefault(j["faseNome"], []).append(j)
    for fase, js in sorted(por_fase.items(), key=lambda x: (ordem.get(x[0], 99), x[1][0]["data"])):
        conf = {}
        for j in js:
            k = tuple(sorted((j["casa"]["id"], j["fora"]["id"])))
            conf.setdefault(k, []).append(j)
        lista = []
        for k, legs in conf.items():
            legs.sort(key=lambda j: j["data"])
            a, b = legs[0]["casa"], legs[0]["fora"]
            ga = gb = 0
            fim = all(l["estado"] == "post" for l in legs)
            for l in legs:
                if l["casa"]["gols"] is None:
                    continue
                if l["casa"]["id"] == a["id"]:
                    ga += l["casa"]["gols"]; gb += l["fora"]["gols"]
                else:
                    ga += l["fora"]["gols"]; gb += l["casa"]["gols"]
            pen = None
            ult = legs[-1]
            if ult["casa"]["pen"] is not None and ult["fora"]["pen"] is not None:
                pen = [ult["casa"]["pen"], ult["fora"]["pen"]] if ult["casa"]["id"] == a["id"] else [ult["fora"]["pen"], ult["casa"]["pen"]]
            venc = None
            if fim and legs[-1]["casa"]["gols"] is not None:
                if ga != gb:
                    venc = a["id"] if ga > gb else b["id"]
                elif pen:
                    venc = a["id"] if pen[0] > pen[1] else b["id"]
                else:
                    venc = next((t["id"] for t in (ult["casa"], ult["fora"]) if t["venceu"]), None)
            pick = lambda t: {k2: t[k2] for k2 in ("id", "clube", "nome", "abrev", "logo")}
            lista.append({"a": pick(a), "b": pick(b), "ga": ga if any(l["casa"]["gols"] is not None for l in legs) else None, "gb": gb if any(l["casa"]["gols"] is not None for l in legs) else None,
                          "pen": pen, "vencedor": venc, "jogos": [l["id"] for l in legs], "pernas": len(legs), "data": legs[0]["data"]})
        lista.sort(key=lambda c: c["data"])
        out.append({"fase": fase, "confrontos": lista})
    return out


def acerta_lances(j):
    """Deixa os lances iguais ao placar (vale também para o que já estava no cache):
    - cobrança da disputa de pênaltis não é gol do jogo: fica na lista, marcada com "disputa", e não conta na artilharia;
    - a ESPN repete gols e cartões em alguns jogos (Série B, 21/03/2026), com até 2 minutos de diferença: fica um só."""
    lances, repetiu = [], False
    if j["estado"] != "post" or not j.get("lances"):
        return j
    for l in j["lances"]:
        l.pop("disputa", None)
    gols = [l for l in j["lances"] if l["t"] == "gol"]
    a_mais = len(gols) - (j["casa"]["gols"] or 0) - (j["fora"]["gols"] or 0)
    if a_mais > 0 and (j["casa"].get("pen") is not None or j["fora"].get("pen") is not None):
        for l in [g for g in gols if g.get("pen") and _minuto(g["min"]) > 90][-a_mais:]:
            l["disputa"] = True
            a_mais -= 1
    for l in j["lances"]:
        igual = bool(l["atleta"]) and any(x["t"] == l["t"] and x["atleta"] == l["atleta"] and abs(_minuto(x["min"]) - _minuto(l["min"])) <= 2 for x in lances)
        if igual and not l.get("disputa") and (l["t"] != "gol" or a_mais > 0):
            a_mais -= l["t"] == "gol"
            repetiu = True
            continue
        lances.append(l)
    if repetiu:
        j["lances"] = lances
    return j


def artilharia(jogos):
    A = {}
    for j in jogos:
        tid = {j["casa"]["id"]: j["casa"], j["fora"]["id"]: j["fora"]}
        for l in j["lances"]:
            if l["t"] != "gol" or l.get("contra") or l.get("disputa") or not l["nome"]:
                continue
            t = tid.get(l["time"]) or {}
            k = l["atleta"] or l["nome"]
            q = A.setdefault(k, {"atleta": l["atleta"], "nome": l["nome"], "time": l["time"], "clube": t.get("clube"), "timeNome": t.get("nome"), "logo": t.get("logo"), "gols": 0, "pen": 0, "jogos": set()})
            q["gols"] += 1; q["pen"] += 1 if l.get("pen") else 0; q["jogos"].add(j["id"])
    out = sorted(A.values(), key=lambda q: (-q["gols"], q["pen"], q["nome"]))[:30]
    for q in out:
        q["jogos"] = len(q["jogos"])
    return out


def noticias(nome):
    try:
        itens = P.news_query(f'"{nome}" futebol')
    except Exception as ex:
        P.log("notícias da competição", nome, ex)
        return []
    out, vistos = [], set()
    for x in itens:
        t = x.get("title") or ""
        if t in vistos or time.time() - (x.get("ts") or 0) > 4 * 86400:
            continue
        vistos.add(t)
        out.append({k: x.get(k) for k in ("title", "link", "source", "ts")})
        if len(out) >= 10:
            break
    return out


def fase_atual(fases, jogos):
    hoje = time.strftime("%Y-%m-%d", time.gmtime(time.time() - 3 * 3600))
    for f in fases:
        if f["ini"] <= hoje <= f["fim"]:
            return f["rotulo"]
    prox = [j for j in jogos if j["estado"] != "post"]
    if prox:
        return prox[0]["faseNome"]
    return jogos[-1]["faseNome"] if jogos else None


def _minuto(m):
    """'45'+2' -> 47; texto sem número -> -99 (nunca casa com outro)."""
    n = [int(x) for x in re.findall(r"\d+", str(m or ""))]
    return sum(n[:2]) if n else -99


def nome_grupo(n):
    n = str(n or "")
    if re.search(r"relegation|rebaixamento", n, re.I):
        return "Grupo do rebaixamento"
    if re.search(r"campeonato|league phase|^\d{4}\b", n, re.I) or n.strip() in ("Grupo", "Group"):
        return "Primeira fase"
    return n.replace("Group", "Grupo")


def rodadas(jogos):
    """Rodada de cada jogo de pontos corridos: o n-ésimo jogo de cada clube (adiados entram na rodada de origem pela ordem).
    Turno e returno têm 2 x (clubes - 1) rodadas; jogo além disso, ou um 3º jogo entre os mesmos dois clubes, é do
    mata-mata de acesso que a ESPN põe na mesma fase (Série B 2026: os confrontos de 22/11 e 27-28/11) e sai da tabela."""
    clubes = {t for j in jogos for t in (j["casa"]["id"], j["fora"]["id"])}
    limite = 2 * (len(clubes) - 1) if len(clubes) > 2 else None
    cont, pares = {}, {}
    for j in sorted(jogos, key=lambda j: (j["data"], j["hora"] or "99:99")):
        a, b = j["casa"]["id"], j["fora"]["id"]
        par = frozenset((a, b))
        r = max(cont.get(a, 0), cont.get(b, 0)) + 1
        if limite and (r > limite or pares.get(par, 0) >= 2):
            j.update({"rodada": None, "mata": True, "faseNome": "Mata-mata de acesso", "fase": "playoff"})
            continue
        pares[par] = pares.get(par, 0) + 1
        cont[a] = cont.get(a, 0) + 1; cont[b] = cont.get(b, 0) + 1
        j["rodada"] = r


def af_jogos(cid, liga):
    """Jogos da temporada pela API-Football (Séries C e D). Só com API_FOOTBALL_KEY; o plano gratuito não cobre 2026."""
    if not os.environ.get("API_FOOTBALL_KEY", "").strip():
        return []
    cache = _ler(f"af-{cid}.json")
    agora = time.time()
    hoje = time.strftime("%Y-%m-%d", time.gmtime(agora - 3 * 3600))
    vivo = any(j["data"] == hoje and j["estado"] != "post" for j in cache.get("jogos", []))
    if cache.get("t", 0) > agora - (300 if vivo else 3 * 3600):
        return cache.get("jogos", [])
    try:
        d = P.af_get(f"/fixtures?league={liga}&season={time.strftime('%Y')}")
    except Exception as ex:
        P.log("API-Football", cid, ex)
        return cache.get("jogos", [])
    out = []
    for fx in (d or {}).get("response", []):
        f, tm, g, sc = fx.get("fixture") or {}, fx.get("teams") or {}, fx.get("goals") or {}, fx.get("score") or {}
        est = P.AF_ESTADO.get(((f.get("status") or {}).get("short") or ""), "pre")
        if est is None:
            continue
        data, hora = _brt(f.get("date") or "")
        rodada = str((fx.get("league") or {}).get("round") or "")
        def lado(t, gols, pen, venceu):
            nome = P.clean_text(t.get("name") or "", 40)
            logo = t.get("logo") or ""
            return {"id": f"af{t.get('id')}", "clube": None, "nome": nome, "abrev": nome[:3].upper(), "logo": logo if logo.startswith("https://media.api-sports.io/") else None,
                    "gols": gols if est != "pre" else None, "pen": pen, "venceu": bool(venceu)}
        pen = sc.get("penalty") or {}
        fase = "Pontos corridos" if re.search(r"regular season", rodada, re.I) else P.clean_text(rodada, 30)
        m = re.search(r"(\d+)$", rodada)
        out.append({"id": f"af{f.get('id')}", "lg": c_lg(cid), "data": data, "hora": hora, "estado": est,
                    "relogio": f"{(f.get('status') or {}).get('elapsed')}'" if est == "in" else None,
                    "fase": fase, "faseNome": fase_pt(fase) if fase != "Pontos corridos" else fase, "mata": False, "grupo": None,
                    "local": P.clean_text((f.get("venue") or {}).get("name") or "", 60) or None, "cidade": P.clean_text((f.get("venue") or {}).get("city") or "", 40) or None,
                    "casa": lado(tm.get("home") or {}, g.get("home"), pen.get("home"), (tm.get("home") or {}).get("winner")),
                    "fora": lado(tm.get("away") or {}, g.get("away"), pen.get("away"), (tm.get("away") or {}).get("winner")),
                    "lances": [], "rodadaAF": int(m.group(1)) if m and fase == "Pontos corridos" else None})
    out.sort(key=lambda j: (j["data"], j["hora"] or "99:99"))
    _gravar(f"af-{cid}.json", {"t": agora, "jogos": out})
    return out


def c_lg(cid):
    return COMPETICOES[cid]["lg"]


def montar_wiki(cid):
    """Séries C e D: participantes, classificação de cada fase e artilharia da Wikipédia; jogos da API-Football (com chave)."""
    c = COMPETICOES[cid]
    ano = time.strftime("%Y")
    W = P.WIKI
    try:
        w = W.serie(c["wiki"].format(ano=ano))
        _gravar(f"wiki-{cid}.json", w)
    except Exception as ex:
        P.log("Wikipédia", cid, ex)
        w = _ler(f"wiki-{cid}.json") or {"participantes": [], "grupos": [], "artilharia": [], "fonte": None}
    uf = {x["nome"]: x["uf"] for x in w.get("participantes", [])}
    art = {x["nome"]: x.get("artigo") for x in w.get("participantes", [])}
    def tid(nome):
        return "w-" + P.norm_txt(nome).replace(" ", "-")
    grupos = []
    for g in w.get("grupos", []):
        linhas = [{"id": tid(r["nome"]), "clube": None, "nome": r["nome"], "abrev": r["nome"][:3].upper(), "logo": None, "artigo": r.get("artigo") or art.get(r["nome"]),
                   "uf": uf.get(r["nome"]), "pos": r["pos"], "p": r["p"], "j": r["j"], "v": r["v"], "e": r["e"], "d": r["d"], "gp": r["gp"], "gc": r["gc"],
                   "ca": 0, "cv": 0, "nota": r.get("nota") or ""} for r in g["linhas"]]
        grupos.append({"nome": nome_grupo(g["nome"]) if g["nome"].startswith("Grupo") else g["nome"], "linhas": linhas})
    participantes = [{"id": tid(x["nome"]), "clube": None, "nome": x["nome"], "abrev": x["nome"][:3].upper(), "logo": None, "artigo": x.get("artigo"),
                      "uf": x.get("uf"), "cidade": x.get("cidade")} for x in w.get("participantes", [])]
    jogos = af_jogos(cid, c["af"]) if c.get("af") else []
    if jogos:
        rodadas([j for j in jogos if j["faseNome"] == "Pontos corridos"])
    # 1ª fase = o grupo com mais clubes (Série C: os 20; Série D: os 16 grupos de 6, todos da 1ª fase)
    if cid == "serie-c" and grupos:
        grupos[0]["nome"] = "1ª fase"
        for g in grupos[1:]:
            g["nome"] = f"2ª fase · {g['nome']}"
    geral = sorted([dict(r) for g in grupos for r in g["linhas"] if (cid != "serie-c" or g is grupos[0])],
                   key=lambda r: (-r["p"], -r["v"], -(r["gp"] - r["gc"]), -r["gp"], r["nome"]))
    for i, r in enumerate(geral):
        r["pos"] = i + 1
    artilheiros = [{"atleta": "", "nome": a["nome"], "time": tid(a["time"]), "clube": None, "timeNome": a["time"], "logo": None, "gols": a["gols"], "pen": 0, "jogos": None}
                   for a in w.get("artilharia", [])][:30]
    fases = [{"rotulo": g["nome"], "ini": "", "fim": "", "detalhe": "", "jogos": 0, "mata": False, "idaVolta": False} for g in grupos if not g["nome"].startswith("Grupo A") or g["nome"] == "Grupo A1"]
    if cid == "serie-d":
        fases = [{"rotulo": "1ª fase (16 grupos)", "ini": "", "fim": "", "detalhe": "", "jogos": 0, "mata": False, "idaVolta": False},
                 {"rotulo": "Mata-mata", "ini": "", "fim": "", "detalhe": "", "jogos": 0, "mata": True, "idaVolta": True}]
    fonte = w.get("fonte") or {}
    fim = CONFIRMADOS.get((cid, ano))
    campeao = {"id": tid(fim["campeao"]), "clube": None, "nome": fim["campeao"], "logo": None, "fonte": fim["fonte"], "url": fim["url"], "data": fim["data"], "detalhe": fim["detalhe"]} if fim else None
    return {"id": cid, "nome": c["nome"], "tipo": c["tipo"], "uf": None, "lg": c["lg"], "temporada": ano, "updated": time.strftime("%d/%m/%Y às %H:%M"),
            "fases": fases, "faseAtual": "Encerrado" if fim else (fases[-1]["rotulo"] if fases else None), "encerrado": bool(fim), "campeao": campeao, "jogos": jogos, "grupos": grupos,
            "chave": chave(jogos, fases) if jogos else [], "geral": geral, "artilharia": artilheiros, "participantes": participantes, "zonas": zonas_de(cid, ano),
            "noticias": noticias(f"Brasileirão {c['nome']}"), "aoVivo": bool(jogos),
            "fonte": "Wikipédia (classificação, participantes e artilharia; CC BY-SA 4.0)" + (" · API-Football (jogos)" if jogos else ""),
            "fonteUrl": fonte.get("url")}


def escudos(d):
    """Escudo de quem a ESPN não tem (Wikidata/Commons), igual em todas as listas da competição."""
    E = getattr(P, "ESC", None)
    if not E:
        return
    todos = []
    for j in d.get("jogos", []):
        todos += [j["casa"], j["fora"]]
    for g in d.get("grupos", []):
        todos += g["linhas"]
    todos += d.get("geral", []) + d.get("participantes", [])
    for ch in d.get("chave", []):
        for x in ch["confrontos"]:
            todos += [x["a"], x["b"]]
    unicos = {}
    for t in todos:
        if not t.get("logo") and t.get("nome"):
            u = unicos.setdefault(t["nome"], {"nome": t["nome"], "artigo": t.get("artigo"), "uf": t.get("uf") or d.get("uf"), "logo": None})
            u["artigo"] = u["artigo"] or t.get("artigo")
    if not unicos:
        return
    try:
        E.completar(list(unicos.values()))
    except Exception as ex:
        P.log("escudos", d["id"], ex)
        return
    for t in todos:
        u = unicos.get(t.get("nome"))
        if u and not t.get("logo"):
            if u.get("logo"):
                t["logo"] = u["logo"]
            if u.get("cores"):
                t["cores"] = u["cores"]
    for a in d.get("artilharia", []):
        if not a.get("logo"):
            u = unicos.get(a.get("timeNome"))
            if u and u.get("logo"):
                a["logo"] = u["logo"]


def montar(cid):
    d = montar_wiki(cid) if COMPETICOES[cid].get("wiki") and not jogos_espn(cid) else montar_espn(cid)
    escudos(d)
    return d


def jogos_espn(cid):
    """A ESPN tem jogos desta competição na temporada? (Séries C e D de 2026: não)"""
    cache = _ler(f"comp-{cid}.json")
    if cache.get("ano") == time.strftime("%Y") and any(x.get("jogos") for x in cache.get("dias", {}).values()):
        return True
    try:
        sb = P.get_json(f"{SB}/{COMPETICOES[cid]['lg']}/scoreboard")
        L = (sb.get("leagues") or [{}])[0]
        return str((L.get("season") or {}).get("year")) == time.strftime("%Y") and bool(L.get("calendar"))
    except Exception:
        return False


# resultados finais confirmados pelo ge para as competições sem placar da ESPN (Séries C e D vêm da Wikipédia, que só
# traz classificação e artilharia): encerram a competição e dão o campeão, com a fonte. Valem só para o ano indicado.
SECUNDARIA = re.compile(r"^(taca-rio|trofeu|taca-farroupilha|taca-fpf|taca-independencia|copa-paulista|recopa)", re.I)
CONFIRMADOS = {
    ("serie-c", "2026"): {"campeao": "Maringá", "data": "2026-10-24", "detalhe": "venceu a Ferroviária por 2 a 1 na final",
                          "fonte": "ge", "url": "https://ge.globo.com/pr/futebol/brasileirao-serie-c/noticia/2026/10/24/maringa-conquista-o-titulo-da-serie-c-pela-primeira-vez-veja-todos-os-campeoes.ghtml"},
    ("serie-d", "2026"): {"campeao": "Uberlândia", "data": "2026-09-13", "detalhe": "campeão da Série D",
                          "fonte": "ge", "url": "https://ge.globo.com/mg/triangulo-mineiro/futebol/brasileirao-serie-d/noticia/2026/09/13/minas-gerais-iguala-ceara-e-se-torna-estado-com-mais-titulos-da-serie-d-veja-todos-os-campeoes.ghtml"},
}


def montar_espn(cid):
    c = COMPETICOES[cid]
    jogos, fases = jogos_temporada(cid, c["lg"])
    # só a temporada do ano: no fim do ano a ESPN já publica o calendário e os jogos da edição seguinte (estaduais de
    # janeiro); misturados, o "Carioca 2026" aparecia na Taça Guanabara de 2027 e nunca como encerrado
    ano = time.strftime("%Y")
    jogos = [j for j in jogos if str(j.get("data", ""))[:4] == ano]
    fases = [f for f in fases if str(f.get("ini", ""))[:4] in ("", ano)]
    jogos = [j for j in jogos if not any(re.match(r"^TBD( |$)", j[k]["nome"] or "") for k in ("casa", "fora"))]
    for j in jogos:  # o nome da fase é traduzido aqui (o cache guarda o jogo como veio)
        j["faseNome"] = fase_pt(j["fase"])
        acerta_lances(j)
        if j.get("grupo"):
            j["grupo"] = nome_grupo(j["grupo"])
    if not fases:  # estaduais: fases tiradas dos próprios jogos, na ordem em que aconteceram
        vistos = {}
        for j in jogos:
            f = vistos.setdefault(j["faseNome"], {"rotulo": j["faseNome"], "ini": j["data"], "fim": j["data"], "detalhe": ""})
            f["fim"] = max(f["fim"], j["data"])
        fases = list(vistos.values())
    # mata-mata pelos próprios jogos: numa fase eliminatória cada clube joga no máximo 2 vezes (ida e volta)
    por_fase = {}
    for j in jogos:
        por_fase.setdefault(j["fase"], []).append(j)
    for slug, js in por_fase.items():
        cont = {}
        for j in js:
            for t in (j["casa"]["id"], j["fora"]["id"]):
                cont[t] = cont.get(t, 0) + 1
        mata = max(cont.values()) <= 2 and not re.search(r"group|league|regular|relegation", slug or "")
        for j in js:
            j["mata"] = mata
    for f in fases:  # quantos jogos e se é ida e volta (para o "como funciona")
        js = [j for j in jogos if j["faseNome"] == f["rotulo"]]
        f["jogos"] = len(js)
        if js:  # datas de verdade: do primeiro ao último jogo da fase (a janela da ESPN começa em 1º de janeiro)
            f["ini"], f["fim"] = js[0]["data"], js[-1]["data"]
        pares = {}
        for j in js:
            k = tuple(sorted((j["casa"]["id"], j["fora"]["id"])))
            pares[k] = pares.get(k, 0) + 1
        f["idaVolta"] = bool(pares) and max(pares.values()) >= 2 and any(j["mata"] for j in js)
        f["mata"] = any(j["mata"] for j in js) if js else bool(MATA.search(f["rotulo"]))
    grupos = tabelas(c["lg"], jogos)
    for g in grupos:
        g["nome"] = nome_grupo(g["nome"])
    ch = chave(jogos, fases)
    hoje = time.strftime("%Y-%m-%d", time.gmtime(time.time() - 3 * 3600))
    todos_post = bool(jogos) and all(j["estado"] == "post" for j in jogos)
    encerrado = todos_post and jogos[-1]["data"] < hoje
    campeao = None
    # campeão só pela fase chamada exatamente "Final" (os estaduais têm finais de taças e troféus secundários)
    final = next((c for c in reversed(ch) if c["fase"] == "Final" and c["confrontos"]), None)
    if not final:
        # sem uma fase chamada "Final" (ESPN: "Taça Guanabara - Final" no Carioca, "playoffs - final" no Mineiro): vale a
        # ÚLTIMA final disputada; as finais de troféus secundários (Taça Rio, Troféu Inconfidência) vêm antes da decisão
        # troféus secundários (Taça Rio, Troféu Inconfidência, Taça Farroupilha...) nunca coroam o campeão
        finais = [j for j in jogos if re.search(r"(^|[-\s])finals?$", str(j.get("fase") or "")) and not re.search(r"semi", str(j.get("fase") or ""))
                  and not SECUNDARIA.search(str(j.get("fase") or ""))]
        if finais:
            final = next((c for c in reversed(ch) if c["fase"] == finais[-1]["faseNome"] and c["confrontos"]), None)
    # final decidida HOJE (Copa do Brasil 2026: final em 06/12): se o último jogo da competição é a própria decisão e ela
    # já tem vencedor, o campeão aparece na hora — sem esperar a virada do dia exigida para as ligas
    if todos_post and not encerrado and final and c["tipo"] != "liga":
        fin = final["confrontos"][-1]
        encerrado = bool(fin.get("vencedor")) and jogos[-1]["id"] in fin["jogos"]
    if encerrado and final:
        fin = final["confrontos"][-1]
        v = fin.get("vencedor")
        campeao = next(({k: t[k] for k in ("id", "clube", "nome", "logo")} for t in (fin["a"], fin["b"]) if t["id"] == v), None)
    geral = classificar(jogos)
    if c["tipo"] == "liga" and encerrado and geral:  # pontos corridos: campeão é o 1º colocado no fim
        campeao = {k: geral[0].get(k) for k in ("id", "clube", "nome", "logo")}
    if c["tipo"] == "liga":
        rodadas([j for j in jogos if j["faseNome"] == "Pontos corridos"])
        for j in jogos:
            j["mata"] = False
        for f in fases:
            f["mata"] = False
        for g in grupos:
            g["nome"] = "Classificação"
        ch = []
    return {"id": cid, "nome": c["nome"], "tipo": c["tipo"], "uf": c.get("uf"), "lg": c["lg"], "temporada": time.strftime("%Y"), "zonas": zonas_de(cid, ano), "aoVivo": True,
            "updated": time.strftime("%d/%m/%Y às %H:%M"), "fases": fases, "faseAtual": "Encerrado" if encerrado else fase_atual(fases, jogos),
            "encerrado": encerrado, "campeao": campeao, "jogos": jogos, "grupos": grupos, "chave": ch, "geral": geral, "artilharia": artilharia(jogos),
            "noticias": noticias({"libertadores": "Libertadores", "sul-americana": "Sul-Americana", "copa-do-brasil": "Copa do Brasil", "serie-b": "Brasileirão Série B"}.get(cid, c["nome"])),
            "fonte": "ESPN (jogos, tabelas, gols e cartões) · Google Notícias (manchetes)"}


ANTES_DE_COMECAR = 15  # dias: só então a edição nova substitui a anterior no site


def fica_a_anterior(nova, publicada, hoje=None):
    """Em janeiro o ano muda, mas a Série B só começa em março e a Libertadores em fevereiro: até 15 dias antes do 1º jogo
    vale a edição que terminou, e não uma página vazia. publicada = dados/competicoes/<id>.json de agora."""
    if not publicada.get("jogos") and not publicada.get("grupos"):
        return False
    if int(str(publicada.get("temporada") or 0)) >= int(str(nova.get("temporada") or 0)):
        return False
    if any(j["estado"] in ("in", "post") for j in nova.get("jogos") or []):
        return False
    hoje = hoje or time.strftime("%Y-%m-%d", time.gmtime(time.time() - 3 * 3600))
    limite = time.strftime("%Y-%m-%d", time.gmtime(cal.timegm(time.strptime(hoje, "%Y-%m-%d")) + ANTES_DE_COMECAR * 86400))
    datas = [j["data"] for j in nova.get("jogos") or [] if j.get("data")]
    return not datas or min(datas) > limite


def _publicada(cid):
    try:
        with open(os.path.join(P.ROOT, "dados", "competicoes", f"{cid}.json"), encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def atualizar():
    out = {}
    for cid in COMPETICOES:
        try:
            out[cid] = montar(cid)
            pub = _publicada(cid)
            if fica_a_anterior(out[cid], pub):
                out[cid] = pub
        except Exception as ex:
            P.log("competição", cid, ex)
    return out


def gravar_js(dados):
    pasta = os.path.join(P.ROOT, "js", "competicoes")
    os.makedirs(pasta, exist_ok=True)
    import escudos_locais as EL
    for cid, d in dados.items():
        EL.competicao(d)  # escudos do próprio site no lugar dos externos e de quem não tinha
        txt = (f"/* Entre Linhas · autor: Alan Evangelista De Souza Martins · A.E.S.M — {d['nome']} {d['temporada']}: fases, jogos, tabelas, chave, artilharia e manchetes. Fonte: ESPN e Google Notícias. "
               f"Gerado por: python server/placar_api.py --snapshot */\nwindow.COMPETICOES = window.COMPETICOES || {{}};\n"
               f"window.COMPETICOES[{json.dumps(cid)}] = " + json.dumps(P.clean_deep(d), ensure_ascii=False, separators=(",", ":")) + ";\n")
        open(os.path.join(pasta, f"{cid}.js"), "w", encoding="utf-8", newline="\n").write(txt)
    P.log("competições gravadas em js/competicoes/")
