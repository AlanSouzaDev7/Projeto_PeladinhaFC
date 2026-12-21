# Contrato de identidade de um clube

Vale para todo clube de toda liga. Quem confere é `tests/identidades.mjs` (todos os países: `js/clubes-<país>.js` e `js/hero-scenes-<país>.js`, registrados em `IDENTIDADES_MAO`); clube que não passa não entra no site.

| Campo | O que é | Exemplo (Arsenal) |
|---|---|---|
| `id` | nome em minúsculas, único no site | `arsenal` |
| `name`, `abbr`, `short` | nome, nome curto e sigla de 3 letras | Arsenal, Arsenal, ARS |
| `city`, `founded`, `stadium`, `nick`, `rival` | ficha, sempre com fonte | Londres, 1886, Emirates Stadium, Gunners |
| `colors` | três cores: principal, segunda e detalhe | `#db0007`, `#ffffff`, `#023474` |
| `kit` | padrão da camisa titular (`js/graphics.js`, `kitBg`) | `solid` |
| `goleada` | maior vitória: gols, gols sofridos, adversário, ano, com fonte; `null` quando não há número confiável (o GOL! fica sem o relógio do feito, nunca com número inventado) | 12, 0, Loughborough, 1900 |
| bordão | frase curta ao lado do GOL! (`SCENES.registraMotto`) | Fogo, Gunners! |
| GOL! | `pal` (faixa, texto da faixa, base, texto), `sym` (símbolo no lugar do "O") e `deco` (arte da faixa) | canhão |
| cena | `HERO_SCENES.kit.pecas.reg(id, { T, init, draw })`, de 4 a 5 s, terminando no escudo | o canhão de Woolwich |

## Motor e dados
O motor (palco, escudo, paralaxe, movimento reduzido, pausa fora da tela) está em `js/hero-scenes.js` e `js/hero-scenes-clubes.js` e é igual para todos. A cena de cada clube usa as peças do motor (céu, água, estrelas, aves, partículas) e acrescenta só o personagem próprio.

## Regras
- A cena nasce da história do clube ou da cidade. Não copia o escudo nem cena de outro clube.
- Dois clubes não podem ter o mesmo tipo de cena com os mesmos elementos.
- Fatos e fontes ficam em `dados/identidades/<liga>.json`; a decisão do dono, em `dados/identidades/aprovacoes.json`.
- A liga só liga em `js/config.js` com todos os clubes aprovados.
