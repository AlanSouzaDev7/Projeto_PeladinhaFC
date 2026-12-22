# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 54f4b89b71 · Entre Linhas
"""Entre Linhas — robôs de notícias de cada clube das ligas de fora do Brasil.

Um "robô" por clube, em rodízio: a cada rodada do robô de dados (dados.yml) uma parte dos clubes é lida, começando pelos
que jogam perto de hoje e pelos lidos há mais tempo. Assim os 355 clubes ficam em dia sem deixar a rodada lenta nem
bater no limite do Google Notícias (só título, veículo, data e link: nada do texto da notícia é copiado).

Cada clube é procurado duas vezes: em português (o que a imprensa brasileira diz) e na língua do país, nos jornais de lá
(BBC e Sky na Inglaterra, Marca e AS na Espanha, Gazzetta na Itália, kicker na Alemanha, L'Équipe na França, Record e
A Bola em Portugal, Olé na Argentina...). A manchete só fica se o nome do clube está no título.

Análise de cada manchete:
  tipo        técnico, lesão, contratação, saída, jogo (ou nenhum), por palavras em seis línguas;
  rumor       "interessa", "could", "podría", "potrebbe"... nunca vira fato;
  confiável   o veículo está na lista de veículos conferidos do país (ou é agência: Reuters, AP, AFP, EFE, ANSA, dpa).
Fato confirmado: o mesmo tipo de notícia (sem rumor) em DOIS veículos confiáveis de grupos diferentes, em até 72 horas.
Os fatos confirmados de técnico, contratação e saída também vão para dados/ligas/noticias-avisos.json, que os robôs de
manutenção usam para conferir o que o site mostra (técnico, elenco).

Saída: dados/ligas/noticias-<liga>.json  {"liga", "atualizado", "clubes": {id do site: {"itens", "fatos", "lido"}}}.
"""
import re
import time
import unicodedata
import urllib.parse

P = None  # placar_api
LM = None  # ligas_mundo
COMP = None  # competicoes
ORIGINAL = {}  # nome do clube no site -> nome original da ESPN (o inverso de ligas_mundo.NOMES)

ESTADO = "comp-noticias-clubes.json"  # server/cache/comp-*.json é guardado entre as rodadas do robô
POR_RODADA = 24  # clubes lidos por rodada (2 consultas cada): os 355 dão a volta em cerca de 15 rodadas
TEMPO_MAX = 75  # segundos: passou disso, o resto fica para a próxima rodada
FRESCO_H = {True: 2, False: 6}  # horas até ler de novo: clube com jogo perto de hoje / sem jogo
DIAS = 4  # manchetes mais velhas que isso saem
POR_CLUBE = 12
JANELA_FATO_H = 72
PAUSA = 0.8  # segundos antes de cada consulta

# língua do Google Notícias em cada país: (hl, gl, ceid)
LINGUA = {"inglaterra": ("en-GB", "GB", "GB:en"), "espanha": ("es", "ES", "ES:es"), "italia": ("it", "IT", "IT:it"), "alemanha": ("de", "DE", "DE:de"),
          "franca": ("fr", "FR", "FR:fr"), "portugal": ("pt-PT", "PT", "PT:pt-150"), "arabia-saudita": ("en-US", "US", "US:en"),
          "estados-unidos": ("en-US", "US", "US:en"), "argentina": ("es-419", "AR", "AR:es-419")}
PT_BR = ("pt-BR", "BR", "BR:pt-419")

