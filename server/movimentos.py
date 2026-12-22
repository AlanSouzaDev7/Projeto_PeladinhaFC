# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura e0de4a07d3 · Entre Linhas
"""Entre Linhas — monitor de saídas: quem deixou o clube, conferido em duas fontes confiáveis.

O cadastro da ESPN demora semanas para tirar quem foi dispensado. Aqui, as manchetes (Google Notícias: só título, veículo,
data e link) dizem antes. Um jogador só sai do elenco quando DOIS veículos confiáveis diferentes, pelo menos um deles dos
principais (ge, ESPN, UOL, CNN, TNT, Lance, Gazeta, O Globo, Estadão, Folha), dão a saída como fato. Não contam: rumor
("deve sair", "negocia", "perto de"), pergunta, pedido na Justiça e manchete em que a saída é de outro ("anuncia saída de
Fagner e renovação de William": o William fica). Uma notícia contrária (renovou, liminar derrubada...) segura o jogador.

O que acontece com quem saiu:
  livre       contrato acabou, foi rescindido ou não renovado, sem clube novo: vai para dados/mercado/livres.json e aparece
              no mercado com a tarja "Livre no mercado";
  devolvido   estava emprestado: volta para o dono do passe (entra no elenco dele, se for da Série A);
  contratado  dois veículos dão o acerto com outro clube: entra no elenco novo (Série A) ou só sai do antigo;
  negociado   vendido, devolvido ou de saída com contrato em vigor, sem destino confirmado em duas fontes: sai do elenco,
              mas não aparece como livre.
Volta atrás sozinho se ele jogar pelo clube depois da saída ou se sair notícia contrária mais nova.

Estado e prova (com os links): dados/mercado/movimentos.json.
"""
import json
import re
import time
import unicodedata
from datetime import date, timedelta
from pathlib import Path

P = None  # módulo placar_api
RAIZ = Path(__file__).resolve().parent.parent
ESTADO = RAIZ / "dados" / "mercado" / "movimentos.json"
LIVRES = RAIZ / "dados" / "mercado" / "livres.json"
CLUBE_MIN = 50  # cada clube é consultado de novo depois desse tempo
BUSCAS_JOGADOR = 12  # jogadores pesquisados um a um em cada rodada
TENTA_H = 6  # quem só tem uma fonte é pesquisado de novo depois desse tempo
PAUSA = 1.5  # segundos entre consultas (o Google responde 429 a quem corre)
JANELA_DIAS = 30
VALE_DIAS = 240  # depois disso o cadastro da ESPN já se corrigiu
MAX_POR_CLUBE = 15  # mais saídas novas que isso numa rodada é sinal de leitura errada: segura e avisa

# veículo -> grupo (dois do mesmo grupo contam como uma fonte só)
PRINCIPAIS = {"ge": "globo", "g1": "globo", "o globo": "globo", "sportv": "globo", "espn brasil": "espn", "espn": "espn", "uol": "uol", "bol": "uol", "folha de s.paulo": "folha",
              "cnn brasil": "cnn", "tnt sports": "tnt", "tnt sports brasil": "tnt", "lance!": "lance", "lance": "lance", "gazeta esportiva": "gazeta", "estadao": "estadao"}
OUTRAS = {"radio itatiaia": "itatiaia", "itatiaia": "itatiaia", "o tempo": "o tempo", "hoje em dia": "hoje em dia", "gzh": "gzh", "band": "band", "metropoles": "metropoles",
          "o dia": "o dia", "correio braziliense": "correio", "correio 24 horas": "correio 24h", "a tarde": "a tarde", "revista placar": "placar", "placar": "placar", "sbt news": "sbt",
          "sbt sports": "sbt", "r7": "record", "radio gaucha": "gzh", "jovem pan": "jovem pan", "tribuna do parana": "tribuna pr", "umdois esportes": "umdois", "nsc total": "nsc",
          "diario catarinense": "nsc", "nd mais": "nd", "r7 esportes": "record", "folha pe": "folha pe", "bem parana": "bem parana", "banda b": "banda b", "band news fm curitiba": "band",
          "bahia noticias": "bahia noticias", "dol": "dol", "superesportes": "superesportes", "no ataque": "superesportes", "correio do povo": "correio do povo", "trivela": "trivela",
          "diario de pernambuco": "diario de pernambuco", "diario do nordeste": "diario do nordeste", "jornal o sul": "o sul", "radio guaiba": "correio do povo", "o liberal": "o liberal", "ogol.com.br": "ogol", "cbf": "cbf"}
