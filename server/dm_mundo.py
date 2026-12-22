# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 14ea6c29c1 · Entre Linhas
"""Entre Linhas — departamento médico dos clubes das ligas de fora (dados/ligas/dm-<liga>.json).

A ESPN não publica lesões do futebol (a lista dela vem vazia). Então o robô faz como o do Brasileirão: procura, em
rodízio, as manchetes de LESÃO de cada clube no Google Notícias, na língua do país (BBC e Sky na Inglaterra, Marca e AS
na Espanha, Gazzetta na Itália, kicker na Alemanha, L'Équipe na França, Record e A Bola em Portugal, Olé na Argentina),
e só guarda a manchete que cita pelo nome um jogador do ELENCO daquele clube (assim não entra acidente na cidade).

  confirmado   o jogador citado em manchetes de lesão de DOIS veículos conferidos de grupos diferentes (VEICULOS em
               server/noticias_clubes.py); com um veículo só é "rumor · 1 fonte", como no Brasileirão;
  situação     fora da temporada (ligamento cruzado, "season"), longo prazo (meses), dúvida, ou lesionado;
  parte        coxa, joelho, tornozelo... pelas palavras da manchete;
  sai do DM    quando volta a jogar (súmula da liga depois da última manchete): vai para "Voltaram ao time"; sem
               manchete nova há 21 dias (e não é lesão longa), sai sem dizer que voltou.
Só título, veículo, data e link: nada do texto da notícia é copiado. Saída: {"liga", "atualizado", "clubes": {id:
{"ativos": [...], "historico": [...], "setoristas": [], "lido"}}}, no formato que a página já usa (js/app.js, dmBlock).
"""
import json
import os
import re
import time
import urllib.parse

P = None  # placar_api
LM = None  # ligas_mundo
COMP = None  # competicoes
NC = None  # noticias_clubes (VEICULOS, LINGUA, PAIS_DAS_LIGAS, APELIDOS, sem_acento, grupo, nomes_do_clube)

ESTADO = "comp-dm-mundo.json"  # server/cache/comp-*.json é guardado entre as rodadas do robô
POR_RODADA = 20
TEMPO_MAX = 60  # segundos por rodada
FRESCO_H = 8
DIAS = 14
EXPIRA_D = 21
PAUSA = 0.8

# termos de lesão na busca, por língua do Google Notícias
BUSCA = {"en": "(injury OR injured OR \"ruled out\" OR sidelined OR hamstring)", "es": "(lesión OR lesionado OR baja)", "it": "(infortunio OR infortunato OR stop)",
         "de": "(Verletzung OR verletzt OR \"fällt aus\")", "fr": "(blessure OR blessé OR forfait)", "pt": "(lesão OR lesionado OR desfalque)"}
LESAO = re.compile(r"\b(injur\w*|hamstring|ruled out|sidelined|out for|lesion\w*|lesao|lesoes|baja|bajas|infortun\w*|stop|verletz\w*|fallt aus|ausfall|blessure|blesse\w*|"
                   r"forfait|desfalque|knock|setback|surgery|cirug\w*|operad\w*|chirurg\w*|operation|operiert|opere)\b", re.I)
VOLTA = re.compile(r"\b(returns?|back in training|back from injury|fit again|recovered|after (a )?(long )?injury (lay-?off|absence|break)|vuelve|recuperad\w*|tras (la|su) lesion|"
                   r"torna|rientr\w*|dopo l ?infortunio|zuruck|ruckkehr|wieder fit|nach (langer |seiner )?verletzungspause|comeback|retour|apres sa blessure|regresa|volta|"
                   r"recuperado|apos (a )?lesao)\b", re.I)
# ficha de jogador ("Fulano: Alter, Größe, Statistik & Verletzung", "age, height, stats") não é notícia de lesão
PERFIL = re.compile(r"(alter, grosse|statistik (&|und) verletzung|age, height|height, weight|stats? (&|and) injur\w*|perfil, (edad|idade)|scheda|fiche joueur|profile)", re.I)
SITUACAO = [("fora da temporada", re.compile(r"\b(season|temporada|stagione|saison|acl|cruciate|cruzado|crociato|kreuzband|croise)\b", re.I)),
            ("longo prazo", re.compile(r"\b(months?|meses|mesi|monate?n?|mois|long[- ]term|long time|largo plazo|lungo|lange|wochenlang|monatelang|longue duree)\b", re.I)),
            ("dúvida", re.compile(r"\b(doubt\w*|duda|dubbio|fraglich|incertain|incerto|duvida|race against time|late fitness test)\b", re.I))]