# veículos conferidos (nome como o Google Notícias mostra, sem acento e em minúsculas) -> grupo. Dois do mesmo grupo
# contam como uma fonte só (ge e O Globo; The Athletic e New York Times).
VEICULOS = {
    # Brasil
    "ge": "globo", "globo esporte": "globo", "o globo": "globo", "sportv": "globo", "espn brasil": "espn", "espn": "espn", "espn fc": "espn", "uol": "uol", "uol esporte": "uol",
    "lance!": "lance", "lance": "lance", "gazeta esportiva": "gazeta", "terra": "terra", "cnn brasil": "cnn", "tnt sports brasil": "tnt", "tnt sports": "tnt", "estadao": "estadao",
    "folha de s.paulo": "folha", "trivela": "trivela", "placar": "placar", "revista placar": "placar", "goal brasil": "goal", "goal.com": "goal", "goal": "goal", "band": "band",
    # Inglaterra
    "bbc": "bbc", "bbc sport": "bbc", "sky sports": "sky", "the guardian": "guardian", "the athletic": "athletic", "the new york times": "athletic", "the independent": "independent",
    "the telegraph": "telegraph", "the times": "times", "evening standard": "standard", "manchester evening news": "reach", "liverpool echo": "reach", "football.london": "reach",
    "mirror": "reach", "talksport": "talksport", "daily mail": "mail", "the sun": "sun", "football365": "f365", "90min": "90min",
    # Espanha
    "marca": "marca", "as": "as", "diario as": "as", "as.com": "as", "mundo deportivo": "md", "sport": "sport", "relevo": "relevo", "el pais": "elpais", "cadena ser": "ser",
    "cope": "cope", "estadio deportivo": "ed", "el mundo": "elmundo", "la vanguardia": "vanguardia", "rtve": "rtve", "europa press": "europapress", "el desmarque": "desmarque",
    # Itália
    "la gazzetta dello sport": "gazzetta", "gazzetta dello sport": "gazzetta", "corriere dello sport": "cds", "tuttosport": "tuttosport", "sky sport": "skyit", "sky sport italia": "skyit",
    "calciomercato.com": "cm", "football italia": "fi", "la repubblica": "repubblica", "rai sport": "rai", "corriere della sera": "corriere", "tmw": "tmw", "tuttomercatoweb": "tmw",
    # Alemanha
    "kicker": "kicker", "bild": "bild", "sport1": "sport1", "sportschau": "ard", "spox": "spox", "transfermarkt": "tm", "frankfurter allgemeine": "faz", "faz": "faz",
    "suddeutsche zeitung": "sz", "der spiegel": "spiegel", "spiegel": "spiegel", "t-online": "tonline", "ran": "ran", "ndr": "ard", "wdr": "ard", "br24": "ard", "sky sport news": "skyde",
    # França
    "l'equipe": "equipe", "lequipe": "equipe", "rmc sport": "rmc", "le parisien": "parisien", "foot mercato": "footmercato", "france football": "ff", "ouest-france": "ouest",
    "le figaro": "figaro", "la provence": "provence", "20 minutes": "20min", "eurosport": "eurosport", "le monde": "lemonde", "francetv sport": "francetv", "footmercato": "footmercato",
    # Portugal
    "record": "record", "a bola": "abola", "o jogo": "ojogo", "maisfutebol": "maisfutebol", "zerozero": "zerozero", "sic noticias": "sic", "rtp": "rtp", "observador": "observador",
    "expresso": "expresso", "publico": "publico", "cnn portugal": "cnnpt", "tvi": "tvi",
    # Arábia Saudita
    "arab news": "arabnews", "saudi gazette": "saudigazette", "the national": "national", "al arabiya english": "alarabiya", "gulf news": "gulfnews", "khaleej times": "khaleej",
    # Estados Unidos
    "mlssoccer.com": "mls", "mls": "mls", "mls soccer": "mls", "cbs sports": "cbs", "yahoo sports": "yahoo", "usl championship": "usl", "uslchampionship.com": "usl", "fox sports": "fox",
    "sports illustrated": "si", "si.com": "si", "the washington post": "wapo", "los angeles times": "lat",
    # Argentina
    "ole": "ole", "tyc sports": "tyc", "clarin": "clarin", "la nacion": "lanacion", "infobae": "infobae", "pagina12": "p12", "pagina/12": "p12", "espn argentina": "espn",
    "doble amarilla": "dobleamarilla", "tn": "tn", "todo noticias": "tn", "perfil": "perfil",
    # agências (valem em qualquer país)
    "reuters": "reuters", "associated press": "ap", "ap news": "ap", "afp": "afp", "efe": "efe", "agencia efe": "efe", "ansa": "ansa", "dpa": "dpa", "lusa": "lusa",
}

