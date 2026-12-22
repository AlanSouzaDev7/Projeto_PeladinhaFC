/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 15dc79faad · Entre Linhas */
/* PLACAR — configuração do placar ao vivo.
   aoVivo: endereço do Worker da API-Football (passo a passo em worker/README.md),
           por exemplo "https://placar-ao-vivo.SEU-USUARIO.workers.dev".
           Vazio: placar e minuto a minuto vêm só da ESPN.
   intervalo: de quantos em quantos segundos o site consulta o Worker durante os jogos
              (use o mesmo INTERVALO_SEGUNDOS do worker/wrangler.toml). */
window.PLACAR_CONFIG = {
  /* api: Worker da Cloudflare do Entre Linhas (worker/): repasse da ESPN com cache de borda, "Em alta", banco D1
     e registro de erros (js/rede.js). Vazio: o site consulta tudo direto. */
  api: "https://cazestats-api.alanmartinsdesouza07.workers.dev",
  aoVivo: "",
  /* googleClientId: ID do cliente OAuth do Google ("Entrar com Google", js/conta.js). É público (vai no site). Vazio: sem login. */
  googleClientId: "545408326652-m42ttef21gt1oroe8ooaff7p2uv5uoc3.apps.googleusercontent.com",
  intervalo: 15,
  /* ligas: ids de js/ligas.js das ligas de fora já aprovadas pelo dono (ex.: ["premier-league", "championship"]). Vazio: só o
     Brasil aparece nos menus. */
  ligas: ["premier-league", "championship", "laliga", "laliga-2", "serie-a-italia", "serie-b-italia", "bundesliga", "bundesliga-2", "ligue-1", "ligue-2", "liga-portugal", "saudi-pro-league", "mls", "usl-championship", "liga-argentina", "primera-nacional"],
  /* hinos: reservado. O alerta de gol é silencioso desde 24/11/2026 (o som do gol saiu do site); se um dia voltar,
     aqui entram os ids dos clubes com o instrumental do hino LICENCIADO em media/hinos/<id>.mp3. */
  hinos: [],
  /* escudosOficiais: true = imagem oficial (Wikimedia/ESPN); false = escudo desenhado pelo site (cores + sigla).
     Os escudos são marcas registradas dos clubes (risco J3 em docs/RISCOS-APRESENTACAO.md): ligado enquanto o site é do
     dono; antes de apresentar a uma empresa, avaliar desligar. */
  escudosOficiais: true,
  /* coracaoNaConta: true depois de publicar o Worker com a chave "placar:coracao" (worker/conta.mjs); antes, o clube do
     coração fica só no aparelho. */
  coracaoNaConta: true,
  /* marca: nome exibido no site e no app Android */
  marca: "Entre Linhas",
};
