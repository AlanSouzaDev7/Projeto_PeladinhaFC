# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 43ba096ae5 · Entre Linhas
"""Entre Linhas — segunda fonte das ligas de fora: a tabela da ESPN conferida com a do TheSportsDB.

O TheSportsDB é uma base aberta e gratuita (chave pública de testes "123", até 30 pedidos por minuto). Uma liga é conferida
a cada CONFERE_H horas, no máximo LIGAS_POR_RODADA por rodada do robô, com pausa entre os pedidos.

Como confere: cada clube da ESPN é casado com o do TheSportsDB pelo nome (sem acento, sem "FC", "CF"...). Só entra na
conta o clube com o MESMO número de jogos nas duas fontes (a outra base pode estar uma rodada atrás: isso não é erro).
  conferida    pontos, gols pró e gols contra iguais em todos os clubes comparados (pelo menos 3/4 dos que a outra base
               mandou: com a chave pública ela manda só os 5 primeiros, então o selo diz quantos foram conferidos);
  divergente   algum clube com pontos ou gols diferentes: a lista vai para o selo da tabela e para os robôs de manutenção;
  pendente     a outra base está atrasada (menos de 3/4 dos clubes dela com os mesmos jogos): nada aparece no site.
Saída: dados/ligas/conferencia.json {liga: {"fonte", "status", "conferidos", "quando", "divergencias", "lido"}}; o robô das
ligas copia o da liga para o campo "validacao" do arquivo dela (o mesmo selo das Séries B, C e D conferidas com o ge).
"""
import json
import re
import time
import unicodedata

P = None  # placar_api
LM = None  # ligas_mundo

BASE = "https://www.thesportsdb.com/api/v1/json/123"
CONFERE_H = 6
LIGAS_POR_RODADA = 3
PAUSA = 4  # segundos entre pedidos (o limite da chave pública é de 30 por minuto; folga para os outros robôs)
# liga do site -> (id no TheSportsDB, temporada no formato de lá: "2026-2027" na Europa, "2026" nas de ano civil)
TSDB = {"premier-league": (4328, "eu"), "championship": (4329, "eu"), "laliga": (4335, "eu"), "laliga-2": (4400, "eu"), "serie-a-italia": (4332, "eu"),
        "serie-b-italia": (4394, "eu"), "bundesliga": (4331, "eu"), "bundesliga-2": (4399, "eu"), "ligue-1": (4334, "eu"), "ligue-2": (4401, "eu"),
        "liga-portugal": (4344, "eu"), "saudi-pro-league": (4668, "eu"), "mls": (4346, "ano")}
# fora da conferência: a liga argentina (a ESPN mostra a tabela do ano e o TheSportsDB a das zonas do torneio em curso,
# que não se comparam), a USL e a Primera Nacional (sem tabela no TheSportsDB)
TIRA = re.compile(r"\b(fc|cf|afc|sc|ac|ssc|as|us|cd|ud|sd|rc|rcd|club|de|calcio|1|fsv|vfb|vfl|tsg|sv|bv|bsc|ogc|stade|sporting|real|cp)\b")


def norm(n):
    t = "".join(c for c in unicodedata.normalize("NFKD", str(n or "")) if not unicodedata.combining(c)).lower()
    t = re.sub(r"[^a-z0-9 ]", " ", t.replace("&", " "))
    return " ".join(TIRA.sub(" ", t).split())


def casa(espn, outra):
    """Casa cada clube da ESPN com um da outra base: nome igual; senão, o que tem mais palavras em comum (ao menos uma de 4+ letras)."""
    livres = {norm(r["strTeam"]): r for r in outra}
    par = {}
    for r in espn:
        n = norm(r["original"])
        if n in livres:
            par[r["id"]] = livres.pop(n)
    for r in espn:
        if r["id"] in par:
            continue
        a = {w for w in norm(r["original"]).split() if len(w) >= 4}
        melhor = max(livres.items(), key=lambda kv: len(a & {w for w in kv[0].split() if len(w) >= 4}), default=None)
        if melhor and a & {w for w in melhor[0].split() if len(w) >= 4}:
            par[r["id"]] = livres.pop(melhor[0])
    return par


def compara(espn, outra):
    """(status, conferidos, divergências) entre as linhas da ESPN e as da outra base."""
    par = casa(espn, outra)
    num = lambda x: int(x) if str(x or "").lstrip("-").isdigit() else None
    mesmos, dif = 0, []
    for r in espn:
        o = par.get(r["id"])
        if not o or num(o.get("intPlayed")) != r["j"]:
            continue
        mesmos += 1
        p, gp, gc = num(o.get("intPoints")), num(o.get("intGoalsFor")), num(o.get("intGoalsAgainst"))
        if (p, gp, gc) != (r["p"], r["gp"], r["gc"]):
            dif.append(f"{r['nome']}: {r['p']} pts e {r['gp']}-{r['gc']} na ESPN, {p} pts e {gp}-{gc} no TheSportsDB")
    # a chave pública só devolve parte da tabela (os 5 primeiros): a conta é sobre o que a outra base mandou
    if mesmos < max(3, 0.75 * min(len(espn), len(outra))):
        return "pendente", mesmos, dif
    return ("divergente" if dif else "conferida"), mesmos, dif


def temporada(tipo, agora):
    a = int(time.strftime("%Y", time.gmtime(agora)))
    if tipo == "ano":
        return str(a)
    return f"{a}-{a + 1}" if int(time.strftime("%m", time.gmtime(agora))) >= 7 else f"{a - 1}-{a}"


