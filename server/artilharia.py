# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 589e7744c2 · Entre Linhas
"""PLACAR — API da artilharia do Brasileirão: atualizada a cada rodada do robô e validada com o ge.

Três fontes, cada uma com um defeito, por isso a conferência cruzada:
  1. súmulas jogo a jogo (ESPN): completas para todos os jogadores, mas um jogo pode faltar ou chegar atrasado;
  2. artilharia "oficial" da ESPN: só os 10 primeiros e costuma ficar atrasada várias rodadas (em 30/11/2026 dava
     18 gols ao Pedro, que tinha 21);
  3. artilharia do ge (página pública da tabela; o robots.txt do ge permite /futebol/): a referência do site.

Regra do número de gols de cada jogador:
  - com o ge disponível e o jogador encontrado nele, vale o número do ge;
  - sem o ge, vale o maior entre súmulas e ESPN (um número atrasado nunca rebaixa o certo);
  - toda diferença entre as fontes vira um aviso de validação (aparece na checagem de qualidade dos dados).

Uso:  ler_ge(baixar)                -> [(nome, clube, gols)] ou []   (baixar = função url -> bytes)
      reconcilia(P, oficial, ge, casa) -> (gols validados por (id, clube), divergências)
"""
import html
import re
import time
import unicodedata

GE_URL = "https://ge.globo.com/futebol/brasileirao-serie-a/"
GE_MINUTOS = 30  # a página do ge é relida no máximo a cada 30 min
_cache = {"t": 0, "dados": []}

_ITEM = re.compile(
    r'class="jogador-escudo">\s*<img[^>]*\balt="([^"]{1,60})"[^>]*>.*?class="jogador-nome">([^<]{1,80})</div>.*?class="jogador-gols">\s*(\d{1,3})\s*</div>',
    re.S,
)


def _norm(t):
    t = unicodedata.normalize("NFKD", str(t or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]", "", t)


def mapa_clubes(clubs):
    """{nome normalizado: id do clube} a partir dos apelidos da configuração (Athletico-PR, Atlético-MG, Vasco...)."""
    m = {}
    for cid, c in clubs.items():
        for n in [cid, c.get("busca"), *(c.get("apelidos") or [])]:
            if n:
                m[_norm(n)] = cid
    m.update({"vasco": "vasco", "vascodagama": "vasco", "redbullbragantino": "bragantino", "saopaulo": "sao-paulo", "athleticopr": "athletico-pr", "atleticomg": "atletico-mg"})
    return m


def interpreta_ge(texto, clubs):
    """[(nome, clube, gols)] da artilharia na página do ge; ignora clube que não é da Série A do site."""
    mapa = mapa_clubes(clubs)
    out = []
    for alt, nome, gols in _ITEM.findall(texto):
        cid = mapa.get(_norm(html.unescape(alt)))
        nome = html.unescape(nome).strip()
        if cid and nome and 0 < int(gols) < 100:
            out.append((nome, cid, int(gols)))
    return out


def ler_ge(baixar, clubs, agora=None, log=print):
    """A artilharia do ge (cache de 30 min). Falha de rede ou página mudada: lista vazia (vale a regra sem o ge)."""
    agora = agora or time.time()
    if _cache["dados"] and agora - _cache["t"] < GE_MINUTOS * 60:
        return _cache["dados"]
    try:
        dados = interpreta_ge(baixar(GE_URL).decode("utf-8", "replace"), clubs)
    except Exception as ex:  # o ge fora do ar não para a artilharia: as súmulas continuam valendo
        log("artilharia do ge indisponível:", ex)
        return _cache["dados"]
    if len(dados) < 5:  # a página mudou de formato: melhor não validar do que validar errado
        log(f"artilharia do ge: só {len(dados)} jogadores lidos; formato da página pode ter mudado")
        return _cache["dados"]
    _cache.update(t=agora, dados=dados)
    return dados


def reconcilia(P, oficial, ge, casa):
    """Número de gols validado de cada jogador em cada clube.
    P: {id: {"name", "clubes": {clube: [jogos, gols]}, ...}} (súmulas)
    oficial: {(id, clube): (nome, gols, pos)} (artilharia da ESPN já casada com as súmulas)
    ge: [(nome, clube, gols)]; casa(nome, clube, gols) -> id do jogador nas súmulas (ou None)
    Devolve ({(id, clube): (nome, gols, fonte)}, divergências [{nome, clube, sumulas, espn, ge}])."""
    val, div, ge_por = {}, [], {}
    for nome, cid, g in ge:
        pid = casa(nome, cid, g)
        if pid and (pid, cid) not in ge_por:
            ge_por[(pid, cid)] = (nome, g)
    for pid, q in P.items():
        for cid, (_, g_sum) in q["clubes"].items():
            espn = oficial.get((pid, cid))
            noge = ge_por.get((pid, cid))
            nome = (espn or noge or (q["name"],))[0]
            if noge and _norm(noge[0]) == _norm(nome):
                nome = noge[0]  # mesma grafia sem acento na ESPN ("Rene"): fica a do ge ("Renê")
            if noge:
                # o ge dá o total do jogador; se ele marcou por outro clube também, desconta os gols das súmulas de lá
                outros = sum(v[1] for c2, v in q["clubes"].items() if c2 != cid)
                g, fonte = max(0, noge[1] - outros), "ge"
            else:
                g, fonte = max(g_sum, espn[1] if espn else 0), ("súmulas" if not espn or g_sum >= espn[1] else "ESPN")
            if g:
                val[(pid, cid)] = (nome, g, fonte)
            vals = {"sumulas": g_sum, "espn": espn[1] if espn else None, "ge": noge[1] if noge else None}
            # aviso só quando o ge e as súmulas discordam (a ESPN atrasada é defeito conhecido da fonte, não incoerência)
            if noge and noge[1] != g_sum + sum(v[1] for c2, v in q["clubes"].items() if c2 != cid):
                div.append({"nome": nome, "clube": cid, **vals})
    return val, div
