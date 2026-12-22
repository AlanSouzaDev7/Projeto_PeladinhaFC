# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura dbe39714e8 · Entre Linhas
"""Entre Linhas — robôs de manutenção: acham erro de gravidade baixa ou média nos dados e consertam sozinhos.

Rodam no fim de cada rodada do robô de dados (dados.yml), depois de tudo gravado. Cada regra é um "robô" com um tipo de
problema real já visto no site e o conserto seguro para ele. O que não tem conserto seguro (técnico trocado segundo duas
fontes, por exemplo) vira aviso para a administração; nada de importante é apagado.

  arquivo-quebrado   JSON que não abre ou sem os campos básicos -> volta a versão do último commit (git show HEAD:...)
  jogo-duplicado     o mesmo jogo duas vezes no arquivo -> fica a leitura mais completa
  jogo-travado       "ao vivo" de um dia que já passou -> a liga é lida de novo nesta rodada
  tabela-incoerente  pontos diferentes de 3V+E (sem punição), jogos diferentes de V+E+D -> a liga é lida de novo
  escudo-suspeito    endereço de escudo fora de https ou de hosts conhecidos -> some (o site desenha o escudo próprio)
  atrasada           liga com jogo hoje e arquivo parado há mais de 3 horas -> lida de novo
  divergente         tabela diferente da segunda fonte (server/conferencia_ligas.py) -> lida de novo e conferida de novo
  aviso-noticia      técnico, contratação ou saída confirmados em dois veículos (server/noticias_clubes.py) -> só aviso

Limite: no máximo RELE_MAX ligas relidas por rodada (o resto fica para a próxima), para a rodada não ficar lenta.
Saída: dados/manutencao.json {"quando", "verificados", "reparos": [...], "avisos": [...], "historico": [...]}.
"""
import json
import re
import subprocess
import time
from pathlib import Path

P = None  # placar_api
LM = None  # ligas_mundo
RAIZ = Path(__file__).resolve().parent.parent
DADOS = RAIZ / "dados"
RELE_MAX = 3
HOSTS_ESCUDO = re.compile(r"^(https://a\.espncdn\.com/|https://upload\.wikimedia\.org/|https://r2\.thesportsdb\.com/|img/|assets/)")
BASICO = {"ligas": ("jogos",), "competicoes": ("jogos",)}


def _ler(p):
    try:
        return json.loads(Path(p).read_text(encoding="utf-8")), None
    except Exception as ex:
        return None, ex


def _do_commit(rel):
    """O arquivo como estava no último commit (None se não existir ou o git não estiver disponível)."""
    try:
        r = subprocess.run(["git", "show", f"HEAD:{rel}"], cwd=RAIZ, capture_output=True, timeout=20)
        if r.returncode != 0:
            return None
        json.loads(r.stdout.decode("utf-8"))
        return r.stdout
    except Exception:
        return None


def arquivos_quebrados(reparos, avisos):
    n = 0
    for pasta, campos in BASICO.items():
        for p in sorted((DADOS / pasta).glob("*.json")):
            n += 1
            d, erro = _ler(p)
            ruim = erro or not isinstance(d, dict) or (re.match(r"^[a-z0-9-]+$", p.stem) and d.get("mundo") is not None and any(k not in d for k in campos))
            if not ruim:
                continue
            rel = p.relative_to(RAIZ).as_posix()
            antigo = _do_commit(rel)
            if antigo:
                p.write_bytes(antigo)
                reparos.append({"tipo": "arquivo-quebrado", "alvo": rel, "acao": "voltou a versão do último commit"})
            else:
                avisos.append({"tipo": "arquivo-quebrado", "alvo": rel, "detalhe": str(erro or "campos básicos faltando")[:120]})
    return n


def _rows_incoerentes(d):
    ruins = []
    for r in d.get("geral") or []:
        v, e, dd, j, pts = (r.get(k) for k in ("v", "e", "d", "j", "p"))
        if None in (v, e, dd, j, pts):
            continue
        if j != v + e + dd or (pts != 3 * v + e and not r.get("pun")):
            ruins.append(r.get("nome"))
    return ruins


