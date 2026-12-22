# Relatório do redesenho (22/12/2026)

Prévia: https://plano-melhorias.entrelinhasfc.pages.dev · branch `plano-melhorias` · nada publicado no site principal.

## Diagnóstico

- ~60 tipos de botão diferentes, cada um com altura, canto e fonte próprios; quase todos em pílula.
- Emojis usados como ícone (⚽ 🟨 🟥 🔁 📊 ★ ▲▼ ✕ 🔊 ➤), que mudam de desenho em cada aparelho.
- Sobretítulos em maiúsculas acima de quase todos os títulos.
- Celular: bloco "Entre Linhas" repetido na faixa de notícias; simulador com 38 botões de rodada em 13 linhas;
  tabela empurrada para baixo por quatro cartões de números; Pergunte e Bolão estourando a largura em 320 px.
- Página inicial (computador): coluna da esquerda com 16 ligas e 20 clubes em listas compridas.
- Listas de escolha com a aparência do sistema operacional; enfeites piscando sem jogo ao vivo.
- Rodapé em parágrafos corridos.

## Decisões

- **Identidade preservada.** O Manual de Identidade v1.0 manda: botão com 12 px de canto, filtros e etiquetas em
  pílula, Space Grotesk, Inter e JetBrains Mono, faixa de notícias "Futebol agora". O redesenho segue o manual: evolução,
  não troca de marca.
- **Um lugar só para a forma dos controles:** `css/sistema.css` (tokens, famílias de botão, estados, campos, foco).
- **Título primeiro, contexto embaixo:** o sobretítulo vira a linha de contexto logo abaixo do título (a informação
  continua; a ordem muda).
- **Movimento só onde há notícia:** pisca o que é jogo ao vivo; o resto fica parado.

## O que mudou

| Área | Mudança |
|---|---|
| Sistema | `css/sistema.css`: espaço em múltiplos de 4, cantos, alturas (44 px no toque), letra, anel de foco; botões principais, secundários, filtros, abas e ícones com os mesmos estados (mouse, apertar, foco, desativado, carregando) |
| Ícones | `GFX.icone()` em `js/graphics.js`: 17 ícones de traço único no lugar dos emojis |
| Navegação | Menu "Clubes" com a sanfona por país e liga; barra de baixo do celular mantida (7 destinos); rodapé em colunas |
| Ao vivo | Coluna da esquerda: ligas de fora em sanfona, clubes da Série A em grade de escudos |
| Tabela | Celular: números do campeonato numa faixa que rola; classificação já na primeira tela; sanfona das outras ligas |
| Simulador | Rodadas numa fila que rola, com a rodada escolhida no meio |
| Bolão | Escolha do campeonato com o visual do site, cabendo em 320 px |
| Clube e jogador | Nome primeiro; apelido, fundação, camisa e posição logo abaixo |
| Sobre e Autor | Título primeiro, contexto embaixo; sobretítulo decorativo retirado |
| Pergunte | Campo e botão cabem em 320 px |
| Superfícies do navegador | Cor da seleção, cursor, barra de rolagem e números tabulares nas tabelas |

## Testes

- `tests/mobile/interface.mjs`: 18 páginas × 10 larguras (320, 360, 375, 390, 430, 768, 1024, 1280, 1440, 1920) × 2
  temas = **1460 de 1460 conferências** (nada sai da tela, botões dentro da tela, área de 24 px, nada cobre botão, sem
  erro de JavaScript).
- Bateria do GitHub rodada aqui: 44 de 46; as 2 restantes são de ambiente local (o servidor simples do Python não aguenta
  o teste de invasão com o computador ocupado; no GitHub ele passa) e o compartilhar, que falhou por uma regra minha de
  altura no computador, foi corrigido e passa 15 de 15.
- `tests/visual/capturas.mjs`: 20 páginas em 375 e 1366 px, antes e depois (comparativos em `docs/privado/redesenho/`).

## Pendências

- Botões "Copiar código" (Widgets) e "Entrar com Google" (Bolão) com menos de 44 px de altura no celular (24 px garantidos).
- Faixas decorativas da Janela (`.jt-cartao-modo`, `.jt-mesa`) e as listras do banner do Brasileirão ficam, por serem
  parte do visual aprovado; o detector de design as aponta.
