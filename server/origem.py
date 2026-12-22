# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 097a874f72 · Entre Linhas
"""Entre Linhas — onde cada jogador foi revelado (a tarja "Cria da Toca", "Revelado pelo Grêmio", "Revelado pelo Envigado"...).

"Revelado" aqui é o clube da base que levou o jogador ao profissional; sem registro de base, o primeiro clube
profissional dele. Fontes, da mais forte para a mais fraca (a primeira que responde vale):
  0. server/origens-conferidas.json: casos conferidos um a um, com a prova;
  1. base da Wikipédia/ogol que inclui o clube atual (server/verifica_jogadores.py, campo "base"): cria da casa;
  2. transferências do Transfermarkt (conjunto aberto CC0): o time de base de onde ele subiu, ou o primeiro clube. Se a
     Wikipédia/ogol aponta outro clube da Série A por onde ele passou até os 19 anos, vale esse;
  3. base da Wikipédia/ogol em outro clube da Série A;
  4. carreira publicada (dados/carreiras/<clube>.json): o primeiro clube, se ele chegou lá com até 21 anos (uma carreira
     que começa aos 27 está incompleta e não prova nada);
  5. página de elenco do Transfermarkt (server/dados-tm/elencos.json): "veio do Cruzeiro Sub-20".
Sem fonte nenhuma, a tarja diz "Origem não confirmada": nunca se inventa um clube.

Time de base -> time principal: "Inter U20" é do Internacional ou da Inter de Milão? O nome não diz; as transferências
dizem (para onde sobe a maioria de quem sai dali). Ver principais().

Arquivos:
  server/dados-tm/origens.json  o resumo das transferências (refeito quando o conjunto muda; conferido uma vez por dia)
  dados/mercado/origens.json    o que o site lê para o mercado global: {clubes: [[nome, id no site, escudo]], j: {id TM: nº}}
  campo "origem" de cada jogador em dados/mercado/<clube>.json:
     {c: clube, s: id no site, l: escudo, r: texto da tarja, cria: 1 se é do clube atual, f: fonte}
"""
import json
import re
import time
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

import carreiras_tm as T

P = None  # módulo placar_api
RAIZ = Path(__file__).resolve().parent.parent
CONFERIDAS = RAIZ / "server" / "origens-conferidas.json"
RESUMO = RAIZ / "server" / "dados-tm" / "origens.json"
PUBLICO = RAIZ / "dados" / "mercado" / "origens.json"
VERSAO = 4
IDADE_BASE = 19  # time de base em que entrou até essa idade conta como formação
IDADE_ESTREIA = 21  # primeiro clube da carreira publicada: até essa idade conta como revelação
IDADE_TM = 23  # a primeira transferência conhecida até essa idade ainda é o começo da carreira
SUFIXO = re.compile(r"\s+(?:(?:sub|u|s)[- ]?\d\d|b|ii|iii|c|yth\.?|youth|juvenil|juniores|prom\.?|promesas|reserves?|res\.|academy|acad\.|ac\.|jun\.|y\d\d|2|y)$", re.I)
FEMININO = re.compile(r"^(ponte preta|portuguesa|chapecoense|inter de limeira|ferroviária|desportiva|aparecidense|roma|fiorentina|atalanta|sampdoria|"
                      r"udinese|lazio|juventus|udesc|universidad|associação|academia|inter de milão|internazionale)\b", re.I)
# como cada clube do site aparece na tarja (o P.CLUBS guarda o nome de busca: "Santos FC", "Esporte Clube Bahia")
NOME_SITE = {"athletico-pr": "Athletico", "atletico-mg": "Atlético-MG", "bahia": "Bahia", "botafogo": "Botafogo", "bragantino": "Bragantino",
             "chapecoense": "Chapecoense", "corinthians": "Corinthians", "coritiba": "Coritiba", "cruzeiro": "Cruzeiro", "flamengo": "Flamengo",
             "fluminense": "Fluminense", "gremio": "Grêmio", "internacional": "Internacional", "mirassol": "Mirassol", "palmeiras": "Palmeiras",
             "remo": "Remo", "santos": "Santos", "sao-paulo": "São Paulo", "vasco": "Vasco", "vitoria": "Vitória",
             "fortaleza": "Fortaleza", "juventude": "Juventude", "novorizontino": "Novorizontino", "vila-nova": "Vila Nova"}
