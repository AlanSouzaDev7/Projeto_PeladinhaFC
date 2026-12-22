-- © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados.
-- 014: banco de jogadas do Bora pro jogo (worker/jogadas.mjs, js/jogadas.js): só o plano em códigos, nunca o texto
CREATE TABLE IF NOT EXISTS jogadas (
  chave   TEXT    PRIMARY KEY,    -- SHA-256 do texto normalizado + clubes + formações + versão do motor
  clube_a TEXT    NOT NULL,
  clube_b TEXT    NOT NULL,
  plano   TEXT    NOT NULL,       -- JSON validado: lado, posições (0 a 10), ações e desfecho
  n       INTEGER NOT NULL DEFAULT 1,
  quando  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS jogadas_quando ON jogadas (quando);
