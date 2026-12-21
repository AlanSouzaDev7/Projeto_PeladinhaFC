# Padrões de interface do Entre Linhas

Regras para qualquer tela nova ou alterada (plano, Fase 7). O teste `tests/mobile/interface.mjs` confere as regras de
layout e de clique em 13 páginas, 6 tamanhos de tela e 2 temas; ele roda no GitHub a cada envio.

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
| Notebook | 1366 × 768 |
| Desktop | 1920 × 1080 |

Cada um nos temas escuro e claro (`prefers-color-scheme`), com "reduzir movimento" ligado (as animações não atrapalham a
medição).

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
