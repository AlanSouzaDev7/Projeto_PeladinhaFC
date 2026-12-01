-- © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados.
-- 012: comprovantes do Google de uso único (contra replay de um comprovante capturado): worker/conta.mjs
CREATE TABLE IF NOT EXISTS conta_jti (
  jti    TEXT    PRIMARY KEY,
  expira INTEGER NOT NULL
);