PAPEL = r"(?:(?:o|a|do|da|de|com|ex|meio|meia|lateral|volante|zagueiro|atacante|goleiro|ponta|centroavante|meio-campista|meia-atacante|lateral-direito|lateral-esquerdo|jogador|camisa|capitao|veterano|jovem|artilheiro|idolo)[ -])"
RUMOR = re.compile(r"\?|\b(devem?|pode|podem|podera|perto de|proximos? d|encaminha|negocia|negociam|estuda|avalia|cogita|quer|interesse|na mira|mira|busca|tenta|admite|indefinid|"
                   r"pede|pediu|pedir|pedido|acao|justica|judicial|liminar|oferecid|sonda|sondagem|procurad|monitora|observa|decide|analisa|especul|futuro|caso|rumor|ameaca|vai deixar|"
                   r"ira deixar|pretende|planeja|cobica|alvo|convite|prazo|evitar|lista de|podem)\b")
CONTRA = re.compile(r"\b(suspende|suspendeu|derruba|derrubou|barra|reverte|reverteu|cassa|reintegr\w*|volta atras|liminar)\b")
PARA = re.compile(r"\b(renov\w*|amplia|estende|prorroga|contrata\w*|reforco|reforcos|apresenta|chega\w*|acert\w*|devolv\w*|retorn\w*|volta|quer|busca|substitu\w*|lugar|vaga|filho|pai|apos|com|contra|sobre|para|desejo|de|do|da|que)\b")
OFICIAL = re.compile(r"\b(anunci\w*|oficial\w*|confirm\w*|comunic\w*|lament\w*|apos|agora|informa|adeus|bastidores|encerra\w*|define)\b")
LIVRE = re.compile(r"\b(livre|nao (?:\w+ ){0,3}renov\w*|fim (?:de|do) contrato|encerra\w* (?:de|do|o)? ?contrato|rescind\w*|rescisao|dispens\w*|sem acordo|recusa\w* (?:\w+ ){0,3}renovacao)\b")
# já tem para onde ir, mesmo sem o destino confirmado em duas fontes: não está livre
COM_DESTINO = re.compile(r"\b(volta|voltara|retorna|retornara|retorno|devolvid\w*|emprestimo|emprestado|vendid[oa]|venda|acerta com|acerto com|fecha com|assina com|acerta retorno|negociacao com|a caminho|novo clube|se transfere)\b")
COMUNS = set("silva santos souza sousa oliveira pereira lima costa junior henrique gomes alves rodrigues ferreira ribeiro martins carvalho rocha araujo barbosa almeida vitor victor gabriel "
             "lucas matheus joao pedro paulo carlos luiz luis jose vinicius rafael bruno felipe marcos gustavo guilherme eduardo daniel neto filho nascimento moreira cardoso teixeira dias "
             "marques mendes nunes ramos soares vieira fernandes lopes gonzalez rodriguez gonzales martinez fernandez lopez garcia sanchez perez torres diaz franca bahia rio".split())


LIGACAO = set("sem com de do da por para apos como e a o os as ex saida adeus agora oficial com".split())


def _n(x):
    x = unicodedata.normalize("NFD", str(x or "")).encode("ascii", "ignore").decode().lower()
    return " ".join(re.sub(r"[“”\"'‘’]", " ", x).split())


def grupo(fonte):
    """(grupo do veículo, é dos principais?) ou (None, False) para quem não está na lista."""
    f = _n(fonte)
    if f in PRINCIPAIS:
        return PRINCIPAIS[f], True
    return OUTRAS.get(f), False


