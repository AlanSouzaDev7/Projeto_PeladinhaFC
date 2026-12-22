/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura eec25924e7 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — movimento adaptado ao aparelho (carregado no <head>, antes de tudo que anima)
   html.motion-leve: aparelho fraco ou economia de dados. As animações continuam, só mais simples (sem transição de
   página com foto da tela, cenas do topo em resolução 1x, sem o brilho que segue o mouse). Três jeitos de ligar:
     1) antes de abrir: pouca memória (≤ 2 GB), Android com 4 núcleos ou menos, ou "economizar dados" ligado;
     2) depois de abrir: nos primeiros 6 s, se mais de 1 em cada 5 quadros passar de 50 ms (o olho vê como tranco);
        e, depois disso, a cada janela de 8 s com a aba visível: se o aparelho engasgar de forma contínua mais tarde
        (muitas abas, jogo ao vivo atualizando, carga alta), o modo leve liga no meio da visita também;
     3) quem tem "reduzir movimento" no sistema já fica sem animação (regras prefers-reduced-motion nos CSS).
   A escolha vale para a visita; "?movimento=cheio" na URL desliga o modo leve (para comparar).
   ========================================================================== */
(() => {
  "use strict";
  const html = document.documentElement, nav = navigator;
  if (/[?&]movimento=cheio/.test(location.search)) return;
  const fraco = (nav.deviceMemory && nav.deviceMemory <= 2)
    || (nav.hardwareConcurrency && nav.hardwareConcurrency <= 4 && /Android/i.test(nav.userAgent))
    || (nav.connection && nav.connection.saveData);
  if (fraco) { html.classList.add("motion-leve"); return; }
  // medição real: quadros lentos logo depois de abrir
  if (!window.requestAnimationFrame) return;
  let n = 0, lentos = 0, ult = 0, inicio = 0, janela = 6000;
  const liga = () => { html.classList.add("motion-leve"); window.dispatchEvent(new Event("motion:leve")); };
  const passo = (t) => {
    if (!inicio) inicio = t;
    // aba escondida ou volta dela: o intervalo não é tranco, recomeça a contagem
    if (document.hidden || (ult && t - ult > 1000)) { ult = 0; n = 0; lentos = 0; inicio = t; }
    else if (ult) { n++; if (t - ult > 50) lentos++; }
    ult = t;
    if (t - inicio >= janela) {
      if (n > 30 && lentos / n > 0.2) return liga();
      // vigia leve: depois da primeira janela, mede 8 s a cada 20 s (quase nenhum custo quando está tudo bem)
      n = 0; lentos = 0; janela = 8000; ult = 0; inicio = 0;
      return setTimeout(() => requestAnimationFrame(passo), 12000);
    }
    requestAnimationFrame(passo);
  };
  // começa depois do carregamento: o primeiro desenho é pesado em qualquer aparelho e não diz nada
  addEventListener("load", () => setTimeout(() => requestAnimationFrame(passo), 1500), { once: true });
})();
