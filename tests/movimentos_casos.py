# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 3a251a7821 · Entre Linhas
"""Monitor de saídas (server/movimentos.py) e tarja de origem (server/origem.py), sem internet.
As manchetes são reais, de novembro e dezembro de 2026: cada armadilha daqui já apareceu de verdade.
Rodar: python -X utf8 tests/movimentos_casos.py"""
import json
import sys
import time
from datetime import date
from pathlib import Path
from types import SimpleNamespace

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "server"))
import movimentos as M  # noqa: E402
import origem as O  # noqa: E402

CLUBES = {"cruzeiro": ["Cruzeiro", "Raposa"], "flamengo": ["Flamengo", "Fla"], "fluminense": ["Fluminense", "Flu"], "corinthians": ["Corinthians", "Timão"],
          "atletico-mg": ["Atlético-MG", "Galo"], "athletico-pr": ["Athletico", "Furacão"], "gremio": ["Grêmio", "Gremio"], "vasco": ["Vasco"], "bahia": ["Bahia"],
          "coritiba": ["Coritiba", "Coxa"], "santos": ["Santos", "Peixe"], "mirassol": ["Mirassol"], "vitoria": ["Vitória"], "remo": ["Remo"], "bragantino": ["Bragantino"]}
M.P = SimpleNamespace(HEADLINE_NAMES=CLUBES, CLUBS=CLUBES, log=lambda *a: None, clean_deep=lambda x: x)
PC = M.nomes_clubes()
TODOS = {w for v in PC.values() for w in v}


def diz(titulo, nome, clube, completo=None, elenco=()):
    j = {"nome": nome, "nomeCompleto": completo or nome}
    ns = M.nomes_do_jogador(j, list(elenco))
    return M.classifica(titulo, ns, [*ns, M._n(j["nomeCompleto"])], PC[clube], TODOS)


# --- saída dada como fato
for titulo, nome, clube in [
    ("Cruzeiro anuncia saída do lateral-direito Fagner", "Fagner", "cruzeiro"),
    ("Cruzeiro anuncia saída de Fagner e renovação de contrato de William", "Fagner", "cruzeiro"),
    ("Cruzeiro renova com William e Fagner se despede", "Fagner", "cruzeiro"),
    ("Fagner não renova com Cruzeiro e puxa fila de saídas para 2027", "Fagner", "cruzeiro"),
    ("Agora ex-Cruzeiro, Fagner revela mágoa com saída do Corinthians: \"Chateou\"", "Fagner", "cruzeiro"),
    ("Fluminense anuncia saída do meia Ganso, que fica livre no mercado", "Ganso", "fluminense"),
    ("Sem acordo para renovação de contrato, Pavón deixa o Grêmio; veja provável destino", "Cristian Pavón", "gremio"),
    ("Jair recusa proposta de renovação e se despede do Vasco", "Jair", "vasco"),
    ("Lavega, Keno e mais: Coritiba anuncia a saída de sete jogadores para 2027; veja a lista", "Keno", "coritiba"),
    ("Goleiro Santos não aceita corte salarial e deixa o Athletico", "Santos", "athletico-pr"),
    ("Santos define saída de Gabriel Menino, Lima e mais três jogadores", "Lima", "santos"),
    ("Bahia oficializa saída de Éverton Ribeiro e prepara despedida contra o Atlético-MG", "Éverton Ribeiro", "bahia"),
]:
    assert diz(titulo, nome, clube) == "saiu", (titulo, nome, diz(titulo, nome, clube))