def atualizar(agora=None):
    agora = agora or time.time()
    pub = LM.publicado("conferencia") or {}
    original = {pt: en for en, pt in LM.NOMES.items()}
    fila = sorted((lid for lid in TSDB if agora - ((pub.get(lid) or {}).get("lido") or 0) > CONFERE_H * 3600),
                  key=lambda lid: (pub.get(lid) or {}).get("lido") or 0)[:LIGAS_POR_RODADA]
    mudou = False
    for lid in fila:
        d = LM.publicado(lid)
        if not d.get("geral"):
            continue
        tid, tipo = TSDB[lid]
        try:
            time.sleep(PAUSA)
            r = json.loads(P.get(f"{BASE}/lookuptable.php?l={tid}&s={temporada(tipo, agora)}"))
        except Exception as ex:
            P.log("conferência", lid, ex)
            continue
        outra = r.get("table") or []
        # liga com mais de um grupo (MLS em conferências): a tabela de lá também vem em grupos; compara tudo junto
        linhas = [{**x, "original": original.get(x["nome"], x["nome"])} for g in (d.get("grupos") or []) for x in g["linhas"]] or \
                 [{**x, "original": original.get(x["nome"], x["nome"])} for x in d["geral"]]
        if not outra:
            pub[lid] = {"fonte": "TheSportsDB", "status": "pendente", "lido": int(agora)}
            mudou = True
            continue
        st, n, dif = compara(linhas, outra)
        # histórico por rodada (o maior número de jogos da tabela): o aceite da liga pede 3 rodadas conferidas (plano 7.6)
        rodada = max((x.get("j") or 0) for x in linhas)
        hist = [h for h in (pub.get(lid) or {}).get("historico") or [] if h["rodada"] != rodada or st == "pendente"]
        if st != "pendente":
            hist.append({"rodada": rodada, "status": st, "quando": int(agora)})
        hist = sorted(hist, key=lambda h: h["rodada"])[-12:]
        boas = sorted({h["rodada"] for h in hist if h["status"] == "conferida"})
        pub[lid] = {"fonte": "TheSportsDB", "status": st, "conferidos": n, "quando": time.strftime("%d/%m às %H:%M", time.gmtime(agora - 3 * 3600)),
                    "divergencias": dif[:8], "lido": int(agora), "historico": hist, "rodadasConferidas": boas,
                    "tresRodadas": len(boas) >= 3 and not any(h["status"] == "divergente" for h in hist if h["rodada"] >= boas[-3])}
        mudou = True
        P.log(f"conferência {lid}: {st}, {n} clubes comparados, {len(dif)} diferença(s)")
    if mudou:
        LM.grava("conferencia", pub)
    return pub


# ---------------------------------------------------------------------------
# Plano B: a ESPN não respondeu para uma liga com jogo de hoje ou de ontem ainda aberto no site. Os resultados finais desses
# dias vêm do TheSportsDB (jogos do dia, por liga) e entram nos jogos já publicados, casados pela data e pelos dois nomes.
# Só placar final ("FT"): nada de lance, minuto ou tabela (a tabela volta a ser a da ESPN na rodada seguinte).
# ---------------------------------------------------------------------------
FINAL = {"FT", "AET", "PEN", "MATCH FINISHED", "FINISHED"}


def plano_b(lid, d, agora=None):
    """Devolve quantos jogos do arquivo publicado `d` ganharam o placar final pela fonte reserva (e altera `d`)."""
    agora = agora or time.time()
    if lid not in TSDB or not d.get("jogos"):
        return 0
    original = {pt: en for en, pt in LM.NOMES.items()}
    dias = {time.strftime("%Y-%m-%d", time.gmtime(agora - h * 3600)) for h in (3, 27)}
    abertos = [j for j in d["jogos"] if j["data"] in dias and j["estado"] != "post"]
    if not abertos:
        return 0
    n = 0
    for dia in sorted(dias):
        try:
            time.sleep(PAUSA)
            evs = json.loads(P.get(f"{BASE}/eventsday.php?d={dia}&l={TSDB[lid][0]}")).get("events") or []
        except Exception as ex:
            P.log("plano B", lid, dia, ex)
            continue
        for e in evs:
            if str(e.get("strStatus") or "").upper() not in FINAL or e.get("intHomeScore") in (None, "") or e.get("intAwayScore") in (None, ""):
                continue
            for j in abertos:
                if j["estado"] == "post":
                    continue
                c = norm(original.get(j["casa"]["nome"], j["casa"]["nome"])) == norm(e.get("strHomeTeam")) or casa([{"id": "c", "original": original.get(j["casa"]["nome"], j["casa"]["nome"])}], [{"strTeam": e.get("strHomeTeam")}])
                f = norm(original.get(j["fora"]["nome"], j["fora"]["nome"])) == norm(e.get("strAwayTeam")) or casa([{"id": "f", "original": original.get(j["fora"]["nome"], j["fora"]["nome"])}], [{"strTeam": e.get("strAwayTeam")}])
                if c and f:
                    j["casa"]["gols"], j["fora"]["gols"] = int(e["intHomeScore"]), int(e["intAwayScore"])
                    j["casa"]["venceu"], j["fora"]["venceu"] = j["casa"]["gols"] > j["fora"]["gols"], j["fora"]["gols"] > j["casa"]["gols"]
                    j["estado"], j["relogio"], j["reserva"] = "post", "Fim", "TheSportsDB"
                    n += 1
                    break
    if n:
        d["fonte"] = re.sub(r" · placares de reserva: TheSportsDB$", "", d.get("fonte") or "") + " · placares de reserva: TheSportsDB"
        P.log(f"plano B {lid}: {n} placar(es) final(is) pelo TheSportsDB (a ESPN não respondeu)")
    return n
