# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 95ed062fbc · Entre Linhas
"""Ataques ao robô de dados vindos da internet (sem tocar em servidor de verdade):
SSRF (file://, metadados da nuvem, rede interna, redirecionamento para dentro), bomba de pixels numa imagem,
bomba de compressão (gzip), XML com entidades explosivas (billion laughs) e externas (XXE).
Uso: python -X utf8 tests/seguranca_robo_casos.py"""
import gzip
import http.server
import os
import socket
import struct
import sys
import threading
import time
import urllib.request
import xml.etree.ElementTree as ET
import zlib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "server"))
import rede_segura as RS  # noqa: E402

casos = 0


def caso(nome):
    global casos
    casos += 1
    print("ok ", nome)


def recusa(url):
    try:
        urllib.request.urlopen(url, timeout=10)
        return False
    except Exception as ex:
        return "recusado" in str(ex)


# 1) SSRF: o robô nunca busca endereço interno nem esquema perigoso
os.environ.pop("CAZESTATS_REDE_LOCAL", None)
for u in ["file:///etc/passwd", "file:///C:/Windows/win.ini", "http://169.254.169.254/latest/meta-data/", "https://169.254.169.254/", "https://127.0.0.1:8787/",
          "https://[::1]/", "https://10.1.2.3/", "https://192.168.0.1/", "https://172.16.0.1/", "ftp://exemplo.com/a", "data:text/html,<script>", "http://exemplo.com/"]:
    assert recusa(u), u
caso("SSRF: file://, metadados da nuvem, loopback, redes privadas, ftp, data: e http simples recusados")

# 2) redirecionamento de um endereço permitido para dentro da rede também é recusado
os.environ["CAZESTATS_REDE_LOCAL"] = "1"


class Redireciona(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        alvo = {"/meta": "http://169.254.169.254/latest/meta-data/", "/arquivo": "file:///etc/passwd", "/interno": "https://10.0.0.1/"}.get(self.path, "/")
        self.send_response(302)
        self.send_header("Location", alvo)
        self.end_headers()

    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Redireciona)
threading.Thread(target=srv.serve_forever, daemon=True).start()
porta = srv.server_address[1]
for caminho in ("/meta", "/arquivo", "/interno"):
    try:
        urllib.request.urlopen(f"http://127.0.0.1:{porta}{caminho}", timeout=10)
        raise AssertionError(f"seguiu o redirecionamento {caminho}")
    except AssertionError:
        raise
    except Exception as ex:
        assert "recusado" in str(ex) or "not allowed" in str(ex), (caminho, ex)
srv.shutdown()
os.environ.pop("CAZESTATS_REDE_LOCAL", None)
caso("SSRF por redirecionamento: site público que redireciona para dentro da rede é recusado")

# 3) bomba de pixels: PNG de poucos bytes que diz ter 100 mil x 100 mil pixels
assert int(os.environ["OPENCV_IO_MAX_IMAGE_PIXELS"]) <= 40_000_000


def png(w, h):
    def bloco(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    return b"\x89PNG\r\n\x1a\n" + bloco(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + bloco(b"IDAT", zlib.compress(b"\x00" * 100)) + bloco(b"IEND", b"")


try:
    import cv2
    import numpy as np
    import types
    import fotos as F
    F.P = types.SimpleNamespace(ROOT=str(Path(__file__).resolve().parent.parent), log=lambda *a: None)
    t = time.time()
    assert F.guardar("teste", "bomba", png(100_000, 100_000)) is None and time.time() - t < 5
    caso("bomba de pixels: imagem de 10 bilhões de pixels recusada pela gravação de fotos, sem estourar a memória nem derrubar a rodada")
except ImportError:
    caso("bomba de pixels: limite do OpenCV configurado (OpenCV não instalado nesta máquina)")

# 4) bomba de compressão: 10 MB de zeros comprimidos em poucos KB não estouram o limite de leitura do robô
import placar_api as P  # noqa: E402

bomba = gzip.compress(b"\x00" * (P.MAX_BYTES * 5))
os.environ["CAZESTATS_REDE_LOCAL"] = "1"


class Bomba(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Length", str(len(bomba)))
        self.end_headers()
        self.wfile.write(bomba)

    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Bomba)
threading.Thread(target=srv.serve_forever, daemon=True).start()
try:
    P._get(f"http://127.0.0.1:{srv.server_address[1]}/x")
    raise AssertionError("bomba de compressão aceita")
except ValueError as ex:
    assert "grande demais" in str(ex) or "https" in str(ex), ex
srv.shutdown()
os.environ.pop("CAZESTATS_REDE_LOCAL", None)
caso(f"bomba de compressão: {len(bomba) // 1024} KB que viram {P.MAX_BYTES * 5 // 1_000_000} MB são recusados")

# 5) XML: billion laughs (entidades que se multiplicam) e XXE (entidade que lê arquivo local)
laughs = '<?xml version="1.0"?><!DOCTYPE l [<!ENTITY a "aaaaaaaaaa">' + "".join(f'<!ENTITY {chr(98 + i)} "{("&" + chr(97 + i) + ";") * 10}">' for i in range(9)) + "]><l>&j;</l>"
t = time.time()
try:
    ET.fromstring(laughs)
    expandiu = True
except ET.ParseError:
    expandiu = False
assert not expandiu and time.time() - t < 3, "billion laughs expandiu"
xxe = '<?xml version="1.0"?><!DOCTYPE r [<!ENTITY x SYSTEM "file:///etc/passwd">]><r>&x;</r>'
try:
    r = ET.fromstring(xxe)
    assert "root:" not in (r.text or "")
except ET.ParseError:
    pass
caso("XML: billion laughs recusado em menos de 3 s e XXE não lê arquivo local")

# 6) o validador de dados do robô para o mesmo conteúdo envenenado que o Worker
import validador_dados as VD  # noqa: E402

for veneno in [{"n": "<script>x</script>"}, {"l": "javascript:alert(1)"}, {"t": "\u003cimg src=x onerror=1\u003e"}, {"__proto__": {"a": 1}}]:
    assert VD.problema(veneno), veneno
caso("validador do robô para dado envenenado antes do envio")
socket.setdefaulttimeout(None)
print(f"{casos} casos de ataque ao robô bloqueados")