def nomes_do_jogador(j, elenco):
    """Como a imprensa pode chamá-lo: o nome do site, o completo e o sobrenome, se for incomum e único no elenco."""
    nome, completo = _n(j.get("nome")), _n(j.get("nomeCompleto"))
    out = [nome] + ([completo] if len(completo.split()) == 2 else [])
    partes = nome.split()
    if len(partes) > 1:
        sob = partes[-1]
        if len(sob) >= 5 and sob not in COMUNS and not any(sob in _n(x.get("nome")).split() for x in elenco if x is not j):
            out.append(sob)
    return [x for x in dict.fromkeys(out) if len(x) > 2]


def _alt(nomes):
    return "(?:" + "|".join(re.escape(n) for n in sorted(nomes, key=len, reverse=True)) + ")"


def _sozinho(titulo, nomes, todos, clubes):
    """O nome aparece como nome próprio inteiro? "Matheus Pereira" não é o "Matheus"; "Santos" só com "goleiro Santos"."""
    t = _n(titulo)
    orig = re.sub(r"[“”\"'‘’]", " ", titulo)
    palavras = " ".join(orig.split()).split(" ")
    for nome in nomes:
        k = nome.split()
        for i in range(len(palavras) - len(k) + 1):
            if [_n(p).strip(".,;:!?()") for p in palavras[i:i + len(k)]] != k:
                continue
            depois = palavras[i + len(k)] if i + len(k) < len(palavras) else ""
            antes = palavras[i - 1] if i else ""
            colado = not re.search(r"[.,;:!?)]$", palavras[i + len(k) - 1])
            sobra = {w for n in todos for w in n.split()}
            if colado and depois[:1].isupper() and _n(depois).strip(".,;:!?()") not in sobra | clubes:
                continue
            a = _n(antes).strip("(")
            if antes[:1].isupper() and not re.search(r"[.,;:!?]$", antes) and a not in sobra | clubes | LIGACAO and not re.fullmatch(PAPEL.replace("[ -]", ""), a):
                continue
            if nome in clubes and not re.search(r"(goleiro|zagueiro|lateral|volante|meia|atacante|ponta)$", a):
                continue
            return t
    return None