# --- não é saída dele, ou não é deste clube, ou não é fato
for titulo, nome, clube in [
    ("Cruzeiro anuncia saída de Fagner e renovação de contrato de William", "William", "cruzeiro"),
    ("Cruzeiro renova contrato de William e oficializa saída de Fagner", "William", "cruzeiro"),
    ("Fim de uma Era: Hulk rescinde com o Atlético-MG e fica livre para assinar com o Fluminense", "Hulk", "fluminense"),
    ("Vitória rescinde com o atacante Carlos Eduardo, que vai jogar no Mirassol", "Carlos Eduardo", "mirassol"),
    ("Jadson se despede do Juventude para reforçar Athletico-PR; veja detalhes", "Jádson", "athletico-pr"),
    ("Fluminense confirma saída de Ganso, 'desejo' de Neymar para reforçar o Santos em 2027", "Neymar", "santos"),
    ("Remo anuncia saída de Alef Manga após discussão com capitão Marllon", "Marllon", "remo"),
    ("Remo confirma saída de Jajá e revela bastidor sobre Picco", "Leonel Picco", "remo"),
    ("Matheus Gonçalves se despede do Bragantino e projeta retorno ao Flamengo", "Bruno Gonçalves", "bragantino"),
    ("Yuri Alberto pede rescisão de contrato com Corinthians por atrasos de salários", "Yuri Alberto", "corinthians"),
    ("Cruzeiro encaminha saída de Fagner e busca reforço para a lateral", "Fagner", "cruzeiro"),
    ("Fluminense se despede da temporada com derrota para o Bragantino", "Ganso", "fluminense"),
    ("Cruzeiro anuncia saída de Vanessinha, jogadora com mais partidas na história do clube", "Wanessinha", "cruzeiro"),
    ("Grêmio se despede de Matheus Pereira", "Matheus", "gremio"),
]:
    assert diz(titulo, nome, clube) != "saiu", (titulo, nome)
assert diz("Corinthians consegue liminar e derruba rescisão do contrato de Yuri Alberto", "Yuri Alberto", "corinthians") == "contra"
assert diz("Cruzeiro renova contrato de William e oficializa saída de Fagner", "Fagner", "cruzeiro") == "saiu"

# --- destino
por = {k: v for k, v in PC.items() if k != "gremio"}
assert M.destino("Renato confirma acerto de Carlos Vinícius com o Vasco, e atacante se despede do Grêmio: 'Coração em paz'", ["carlos vinicius"], ["carlos vinicius"], por, TODOS) == "vasco"
assert M.destino("Pavón é anunciado pelo Talleres", ["pavon"], ["pavon"], por, TODOS) == "Talleres"
assert M.destino("Pavón deve assinar com o Talleres", ["pavon"], ["pavon"], por, TODOS) is None

# --- duas fontes: dois veículos de grupos diferentes, um deles dos principais
AGORA = time.time()


def nota(titulo, fonte, dias=3):
    return {"title": titulo, "source": fonte, "link": "https://exemplo", "ts": AGORA - dias * 86400}


def junta(*ns, nome="Fagner", clube="cruzeiro"):
    al = {k: v for k, v in PC.items() if k != clube}
    return M.decide(list(ns), lambda t: diz(t, nome, clube), lambda t: M.destino(t, [M._n(nome)], [M._n(nome)], al, TODOS), AGORA)


A, B = "Cruzeiro anuncia saída do lateral-direito Fagner", "Fagner não renova com Cruzeiro e puxa fila de saídas para 2027"
assert junta(nota(A, "UOL")) is None, "uma fonte só não basta"
assert junta(nota(A, "ge"), nota(B, "O GLOBO")) is None, "ge e O Globo são do mesmo grupo"
assert junta(nota(A, "Blog do Torcedor"), nota(B, "ge")) is None, "site desconhecido não conta"
assert junta(nota(A, "Rádio Itatiaia"), nota(B, "O Tempo")) is None, "falta um dos veículos principais"
r = junta(nota(A, "ESPN Brasil"), nota(B, "ge"))
assert r and r["livre"] and not r["destino"] and r["para"] is None and len(r["fontes"]) == 2, r
assert junta(nota(A, "ESPN Brasil", 60), nota(B, "ge", 60)) is None, "notícia velha não conta"
# a Justiça liberou e depois suspendeu: fica no elenco
assert junta(nota("Yuri Alberto deixa o Corinthians após decisão", "UOL", 5), nota("Yuri Alberto deixa o Corinthians de graça", "ESPN Brasil", 5),
             nota("Corinthians consegue liminar e derruba rescisão do contrato de Yuri Alberto", "ge", 2), nome="Yuri Alberto", clube="corinthians") is None