PARTES = [("posterior da coxa", r"hamstring|isquio\w*|bicipite femorale|oberschenkel(?:ruckseite)?|ischio"), ("joelho", r"knee|rodilla|ginocchio|knie|genou|joelho|acl|cruciate|menisc\w*"),
          ("tornozelo", r"ankle|tobillo|caviglia|sprunggelenk|cheville|tornozelo"), ("panturrilha", r"calf|gemelo|polpaccio|wade|mollet|panturrilha"),
          ("virilha", r"groin|ingle|pube|adductor|aductor|leiste|adducteur|virilha"), ("coxa", r"thigh|muslo|coscia|cuisse|coxa|quad\w*"),
          ("pé", r"foot|pie|piede|fuss|pied|metatars\w*"), ("ombro", r"shoulder|hombro|spalla|schulter|epaule|ombro"), ("costas", r"back injury|espalda|schiena|rucken|dos|costas"),
          ("muscular", r"muscle|muscular|muscolare|muskel\w*|musculaire"), ("cabeça", r"concussion|conmocion|commozione|gehirnerschutterung|commotion|concussao")]
# palavras comuns que também são sobrenome: só valem com o nome completo
COMUNS = {"white", "young", "brown", "green", "king", "james", "jesus", "silva", "santos", "costa", "martin", "martins", "alves", "junior", "lopez", "garcia", "rodriguez",
          "fernandez", "gomez", "perez", "sanchez", "diaz", "hernandez", "martinez", "gonzalez", "muller", "schmidt", "neto", "mendes", "pereira", "souza", "ferreira", "rice",
          "hill", "lewis", "walker", "stones", "wood", "bell", "cash", "grant", "said", "back", "stop", "baja", "will", "long", "lang", "cole", "mount", "hope", "rose", "may"}


# letras que não se desfazem tirando o acento (Ødegaard, Kjær, Großkreutz, Lewandowski com ł)
TROCA = str.maketrans({"ø": "o", "Ø": "O", "æ": "ae", "Æ": "AE", "ß": "ss", "đ": "d", "Đ": "D", "ł": "l", "Ł": "L", "ı": "i", "œ": "oe", "Œ": "OE", "þ": "th", "ð": "d"})


def _limpo(t):
    return re.sub(r"[^a-z0-9 ]+", " ", NC.sem_acento(str(t or "").translate(TROCA))).strip()


def _palavra(t, n):
    return re.search(rf"(?<![a-z0-9]){re.escape(n)}(?![a-z0-9])", t) is not None


def chaves_do_elenco(elenco):
    """{texto que identifica: id do atleta}: o nome completo sempre; o sobrenome só quando é único no elenco e não é palavra comum."""
    chaves, sob = {}, {}
    for row in elenco or []:
        nome, aid = _limpo(row[1]), str(row[5] or "")
        if not nome or not aid:
            continue
        chaves[re.sub(r"\s+", " ", nome)] = aid
        ws = nome.split()
        if len(ws) >= 2:
            s = " ".join(ws[-2:]) if ws[-2] in ("de", "van", "von", "di", "da", "del", "le", "dos", "el", "al") else ws[-1]
            sob.setdefault(s, set()).add(aid)
    for s, ids in sob.items():
        if len(ids) == 1 and len(s) >= 4 and s not in COMUNS:
            chaves.setdefault(s, next(iter(ids)))
    return chaves


def jogadores_citados(titulo, chaves):
    t = re.sub(r"\s+", " ", _limpo(titulo))
    return sorted({aid for k, aid in chaves.items() if _palavra(t, k)})


def analisa(titulo):
    t = NC.sem_acento(titulo)
    if not LESAO.search(t) or PERFIL.search(t) or VOLTA.search(t) and not re.search(r"\b(setback|again|nova lesao|recaida|ricaduta|rechute|erneut)\b", t):
        return None
    sit = next((s for s, rx in SITUACAO if rx.search(t)), "lesionado")
    parte = next((p for p, rx in PARTES if re.search(rf"\b({rx})\b", t)), None)
    return {"situacao": sit, "parte": parte}


