/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura c3801b825c · Entre Linhas */
/* ==========================================================================
   PLACAR — página "Privacidade e termos" (#/privacidade), no site e no app
   RASCUNHO A REVISAR POR ADVOGADO. O texto descreve o que o código faz hoje; ao mudar o que o site grava,
   envia ou consulta, este texto muda junto. A lista do que fica no aparelho é lida do próprio código (CHAVES).
   ========================================================================== */
(() => {
  "use strict";
  const esc = (x) => window.SEG.esc(x);

  // o que fica guardado no aparelho (localStorage / sessionStorage), com a chave de cada um
  const CHAVES = [
    ["Tema claro ou escuro", "placar:theme"],
    ["Clubes favoritos", "placar:favs"],
    ["Votos e palpites do simulador da tabela e das copas", "placar:votes, placar:simulador, placar:copa-sim-*"],
    ["Escalações montadas por você (elenco, Bora pro jogo, Janela de transferências)", "placar:xi2:*, placar:bora, placar:janela-*"],
    ['Últimas 10 buscas e quando cada item foi contado no "Em alta"', "placar:busca-hist, placar:busca-enviada"],
    ["Pausa da faixa de notícias", "tk-pausa"],
    ["Tema da competição no Bora pro jogo", "placar:tema-bora (apagado ao fechar)"],
    ["Clube do coração (também na conta, se você entrar)", "placar:coracao"],
    ["Conversa com o assistente do clube (memória curta, apagada ao fechar a aba)", "placar:tecnico-mem:* (sessionStorage)"],
    ["Se a pergunta do clube do coração já foi feita e se a resposta em voz alta está ligada", "cazestats:coracao-perguntado, cazestats:tc-voz"],
  ];
  // endereços de terceiros que o aparelho pode contatar, e por quê
  const TERCEIROS = [
    [
      "ESPN (site.api.espn.com, site.web.api.espn.com, a.espncdn.com)",
      "placar, tabela e agenda ao vivo; imagens de times de fora da Série A",
    ],
    ["Wikimedia Commons e Flickr", "só se você tocar no crédito de uma foto (as fotos livres são cópias guardadas no próprio projeto)"],
    ["Cloudflare Pages (entrelinhasfc.pages.dev)", "hospedagem do site e dos arquivos de dados"],
    ["Cloudflare Workers e D1", 'placar ao vivo, contagem do "Em alta", conta, alertas, agenda, bolão, consultas do assistente e mesa de empréstimos da janela'],
    ["Google (accounts.google.com)", "só ao tocar em Entrar com Google"],
    ["Transfermarkt e ogol (img.a.transfermarkt.technology, www.ogol.com.br)", "escudos de clubes e fotos de jogadores e técnicos"],
    ["Serviço de voz do navegador (Google no Chrome e no Edge, Apple no Safari)", "só ao usar o microfone do assistente: o navegador transcreve o áudio e o site recebe apenas o texto"],
  ];

  function page() {
    const li = (xs) => xs.map(([a, b]) => `<li><b>${esc(a)}</b><small>${esc(b)}</small></li>`).join("");
    return `<div class="page-head"><div><div class="eyebrow">Privacidade e termos</div><h1>Privacidade e termos de uso</h1>
        <p class="priv-aviso" role="note"><b>Rascunho a revisar por advogado.</b> Este texto ainda não foi revisado juridicamente e pode mudar.</p></div></div>
      <div class="priv">
        <section class="card"><div class="card-h">Resumo</div><div class="card-b">
          <p>Entre Linhas não exige cadastro, não usa cookies e não usa ferramenta de análise de terceiros: conta só, de forma anônima, quais páginas e funções são mais usadas. Suas preferências ficam no seu aparelho.
          Sem conta, o que é enviado são essas contagens anônimas e a do que foi buscado. A conta (Entrar com Google), os alertas e o bolão são opcionais e estão explicados abaixo.</p></div></section>
        <section class="card"><div class="card-h">O que fica no seu aparelho</div><div class="card-b">
          <p>Guardado só no navegador ou no app, no seu aparelho. Não sai dele e você pode apagar limpando os dados do site ou do app.</p>
          <ul class="priv-lista">${li(CHAVES)}</ul></div></section>
        <section class="card"><div class="card-h">O que é enviado</div><div class="card-b">
          <p><b>Contagem do "Em alta".</b> Ao abrir um clube ou jogador pela busca, o aparelho envia o tipo e o código do item (por exemplo, "clube: cruzeiro"),
          no máximo uma vez a cada 6 horas por item. Não vai nome, e-mail, localização nem identificador do aparelho. Só acontece quando o serviço do "Em alta" está configurado.</p>
          <p><b>Conta (opcional).</b> Ao entrar com Google, o servidor guarda só um código da conta (um resumo cifrado do identificador do Google), sem nome, e-mail ou foto,
          e o que você salvou no site (favoritos, escalações, janela, palpites de 1 x 2) para aparecer nos seus outros aparelhos.</p>
          <p><b>Bolão (opcional, com conta).</b> Ficam guardados seus palpites de placar, o apelido que você escolher e as ligas em que você está.
          O apelido, os pontos e a posição aparecem no ranking para qualquer pessoa; os palpites de cada jogo não são mostrados aos outros.</p>
          <p><b>Voz da torcida (opcional).</b> Ao votar em quem vence ou no Craque do jogo, o servidor guarda o voto com um código aleatório
          do aparelho (resumido, não dá para voltar ao original) e um resumo da conexão com o jogo, só para limitar fraude. O endereço IP não é guardado.</p>
          <p><b>Mercado da torcida (opcional).</b> Ao compartilhar ou baixar o elenco que você montou na Janela, o servidor guarda o clube, o modo, a formação
          e quais jogadores chegaram e saíram, com um código aleatório do aparelho (resumido, não dá para voltar ao original), para cada aparelho contar uma vez por clube.
          Não vai nome, conta nem e-mail, e o endereço IP não é guardado no banco. Para limitar fraude, um resumo da conexão fica até 24 horas no cache da Cloudflare. Cada elenco é apagado depois de 120 dias.</p>
          <p><b>Visitas.</b> A cada página aberta, o site conta só o tipo da página e o dia (por exemplo, "jogo" ou "clube: Cruzeiro"),
          para saber o que é mais usado. Não vai cookie, IP guardado, identificador do aparelho nem nada que diga quem visitou.</p>
          <p><b>Alertas (opcionais).</b> Ao ativar avisos de um clube, o servidor guarda o endereço de notificação do navegador, os clubes e os tipos de aviso escolhidos.
          Desligar os avisos apaga a inscrição.</p>
          <p><b>Apagar tudo.</b> No menu da conta, "Apagar minha conta" remove do servidor a conta, o que ela salvou, os palpites, o apelido e a participação nas ligas.</p></div></section>
        <section class="card"><div class="card-h">Serviços de terceiros</div><div class="card-b">
          <p>Para mostrar dados e imagens, o seu aparelho se conecta a estes serviços. Como em qualquer acesso à internet, eles recebem o endereço IP da conexão e seguem as próprias políticas de privacidade.</p>
          <ul class="priv-lista">${li(TERCEIROS)}</ul>
          <p>Links de notícias abrem o site do veículo, fora do Entre Linhas.</p></div></section>
        <section class="card"><div class="card-h">Assistente do clube, microfone e PDF</div><div class="card-b">
          <p>O assistente do clube do coração responde <b>no seu próprio aparelho</b>, por regras, com os dados do site. Só quando a pergunta é sobre outra temporada ou um assunto mais amplo (a história do clube, por exemplo), ele consulta a API do próprio Entre Linhas, que busca a resposta na ESPN ou na Wikipédia: vão apenas o clube, o ano e o texto da pergunta, sem nada da sua conta. Nenhuma pergunta vai para inteligência artificial de terceiros. A memória da conversa fica só na aba aberta e some ao fechá-la.</p>
          <p>Na janela de transferências, a <b>mesa de empréstimos</b> manda para a API do Entre Linhas só o clube, o jogador e os valores da proposta (taxa, porcentagem do salário, prazo e quanto você ainda pode gastar no jogo). A API responde e não guarda nada: o acordo fica salvo na sua janela, neste aparelho (e na sua conta, se você entrou).</p>
          <p><b>Microfone (opcional).</b> Só é usado quando você toca no botão do microfone e o navegador pede a sua permissão. A transcrição da fala é feita pelo serviço de voz do navegador; o Entre Linhas recebe apenas o texto e não grava áudio.</p>
          <p><b>PDF.</b> O relatório da última escalação é montado no seu aparelho, com dados públicos das súmulas, e não sai dele.</p>
        </div></section>
        <section class="card"><div class="card-h">Seus direitos e como exercer (LGPD, art. 18)</div><div class="card-b">
          <p><b>Bases legais (art. 7º).</b> Conta, bolão, alertas e clube do coração: o seu consentimento, dado ao ativar cada recurso e retirado quando você quiser. Contagens anônimas de visitas e do "Em alta" e o limite contra abuso: legítimo interesse, sem dado que identifique a pessoa.</p>
          <p><b>Acesso e portabilidade.</b> No menu da conta, "Baixar uma cópia dos meus dados" gera um arquivo com tudo o que a conta guarda no servidor e neste aparelho. <b>Correção:</b> mude o que quiser no próprio site; a conta sincroniza. <b>Exclusão:</b> "Apagar minha conta" remove do servidor a conta e tudo o que ela salvou.</p>
          <p><b>Por quanto tempo.</b> Os dados da conta ficam enquanto a conta existir. Bloqueios automáticos contra abuso duram 24 horas. Contagens anônimas são agregadas por dia. Os registros técnicos de erro guardam só a mensagem do erro, sem identificar quem visitou.</p>
          <p><b>Onde.</b> O site e o banco ficam na Cloudflare, que pode processar dados fora do Brasil, com as garantias contratuais da empresa (art. 33). Operadores: Cloudflare (hospedagem e banco), GitHub (código e robô de dados) e Google (login, quando você escolhe usar).</p>
          <p><b>Incidentes.</b> Se houver um incidente de segurança com dados pessoais, as pessoas afetadas e a ANPD serão avisadas, como manda o art. 48 da LGPD. Quem achar uma falha pode avisar pelo contato em <a href="/.well-known/security.txt">security.txt</a>.</p>
          <p><b>Menores de idade.</b> O site não pede dados de idade e não é voltado a crianças; menores devem usar a conta com o acompanhamento dos responsáveis.</p>
        </div></section>
        <section class="card"><div class="card-h">Termos de uso</div><div class="card-b">
          <p>O conteúdo é informativo. Placares, tabelas, elencos e notícias vêm de fontes públicas e podem ter atraso ou erro; confira na fonte oficial antes de tomar qualquer decisão.</p>
          <p>Valores de mercado e salários individuais são estimativas do Entre Linhas, mostradas em faixas, e não números oficiais. As notas dos jogadores seguem critérios próprios.</p>
          <p><b>Gratuito.</b> O Entre Linhas não cobra nada, não vende assinatura, não tem compras dentro do site nem publicidade paga, e não publica depoimentos de usuários. O bolão é só por diversão: não envolve dinheiro nem prêmios.</p>
          <p><b>Inteligência artificial.</b> O assistente do clube e o "Pergunte ao Entre Linhas" funcionam por regras, sem IA generativa. O código do site foi escrito com ajuda de ferramentas de IA, revisado e testado pelo autor.</p>
          <p>Nomes e marcas de clubes e competições pertencem aos seus donos. Os escudos oficiais mostrados vêm de fontes públicas (ESPN, Wikimedia Commons, ogol, Transfermarkt), com finalidade informativa; quando não há escudo, o site desenha um com as cores do clube. Fotos livres aparecem com autor e licença, e fontes e imagens do projeto têm licença conferida (veja <a href="#/creditos">Fontes e créditos</a>).</p>
          <p>Código, design e marca do Entre Linhas são protegidos (veja os direitos no rodapé).</p>
        </div></section>
        <section class="card"><div class="card-h">Responsável e contato</div><div class="card-b">
          <p>Responsável pelo site e pelo tratamento dos dados: Alan Evangelista de Souza Martins (pessoa física, projeto independente, sem fins comerciais). Dúvidas, pedidos sobre privacidade e avisos de falhas de segurança: <a href="https://github.com/AlanSouzaDev7" target="_blank" rel="noopener noreferrer">página do autor no GitHub ↗</a>.</p>
        </div></section>
      `;
  }
  window.PRIVACIDADE = Object.freeze({ page, CHAVES, TERCEIROS });
})();