# voltou ao dono do passe no exterior: saiu, mas não está livre
v = junta(nota("Vasco anuncia saída de Cuesta, que volta para o Galatasaray", "ge"), nota("Vasco oficializa saída de Cuesta", "UOL"), nome="Cuesta", clube="vasco")
assert v and v["destino"] and M.tipo_de({**v}, {"tm": {"ct": "2026-12-31"}}) == "negociado"

# --- aplicar: livre sai do elenco e vira negociável; emprestado volta ao dono; contratado troca de clube
hoje = date.today().isoformat()


def jog(i, nome, **k):
    return {"id": i, "nome": nome, "valor": 1e6, "salario": 1e5, "num": "9", "min": 900, "jogos": 12, "idade": 30, "pos": "D", "emprestadoDe": None, **k}


def cenario():
    merc = {"cruzeiro": {"elenco": [jog("1", "Fagner"), jog("2", "William")], "emprestados": []},
            "coritiba": {"elenco": [jog("3", "Keno")], "emprestados": []},
            "fluminense": {"elenco": [], "emprestados": [{"id": "emp-keno", "espn": "3", "nome": "Keno", "clube": "Coritiba"}]},
            "gremio": {"elenco": [jog("4", "Carlos Vinícius")], "emprestados": []}, "vasco": {"elenco": [], "emprestados": []}}
    f = [{"f": "ge", "t": "x", "l": "https://x", "d": hoje}]
    est = {"clubes": {"cruzeiro": {"1": {"nome": "Fagner", "desde": hoje, "fontes": f, "livre": True, "para": None}},
                      "coritiba": {"3": {"nome": "Keno", "desde": hoje, "fontes": f, "livre": True, "para": None}},
                      "gremio": {"4": {"nome": "Carlos Vinícius", "desde": hoje, "fontes": f, "livre": False, "para": "vasco"}}}}
    return merc, est


merc, est = cenario()
livres = M.aplicar(merc, est)
ids = lambda c: [x["id"] for x in merc[c]["elenco"]]  # noqa: E731
assert [x["nome"] for x in livres] == ["Fagner"] and livres[0]["exClube"] == "cruzeiro" and ids("cruzeiro") == ["2"]
assert ids("coritiba") == [] and ids("fluminense") == ["3"] and not merc["fluminense"]["emprestados"], "emprestado volta ao dono, não vira livre"
assert ids("gremio") == [] and ids("vasco") == ["4"] and merc["vasco"]["elenco"][0]["chegou"]["de"] == "gremio" and merc["vasco"]["elenco"][0]["min"] == 0
# a rodada seguinte parte do cadastro da ESPN (que ainda lista todo mundo): dá o mesmo resultado, sem duplicar
merc2, _ = cenario()
merc = merc2
assert [x["nome"] for x in M.aplicar(merc, est)] == ["Fagner"] and ids("vasco") == ["4"] and ids("cruzeiro") == ["2"]
# jogou pelo clube depois da saída: a notícia não valia, volta
merc, est = cenario()
assert not M.aplicar(merc, est, apar={"cruzeiro": {"1": ["2099-01-01"]}}) and ids("cruzeiro") == ["1", "2"]

