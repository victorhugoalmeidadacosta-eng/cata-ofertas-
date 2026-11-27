// ===== Página de parcerias: números vindos do config.js =====
iniciarComum();
const pct = CONFIG.comissaoPercentual;
const exemplo = 1000;
document.getElementById("nComissao").textContent = pct + "%";
document.getElementById("nDias").textContent = CONFIG.diasValidadeIndicacao;
document.querySelectorAll(".txtComissao").forEach(e => { e.textContent = pct + "%"; });
document.querySelectorAll(".txtDias").forEach(e => { e.textContent = CONFIG.diasValidadeIndicacao; });
document.getElementById("exTotal").textContent = brl(exemplo);
document.getElementById("exComissao").textContent = brl(Math.round(exemplo * pct) / 100);
document.querySelectorAll(".link-parceira").forEach(a => {
  a.href = linkWhats(CONFIG.whatsapp, "Olá! Quero ser parceira da Cata Ofertas.\n\nNome:\nCidade:\nChave Pix:");
});
