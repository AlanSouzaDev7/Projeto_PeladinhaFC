# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 372058ff3b · Entre Linhas
"""Ligas de fora do Brasil (server/ligas_mundo.py): rodadas, vagas da tabela, fases e troca de temporada. Sem internet.
Uso: python -X utf8 tests/ligas_mundo_casos.py"""
import os
import re
import sys
import time

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "server"))
import placar_api as a  # noqa: E402
import ligas_mundo as L  # noqa: E402

L.P = a
ok = 0


def caso(nome, certo):
    global ok
    assert certo, nome
    ok += 1
    print("ok ", nome)


def jogo(i, casa, fora, data, estado="post"):
    return {"id": str(i), "data": data, "hora": "12:00", "estado": estado, "casa": {"id": casa, "nome": casa}, "fora": {"id": fora, "nome": fora}}


def turno_returno(n):
    """Tabela de pontos corridos de n clubes (método do círculo), rodada r na semana r."""
    t, rodadas = [str(x) for x in range(n)], []
    for _ in range(n - 1):
        rodadas.append([(t[i], t[-1 - i]) for i in range(n // 2)])
        t = [t[0], t[-1]] + t[1:-1]
    rodadas += [[(b, c) for c, b in r] for r in rodadas]
    return rodadas


def data(r, mais=0):
    return f"2026-{8 + (r * 7 + mais) // 28:02d}-{1 + (r * 7 + mais) % 28:02d}"


def valido(js):
    por = {}
    for j in js:
        for t in (j["casa"]["id"], j["fora"]["id"]):
            if (t, j["rodada"]) in por:
                return False
            por[(t, j["rodada"])] = 1
    return True


# 1) ids da ESPN em ordem de rodada (LaLiga, Bundesliga...): vale a rodada oficial, mesmo com jogo adiado para o fim
R = turno_returno(6)
js, i = [], 1000
for r, l in enumerate(R):
    for c, f in l:
        js.append(jogo(i, c, f, data(r) if (r, c) != (1, R[1][0][0]) else data(9)))  # um jogo da 2ª rodada adiado para depois da última
        i += 1
L.rodadas(js)
adiado = next(j for j in js if j["casa"]["id"] == R[1][0][0] and j["data"] == data(9))
caso("ids em ordem de rodada: o adiado fica na rodada de origem", adiado["rodada"] == 2 and valido(js) and max(j["rodada"] for j in js) == 10)

# 2) sem a ordem dos ids: pela data, com o adiado encaixado sem repetir clube na rodada
for j in js:
    j["id"] = f"x{j['id']}"
L.rodadas(js)
caso("sem a ordem dos ids: ninguém joga duas vezes na mesma rodada", valido(js) and max(j["rodada"] for j in js) == 10)
caso("sem a ordem dos ids: cada rodada com 3 jogos", all(sum(1 for j in js if j["rodada"] == r) == 3 for r in range(1, 11)))

# 3) dois jogos da MESMA rodada adiados para semanas diferentes (o caso que o método simples errava)
js = []
for r, l in enumerate(R):
    for k, (c, f) in enumerate(l):
        d = data(r)
        if r == 3 and k == 0:
            d = data(r, 3)  # meio de semana seguinte
        if r == 3 and k == 1:
            d = data(r + 4, 3)
        js.append(jogo(f"y{r}-{k}", c, f, d))
L.rodadas(js)
caso("dois adiados da mesma rodada: o calendário continua com 10 rodadas", valido(js) and max(j["rodada"] for j in js) == 10)

# 4) vagas da tabela
z = L.zonas_da_tabela([(1, "Champions League"), (2, "Champions League"), (5, "Europa League"), (6, "Conference League qualifying"),
                       (16, "Relegation playoff"), (17, "Relegation"), (18, "Relegation"), (9, "texto que ninguém conhece")])
caso("vagas: posições seguidas juntam numa faixa", z[0] == [1, 2, "lib", "Champions League"] and [17, 18, "queda", "Rebaixamento"] in z)
caso("vagas: repescagem contra a queda tem cor própria", [16, 16, "risco", "Repescagem contra a queda"] in z)
caso("vagas: texto desconhecido não ganha cor inventada", not any(x[0] == 9 for x in z))
caso("vagas: acesso direto e playoffs do acesso", L.vaga("Promotion")[0] == "acesso" and L.vaga("Promotion playoffs")[0] == "pre")

# 5) nomes das fases
caso("fase: Clausura e mata-mata", L.nome_fase("clausura---quarterfinals") == "Clausura · quartas de final" and L.nome_fase("torneo-apertura") == "Apertura")
caso("fase: playoffs da MLS em português", L.nome_fase("eastern-conference-playoffs---wild-card") == "Playoffs Leste · repescagem")

# 6) troca de temporada
velha = {"inicio": "2026-02-21", "jogos": [jogo(1, "a", "b", "2026-12-06")]}
nova = {"inicio": "2027-02-20", "jogos": [jogo(2, "a", "b", "2027-02-20", "pre")]}
L._hoje = lambda desloca_h=0: "2026-12-20" if not desloca_h else ("2027-01-04" if desloca_h > 0 else "2026-12-19")
caso("temporada nova longe de começar: fica a que terminou", L.fica_a_anterior(nova, velha))
L._hoje = lambda desloca_h=0: "2027-02-10" if not desloca_h else ("2027-02-25" if desloca_h > 0 else "2027-02-09")
caso("a 15 dias do 1º jogo: entra a nova", not L.fica_a_anterior(nova, velha))

# 7) cadastro igual ao do site, sem nome de jogador trocado
js_ligas = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "js", "ligas.js"), encoding="utf-8").read()
no_site = dict(re.findall(r'id: "([a-z0-9-]+)", nome: "[^"]+", divisao: \d, clubes: \d+, espn: "([a-z.0-9]+)"', js_ligas))
caso("cada liga do robô existe no site com o mesmo código da ESPN", all(no_site.get(k) == v["lg"] for k, v in L.LIGAS.items()))
d = {"geral": [{"nome": "Bayern Munich", "logo": "x"}], "artilharia": [{"nome": "Harry Kane", "timeNome": "Bayern Munich", "atleta": "1"}]}
L.nomes(d)
caso("nomes: clube em português, jogador intacto", d["geral"][0]["nome"] == "Bayern de Munique" and d["artilharia"][0] == {"nome": "Harry Kane", "timeNome": "Bayern de Munique", "atleta": "1"})
caso("nomes: nenhum nome repetido para clubes diferentes", len(set(L.NOMES.values())) == len(L.NOMES))
# id do site: nome longo corta no fim de uma palavra, com até 30 letras
_pub, _res = L.publicado, L._reservados
L.publicado = lambda k: {"ids": {}} if k == "clubes" else ({"geral": [{"id": "17830", "nome": "Colorado Springs Switchbacks FC"}]} if k == "usl-championship" else {"geral": []})
L._reservados = lambda: set()
_ids = L.ids_do_site()
L.publicado, L._reservados = _pub, _res
caso("ids: nome longo corta no fim de uma palavra", _ids.get("17830") == "colorado-springs-switchbacks")

# 8) copas: nomes das fases e quando a copa está encerrada (sem internet: a coleta é trocada por uma lista fixa)
caso("copas: fases em português", [L.fase_copa(x) for x in ("2026-27-round-of-32", "5th-round", "eighth-round", "league-phase", "2026-italian-supercoppa", "preliminary-round", "semifinals")]
     == ["16 avos de final", "5ª fase", "8ª fase", "Fase de liga", "Final", "Fase preliminar", "Semifinal"])
caso("copas: cada uma com país, tipo e código da ESPN", all(v["tipo"] in ("mata", "copa") and v["lg"] and v["pais"] for v in L.COPAS.values()))
js_mundo = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "js", "mundo.js"), encoding="utf-8").read()
no_mundo = dict(re.findall(r'"([a-z0-9-]+)": \["[^"]+", "[a-z-]+", "(?:mata|copa)", "([a-z0-9._]+)"', js_mundo))
caso("copas: as do robô são as do site, com o mesmo código da ESPN", no_mundo == {k: v["lg"] for k, v in L.COPAS.items()})


