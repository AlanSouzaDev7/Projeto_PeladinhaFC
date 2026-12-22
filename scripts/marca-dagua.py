# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins.
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 20f29ae5be · Entre Linhas
"""Entre Linhas — marca d'água de autoria no código-fonte (A.E.S.M).

Em cada arquivo de código do projeto (JavaScript, CSS, HTML, Python, testes, robôs e o Worker):
  1. o cabeçalho de autoria passa a dizer "Alan Evangelista De Souza Martins · A.E.S.M";
  2. uma linha de assinatura com uma impressão digital própria do arquivo (10 caracteres calculados do caminho dele):
     um trecho copiado leva junto a prova de onde saiu, e a assinatura confere com `python scripts/marca-dagua.py --confere`.
Arquivos gerados pelos robôs (dados) recebem só o cabeçalho, que os próprios geradores também passam a escrever.
Nada visível para o visitante muda: só comentários do topo de cada arquivo e o texto dos cabeçalhos nos geradores.

Uso: python scripts/marca-dagua.py            (aplica; pode rodar de novo, não repete)
     python scripts/marca-dagua.py --confere  (lista arquivos sem a marca ou com a assinatura errada)
"""
import hashlib
import pathlib
import re
import subprocess
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
AUTOR = "Alan Evangelista De Souza Martins"
INICIAIS = "A.E.S.M"
EXT = {".js", ".mjs", ".cjs", ".css", ".html", ".py", ".yml", ".yaml", ".sh", ".ps1", ".toml"}
FORA = re.compile(r"^(dados|img|media|assets|_site|social|node_modules)/")
# cabeçalhos antigos -> com as iniciais (só no topo do arquivo e nos geradores, que escrevem esses cabeçalhos)
TROCAS = [
    ("© 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7)", f"© 2026 {AUTOR} · {INICIAIS} (AlanSouzaDev7)"),
    ("autor: Alan Evangelista de Souza Martins", f"autor: {AUTOR} · {INICIAIS}"),
    ("Autor: Alan Evangelista de Souza Martins.", f"Autor: {AUTOR} ({INICIAIS})."),
]
GERADORES = re.compile(r"^(server/[^/]+\.py|scripts/[^/]+\.mjs)$")


def assinatura(caminho: str) -> str:
    return hashlib.sha256(f"{INICIAIS}|{AUTOR}|{caminho}".encode()).hexdigest()[:10]


def linha_marca(caminho: str, ext: str) -> str:
    texto = f"Marca d'água de autoria: {AUTOR} · {INICIAIS} · assinatura {assinatura(caminho)} · Entre Linhas"
    if ext in {".py", ".yml", ".yaml", ".sh", ".ps1", ".toml"}:
        return f"# {texto}"
    if ext == ".html":
        return f"<!-- {texto} -->"
    return f"/* {texto} */"


def arquivos():
    lista = subprocess.run(["git", "ls-files"], cwd=RAIZ, capture_output=True, text=True, check=True).stdout.split("\n")
    for c in lista:
        p = pathlib.Path(c)
        if c and p.suffix in EXT and not FORA.match(c) and (RAIZ / p).is_file():
            yield c, p.suffix


def gerado(linhas) -> bool:
    topo = "\n".join(linhas[:3]).lower()
    return "gerado por" in topo or "não edite à mão" in topo or "gerado automaticamente" in topo


def aplica(confere: bool) -> int:
    faltam = 0
    for c, ext in arquivos():
        f = RAIZ / c
        try:
            bruto = f.read_bytes()
            txt = bruto.decode("utf-8")
        except UnicodeDecodeError:
            continue
        fim = "\r\n" if "\r\n" in txt[:4000] else "\n"
        linhas = txt.split(fim)
        marca = linha_marca(c, ext)
        if confere:
            tem = f"assinatura {assinatura(c)}" in txt or (gerado(linhas) and INICIAIS in "\n".join(linhas[:3]))
            if not tem:
                faltam += 1
                print("sem marca:", c)
            continue
        novo = linhas[:]
        # 1. cabeçalho com as iniciais: as 3 primeiras linhas (e, nos geradores, o texto dos cabeçalhos que eles escrevem)
        alcance = len(novo) if GERADORES.match(c) else min(3, len(novo))
        for i in range(alcance):
            for a, b in TROCAS:
                if a in novo[i]:
                    novo[i] = novo[i].replace(a, b)
        # 2. assinatura do arquivo (os gerados pelos robôs ficam só com o cabeçalho, que o gerador reescreve)
        if not gerado(novo) and "Marca d'água de autoria:" not in "\n".join(novo[:6]):
            primeira = novo[0].lstrip("\ufeff") if novo else ""
            depois = 1 if (primeira.startswith("#!") or primeira.lower().startswith("<!doctype") or primeira.startswith("@charset")
                           or AUTOR.lower() in primeira.lower() or "alan evangelista" in primeira.lower()) else 0
            novo.insert(depois, marca)
        saida = fim.join(novo)
        if saida != txt:
            f.write_bytes(saida.encode("utf-8"))
            faltam += 1
    return faltam


if __name__ == "__main__":
    conferir = "--confere" in sys.argv
    n = aplica(conferir)
    print(f"{n} arquivo(s) {'sem a marca' if conferir else 'marcados'}")
    sys.exit(1 if conferir and n else 0)
