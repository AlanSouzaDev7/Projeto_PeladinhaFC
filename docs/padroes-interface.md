# Padrões de interface do Entre Linhas

Regras para qualquer tela nova ou alterada (plano, Fase 7). O teste `tests/mobile/interface.mjs` confere as regras de
layout e de clique em 18 páginas, 10 larguras de tela (320 a 1920 px) e 2 temas; ele roda no GitHub a cada envio.

## Referências

- **WCAG 2.2 nível AA (W3C).** Alvo de clique de pelo menos 24 × 24 px (critério 2.5.8); nos botões principais, 44 × 44 px
  (critério 2.5.5). Contraste de 4,5 : 1 para texto e 3 : 1 para texto grande e ícones.
- **Guias das plataformas móveis:** alvo mínimo de 44 × 44 pt (Apple) e 48 × 48 dp (Google). O site é muito usado no
  celular: botões, abas e itens da barra de baixo com 44 px de altura no celular.
- **Sites de placar de grande tráfego** (observados, sem copiar o visual): cabeçalho fixo baixo, barra de abas que rola de
  lado no celular, placar no centro com os dois escudos, estrela de favoritar ao lado do jogo, tabela densa com as
  colunas secundárias escondidas no celular. O Entre Linhas segue essas posições, com a identidade própria.

## Tamanhos de tela testados

| Dispositivo | Largura × altura |
|---|---|
| Celular pequeno | 360 × 640 |
| iPhone | 390 × 844 |
| Celular grande | 430 × 932 |
| Tablet | 768 × 1024 |
| Celular mínimo | 320 × 640 |
| iPhone SE | 375 × 667 |
| Tablet deitado | 1024 × 768 |
| Notebook | 1280 × 800 |
| Notebook grande | 1440 × 900 |
| Desktop | 1920 × 1080 |

Cada um nos temas escuro e claro (`prefers-color-scheme`), com "reduzir movimento" ligado (as animações não atrapalham a
medição).

## Sistema de design (css/sistema.css)

Um arquivo só, carregado depois das folhas de cada área e antes dos modos identidade e app, guarda os tokens e a forma
de todos os controles. Uma correção de botão, campo ou foco se faz ali, nunca em uma tela isolada.

| Token | Valores | Uso |
|---|---|---|
| `--s-1` … `--s-16` | 4, 8, 12, 16, 24, 32, 48, 64 px | espaços e margens |
| `--r-ctl` / `--r-pill` / `--r-card` | 12 px / pílula / 14 px | botão (Manual de Identidade, seção 08) / filtros, abas e etiquetas / cartões |
| `--ctl-sm` / `--ctl` / `--ctl-lg` / `--toque` | 32 / 40 / 48 / 44 px | altura dos controles; 44 px em todo controle no toque |
| `--fs-legenda` / `--fs-aux` / `--fs-ctl` / `--fs-corpo` | 12 / 13,5 / 14,5 / 15 px | legenda, texto auxiliar, controles, corpo |
| `--anel` | `--ink` do tema | foco de teclado em todo controle |