def _consulta(busca, lingua):
    hl, gl, ceid = lingua
    url = "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": f"{busca} when:{DIAS}d", "hl": hl, "gl": gl, "ceid": ceid})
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


def junta(clube, itens, elenco, agora):
    """Atualiza o estado do clube com as manchetes novas. clube = {"ativos": {aid: {...}}, "historico": [...]}."""
    chaves, nomes = chaves_do_elenco(elenco), {str(r[5]): r[1] for r in elenco or []}
    ativos = clube.setdefault("ativos", {})
    # regra nova vale para o que já estava guardado: cada manchete é conferida de novo; jogador sem nenhuma sai
    for aid, p in list(ativos.items()):
        p["noticias"] = [n for n in p["noticias"] if analisa(n["manchete"])]
        if not p["noticias"]:
            del ativos[aid]
        else:
            p["desde"], p["ultima"] = min(n["ts"] for n in p["noticias"]), max(n["ts"] for n in p["noticias"])
    for x in itens:
        a = analisa(x["title"])
        if not a or agora - x["ts"] > DIAS * 86400:
            continue
        for aid in jogadores_citados(x["title"], chaves):
            p = ativos.setdefault(aid, {"id": aid, "name": nomes.get(aid, ""), "desde": x["ts"], "ultima": x["ts"], "noticias": [], "situacao": a["situacao"], "parte": a["parte"]})
            if any(n["link"] == x["link"] for n in p["noticias"]):
                continue
            p["noticias"].append({"manchete": x["title"], "link": x["link"], "fonte": x["source"], "ts": x["ts"], "grupo": NC.grupo(x["source"])})
            p["desde"], p["ultima"] = min(p["desde"], x["ts"]), max(p["ultima"], x["ts"])
            # a manchete mais nova decide a situação; a parte do corpo, a primeira que disser
            if x["ts"] >= p["ultima"]:
                p["situacao"] = a["situacao"]
            p["parte"] = p["parte"] or a["parte"]
    return clube


def fecha(clube, jogos_do_clube, agora):
    """Quem voltou a jogar sai para o histórico; quem ficou sem manchete nova há EXPIRA_D dias sai sem dizer que voltou.
    jogos_do_clube: [(data AAAA-MM-DD, {ids que jogaram})], em ordem."""
    hist = clube.setdefault("historico", [])
    for aid, p in list(clube.get("ativos", {}).items()):
        dia = time.strftime("%Y-%m-%d", time.gmtime(p["ultima"]))
        voltou = next((d for d, ids in jogos_do_clube if d > dia and aid in ids), None)
        if voltou:
            hist.insert(0, {"id": aid, "name": p["name"], "desde": time.strftime("%Y-%m-%d", time.gmtime(p["desde"])), "ate": voltou, "parte": p.get("parte"), "motivo": "voltou a jogar"})
            del clube["ativos"][aid]
        elif agora - p["ultima"] > EXPIRA_D * 86400 and p["situacao"] not in ("fora da temporada", "longo prazo"):
            del clube["ativos"][aid]
    clube["historico"] = hist[:30]
    return clube


def publica(clube, jogos_do_clube):
    """No formato de window.DM.clubs[id] (js/app.js): confirmado só com dois grupos de veículos conferidos."""
    out = []
    for p in sorted(clube.get("ativos", {}).values(), key=lambda p: -p["ultima"]):
        grupos = sorted({n["grupo"] for n in p["noticias"] if n.get("grupo")})
        veiculos = sorted({n["fonte"] for n in p["noticias"] if n.get("fonte")})
        um_por_grupo = [next(n["fonte"] for n in p["noticias"] if n.get("grupo") == g) for g in grupos]  # o nome do veículo, um por grupo
        dia = time.strftime("%Y-%m-%d", time.gmtime(p["desde"]))
        fora = sum(1 for d, ids in jogos_do_clube if d >= dia and p["id"] not in ids)
        antes = [d for d, ids in jogos_do_clube if d < dia and p["id"] in ids]
        out.append({"id": p["id"], "name": p["name"], "base": False, "parte": p.get("parte"), "desde": dia, "status": p["situacao"], "confirmado": len(grupos) >= 2,
                    "fontes": um_por_grupo if len(grupos) >= 2 else veiculos[:1], "jogosFora": fora, "ultimoJogo": antes[-1] if antes else None,
                    "noticias": [{"manchete": n["manchete"], "link": n["link"], "fonte": n["fonte"], "data": time.strftime("%Y-%m-%d", time.gmtime(n["ts"]))}
                                 for n in sorted(p["noticias"], key=lambda n: -n["ts"])[:4]]})
    return {"ativos": out, "historico": clube.get("historico", []), "setoristas": []}


