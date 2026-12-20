-- © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados.
-- 013: Mercado da torcida (worker/mercado-torcida.mjs), autorizado pelo dono em 20/12/2026
CREATE TABLE IF NOT EXISTS janela_elencos (
  clube    TEXT    NOT NULL,
  aparelho TEXT    NOT NULL,      -- resumo do código aleatório do aparelho: um elenco por aparelho em cada clube
  modo     TEXT    NOT NULL,      -- real ou manager
  formacao TEXT    NOT NULL,
  chegadas TEXT    NOT NULL,      -- códigos dos jogadores (JSON)
  saidas   TEXT    NOT NULL,
  quando   INTEGER NOT NULL,
  PRIMARY KEY (clube, aparelho)
);
CREATE INDEX IF NOT EXISTS janela_quando ON janela_elencos (quando);