# o conjunto usa o mesmo nome curto para clubes diferentes (conferido pelos clubes com que cada id troca jogadores)
POR_ID = {"19309": "Independiente del Valle", "28218": "Independiente (Panamá)", "2419": "River Plate (Uruguai)", "866": "Nacional (Uruguai)", "7098": "Nacional (Paraguai)",
          "982": "Nacional da Madeira", "3631": "América do México", "10663": "Liverpool (Uruguai)", "7020": "Everton (Chile)"}
OUTROS_NOMES = {"athletico paranaense": "athletico-pr", "atletico paranaense": "athletico-pr", "atletico pr": "athletico-pr", "club athletico paranaense": "athletico-pr",
                "clube atletico mineiro": "atletico-mg", "atletico mineiro": "atletico-mg", "sao paulo fc": "sao-paulo", "santos fc": "santos", "rb bragantino": "bragantino",
                "red bull bragantino": "bragantino", "vasco da gama": "vasco", "clube do remo": "remo", "esporte clube bahia": "bahia", "ec bahia": "bahia", "ec vitoria": "vitoria",
                "esporte clube vitoria": "vitoria", "sc internacional": "internacional", "botafogo fr": "botafogo", "botafogo de futebol e regatas": "botafogo",
                "fortaleza esporte clube": "fortaleza", "fortaleza ec": "fortaleza", "esporte clube juventude": "juventude", "ec juventude": "juventude",
                "gremio novorizontino": "novorizontino", "vila nova futebol clube go": "vila-nova", "vila nova futebol clube": "vila-nova", "vila nova fc": "vila-nova"}
EXTENSO = {"IDV": "Independiente del Valle", "Novorizont.": "Novorizontino", "CA Progreso": "Progreso", "Vélez": "Vélez Sarsfield", "Ibrachina": "Ibrachina",
           "Taboão Serra": "Taboão da Serra", "RB Brasil": "Red Bull Brasil", "Red Bull": "Red Bull Brasil", "Desp. Brasil": "Desportivo Brasil", "CD América": "América de Cali", "Defensor SC": "Defensor Sporting", "Estudiantes LP": "Estudiantes de La Plata",
           "Atl. Rafaela": "Atlético de Rafaela", "Atl. Sorocaba": "Atlético Sorocaba", "Atl. Tembetary": "Atlético Tembetary", "Boston Riv.": "Boston River",
           "Germ. Beerschot": "Beerschot", "Germinal Beerschot": "Beerschot", "Dep. Cali": "Deportivo Cali", "Junior": "Junior Barranquilla", "Liverpool FC": "Liverpool",
           "Marcílio": "Marcílio Dias", "Inter Palmira": "Internacional de Palmira", "Wanderers": "Montevideo Wanderers", "Interclube": "Interclube", "CA Cerro": "Cerro",
           "Sevilla FC": "Sevilla", "GO Audax": "Audax", "FCC": "FCC", "Inter Milan": "Inter de Milão", "SC Braga": "Braga", "Nacional": "Nacional",
           "RM Castilla": "Real Madrid", "Atl. Malagueño": "Málaga", "RB Juniors": "Red Bull Salzburg", "LASK Juniors OÖ": "LASK", "B. Leverkusen": "Bayer Leverkusen",
           "Bor. Dortmund": "Borussia Dortmund", "E. Frankfurt": "Eintracht Frankfurt", "A. Vienna": "Austria Vienna", "Sport. Cristal": "Sporting Cristal",
           "Ph. Union": "Philadelphia Union", "Barracas C.": "Barracas Central", "Zenit 2 S-Pb": "Zenit", "Whitecaps": "Vancouver Whitecaps", "Unión Santa Fe": "Unión de Santa Fe"}


# "Joinville-SC" -> "Joinville", mas "Botafogo-SP" e "Cruzeiro-RS" ficam: sem o estado, virariam outro clube
HOMONIMOS = {"botafogo", "guarani", "cruzeiro", "america", "atletico", "comercial", "independente", "river", "rio branco", "sao jose", "nacional", "operario", "santa cruz",
             "gremio", "flamengo", "fluminense", "palmeiras", "santos", "internacional", "vitoria", "bahia", "real", "sport", "juventude", "portuguesa", "sao raimundo", "tiradentes"}