RUMOR = re.compile(r"\?|\b(interess\w*|could|may|might|eyes?|eyeing|linked|links?|target\w*|rumou?r\w*|monitor\w*|consider\w*|weigh\w*|plan\w*|want\w*|"
                   r"podria|podrian|sondea\w*|negocia\w*|apunta|suena|se interesa|quiere|potrebbe|potrebbero|piace|sondaggio|tratta\w*|obiettivo|"
                   r"konnte|koennte|interessiert|beobachtet|im visier|pourrait|interesse|vise|piste|cible|pode|podem|quer|mira|sonda\w*|avalia|estuda|cogita|perto de)\b", re.I)
TIPOS = [
    ("tecnico", re.compile(r"\b(tecnico|treinador|tecnica|head coach|coach|manager|boss|sacked|sacks|appoint\w*|entrenador|dt|destitu\w*|cesad\w*|allenatore|esonera\w*|"
                           r"mister|trainer|cheftrainer|entlass\w*|entraineur|limoge\w*|demiti\w*|demissao|demite)\b", re.I)),
    ("lesao", re.compile(r"\b(lesao|lesoes|lesionad\w*|machuc\w*|contusao|injur\w*|hamstring|ruled out|lesion|lesiones|baja|bajas|infortun\w*|stop|verletz\w*|ausfall|fallt aus|"
                         r"blessure|blesse\w*|forfait|desfalque)\b", re.I)),
    ("contratacao", re.compile(r"\b(contrata\w*|reforco|reforcos|anuncia\w*|assina\w*|signs?|signing|signed|completes?|joins?|unveil\w*|ficha\w*|firma\w*|incorpora\w*|"
                               r"ingaggi\w*|acquist\w*|ufficiale|verpflicht\w*|wechselt|holt|unterschreibt|signe|recrue|officialise)\b", re.I)),
    ("saida", re.compile(r"\b(deixa|saida|rescind\w*|rescisao|vendid\w*|leaves?|departs?|released|exit|sold|deja|salida|abandona|rescinde|lascia|addio|cessione|ceduto|"
                         r"verlasst|abgang|trennt sich|quitte|depart|resilie)\b", re.I)),
    ("jogo", re.compile(r"\b(vence|venceu|empata|empatou|perde|perdeu|goleia|goleada|beat|beats|draw|drew|win|wins|won|loss|lose|thrash\w*|gana|gano|empate|pierde|vince|"
                        r"pareggi\w*|batte|gewinnt|siegt|remis|verliert|bat|s'impose|nul|defaite|x \d)\b", re.I)),
]
NOMES_TIPO = {"tecnico": "Técnico", "lesao": "Lesão", "contratacao": "Contratação", "saida": "Saída", "jogo": "Jogo"}


def sem_acento(t):
    return "".join(c for c in unicodedata.normalize("NFKD", str(t or "")) if not unicodedata.combining(c)).lower().strip()


def grupo(veiculo):
    v = sem_acento(veiculo)
    if v in VEICULOS:
        return VEICULOS[v]
    v2 = re.sub(r"^(www\.)|\.(com|co\.uk|es|it|de|fr|pt|com\.ar|com\.br)$", "", v)
    return VEICULOS.get(v2)


def analisa(titulo):
    """(tipo, rumor) de uma manchete."""
    t = sem_acento(titulo)
    tipo = next((k for k, rx in TIPOS if rx.search(t)), None)
    return tipo, bool(RUMOR.search(t))


def fala_do_clube(titulo, nomes):
    """O nome do clube (ou um apelido conhecido) está no título como palavra inteira."""
    t = sem_acento(titulo)
    return any(re.search(rf"(?<![a-z0-9]){re.escape(n)}(?![a-z0-9])", t) for n in nomes if len(n) >= 3)


