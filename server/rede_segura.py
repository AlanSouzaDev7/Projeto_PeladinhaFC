# © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE).
# Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 8f6112f6a8 · Entre Linhas
"""PLACAR — guarda de rede do robô (contra SSRF): todo download do processo passa por aqui.

O robô lê endereços que vêm da internet (fotos nos sites dos clubes, links de notícias, escudos). Um site envenenado
poderia apontar uma "foto" para file:///etc/passwd, para http://169.254.169.254 (metadados da nuvem da máquina do
GitHub) ou para um serviço da rede interna, e o robô buscaria sem perceber. Esta guarda vale para o processo inteiro
(urllib.request.urlopen de qualquer módulo) e para cada redirecionamento:
  - só https (file://, ftp://, data: e http simples são recusados);
  - o nome precisa resolver só para endereços públicos (nada de loopback, rede privada, link-local, reservados).
Rede local só com CAZESTATS_REDE_LOCAL=1 (os testes sobem servidores em 127.0.0.1).
Também limita o tamanho das imagens que o OpenCV aceita decodificar (bomba de pixels: arquivo pequeno, imagem gigante).
"""
import ipaddress
import os
import socket
import urllib.error
import urllib.request
from urllib.parse import urlsplit

# bomba de pixels: o OpenCV recusa imagem com mais de 40 milhões de pixels (uma foto de jogador tem menos de 1 milhão)
os.environ.setdefault("OPENCV_IO_MAX_IMAGE_PIXELS", str(40_000_000))


class EnderecoRecusado(urllib.error.URLError):
    pass


def _local_permitido():
    return os.environ.get("CAZESTATS_REDE_LOCAL") == "1"


def confere(url):
    """Lança EnderecoRecusado se o endereço não for https público."""
    p = urlsplit(str(url or ""))
    host = (p.hostname or "").strip("[]")
    if _local_permitido() and p.scheme in ("http", "https") and host in ("127.0.0.1", "localhost", "::1"):
        return
    if p.scheme != "https" or not host:
        raise EnderecoRecusado(f"endereço recusado (só https público): {p.scheme}://{host}")
    try:
        infos = socket.getaddrinfo(host, p.port or 443, proto=socket.IPPROTO_TCP)
    except socket.gaierror as ex:
        raise urllib.error.URLError(ex) from ex
    for info in infos:
        ip = ipaddress.ip_address(info[4][0].split("%")[0])
        if not ip.is_global or ip.is_multicast:
            raise EnderecoRecusado(f"endereço recusado (rede interna): {host} -> {ip}")


class _Guarda(urllib.request.BaseHandler):
    handler_order = 100  # antes dos outros pré-processadores

    def https_request(self, req):
        confere(req.full_url)
        return req

    def http_request(self, req):
        confere(req.full_url)  # só passa com rede local permitida
        return req


class _Redirecionamento(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        confere(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def _recusa(self, req):
    raise EnderecoRecusado(f"esquema recusado: {req.type}")


class _SemArquivo(urllib.request.FileHandler):
    file_open = _recusa


class _SemFtp(urllib.request.FTPHandler):
    ftp_open = _recusa


class _SemData(urllib.request.DataHandler):
    data_open = _recusa


def instala():
    """Liga a guarda para todo urllib.request.urlopen do processo (idempotente)."""
    urllib.request.install_opener(urllib.request.build_opener(_Guarda, _Redirecionamento, _SemArquivo, _SemFtp, _SemData))


instala()