def classifica(titulo, nomes, todos, clube, clubes):
    """O que o título diz DESTE jogador neste clube: "saiu", "contra" ou None. nomes = como ele aparece na imprensa;
    todos = nomes + completo; clube = nomes do clube (minúsculas, sem acento); clubes = nomes de todos os clubes."""
    t = _sozinho(titulo, nomes, todos, clubes)
    if not t or not re.search(rf"\b{_alt(clube)}\b", t):
        return None
    if re.search(r"\b(sub-?\d\d|feminin[oa]|jogadoras?|sereias|basquete|futsal|volei|sada|base)\b", t):
        return None
    n, c = _alt(nomes), _alt(clube)
    if CONTRA.search(t):
        return "contra"
    if re.search(rf"\b(renova|renovou|amplia|estende|prorroga)\b(?:(?! e | ate )[^,;:]){{0,40}}\b{n}\b|\b{n}\b (?:renova|renovou|permanece|segue no|fica no|continua no|amplia|estende)\b"
                 rf"|\brenovacao\b(?:(?! e )[^,;:]){{0,30}}\b{n}\b(?!.*\b(nao|sem|recusa))", t) and not re.search(rf"\bnao\b[^,;:]{{0,12}}\brenov[^,;:]{{0,25}}\b{n}\b|\b{n}\b nao renov", t):
        return "contra"
    if RUMOR.search(t):
        return None
    # entre a palavra da saída e o nome só cabem o papel do jogador e outros nomes da lista ("de A, B e C")
    vazio = rf"(?:(?!{PARA.pattern}| e (?!{PAPEL}*{n}))[^;:]){{0,60}}?"
    dono = _dono_da_frase(t, clube, clubes)
    padroes = [
        # "Cruzeiro anuncia saída do lateral Fagner", "oficializa saída de A e B"
        (rf"\b(?:saidas?|despedida|rescisao|dispensa|desligamento|encerramento de contrato|fim d[eo] contrato)\b (?:do contrato )?(?:de|do|da|com)\b{vazio}\b{n}\b", True, True),
        # "Cruzeiro não renova com Fagner", "se despede de Fagner", "rescinde com"
        (rf"\b(?:nao renova|nao renovara|nao renovou|rescinde|rescindiu|dispensa|dispensou|se despede|encerra contrato)\b (?:o )?(?:contrato )?(?:de|do|da|com)\b{vazio}\b{n}\b", False, True),
        # "Moledo, Lavega e Keno: Coritiba anuncia saída de sete jogadores"
        (rf"\b{n}\b[^:;]{{0,50}}: (?:o )?{c} (?:anuncia|oficializa|confirma)(?: a)? saidas? de\b", False, False),
        # "Pavón deixa o Grêmio", "Santos não aceita corte salarial e deixa o Athletico"
        (rf"\b{n}\b,?(?: (?!e |de )[a-z0-9-]+){{0,3}} (?:deixa|deixou) (?:o|a) (?:{c}|clube)\b", False, False),
        (rf"\b{n}\b (?:nao aceita|recusa) [^,;:]{{0,45}} e (?:deixa|se despede d)[eoa]? ?(?:o |a )?{c}\b", False, False),
        # "Fagner se despede do Cruzeiro" (e não "se despede do Juventude para reforçar o Athletico")
        (rf"\b{n}\b (?:se despede|se despediu)(?: d[oa] (?:torcida d[oa] )?(?:{c}|clube)\b| e deixa o {c}\b|(?= (?:e|apos|nas|com)\b|$|[,.;:]))", False, False),
        (rf"\b{n}\b nao (?:renova|renovou|fica|segue|permanece|continua)\b(?! com (?:o |a )?(?!{c})[a-z])", False, False),
        (rf"\b{n}\b (?:rescinde|rescindiu|acerta rescisao|encerra ciclo|encerra passagem)(?: (?:o )?contrato)?(?: (?:com|no|na|pelo)(?: o| a)? {c}\b|$|[,;:])", False, False),
        (rf"\bagora ex-{c}\b,? {n}\b", False, False),
    ]
    for rx, precisa, do_clube in padroes:
        m = re.search(rx, t)
        if m and (not precisa or OFICIAL.search(t)) and (not do_clube or dono(m)):
            return "saiu"
    return None


def _dono_da_frase(t, clube, clubes):
    """A saída anunciada é DESTE clube? O clube citado logo antes da frase tem de ser ele ("Vitória rescinde com o atacante
    Carlos Eduardo, que vai jogar no Mirassol" não é saída do Mirassol); sem clube antes, vale "saída de N do Cruzeiro"."""
    def ok(m):
        antes = [(x.start(), x.group(0)) for c in clubes for x in re.finditer(rf"\b{re.escape(c)}\b", t[:m.start()])]
        if antes:
            return max(antes, key=lambda r: (r[0], len(r[1])))[1] in clube
        return bool(re.match(rf" d[oa] {_alt(clube)}\b", t[m.end():]))
    return ok


def destino(titulo, nomes, todos, por_clube, clubes):
    """Clube com quem o jogador acertou, segundo o título: id do site, nome escrito (clube de fora) ou None."""
    t = _sozinho(titulo, nomes, todos, clubes)
    if not t or RUMOR.search(t) or re.search(r"\b(sub-?\d\d|feminin[oa]|perto|proximo|caminho)\b", t):
        return None
    n = _alt(nomes)
    for cid, ns in por_clube.items():
        c = _alt(ns)
        if re.search(rf"\b{c}\b (?:anuncia|oficializa|apresenta|contrata|confirma|fecha)(?: (?:a|o))?(?: contratacao| chegada| acerto| reforco)?(?: (?:de|do|da|com))?(?: {PAPEL}){{0,3}} ?{n}\b", t) and not re.search(r"\b(saida|rescisao|renov)", t):
            return cid
        if re.search(rf"\b{n}\b (?:assina|acerta|fecha|e anunciado|e apresentado|e oficializado)(?: contrato)? (?:com|pelo|pela|por)(?: o| a)? {c}\b|\bacerto de {n} com o {c}\b|\b{n}\b,? agora do {c}\b", t):
            return cid
    m = re.search(rf"\b{n}\b (?:(?:assina|acerta|fecha|e anunciado|e apresentado)(?: contrato)? (?:com|pelo|pela)|(?:deixa [a-z -]{{3,25}} e )?acerta transferencia para)(?: o| a)? ", t)
    if m:
        resto = " ".join(re.sub(r"[“”\"'‘’]", " ", titulo).split())[m.end():]
        alvo = re.match(r"(?:[A-ZÀ-Ý][\wÀ-ÿ.-]*)(?: (?:(?:de|do|da|del|la) )?[A-ZÀ-Ý][\wÀ-ÿ.-]*){0,3}", resto)
        return alvo.group(0) if alvo else None
    return None