def com_jogos(js):
    L.coleta = lambda cid, lg: (js, {}, (js[0]["data"], js[-1]["data"]))
    L.COMP.noticias = lambda *_: []
    L.COMP.tabelas = lambda lg, jogos: []
    return L.montar_copa("fa-cup")


def mj(i, casa, fora, data, fase, gc, gf, estado="post"):
    j = jogo(i, casa, fora, data, estado)
    j.update({"fase": fase, "lances": [], "grupo": None})
    j["casa"].update({"gols": gc, "pen": None, "venceu": gc > gf, "clube": None, "abrev": casa, "logo": None})
    j["fora"].update({"gols": gf, "pen": None, "venceu": gf > gc, "clube": None, "abrev": fora, "logo": None})
    return j


_col, _not, _tab = L.coleta, L.COMP.noticias, L.COMP.tabelas
L._hoje = lambda desloca_h=0: "2026-12-20" if not desloca_h else ("2027-01-04" if desloca_h > 0 else "2026-11-05")
d = com_jogos([mj(1, "a", "b", "2026-12-01", "semifinals", 2, 0), mj(2, "c", "d", "2026-12-01", "semifinals", 1, 0), mj(3, "a", "c", "2026-12-14", "final", 1, 3)])
caso("copa com final decidida: encerrada, campeão é quem venceu a final", d["encerrado"] and d["campeao"]["id"] == "c" and d["fases"][-1]["rotulo"] == "Final")
d = com_jogos([mj(1, "a", "b", "2026-12-10", "league-phase", 1, 0), mj(2, "a", "c", "2026-12-14", "league-phase", 1, 1), mj(3, "b", "c", "2026-12-17", "league-phase", 0, 2),
               mj(4, "c", "a", "2026-12-17", "league-phase", 0, 0)])