# --- origem
assert O.sem_sufixo("Cruzeiro U20") == "Cruzeiro" and O.sem_sufixo("Willem II") == "Willem II"
assert O.limpa_nome("Joinville-SC") == "Joinville" and O.limpa_nome("Cruzeiro-RS") == "Cruzeiro-RS" and O.limpa_nome("IDV") == "Independiente del Valle"
PR = {"15083": "6600", "14702": "2462", "16658": "609", "14807": "1023"}
tr = lambda *p: [[d, a, an, b, bn, None] for d, a, an, b, bn in p]  # noqa: E731
# "Inter U20" é o Internacional (pelas transferências), nunca a Inter de Milão
assert O.pelas_transferencias(tr(("2010-06-01", "15083", "Inter U20", "6600", "Internacional")), 1992, PR)[0] == "6600"
# jogador já rodado: a história começa tarde demais para dizer onde ele começou
assert O.pelas_transferencias(tr(("2013-01-01", "19956", "América-SE", "39074", "Botafogo-BA")), 1989, PR) is None
# clube de origem aos 16 e a base de outro: revelado por quem o promoveu
assert O.pelas_transferencias(tr(("2021-02-01", "35388", "River-PI", "14702", "Fluminense U17"), ("2023-01-01", "14702", "Fluminense U17", "2462", "Fluminense")), 2004, PR)[0] == "2462"
assert O.pela_carreira([{"c": "Clube X", "i": 2025}], 1995) is None, "carreira que começa aos 30 está incompleta"
rot = lambda c: {"cruzeiro": "Cria da Toca"}.get(c, "x")  # noqa: E731
m = {"cruzeiro": {"elenco": [{"id": "1", "nome": "Cria", "idade": 19, "base": {"clube": "cruzeiro"}}, {"id": "2", "nome": "Sem Fonte", "idade": 30},
                             {"id": "3", "nome": "Estrangeiro", "idade": 22}, {"id": "4", "nome": "De Fora", "idade": 25, "base": {"clube": "gremio"}}], "emprestados": []}}
O.aplicar(m, {"j": {}, "clubes": {}, "nomes": {}}, {"cruzeiro": {"3": [{"c": "Envigado", "i": date.today().year - 4, "l": "https://a.espncdn.com/x.png"}]}}, rot, conferidas={})
o = [j["origem"] for j in m["cruzeiro"]["elenco"]]
assert o[0]["r"] == "Cria da Toca" and o[0]["cria"] == 1 and o[0]["s"] == "cruzeiro"
assert o[1]["c"] is None and o[1]["r"] == "Origem não confirmada", "sem prova, não inventa clube"
assert o[2]["r"] == "Revelado pelo Envigado" and o[2]["l"], o[2]
assert o[3]["r"] == "Revelado pelo Grêmio" and o[3]["s"] == "gremio"

# --- os arquivos publicados
pasta = RAIZ / "dados" / "mercado"
livres = {str(x["id"]) for x in json.loads((pasta / "livres.json").read_text(encoding="utf-8"))["jogadores"]}
sem_tarja, com = [], 0
for cid in json.loads((pasta / "origens.json").read_text(encoding="utf-8"))["rotulos"]:
    d = json.loads((pasta / f"{cid}.json").read_text(encoding="utf-8"))
    ids = [str(j["id"]) for j in d["elenco"]]
    assert len(ids) == len(set(ids)), f"{cid}: jogador repetido no elenco"
    assert not livres & set(ids), f"{cid}: jogador livre ainda no elenco"
    for j in d["elenco"] + d["emprestados"]:
        if not (j.get("origem") or {}).get("r"):
            sem_tarja.append(f"{cid}:{j['nome']}")
        com += bool((j.get("origem") or {}).get("c"))
# ficha trocada por homônimo na ESPN (Luciano Rodríguez, 18/12/2026): nome e camisa batem, o ano de nascimento não
import placar_api as P  # noqa: E402
el = {"competicoes": {"x": {"clubes": {"609": {"jogadores": [["856143", "Luciano Rodríguez", "97", "CA", "2003-07-16"], ["1", "Kaio Jorge", "19", "CA", "2002-01-24"]]}}}}}
errado = {"id": "118688", "displayName": "Luciano Rodríguez", "jersey": "97", "dateOfBirth": "2007-03-15T07:00Z", "age": 19, "position": {"abbreviation": "D"}}
certo = {"id": "2", "displayName": "Kaio Jorge", "jersey": "19", "dateOfBirth": "2002-01-25T07:00Z", "age": 24, "position": {"abbreviation": "F"}}
outra = {**errado, "id": "3", "jersey": "37"}
assert P.MERC.corrige_homonimos("cruzeiro", [errado, certo, outra], el) == ["118688"]
assert errado["dateOfBirth"] == "2003-07-16" and errado["age"] >= 23 and errado["position"]["abbreviation"] == "F"
assert certo["dateOfBirth"] == "2002-01-25T07:00Z" and outra["age"] == 19