def decide(noticias, classe, alvo, agora=None):
    """Junta as manchetes de um jogador: None (nada ou prova insuficiente) ou {desde, fontes, livre, para}."""
    agora = agora or time.time()
    saiu, contra, dest = [], [], {}
    for x in noticias:
        g, principal = grupo(x.get("source"))
        if not g or agora - (x.get("ts") or 0) > JANELA_DIAS * 86400:
            continue
        k = classe(x["title"])
        if k == "saiu":
            saiu.append((x, g, principal))
        elif k == "contra":
            contra.append(x)
        d = alvo(x["title"])
        if d:
            dest.setdefault(d, []).append((x, g, principal))
    if len({g for _x, g, _p in saiu}) < 2 or not any(p for _x, _g, p in saiu):
        return None
    desde = min(x["ts"] for x, _g, _p in saiu)
    if any(x["ts"] >= desde - 86400 or CONTRA.search(_n(x["title"])) for x in contra):
        return None
    para = next((d for d, v in dest.items() if len({g for _x, g, _p in v}) >= 2 and any(p for *_r, p in v)), None)
    vistos, fontes = set(), []
    for x, g, p in sorted(saiu + (dest.get(para) or []), key=lambda r: (not r[2], r[0]["ts"])):
        if g not in vistos:
            vistos.add(g)
            fontes.append({"f": x["source"], "t": x["title"], "l": x["link"], "d": time.strftime("%Y-%m-%d", time.localtime(x["ts"]))})
    return {"desde": time.strftime("%Y-%m-%d", time.localtime(desde)), "ultima": time.strftime("%Y-%m-%d", time.localtime(max(x["ts"] for x, _g, _p in saiu))), "fontes": fontes[:4], "para": para,
            "livre": any(LIVRE.search(_n(x["title"])) for x, _g, _p in saiu),
            "destino": any(COM_DESTINO.search(_n(x["title"])) for x in noticias if grupo(x.get("source"))[0] and classe(x["title"]) == "saiu") or bool(dest)}