def _jogos_do_clube(lid, sid, tid):
    """[(data, {ids que jogaram})] dos jogos da liga já com súmula (dados/escalacoes-jogos/<sid>.json)."""
    try:
        esc = json.load(open(os.path.join(P.ROOT, "dados", "escalacoes-jogos", f"{sid}.json"), encoding="utf-8"))
    except (OSError, ValueError):
        return []
    datas = {str(j["id"]): j["data"] for j in LM.publicado(lid).get("jogos") or [] if j.get("estado") == "post" and tid in (j["casa"]["id"], j["fora"]["id"])}
    out = []
    for jid, e in esc.items():
        if jid in datas:
            out.append((datas[jid], {x[1] for x in e.get("xi") or []} | {x[0] for x in e.get("entraram") or []}))
    return sorted(out)


def atualizar(agora=None):
    agora = agora or time.time()
    inicio = time.time()
    estado = COMP._ler(ESTADO)
    clubes = estado.setdefault("clubes", {})
    fila = []
    for lid, c in LM.LIGAS.items():
        pais = c.get("pais") or next((p for p, ls in NC.PAIS_DAS_LIGAS.items() if lid in ls), None)
        site = LM.publicado(f"site-{lid}").get("cadastro") or {}
        for sid, cad in site.items():
            idade = agora - (clubes.get(sid, {}).get("lido") or 0)
            if idade >= FRESCO_H * 3600:
                fila.append((-idade, lid, sid, cad, pais))
    fila.sort()
    novos = set()
    for _, lid, sid, cad, pais in fila[:POR_RODADA]:
        if time.time() - inicio > TEMPO_MAX:
            break
        tid = str(cad.get("espn") or "")
        elenco = (LM.publicado(f"elencos-{lid}").get("times") or {}).get(tid) or []
        if not elenco:
            continue
        lingua = NC.LINGUA.get(pais, NC.PT_BR)
        nome = (NC.APELIDOS.get(sid) or [cad.get("name")])[0]
        try:
            time.sleep(PAUSA)
            itens = _consulta(f"\"{nome}\" {BUSCA.get(lingua[0][:2], BUSCA['en'])}", lingua)
        except Exception as ex:
            P.log("departamento médico do clube", sid, ex)
            if "429" in str(ex):
                break
            continue
        c = clubes.setdefault(sid, {"liga": lid})
        c["liga"] = lid
        junta(c, itens, elenco, agora)
        fecha(c, _jogos_do_clube(lid, sid, tid), agora)
        c["lido"] = int(agora)
        novos.add(lid)
    COMP._gravar(ESTADO, estado)
    for lid in novos:
        site = LM.publicado(f"site-{lid}").get("cadastro") or {}
        saida = {}
        for sid, c in clubes.items():
            if c.get("liga") == lid and sid in site:
                tid = str(site[sid].get("espn") or "")
                saida[sid] = {**publica(c, _jogos_do_clube(lid, sid, tid)), "lido": c.get("lido")}
        LM.grava(f"dm-{lid}", {"liga": lid, "atualizado": time.strftime("%d/%m/%Y às %H:%M", time.gmtime(agora - 3 * 3600)), "clubes": saida,
                               "fonte": "manchetes de lesão no Google Notícias, na imprensa do país; confirmado com dois veículos conferidos"})
    P.log(f"departamento médico das ligas de fora: {sum(1 for _ in novos)} liga(s), {len([f for f in fila[:POR_RODADA]])} clube(s) na fila desta rodada")
    return len(novos)
