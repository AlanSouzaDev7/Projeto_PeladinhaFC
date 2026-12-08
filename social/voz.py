# © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins.
"""Narração dos Reels do Entre Linhas com voz neural (Microsoft Edge, pacote edge-tts), uma faixa por cena.

Para soar como locução de Reels (e não leitura de robô), cada FRASE é gerada separadamente com entonação própria:
  - gancho (primeira frase do vídeo): mais rápido e mais alto;
  - pergunta: tom sobe;
  - frase curta (até 3 palavras, ex.: "Sabe sofrer."): ênfase, tom mais alto e um pouco mais lenta;
  - frase com número: um pouco mais lenta, para o número ficar claro;
  - demais: alterna levemente o tom para não ficar monótono.
Depois os silêncios que a voz põe no começo e no fim de cada frase são cortados e trocados por pausas de efeito
controladas (curtas entre frases, maiores depois de pergunta). O resultado foi medido contra os Reels de referência
(variação de tom e pausas por minuto).
Usa os certificados do Windows (truststore): a rede desta máquina inspeciona HTTPS com certificado próprio;
a verificação TLS continua ligada.
Uso: py social/voz.py <cenas.json> <pasta-saida>
  cenas.json: {"voz": "pt-BR-AntonioNeural", "velocidade": "+16%", "tom": "+2Hz", "falas": ["...", "..."]}
  saída: cena-01.mp3, cena-02.mp3, ..."""
import asyncio
import json
import re
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg
import truststore

truststore.inject_into_ssl()
import edge_tts  # noqa: E402

FF = imageio_ffmpeg.get_ffmpeg_exe()
NUMEROS = re.compile(r"\d|\b(um|dois|três|quatro|cinco|seis|sete|oito|nove|dez|vinte|trinta|quarenta|cinquenta|sessenta|setenta|oitenta|noventa|cem|cento|mil|primeiro|segundo|terceiro)\b", re.I)


def _soma(base, delta, unidade):
    """'+16%' + 6 -> '+22%'; '+2Hz' + 4 -> '+6Hz'"""
    v = int(re.sub(r"[^\d-]", "", base) or 0) + delta
    return f"{'+' if v >= 0 else ''}{v}{unidade}"


def frases(texto):
    partes = re.findall(r"[^.!?]+(?:\.\.\.|[.!?])?", texto.strip())
    return [p.strip() for p in partes if p.strip()]


def prosodia(frase, idx_cena, idx_frase, n_frases, base_vel, base_tom):
    palavras = len(frase.split())
    vel, tom, pausa = 0, 0, 0.42
    ultima = idx_frase == n_frases - 1
    if idx_cena == 0 and idx_frase == 0:
        vel, tom = 6, 14  # gancho
    elif frase.endswith("?"):
        vel, tom, pausa = -2, 20, 0.52
    elif palavras <= 3:
        vel, tom, pausa = -6, 22, 0.46  # ênfase
    elif NUMEROS.search(frase):
        vel, tom, pausa = -5, 9, 0.44
    elif ultima:
        vel, tom = -2, -8  # fecha a ideia com o tom descendo
    else:
        tom = 10 if idx_frase % 2 else -3
    if frase.endswith("..."):
        pausa = 0.5
    return _soma(base_vel, vel, "%"), _soma(base_tom, tom, "Hz"), pausa


async def gera(texto, voz, vel, tom, destino, tentativas=3):
    for n in range(tentativas):
        try:
            await edge_tts.Communicate(texto, voz, rate=vel, pitch=tom).save(str(destino))
            if destino.stat().st_size > 800:
                return
        except Exception as e:  # rede instável: tenta de novo
            if n == tentativas - 1:
                raise RuntimeError(f"voz falhou em: {texto[:60]}") from e
        await asyncio.sleep(1.5 * (n + 1))


def junta(trechos, destino):
    """corta o silêncio das pontas de cada frase e junta com as pausas escolhidas"""
    entradas, filtros, rotulos = [], [], []
    for i, (arq, pausa) in enumerate(trechos):
        entradas += ["-i", str(arq)]
        filtros.append(f"[{i}:a]silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,"
                       f"silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,areverse,"
                       f"apad=pad_dur={pausa if i < len(trechos) - 1 else 0.05}[f{i}]")
        rotulos.append(f"[f{i}]")
    filtro = ";".join(filtros) + f";{''.join(rotulos)}concat=n={len(trechos)}:v=0:a=1[out]"
    r = subprocess.run([FF, "-y", "-hide_banner", "-loglevel", "error", *entradas, "-filter_complex", filtro, "-map", "[out]", "-ar", "48000", str(destino)], capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(f"junção falhou: {r.stderr[-300:]}")


async def main():
    cfg = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    saida = Path(sys.argv[2])
    saida.mkdir(parents=True, exist_ok=True)
    voz = cfg.get("voz", "pt-BR-AntonioNeural")
    base_vel, base_tom = cfg.get("velocidade", "+16%"), cfg.get("tom", "+2Hz")
    for i, texto in enumerate(cfg["falas"]):
        trechos = []
        lista = frases(texto)
        for k, f in enumerate(lista):
            vel, tom, pausa = prosodia(f, i, k, len(lista), base_vel, base_tom)
            arq = saida / f"_c{i + 1:02d}-{k + 1:02d}.mp3"
            await gera(f, voz, vel, tom, arq)
            trechos.append((arq, pausa))
        junta(trechos, saida / f"cena-{i + 1:02d}.mp3")
        for arq, _ in trechos:
            arq.unlink(missing_ok=True)
        print(f"cena {i + 1:02d} ok ({len(trechos)} frases)", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
