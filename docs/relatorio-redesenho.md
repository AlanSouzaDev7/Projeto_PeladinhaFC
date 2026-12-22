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
  pílula, faixa de notícias "Futebol agora". O redesenho segue o manual: evolução,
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

## Segunda rodada (22/12, a partir dos prints do dono)

| Pedido | O que foi feito |
|---|---|
| Botões descentralizados | Abas com o texto no meio da pílula (antes ficava no alto quando a aba crescia) |
| Ícones cortados | Anel da fase atual (Champions) e nome de quem bate escanteio no replay dos gols, agora inteiros |
| Informações coladas | Notícias, "Como funciona", jogos e chaves das competições, atalhos e notas do simulador com 16 px de recuo; escalações do "Bora pro jogo" num cartão só, em duas colunas largas |
| Linhas | Sem traço sob o título dos cartões e sem as faixas diagonais no fundo das competições |
| Fonte | Archivo (SIL OFL 1.1) no lugar de seis famílias; grotesca de jornal, números de largura fixa, sem o desenho arredondado do SofaScore |
| Organização dos prints | Listas de jogos empilhadas em todo o site, cabeçalho de grupo com a taça, artilharia com rosto e selo de gols, menu do cabeçalho em três colunas |
| Taças oficiais | 19 taças novas em 3D, feitas por código a partir de fotos das peças reais (ver abaixo) |

Taças novas: Champions League (e qualificatória), Europa League (e qualificatória), Conference League (e
qualificatória), Supercopa da UEFA, Premier League, FA Cup, Copa da Liga Inglesa, Community Shield, Copa do Rei, Serie A,
Copa da Itália, Bundesliga, Copa da Alemanha, Supercopa da Alemanha, Ligue 1, Copa da França, Taça de Portugal, Liga
Profesional e US Open Cup.

Sem taça por enquanto (nenhuma foto confiável da peça em licença livre; fica o emblema desenhado, para não inventar uma
taça errada): Championship, LaLiga, LaLiga 2, Serie B, 2. Bundesliga, Ligue 2, Liga Portugal e Liga Portugal 2, Saudi Pro
League e First Division, MLS, USL Championship, Primera Nacional, EFL Trophy, Supercopas da Espanha, da Itália, da
França e da Argentina, Copa do Rei Saudita, Leagues Cup, Concacaf Champions Cup, Copa Argentina, Troféu dos Campeões,
Supercopa Internacional e Copa Intercontinental. Playoffs de acesso não têm taça.
