# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura fe08df4ce1 · Entre Linhas
"""Entre Linhas — rotina das fotos que faltam.

Em toda rodada do robô: lista quem está sem foto, procura alguns deles e grava o relatório dados/fotos-faltantes.json (lido
pela inspeção das 17h). Fonte: FotMob, que publica um índice de jogadores (sitemap) e permite a leitura das fichas; a área
/api, que o robots.txt dele proíbe, não é usada.

Nome igual não basta (havia quatro "Kayke" e cinco "Gilberto"). Só vale a ficha que passar em uma destas provas, e se
UMA SÓ passar:
  com nascimento    o mesmo dia de nascimento E uma passagem pelo clube;
  emprestado        passagem pelo clube dono E pelo clube do empréstimo;
  sem nascimento    nome e sobrenome iguais, sem sobra, E o clube é o atual (o primeiro da ficha).
Quem já jogou vem primeiro e é procurado de novo em 2 dias; quem nunca entrou em campo, em 6.

Segunda fonte, só no computador do dono (o Transfermarkt recusa os servidores do GitHub): os elencos sub-20 e sub-17 de lá,
com nascimento e retrato. A inspeção diária das 17h roda: python -X utf8 server/fotos_faltantes.py
O que ela acha vai para server/fotos-conferidas.json. As regras de acesso são as de server/tm_elencos.py (robô identificado,
uma página a cada 3 s, para na primeira recusa).
"""
import gzip
import json
import os
import re
import time
import unicodedata
import urllib.request

P = None      # módulo placar_api
FOTO = None   # server/fotos.py
CACHE = "mercado-fotos-faltantes.json"   # nomes cobertos por server/cache/mercado-*.json no GitHub
INDICE = "mercado-fotmob-indice.json"
INDICE_DIAS = 7
POR_RODADA = 12
FICHAS_POR_JOGADOR = 40
SITE = "https://www.fotmob.com"
IMG = "https://images.fotmob.com/image_resources/playerimages/{}.png"
UA = {"User-Agent": "Mozilla/5.0 (compatible; EntreLinhasRobo/1.0; +https://entrelinhasfc.pages.dev)"}
LIGA = {"de", "da", "do", "dos", "das", "e", "jr", "junior"}


def chave(x):
    x = unicodedata.normalize("NFD", str(x or "")).encode("ascii", "ignore").decode().lower()
    return " ".join(re.sub(r"[^a-z0-9 ]", " ", x).split())


def palavras(x):
    return set(chave(x).split()) - LIGA


def _arq(nome):
    return os.path.join(P.ROOT, "server", "cache", nome)