# fotos da base: só até 21 anos, nome com duas palavras ou apelido conferido; nome exato ganha do parecido
base = [{"txt": n, "alt": "", "src": f"https://clube/{i}.png"} for i, n in enumerate(["ISAAC", "ISAAC SOARES", "JOÃO PAULO", "FELIPE MACIEL"])]
garotos = {"a": {"nome": "Isaac Silva", "apelido": "Isaac", "idade": 18}, "b": {"nome": "João Paulo", "idade": 19}, "c": {"nome": "Felipe", "idade": 18}, "d": {"nome": "João Paulo", "idade": 30}}
assert P.FOTO.casar_base(base, garotos) == {"a": "https://clube/0.png", "b": "https://clube/2.png"}, P.FOTO.casar_base(base, garotos)

# homônimo no clube do empréstimo: o Gilberto do Palmeiras no Athletico é o Gilberto Junior (21), não o Gilberto (33)
glob = {"times": {"3458": {"nome": "Athletico-PR", "logo": "x", "lg": "bra.1", "jogadores": [["198761", "Gilberto", 33, "D", "bra", "", "3458", 12], ["361454", "Gilberto Junior", 21, "D", "bra", "", "3458", 2]]}}}
el2 = {"competicoes": {"x": {"clubes": {"679": {"nome": "Club Athletico Paranaense", "jogadores": [
    ["1093864", "Gilberto Junior", "2", "LD", "2005-03-27", ["Brazil"], 165, "D", "2026-01-07", ["Sociedade Esportiva Palmeiras", None]],
    ["231614", "Gilberto", "12", "LD", "1993-03-07", ["Brazil"], 181, "D", "2026-07-01", ["Joined from Esporte Clube Bahia; date: 01/07/2026; fee: free transfer", None]]]}}}}}
assert P.MERC._acha_global("Gilberto", "D", glob, "Athletico Paranaense", "Palmeiras", el2)["id"] == "361454"
assert P.MERC._acha_global("Gilberto", "D", glob, "Athletico Paranaense", "Bahia", el2)["id"] == "198761"

# escudos do próprio site: homônimo de clube, endereço externo e o clube do histórico do jogador
import escudos_locais as EL  # noqa: E402
EL._cad[0] = {"url": {"https://w/x.png": "img/escudos/clubes/x.webp"}, "nome": {"sampaio correa rj": "img/escudos/clubes/rj.webp"}, "clube": {"7|nacional": "img/a.webp", "*|iraty": "img/i.webp"}}
assert EL.competicao({"a": [{"nome": "Sampaio Correa RJ", "logo": "https://w/x.png"}, {"nome": "Outro", "logo": "https://w/x.png"}, {"nome": "Bahia", "clube": "bahia", "logo": None}]}) == {
    "a": [{"nome": "Sampaio Correa RJ", "logo": "img/escudos/clubes/rj.webp"}, {"nome": "Outro", "logo": "img/escudos/clubes/x.webp"}, {"nome": "Bahia", "clube": "bahia", "logo": None}]}
assert EL.trecho({"c": "Nacional", "l": None}, "7")["l"] == "img/a.webp" and EL.trecho({"c": "Nacional", "l": None}, "8")["l"] is None
EL._cad[0] = None
cad = EL.cadastro()
faltam = {v for k in ("url", "nome", "clube") for v in cad[k].values() if not (RAIZ / v).exists()}
assert not faltam, f"escudo no cadastro sem arquivo: {sorted(faltam)[:5]}"

# sem nenhuma tarja: os dados são de uma rodada do robô anterior a esta função; a próxima preenche
assert not sem_tarja or not com, f"sem tarja: {sem_tarja[:10]}"
print(f"monitor de saídas e origem: tudo certo ({len(livres)} livres no mercado, {com} jogadores com clube revelador)")
