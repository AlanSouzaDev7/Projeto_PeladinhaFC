# © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista de Souza Martins.
"""Narração dos Reels do Entre Linhas com voz neural (Microsoft Edge, pacote edge-tts), uma faixa por cena.
Usa os certificados do Windows (truststore): a rede desta máquina inspeciona HTTPS com certificado próprio;
a verificação TLS continua ligada.
Uso: py social/voz.py <cenas.json> <pasta-saida>
  cenas.json: {"voz": "pt-BR-AntonioNeural", "velocidade": "+8%", "tom": "+0Hz", "falas": ["...", "..."]}
  saída: cena-01.mp3, cena-02.mp3, ..."""
import asyncio
import json
import sys
from pathlib import Path

import truststore

truststore.inject_into_ssl()
import edge_tts  # noqa: E402


async def fala(texto, voz, velocidade, tom, destino, tentativas=3):
    for n in range(tentativas):
        try:
            await edge_tts.Communicate(texto, voz, rate=velocidade, pitch=tom).save(str(destino))
            if destino.stat().st_size > 1000:
                return
        except Exception as e:  # rede instável: tenta de novo
            if n == tentativas - 1:
                raise RuntimeError(f"voz falhou em: {texto[:60]}") from e
        await asyncio.sleep(1.5 * (n + 1))


async def main():
    cfg = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    saida = Path(sys.argv[2])
    saida.mkdir(parents=True, exist_ok=True)
    for i, texto in enumerate(cfg["falas"], 1):
        await fala(texto, cfg.get("voz", "pt-BR-AntonioNeural"), cfg.get("velocidade", "+0%"), cfg.get("tom", "+0Hz"), saida / f"cena-{i:02d}.mp3")
        print(f"cena {i:02d} ok", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
