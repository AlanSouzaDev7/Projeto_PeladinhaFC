# Política de segurança — PLACAR.

## Como relatar uma falha

Não abra uma issue pública. Use o **[relato privado de vulnerabilidade](https://github.com/AlanSouzaDev7/Projeto_PeladinhaFC/security/advisories/new)** do GitHub com:
- o que acontece;
- como reproduzir;
- o impacto que você imagina.

O relato é respondido em até 7 dias e a correção é publicada assim que confirmada. Testes de segurança de boa-fé, que não derrubem o site nem acessem dados de terceiros, são bem-vindos.

O contato também está em [`/.well-known/security.txt`](.well-known/security.txt), no padrão RFC 9116.

## Versões cobertas

Só a versão publicada (Cloudflare Pages, ramo `main`) e o Worker da API em produção recebem correções.

## Requisitos de segurança implementados

A lista abaixo descreve **o que** é garantido, não **como**. Os detalhes de configuração ficam no código e nos testes, de propósito.

| # | Requisito | Onde vale |
|---|---|---|
| 1 | **Política de conteúdo restritiva:** a página só executa o código do próprio site; scripts embutidos, plugins e moldura de outro endereço são bloqueados | Site |
| 2 | **Dado de fora nunca é confiável:** tudo o que chega das fontes (placar, notícias, manchetes, elencos) é limpo antes de ser gravado e de novo antes de ser exibido | Robô, API e site |
| 3 | **Links seguros:** só endereços web válidos viram link, e as páginas de fora abrem isoladas do site | Site |
| 4 | **Endereços do site validados:** página ou clube inexistente cai em "página não existe", sem efeito colateral | Site |
| 5 | **Armazenamento local tratado como não confiável:** preferências adulteradas são ignoradas | Site |
| 6 | **Exposição mínima:** a API entrega só os arquivos do site, nunca código, configuração, cache ou histórico; não lista pastas | API |
| 7 | **Escrita mínima e conferida:** só gravam a conta do torcedor (com login do Google), o bolão (com login), votos, avisos, buscas e erros (sem login, com cota) e o robô (com chave); todo parâmetro é conferido contra listas fechadas | Worker |
| 8 | **Limites de uso:** número de acessos, conexões, tamanho de pedido e tempo de conexão; downloads das fontes com tamanho máximo | API e Worker |
| 9 | **Erros sem detalhes internos:** quem acessa recebe uma mensagem genérica, e o detalhe fica só no registro | API e Worker |
| 10 | **Cabeçalhos de segurança** em toda resposta e acesso de outros sites só para endereços autorizados | API e Worker |
| 11 | **Escuta local por padrão:** a API só aceita conexões do próprio computador, a não ser que seja configurada para outro uso | API |
| 12 | **Segredos fora do código:** chaves ficam no cofre do provedor, nunca no repositório; o histórico foi varrido | Repositório |
| 13 | **Menor privilégio no robô:** cada trabalho automático tem só a permissão de que precisa | GitHub Actions |
| 14 | **Cadeia de fornecimento controlada:** nenhuma biblioteca de terceiros no site; ações do GitHub fixadas em versão verificada; atualizações monitoradas | Repositório |
| 15 | **Análise automática de código** (CodeQL) a cada mudança e toda semana | Repositório |
| 16 | **Testes de invasão automatizados** no PC, no iPhone e no Android, a cada mudança relevante | `tests/seguranca/` |
| 17 | **Cotas contra esgotamento do banco:** limite por origem nas rotas sem login, teto global por hora e orçamento diário por conta; ninguém consegue gastar a cota diária de gravações e congelar o site | Worker |
| 18 | **Validação dos dados que entram:** mesmo com a chave do robô, só entra JSON íntegro (hash conferido), sem código para navegador em nenhum texto e sem estruturas abusivas; a mesma checagem roda no robô antes de enviar | Robô e Worker |
| 19 | **Dados velhos não enganam o site:** se o banco ficar atrás da cópia publicada, o site lê a cópia publicada | Site |
| 20 | **Login à prova de falsificação:** comprovante do Google conferido por assinatura, emissor, público e validade; recusas com mensagem única; app Android com PKCE; "sair de todos os aparelhos" | Worker e site |
| 21 | **Administração só para o dono:** decidida no servidor pela conta Google; nada da administração chega a quem não é o dono | Worker |
| 22 | **Sem IA para enganar:** o assistente de reforços é por regras fixas; texto do usuário só vira filtro, nunca comando | Site |
| 23 | **Cabeçalhos fortes no site:** HSTS, política de conteúdo também no cabeçalho, isolamento de janela (COOP) e bloqueio de moldura | Site |
| 24 | **App sem backup da sessão:** o armazenamento do app não vai para backup na nuvem nem para outro aparelho | App Android |
| 25 | **Gravação do robô com duas provas:** além da chave, um token que o GitHub emite na hora só para os fluxos do repositório no ramo main; a chave vazada sozinha não grava nada | Worker e robô |
| 26 | **Nomes oficiais travados:** nenhum dado pode dar outro nome a um dos 20 clubes da Série A, mesmo com credenciais válidas | Worker |
| 27 | **Limites por rede:** IPv6 conta pela rede /64 e pedido sem IP não fica isento | Worker |
| 28 | **Comprovante do Google de uso único e recente:** nada de replay de um comprovante capturado | Worker |
| 29 | **Robô só busca https público:** nada de file://, rede interna ou metadados da nuvem, nem por redirecionamento; imagens e compressões gigantes recusadas | Robô |
| 30 | **API local só responde ao próprio nome:** contra DNS rebinding | API local |
| 31 | **Site de pé sem a API:** com a API esgotada, lenta ou fora do ar, o site segue pela cópia publicada | Site |

## Regras para funcionalidades novas

Toda mudança tem de manter os requisitos acima:

- Nada de script embutido no HTML nem de atributo de evento (`onclick=` etc.).
- Texto que vem de fora só entra na página pelos utilitários de segurança do site (`SEG`).
- Um domínio novo (dados, imagens, fontes) entra na política de conteúdo de forma consciente, um por vez.
- Uma rota nova da API valida cada parâmetro e responde erro genérico.
- Nenhuma chave, senha ou token no repositório.
- Os testes de `tests/seguranca/` passam antes de publicar.

## Responsabilidades do dono do repositório

Algumas proteções dependem da conta e não do código:

- Verificação em duas etapas ativa na conta do GitHub, na da Cloudflare e na conta Google do dono (ela abre a administração).
- Chave do robô (`ROBO_CHAVE`) longa e trocada se houver qualquer suspeita (no cofre do GitHub e no do Worker ao mesmo tempo).
- Alertas de dependência, varredura de segredos e bloqueio de envio de segredos ligados nas configurações do repositório.
- Revisão dos pedidos automáticos de atualização (Dependabot) antes de aceitar.
