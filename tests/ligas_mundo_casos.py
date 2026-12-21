# © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins.
"""Ligas de fora do Brasil (server/ligas_mundo.py): rodadas, vagas da tabela, fases e troca de temporada. Sem internet.
Uso: python -X utf8 tests/ligas_mundo_casos.py"""
import os
import re
import sys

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
print(f"\n{ok} casos das ligas de fora passaram")
