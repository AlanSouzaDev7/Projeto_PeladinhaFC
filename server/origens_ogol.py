# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 5c1d818413 · Entre Linhas
"""Entre Linhas — completa a tarja de origem de quem nenhuma outra fonte cobre, pela ficha do jogador no ogol.com.br.

Roda no computador do dono (os servidores do GitHub recebem 403 do ogol, e isso não é contornado):
    python -X utf8 server/origens_ogol.py
Procura cada jogador com "Origem não confirmada" e só aceita a ficha que mostra passagem pelo clube do site desde o ano
passado e idade compatível; havendo mais de uma ficha assim, não aceita nenhuma. Uma página por segundo; para no primeiro
bloqueio. Grava em server/origens-conferidas.json, com o endereço da ficha como prova; a próxima rodada do robô aplica.
"""
import html as H
import http.cookiejar
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import carreiras_ogol as OG  # noqa: E402
import origem as O  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
_abre = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
_ult = [0.0]


class Bloqueado(Exception):
    pass


def pagina(caminho):
    espera = 1.1 - (time.time() - _ult[0])
    if espera > 0:
        time.sleep(espera)
    _ult[0] = time.time()
    req = urllib.request.Request(OG.BASE + caminho, headers={"User-Agent": "CazeStats-robo/1.0"})
    try:
        h = _abre.open(req, timeout=30).read().decode("utf-8", "ignore")
    except urllib.error.HTTPError as ex:
        if ex.code in (403, 429, 503):
            raise Bloqueado(f"{caminho}: HTTP {ex.code}") from ex
        raise
    if "Just a moment" in h[:3000] or "challenge-platform" in h[:6000]:
        raise Bloqueado(caminho)
    return h


def linhas(h):
    """Carreira, do mais antigo ao mais recente: [(ano inicial, slug, nome, base?)]."""
    out, temporada = [], ""
    for corpo in re.findall(r"tpstats=club&epoca_id=\d+&equipa_id=\d+';\">(.*?)</tr>", h, re.S):
        tds = re.findall(r"<td[^>]*>(.*?)</td>", corpo, re.S)
        t = re.sub(r"<[^>]+>", "", tds[1]).strip() if len(tds) > 1 else ""
        temporada = t or temporada
        m = re.search(r'<a href="/equipe/([a-z0-9-]+)[^"]*"[^>]*>([^<]+)</a>', corpo)
        ano = re.match(r"(19|20)\d\d", temporada)
        if m and ano:
            nome = H.unescape(m.group(2)).strip()
            base = bool(OG.BASE_TIME.search(nome) or re.search(r"\[(?:S\d\d|Jun|Juv)[^\]]*\]", corpo))
            out.append((int(ano.group(0)), m.group(1), re.sub(r"\s*\[[^\]]*\]", "", nome).strip(), base))
    return out[::-1]


def idade_da(h):
    m = re.search(r"\((\d\d)\s*anos\)", re.sub(r"<[^>]+>", " ", h))
    return int(m.group(1)) if m else None


def revelador(L):
    """(slug, nome): a última base antes do primeiro time profissional; sem base, o primeiro clube."""
    base = None
    for _a, slug, nome, b in L:
        if b:
            base = (slug, nome)
        else:
            return base or (slug, nome)
    return base


def main():
    slug_site = {v.split("/")[0]: k for k, v in OG.CLUBES.items()}
    guard = O._ler(O.CONFERIDAS) or {}
    ok = guard.setdefault("jogadores", {})
    limite, achou, visto = date.today().year - 1, 0, 0
    try:
        for arq in sorted((RAIZ / "dados" / "mercado").glob("*.json")):
            d = O._ler(arq)
            cid = arq.stem
            if cid not in OG.CLUBES or not isinstance(d, dict):
                continue
            meu = OG.CLUBES[cid].split("/")[0]
            for j in (d.get("elenco") or []) + (d.get("emprestados") or []):
                k = f"{cid}:{j['id']}"
                if (j.get("origem") or {"c": 1}).get("c") or k in ok:
                    continue
                visto += 1
                fichas, validas = [], []
                nomes = list(dict.fromkeys(x for x in (j.get("nomeCompleto"), j.get("nome")) if x))
                for q in [f"{nomes[-1]} {O.NOME_SITE[cid]}", *nomes]:
                    h = pagina("/pesquisa?" + urllib.parse.urlencode({"search_txt": q}))
                    for f in re.findall(r"/jogador/[a-z0-9-]+/\d+", h):
                        pal = set(f.split("/")[2].split("-"))
                        if f not in fichas and (set(O._chave(nomes[-1]).split()) <= pal or pal <= set(O._chave(nomes[0]).split())):
                            fichas.append(f)
                    if len(fichas) >= 6:
                        break
                for f in fichas[:6]:
                    h = pagina(f)
                    L = linhas(h)
                    i = idade_da(h)
                    if any(a >= limite and s == meu for a, s, _n, _b in L) and not (i and j.get("idade") and abs(i - int(j["idade"])) > 1):
                        validas.append((f, L))
                if len(validas) == 1:
                    f, L = validas[0]
                    r = revelador(L)
                    s = slug_site.get(r[0])
                    ok[k] = {"nome": j["nome"], "c": O.NOME_SITE.get(s) or r[1], "s": s, "prova": OG.BASE + f, "em": date.today().isoformat()}
                    achou += 1
                    print(f"ok {k} {j['nome']}: {ok[k]['c']}", flush=True)
                else:
                    print(f"-- {k} {j['nome']}: {len(fichas)} fichas, {len(validas)} do clube", flush=True)
                if visto % 10 == 0:
                    grava(guard)
    except Bloqueado as ex:
        print("ogol bloqueou; para aqui:", ex)
    grava(guard)
    print(f"{achou} de {visto} completados")


def grava(g):
    g["sobre"] = "Origem conferida um a um (a ficha do jogador mostra o clube atual). Gerado por server/origens_ogol.py; pode ser completado à mão."
    O.CONFERIDAS.write_text(json.dumps(g, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
