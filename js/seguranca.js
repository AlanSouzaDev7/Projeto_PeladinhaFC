/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Autor: Alan Evangelista De Souza Martins (A.E.S.M). Todos os direitos reservados. Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 9a9a9cca1b · Entre Linhas */
/* ==========================================================================
   PLACAR — camada de segurança do navegador
   Carregado no <head>, antes de qualquer outro script. Vale para tudo o que
   existe hoje e para o que for criado depois:
     - todo dado que chega de fora (fetch, JSON, arquivos de dados, armazenamento
       local) é lido por SEG.json / SEG.le, que limpam antes de entregar, e é
       escapado (SEG.esc, SEG.url) na hora de virar HTML;
     - links só abrem endereços web; páginas novas abrem isoladas desta;
     - o site não funciona dentro de moldura (iframe) de outro endereço.
   ========================================================================== */
(() => {
  "use strict";

  /* ---------- tema antes de desenhar a página (antes era um script embutido no HTML) ---------- */
  try {
    const t = JSON.parse(localStorage.getItem("placar:theme"));
    document.documentElement.dataset.theme = t === "light" || t === "dark" ? t : "dark"; // identidade: escuro por padrão (Noite de Estádio)
  } catch (e) { /* armazenamento indisponível */ }

  /* ---------- não abrir dentro de moldura de outro site ---------- */
  if (window.top !== window.self) {
    let mesmo = false;
    try { mesmo = window.top.location.origin === window.location.origin; } catch (e) { mesmo = false; }
    if (!mesmo) {
      document.documentElement.style.display = "none";
      try { window.top.location.replace(window.location.href); } catch (e) { /* o navegador bloqueou: a página continua escondida */ }
    }
  }

  /* ---------- limpeza de texto e de endereços ---------- */
  // caracteres de controle e de inversão de direção do texto (usados para disfarçar conteúdo)
  const CONTROLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁠-⁤⁦-⁩﻿]/g;
  const PERIGOSO = /^[\s\u0000-\u001F]*(javascript|vbscript|data|file|blob|filesystem)\s*:/i;
  const CHAVES_URL = /^(link|url|href|src|foto|photo|image|imagem|logo|idolPhoto|headshot)$/i;
  const PROIBIDAS = new Set(["__proto__", "constructor", "prototype"]);
  const LIMITE = 20000; // texto maior que isso não é dado de futebol

  const texto = (s) => {
    let v = String(s);
    if (v.length > LIMITE) v = v.slice(0, LIMITE);
    return v.replace(CONTROLE, "").replace(/</g, "‹").replace(/>/g, "›").replace(/"/g, "”").replace(/`/g, "´");
  };
  // só endereços web (https/http) ou caminhos do próprio site
  function url(u) {
    if (u == null) return "#";
    // o navegador ignora tabulação e quebra de linha no meio do endereço ("java	script:"): saem antes da conferência
    const v = String(u).replace(CONTROLE, "").replace(/[\t\n\r]/g, "").trim();
    if (!v || PERIGOSO.test(v) || /^[\\/]{2}/.test(v)) return "#";
    // caminho do próprio site (sem esquema)
    if (!/^[a-z][\w+.-]*:/i.test(v)) return v.replace(/["<>`\\]/g, "");
    try {
      const x = new URL(v, location.href);
      if (x.protocol !== "https:" && x.protocol !== "http:") return "#";
      if (x.username || x.password) return "#";
      return x.href.replace(/["<>`]/g, (c) => encodeURIComponent(c));
    } catch (e) { return "#"; }
  }
  // HTML: para quem montar marcação com dado de fora
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"'`]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "`": "&#96;" })[c]);

  // percorre o dado inteiro (objetos e listas), limpando cada texto no lugar
  function limpa(d, prof = 0) {
    if (typeof d === "string") return texto(d);
    if (!d || typeof d !== "object" || prof > 40) return d;
    if (Array.isArray(d)) {
      for (let i = 0; i < d.length; i++) d[i] = limpa(d[i], prof + 1);
      return d;
    }
    for (const k of Object.keys(d)) {
      if (PROIBIDAS.has(k)) { delete d[k]; continue; }
      const v = d[k];
      const limpo = typeof v === "string" && CHAVES_URL.test(k) ? url(v) : limpa(v, prof + 1);
      // a chave também pode virar texto na tela (ex.: nome do adversário)
      const k2 = texto(k);
      if (k2 !== k) { delete d[k]; if (!PROIBIDAS.has(k2)) d[k2] = limpo; } else d[k] = limpo;
    }
    return d;
  }

  /* ---------- leitura de dado de fora: sempre por aqui ----------
     O site NÃO troca mais JSON.parse nem Response.json do navegador (a troca alterava também o que não era dado de fora,
     como as respostas da parte nativa do app, e passava a ideia de que não era preciso escapar na hora de montar o HTML).
     A regra agora são duas, e valem juntas:
       1) todo dado que chega de fora (fetch, arquivo de dados, armazenamento local) é lido por SEG.json ou SEG.le;
       2) todo dado que entra em HTML passa por SEG.esc (texto e atributo) e SEG.url (endereço) no ponto de uso. */
  const json = (resposta) => resposta.json().then(limpa); // no lugar de resposta.json()
  const le = (txt) => limpa(JSON.parse(txt)); // no lugar de JSON.parse(texto de fora)

  /* ---------- links: só endereços web; as páginas de fora abrem isoladas ---------- */
  const guarda = (e) => {
    const a = e.target && e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    const h = a.getAttribute("href");
    if (PERIGOSO.test((h || "").replace(/[\t\n\r]/g, ""))) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (a.target === "_blank" || /^https?:/i.test(h)) {
      const rel = new Set((a.rel || "").split(/\s+/).filter(Boolean));
      rel.add("noopener"); rel.add("noreferrer");
      a.rel = [...rel].join(" ");
    }
  };
  ["click", "auxclick", "keydown"].forEach((t) => document.addEventListener(t, guarda, true));

  // avisos de política de segurança (CSP): ficam no console para quem estiver testando
  document.addEventListener("securitypolicyviolation", (e) => {
    try { console.warn("[PLACAR] bloqueado pela política de segurança:", e.violatedDirective, e.blockedURI || ""); } catch (x) { /* sem console */ }
  });

  // marca d'água de autoria em tempo de execução (não pode ser trocada por outro script da página)
  // assinatura do autor dentro do próprio programa (resiste a quem apaga os comentários): nome, iniciais e usuário
  const AUTORIA = Object.freeze({ autor: "Alan Evangelista de Souza Martins", nomeCompleto: "Alan Evangelista De Souza Martins", iniciais: "A.E.S.M", usuario: "AlanSouzaDev7", ano: 2026, marcas: ["Entre Linhas"] });
  // travado: outro script da página não consegue trocar o SEG nem as funções dele
  Object.defineProperty(window, "SEG", { value: Object.freeze({ esc, url, texto, limpa, json, le, AUTORIA }), writable: false, configurable: false, enumerable: true });
})();