def fatos(itens, agora):
    """Mesmo tipo (sem rumor) em dois veículos confiáveis de grupos diferentes, em até 72 h: fato confirmado."""
    por = {}
    for x in itens:
        if x.get("tipo") in (None, "jogo") or x.get("rumor") or not x.get("grupo") or agora - x["ts"] > JANELA_FATO_H * 3600:
            continue
        por.setdefault(x["tipo"], []).append(x)
    out = []
    for tipo, l in por.items():
        grupos = sorted({x["grupo"] for x in l})
        if len(grupos) >= 2:
            l.sort(key=lambda x: -x["ts"])
            out.append({"tipo": tipo, "nome": NOMES_TIPO[tipo], "fontes": len(grupos), "veiculos": sorted({x["source"] for x in l})[:5],
                        "titulo": l[0]["title"], "link": l[0]["link"], "ts": l[0]["ts"]})
    return sorted(out, key=lambda f: -f["ts"])


# ---------------------------------------------------------------------------
# nomes de busca de cada clube: o do site, o original da ESPN e os apelidos que a imprensa local usa
# ---------------------------------------------------------------------------
APELIDOS = {
    "bayern-de-munique": ["Bayern", "Bayern Munchen", "Bayern Munich", "FC Bayern"], "borussia-dortmund": ["Dortmund", "BVB"], "barcelona": ["Barca", "FC Barcelona"],
    "atletico-de-madrid": ["Atletico Madrid", "Atleti"], "real-madrid": ["Real Madrid"], "manchester-united": ["Man United", "Man Utd"], "manchester-city": ["Man City"],
    "tottenham": ["Spurs", "Tottenham Hotspur"], "psg": ["Paris Saint-Germain", "PSG", "Paris SG"], "inter-de-milao": ["Inter", "Inter Milan", "Internazionale"], "milan": ["AC Milan", "Milan"],
    "juventus": ["Juventus", "Juve"], "bayer-leverkusen": ["Leverkusen"], "olympique-de-marselha": ["Marseille", "Olympique de Marseille", "OM"], "lyon": ["Olympique Lyonnais", "Lyon", "OL"], "sporting": ["Sporting CP", "Sporting"],
    "benfica": ["Benfica"], "porto": ["FC Porto"], "river-plate": ["River Plate", "River"], "boca-juniors": ["Boca Juniors", "Boca"], "al-hilal": ["Al Hilal", "Al-Hilal"],
    "al-nassr": ["Al Nassr", "Al-Nassr"], "inter-miami-cf": ["Inter Miami"], "la-galaxy": ["LA Galaxy", "Galaxy"],
}


# homônimos: manchete com o nome seguido destes complementos é de outro clube ou de uma pessoa
EXCLUI = {
    "everton": r"everton (ribeiro|cebolinha|soares|galdino|felipe|de vina del mar|vina)", "arsenal": r"arsenal de sarandi|arsenal tula|arsenal kyiv",
    "liverpool": r"liverpool (de montevideo|fc montevideo|montevideo)", "barcelona": r"barcelona (sc|sporting club|de guayaquil)|barcelona de guayaquil",
    "independiente": r"independiente (del valle|medellin|santa fe|petrolero|rivadavia)", "racing-club": r"racing (santander|de santander|de ferrol|ferrol|montevideo|de cordoba|strasbourg|club de montevideo)",
    "sporting": r"sporting (cristal|kansas city|kc|gijon|de gijon|braga)", "nacional": r"nacional (montevideo|de montevideo|medellin|asuncion|potosi)",
    "rangers": r"queens park rangers", "inter-de-milao": r"inter (miami|de lime|de limeira)|internacional", "river-plate": r"river plate (montevideo|de montevideo|asuncion)",
    "talleres": r"talleres (de remedios|remedios de escalada)", "real-madrid": r"real madrid (castilla|femenino)",
}
AMBIGUOS = set()  # palavras que aparecem no nome de mais de um clube ("juniors", "tucuman"): não servem de apelido