caso("copa parada entre fases (mata-mata ainda sem sorteio): não aparece encerrada", not d["encerrado"] and "a definir" in d["faseAtual"])
L.coleta, L.COMP.noticias, L.COMP.tabelas = _col, _not, _tab

# 9) segunda fonte (server/conferencia_ligas.py): casa os nomes e só compara clube com os mesmos jogos
import conferencia_ligas as CF  # noqa: E402
import json as _json  # noqa: E402
espn = [{"id": "1", "nome": "Bayern de Munique", "original": "Bayern Munich", "j": 15, "p": 38, "gp": 40, "gc": 10},
        {"id": "2", "nome": "Leverkusen", "original": "Bayer Leverkusen", "j": 15, "p": 30, "gp": 30, "gc": 15},
        {"id": "3", "nome": "Mainz", "original": "Mainz", "j": 15, "p": 20, "gp": 20, "gc": 20},
        {"id": "4", "nome": "St. Pauli", "original": "St. Pauli", "j": 15, "p": 15, "gp": 15, "gc": 25}]
outra = [{"strTeam": "Bayern Munich", "intPlayed": "15", "intPoints": "38", "intGoalsFor": "40", "intGoalsAgainst": "10"},
         {"strTeam": "Bayer Leverkusen", "intPlayed": "15", "intPoints": "30", "intGoalsFor": "30", "intGoalsAgainst": "15"},
         {"strTeam": "FSV Mainz 05", "intPlayed": "15", "intPoints": "20", "intGoalsFor": "20", "intGoalsAgainst": "20"},
         {"strTeam": "FC St. Pauli", "intPlayed": "15", "intPoints": "15", "intGoalsFor": "15", "intGoalsAgainst": "25"}]
caso("conferência: nomes diferentes casam (FSV Mainz 05, FC St. Pauli)", len(CF.casa(espn, outra)) == 4)
caso("conferência: tudo igual é conferida", CF.compara(espn, outra)[0] == "conferida")
outra[0]["intPoints"] = "37"
st, n, dif = CF.compara(espn, outra)
caso("conferência: ponto diferente é divergente, com o clube na lista", st == "divergente" and "Bayern de Munique" in dif[0])
for o2 in outra:
    o2["intPlayed"] = "14"
caso("conferência: outra base uma rodada atrás fica pendente, sem acusar erro", CF.compara(espn, outra)[0] == "pendente")
# 3 rodadas conferidas: o histórico guarda uma leitura por rodada e o aceite sai na 3ª rodada sem diferença
_get2, _pub2, _grava2 = a.get, L.publicado, L.grava
estado_conf = {"conferencia": {}}
L.publicado = lambda k: estado_conf.get(k) or ({"geral": [dict(r) for r in espn]} if k == "bundesliga" else {})
L.grava = lambda k, v: estado_conf.__setitem__(k, v)
CF.P, CF.LM, CF.PAUSA = a, L, 0
_tsdb = CF.TSDB
CF.TSDB = {"bundesliga": (4331, "eu")}
for j in (13, 14, 15):
    for r in espn:
        r["j"] = j
    tabela_ok = [{"strTeam": r["original"], "intPlayed": str(j), "intPoints": str(r["p"]), "intGoalsFor": str(r["gp"]), "intGoalsAgainst": str(r["gc"])} for r in espn]
    a.get = lambda url, _t=tabela_ok, **k: _json.dumps({"table": _t}).encode()
    if "bundesliga" in estado_conf["conferencia"]:
        estado_conf["conferencia"]["bundesliga"]["lido"] = 0
    CF.atualizar(agora=1_800_000_000 + j * 86400)
v = estado_conf["conferencia"]["bundesliga"]
caso("3 rodadas: o histórico marca as rodadas conferidas e o aceite", v["rodadasConferidas"] == [13, 14, 15] and v["tresRodadas"])
a.get, L.publicado, L.grava, CF.TSDB = _get2, _pub2, _grava2, _tsdb
# plano B: a ESPN caiu; o placar final do jogo de hoje vem da fonte reserva, casado pela data e pelos nomes
CF.P, CF.LM, CF.PAUSA = a, L, 0
_get = a.get
a.get = lambda url, **k: _json.dumps({"events": [{"strStatus": "FT", "strHomeTeam": "FSV Mainz 05", "strAwayTeam": "Bayern Munich", "intHomeScore": "1", "intAwayScore": "3"}]}).encode()
hoje = time.strftime("%Y-%m-%d", time.gmtime(time.time() - 3 * 3600))
pub = {"fonte": "ESPN", "jogos": [{"data": hoje, "estado": "in", "relogio": "80'", "casa": {"nome": "Mainz", "gols": 1}, "fora": {"nome": "Bayern de Munique", "gols": 2}}]}
n_pb = CF.plano_b("bundesliga", pub)
a.get = _get
caso("plano B: placar final da fonte reserva entra no jogo aberto", n_pb == 1 and pub["jogos"][0]["estado"] == "post" and pub["jogos"][0]["fora"]["gols"] == 3 and "reserva" in pub["fonte"])
print(f"\n{ok} casos das ligas de fora passaram")
