# Relatório de QA do Entre Linhas

Gerado por `node scripts/qa.mjs` em 21/12/2026, 23:02:50, sobre o site montado da branch de desenvolvimento.
Os testes automáticos (unitários, de navegador e de interface) rodam no GitHub a cada envio; este relatório cobre o roteiro
da Fase 8 que não é teste de unidade.

## ✅ Varredura de links

- 2197 páginas estáticas, 32363 links internos e 2174 endereços em 5 sitemaps conferidos.
- Nenhum link quebrado.

## ✅ Dados das ligas e copas de fora

- 49 competições e 8182 jogos conferidos (pontos = 3V + E, jogos = V + E + D, datas).
- Nenhuma inconsistência.

## ✅ Imagens (nenhuma removida sem aprovação)

- Nenhuma imagem apagada em relação ao site principal.

## ✅ Conferência com a segunda fonte (3 rodadas por liga)

- Com 3 rodadas conferidas: nenhuma ainda (o histórico por rodada começou agora; cada liga é conferida a cada 6 horas).
- premier-league: 0 rodada(s) conferida(s), último estado conferida
- championship: 0 rodada(s) conferida(s), último estado conferida
- laliga: 0 rodada(s) conferida(s), último estado conferida
- laliga-2: 0 rodada(s) conferida(s), último estado conferida
- serie-a-italia: 0 rodada(s) conferida(s), último estado conferida
- serie-b-italia: 0 rodada(s) conferida(s), último estado conferida
- bundesliga: 0 rodada(s) conferida(s), último estado conferida
- bundesliga-2: 0 rodada(s) conferida(s), último estado conferida
- ligue-1: 0 rodada(s) conferida(s), último estado conferida
- ligue-2: 0 rodada(s) conferida(s), último estado conferida
- liga-portugal: 0 rodada(s) conferida(s), último estado conferida
- saudi-pro-league: 0 rodada(s) conferida(s), último estado pendente
- mls: 0 rodada(s) conferida(s), último estado pendente

## ✅ Páginas para buscadores

- 1827 páginas de liga, clube, jogo e jogador com título, canônico, dados estruturados e texto no HTML.

## Pendências que dependem do dono

- Conferência manual de 10 jogos e 10 jogadores por liga com a fonte oficial (o robô já confere a tabela com uma
  segunda fonte, mas a amostra manual é do dono).
- Capturas de referência da regressão visual: aprovar na primeira execução.