def nomes_do_clube(sid, cad, original):
    n = {sem_acento(cad.get("name")), sem_acento(cad.get("abbr")), sem_acento(original)}
    n |= {sem_acento(x) for x in APELIDOS.get(sid, [])}
    # "Bayer Leverkusen" também é "Leverkusen" (só quando a palavra é de um clube só)
    for x in list(n):
        partes = re.split(r"[\s-]+", x or "")
        if len(partes) >= 2 and len(partes[-1]) >= 6 and partes[-1] not in AMBIGUOS:
            n.add(partes[-1])
    return sorted(x for x in n if x and len(x) >= 3)


def palavras_ambiguas(nomes_completos):
    cont = {}
    for nome in nomes_completos:
        for w in set(re.split(r"[\s-]+", sem_acento(nome))):
            cont[w] = cont.get(w, 0) + 1
    return {w for w, k in cont.items() if k > 1}


def _consulta(nome, lingua, dias):
    hl, gl, ceid = lingua
    url = "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": f'"{nome}" when:{dias}d', "hl": hl, "gl": gl, "ceid": ceid})
    raw = P.get(url)
    if re.search(rb"<!(DOCTYPE|ENTITY)", raw, re.I):
        raise ValueError("RSS com declarações não permitidas")
    import xml.etree.ElementTree as ET
    import email.utils
    out = []
    for it in ET.fromstring(raw).iter("item"):
        src = it.find("source")
        try:
            ts = email.utils.parsedate_to_datetime(it.findtext("pubDate")).timestamp()
        except Exception:
            ts = 0
        link = P.clean_link(it.findtext("link"))
        if link:
            out.append({"title": P.clean_text((it.findtext("title") or "").rsplit(" - ", 1)[0], 240), "link": link,
                        "source": P.clean_text(src.text if src is not None else "", 60), "ts": int(ts)})
    return out


def le_clube(sid, cad, original, pais, agora):
    """As manchetes do clube nas duas línguas, filtradas e analisadas. Em português vale o nome do site ("Bayern de
    Munique"); na língua do país, o nome que a imprensa de lá usa (o 1º apelido conhecido, ou o original da ESPN)."""
    nomes = nomes_do_clube(sid, cad, original)
    local = (APELIDOS.get(sid) or [original or cad.get("name")])[0]
    itens = []
    for lingua, busca in ((PT_BR, cad.get("name") or original), (LINGUA.get(pais, PT_BR), local)):
        time.sleep(PAUSA)
        for x in _consulta(busca, lingua, DIAS):
            if agora - x["ts"] > DIAS * 86400 or not fala_do_clube(x["title"], nomes):
                continue
            if EXCLUI.get(sid) and re.search(EXCLUI[sid], sem_acento(x["title"])):
                continue
            tipo, rumor = analisa(x["title"])
            itens.append({**x, "tipo": tipo, "rumor": rumor, "grupo": grupo(x["source"]), "lingua": lingua[0][:2]})
    vistos, out = set(), []
    for x in sorted(itens, key=lambda x: (-bool(x["grupo"]), -x["ts"])):  # confiáveis primeiro na disputa por vaga
        k = sem_acento(x["title"])[:60]
        if k not in vistos:
            vistos.add(k)
            out.append(x)
    out = sorted(out[: POR_CLUBE * 2], key=lambda x: -x["ts"])
    return {"itens": [{k: x[k] for k in ("title", "link", "source", "ts", "tipo", "rumor", "lingua")} | {"confiavel": bool(x["grupo"])} for x in out[:POR_CLUBE]],
            "fatos": fatos(out, agora), "lido": int(agora)}


def _perto(d, espn_id, agora):
    hoje = time.strftime("%Y-%m-%d", time.gmtime(agora - 3 * 3600))
    amanha = time.strftime("%Y-%m-%d", time.gmtime(agora + 21 * 3600))
    ontem = time.strftime("%Y-%m-%d", time.gmtime(agora - 27 * 3600))
    return any(j["data"] in (ontem, hoje, amanha) and espn_id in (j["casa"]["id"], j["fora"]["id"]) for j in d.get("jogos") or [])