Famílias de botão: **principal** (cheio: `.bl-btn`, `.jt-btn`, `.pg-enviar`...), **secundário** (contorno: `.emp-b`,
`.cp-bora-bt`...), **filtro/aba** (`.chip`, `.tab`, pílula) e **ícone sozinho** (`.icon-btn`, botões de fechar: quadrado
de 40/44 px com 12 px de canto). Estados iguais para todos: passar o mouse (cor), apertar (afunda 1 px), foco (anel),
desativado (50% de opacidade, cursor proibido) e carregando (`aria-busy="true"`: pulsa devagar; parado com "reduzir
movimento").

Fonte: **Archivo** (css/fontes.css, SIL OFL 1.1), uma família só para títulos, texto, números e placares, servida pelo
próprio site. Números com largura fixa (`tabular-nums`) em placares e tabelas; `font-stretch: 75%` (ou a palavra
`condensed`) nos números grandes. Nada de fonte mono: rótulos em caixa-alta usam a mesma Archivo com 0,05em de espaço.

Listas de jogos: um molde só (`.cp-j.cp-j2` e `.match`) — quando à esquerda (horário, "Fim" ou o minuto), os dois times
empilhados com o escudo, o placar de cada um à direita e a fase ou o estádio numa linha miúda. Cada grupo abre com
`.league-h`: a taça da competição, o nome e, embaixo, a bandeira, o país e a rodada.

Separação: espaço, não traço. Sem linha sob o título dos cartões nem faixas desenhadas no fundo; dentro do cartão,
todo texto e toda caixa ficam a 16 px da borda (tests/mobile/recuo.mjs confere).

Ícones: `GFX.icone(nome, tamanho)` (js/graphics.js), traço de 2 px numa grade de 24, na cor do texto. Nada de emoji como
ícone (o desenho do emoji muda em cada aparelho). Nomes: bola, amarelo, vermelho, troca, relogio, grafico, estrela,
estrela-vazia, sobe, desce, fechar, certo, som, mudo, enviar, pausa, tocar.

Títulos: o título vem primeiro; o contexto (competição, rodada, apelido do clube, posição do jogador) fica logo abaixo
dele, nunca como sobretítulo em maiúsculas acima.

## Regras

1. **Espaçamento:** múltiplos de 4 px (4, 8, 12, 16, 24, 32, 48). CSS novo não usa valores soltos fora dessa escala.
2. **Tipografia:** as famílias são as de `css/base.css` (`--font`, `--font-display`, `--font-label`). Corpo com 16 px no
   celular; legendas com no mínimo 12 px; altura de linha entre 1,4 e 1,6 no texto corrido.
3. **Contraste:** texto 4,5 : 1 e ícones 3 : 1 nos dois temas e sobre as cores de cada clube. As cores de clube passam
   por `GFX.display` (versão legível da cor) antes de virar texto ou barra.
4. **Foco visível** em todo elemento interativo (`:focus-visible` com contorno de 2 px); dá para usar o site só com o
   teclado.
5. **Clicável de verdade:** todo item clicável é `<button>` ou `<a href>`, com nome acessível (texto ou `aria-label`,
   por exemplo `aria-label="Favoritar Cruzeiro"`).
6. **Área de clique:** pelo menos 24 × 24 px. Ícone pequeno (estrela, ponto do carrossel) ganha a área com `min-width` /
   `min-height` e margem negativa, sem mudar o desenho.
7. **Nada sai da tela:** sem rolagem horizontal na página (`scrollWidth <= innerWidth`). Faixa longa (abas, países,
   copas) rola de lado dentro dela mesma, com `overflow-x: auto`.
8. **Nada cobre um botão:** cabeçalho fixo, faixa de notícias e barra de baixo não podem ficar por cima de nada clicável.
   O teste confere com `document.elementFromPoint` no centro de cada botão.
9. **Estados:** todo bloco que carrega dados tem os estados carregando, vazio, erro e sem conexão, com texto em
   português simples ("Não deu para carregar agora. Tente de novo.").
10. **Movimento:** toda animação respeita `prefers-reduced-motion` (e `?estatico` no endereço, usado nos testes).

## Exceções conhecidas

- Links dentro de texto corrido (WCAG 2.5.8 permite) não entram na regra de 24 px.
- Botões dentro de blocos fechados (`<details>` fechado) só contam quando o bloco está aberto.
- Os botões "Copiar código" dos Widgets ficam com menos de 44 px de altura no celular: o teste avisa, mas não falha
  (24 px garantidos).

## Como rodar

```
BASE=http://127.0.0.1:8775 node tests/mobile/interface.mjs          # amostra (como no GitHub com CI=1)
TUDO=1 BASE=http://127.0.0.1:8775 node tests/mobile/interface.mjs   # todas as combinações
```