# ---------------------------------------------------------------------------
# rodada
# ---------------------------------------------------------------------------
def _ler(arq, padrao):
    try:
        return json.loads(Path(arq).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return padrao


def _gravar(arq, d):
    tmp = Path(str(arq) + ".tmp")
    tmp.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
    tmp.replace(arq)


def nomes_clubes():
    return {cid: [_n(x) for x in P.HEADLINE_NAMES.get(cid, [cid])] for cid in P.CLUBS}


class Limite(Exception):
    """O Google Notícias pediu para ir mais devagar: a rodada para e a próxima continua."""


def _noticias(q):
    time.sleep(PAUSA)
    try:
        return P.news_query(q)
    except Exception as ex:
        if getattr(ex, "code", None) in (429, 503):
            raise Limite(str(ex)) from ex
        raise


def _busca_clube(nome):
    q = (f'"{nome}" ("anuncia saída" OR "anuncia a saída" OR "oficializa saída" OR "confirma saída" OR "se despede" OR "não renova" OR "não fica" OR rescinde OR dispensa OR '
         f'"deixa o {nome}" OR "fim de contrato" OR "livre no mercado") when:21d')
    return _noticias(q)


def procurar(mercado, est, agora, apar):
    """Consulta as manchetes e devolve as saídas novas: {clube: {id: movimento}}."""
    por_clube = nomes_clubes()
    todos_clubes = {w for ns in por_clube.values() for w in ns}
    consultas, novos, feitas = est.setdefault("consultas", {}), {}, 0
    tentou = est["tentou"] = {k: v for k, v in (est.get("tentou") or {}).items() if agora - v < TENTA_H * 3600}
    parou = False
    for cid, d in sorted(mercado.items(), key=lambda kv: consultas.get(kv[0], 0)):
        if parou:
            break
        if agora - consultas.get(cid, 0) < CLUBE_MIN * 60:
            continue
        try:
            base = _busca_clube(P.HEADLINE_NAMES[cid][0])
        except Limite as ex:
            P.log("movimentos: o Google pediu pausa; continua na próxima rodada", ex)
            break
        except Exception as ex:
            P.log("movimentos: notícias", cid, ex)
            continue
        consultas[cid] = round(agora)
        elenco = d.get("elenco") or []
        for j in elenco:
            if str(j["id"]) in (est["clubes"].get(cid) or {}) or f"{cid}:{j['id']}" in tentou:
                continue
            nomes = nomes_do_jogador(j, elenco)
            todos = nomes + [_n(j.get("nomeCompleto"))]
            classe = lambda t: classifica(t, nomes, todos, por_clube[cid], todos_clubes)  # noqa: B023,E731
            alvo = lambda t: destino(t, nomes, todos, {k: v for k, v in por_clube.items() if k != cid}, todos_clubes)  # noqa: B023,E731
            if not any(classe(x["title"]) == "saiu" and grupo(x["source"])[0] for x in base):
                continue
            mais = []
            if feitas < BUSCAS_JOGADOR:  # segunda leitura só dele: acha a outra fonte, o destino e a notícia contrária
                feitas += 1
                quem = next((n for n in (j["nome"].split()[-1],) if _n(n) in nomes), j["nome"])  # "Ganso", "Pavón": o nome das manchetes
                try:
                    mais = _noticias(f'"{quem}" "{P.HEADLINE_NAMES[cid][0]}" when:{JANELA_DIAS}d')
                    if not decide(base + mais, classe, alvo, agora):  # falta a segunda fonte: pergunta direto aos principais
                        mais += _noticias(f'"{quem}" "{P.HEADLINE_NAMES[cid][0]}" (saída OR deixa OR despede OR renova OR rescinde) '
                                             f'(site:ge.globo.com OR site:espn.com.br OR site:uol.com.br OR site:lance.com.br OR site:cnnbrasil.com.br OR site:gazetaesportiva.com) when:{JANELA_DIAS}d')
                except Limite as ex:  # o clube volta para o começo da fila na próxima rodada
                    P.log("movimentos: o Google pediu pausa; continua na próxima rodada", ex)
                    consultas[cid], parou = 0, True
                    break
                except Exception as ex:
                    P.log("movimentos: notícias de", j["nome"], ex)
                    continue
            else:
                consultas[cid] = 0
                continue
            r = decide(base + mais, classe, alvo, agora)
            if not r:
                tentou[f"{cid}:{j['id']}"] = round(agora)
            jogou = max((apar.get(cid) or {}).get(str(j["id"])) or [""])
            # o clube pode anunciar a saída antes do jogo de despedida: só "ficou" quem jogou depois da última notícia
            if r and jogou <= r.pop("ultima"):
                r["desde"] = max(r["desde"], jogou)
                novos.setdefault(cid, {})[str(j["id"])] = {"nome": j["nome"], **r}
        if len(novos.get(cid) or {}) > MAX_POR_CLUBE:
            P.log(f"movimentos: {len(novos[cid])} saídas de uma vez no {cid}; leitura suspeita, nada muda")
            novos.pop(cid)
    return novos


def dono_do_passe(mercado, cid, aid, j):
    """Clube do site que emprestou o jogador ao `cid` (pela lista de emprestados de cada clube), ou None."""
    for outro, d in mercado.items():
        for x in d.get("emprestados") or []:
            if outro != cid and (str(x.get("espn")) == aid or _n(x.get("nome")) == _n(j.get("nome"))):
                onde = _n(x.get("clube") or x.get("clubeEspn"))
                if onde and any(re.search(rf"\b{re.escape(n)}\b", onde) for n in [cid.replace("-", " "), *[_n(y) for y in P.HEADLINE_NAMES.get(cid, [])]]):
                    return outro
    return None


def tipo_de(m, j):
    """livre, devolvido, contratado ou negociado."""
    if m.get("para"):
        return "contratado"
    if j.get("emprestadoDe") or m.get("dono"):
        return "devolvido"
    if m.get("destino"):
        return "negociado"  # vendido, devolvido ou acertado com outro clube, ainda sem duas fontes para o destino
    ct = str((j.get("tm") or {}).get("ct") or "")[:10]
    acaba = bool(ct) and ct <= (date.fromisoformat(m["desde"]) + timedelta(days=60)).isoformat()
    return "livre" if m.get("livre") or acaba else "negociado"


def clube_por_nome(nome, por_clube):
    n = _n(nome)
    return next((c for c, ns in por_clube.items() if n in ns or n == c.replace("-", " ")), None)


def recem_chegado(j, de, m):
    """O registro no elenco novo: a mesma pessoa, sem os números do clube antigo."""
    r = {k: v for k, v in j.items() if k not in ("situacao", "verif", "ultima", "base", "emprestadoDe", "ateQuando", "hist")}
    return {**r, "num": None, "min": 0, "jogos": 0, "tit": 0, "comps": {}, "emprestadoDe": None, "ateQuando": None, "lesao": False,
            "chegou": {"de": de, "desde": m["desde"], "fontes": m["fontes"]}}


def aplicar(mercado, est, agora=None, apar=None, por_clube=None):
    """Tira do elenco quem saiu, põe no elenco novo quem foi confirmado e monta a lista de livres."""
    hoje = date.fromtimestamp(agora or time.time())
    por_clube = por_clube or nomes_clubes()
    livres = []
    for cid, movs in list(est["clubes"].items()):
        for aid, m in list(movs.items()):
            jogou = max(((apar or {}).get(cid) or {}).get(aid) or [""])
            if (hoje - date.fromisoformat(m["desde"])).days > VALE_DIAS or jogou > m["desde"]:
                movs.pop(aid)
                continue
            d = mercado.get(cid)
            if not d:
                continue
            j = next((x for x in d["elenco"] if str(x["id"]) == aid), None)
            if j:
                m["reg"] = {k: v for k, v in j.items() if k != "chegou"}
                d["elenco"] = [x for x in d["elenco"] if x is not j]
            j = m.get("reg")
            if not j:
                continue
            m["dono"] = m.get("dono") or dono_do_passe(mercado, cid, aid, j) or clube_por_nome(j.get("emprestadoDe"), por_clube)
            m["tipo"] = tipo_de(m, j)
            alvo = m.get("para") if m["tipo"] == "contratado" else m["dono"] if m["tipo"] == "devolvido" else None
            if alvo in mercado and alvo != cid:
                novo = mercado[alvo]
                novo["emprestados"] = [x for x in novo.get("emprestados") or [] if not (str(x.get("espn")) == aid or _n(x.get("nome")) == _n(j["nome"]))]
                if not any(str(x["id"]) == aid for x in novo["elenco"]):
                    novo["elenco"].append(recem_chegado(j, cid, m))
            elif m["tipo"] == "livre":
                livres.append({**j, "exClube": cid, "desde": m["desde"], "fontes": m["fontes"], "salario": j.get("salario") or 0, "num": None})
    livres.sort(key=lambda x: -(x.get("valor") or 0))
    return livres


def rodar(mercado, apar=None):
    agora = time.time()
    est = _ler(ESTADO, {})
    est.setdefault("clubes", {})
    apar = apar or {}
    novos = procurar(mercado, est, agora, apar)
    for cid, movs in novos.items():
        est["clubes"].setdefault(cid, {}).update(movs)
        for m in movs.values():
            P.log(f"movimentos: {m['nome']} deixou o {cid} ({', '.join(f['f'] for f in m['fontes'])})" + (f", foi para {m['para']}" if m.get("para") else ""))
    reler(mercado, est, agora)
    livres = aplicar(mercado, est, agora, apar)
    est["atualizado"] = time.strftime("%Y-%m-%dT%H:%M:%S%z")
    _gravar(ESTADO, est)
    _gravar(LIVRES, {"atualizado": est["atualizado"], "criterio": "saída noticiada por dois veículos confiáveis", "jogadores": P.clean_deep(livres)})
    P.log(f"movimentos: {sum(len(v) for v in est['clubes'].values())} saídas valendo, {len(livres)} livres no mercado")
    return livres


def reler(mercado, est, agora, maximo=12):
    """Uma vez por dia, relê as notícias de quem já saiu: achou clube? a saída foi desfeita?"""
    por_clube = nomes_clubes()
    todos_clubes = {w for ns in por_clube.values() for w in ns}
    fila = sorted(((m.get("lido", 0), cid, aid) for cid, v in est["clubes"].items() for aid, m in v.items() if not m.get("para")))
    for lido, cid, aid in fila[:maximo]:
        m = est["clubes"][cid][aid]
        if agora - lido < 20 * 3600:
            continue
        j = m.get("reg") or next((x for x in (mercado.get(cid) or {}).get("elenco", []) if str(x["id"]) == aid), None)
        if not j:
            continue
        nomes = nomes_do_jogador(j, [])[:2]
        todos = nomes + [_n(j.get("nomeCompleto"))]
        try:
            nt = _noticias(f'"{j["nome"]}" (assina OR acerta OR anunciado OR apresentado OR contrata OR reforço OR renova OR "{P.HEADLINE_NAMES[cid][0]}") when:{JANELA_DIAS}d')
        except Limite:
            break
        except Exception as ex:
            P.log("movimentos: relendo", m["nome"], ex)
            continue
        m["lido"] = round(agora)
        inicio = time.mktime(time.strptime(m["desde"], "%Y-%m-%d"))
        contra, dest = set(), {}
        for x in nt:
            g, _p = grupo(x["source"])
            if not g or x["ts"] < inicio:
                continue
            if classifica(x["title"], nomes, todos, por_clube[cid], todos_clubes) == "contra":
                contra.add(g)
            alvo = destino(x["title"], nomes, todos, {k: v for k, v in por_clube.items() if k != cid}, todos_clubes)
            if alvo:
                dest.setdefault(alvo, {})[g] = {"f": x["source"], "t": x["title"], "l": x["link"], "d": time.strftime("%Y-%m-%d", time.localtime(x["ts"]))}
        if len(contra) >= 2:
            P.log(f"movimentos: a saída de {m['nome']} do {cid} foi desfeita")
            est["clubes"][cid].pop(aid)
            continue
        certo = next((a for a, gs in dest.items() if len(gs) >= 2), None)
        if certo:
            m["para"], m["fontes"] = certo, (list(dest[certo].values()) + m["fontes"])[:4]


def ajusta_squads(squads):
    """js/squads.js: tira quem saiu e põe quem foi confirmado em outro clube da Série A (linha [nº, nome, posição, idade, id])."""
    for cid, movs in (_ler(ESTADO, {}).get("clubes") or {}).items():
        if cid in squads:
            squads[cid][:] = [r for r in squads[cid] if str(r[4] or "") not in movs]
        for aid, m in movs.items():
            alvo, j = (m.get("para") if m.get("tipo") == "contratado" else m.get("dono")), m.get("reg")
            if j and alvo in squads and not any(str(r[4] or "") == aid for r in squads[alvo]) and aid not in (_ler(ESTADO, {})["clubes"].get(alvo) or {}):
                squads[alvo].append([None, j["nome"], {"A": "F"}.get(j.get("pos"), j.get("pos") or "M"), j.get("idade"), aid])
    return squads
