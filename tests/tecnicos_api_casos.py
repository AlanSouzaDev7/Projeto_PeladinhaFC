# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura c215949dbf · Entre Linhas
"""Casos da API dos técnicos (server/tecnicos_api.py): leitura da Wikipédia e das notícias, validação pelo site oficial
e a regra de troca (saída anunciada mantém o técnico até o novo ser anunciado).
Uso: python -X utf8 tests/tecnicos_api_casos.py"""
import os
import sys
import types

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "server"))
import tecnicos_api as T  # noqa: E402

falhas = 0


def caso(nome, ok, extra=""):
    global falhas
    print(("ok   " if ok else "FALHA"), nome, extra)
    falhas += 0 if ok else 1


# ---------- leitura ----------
w = T.campo_treinador("{{Info/Clube\n| treinador = {{bandeira|POR}} [[Artur Jorge (treinador, 1972)|Artur Jorge]]<ref>x</ref>\n| liga = Série A\n}}")
caso("campo treinador com bandeira e referência", w == {"nome": "Artur Jorge", "link": "Artur Jorge (treinador, 1972)", "vago": False, "interino": False}, str(w))
caso("cargo vago", T.campo_treinador("| treinador = ''vago''<ref>nota</ref>") == {"nome": None, "vago": True})
caso("interino", T.campo_treinador("| treinador = [[Fulano de Tal]] (interino)")["interino"])
caso("nome pelo sobrenome", T.tem_nome("Jardim se despede do Flamengo", "Leonardo Jardim") and not T.tem_nome("Jardim Botânico", "Leo"))
rss = """<rss><channel><item><title>NOTA OFICIAL - Saídas de José Boto, Leonardo Jardim e sua comissão técnica - Clube de Regatas do Flamengo</title>
<link>https://news.google.com/x</link><pubDate>Wed, 03 Dec 2026 12:00:00 GMT</pubDate><source url="https://www.flamengo.com.br">Clube de Regatas do Flamengo</source></item></channel></rss>"""
it = T.le_rss(rss)
caso("lê o RSS do Google Notícias", it and it[0]["data"] == "2026-12-03" and "Leonardo Jardim" in it[0]["titulo"], str(it))

# ---------- validação: site oficial primeiro; imprensa só com dois veículos ----------
respostas = {}
T.noticias = lambda consulta, dias=30, agora=None: respostas.get(consulta.split()[0], [])
T._get = lambda url, timeout=20: ""
F = {"nome": "Flamengo", "dominio": "flamengo.com.br", "site": "https://www.flamengo.com.br"}
respostas["site:flamengo.com.br"] = it
v = T.valida("flamengo", "Leonardo Jardim", F, "saida")
caso("saída confirmada pelo site oficial", v and v["por"] == "site oficial", str(v))
respostas.clear()
respostas['"Fulano'] = [{"titulo": "Flamengo anuncia Fulano Silva como novo técnico", "fonte": "ge", "data": "2026-12-10", "link": "a"}]
caso("imprensa com um veículo só: não confirma", T.valida("flamengo", "Fulano Silva", F, "chegada") is None)
respostas['"Fulano'].append({"titulo": "Fulano Silva é anunciado como técnico do Flamengo", "fonte": "ESPN Brasil", "data": "2026-12-10", "link": "b"})
v = T.valida("flamengo", "Fulano Silva", F, "chegada")
caso("imprensa com dois veículos: confirma (marcado como imprensa)", v and v["por"] == "imprensa" and len(v["fontes"]) == 2, str(v))

# ---------- a regra de troca ----------
atual = {"nome": "Leonardo Jardim", "desde": "2026-03-04", "status": "no-cargo"}
sim = lambda nome, tipo: {"por": "site oficial", "data": "2026-12-03", "link": "x"}  # noqa: E731
nao = lambda nome, tipo: None  # noqa: E731
novo, m = T.decide(atual, {"nome": None, "vago": True}, sim, "2026-12-07")
caso("saída anunciada: o técnico continua, marcado", novo["nome"] == "Leonardo Jardim" and novo["status"] == "saida-anunciada" and m)
novo2, m2 = T.decide(atual, {"nome": None, "vago": True}, nao, "2026-12-07")
caso("Wikipédia diz vago sem confirmação: nada muda", novo2 == atual and m2 is None)
novo3, m3 = T.decide(novo, {"nome": "Fulano Silva", "link": "Fulano Silva", "vago": False}, nao, "2026-12-09")
caso("novo nome sem anúncio do clube: fica o anterior, com a pista anotada", novo3["nome"] == "Leonardo Jardim" and novo3["pendente"]["nome"] == "Fulano Silva" and m3 is None)
novo4, m4 = T.decide(novo3, {"nome": "Fulano Silva", "link": "Fulano Silva", "vago": False}, lambda n, t: {"por": "site oficial", "data": "2026-12-10", "link": "y"}, "2026-12-10")
caso("novo técnico anunciado: entra no lugar, com o anterior no histórico", novo4["nome"] == "Fulano Silva" and novo4["status"] == "no-cargo" and novo4["desde"] == "2026-12-10" and novo4["anterior"]["nome"] == "Leonardo Jardim" and "pendente" not in novo4, str(novo4))
novo5, m5 = T.decide(novo, {"nome": "Leonardo Jardim", "vago": False}, nao, "2026-12-08")
caso("saída revertida: volta ao cargo", novo5["status"] == "no-cargo" and "saida" not in novo5)
caso("sem Wikipédia (fora do ar): nada muda", T.decide(atual, None, sim, "2026-12-07") == (atual, None))

# ---------- a hora da última verificação vem do arquivo publicado (cache vazio no GitHub Actions) ----------
import tempfile  # noqa: E402
raiz = tempfile.mkdtemp()
os.makedirs(os.path.join(raiz, "js"))
open(os.path.join(raiz, "js", "tecnicos.js"), "w", encoding="utf-8").write('window.TECNICOS = /*JSON*/{"_monitor":{"t":1000}}/*FIM*/;')
T.P = types.SimpleNamespace(ROOT=raiz, log=lambda *a: None)
caso("não roda de novo antes de 3 horas (hora no arquivo publicado)", T.atualizar(agora=1000 + 3600) is None)

print("\n" + ("Tudo certo" if not falhas else f"{falhas} FALHA(S)"))
sys.exit(1 if falhas else 0)