def limpa_nome(nome):
    """Nome de clube como o torcedor lê: sem "FC", "SC" e a sigla do estado sobrando."""
    n = EXTENSO.get(nome, nome) or ""
    m = re.match(r"^(.+?)(?:-| \()([A-Z]{2})\)?$", n)
    if m and _chave(m.group(1)) not in HOMONIMOS:
        n = m.group(1)
    curto = re.sub(r"\s+(?:FC|SC|fB|FF|CF|AC|EC|BC|BK|IF|FK|SK)$|^(?:FC|CD|CA|SC|EC|CF|AD|AC|GO|AS|SSC|RSC|KRC|TSG|VfB|VfL|OGC|RCD|UD|AJ|SM|KAA|Clube|Club) (?=[A-ZÀ-Ý])", "", n).strip()
    return EXTENSO.get(curto, curto) if len(curto) > 3 else n


def _ler(arq):
    try:
        return json.loads(Path(arq).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def _chave(nome):
    return " ".join(re.sub(r"[^a-z0-9 ]", " ", T._ascii(nome)).split())


def _ano(nasc, idade=None, hoje=None):
    if nasc and re.match(r"\d{4}", str(nasc)):
        return int(str(nasc)[:4])
    return (hoje or date.today()).year - int(idade) if idade else None


def eh_base(nome):
    """Time de base ou reserva (a regra das carreiras e mais "Krasnodar 2", "Academy" abreviado)."""
    return T.e_base(nome) or bool(re.search(r"\s(?:2|acad\.|ac\.|jun\.|y\d\d)$|^zenit 2", str(nome or ""), re.I))


def sem_sufixo(nome):
    """"Cruzeiro U20" -> "Cruzeiro"; "Sport B" -> "Sport"."""
    n = str(nome or "").strip()
    while SUFIXO.search(n) and n.lower() not in T.NAO_BASE:
        n = SUFIXO.sub("", n).strip()
    return n


def principais(linhas):
    """{id do time de base: id do time principal}: para onde vai a maioria de quem sai dele (U17 -> U20 -> principal)."""
    vai, nome = defaultdict(Counter), {}
    for rr in linhas.values():
        for r in rr:
            nome.setdefault(r[1], r[2])
            nome.setdefault(r[3], r[4])
            if r[2] and r[4] and eh_base(r[2]) and not T.NAO_CLUBE.match(r[4].strip()):
                vai[r[1]][r[3]] += 1
    out = {}
    for b in list(vai):
        atual, vistos = b, set()
        while atual not in vistos and eh_base(nome.get(atual, "")):
            vistos.add(atual)
            # só sobe para um time que divide o nome com ele, ou que recebe a maior parte dos jogadores
            saidas = vai.get(atual) or {}
            total = sum(saidas.values())
            op = [(n, i) for i, n in saidas.items() if i not in vistos and (_parecido(nome[atual], nome[i]) or (n >= 5 and n / total >= 0.4))]
            if not op:
                break
            atual = max(op)[1]
        if not eh_base(nome.get(atual, "")):
            out[b] = atual
    return out


def _parecido(a, b):
    a, b = set(_chave(sem_sufixo(a)).split()) - T.GENERICAS, set(_chave(sem_sufixo(b)).split()) - T.GENERICAS
    return bool(a & b) or any(x[:5] == y[:5] for x in a for y in b if len(x) > 3 and len(y) > 3)


def pelas_transferencias(transf, nasc, princ):
    """(id TM do clube revelador, nome cru, [ids dos clubes por onde passou até os 19]) ou None se a história começa tarde.
    transf = [[data, id origem, origem, id destino, destino, valor], ...] em ordem; nasc = ano de nascimento ou None."""
    passos = []  # [ano de entrada ou None, id, nome]
    for d, oid, onome, did, dnome, _v in transf:
        if not passos:
            passos.append([None, oid, onome])
        passos.append([int(d[:4]), did, dnome])
    passos = [p for p in passos if p[2] and not T.NAO_CLUBE.match(p[2].strip())]
    if not passos:
        return None
    primeiro = int(transf[0][0][:4])
    if nasc and primeiro - nasc > IDADE_TM:
        return None  # a primeira transferência conhecida é de um jogador já rodado
    if not nasc and not eh_base(passos[0][2]):
        return None  # sem idade, só vale quem começa num time de base
    idade = lambda p: 0 if p[0] is None else p[0] - nasc if nasc else 15 + p[0] - primeiro  # noqa: E731
    sobe = lambda p: princ.get(p[1], p[1]) if eh_base(p[2]) else p[1]  # noqa: E731
    jovens = [sobe(p) for p in passos if idade(p) <= IDADE_BASE]
    achado = None
    for k, p in enumerate(passos):
        if eh_base(p[2]) and idade(p) <= IDADE_BASE:
            achado = p
            seg = passos[k + 1] if k + 1 < len(passos) else None
            if seg and not eh_base(seg[2]) and sobe(p) == seg[1]:
                break  # subiu ao profissional do próprio clube
    achado = achado or passos[0]
    return sobe(achado), achado[2], jovens


def resumir(bruto, nascimentos, hoje=None):
    """Resumo do transfers.csv.gz: {clubes: {id: nome}, j: {id TM: [clube revelador, jovens...]}, nomes: {clube do site: {nome: [id TM, ano de nascimento]}}}."""
    linhas, quem = {}, {}
    for x in T.linhas_csv(bruto):
        pid, d = str(x.get("player_id") or ""), (x.get("transfer_date") or "")[:10]
        if pid and re.fullmatch(r"\d{4}-\d\d-\d\d", d):
            linhas.setdefault(pid, []).append([d, str(x.get("from_club_id") or ""), x.get("from_club_name") or "", str(x.get("to_club_id") or ""), x.get("to_club_name") or "", None])
            quem[pid] = x.get("player_name") or ""
    for v in linhas.values():
        v.sort(key=lambda r: r[0])
        v[:] = T._encadeia(v)
    princ, nomes = principais(linhas), T.nomes_clubes(linhas)
    j, clubes, por_nome = {}, {}, defaultdict(lambda: defaultdict(set))
    corte = f"{(hoje or date.today()).year - 4}-01-01"
    for pid, rr in linhas.items():
        r = pelas_transferencias(rr, _ano(nascimentos.get(pid)), princ)
        if r:
            cid, cru, jovens = r
            nome = nomes.get(cid) if not eh_base(nomes.get(cid, "x U20")) else sem_sufixo(cru)
            nome = T.nome_bonito(nome)
            clubes[cid] = POR_ID.get(cid) or limpa_nome(nome)
            j[pid] = [cid] + [T.TM_SITE[x] for x in dict.fromkeys(jovens) if x in T.TM_SITE and x != cid]
        for t in rr:
            if t[0] >= corte:
                for i in (t[1], t[3]):
                    s = T.TM_SITE.get(princ.get(i, i))
                    if s:
                        por_nome[s][_chave(quem[pid])].add(pid)
    unicos = {s: {n: [next(iter(ids)), _ano(nascimentos.get(next(iter(ids))))] for n, ids in d.items() if n and len(ids) == 1} for s, d in por_nome.items()}
    return {"v": VERSAO, "clubes": clubes, "j": j, "nomes": unicos}


def pela_carreira(car, nasc):
    """Primeiro clube da carreira publicada, se ele chegou lá novo."""
    c = next((x for x in car or [] if x.get("c") or x.get("s")), None)
    if not c or not nasc or not c.get("i") or not 14 <= c["i"] - nasc <= IDADE_ESTREIA:
        return None
    return c


def tarja(nome, s, l, cid, rotulo_base, fonte):
    if not nome and not s:
        return {"c": None, "s": None, "l": None, "r": "Origem não confirmada", "cria": 0, "f": None}
    nome = NOME_SITE.get(s) or limpa_nome(nome)
    cria = bool(s) and s == cid
    fem = s == "chapecoense" or bool(FEMININO.match(nome))
    return {"c": nome, "s": s, "l": None if s else l, "r": rotulo_base(cid) if cria else f"Revelado {'pela' if fem else 'pelo'} {nome}", "cria": int(cria), "f": fonte}


def escudos(carreiras, extras=None):
    """{nome do clube: link do escudo} das carreiras publicadas e dos times do mercado global (só ESPN e os do site)."""
    esc = {}
    for car in carreiras.values():
        for tr in car.values():
            for x in tr:
                if x.get("l") and x.get("c"):
                    esc.setdefault(_chave(x["c"]), x["l"])
    for nome, l in extras or []:
        if nome and l:
            esc.setdefault(_chave(nome), l)
    return esc


def aplicar(mercado, resumo, carreiras, rotulo_base, elencos=None, conferidas=None, esc=None, hoje=None, livres=()):
    """Põe "origem" em cada jogador de `mercado` ({clube: {elenco, emprestados}}). Devolve {fonte: quantos}."""
    hoje = hoje or date.today()
    conferidas = conferidas if conferidas is not None else _ler(CONFERIDAS).get("jogadores") or {}
    esc = esc if esc is not None else escudos(carreiras)
    anterior = {}
    for c in ((elencos or {}).get("competicoes") or {}).values():
        for cl in (c.get("clubes") or {}).values():
            for r in cl.get("jogadores") or []:
                if len(r) > 9 and r[9] and r[9][0]:
                    anterior[str(r[0])] = r[9][0]
    site_por_nome = {**{_chave(n): s for s, n in NOME_SITE.items()}, **OUTROS_NOMES}
    J, clubes, nomes = resumo.get("j") or {}, resumo.get("clubes") or {}, resumo.get("nomes") or {}
    # o mesmo código do Transfermarkt em dois jogadores: vale para quem mais jogou; o outro fica sem (seria a origem errada)
    dono_tid = {str((j.get("tm") or {}).get("id")): ((10 ** 6, True), str(j["id"])) for j in livres if (j.get("tm") or {}).get("id")}
    for cid, d in mercado.items():
        for j in d.get("elenco") or []:
            tid = str((j.get("tm") or {}).get("id") or "")
            if tid and (j.get("min") or 0, bool(j.get("idade"))) > dono_tid.get(tid, ((-1, False), None))[0]:
                dono_tid[tid] = ((j.get("min") or 0, bool(j.get("idade"))), str(j["id"]))
    conta = Counter()
    for cid, d in mercado.items():
        for j in (d.get("elenco") or []) + (d.get("emprestados") or []):
            tid = str((j.get("tm") or {}).get("id") or "")
            nasc = _ano(j.get("nasc"), j.get("idade"), hoje)
            if not tid:  # pelo nome, no mesmo clube: só com a idade batendo (há dois "Vitinho" que passaram pelo Athletico)
                for n in (j.get("nome"), j.get("nomeCompleto")):
                    achado = (nomes.get(cid) or {}).get(_chave(n))
                    if achado and (not nasc or (achado[1] and abs(achado[1] - nasc) <= 1)):
                        tid = str(achado[0])
                        break
            if tid in dono_tid and str(j.get("id")).isdigit() and dono_tid[tid][1] != str(j["id"]):
                tid = ""
            base = (j.get("base") or {}).get("clube")
            daqui = carreiras.get(cid) or {}
            car = daqui.get(str(j.get("id"))) or daqui.get(str(j.get("espn")))
            m = conferidas.get(f"{cid}:{j.get('id')}")
            nome = s = f = logo = None
            if m:
                nome, s, f = m.get("c"), m.get("s"), "conferido"
            elif base == cid:
                s, f = cid, "base"
            elif tid in J:
                alvo, *jovens = J[tid]
                s, nome, f = T.TM_SITE.get(alvo), clubes.get(alvo), "Transfermarkt"
                if base and base in jovens:
                    s, f = base, "base"
            elif base:
                s, f = base, "base"
            if not nome and not s:
                c = pela_carreira(car, nasc)
                if c:
                    nome, s, f = c.get("c"), c.get("s") or site_por_nome.get(_chave(c.get("c"))), "carreira"
                    nome, logo = limpa_nome(nome), c.get("l")
            if not nome and not s and eh_base(anterior.get(tid, "")):
                nome = T.nome_bonito(re.sub(r"^(CR|EC|SC|FC|SE|CA|AC) ", "", sem_sufixo(anterior[tid])))
                s, f = site_por_nome.get(_chave(nome)), "Transfermarkt"
            j["origem"] = tarja(nome, s, logo or (esc.get(_chave(nome)) if nome else None), cid, rotulo_base, f)
            conta[j["origem"]["f"] or "sem fonte"] += 1
    return dict(conta)


def publico(resumo, ids, esc, mercado=None, rotulo_base=None):
    """O arquivo do mercado global: só os jogadores que aparecem lá e só os clubes usados.
    j = {id TM: nº do clube}; e = {id ESPN: nº do clube} dos elencos do site; rotulos = a tarja de cria de cada clube."""
    n, clubes, j, e = {}, [], {}, {}
    for pid in ids:
        r = (resumo.get("j") or {}).get(pid)
        if not r:
            continue
        s, nome = T.TM_SITE.get(r[0]), resumo["clubes"].get(r[0])
        if r[0] not in n:
            n[r[0]] = len(clubes)
            t = tarja(nome, s, esc.get(_chave(nome)), None, None, "Transfermarkt")
            clubes.append([t["c"], s, t["l"], t["r"]])
        j[pid] = n[r[0]]
    onde = {(c[0], c[1]): i for i, c in enumerate(clubes)}
    for d in (mercado or {}).values():
        for x in d.get("elenco") or []:
            o = x.get("origem") or {}
            if not o.get("c"):
                continue
            k = (o["c"], o["s"])
            if k not in onde:
                onde[k] = len(clubes)
                clubes.append([o["c"], o["s"], o["l"], tarja(o["c"], o["s"], o["l"], None, None, None)["r"]])
            e[str(x["id"])] = onde[k]
    return {"fonte": "transfermarkt-datasets (CC0)", "clubes": clubes, "j": j, "e": e, "rotulos": {s: rotulo_base(s) for s in NOME_SITE} if rotulo_base else {}}


# ---------------------------------------------------------------------------
# rodada do robô
# ---------------------------------------------------------------------------
def nascimentos():
    """{id TM: data de nascimento} das páginas de elenco e do índice de valores."""
    out = {}
    for c in (_ler(RAIZ / "server" / "dados-tm" / "elencos.json").get("competicoes") or {}).values():
        for cl in (c.get("clubes") or {}).values():
            for r in cl.get("jogadores") or []:
                if len(r) > 4 and r[4]:
                    out[str(r[0])] = r[4]
    for pid, x in (_ler(RAIZ / "server" / "cache" / "valores-tm.json").get("j") or {}).items():
        if isinstance(x, dict) and x.get("d"):
            out.setdefault(str(pid), x["d"])
    return out


def atualizar_resumo(agora=None, arquivo=None):
    """Refaz server/dados-tm/origens.json se o conjunto de transferências mudou (conferido uma vez por dia)."""
    agora = agora or time.time()
    r = _ler(RESUMO)
    if arquivo:
        bruto, etag = Path(arquivo).read_bytes(), None
    else:
        if r.get("v") == VERSAO and agora - r.get("conferido", 0) < T.CONFERIR:
            return r
        _b, etag = T._baixa(metodo="HEAD")
        if r.get("v") == VERSAO and etag and etag == r.get("etag"):
            r["conferido"] = agora
            RESUMO.write_text(json.dumps(r, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
            return r
        bruto, etag = T._baixa()
    novo = {**resumir(bruto, nascimentos()), "etag": etag, "conferido": agora}
    if len(novo["j"]) < 5000:
        raise ValueError(f"resumo das transferências com só {len(novo['j'])} jogadores: fica o anterior")
    RESUMO.write_text(json.dumps(novo, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
    return novo


def rodar(mercado, glob=None, arquivo=None):
    """Uma rodada: confere o resumo, põe a tarja em todo jogador dos clubes e grava o arquivo do mercado global."""
    import verifica_jogadores as V
    try:
        resumo = atualizar_resumo(arquivo=arquivo)
    except Exception as ex:
        if P:
            P.log("origem dos jogadores (transferências)", ex)
        resumo = _ler(RESUMO)
    carreiras = {}
    for cid in mercado:
        k = _ler(RAIZ / "dados" / "carreiras" / f"{cid}.json")
        carreiras[cid] = k.get("jogadores", k) if isinstance(k, dict) else {}
    ids, times = set(), []
    for arq in sorted((RAIZ / "dados" / "mercado").glob("global*.json")):
        g = _ler(arq)
        if g.get("jogadores") and "detalhes" not in arq.name:
            ids |= {str(r[14]) for r in g["jogadores"] if len(r) > 14 and r[14]}
            times += [(t[0], t[1]) for t in (g.get("times") or {}).values() if len(t) > 1]
    esc = escudos(carreiras, times)
    conta = aplicar(mercado, resumo, carreiras, V.rotulo_base, _ler(RAIZ / "server" / "dados-tm" / "elencos.json"), esc=esc, livres=_ler(RAIZ / "dados" / "mercado" / "livres.json").get("jogadores") or [])
    import escudos_locais as EL
    EL.elencos(mercado)
    if resumo.get("j"):
        PUBLICO.write_text(json.dumps(publico(resumo, sorted(ids), esc, mercado, V.rotulo_base), ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
    if P:
        P.log("origem dos jogadores:", ", ".join(f"{k} {v}" for k, v in sorted(conta.items(), key=lambda x: -x[1])))
    return conta
