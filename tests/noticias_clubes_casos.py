# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 6f074f779d · Entre Linhas
"""Robôs de notícias dos clubes de fora (server/noticias_clubes.py): assunto, rumor, homônimos e fatos confirmados. Sem internet.
Uso: python -X utf8 tests/noticias_clubes_casos.py"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "server"))
import noticias_clubes as N  # noqa: E402

ok = 0


def caso(nome, certo):
    global ok
    assert certo, nome
    ok += 1
    print("ok ", nome)


caso("assunto: técnico em inglês", N.analisa("Ipswich Town sack manager after five defeats") == ("tecnico", False))
caso("assunto: lesão em alemão", N.analisa("Bayern: Musiala verletzt, fällt wochenlang aus")[0] == "lesao")
caso("assunto: contratação em espanhol", N.analisa("El Betis ficha a un lateral brasileño")[0] == "contratacao")
caso("rumor: 'could' e 'interessa' não viram fato", N.analisa("Arsenal could sign striker in January")[1] and N.analisa("Juventus interessa-se por zagueiro")[1])
caso("veículo conferido e agência", N.grupo("BBC Sport") == "bbc" and N.grupo("Reuters") == "reuters" and N.grupo("Blog do Zé") is None)
caso("veículo com domínio no nome", N.grupo("90min.de") == "90min" and N.grupo("L'Équipe") == "equipe")
caso("nome do clube no título, palavra inteira", N.fala_do_clube("Everton beat Forest", ["everton"]) and not N.fala_do_clube("Evertonians protest", ["everton"]))
N.AMBIGUOS = N.palavras_ambiguas(["Boca Juniors", "Argentinos Juniors", "Bayer Leverkusen", "Atlético Tucumán", "San Martín de Tucumán"])
caso("apelido só com palavra de um clube só", "leverkusen" in N.nomes_do_clube("bayer-leverkusen", {"name": "Bayer Leverkusen", "abbr": "Bayer Leverkusen"}, "Bayer Leverkusen")
     and "juniors" not in N.nomes_do_clube("boca-juniors", {"name": "Boca Juniors", "abbr": "Boca Juniors"}, "Boca Juniors"))
agora = 1_800_000_000
it = lambda t, g, ts, tipo="lesao", rumor=False: {"title": t, "link": f"https://x/{t}", "source": g, "grupo": g, "ts": ts, "tipo": tipo, "rumor": rumor}
f = N.fatos([it("A", "bbc", agora - 3600), it("B", "sky", agora - 7200)], agora)
caso("fato: mesmo assunto em dois veículos de grupos diferentes", len(f) == 1 and f[0]["fontes"] == 2 and f[0]["titulo"] == "A")
caso("fato: dois do mesmo grupo valem um", not N.fatos([it("A", "reach", agora), it("B", "reach", agora)], agora))
caso("fato: rumor nunca confirma", not N.fatos([it("A", "bbc", agora, rumor=True), it("B", "sky", agora, rumor=True)], agora))
caso("fato: mais velho que 72 h não conta", not N.fatos([it("A", "bbc", agora - 80 * 3600), it("B", "sky", agora)], agora))
print(f"\n{ok} casos dos robôs de notícias passaram")
