# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 266317d31f · Entre Linhas
"""PLACAR — auditoria de coerência entre os conjuntos de dados do site (complementa server/checagem.py).
Cada função devolve avisos {tipo, clube?, motivo}. A checagem de qualidade junta tudo em dados/checagem.json, que a
administração mostra. Sem rede.
  - tabela x jogos: a classificação recalculada a partir dos jogos encerrados bate com a tabela publicada;
  - rodadas: 10 jogos por rodada, cada clube uma vez;
  - totais: gols pró = gols contra, vitórias = derrotas no campeonato;
  - elencos: o mesmo jogador em dois clubes, camisa repetida no clube, idade que não bate com o nascimento;
  - departamento médico: jogador "fora" que jogou depois da data da lesão sem o monitor perceber;
  - competições: encerrada sem campeão, campeão sem estar encerrada, jogos de outro ano.
"""
import json
import time
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent


def _ler(p, padrao=None):
    try:
        return json.loads(Path(p).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return padrao


def tabela_x_jogos(live):
    """Recalcula P, J, V, E, D, GP, GC de cada clube pelos jogos encerrados da Série A."""
    out, calc = [], defaultdict(lambda: [0] * 7)
    for jogos in (live.get("fixtures") or {}).values():
        for g in jogos:
            info = g[8] if len(g) > 8 and isinstance(g[8], dict) else None
            encerrado = (info or {}).get("state") == "post" or (info is None and g[2] is not None)
            if not encerrado or g[2] is None or g[3] is None or (info or {}).get("live"):
                continue
            for me, gf, ga in ((g[0], g[2], g[3]), (g[1], g[3], g[2])):
                c = calc[me]
                c[1] += 1; c[5] += gf; c[6] += ga
                if gf > ga:
                    c[0] += 3; c[2] += 1
                elif gf == ga:
                    c[0] += 1; c[3] += 1
                else:
                    c[4] += 1
    for r in live.get("standings") or []:
        cid, pub = r[0], list(r[1:8])
        # o arquivo ao vivo guarda só as últimas rodadas: compara só quando todos os jogos do clube estão nele
        if cid in calc and calc[cid][1] == pub[1] and calc[cid] != pub:
            nomes = ["P", "J", "V", "E", "D", "GP", "GC"]
            dif = ", ".join(f"{n} {a}≠{b}" for n, a, b in zip(nomes, pub, calc[cid]) if a != b)
            out.append({"tipo": "tabela-jogos", "clube": cid, "motivo": f"tabela publicada difere dos jogos encerrados ({dif})"})
    return out


def rodadas(live):
    out = []
    for rd, jogos in (live.get("fixtures") or {}).items():
        normais = [g for g in jogos if not (len(g) > 9 and g[9] == "adiado")]  # jogo adiado entra marcado na rodada
        times = Counter(t for g in normais for t in g[:2])
        rep = [t for t, n in times.items() if n > 1]
        if rep:
            out.append({"tipo": "rodada", "motivo": f"rodada {rd}: {', '.join(rep)} aparece(m) mais de uma vez"})
        if len(normais) != 10 and int(rd) <= 38 and len(normais) > 0:
            out.append({"tipo": "rodada", "motivo": f"rodada {rd} com {len(jogos)} jogos (devia ter 10)"})
    return out


def totais(live):
    st = live.get("standings") or []
    if not st:
        return []
    out = []
    gp, gc = sum(r[6] for r in st), sum(r[7] for r in st)
    v, d = sum(r[3] for r in st), sum(r[5] for r in st)
    if gp != gc:
        out.append({"tipo": "tabela", "motivo": f"gols pró ({gp}) diferentes dos gols contra ({gc}) no campeonato"})
    if v != d:
        out.append({"tipo": "tabela", "motivo": f"vitórias ({v}) diferentes das derrotas ({d}) no campeonato"})
    return out


def elencos(squads, mercado, hoje=None, homonimos=()):
    hoje = hoje or date.today()
    out, onde = [], defaultdict(set)
    for cid, rows in (squads or {}).items():
        nums = Counter(r[0] for r in rows if r[0] not in (None, "", 0))
        for n, q in nums.items():
            if q > 1:
                out.append({"tipo": "elenco", "clube": cid, "motivo": f"camisa {n} usada por {q} jogadores no elenco"})
        for r in rows:
            if r[4]:
                onde[str(r[4])].add(cid)
    for aid, cs in onde.items():
        if len(cs) > 1 and aid not in homonimos:  # homônimo já identificado (mesmo id da ESPN para duas pessoas)
            out.append({"tipo": "elenco", "id": aid, "motivo": f"o mesmo jogador (id {aid}) no elenco de {', '.join(sorted(cs))}"})
    for cid, d in (mercado or {}).items():
        for j in (d or {}).get("elenco") or []:
            nasc, idade = j.get("nasc"), j.get("idade")
            if nasc and isinstance(idade, int):
                try:
                    n = date.fromisoformat(nasc[:10])
                except ValueError:
                    continue
                real = hoje.year - n.year - ((hoje.month, hoje.day) < (n.month, n.day))
                if abs(real - idade) > 1:
                    out.append({"tipo": "elenco", "clube": cid, "nome": j.get("nome"), "motivo": f"idade {idade}, mas nasceu em {nasc} ({real} anos)"})
    return out


def departamento(dm, jogadores):
    """Jogador listado como fora que jogou (com minutos) depois do último jogo registrado pelo monitor."""
    out = []
    for cid, c in ((dm or {}).get("clubs") or {}).items():
        jg = ((jogadores or {}).get(cid) or {})
        campos = jg.get("campos") or []
        iD, iM = (campos.index("date") if "date" in campos else None), (campos.index("min") if "min" in campos else None)
        for p in c.get("ativos") or []:
            J = (jg.get("jogadores") or {}).get(str(p.get("id"))) or {}
            if iD is None or iM is None:
                continue
            depois = [g for g in J.get("jogos") or [] if str(g[iD]) > str(p.get("desde") or "9999") and (g[iM] or 0) > 0]
            if depois:
                out.append({"tipo": "departamento", "clube": cid, "nome": p.get("name"), "motivo": f"listado como fora desde {p.get('desde')}, mas jogou em {depois[-1][iD]}"})
    return out


def competicoes(comps, ano=None):
    ano = ano or time.strftime("%Y")
    out = []
    for cid, d in (comps or {}).items():
        if not d:
            continue
        if d.get("encerrado") and not d.get("campeao"):
            out.append({"tipo": "competicao", "motivo": f"{d.get('nome', cid)} encerrada sem campeão"})
        if d.get("campeao") and not d.get("encerrado"):
            out.append({"tipo": "competicao", "motivo": f"{d.get('nome', cid)} com campeão, mas não encerrada"})
        fora = [j for j in d.get("jogos") or [] if str(j.get("data", ""))[:4] not in ("", str(d.get("temporada") or ano))]
        if fora:
            out.append({"tipo": "competicao", "motivo": f"{d.get('nome', cid)} {d.get('temporada')}: {len(fora)} jogos de outro ano (ex.: {fora[0].get('data')})"})
    return out


def verifica(raiz=RAIZ):
    dados = Path(raiz) / "dados"
    live = _ler(dados / "live-data.json", {}) or {}
    sq = (_ler(dados / "squads.json", {}) or {}).get("SQUADS") or {}
    mercado = {p.stem: _ler(p, {}) for p in (dados / "mercado").glob("*.json") if p.stem not in ("global", "auditoria") and not p.stem.startswith("global")}
    jogadores = {p.stem: _ler(p, {}) for p in (dados / "jogadores").glob("*.json")}
    comps = {p.stem: _ler(p, {}) for p in (dados / "competicoes").glob("*.json")}
    homonimos = {str(c.get("id")) for c in (_ler(dados / "verificacao-jogadores.json", {}) or {}).get("colisoes") or []}
    return (tabela_x_jogos(live) + rodadas(live) + totais(live) + elencos(sq, mercado, homonimos=homonimos)
            + departamento(_ler(dados / "departamento-medico.json", {}), jogadores) + competicoes(comps))


if __name__ == "__main__":
    av = verifica()
    for a in av:
        print("!", a)
    print(f"{len(av)} aviso(s) de coerência")
