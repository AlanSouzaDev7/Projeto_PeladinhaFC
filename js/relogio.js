/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 9c4803b816 · Entre Linhas */
/* PLACAR — relógio do placar ao vivo. Roda num Worker porque, com a aba em segundo plano, o navegador espaça os
   timers da página para 1 vez por minuto; os de um Worker continuam no ritmo pedido. Só devolve o número recebido. */
onmessage = (e) => { const { id, ms } = e.data || {}; setTimeout(() => postMessage(id), Math.max(0, Math.min(+ms || 0, 120000))); };