def verifica_ligas(reparos, avisos, agora):
    """Regras que olham dentro do arquivo de cada liga e copa de fora. Devolve as ligas a reler."""
    hoje = time.strftime("%Y-%m-%d", time.gmtime(agora - 3 * 3600))
    ontem = time.strftime("%Y-%m-%d", time.gmtime(agora - 27 * 3600))
    conf = LM.publicado("conferencia") or {}
    reler = []
    for lid in [*LM.LIGAS, *LM.COPAS]:
        p = DADOS / "ligas" / f"{lid}.json"
        d, erro = _ler(p)
        if erro or not d or not d.get("jogos"):
            continue
        mudou = False
        # jogo duplicado: fica a leitura com mais lances (a mais completa)
        vistos = {}
        for j in d["jogos"]:
            k = str(j.get("id"))
            if k not in vistos or len(j.get("lances") or []) > len(vistos[k].get("lances") or []):
                vistos[k] = j
        if len(vistos) < len(d["jogos"]):
            reparos.append({"tipo": "jogo-duplicado", "alvo": lid, "acao": f"{len(d['jogos']) - len(vistos)} repetido(s) tirado(s)"})
            d["jogos"] = sorted(vistos.values(), key=lambda j: (j["data"], j.get("hora") or "99:99", str(j["id"])))
            mudou = True
        # escudo com endereço suspeito
        for j in d["jogos"]:
            for t in (j["casa"], j["fora"]):
                if t.get("logo") and not HOSTS_ESCUDO.match(str(t["logo"])):
                    reparos.append({"tipo": "escudo-suspeito", "alvo": f"{lid}: {t.get('nome')}", "acao": "endereço retirado; o site desenha o escudo"})
                    t["logo"] = None
                    mudou = True
        if mudou:
            LM.grava(lid, d)
        motivo = None
        if any(j["estado"] == "in" and j["data"] < ontem for j in d["jogos"]):
            motivo = ("jogo-travado", "jogo 'ao vivo' de um dia que já passou")
        elif lid in LM.LIGAS and _rows_incoerentes(d):
            motivo = ("tabela-incoerente", f"pontos ou jogos sem fechar: {', '.join(_rows_incoerentes(d)[:3])}")
        elif (conf.get(lid) or {}).get("status") == "divergente":
            motivo = ("divergente", "tabela diferente da segunda fonte")
        elif any(j["data"] == hoje for j in d["jogos"]) and agora - (d.get("lido") or agora) > 3 * 3600:
            motivo = ("atrasada", "jogo hoje e arquivo parado há mais de 3 horas")
        if motivo:
            reler.append((lid, *motivo))
    return reler


def atualizar(agora=None):
    agora = agora or time.time()
    reparos, avisos = [], []
    n = arquivos_quebrados(reparos, avisos)
    reler = verifica_ligas(reparos, avisos, agora)
    ligas = [x for x in reler if x[0] in LM.LIGAS][:RELE_MAX]
    copas = [x for x in reler if x[0] in LM.COPAS][:RELE_MAX]
    if ligas:
        try:
            LM.atualizar([x[0] for x in ligas])
        except Exception as ex:
            P.log("manutenção: releitura das ligas", ex)
    if copas:
        try:
            LM.atualizar_copas([x[0] for x in copas])
        except Exception as ex:
            P.log("manutenção: releitura das copas", ex)
    for lid, tipo, motivo in [*ligas, *copas]:
        reparos.append({"tipo": tipo, "alvo": lid, "acao": f"lida de novo ({motivo})"})
        if tipo == "divergente":  # confere de novo já na próxima rodada
            conf = LM.publicado("conferencia") or {}
            if lid in conf:
                conf[lid]["lido"] = 0
                LM.grava("conferencia", conf)
    for lid, tipo, motivo in [x for x in reler if x not in ligas and x not in copas]:
        avisos.append({"tipo": tipo, "alvo": lid, "detalhe": f"{motivo} (fica para a próxima rodada)"})
    for a in (LM.publicado("noticias-avisos") or {}).get("avisos") or []:
        if agora - a.get("ts", 0) < 3 * 86400:
            avisos.append({"tipo": "aviso-noticia", "alvo": a["clube"], "detalhe": f"{a['nome']} confirmado por {a['fontes']} veículos: {a['titulo']}"[:200]})
    antes = LM.publicado("manutencao") or {}
    historico = ([{"quando": int(agora), "reparos": len(reparos)}] + (antes.get("historico") or []))[:96] if reparos else antes.get("historico") or []
    LM.grava("manutencao", {"quando": int(agora), "verificados": n, "reparos": reparos, "avisos": avisos[:60], "historico": historico})
    P.log(f"manutenção: {n} arquivos verificados, {len(reparos)} reparo(s), {len(avisos)} aviso(s)")
    return reparos, avisos