def atualizar(agora=None):
    agora = agora or time.time()
    inicio = time.time()
    global ORIGINAL, AMBIGUOS
    ORIGINAL = {pt: en for en, pt in LM.NOMES.items()}
    AMBIGUOS = palavras_ambiguas([c.get("name") or "" for lid in LM.LIGAS for c in (LM.publicado(f"site-{lid}").get("cadastro") or {}).values()]
                                 + [ORIGINAL.get(c.get("name"), "") for lid in LM.LIGAS for c in (LM.publicado(f"site-{lid}").get("cadastro") or {}).values()])
    estado = COMP._ler(ESTADO)
    lido = estado.get("lido") or {}
    fila = []  # (prioridade, liga, id do site, cadastro, nome original, país)
    for lid, c in LM.LIGAS.items():
        site, d = LM.publicado(f"site-{lid}"), LM.publicado(lid)
        pais = c.get("pais") or next((p for p, ls in PAIS_DAS_LIGAS.items() if lid in ls), None)
        originais = {r["id"]: ORIGINAL.get(r["nome"], r["nome"]) for r in d.get("geral") or []}  # o nome da ESPN, antes da tradução
        for sid, cad in (site.get("cadastro") or {}).items():
            perto = _perto(d, cad.get("espn"), agora)
            idade = agora - (lido.get(sid) or 0)
            if idade < FRESCO_H[perto] * 3600:
                continue
            fila.append((not perto, -idade, lid, sid, cad, originais.get(cad.get("espn"), cad.get("name")), pais))
    fila.sort(key=lambda x: (x[0], x[1]))
    fila = fila[:POR_RODADA]
    novos = {}

    # um clube de cada vez, com pausa: o Google responde 429 a quem corre. Veio 429, a rodada para ali (o resto fica
    # para a próxima, sem insistir).
    for _, _, lid, sid, cad, original, pais in fila:
        if time.time() - inicio > TEMPO_MAX:
            break
        try:
            r = le_clube(sid, cad, original, pais, agora)
        except Exception as ex:
            P.log("notícias do clube", sid, ex)
            if "429" in str(ex):
                break
            continue
        novos.setdefault(lid, {})[sid] = r
        lido[sid] = r["lido"]
    avisos = LM.publicado("noticias-avisos").get("avisos") or []
    for lid, clubes in novos.items():
        pub = LM.publicado(f"noticias-{lid}")
        todos = {**(pub.get("clubes") or {}), **clubes}
        # clube que saiu da liga (rebaixado) sai também do arquivo dela
        validos = set((LM.publicado(f"site-{lid}").get("cadastro") or {}).keys())
        todos = {k: v for k, v in todos.items() if k in validos}
        LM.grava(f"noticias-{lid}", {"liga": lid, "atualizado": time.strftime("%d/%m/%Y às %H:%M", time.gmtime(agora - 3 * 3600)), "clubes": todos})
        for sid, r in clubes.items():
            for f in r["fatos"]:
                if f["tipo"] in ("tecnico", "contratacao", "saida") and not any(a["clube"] == sid and a["link"] == f["link"] for a in avisos):
                    avisos.append({"clube": sid, "liga": lid, **f})
    avisos = [a for a in avisos if agora - a["ts"] < 14 * 86400][-300:]
    if novos:
        LM.grava("noticias-avisos", {"atualizado": int(agora), "avisos": avisos})
    estado["lido"] = {k: v for k, v in lido.items() if agora - v < 30 * 86400}
    COMP._gravar(ESTADO, estado)
    n = sum(len(v) for v in novos.values())
    P.log(f"notícias dos clubes: {n} clube(s) lidos em {time.time() - inicio:.0f} s, {len(fila) - n} para a próxima rodada")
    return n


# país de cada liga (o mesmo de js/ligas.js)
PAIS_DAS_LIGAS = {"inglaterra": ["premier-league", "championship"], "espanha": ["laliga", "laliga-2"], "italia": ["serie-a-italia", "serie-b-italia"],
                  "alemanha": ["bundesliga", "bundesliga-2"], "franca": ["ligue-1", "ligue-2"], "portugal": ["liga-portugal"], "arabia-saudita": ["saudi-pro-league"],
                  "estados-unidos": ["mls", "usl-championship"], "argentina": ["liga-argentina", "primera-nacional"]}
