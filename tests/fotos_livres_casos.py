# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura e9c673cc0a · Entre Linhas
"""Sugestões de fotos livres (server/fotos_livres.py): licença e identidade. Sem internet.
Uso: python -X utf8 tests/fotos_livres_casos.py"""
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "server"))
import fotos_livres as F  # noqa: E402

ok = 0


def caso(nome, certo):
    global ok
    assert certo, nome
    ok += 1
    print("ok ", nome)


def pag(titulo, lic="CC BY-SA 4.0", desc="", cat="", lado=800, mime="image/jpeg"):
    return {"title": "File:" + titulo, "imageinfo": [{"mime": mime, "width": lado, "height": lado, "thumburl": "t", "descriptionurl": "p",
            "extmetadata": {"LicenseShortName": {"value": lic}, "ImageDescription": {"value": desc}, "Categories": {"value": cat}, "Artist": {"value": "<a href='x'>Ana</a>"}}}]}


caso("aceita CC0, domínio público, CC BY e CC BY-SA", all(F.licenca_livre(x) for x in ("CC0", "Public domain", "CC BY 3.0 br", "CC BY-SA 4.0", "cc-by-sa-2.0")))
caso("recusa NC, ND e o que não é Creative Commons", not any(F.licenca_livre(x) for x in ("CC BY-NC 2.0", "CC BY-NC-SA 4.0", "CC BY-ND 4.0", "GFDL", "Copyrighted free use", "", None)))
r = F.avalia("Léo Pereira", ["Flamengo"], pag("Leo Pereira Flamengo 2023.jpg"))
caso("nome e clube: sugestão forte, com crédito limpo", r["confianca"] == "forte" and r["autor"] == "Ana")
caso("só futebol: sugestão fraca", F.avalia("Léo Pereira", ["Flamengo"], pag("Léo Pereira.jpg", cat="Association football players"))["confianca"] == "fraca")
caso("homônimo sem futebol: nada", F.avalia("Léo Pereira", ["Flamengo"], pag("Léo Pereira cantor.jpg", desc="Brazilian singer")) is None)
caso("nome só em parte: nada", F.avalia("Léo Pereira", ["Flamengo"], pag("Léo Pereirinha Flamengo.jpg")) is None)
caso("nome de uma palavra só: nada", F.avalia("Pedro", ["Flamengo"], pag("Pedro Flamengo.jpg")) is None)
caso("imagem pequena, desenho ou licença fechada: nada", F.avalia("Léo Pereira", ["Flamengo"], pag("Léo Pereira Flamengo.jpg", lado=100)) is None
     and F.avalia("Léo Pereira", ["Flamengo"], pag("Léo Pereira Flamengo.svg", mime="image/svg+xml")) is None and F.avalia("Léo Pereira", ["Flamengo"], pag("Léo Pereira Flamengo.jpg", lic="CC BY-NC 4.0")) is None)
caso("página escapa o que vem da fonte", "<script>" not in F.pagina_html([{"nome": "<script>", "clube": "x", "hoje": None, "sugestoes": [r]}], "hoje"))
print(f"\n{ok} casos passaram")
