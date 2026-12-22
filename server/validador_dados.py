# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 55160b8711 · Entre Linhas
"""PLACAR — validador dos dados antes de sair do robô (o mesmo critério de worker/validacao.mjs).

Tudo o que o robô coleta na internet (ESPN, sites dos clubes, ogol, Transfermarkt, notícias) pode vir envenenado: um
nome de jogador ou uma manchete com <script>, um link javascript:, um atributo onerror=. Antes de gravar no banco e no
site, cada arquivo de dados passa por aqui; se aparecer código para navegador em qualquer texto (já decodificado do
JSON), o arquivo não é enviado e o robô avisa no registro. O Worker confere de novo ao receber, e o site limpa outra vez
ao exibir: três barreiras independentes.

Uso como API:  validador_dados.problema(obj) -> None | {"onde": ..., "trecho": ...}
Linha de comando: python -X utf8 server/validador_dados.py [pasta]   (varre dados/ e sai com 1 se achar algo)
"""
import json
import re
import sys
from pathlib import Path

SUSPEITO = re.compile(
    r"<\s*/?\s*(script|iframe|frame|object|embed|applet|svg|math|link|meta|style|base|form|input|button|textarea|img|video|audio|source|template)\b"
    r"|javascript\s*:|vbscript\s*:|data\s*:\s*text/html|\bon[a-z]{3,20}\s*=\s*[\"'`]?[^\s\"'`>]|-moz-binding|expression\s*\(|srcdoc\s*=",
    re.I,
)
PROFUNDIDADE_MAX, NOS_MAX = 40, 400_000
CHAVES_PROIBIDAS = {"__proto__", "constructor", "prototype"}


def problema(valor):
    """Primeiro texto suspeito (ou estrutura perigosa) do JSON já lido; None se está limpo."""
    nos = 0
    pilha = [(valor, "$", 0)]
    while pilha:
        v, onde, prof = pilha.pop()
        nos += 1
        if nos > NOS_MAX:
            return {"onde": onde, "trecho": "itens demais"}
        if prof > PROFUNDIDADE_MAX:
            return {"onde": onde, "trecho": "profundidade demais"}
        if isinstance(v, str):
            m = SUSPEITO.search(v)
            if m:
                return {"onde": onde, "trecho": v[max(0, m.start() - 20): m.start() + 40]}
        elif isinstance(v, list):
            pilha.extend((x, f"{onde}[{i}]", prof + 1) for i, x in enumerate(v))
        elif isinstance(v, dict):
            for k, x in v.items():
                if k in CHAVES_PROIBIDAS or SUSPEITO.search(str(k)):
                    return {"onde": f"{onde}.{str(k)[:40]}", "trecho": str(k)[:60]}
                pilha.append((x, f"{onde}.{str(k)[:40]}", prof + 1))
    return None


def varre(pasta):
    ruins = []
    for p in sorted(Path(pasta).rglob("*.json")):
        try:
            achado = problema(json.loads(p.read_bytes()))
        except ValueError as e:
            achado = {"onde": "$", "trecho": f"JSON inválido: {e}"}
        if achado:
            ruins.append((p, achado))
    return ruins


# arquivos gerados por scripts locais com textos de fora (Wikidata, Wikipédia, Commons, Openverse, ogol) que não
# passam por dados/: varridos junto (o conteúdo fica entre /*JSON*/ e /*FIM*/, ou é JSON puro)
EXTRAS = ["js/identidades.js", "js/tecnicos.js", "js/estadios.js", "server/escudos-ogol.json", "server/tecnicos-fontes.json"]


def varre_extras(raiz):
    ruins = []
    for rel in EXTRAS:
        p = Path(raiz) / rel
        if not p.exists():
            continue
        txt = p.read_text(encoding="utf-8")
        m = re.search(r"/\*JSON\*/([\s\S]*)/\*FIM\*/", txt)
        try:
            achado = problema(json.loads(m.group(1) if m else txt))
        except ValueError as e:
            achado = {"onde": "$", "trecho": f"JSON inválido: {e}"}
        if achado:
            ruins.append((p, achado))
    return ruins


if __name__ == "__main__":
    raiz = Path(__file__).resolve().parent.parent
    pasta = sys.argv[1] if len(sys.argv) > 1 else str(raiz / "dados")
    ruins = varre(pasta) + (varre_extras(raiz) if len(sys.argv) <= 1 else [])
    for p, a in ruins:
        print(f"! {p}: {a['onde']} {a['trecho']!r}")
    print(f"{len(ruins)} arquivo(s) com conteúdo suspeito")
    sys.exit(1 if ruins else 0)
