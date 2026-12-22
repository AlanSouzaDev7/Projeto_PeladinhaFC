# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura bcde9b32e5 · Entre Linhas
"""Entre Linhas — as ligas de fora do Brasil, com as mesmas peças do Brasileirão.

Para cada liga de LIGAS grava em dados/ligas/ (o site lê pela API /dados/ligas/<nome>, banco D1):
  <id>.json             temporada, jogos (placar, gols, cartões), rodadas, classificação com as vagas, artilharia, manchetes
  escalacoes-<id>.json  o time do último jogo de cada clube (súmula), para a Escalação e o Bora pro jogo
  elencos-<id>.json     elenco de cada clube (número, posição, idade, país)
Fica separado de dados/competicoes/ de propósito: histórico de jogos, títulos e conferência com o ge são do futebol brasileiro.

Fonte: ESPN. O calendário vem por MÊS (uma consulta traz o mês inteiro); meses encerrados ficam guardados, os próximos são
relidos de 12 em 12 h e os dias com jogo a cada rodada. O minuto a minuto não passa por aqui: o navegador lê direto da ESPN.
A temporada pode atravessar o ano (2026/27): vale a janela que a própria ESPN informa, e não o ano do calendário.
"""
import calendar as cal
import json
import os
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor

import competicoes as COMP
import escalacoes_comp as EC

P = None  # módulo placar_api, ligado em placar_api.py

# ids iguais aos de js/ligas.js (tests/ligas_mundo_casos.py confere). fases: a liga tem mais de uma fase no ano.
# fixas: vagas que a tabela da ESPN não marca
LIGAS = {
    "premier-league": {"lg": "eng.1", "nome": "Premier League"},
    "championship": {"lg": "eng.2", "nome": "Championship", "busca": "Championship inglesa"},
    "laliga": {"lg": "esp.1", "nome": "LaLiga"},
    "laliga-2": {"lg": "esp.2", "nome": "LaLiga 2", "busca": "segunda divisão espanhola"},
    "serie-a-italia": {"lg": "ita.1", "nome": "Serie A", "busca": "Campeonato Italiano"},
    "serie-b-italia": {"lg": "ita.2", "nome": "Serie B", "busca": "Serie B italiana"},
    "bundesliga": {"lg": "ger.1", "nome": "Bundesliga"},
    "bundesliga-2": {"lg": "ger.2", "nome": "2. Bundesliga", "busca": "segunda divisão alemã"},
    "ligue-1": {"lg": "fra.1", "nome": "Ligue 1"},
    "ligue-2": {"lg": "fra.2", "nome": "Ligue 2"},
    "liga-portugal": {"lg": "por.1", "nome": "Liga Portugal", "busca": "Campeonato Português"},
    "saudi-pro-league": {"lg": "ksa.1", "nome": "Saudi Pro League", "busca": "Campeonato Saudita", "fixas": [[16, 18, "queda", "Rebaixamento"]]},
    "mls": {"lg": "usa.1", "nome": "MLS", "fases": True, "final": r"mls-cup$"},
    "usl-championship": {"lg": "usa.usl.1", "nome": "USL Championship", "fases": True, "final": r"^(\d{4}-)?finals?$"},
    "liga-argentina": {"lg": "arg.1", "nome": "Liga Profesional", "busca": "Campeonato Argentino", "fases": True, "fixas": [[1, 8, "lib", "Oitavas de final"]], "final": r"clausura---finals?$"},
    "primera-nacional": {"lg": "arg.2", "nome": "Primera Nacional", "busca": "segunda divisão argentina", "fases": True, "final": r"championship-final$"},
}
SB, ST = COMP.SB, COMP.ST
# nome usado pela imprensa brasileira; quem não está aqui fica como a ESPN escreve
NOMES = {
    "AFC Bournemouth": "Bournemouth", "Brighton & Hove Albion": "Brighton", "Tottenham Hotspur": "Tottenham", "Wolverhampton Wanderers": "Wolverhampton",
    "West Ham United": "West Ham", "Newcastle United": "Newcastle", "West Bromwich Albion": "West Bromwich", "Leeds United": "Leeds",
    "Athletic Club": "Athletic Bilbao", "Atlético Madrid": "Atlético de Madrid", "Celta Vigo": "Celta de Vigo", "Deportivo": "Deportivo La Coruña", "Real Betis": "Betis", "Racing Santander": "Racing de Santander",
    "CD Sabadell": "Sabadell", "RC Celta Fortuna": "Celta Fortuna", "Real Sociedad II": "Real Sociedad B", "Sporting Gijón": "Sporting de Gijón",
    "AC Milan": "Milan", "AS Roma": "Roma", "Internazionale": "Inter de Milão", "Sudtirol": "Südtirol", "US Avellino": "Avellino",
    "1. FC Union Berlin": "Union Berlin", "Bayern Munich": "Bayern de Munique", "FC Augsburg": "Augsburg", "FC Cologne": "Colônia", "Hamburg SV": "Hamburgo", "SC Freiburg": "Freiburg",
    "SC Paderborn 07": "Paderborn", "SV Elversberg": "Elversberg", "TSG Hoffenheim": "Hoffenheim", "VfB Stuttgart": "Stuttgart", "1. FC Heidenheim 1846": "Heidenheim", "1. FC Magdeburg": "Magdeburg",
    "1. FC Nürnberg": "Nuremberg", "Hertha Berlin": "Hertha Berlim", "SV Darmstadt 98": "Darmstadt", "SpVgg Greuther Fürth": "Greuther Fürth", "TSV Eintracht Braunschweig": "Eintracht Braunschweig",
    "VfL Bochum": "Bochum", "VfL Osnabruck": "Osnabrück", "VfL Wolfsburg": "Wolfsburg", "Karlsruher SC": "Karlsruher",
    "AJ Auxerre": "Auxerre", "AS Monaco": "Monaco", "Le Havre AC": "Le Havre", "Marseille": "Olympique de Marselha", "Paris Saint-Germain": "PSG", "Stade Rennais": "Rennes", "Strasbourg": "Estrasburgo",
    "AS Nancy Lorraine": "Nancy", "Clermont Foot": "Clermont", "Dijon FCO": "Dijon", "Red Star FC 93": "Red Star", "Rodez Aveyron": "Rodez", "Stade Laval": "Laval", "Stade de Reims": "Reims",
    "C.D. Nacional": "Nacional da Madeira", "Estrela": "Estrela da Amadora", "FC Famalicao": "Famalicão", "FC Porto": "Porto", "Maritimo": "Marítimo", "Sporting CP": "Sporting", "Vitória de Guimaraes": "Vitória de Guimarães",
    "Al Diriyah": "Al-Diriyah", "Al Ahli": "Al-Ahli", "Al Hilal": "Al-Hilal", "Al Ittihad": "Al-Ittihad", "Al Nassr": "Al-Nassr", "Al Ettifaq": "Al-Ettifaq", "Al Faisaly": "Al-Faisaly", "Al Fateh": "Al-Fateh",
    "Al Fayha": "Al-Fayha", "Al Hazem": "Al-Hazem", "Al Khaleej": "Al-Khaleej", "Al Kholood": "Al-Kholood", "Al Qadsiah": "Al-Qadsiah", "Al Riyadh": "Al-Riyadh", "Al Shabab": "Al-Shabab", "Al Taawoun": "Al-Taawoun", "Neom SC": "Neom",
    "Atletico Rafaela": "Atlético de Rafaela", "Central Córdoba (Santiago del Estero)": "Central Córdoba", "Godoy Cruz Antonio Tomba": "Godoy Cruz",
}
PARADA_H = 3          # liga sem jogo hoje: relida de 3 em 3 horas
FUTURO_H = 12         # meses que ainda não acabaram: de 12 em 12 horas (jogo remarcado)
ELENCO_H = 24         # elencos: uma vez por dia
ANTES_DE_COMECAR = 15  # dias antes do 1º jogo em que a temporada nova toma o lugar da anterior

# vagas da tabela: o que a ESPN escreve -> classe (cor) e texto do site. A ordem importa (o mais específico antes)
VAGAS = [
    (r"champions league qual", "pre", "Pré-Champions League"), (r"champions league", "lib", "Champions League"),
    (r"europa league qual", "sul", "Pré-Europa League"), (r"europa league", "sul", "Europa League"),
    (r"conference league", "conf", "Conference League"), (r"relegation.*play", "risco", "Repescagem contra a queda"),
    (r"relegat", "queda", "Rebaixamento"), (r"promotion.*play", "pre", "Playoffs do acesso"), (r"promotion", "acesso", "Acesso direto"),
    (r"wild card", "pre", "Repescagem para os playoffs"), (r"playoff", "lib", "Playoffs"),
]
FASES = {"regular-season": "Temporada regular", "torneo-apertura": "Apertura", "torneo-clausura": "Clausura", "apertura": "Apertura", "clausura": "Clausura",
         "championship-final": "Final pelo acesso", "torneo-reducido": "Reducido"}


def _agora():
    return time.time()


def _hoje(desloca_h=0):
    return time.strftime("%Y-%m-%d", time.gmtime(_agora() - (3 - desloca_h) * 3600))


def vaga(texto):
    """'Relegation playoff' -> ('risco', 'Repescagem contra a queda'); texto desconhecido -> None (sem cor, sem inventar)."""
    for rx, cls, pt in VAGAS:
        if re.search(rx, str(texto or ""), re.I):
            return cls, pt
    return None


def zonas_da_tabela(entradas):
    """[(posição, texto da ESPN)] -> [[de, até, classe, nome]], juntando posições seguidas com a mesma vaga."""
    out = []
    for pos, txt in sorted(entradas):
        v = vaga(txt)
        if not v or not pos:
            continue
        if out and out[-1][1] == pos - 1 and out[-1][3] == v[1]:
            out[-1][1] = pos
        else:
            out.append([pos, pos, v[0], v[1]])
    return out