def _ler(nome=CACHE):
    try:
        with open(_arq(nome), encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def _gravar(d, nome=CACHE):
    os.makedirs(os.path.dirname(_arq(nome)), exist_ok=True)
    with open(_arq(nome), "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, separators=(",", ":"))


_ult = [0.0]


def baixa(url):
    """Bytes do endereço, b"" quando ele não existe (403/404) e None quando a fonte falhou (não conta como tentativa)."""
    espera = _ult[0] + 0.4 - time.time()
    if espera > 0:
        time.sleep(espera)
    _ult[0] = time.time()
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
            b = r.read()
        return gzip.decompress(b) if b[:2] == b"\x1f\x8b" else b
    except urllib.error.HTTPError as e:
        return b"" if e.code in (403, 404, 410) else None
    except Exception:
        return None


def indice(agora=None, pedir=baixa, segundos=None):
    """{"nome-na-ficha": [ids]} do índice público de jogadores do FotMob, relido uma vez por semana. São cerca de 380 partes
    (no GitHub, 15 minutos de uma vez, e os dados do site esperando): com `segundos`, lê até esse tempo, guarda o ponto e
    continua na próxima rodada. Enquanto o novo não fica inteiro, vale o anterior: com índice pela metade, quem ficou de fora
    pareceria "sem ficha"."""
    agora, t0 = agora or time.time(), time.time()
    d = _ler(INDICE)
    if d.get("j") and agora - d.get("t", 0) < INDICE_DIAS * 86400:
        return d["j"]
    parte = d.get("parte") or {"fila": [[SITE + "/sitemap/en/players.xml", 0]], "j": {}}
    fila, j, falhas = parte["fila"], parte["j"], 0
    lidos = 0
    while fila and not (segundos and lidos and time.time() - t0 > segundos):
        lidos += 1
        url, vez = fila.pop(0)
        t = pedir(url)
        if not t:
            if vez < 3:
                fila.append([url, vez + 1])  # volta para o fim da fila
            else:
                falhas += 1
            continue
        for u in re.findall(r"<loc>([^<]+)</loc>", t.decode("utf-8", "ignore")):
            if u.startswith(SITE + "/sitemap/"):
                fila.append([u, 0])
                continue
            m = re.search(r"/players/(\d+)/([^/?]+)", u)
            if m:
                j.setdefault(m.group(2), []).append(m.group(1))
    if falhas or (not fila and len(j) < 1000):
        P.log(f"fotos que faltam: {falhas} partes do índice não abriram; recomeça na próxima rodada")
        _gravar({k: v for k, v in d.items() if k != "parte"}, INDICE)
        return d.get("j") or {}
    if fila:
        P.log(f"fotos que faltam: índice em leitura, faltam {len(fila)} partes")
        _gravar({**d, "parte": {"fila": fila, "j": j}}, INDICE)
        return d.get("j") or {}
    j = {k: sorted(set(v)) for k, v in j.items()}
    _gravar({"t": agora, "j": j}, INDICE)
    return j


def le_ficha(h):
    """{"nasc", "clubes" (o atual primeiro)} da página do jogador."""
    m = re.search(r'"birthDate":\{"utcTime":"(\d{4}-\d\d-\d\d)', h) or re.search(r'birthDate":"(\d{4}-\d\d-\d\d)', h)
    atual = re.search(r'"primaryTeam":\{[^}]*?"teamName":"([^"]+)"', h)
    clubes = re.findall(r'"team(?:Name)?":"([^"]{3,40})"', h)
    return {"nasc": m.group(1) if m else None, "clubes": list(dict.fromkeys(([atual.group(1)] if atual else []) + clubes))[:30]}


def mesmo_clube(a, b):
    import valores_tm as VT
    return bool(a and b) and VT.mesmo_clube(re.sub(r"\bU ?\d\d\b|\bUnder \d\d\b", "", a), b)


def prova(alvo, nome_ficha, ficha):
    """A ficha é deste jogador? Devolve a prova em palavras, ou None."""
    no = [c for c in ficha["clubes"] if mesmo_clube(c, alvo["clube"])]
    if alvo.get("nasc"):
        return "nascimento e clube" if no and ficha["nasc"] == alvo["nasc"][:10] else None
    if alvo.get("destino"):
        return "clube dono e clube do empréstimo" if no and any(mesmo_clube(c, alvo["destino"]) for c in ficha["clubes"]) else None
    iguais = any(len(palavras(n)) >= 2 and palavras(n) == palavras(nome_ficha) for n in alvo["nomes"])
    return "nome completo e clube atual" if iguais and ficha["clubes"] and mesmo_clube(ficha["clubes"][0], alvo["clube"]) else None


_inv = [None, None]  # (índice, {palavra: [nomes]}): evita varrer 180 mil nomes a cada jogador


def _por_palavra(ind):
    if _inv[0] is not ind:
        d = {}
        for nome in ind:
            for p in palavras(nome.replace("-", " ")):
                d.setdefault(p, []).append(nome)
        _inv[0], _inv[1] = ind, d
    return _inv[1]


def candidatas(alvo, ind):
    """[(id, nome na ficha)] com o nome compatível, do mais parecido para o menos."""
    out = {}
    for n in alvo["nomes"]:
        a = palavras(n)
        if not a:
            continue
        for nome in {x for p in a for x in _por_palavra(ind).get(p, [])}:
            ids, b = ind[nome], palavras(nome.replace("-", " "))
            peso = 2 if a == b else 1 if (len(a) > 1 and a <= b) or (len(b) > 1 and b <= a) else 0
            if peso:
                for i in ids:
                    out[i] = max(out.get(i, (0, ""))[0], peso), nome
    return [(i, n) for i, (p, n) in sorted(out.items(), key=lambda x: (-x[1][0], -int(x[0])))][:FICHAS_POR_JOGADOR]


def procura(alvo, ind, pedir=baixa):
    """{"st": "achou"|"sem-ficha"|"sem-foto"|"duvida"|"falhou", ...} de um jogador."""
    certas = []
    for i, nome in candidatas(alvo, ind):
        h = pedir(f"{SITE}/players/{i}/{nome}")
        if h is None:
            return {"st": "falhou"}
        pr = prova(alvo, nome.replace("-", " "), le_ficha(h.decode("utf-8", "ignore"))) if h else None
        if pr:
            certas.append((i, pr))
            if alvo.get("nasc"):
                break  # mesmo dia de nascimento e mesmo clube: não há outro
    if not certas:
        return {"st": "sem-ficha"}
    if len(certas) > 1:
        return {"st": "duvida", "ids": [i for i, _ in certas]}
    i, pr = certas[0]
    b = pedir(IMG.format(i))
    if b is None:
        return {"st": "falhou"}
    return {"st": "achou", "id": i, "prova": pr, "bytes": b} if len(b) > 500 else {"st": "sem-foto", "id": i, "prova": pr}


def achada(cid, aid):
    """{"u", "f"} da foto que esta rotina achou para o jogador neste clube."""
    u = ((_mem().get("j") or {}).get(f"{cid}:{aid}") or {}).get("u")
    return {"u": u, "f": "FotMob"} if u and FOTO._existe(u) and not FOTO.bloqueada(aid, u) else None


_c = [None]


def _mem():
    if _c[0] is None:
        _c[0] = _ler()
    return _c[0]


def sem_foto():
    """[alvo] de todos os jogadores da janela (elenco e emprestados) sem foto que abra, quem mais jogou primeiro."""
    pub, el = FOTO.publicadas_por_clube(), FOTO.elencos_ativos()
    c = FOTO._ler()
    out, total = [], 0
    for cid, d in dict(P.state.get("mercado") or {}).items():
        for grupo in ("elenco", "emprestados"):
            for j in d.get(grupo) or []:
                total += 1
                f = FOTO.foto_clube(cid, str(j["id"]), c, pub, el)
                if f and f.get("f") != "Wikimedia" and FOTO._existe(f.get("u")):
                    continue
                ap = FOTO.apelidos().get(f"{cid}:{j['id']}") or {}
                out.append({"cid": cid, "id": str(j["id"]), "nomes": [n for n in dict.fromkeys([j["nome"], j.get("nomeCompleto"), ap.get("nome")]) if n],
                            "nasc": j.get("nasc") or None, "min": j.get("min") or 0, "destino": j.get("clube") if grupo == "emprestados" else None,
                            "clube": ((P.CLUBS.get(cid) or {}).get("busca") or cid).replace("-", " ")})
    out.sort(key=lambda a: -a["min"])
    return out, total


def rodar(limite=POR_RODADA, agora=None, pedir=baixa, segundos=150):
    """Uma rodada: procura até `limite` jogadores e grava o relatório. Devolve o relatório."""
    if not FOTO.privadas_ligadas():
        return None
    agora = agora or time.time()
    c = _mem()
    reg = c.setdefault("j", {})
    faltam, total = sem_foto()
    vez = [a for a in faltam if agora - (reg.get(f"{a['cid']}:{a['id']}") or {}).get("t", 0) > (2 if a["min"] else 6) * 86400]
    achou, ind = 0, indice(agora, pedir, 90 if segundos else None) if vez else {}
    t0 = time.time()
    for a in (vez if limite is None else vez[:limite]) if ind else []:
        if segundos and time.time() - t0 > segundos:
            break
        r = procura(a, ind, pedir)
        if r["st"] == "falhou":
            continue
        k = f"{a['cid']}:{a['id']}"
        novo = {**{x: v for x, v in (reg.get(k) or {}).items() if x == "n"}, **{x: v for x, v in r.items() if x != "bytes"}, "t": agora}
        novo["n"] = novo.get("n", 0) + 1
        if r["st"] == "achou":
            u = FOTO.guardar(a["cid"], a["id"], r["bytes"])
            if u and not FOTO.bloqueada(a["id"], u):
                novo["u"] = u
                achou += 1
                P.log(f"fotos que faltavam: {a['nomes'][0]} ({a['cid']}), ficha {r['id']} por {r['prova']}")
            else:
                novo["st"] = "sem-foto"
        reg[k] = novo
    _gravar(c)
    if achou:
        faltam, total = sem_foto()
    rel = {"atualizado": time.strftime("%Y-%m-%dT%H:%M:%S%z", time.localtime(agora)), "total": total, "comFoto": total - len(faltam), "achadasNestaRodada": achou,
           "faltam": [{"clube": a["cid"], "id": a["id"], "nome": a["nomes"][0], "nasc": a["nasc"], "min": a["min"], "emprestadoA": a["destino"],
                       "buscas": (reg.get(f"{a['cid']}:{a['id']}") or {}).get("n", 0), "resultado": (reg.get(f"{a['cid']}:{a['id']}") or {}).get("st")} for a in faltam]}
    with open(os.path.join(P.ROOT, "dados", "fotos-faltantes.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(rel, f, ensure_ascii=False, indent=1)
    P.log(f"fotos que faltam: {len(faltam)} de {total}; {achou} achadas nesta rodada")
    return rel


# clube -> elencos de base no Transfermarkt (sub-20 e, quando existe com o nome do clube, sub-17)
BASE_TM = {
    "athletico-pr": ["15038", "99156"], "atletico-mg": ["15037", "99157"], "bahia": ["17818", "99122"], "botafogo": ["16653", "15035"],
    "bragantino": ["19325"], "chapecoense": ["49123"], "corinthians": ["14876", "98742"], "coritiba": ["15539"], "cruzeiro": ["16658", "14866"],
    "flamengo": ["15002", "97588"], "fluminense": ["14702", "15029"], "gremio": ["12690"], "internacional": ["15083"], "mirassol": ["88030"],
    "palmeiras": ["14807", "14880"], "remo": ["104277"], "santos": ["9540", "98929"], "sao-paulo": ["14708", "14679"],
    "vasco": ["14724", "15036"], "vitoria": ["15555"],
}
BASE_DIAS = 10


def na_base(alvo, linhas):
    """A linha do elenco de base (tm_elencos.jogadores_do_elenco) que é deste jogador, ou None. Só o nascimento não basta:
    o Yago Veloso e o Gui Negão, do Corinthians, nasceram no mesmo dia. Precisa também de uma palavra do nome em comum."""
    nomes = [palavras(n) for n in alvo["nomes"]]
    if alvo.get("nasc"):
        certas = [x for x in linhas if x[4] == alvo["nasc"][:10] and any(palavras(x[1]) & n for n in nomes)]
    else:
        certas = [x for x in linhas if any(len(n) >= 2 and palavras(x[1]) == n for n in nomes)]
    certas = list({x[0]: x for x in certas}.values())
    return certas[0] if len(certas) == 1 else None


def rodar_base(faltam, agora=None):
    """Procura os que faltam nos elencos de base do Transfermarkt. Devolve [(alvo, linha)] com foto."""
    import tm_elencos as TM
    TM.P = P
    agora = agora or time.time()
    c = _ler("mercado-elencos-base.json")
    achados = []
    for cid in sorted({a["cid"] for a in faltam if not a["destino"]}):
        linhas = []
        for tid in BASE_TM.get(cid, []):
            r = c.get(tid) or {}
            if agora - r.get("t", 0) > BASE_DIAS * 86400:
                try:
                    js = TM.jogadores_do_elenco(TM.pagina(f"/x/kader/verein/{tid}/plus/1"))
                except TM.Bloqueado as ex:
                    print("Transfermarkt recusou; parando sem insistir:", ex)
                    return achados
                except Exception as ex:
                    print("falhou", cid, tid, ex)
                    js = None
                if js:
                    r = c[tid] = {"t": agora, "j": js}
                    _gravar(c, "mercado-elencos-base.json")
            linhas += r.get("j") or []
        for a in [x for x in faltam if x["cid"] == cid and not x["destino"]]:
            x = na_base(a, linhas)
            if x and x[12]:
                achados.append((a, x))
    return achados


def registra(cid, aid, nome, fonte, ident, dados):
    """Guarda a foto e o registro permanente (server/fotos-conferidas.json), que o robô só lê."""
    u = FOTO.guardar(cid, aid, dados)
    if not u or FOTO.bloqueada(aid, u):
        return None
    arq = os.path.join(P.ROOT, "server", "fotos-conferidas.json")
    with open(arq, encoding="utf-8") as f:
        d = json.load(f)
    d["clubes"].setdefault(cid, {})[aid] = {"nome": nome, "f": fonte, "id": ident}
    with open(arq, "w", encoding="utf-8", newline="\n") as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
    FOTO._CONF[0] = FOTO._PUB[0] = None
    return u


def local():
    """A rotina completa no computador do dono: FotMob para todos e, em seguida, os elencos de base do Transfermarkt."""
    P.state["mercado"] = {}
    for cid in P.CLUBS:
        with open(os.path.join(P.ROOT, "dados", "mercado", f"{cid}.json"), encoding="utf-8") as f:
            P.state["mercado"][cid] = json.load(f)
    novas = 0
    for a, x in rodar_base(sem_foto()[0]):
        b = FOTO.baixar(FOTO.TM_FOTO + x[12])
        if b and registra(a["cid"], a["id"], a["nomes"][0], "Transfermarkt", x[0], b):
            novas += 1
            print(f"ACHADA {a['cid']} {a['nomes'][0]} = {x[1]} ({x[4]}), elenco de base do Transfermarkt")
    rel = rodar(limite=None, segundos=None)
    for k, r in (_mem().get("j") or {}).items():  # o que veio do FotMob nesta máquina também vira registro permanente
        cid, aid = k.split(":", 1)
        if r.get("u") and aid not in FOTO.conferidas().get(cid, {}) and FOTO._existe(r["u"]):
            with open(os.path.join(P.ROOT, r["u"].split("?")[0]), "rb") as f:
                registra(cid, aid, next((j["nome"] for g in ("elenco", "emprestados") for j in P.state["mercado"][cid][g] if str(j["id"]) == aid), aid), "FotMob", r.get("id"), f.read())
            novas += 1
    print(f"\n{novas} fotos novas; faltam {len(rel['faltam'])} de {rel['total']}")
    for x in rel["faltam"]:
        print(f"  {x['clube']:14} {x['nome'][:34]:35} {x['min']:5} min  {x['nasc'] or '':10}  {x['resultado'] or ''}")
    return rel


if __name__ == "__main__":
    import sys
    # OpenCV só deste projeto (fora do Git): py -m pip install --target server/cache/bibliotecas opencv-python-headless==4.12.0.88
    sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), "cache", "bibliotecas"))
    import placar_api as A
    A.FALTA.local()
