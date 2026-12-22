# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 07c79496c4 · Entre Linhas
"""Entre Linhas — escalação do último jogo de cada clube das outras competições (Bora pro jogo).

A prancheta do Bora pro jogo usa os elencos da Série A (js/squads.js). Para os clubes das Séries B, C e D, da Copa do
Brasil, dos estaduais, da Libertadores e da Sul-Americana, este módulo lê na ESPN a súmula (rosters) do jogo mais
recente de cada clube já encerrado: os 11 titulares com a posição no campo (formationPlace, o mesmo número da Opta que
a prancheta usa), o esquema tático, os reservas e os números de cada um.
Jogo encerrado não muda: a súmula fica guardada para sempre (server/cache/escal-comp.json) e só o jogo novo de cada
clube é lido; no máximo 60 súmulas por rodada do robô, para ser educado com a ESPN.
Saída: js/escalacoes-comp.js (window.ESCALACOES_COMP) e dados/escalacoes-comp.json.
"""
import json
import os
import time

P = None  # módulo placar_api, ligado em placar_api.py
SB = "https://site.api.espn.com/apis/site/v2/sports/soccer"
POR_RODADA = 60


def _cache():
    return os.path.join(P.ROOT, "server", "cache", "escal-comp.json")


def publicado():
    """O js/escalacoes-comp.js publicado (o que o site mostra hoje)."""
    try:
        txt = open(os.path.join(P.ROOT, "js", "escalacoes-comp.js"), encoding="utf-8").read()
        return json.loads(txt[txt.index("=", txt.index("window.ESCALACOES_COMP")) + 1:].strip().rstrip(";")).get("times", {})
    except (OSError, ValueError):
        return {}


def _ler():
    try:
        return json.load(open(_cache(), encoding="utf-8"))
    except (OSError, ValueError):
        pass
    # sem o cache (rodada nova no GitHub Actions): as súmulas já lidas saem do arquivo publicado (cada clube guarda o
    # jogo de onde veio), e só os jogos novos são baixados
    sumulas = {}
    for k, t in publicado().items():
        if t.get("jogo"):
            sumulas.setdefault(t["jogo"], {})[k] = {c: t[c] for c in ("formation", "xi", "bench", "jogadores") if c in t}
    return {"sumulas": sumulas}


def _gravar(d):
    os.makedirs(os.path.dirname(_cache()), exist_ok=True)
    tmp = _cache() + ".tmp"
    json.dump(d, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, _cache())


def grupo(pos):
    p = str(pos or "").upper()
    if p in ("G", "GK"):
        return "G"
    if p.startswith(("CD", "CB", "LB", "RB", "D", "SW", "LWB", "RWB")):
        return "D"
    if p.startswith(("F", "CF", "ST", "LW", "RW", "S")) and p != "SUB":
        return "F"
    return "M"


def le_sumula(sumula):
    """{team_id: {formation, xi:[[place, id]], bench:[ids], jogadores:[[n, nome, grupo, None, id]]}} de uma súmula da ESPN."""
    out = {}
    for r in (sumula or {}).get("rosters") or []:
        tid = str((r.get("team") or {}).get("id") or "")
        ros = r.get("roster") or []
        if not tid or len([x for x in ros if x.get("starter")]) < 11:
            continue
        xi, bench, jog = [], [], []
        for x in ros:
            a = x.get("athlete") or {}
            aid = str(a.get("id") or "")
            if not aid:
                continue
            n = int(x["jersey"]) if str(x.get("jersey") or "").isdigit() else None
            pos = (x.get("position") or {}).get("abbreviation")
            jog.append([n, P.clean_text(a.get("displayName") or a.get("fullName") or "", 40), grupo(pos) if x.get("starter") else ("G" if pos == "G" else "M"), None, aid])
            if x.get("starter") and x.get("formationPlace"):
                xi.append([int(x["formationPlace"]), aid])
            elif not x.get("starter"):
                bench.append(aid)
        out[tid] = {"formation": str(r.get("formation") or "").strip(), "xi": xi, "bench": bench[:12], "jogadores": jog}
    return out


def atualizar(competicoes):
    cache = _ler()
    sumulas = cache.setdefault("sumulas", {})
    ultimo = {}  # team_id -> (data, jogo, comp, adversário)
    linhas = {}
    for cid, d in (competicoes or {}).items():
        for r in (d or {}).get("geral") or []:
            if r.get("j"):
                linhas.setdefault(str(r["id"]), {"comp": cid, "j": r["j"], "gp": r.get("gp", 0), "gc": r.get("gc", 0), "p": r.get("p", 0), "nome": r.get("nome")})
        for j in (d or {}).get("jogos") or []:
            if j.get("estado") != "post" or not str(j.get("id", "")).isdigit():
                continue
            for lado, outro in (("casa", "fora"), ("fora", "casa")):
                t = j[lado]
                k = str(t.get("id"))
                if not k.isdigit():
                    continue
                if k not in ultimo or (j["data"], j["id"]) > ultimo[k][:2]:
                    ultimo[k] = (j["data"], j["id"], cid, j.get("lg"), j[outro].get("nome"), t.get("nome"), t.get("clube"))
    lidas = 0
    for k, (data, jid, cid, lg, vs, nome, _) in sorted(ultimo.items(), key=lambda kv: kv[1][0], reverse=True):
        if jid in sumulas or lidas >= POR_RODADA or not lg:
            continue
        try:
            s = json.loads(P.get(f"{SB}/{lg}/summary?event={jid}", timeout=20))
            sumulas[jid] = le_sumula(s)
        except Exception as ex:
            P.log("escalação do jogo", jid, ex)
            sumulas[jid] = {}
        lidas += 1
        time.sleep(0.3)
    times = {}
    anterior = publicado()
    for k, (data, jid, cid, lg, vs, nome, clube) in ultimo.items():
        e = (sumulas.get(jid) or {}).get(k)
        if not e or len(e["xi"]) < 11:
            # súmula do último jogo ainda não lida (limite por rodada) ou sem escalação: fica a escalação publicada antes
            if anterior.get(k):
                times[k] = anterior[k]
            continue
        st = linhas.get(k) or {}
        pct = round(100 * st.get("p", 0) / (3 * st["j"])) if st.get("j") else 50
        times[k] = {**e, "jogo": jid, "nome": nome, "clube": clube, "comp": cid, "data": data, "vs": vs, "j": st.get("j", 0), "gp": st.get("gp", 0), "gc": st.get("gc", 0), "pct": pct}
    _gravar(cache)
    if lidas:
        P.log(f"escalações das competições: {lidas} súmula(s) nova(s); {len(times)} clubes com o último time")
    return {"atualizado": time.strftime("%d/%m/%Y às %H:%M"), "fonte": "ESPN (súmula do último jogo de cada clube)", "times": times}


def gravar_js(dados):
    if not dados or not dados.get("times"):
        return
    txt = ("/* Entre Linhas · autor: Alan Evangelista De Souza Martins · A.E.S.M — escalação do último jogo de cada clube das outras competições "
           "(Bora pro jogo). Fonte: ESPN. Gerado por: python server/placar_api.py --snapshot */\n"
           "window.ESCALACOES_COMP = " + json.dumps(P.clean_deep(dados), ensure_ascii=False, separators=(",", ":")) + ";\n")
    open(os.path.join(P.ROOT, "js", "escalacoes-comp.js"), "w", encoding="utf-8", newline="\n").write(txt)
    P.log("escalações das competições gravadas em js/escalacoes-comp.js")