def _dia(j):
    return cal.timegm(time.strptime(j["data"], "%Y-%m-%d")) // 86400


def _meio(l):
    return sorted(l)[len(l) // 2]


def rodadas(jogos):
    """Número da rodada de cada jogo (a ESPN não informa), por dois caminhos:
    1) a numeração dos jogos: em boa parte das ligas a ESPN cadastra a temporada rodada por rodada, e cada bloco seguido de
       jogos tem todos os clubes uma vez. É a rodada oficial, mesmo com jogo adiado;
    2) sem isso, pela ordem das datas, e acertando depois: trocam-se jogos entre duas rodadas sempre que as datas ficam
       mais juntas, sem nunca deixar um clube duas vezes na mesma rodada."""
    clubes = {t for j in jogos for t in (j["casa"]["id"], j["fora"]["id"])}
    meia = len(clubes) // 2
    if meia and len(jogos) % meia == 0 and all(str(j["id"]).isdigit() for j in jogos):
        porid = sorted(jogos, key=lambda j: int(j["id"]))
        blocos = [porid[i:i + meia] for i in range(0, len(porid), meia)]
        if all(len({t for j in b for t in (j["casa"]["id"], j["fora"]["id"])}) == 2 * meia for b in blocos):
            for n, b in enumerate(sorted(blocos, key=lambda b: _meio([_dia(j) for j in b])), 1):
                for j in b:
                    j["rodada"] = n
            return
    usadas = {}
    for j in sorted(jogos, key=lambda j: (j["data"], j["hora"] or "99:99", str(j["id"]))):
        a, b = usadas.setdefault(j["casa"]["id"], set()), usadas.setdefault(j["fora"]["id"], set())
        r = 1
        while r in a or r in b:
            r += 1
        a.add(r); b.add(r)
        j["rodada"] = r
    _junta_datas(jogos, max(sum(1 for j in jogos if t in (j["casa"]["id"], j["fora"]["id"])) for t in clubes))


def _junta_datas(jogos, total, voltas=12):
    """Troca as rodadas r e s num grupo de jogos ligados pelos clubes: todo clube continua com um jogo em cada uma."""
    dia = {j["id"]: _dia(j) for j in jogos}
    topo = max(j["rodada"] for j in jogos)
    ini, fim = min(dia.values()), max(dia.values())
    for _ in range(voltas):
        por = {r: [j for j in jogos if j["rodada"] == r] for r in range(1, topo + 1)}
        meio = {r: _meio([dia[j["id"]] for j in js]) if js else ini + (fim - ini) * r // topo for r, js in por.items()}
        custo = lambda j, r: abs(dia[j["id"]] - meio[r]) + (10000 if r > total else 0)
        mudou = False
        for r in range(1, topo + 1):
            for s in range(r + 1, topo + 1):
                lig = {}
                js = por[r] + por[s]
                for j in js:
                    for t in (j["casa"]["id"], j["fora"]["id"]):
                        lig.setdefault(t, []).append(j)
                visto = set()
                for j0 in js:
                    if j0["id"] in visto:
                        continue
                    grupo, pilha = [], [j0]
                    visto.add(j0["id"])
                    while pilha:
                        j = pilha.pop()
                        grupo.append(j)
                        for t in (j["casa"]["id"], j["fora"]["id"]):
                            for k in lig[t]:
                                if k["id"] not in visto:
                                    visto.add(k["id"]); pilha.append(k)
                    troca = {j["id"]: s if j["rodada"] == r else r for j in grupo}
                    if sum(custo(j, troca[j["id"]]) for j in grupo) < sum(custo(j, j["rodada"]) for j in grupo):
                        for j in grupo:
                            j["rodada"] = troca[j["id"]]
                        mudou = True
                        por[r], por[s] = [j for j in js if j["rodada"] == r], [j for j in js if j["rodada"] == s]
                        break  # os grupos deste par mudaram: o resto fica para a próxima volta
        if not mudou:
            break
    for j in [j for j in jogos if j["rodada"] > total]:
        _encaixa(j, jogos, total)
    # ordem de data e sem buraco na numeração
    cheias = [r for r in range(1, topo + 1) if any(j["rodada"] == r for j in jogos)]
    nova = {r: i for i, r in enumerate(sorted(cheias, key=lambda r: _meio([dia[j["id"]] for j in jogos if j["rodada"] == r])), 1)}
    for j in jogos:
        j["rodada"] = nova[j["rodada"]]


def _encaixa(jogo, jogos, total):
    """Jogo que sobrou fora das rodadas: abre vaga invertendo duas rodadas na corrente de jogos de um dos dois clubes."""
    A, B = jogo["casa"]["id"], jogo["fora"]["id"]
    tem = {}
    for j in jogos:
        if j is not jogo:
            for t in (j["casa"]["id"], j["fora"]["id"]):
                tem.setdefault(t, {})[j["rodada"]] = j
    livres = lambda t: [r for r in range(1, total + 1) if r not in tem.get(t, {})]
    opcoes = []
    for x in livres(A):
        for y in livres(B):
            if x == y:
                opcoes.append(([], x, y))
                continue
            corrente, t, r, vistos = [], A, y, {A}
            while r in tem.get(t, {}):
                j = tem[t][r]
                corrente.append(j)
                t = j["fora"]["id"] if j["casa"]["id"] == t else j["casa"]["id"]
                vistos.add(t)
                r = x if r == y else y
            if B not in vistos:
                opcoes.append((corrente, x, y))
    if opcoes:
        corrente, x, y = min(opcoes, key=lambda o: len(o[0]))
        for j in corrente:
            j["rodada"] = x if j["rodada"] == y else y
        jogo["rodada"] = y


def nome_fase(slug):
    s = re.sub(r"^\d{4}(-\d{2,4})?-", "", str(slug or "").lower())
    conf = re.match(r"^(eastern|western)-conference-playoffs?---?(.+)$", s)
    if conf:
        etapa = conf.group(2).strip("-")
        pt = {"wild-card": "repescagem", "round-one": "1ª fase"}.get(etapa) or COMP.fase_pt(etapa).lower()
        return f"Playoffs {'Leste' if conf.group(1) == 'eastern' else 'Oeste'} · {pt}"
    if s in FASES:
        return FASES[s]
    if "---" in s:
        a, b = s.split("---", 1)
        base = FASES.get(a) or FASES.get(f"torneo-{a}") or a.replace("-", " ").capitalize()
        return f"{base} · {COMP.fase_pt(b).lower()}"
    if s == "mls-cup":
        return "Final (MLS Cup)"
    return COMP.fase_pt(s)


def numera(jogos, tem_fases):
    """Rodada única e crescente por fase, e o rótulo de cada uma. Liga de uma fase só: '12ª rodada'."""
    if not tem_fases:
        rodadas(jogos)
        return {}
    por = {}
    for j in jogos:
        por.setdefault(j["fase"], []).append(j)
    rotulos, base = {}, 0
    for slug, js in sorted(por.items(), key=lambda x: (x[1][0]["data"], x[0])):
        nome = nome_fase(slug)
        cont = {}
        for j in js:
            for t in (j["casa"]["id"], j["fora"]["id"]):
                cont[t] = cont.get(t, 0) + 1
        pontos = max(cont.values()) > 3  # fase de pontos: cada clube joga muitas vezes; mata-mata: até melhor de 3
        if pontos:
            rodadas(js)
        for j in js:
            j["faseNome"], j["mata"] = nome, not pontos
            j["rodada"] = base + (j["rodada"] if pontos else 1)
            rotulos[str(j["rodada"])] = f"{nome} · {j['rodada'] - base}ª rodada" if pontos else nome
        base = max(j["rodada"] for j in js)
    return rotulos


def _cache(lid):
    return f"comp-liga-{lid}.json"  # "comp-*.json" já é guardado entre as rodadas do robô (dados.yml)


def _meses(ini, fim):
    a, m = int(ini[:4]), int(ini[5:7])
    out = []
    while f"{a:04d}-{m:02d}" <= fim[:7]:
        out.append(f"{a:04d}{m:02d}")
        a, m = (a + 1, 1) if m == 12 else (a, m + 1)
    return out


def _cores(t):
    ok = [f"#{str(t.get(k) or '').lower()}" for k in ("color", "alternateColor") if re.fullmatch(r"[0-9a-fA-F]{6}", str(t.get(k) or ""))]
    return ok or None


def _le_placar(lg, quando, cores):
    sb = P.get_json(f"{SB}/{lg}/scoreboard?dates={quando}&limit=400")
    evs = sb.get("events") or []
    for ev in evs:
        for x in ev["competitions"][0].get("competitors") or []:
            c = _cores(x.get("team") or {})
            if c:
                cores[str(x["team"].get("id"))] = c
    return [j for j in (COMP.jogo(e, lg) for e in evs) if j], len(evs)


def coleta(lid, lg):
    """Jogos da temporada que a ESPN considera a atual. Devolve (jogos, cores, janela)."""
    L = (P.get_json(f"{SB}/{lg}/scoreboard").get("leagues") or [{}])[0]
    dias = sorted({c[:10] for c in L.get("calendar") or [] if isinstance(c, str)})
    for f in (L.get("calendar") or []):  # calendário por fases
        for e in (f.get("entries") or []) if isinstance(f, dict) else []:
            dias += [e.get("startDate", "")[:10], e.get("endDate", "")[:10]]
    dias = sorted(d for d in dias if d)
    if not dias:
        raise ValueError("a ESPN não devolveu o calendário da liga")
    chave = f"{(L.get('season') or {}).get('year')}:{dias[0][:7]}"
    c = COMP._ler(_cache(lid))
    if c.get("chave") != chave:
        c = {"chave": chave, "partes": {}, "cores": {}}
    agora, hoje = _agora(), _hoje()
    lidos = {}

    def ler(q):
        try:
            js, n = _le_placar(lg, q, c["cores"])
            if n >= 100 and len(q) == 6:  # a ESPN corta em 100: mês cheio é lido dia a dia
                js = []
                for d in [x for x in dias if x[:7].replace("-", "") == q]:
                    js += _le_placar(lg, d.replace("-", ""), c["cores"])[0]
            return q, js
        except Exception as ex:
            P.log("liga", lid, q, ex)
            return q, None
    falta = []
    for m in _meses(dias[0], dias[-1]):
        t = (c["partes"].get(m) or {}).get("t", 0)
        fim_mes = cal.timegm((int(m[:4]), int(m[4:]), cal.monthrange(int(m[:4]), int(m[4:]))[1], 0, 0, 0)) + 3 * 86400
        if t < fim_mes and agora - t > FUTURO_H * 3600:
            falta.append(m)
    # hoje e ontem, na data da ESPN (horário de Nova York) e na de Brasília
    for d in {_hoje(), _hoje(-2), _hoje(-24)}:
        if d in dias or any(j["data"] == d and j["estado"] != "post" for p in c["partes"].values() for j in p["jogos"]):
            falta.append(d.replace("-", ""))
    with ThreadPoolExecutor(max_workers=6) as ex:
        for q, js in ex.map(ler, falta):
            if js is not None:
                lidos[q] = js
    for q, js in lidos.items():
        c["partes"][q] = {"t": agora, "jogos": js}
    vistos = {}
    for p in sorted(c["partes"].values(), key=lambda p: p["t"]):  # a leitura mais nova de cada jogo é a que vale
        for j in p["jogos"]:
            vistos[j["id"]] = j
    # dias soltos com mais de 3 dias já estão no mês: saem do cache
    corte = _hoje(-72).replace("-", "")
    c["partes"] = {q: p for q, p in c["partes"].items() if len(q) == 6 or q >= corte}
    COMP._gravar(_cache(lid), c)
    jogos = sorted((j for j in vistos.values() if dias[0] <= j["data"] <= time.strftime("%Y-%m-%d", time.gmtime(cal.timegm(time.strptime(dias[-1], "%Y-%m-%d")) + 2 * 86400))),
                   key=lambda j: (j["data"], j["hora"] or "99:99", str(j["id"])))
    P.log(f"liga {lid}: {len(falta)} consultas, {len(jogos)} jogos")
    return jogos, c["cores"], (dias[0], dias[-1])


def tabela(lg, fixas=None):
    """Classificação da ESPN (um grupo ou mais), com as vagas que ela marca."""
    d = P.get_json(f"{ST}/{lg}/standings")
    out = []
    for g in d.get("children") or []:
        linhas, marcas = [], []
        for e in (g.get("standings") or {}).get("entries", []):
            t, s = e.get("team") or {}, {x.get("name"): x.get("value") for x in e.get("stats", [])}
            n = COMP._num
            logo = ((t.get("logos") or [{}])[0]).get("href") or ""
            linhas.append({"id": str(t.get("id") or ""), "clube": None, "nome": P.clean_text(t.get("displayName") or "", 40), "abrev": P.clean_text(t.get("abbreviation") or "", 6),
                           "logo": logo if logo.startswith("https://a.espncdn.com/") else None, "pos": n(s.get("rank")), "p": n(s.get("points")) or 0, "j": n(s.get("gamesPlayed")) or 0,
                           "v": n(s.get("wins")) or 0, "e": n(s.get("ties")) or 0, "d": n(s.get("losses")) or 0, "gp": n(s.get("pointsFor")) or 0, "gc": n(s.get("pointsAgainst")) or 0,
                           **({"pun": n(s.get("deductions"))} if n(s.get("deductions")) else {})})
            if e.get("note"):
                marcas.append((linhas[-1]["pos"], e["note"].get("description")))
        linhas.sort(key=lambda r: (r["pos"] or 99, r["nome"]))
        if linhas:
            nome = {"eastern conference": "Conferência Leste", "western conference": "Conferência Oeste"}.get(str(g.get("name") or "").strip().lower())
            m = re.match(r"^Group (\w+)$", str(g.get("name") or "").strip())
            out.append({"nome": nome or (f"Zona {m.group(1)}" if m else "Classificação"), "linhas": linhas, "zonas": zonas_da_tabela(marcas) or fixas or []})
    return out


def montar(lid):
    c = LIGAS[lid]
    jogos, cores, (ini, fim) = coleta(lid, c["lg"])
    for j in jogos:
        j["faseNome"], j["mata"], j["grupo"] = "Pontos corridos", False, None
        COMP.acerta_lances(j)
        j.pop("lg", None)  # a liga é uma só: está no topo do arquivo
    if not jogos:
        raise ValueError("liga sem jogos na temporada")
    grupos = tabela(c["lg"], c.get("fixas"))
    ids = {r["id"] for g in grupos for r in g["linhas"]}
    # jogo festivo (All-Star da MLS) entra no calendário da ESPN com times que não são da liga
    jogos = [j for j in jogos if not ids or (j["casa"]["id"] in ids and j["fora"]["id"] in ids)]
    # partida abandonada ou nunca remarcada não segura a temporada aberta para sempre
    velho = _hoje(-24 * 15)
    if c.get("fases") and jogos[-1]["estado"] == "post" and jogos[-1]["data"] < _hoje():
        jogos = [j for j in jogos if j["estado"] == "post" or j["data"] > velho]
    rotulos = numera(jogos, c.get("fases"))
    geral = COMP.classificar([j for j in jogos if not j["mata"]])
    cart = {r["id"]: (r["ca"], r["cv"]) for r in geral}
    for g in grupos:
        for r in g["linhas"]:
            r["ca"], r["cv"] = cart.get(r["id"], (0, 0))
    if len(grupos) == 1:  # um grupo só: a classificação oficial da liga (desempate e punições) é a geral do site
        geral = [dict(r) for r in grupos[0]["linhas"]]
    datas = [j["data"] for j in jogos]
    a, b = datas[0][:4], datas[-1][:4]
    encerrado = all(j["estado"] == "post" for j in jogos) and datas[-1] < _hoje()
    campeao = None
    if encerrado:
        if not c.get("fases"):
            campeao = {k: geral[0].get(k) for k in ("id", "clube", "nome", "logo")}
        elif any(re.search(c["final"], j["fase"] or "") for j in jogos):
            u = [j for j in jogos if re.search(c["final"], j["fase"] or "")][-1]
            v = u["casa"] if u["casa"]["venceu"] else u["fora"] if u["fora"]["venceu"] else None
            campeao = {k: v.get(k) for k in ("id", "clube", "nome", "logo")} if v else None
    anda = next((j for j in jogos if j["estado"] != "post"), jogos[-1])
    return {"id": lid, "nome": c["nome"], "tipo": "liga", "mundo": True, "lg": c["lg"], "temporada": a if a == b else f"{a}/{b[2:]}", "inicio": datas[0],
            "zonas": grupos[0]["zonas"] if grupos else c.get("fixas") or [], "rotulos": rotulos, "cores": {k: v for k, v in cores.items() if k in ids},
            "updated": time.strftime("%d/%m/%Y às %H:%M", time.gmtime(_agora() - 3 * 3600)), "lido": int(_agora()), "aoVivo": True, "fases": [], "faseAtual": "Encerrado" if encerrado else anda["faseNome"],
            "encerrado": encerrado, "campeao": campeao, "jogos": jogos, "grupos": grupos, "chave": [], "geral": geral, "artilharia": COMP.artilharia(jogos),
            "noticias": COMP.noticias(c.get("busca") or c["nome"]), "fonte": "ESPN (jogos, tabela, gols e cartões) · Google Notícias (manchetes)"}


# ---------------------------------------------------------------------------
# Copas e torneios de cada país e os continentais: mesmas peças das copas brasileiras (js/copa.js: grupos, chaveamento
# com ida e volta e pênaltis, artilharia, ao vivo). Ficam fora de LIGAS de propósito: os clubes pequenos de uma copa
# (os amadores da FA Cup) não viram clubes do site; aparecem nos jogos com o nome e o escudo da ESPN.
# tipo: "mata" (só mata-mata), "copa" (grupos ou fase de liga e depois mata-mata). pais: o id de js/ligas.js.
# Conferido na ESPN em 21/12/2026 (Taça da Liga de Portugal e as supercopas de Portugal e da Arábia: a ESPN não tem).
# ---------------------------------------------------------------------------
# fase de liga das copas da UEFA (desde 2024/25): 1º ao 8º direto às oitavas, 9º ao 24º no playoff, 25º ao 36º fora
FASE_LIGA_UEFA = [[1, 8, "acesso", "Direto às oitavas"], [9, 24, "pre", "Playoff do mata-mata"], [25, 36, "queda", "Eliminados"]]
COPAS = {
    "fa-cup": {"lg": "eng.fa", "nome": "FA Cup", "pais": "inglaterra", "tipo": "mata", "busca": "FA Cup"},
    "copa-da-liga-inglesa": {"lg": "eng.league_cup", "nome": "Copa da Liga Inglesa", "pais": "inglaterra", "tipo": "mata", "busca": "Copa da Liga Inglesa"},
    "efl-trophy": {"lg": "eng.trophy", "nome": "EFL Trophy", "pais": "inglaterra", "tipo": "copa", "busca": "EFL Trophy"},
    "community-shield": {"lg": "eng.charity", "nome": "Community Shield", "pais": "inglaterra", "tipo": "mata", "busca": "Community Shield"},
    "copa-do-rei": {"lg": "esp.copa_del_rey", "nome": "Copa do Rei", "pais": "espanha", "tipo": "mata", "busca": "Copa do Rei"},
    "supercopa-da-espanha": {"lg": "esp.super_cup", "nome": "Supercopa da Espanha", "pais": "espanha", "tipo": "mata", "busca": "Supercopa da Espanha"},
    "copa-da-italia": {"lg": "ita.coppa_italia", "nome": "Copa da Itália", "pais": "italia", "tipo": "mata", "busca": "Copa da Itália"},
    "supercopa-italiana": {"lg": "ita.super_cup", "nome": "Supercopa Italiana", "pais": "italia", "tipo": "mata", "busca": "Supercopa Italiana"},
    "copa-da-alemanha": {"lg": "ger.dfb_pokal", "nome": "Copa da Alemanha", "pais": "alemanha", "tipo": "mata", "busca": "Copa da Alemanha"},
    "supercopa-da-alemanha": {"lg": "ger.super_cup", "nome": "Supercopa da Alemanha", "pais": "alemanha", "tipo": "mata", "busca": "Supercopa da Alemanha"},
    "playoff-bundesliga": {"lg": "ger.playoff.relegation", "nome": "Playoff da Bundesliga", "pais": "alemanha", "tipo": "mata", "busca": "playoff Bundesliga"},
    "playoff-2-bundesliga": {"lg": "ger.2.promotion.relegation", "nome": "Playoff da 2. Bundesliga", "pais": "alemanha", "tipo": "mata", "busca": "playoff 2. Bundesliga"},
    "copa-da-franca": {"lg": "fra.coupe_de_france", "nome": "Copa da França", "pais": "franca", "tipo": "mata", "busca": "Copa da França"},
    "supercopa-da-franca": {"lg": "fra.super_cup", "nome": "Supercopa da França", "pais": "franca", "tipo": "mata", "busca": "Supercopa da França"},
    "playoff-ligue-1": {"lg": "fra.1.promotion.relegation", "nome": "Playoff da Ligue 1", "pais": "franca", "tipo": "mata", "busca": "playoff Ligue 1"},
    "taca-de-portugal": {"lg": "por.taca.portugal", "nome": "Taça de Portugal", "pais": "portugal", "tipo": "mata", "busca": "Taça de Portugal"},
    "playoff-liga-portugal": {"lg": "por.1.promotion.relegation", "nome": "Playoff da Liga Portugal", "pais": "portugal", "tipo": "mata", "busca": "playoff Liga Portugal"},
    "copa-do-rei-saudita": {"lg": "ksa.kings.cup", "nome": "Copa do Rei Saudita", "pais": "arabia-saudita", "tipo": "mata", "busca": "Copa do Rei Saudita"},
    "us-open-cup": {"lg": "usa.open", "nome": "US Open Cup", "pais": "estados-unidos", "tipo": "mata", "busca": "US Open Cup"},
    "leagues-cup": {"lg": "concacaf.leagues.cup", "nome": "Leagues Cup", "pais": "estados-unidos", "tipo": "copa", "busca": "Leagues Cup"},
    "copa-argentina": {"lg": "arg.copa", "nome": "Copa Argentina", "pais": "argentina", "tipo": "mata", "busca": "Copa Argentina"},
    "supercopa-argentina": {"lg": "arg.supercopa", "nome": "Supercopa Argentina", "pais": "argentina", "tipo": "mata", "busca": "Supercopa Argentina"},
    "trofeu-dos-campeoes": {"lg": "arg.trofeo_de_la_campeones", "nome": "Troféu dos Campeões", "pais": "argentina", "tipo": "mata", "busca": "Trofeo de Campeones"},
    "supercopa-internacional": {"lg": "arg.supercopa.internacional", "nome": "Supercopa Internacional", "pais": "argentina", "tipo": "mata", "busca": "Supercopa Internacional"},
    "champions-league": {"zonas": FASE_LIGA_UEFA, "lg": "uefa.champions", "nome": "Champions League", "pais": "europa", "tipo": "copa", "busca": "Champions League"},
    "europa-league": {"zonas": FASE_LIGA_UEFA, "lg": "uefa.europa", "nome": "Europa League", "pais": "europa", "tipo": "copa", "busca": "Europa League"},
    "conference-league": {"zonas": FASE_LIGA_UEFA, "lg": "uefa.europa.conf", "nome": "Conference League", "pais": "europa", "tipo": "copa", "busca": "Conference League"},
    "supercopa-da-uefa": {"lg": "uefa.super_cup", "nome": "Supercopa da UEFA", "pais": "europa", "tipo": "mata", "busca": "Supercopa da UEFA"},
    "pre-champions": {"lg": "uefa.champions_qual", "nome": "Qualificatória da Champions", "pais": "europa", "tipo": "mata", "busca": "qualificatória Champions League"},
    "pre-europa-league": {"lg": "uefa.europa_qual", "nome": "Qualificatória da Europa League", "pais": "europa", "tipo": "mata", "busca": "qualificatória Europa League"},
    "pre-conference": {"lg": "uefa.europa.conf_qual", "nome": "Qualificatória da Conference", "pais": "europa", "tipo": "mata", "busca": "qualificatória Conference League"},
    "concacaf-champions-cup": {"lg": "concacaf.champions", "nome": "Concacaf Champions Cup", "pais": "concacaf", "tipo": "mata", "busca": "Concacaf Champions Cup"},
    "intercontinental-fifa": {"lg": "fifa.intercontinental_cup", "nome": "Copa Intercontinental", "pais": "fifa", "tipo": "mata", "busca": "Copa Intercontinental FIFA"},
}


# nomes das fases das copas (o slug da ESPN, sem o ano): as europeias e as copas nacionais usam rodadas numeradas
ORDINAL = {"first": 1, "1st": 1, "second": 2, "2nd": 2, "third": 3, "3rd": 3, "fourth": 4, "4th": 4, "fifth": 5, "5th": 5, "sixth": 6, "6th": 6,
           "seventh": 7, "7th": 7, "eighth": 8, "8th": 8, "ninth": 9, "9th": 9}
COPA_FASE = {"league-phase": "Fase de liga", "group-stage": "Fase de grupos", "round-of-128": "64 avos de final", "round-of-64": "32 avos de final",
             "round-of-32": "16 avos de final", "round-of-16": "Oitavas de final", "knockout-round-playoffs": "Playoff do mata-mata", "playoffs": "Playoff", "preliminary-round": "Fase preliminar", "qualifying-round": "Fase preliminar", "round-one": "1ª fase",
             "playoff-round": "Playoff", "play-off-round": "Playoff", "quarterfinals": "Quartas de final", "semifinals": "Semifinal", "final": "Final",
             "3rd-place-match": "Disputa do 3º lugar", "third-place": "Disputa do 3º lugar"}


def fase_copa(slug):
    s = re.sub(r"^\d{4}(-\d{2,4})?-", "", str(slug or "").lower())
    if s in COPA_FASE:
        return COPA_FASE[s]
    m = re.match(r"^(\w+)-(round|qualifying-round|qualifying)$", s)
    if m and m.group(1) in ORDINAL:
        return f"{ORDINAL[m.group(1)]}ª {'fase preliminar' if 'qualifying' in m.group(2) else 'fase'}"
    if re.search(r"super-?cop|supercup|super-cup|shield|trophy|trofeo|charity", s):  # supercopa de jogo único
        return "Final"
    return nome_fase(slug)


def montar_copa(cid):
    """Copa ou torneio: jogos do mês (coleta), fases tiradas dos próprios jogos, grupos e chaveamento como nas copas do Brasil."""
    c = COPAS[cid]
    jogos, cores, _ = coleta(cid, c["lg"])
    jogos = [j for j in jogos if not any(re.match(r"^(TBD|TBA)( |$)", j[k]["nome"] or "") for k in ("casa", "fora"))]
    if not jogos:
        raise ValueError("copa sem jogos na temporada")
    for j in jogos:
        j["faseNome"] = fase_copa(j["fase"]) if j.get("fase") else "Final"
        COMP.acerta_lances(j)
        j.pop("lg", None)
        if j.get("grupo"):
            j["grupo"] = COMP.nome_grupo(j["grupo"])
    # mata-mata pelos próprios jogos: numa fase eliminatória cada clube joga no máximo 2 vezes (ida e volta)
    por_fase = {}
    for j in jogos:
        por_fase.setdefault(j["fase"], []).append(j)
    for slug, js in por_fase.items():
        cont = {}
        for j in js:
            for x in (j["casa"]["id"], j["fora"]["id"]):
                cont[x] = cont.get(x, 0) + 1
        mata = max(cont.values()) <= 2 and not re.search(r"group|league|regular|relegation-stage", slug or "")
        for j in js:
            j["mata"] = mata
    vistos = {}
    for j in jogos:
        f = vistos.setdefault(j["faseNome"], {"rotulo": j["faseNome"], "ini": j["data"], "fim": j["data"], "detalhe": "", "jogos": 0, "mata": j["mata"]})
        f["ini"], f["fim"], f["jogos"] = min(f["ini"], j["data"]), max(f["fim"], j["data"]), f["jogos"] + 1
    fases = sorted(vistos.values(), key=lambda f: (f["ini"], f["fim"]))
    for f in fases:
        pares = {}
        for j in jogos:
            if j["faseNome"] == f["rotulo"]:
                k = tuple(sorted((j["casa"]["id"], j["fora"]["id"])))
                pares[k] = pares.get(k, 0) + 1
        f["idaVolta"] = bool(pares) and f["mata"] and max(pares.values()) >= 2
    grupos = []
    if c["tipo"] == "copa" and any(not j["mata"] for j in jogos):
        grupos = COMP.tabelas(c["lg"], [j for j in jogos if not j["mata"]])
        for g in grupos:
            g["nome"] = "Fase de liga" if any(j["fase"] and "league-phase" in j["fase"] for j in jogos) and len(grupos) == 1 else COMP.nome_grupo(g["nome"])
    ch = COMP.chave(jogos, fases)
    hoje = _hoje()
    todos_post = all(j["estado"] == "post" for j in jogos)
    final = next((x for x in reversed(ch) if x["fase"] == "Final" and x["confrontos"]), None) or (ch[-1] if ch and len(ch[-1]["confrontos"]) == 1 else None)
    # encerrada: final decidida, ou nada mais marcado há mais de 45 dias (as qualificatórias não têm final). Sem isso a
    # Conference League apareceria "encerrada" entre a fase de liga e o mata-mata, que a ESPN só publica com os sorteados.
    decidida = bool(final) and bool(final["confrontos"][-1].get("vencedor")) and max(j["data"] for j in jogos if j["id"] in final["confrontos"][-1]["jogos"]) == jogos[-1]["data"]
    encerrado = todos_post and (decidida or jogos[-1]["data"] < _hoje(-24 * 45))
    campeao = None
    if encerrado and final:
        v = final["confrontos"][-1].get("vencedor")
        campeao = next(({k: x.get(k) for k in ("id", "clube", "nome", "logo")} for x in (final["confrontos"][-1]["a"], final["confrontos"][-1]["b"]) if x["id"] == v), None)
    ids = {x["id"] for j in jogos for x in (j["casa"], j["fora"])}
    datas = [j["data"] for j in jogos]
    a, b = datas[0][:4], datas[-1][:4]
    atual = next((f["rotulo"] for f in fases if f["fim"] >= hoje), f"{fases[-1]['rotulo']} · próxima fase a definir" if todos_post else fases[-1]["rotulo"])
    return {"id": cid, "nome": c["nome"], "tipo": c["tipo"], "copa": True, "mundo": True, "pais": c["pais"], "lg": c["lg"], "temporada": a if a == b else f"{a}/{b[2:]}",
            "inicio": datas[0], "zonas": c.get("zonas") or [], "rotulos": {}, "cores": {k: v for k, v in cores.items() if k in ids},
            "updated": time.strftime("%d/%m/%Y às %H:%M", time.gmtime(_agora() - 3 * 3600)), "lido": int(_agora()), "aoVivo": True, "fases": fases,
            "faseAtual": "Encerrado" if encerrado else atual, "encerrado": encerrado, "campeao": campeao, **({"rotuloCampeao": "Vencedor"} if cid.startswith("playoff") else {}), "jogos": jogos, "grupos": grupos, "chave": ch,
            "geral": COMP.classificar(jogos), "artilharia": COMP.artilharia(jogos), "noticias": COMP.noticias(c.get("busca") or c["nome"]),
            "fonte": "ESPN (jogos, tabelas, gols e cartões) · Google Notícias (manchetes)"}


def atualizar_copas(so=None):
    n = 0
    for cid in so or COPAS:
        pub = publicado(cid)
        if not so and not precisa(pub):
            continue
        try:
            d = montar_copa(cid)
            if fica_a_anterior(d, pub):
                continue
            if pub.get("inicio") == d["inicio"] and len(d["jogos"]) < 0.9 * len(pub.get("jogos") or []):
                raise ValueError(f"{len(d['jogos'])} jogos, e o publicado tem {len(pub['jogos'])}: mantido o publicado")
            if not d["noticias"]:
                d["noticias"] = pub.get("noticias") or []
            escudos(d)
            nomes(d)
            grava(cid, d)
            n += 1
        except Exception as ex:
            P.log("copa", cid, ex)
    P.log(f"copas do mundo: {n} atualizada(s)")
    return n


# ---------------------------------------------------------------------------
# Escalações (súmula do último jogo) e elencos
# ---------------------------------------------------------------------------
def escalacoes(lid, d, anterior):
    """O time do último jogo de cada clube. Súmula já lida não é baixada de novo (cada clube guarda o jogo de onde veio)."""
    ultimo = {}
    for j in d["jogos"]:
        if j["estado"] == "post":
            for lado, outro in (("casa", "fora"), ("fora", "casa")):
                ultimo[j[lado]["id"]] = (j["id"], j["data"], j[outro]["nome"], j[lado]["nome"])
    times, pede = {}, set()
    for tid, (jid, *_r) in ultimo.items():
        a = (anterior.get("times") or {}).get(tid)
        if a and a.get("jogo") == jid:
            times[tid] = a
        else:
            pede.add(jid)

    def ler(jid):
        try:
            return jid, EC.le_sumula(P.get_json(f"{SB}/{d['lg']}/summary?event={jid}"))
        except Exception as ex:
            P.log("liga", lid, "súmula", jid, ex)
            return jid, {}
    with ThreadPoolExecutor(max_workers=4) as ex:
        lidas = dict(ex.map(ler, sorted(pede)))
    linha = {r["id"]: r for r in d["geral"]}
    for tid, (jid, data, vs, nome) in ultimo.items():
        if tid in times:
            continue
        e = (lidas.get(jid) or {}).get(tid)
        if e and len(e["xi"]) == 11:
            times[tid] = {**e, "nome": nome, "comp": lid, "vs": vs, "data": data, "jogo": jid}
        elif (anterior.get("times") or {}).get(tid):
            times[tid] = anterior["times"][tid]
    for tid, t in times.items():
        r = linha.get(tid) or {}
        t.update({k: r.get(k) or 0 for k in ("j", "gp", "gc")})
        t["pct"] = round(100 * (r.get("p") or 0) / (3 * r["j"])) if r.get("j") else 50
        t["nome"], t["cores"] = r.get("nome") or t["nome"], d["cores"].get(tid)
        if r.get("abrev"):
            t["abrev"] = r["abrev"]  # a sigla da ESPN (RMA), para a prancheta e o seletor do Bora pro jogo
        t["vs"] = NOMES.get(t["vs"], t["vs"])
    return {"times": times}


PAISES = {
    "Argentina": "Argentina", "Spain": "Espanha", "France": "França", "USA": "Estados Unidos", "Italy": "Itália", "England": "Inglaterra",
    "Germany": "Alemanha", "Saudi Arabia": "Arábia Saudita", "Brazil": "Brasil", "Portugal": "Portugal", "Netherlands": "Holanda", "Uruguay": "Uruguai",
    "Senegal": "Senegal", "Denmark": "Dinamarca", "Morocco": "Marrocos", "Canada": "Canadá", "Colombia": "Colômbia", "Belgium": "Bélgica",
    "Scotland": "Escócia", "Japan": "Japão", "Switzerland": "Suíça", "Ghana": "Gana", "Sweden": "Suécia", "Paraguay": "Paraguai",
    "Croatia": "Croácia", "Austria": "Áustria", "Nigeria": "Nigéria", "Poland": "Polônia", "Serbia": "Sérvia", "Mali": "Mali",
    "Algeria": "Argélia", "Wales": "País de Gales", "Cameroon": "Camarões", "Chile": "Chile", "Norway": "Noruega", "Republic of Ireland": "Irlanda",
    "Ivory Coast": "Costa do Marfim", "Mexico": "México", "Jamaica": "Jamaica", "Türkiye": "Turquia", "Australia": "Austrália", "Ecuador": "Equador",
    "Greece": "Grécia", "Ukraine": "Ucrânia", "Slovenia": "Eslovênia", "Venezuela": "Venezuela", "Finland": "Finlândia", "Georgia": "Geórgia",
    "Slovakia": "Eslováquia", "Czechia": "Tchéquia", "Albania": "Albânia", "Romania": "Romênia", "Hungary": "Hungria", "Tunisia": "Tunísia",
    "Guinea": "Guiné", "Northern Ireland": "Irlanda do Norte", "Kosovo": "Kosovo", "Haiti": "Haiti", "Gambia": "Gâmbia", "Israel": "Israel",
    "South Korea": "Coreia do Sul", "Congo DR": "RD Congo", "Guinea-Bissau": "Guiné-Bissau", "Angola": "Angola", "Iceland": "Islândia", "Bosnia and Herzegovina": "Bósnia",
    "New Zealand": "Nova Zelândia", "Bulgaria": "Bulgária", "Burkina Faso": "Burkina Faso", "Costa Rica": "Costa Rica", "Guadeloupe": "Guadalupe", "Montenegro": "Montenegro",
    "El Salvador": "El Salvador", "Peru": "Peru", "Gabon": "Gabão", "Russia": "Rússia", "Congo": "Congo", "Egypt": "Egito",
    "Luxembourg": "Luxemburgo", "Togo": "Togo", "Armenia": "Armênia", "South Africa": "África do Sul", "Martinique": "Martinica", "Kenya": "Quênia",
    "Panama": "Panamá", "Cape Verde Islands": "Cabo Verde", "Puerto Rico": "Porto Rico", "Suriname": "Suriname", "Syria": "Síria", "Sierra Leone": "Serra Leoa",
    "Trinidad and Tobago": "Trinidad e Tobago", "Bolivia": "Bolívia", "Dominican Republic": "República Dominicana", "Honduras": "Honduras", "Uganda": "Uganda", "Zimbabwe": "Zimbábue",
    "Central African Republic": "República Centro-Africana", "Guatemala": "Guatemala", "Estonia": "Estônia", "Zambia": "Zâmbia", "Lithuania": "Lituânia", "Madagascar": "Madagascar",
    "Indonesia": "Indonésia", "Curaçao": "Curaçao", "Cyprus": "Chipre", "Liberia": "Libéria", "Cuba": "Cuba", "Philippines": "Filipinas",
    "Benin": "Benin", "Comoros Islands": "Comores", "Equatorial Guinea": "Guiné Equatorial", "Mauritania": "Mauritânia", "Grenada": "Granada", "Palestine": "Palestina",
    "Jordan": "Jordânia", "Latvia": "Letônia", "St Lucia": "Santa Lúcia", "Barbados": "Barbados", "Mozambique": "Moçambique", "French Guiana": "Guiana Francesa",
    "Moldova": "Moldávia", "Rwanda": "Ruanda", "Malawi": "Malawi", "Lebanon": "Líbano", "St Kitts and Nevis": "São Cristóvão e Névis", "Malaysia": "Malásia",
    "North Macedonia": "Macedônia do Norte", "Burundi": "Burundi", "Tanzania": "Tanzânia", "Malta": "Malta", "Iraq": "Iraque", "Chad": "Chade",
    "Guyana": "Guiana", "Thailand": "Tailândia", "Bangladesh": "Bangladesh", "Namibia": "Namíbia", "Kazakhstan": "Cazaquistão", "Andorra": "Andorra",
    "Qatar": "Catar", "Belarus": "Belarus", "Libya": "Líbia", "Uzbekistan": "Uzbequistão", "New Caledonia": "Nova Caledônia", "Niger": "Níger",
    "Faroe Islands": "Ilhas Faroé", "Afghanistan": "Afeganistão", "Cayman Islands": "Ilhas Cayman", "St Vincent and Grenadines": "São Vicente e Granadinas", "Yemen": "Iêmen", "Somalia": "Somália",
    "Montserrat": "Montserrat", "Nicaragua": "Nicarágua",
}


def elencos(d, anterior):
    """Elenco de cada clube: [número, nome, posição (G/D/M/F), idade, país, id do atleta]. Clube que falhar fica com o anterior."""
    if _agora() - (anterior.get("lido") or 0) < ELENCO_H * 3600 and anterior.get("times") and anterior.get("pt"):
        return None

    def ler(tid):
        try:
            r = P.get_json(f"{SB}/{d['lg']}/teams/{tid}/roster")
            l = []
            for a in r.get("athletes") or []:
                pos = str((a.get("position") or {}).get("abbreviation") or "M")[:1]
                l.append([COMP._num(a.get("jersey")) if a.get("jersey") else None, P.clean_text(a.get("displayName") or "", 40), pos if pos in "GDMF" else "M",
                          a.get("age") if isinstance(a.get("age"), int) else None, PAISES.get(a.get("citizenship"), P.clean_text(a.get("citizenship") or "", 30)) or None, str(a.get("id") or "")])
            return tid, l if len(l) >= 11 else None
        except Exception as ex:
            P.log("liga", d["id"], "elenco", tid, ex)
            return tid, None
    velho = anterior.get("times") or {}
    with ThreadPoolExecutor(max_workers=4) as ex:
        times = {tid: l or velho.get(tid) for tid, l in ex.map(ler, [r["id"] for r in d["geral"]])}
    return {"lido": int(_agora()), "pt": 1, "times": {k: v for k, v in times.items() if v}}


# ---------------------------------------------------------------------------
# Rodada do robô
# ---------------------------------------------------------------------------
def _pasta():
    return os.path.join(P.ROOT, "dados", "ligas")


def publicado(nome):
    try:
        with open(os.path.join(_pasta(), f"{nome}.json"), encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def grava(nome, v):
    os.makedirs(_pasta(), exist_ok=True)
    alvo = os.path.join(_pasta(), f"{nome}.json")
    with open(alvo + ".tmp", "w", encoding="utf-8", newline="\n") as f:
        json.dump(P.clean_deep(v), f, ensure_ascii=False, separators=(",", ":"))
    os.replace(alvo + ".tmp", alvo)


def precisa(d):
    """Liga com jogo por terminar hoje ou ontem: toda rodada. Sem jogo: de 3 em 3 horas."""
    if not d.get("jogos"):
        return True
    dias = {_hoje(), _hoje(-24)}
    if any(j["data"] in dias and j["estado"] != "post" for j in d["jogos"]):
        return True
    return _agora() - (d.get("lido") or 0) > PARADA_H * 3600


def fica_a_anterior(nova, pub):
    """Entre uma temporada e outra vale a que terminou, até 15 dias antes do 1º jogo da nova."""
    if not pub.get("jogos") or pub.get("inicio") == nova.get("inicio") or (pub.get("inicio") or "") > (nova.get("inicio") or ""):
        return False
    if any(j["estado"] in ("in", "post") for j in nova["jogos"]):
        return False
    return nova["jogos"][0]["data"] > _hoje(24 * ANTES_DE_COMECAR)


def escudos(o):
    """Escudo externo -> cópia do site, só pelo ENDEREÇO. Pelo nome não: há Everton no Chile, Liverpool no Uruguai, Nacional e
    Barcelona em vários países, e o cadastro por nome é o das competições sul-americanas."""
    import escudos_locais as EL
    urls = EL.cadastro().get("url") or {}
    for x in o.values() if isinstance(o, dict) else o:
        if isinstance(x, (dict, list)):
            escudos(x)
    if isinstance(o, dict) and urls.get(o.get("logo")):
        o["logo"] = urls[o["logo"]]


def nomes(o):
    """Troca o nome do clube (campos de clube, nunca de jogador) pelo usado no Brasil, em todo o arquivo."""
    for x in o.values() if isinstance(o, dict) else o:
        if isinstance(x, (dict, list)):
            nomes(x)
    if isinstance(o, dict):
        k = "nome" if "logo" in o and "atleta" not in o else "timeNome"
        if o.get(k) in NOMES:
            o[k] = NOMES[o[k]]


# ---------------------------------------------------------------------------
# Clubes de fora como clubes do site: o mesmo formato dos dados da Série A (página #/clube/<id>)
# ---------------------------------------------------------------------------
def _slug(t):
    import unicodedata
    s = unicodedata.normalize("NFD", str(t or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:40]


def _reservados():
    """ids que já são de clubes brasileiros do site (um clube de fora nunca pode tomar o endereço de um daqui)."""
    out = set()
    for arq in ("data.js", "clubes-acesso.js"):
        try:
            out |= set(re.findall(r'\bid: "([a-z0-9-]+)"', open(os.path.join(P.ROOT, "js", arq), encoding="utf-8").read()))
        except OSError:
            pass
    return out


SIGLA_PEQ = {"fc", "cf", "sc", "ac", "as", "cd", "sv", "fk", "afc", "club", "de", "la", "real", "al", "1", "rc", "ud", "us", "ss", "ssc"}


def ids_do_site():
    """{id da ESPN: id do site} de todas as ligas, estável entre as rodadas (o primeiro que ganhou um id fica com ele)."""
    # id do site: até 30 letras (é parte do nome do arquivo no banco: "mercado/<id>", DADOS_NOME em worker/plataforma.mjs)
    ok = re.compile(r"^[a-z][a-z0-9-]{1,29}$")
    velho = {k: v for k, v in (publicado("clubes").get("ids") or {}).items() if ok.match(v)}
    usados, res = set(velho.values()) | _reservados(), dict(velho)
    for lid, c in LIGAS.items():
        for r in publicado(lid).get("geral") or []:
            if r["id"] in res:
                continue
            s = _slug(r["nome"])
            # nome longo: corta no fim de uma palavra ("colorado-springs-switchbacks", não "...-switchbacks-f")
            base = (s if len(s) <= 30 else s[:31].rsplit("-", 1)[0]).rstrip("-")[:30] or f"clube-{r['id']}"
            base = base if base[0].isalpha() else f"c-{base}"[:30]
            novo = base if base not in usados else f"{base[:26]}-{_slug(c['lg'].split('.')[0])}"
            if novo in usados:
                novo = f"{base[:22]}-{r['id']}"
            res[r["id"]] = novo
            usados.add(novo)
    return res


def _sigla(nome):
    w = [x for x in _slug(nome).split("-") if x and x not in SIGLA_PEQ] or [_slug(nome)[:3] or "clu"]
    return (w[0][:2] + w[1][0] if len(w) > 1 else w[0][:3]).upper()

# calendário do clube em TODAS as competições (liga, copas nacionais, Champions, amistosos), como o da Série A
COMPS_PT = {"UEFA Champions League": "Champions League", "UEFA Europa League": "Europa League", "UEFA Conference League": "Conference League", "UEFA Europa Conference League": "Conference League",
            "Copa del Rey": "Copa do Rei", "Spanish Supercopa": "Supercopa da Espanha", "FA Cup": "Copa da Inglaterra", "English Carabao Cup": "Copa da Liga Inglesa", "Carabao Cup": "Copa da Liga Inglesa",
            "EFL Cup": "Copa da Liga Inglesa", "FA Community Shield": "Supercopa da Inglaterra", "Coppa Italia": "Copa da Itália", "Italian Supercoppa": "Supercopa da Itália", "DFB Pokal": "Copa da Alemanha",
            "German DFB Pokal": "Copa da Alemanha", "German Super Cup": "Supercopa da Alemanha", "Coupe de France": "Copa da França", "French Trophee des Champions": "Supercopa da França",
            "Taca de Portugal": "Taça de Portugal", "Portuguese Taca de Portugal": "Taça de Portugal", "Portuguese League Cup": "Taça da Liga", "Club Friendly": "Amistoso", "Club Friendlies": "Amistoso",
            "FIFA Club World Cup": "Mundial de Clubes", "Leagues Cup": "Leagues Cup", "U.S. Open Cup": "US Open Cup", "CONCACAF Champions Cup": "Champions Cup da Concacaf", "AFC Champions League Elite": "Champions League da Ásia",
            "King's Cup": "Copa do Rei (Arábia)", "Saudi King's Cup": "Copa do Rei (Arábia)", "Copa Argentina": "Copa Argentina", "CONMEBOL Libertadores": "Libertadores", "CONMEBOL Sudamericana": "Sul-Americana"}
CAL_H = 24


def _evento_cal(ev, tid, ids, comp_liga, lg_liga):
    c = ev["competitions"][0]
    lados = {x.get("homeAway"): x for x in c.get("competitors") or []}
    eu = next((x for x in lados.values() if str((x.get("team") or {}).get("id")) == tid), None)
    ele = next((x for x in lados.values() if x is not eu), None)
    if not eu or not ele:
        return None
    st = (c.get("status") or {}).get("type") or {}
    estado = P.estado_jogo(st)
    data, hora = COMP._brt(ev["date"])
    L = ev.get("league") or {}
    lg = L.get("slug") or ""
    nome = L.get("abbreviation") or L.get("name") or ""
    copa = next((v["nome"] for v in COPAS.values() if v["lg"] == lg), None)  # copas do site: o mesmo nome da página delas
    comp = comp_liga if lg == lg_liga else copa or COMPS_PT.get(nome, P.clean_text(nome, 40))
    sc = lambda x: COMP._num((x.get("score") or {}).get("value") if isinstance(x.get("score"), dict) else x.get("score"))
    t = ele.get("team") or {}
    e = {"id": str(ev.get("id")), "lg": lg, "date": data, "time": hora if c.get("timeValid", True) is not False else None, "comp": comp, "stage": "",
         "home": eu.get("homeAway") == "home", "opp": NOMES.get(t.get("displayName"), P.clean_text(t.get("displayName") or "", 40)), "oppId": ids.get(str(t.get("id"))),
         "oppLogo": ((t.get("logos") or [{}])[0].get("href") or t.get("logo")), "state": estado, "venue": P.clean_text((c.get("venue") or {}).get("fullName") or "", 60) or None}
    if estado in ("in", "post") and sc(eu) is not None and sc(ele) is not None:
        e.update({"gf": sc(eu), "ga": sc(ele)})
        if estado == "post":
            e["res"] = "V" if e["gf"] > e["ga"] else "D" if e["gf"] < e["ga"] else "E"
    return e


def calendarios(lid, d, ids, anterior):
    """{id do site: [jogos]} de todas as competições, pela agenda do clube na ESPN. Uma vez por dia; clube que falhar fica com o anterior."""
    if _agora() - (anterior.get("calLido") or 0) < CAL_H * 3600 and anterior.get("cal"):
        return anterior["cal"], anterior["calLido"]

    def ler(tid):
        try:
            out = {}
            for q in ("", "?fixture=true"):
                for ev in P.get_json(f"{SB}/all/teams/{tid}/schedule{q}").get("events") or []:
                    e = _evento_cal(ev, tid, ids, d["nome"], d["lg"])
                    if e:
                        out[e["id"]] = e
            return tid, sorted(out.values(), key=lambda e: (e["date"], e["time"] or "99:99"))
        except Exception as ex:
            P.log("liga", lid, "agenda", tid, ex)
            return tid, None
    velho = anterior.get("cal") or {}
    with ThreadPoolExecutor(max_workers=6) as ex:
        res = {ids.get(tid): l for tid, l in ex.map(ler, [r["id"] for r in d["geral"]]) if ids.get(tid)}
    return {sid: l if l else velho.get(sid) or [] for sid, l in res.items()}, int(_agora())


# escalação de cada jogo (aba Escalações do clube): dados/escalacoes-jogos/<id do site>.json, no formato de server/escalacoes_jogos.py
SUMULAS_POR_RODADA = 160  # súmulas novas por liga a cada rodada do robô (as de jogos encerrados ficam guardadas para sempre)


def _sumula_jogo(s):
    """{id do time: {"f", "xi": [[lugar, id, nome, posição]], "entraram": [[id, nome, minuto]]}} de um resumo da ESPN."""
    minuto = {}
    for k in s.get("keyEvents") or []:
        if (k.get("type") or {}).get("type") == "substitution" and k.get("participants"):
            a = (k["participants"][0].get("athlete") or {})
            minuto[str(a.get("id"))] = COMP._minuto((k.get("clock") or {}).get("displayValue"))
    out = {}
    for r in s.get("rosters") or []:
        tid = str((r.get("team") or {}).get("id") or "")
        ros = r.get("roster") or []
        xi = [[int(x["formationPlace"]), str(x["athlete"]["id"]), P.clean_text(x["athlete"].get("displayName") or "", 40), (x.get("position") or {}).get("abbreviation") or ""]
              for x in ros if x.get("starter") and x.get("formationPlace") and x.get("athlete")]
        if tid and len(xi) == 11:
            entr = [[str(x["athlete"]["id"]), P.clean_text(x["athlete"].get("displayName") or "", 40), max(0, minuto.get(str(x["athlete"]["id"]), 0))]
                    for x in ros if x.get("subbedIn") and x.get("athlete")]
            out[tid] = {"f": str(r.get("formation") or "").strip(), "xi": sorted(xi), "entraram": entr}
    return out


def escalacoes_jogos(lid, d, ids):
    cache = COMP._ler(f"comp-liga-sumulas-{lid}.json")
    falta = [j["id"] for j in d["jogos"] if j["estado"] == "post" and j["id"] not in cache][:SUMULAS_POR_RODADA]

    def ler(jid):
        try:
            return jid, _sumula_jogo(P.get_json(f"{SB}/{d['lg']}/summary?event={jid}"))
        except Exception as ex:
            P.log("liga", lid, "súmula", jid, ex)
            return jid, None
    with ThreadPoolExecutor(max_workers=6) as ex:
        for jid, s in ex.map(ler, falta):
            if s is not None:
                cache[jid] = s
    if falta:
        COMP._gravar(f"comp-liga-sumulas-{lid}.json", cache)
    por = {}
    for jid, times in cache.items():
        for tid, e in times.items():
            if ids.get(tid):
                por.setdefault(ids[tid], {})[jid] = e
    pasta = os.path.join(P.ROOT, "dados", "escalacoes-jogos")
    os.makedirs(pasta, exist_ok=True)
    for sid, jogos in por.items():
        alvo = os.path.join(pasta, f"{sid}.json")
        try:
            if json.load(open(alvo, encoding="utf-8")) == jogos:
                continue
        except (OSError, ValueError):
            pass
        with open(alvo + ".tmp", "w", encoding="utf-8", newline="\n") as f:
            json.dump(P.clean_deep(jogos), f, ensure_ascii=False, separators=(",", ":"))
        os.replace(alvo + ".tmp", alvo)
    return len(falta)


# ---------------------------------------------------------------------------
# Janela de transferências de cada clube de fora: dados/mercado/<id do site>.json, no formato de server/mercado.py
# Elenco: cadastro da ESPN; valor de mercado: Transfermarkt (mercado global do site) ou a estimativa do Entre Linhas;
# minutos: súmulas da liga. Sem caixa nem folha divulgados: a página usa as estimativas dela (8% do valor do elenco e a
# soma dos salários estimados), e o dono confere os números antes de publicar (docs/privado/janela-ligas.html).
# ---------------------------------------------------------------------------
FUNCAO = {"G": "GOL", "D": "ZAG", "M": "MEI", "A": "ATA"}


def _minutos_liga(lid):
    """{id do atleta: [jogos, minutos, titular]} pelas súmulas da liga guardadas no cache."""
    out = {}
    for jogo in COMP._ler(f"comp-liga-sumulas-{lid}.json").values():
        for e in jogo.values():
            for x in e.get("xi") or []:
                o = out.setdefault(x[1], [0, 0, 0])
                o[0] += 1; o[1] += 90; o[2] += 1
            for x in e.get("entraram") or []:
                o = out.setdefault(x[0], [0, 0, 0])
                o[0] += 1; o[1] += max(1, 90 - (x[2] or 0))
    return out


def janelas(lid, d, ids, forcar=False):
    """Uma vez por dia por liga (o elenco e os valores mudam devagar; a página relê o resto ao vivo)."""
    marca = COMP._ler(f"comp-liga-janela-{lid}.json")
    if not forcar and _agora() - (marca.get("t") or 0) < 24 * 3600:
        return marca.get("resumo") or {}
    import mercado as MERC
    glob = {}
    try:
        g = json.load(open(os.path.join(P.ROOT, "dados", "mercado", "global.json"), encoding="utf-8"))
        k = {c: i for i, c in enumerate(g.get("campos") or [])}
        glob = {str(r[k["id"]]): r for r in g.get("jogadores") or []} if "id" in k else {}
    except (OSError, ValueError) as ex:
        P.log("liga", lid, "mercado global", ex)
        k = {}
    peso = MERC.LIGAS.get(d["lg"], (None, None, 0.3))[2]
    mins = _minutos_liga(lid)
    el = publicado(f"elencos-{lid}").get("times") or {}
    pasta = os.path.join(P.ROOT, "dados", "mercado")
    resumo = {}
    for r in d["geral"]:
        sid, tid = ids.get(r["id"]), r["id"]
        if not sid or not el.get(tid):
            continue
        jogos_time = r.get("j") or 1
        elenco = []
        for num, nome, pos0, idade, pais, aid in el[tid]:
            pos = MERC.POS.get(pos0, "M")
            nj, mi, tit = mins.get(aid, [0, 0, 0])
            gl = glob.get(aid)
            real = gl is not None and gl[k["valor"]] and gl[k.get("real", 0)]
            papel = 0.25 + 1.15 * min(1.0, mi / (jogos_time * 90 * 0.8))
            valor = int(gl[k["valor"]]) if real else int(MERC.valor_estimado(idade, pos, peso, 1.0, papel))
            elenco.append({"id": aid, "nome": nome, "nomeCompleto": nome, "idade": idade, "nasc": "", "pos": pos, "num": str(num) if num is not None else None,
                           "pais": "", "nac": pais or "", "lesao": False, "min": mi, "jogos": nj, "tit": tit, "valor": valor,
                           "salario": MERC.salario_mensal_brl(valor, peso), "foto": None, "ultima": None, "emprestadoDe": None, "ateQuando": None,
                           "comps": {d["nome"]: [nj, mi, 0, 0]}, "funcao": FUNCAO[pos], "funcaoFonte": "ESPN (cadastro)", "tambem": [], "hist": {},
                           "fontes": ["ESPN (cadastro)"] + (["Transfermarkt (valor)"] if real else []) + (["súmulas"] if nj else []),
                           **({"contrato": gl[k["contrato"]]} if gl is not None and "contrato" in k and gl[k["contrato"]] else {})})
        elenco.sort(key=lambda j: ("GDMA".index(j["pos"]), -j["valor"]))
        valor = sum(j["valor"] for j in elenco)
        folha = sum(j["salario"] for j in elenco)
        doc = {"v": MERC.VERSAO, "clube": sid, "liga": lid, "updated": time.strftime("%d/%m/%Y às %H:%M", time.gmtime(_agora() - 3 * 3600)), "elenco": elenco, "emprestados": [],
               "eurBrl": MERC.EUR_BRL, "fonteEmprestimos": None, "jogosTime": jogos_time, "folhaMensal": folha, "valorTotal": valor,
               "estimativa": {"caixa": "8% do valor do elenco", "folha": "soma dos salários estimados pelo valor de mercado"},
               "fonte": "ESPN (cadastro e súmulas) · Transfermarkt (valores de mercado, quando há) · valores sem fonte, caixa e folha: estimativa do Entre Linhas"}
        alvo = os.path.join(pasta, f"{sid}.json")
        with open(alvo + ".tmp", "w", encoding="utf-8", newline="\n") as f:
            json.dump(P.clean_deep(doc), f, ensure_ascii=False, separators=(",", ":"))
        os.replace(alvo + ".tmp", alvo)
        resumo[sid] = {"nome": r["nome"], "liga": d["nome"], "valor": valor, "folha": folha, "caixa": round(valor * 0.08), "jogadores": len(elenco),
                       "reais": sum(1 for j in elenco if "Transfermarkt (valor)" in j["fontes"])}
    COMP._gravar(f"comp-liga-janela-{lid}.json", {"t": _agora(), "resumo": resumo})
    return resumo


def dados_do_site(lid, d, ids):
    """Cadastro, calendário, elenco e último time de cada clube da liga, como a Série A tem (js/data.js, club-form, squads)."""
    el = (publicado(f"elencos-{lid}").get("times") or {})
    es = (publicado(f"escalacoes-{lid}").get("times") or {})
    nome = {r["id"]: r for r in d["geral"]}
    cad, form, squads, last = {}, {}, {}, {}
    cal, cal_lido = calendarios(lid, d, ids, publicado(f"site-{lid}"))
    for tid, r in nome.items():
        sid = ids.get(tid)
        if not sid:
            continue
        casa = [j for j in d["jogos"] if j["casa"]["id"] == tid and j.get("local")]
        estadio = max({j["local"] for j in casa}, key=lambda v: sum(1 for j in casa if j["local"] == v)) if casa else ""
        cores = d["cores"].get(tid) or ["#4b5563", "#ffffff"]
        cad[sid] = {"id": sid, "espn": tid, "liga": lid, "name": r["nome"], "abbr": r["nome"], "short": (r.get("abrev") or _sigla(r["nome"]))[:4].upper(),
                    "colors": [cores[0], cores[1] if len(cores) > 1 else "#ffffff", "#111111"], "stadium": estadio, "logo": r.get("logo")}
        todos = []
        for j in d["jogos"]:
            if tid not in (j["casa"]["id"], j["fora"]["id"]):
                continue
            em_casa = j["casa"]["id"] == tid
            eu, ele = (j["casa"], j["fora"]) if em_casa else (j["fora"], j["casa"])
            e = {"id": j["id"], "lg": d["lg"], "date": j["data"], "time": j["hora"], "comp": d["nome"], "stage": d["rotulos"].get(str(j.get("rodada"))) or (f"{j['rodada']}ª rodada" if j.get("rodada") else ""),
                 "home": em_casa, "opp": ele["nome"], "oppId": ids.get(ele["id"]), "oppLogo": ele.get("logo"), "state": j["estado"], "venue": j.get("local")}
            if j["estado"] in ("in", "post") and eu.get("gols") is not None and ele.get("gols") is not None:
                e.update({"gf": eu["gols"], "ga": ele["gols"]})
                if j["estado"] == "post":
                    e["res"] = "V" if eu["gols"] > ele["gols"] else "D" if eu["gols"] < ele["gols"] else "E"
            todos.append(e)
        # a agenda de todas as competições; os jogos da liga ficam com o placar mais novo (o arquivo da liga é relido a cada rodada)
        daLiga = {e["id"]: e for e in todos}
        tudo = [daLiga.pop(e["id"], e) for e in cal.get(sid) or []] + list(daLiga.values())
        todos = sorted(tudo, key=lambda e: (e["date"], e["time"] or "99:99"))
        feitos = [e for e in todos if e["state"] == "post"]
        form[sid] = {"last": feitos[-5:][::-1], "next": [e for e in todos if e["state"] != "post"][:5], "all": todos}
        if el.get(tid):
            squads[sid] = [[p[0], p[1], p[2], p[3], p[5]] for p in el[tid]]
        x = es.get(tid)
        if x and len(x.get("xi") or []) == 11:
            ult = next((e for e in reversed(feitos) if e["id"] == x.get("jogo")), None)
            last[sid] = {"date": x.get("data"), "comp": d["nome"], "vs": x.get("vs"), "home": ult["home"] if ult else None,
                         "score": f"{ult['gf']}-{ult['ga']}" if ult else None, "formation": x.get("formation"), "xi": x["xi"], "bench": x.get("bench") or []}
            if sid not in squads:  # sem o elenco da ESPN: os relacionados do último jogo
                squads[sid] = [[p[0], p[1], p[2], p[3], p[4]] for p in x.get("jogadores") or []]
    return {"liga": lid, "cadastro": cad, "form": form, "squads": squads, "last": last, "cal": cal, "calLido": cal_lido}


def atualizar(so=None):
    n = 0
    for lid in so or LIGAS:
        pub = publicado(lid)
        if not so and not precisa(pub):
            continue
        try:
            d = montar(lid)
            if fica_a_anterior(d, pub):
                continue
            # resposta pela metade da fonte nunca apaga o que já está no site
            if pub.get("inicio") == d["inicio"] and len(d["jogos"]) < 0.9 * len(pub.get("jogos") or []):
                raise ValueError(f"{len(d['jogos'])} jogos, e o publicado tem {len(pub['jogos'])}: mantido o publicado")
            if not d["noticias"]:
                d["noticias"] = pub.get("noticias") or []
            escudos(d)
            nomes(d)
            # segunda fonte (server/conferencia_ligas.py): o selo "conferida com o TheSportsDB" na tabela
            v = (publicado("conferencia") or {}).get(lid)
            if v and v.get("status") in ("conferida", "divergente"):
                d["validacao"] = {k: v[k] for k in ("fonte", "status", "conferidos", "quando", "divergencias") if k in v}
            grava(lid, d)
            n += 1
            grava(f"escalacoes-{lid}", escalacoes(lid, d, publicado(f"escalacoes-{lid}")))
            e = elencos(d, publicado(f"elencos-{lid}"))
            if e:
                grava(f"elencos-{lid}", e)
        except Exception as ex:
            P.log("liga", lid, ex)
            # plano B: com jogo de hoje ou de ontem ainda aberto, o placar final vem da fonte reserva
            try:
                import conferencia_ligas as CF
                CF.P, CF.LM = P, sys.modules[__name__]
                if pub.get("jogos") and CF.plano_b(lid, pub):
                    grava(lid, pub)
            except Exception as ex2:
                P.log("liga", lid, "plano B", ex2)
    # nome de cada clube no site, para a página dos jogos de hoje (que lê o placar direto da ESPN)
    todos = {}
    for lid in LIGAS:
        for r in publicado(lid).get("geral") or []:
            todos[r["id"]] = r["nome"]
    ids = ids_do_site()
    liga = {ids[r["id"]]: lid for lid in LIGAS for r in publicado(lid).get("geral") or [] if r["id"] in ids}
    novo = {"nomes": todos, "ids": ids, "liga": liga}
    if todos and novo != {k: publicado("clubes").get(k) for k in novo}:
        grava("clubes", novo)
    for lid in (so or LIGAS):
        d = publicado(lid)
        if d.get("geral"):
            try:
                grava(f"site-{lid}", dados_do_site(lid, d, ids))
                escalacoes_jogos(lid, d, ids)
                janelas(lid, d, ids)
            except Exception as ex:
                P.log("liga", lid, "dados do site", ex)
    P.log(f"ligas do mundo: {n} atualizada(s)")
    if not so:
        atualizar_copas()
    return n


if __name__ == "__main__":  # python -X utf8 server/ligas_mundo.py premier-league laliga
    import placar_api
    P = placar_api
    COMP.P = EC.P = placar_api
    pedidas = sys.argv[1:]
    if any(x in COPAS for x in pedidas):
        atualizar_copas([x for x in pedidas if x in COPAS])
    if not pedidas or any(x in LIGAS for x in pedidas):
        atualizar([x for x in pedidas if x in LIGAS] or list(LIGAS))
