# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 03a0df468e · Entre Linhas
"""Entre Linhas — Janela de transferências dos clubes da Série B (dados/mercado/<clube>.json, no formato de server/mercado.py).

Os 4 que caíram da Série A já têm a Janela completa (server/mercado.py). Os outros 16 da Série B da temporada (o cadastro
único, dados/cadastro/) ganham aqui a mesma tela, montada com o que é de uso permitido:
  elenco      cadastro da ESPN do time na Série B (nome, idade, posição, camisa, nacionalidade, lesão);
  jogos       aparições na temporada (estatísticas do cadastro da ESPN);
  valor       o do mercado global do site quando o jogador está lá (Transfermarkt, server/valores_tm.py); senão, a
              estimativa aberta do Entre Linhas (mercado.valor_estimado), sempre marcada como estimativa;
  caixa/folha sem número divulgado: as estimativas da página (8% do valor do elenco e a soma dos salários estimados).
Uma vez por dia (o elenco muda devagar). Clube que falhar fica com o arquivo anterior.
"""
import json
import os
import time

P = None  # placar_api
MERC = None  # mercado
LG = "bra.2"
INTERVALO_H = 24


def _ler(arq, padrao=None):
    try:
        with open(arq, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return padrao


def clubes_da_serie_b():
    """[(id do site, id da ESPN, nome)] da Série B da temporada que ainda não têm a Janela da Série A."""
    raiz = P.ROOT
    cad = _ler(os.path.join(raiz, "dados", "cadastro", "clubes.json"), {}) or {}
    temps = _ler(os.path.join(raiz, "dados", "cadastro", "temporadas.json"), []) or []
    serie_b = next((t for t in sorted(temps, key=lambda t: t.get("temporada", ""), reverse=True) if t.get("competicao") == "serie-b"), None)
    out = []
    for sid in (serie_b or {}).get("clubes") or []:
        c = cad.get(sid) or {}
        if sid in P.CLUBS or not c.get("espn"):
            continue  # Série A de 2026 (os que caíram): a Janela completa já vem de server/mercado.py
        out.append((sid, str(c["espn"]), c.get("nome") or sid))
    return out


def _stat(a, nome):
    for c in ((a.get("statistics") or {}).get("splits") or {}).get("categories") or []:
        for s in c.get("stats") or []:
            if s.get("name") == nome:
                return int(s.get("value") or 0)
    return 0


# quem sobe da Série C ainda não tem o cadastro na Série B da ESPN: vale o da competição mais recente em que jogou
RESERVA = ["bra.copa_do_brazil", "bra.3", "bra.camp.paulista", "bra.camp.paranaense", "bra.camp.pernambucano"]


def _roster(espn):
    for lg in [LG, *RESERVA]:
        try:
            d = P.get_json(f"https://site.api.espn.com/apis/site/v2/sports/soccer/{lg}/teams/{espn}/roster")
        except Exception:
            continue
        if len(d.get("athletes") or []) >= 11:
            return d
    raise ValueError("sem cadastro de elenco na ESPN")


def elenco(espn, glob, k):
    d = _roster(espn)
    peso = MERC.LIGAS.get(LG, (None, None, 0.05))[2]
    out = []
    for a in d.get("athletes") or []:
        aid = str(a.get("id") or "")
        if not aid:
            continue
        pos = MERC.POS.get(str((a.get("position") or {}).get("abbreviation") or "M")[:1], "M")
        idade = a.get("age") or 25
        jogos = _stat(a, "appearances")
        gl = glob.get(aid)
        real = gl is not None and k and gl[k["valor"]] and gl[k.get("real", 0)]
        papel = 0.35 + 1.0 * min(1.0, jogos / 25)
        valor = int(gl[k["valor"]]) if real else int(MERC.valor_estimado(idade, pos, peso, 1.0, papel))
        nome = P.clean_text(a.get("displayName") or "", 60)
        out.append({"id": aid, "nome": nome, "nomeCompleto": P.clean_text(a.get("fullName") or nome, 80), "idade": idade, "nasc": str(a.get("dateOfBirth") or "")[:10],
                    "pos": pos, "num": str(a.get("jersey")) if a.get("jersey") else None, "pais": "", "nac": P.clean_text(a.get("citizenship") or "", 40),
                    "lesao": bool(a.get("injuries")), "min": 0, "jogos": jogos, "tit": 0, "valor": valor, "salario": MERC.salario_mensal_brl(valor, peso), "foto": None,
                    "ultima": None, "emprestadoDe": None, "ateQuando": None, "comps": {"Série B": [jogos, 0, _stat(a, "totalGoals"), _stat(a, "goalAssists")]},
                    "funcao": {"G": "GOL", "D": "ZAG", "M": "MEI", "A": "ATA"}[pos], "funcaoFonte": "ESPN (cadastro)", "tambem": [], "hist": {},
                    "fontes": ["ESPN (cadastro)"] + (["Transfermarkt (valor)"] if real else []),
                    **({"contrato": gl[k["contrato"]]} if gl is not None and k and "contrato" in k and gl[k["contrato"]] else {})})
    out.sort(key=lambda j: ("GDMA".index(j["pos"]), -j["valor"]))
    return out


def atualizar(forcar=False, agora=None):
    agora = agora or time.time()
    pasta = os.path.join(P.ROOT, "dados", "mercado")
    marca = os.path.join(P.ROOT, "server", "cache", "comp-janela-serie-b.json")  # comp-*.json fica guardado entre as rodadas do robô
    m = _ler(marca, {}) or {}
    if not forcar and agora - (m.get("t") or 0) < INTERVALO_H * 3600:
        return 0
    glob, k = {}, {}
    g = _ler(os.path.join(pasta, "global.json"), {}) or {}
    k = {c: i for i, c in enumerate(g.get("campos") or [])}
    if "id" in k:
        glob = {str(r[k["id"]]): r for r in g.get("jogadores") or []}
    n = 0
    for sid, espn, nome in clubes_da_serie_b():
        try:
            el = elenco(espn, glob, k)
        except Exception as ex:
            P.log("janela da Série B", sid, ex)
            continue
        if len(el) < 11:
            P.log("janela da Série B", sid, f"elenco com {len(el)} jogadores: mantido o anterior")
            continue
        valor, folha = sum(j["valor"] for j in el), sum(j["salario"] for j in el)
        doc = {"v": MERC.VERSAO, "clube": sid, "liga": "serie-b", "updated": time.strftime("%d/%m/%Y às %H:%M", time.gmtime(agora - 3 * 3600)), "elenco": el, "emprestados": [],
               "eurBrl": MERC.EUR_BRL, "fonteEmprestimos": None, "jogosTime": 38, "folhaMensal": folha, "valorTotal": valor,
               "estimativa": {"caixa": "8% do valor do elenco", "folha": "soma dos salários estimados pelo valor de mercado"},
               "fonte": "ESPN (cadastro e jogos na temporada) · Transfermarkt (valores de mercado, quando há) · valores sem fonte, caixa e folha: estimativa do Entre Linhas"}
        alvo = os.path.join(pasta, f"{sid}.json")
        with open(alvo + ".tmp", "w", encoding="utf-8", newline="\n") as f:
            json.dump(P.clean_deep(doc), f, ensure_ascii=False, separators=(",", ":"))
        os.replace(alvo + ".tmp", alvo)
        n += 1
        time.sleep(0.3)
    os.makedirs(os.path.dirname(marca), exist_ok=True)
    with open(marca, "w", encoding="utf-8") as f:
        json.dump({"t": int(agora), "clubes": n}, f)
    P.log(f"janela da Série B: {n} clube(s) gravados")
    return n
