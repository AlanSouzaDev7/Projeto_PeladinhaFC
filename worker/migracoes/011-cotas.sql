-- © 2026 Alan Evangelista de Souza Martins (AlanSouzaDev7). Todos os direitos reservados.
-- 011: cotas contra o esgotamento das gravações do banco (worker/cotas.mjs)
-- orçamento diário de linhas gravadas por conta
ALTER TABLE usuarios ADD COLUMN cota_dia TEXT;
ALTER TABLE usuarios ADD COLUMN cota_n INTEGER NOT NULL DEFAULT 0;
-- índices para o teto global por hora contar só a última hora (sem ler a tabela inteira)
CREATE INDEX IF NOT EXISTS alertas_criado ON alertas (criado);
CREATE INDEX IF NOT EXISTS torcida_quando ON torcida_votos (quando);
-- (a rota de escalação compartilhada saiu; o que ficou gravado some sozinho na limpeza de 1 ano)
