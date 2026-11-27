// ===== Quero vender: o pedido vai por WhatsApp =====
(function () {
  const params = new URLSearchParams(location.search);
  if (params.get("ref")) guardarIndicacao(params.get("ref"));
  iniciarComum();

  const form = document.getElementById("formVender");
  form.categoria.innerHTML = '<option value="">Selecione...</option>' + CATEGORIAS_VENDA.map(c => `<option>${esc(c)}</option>`).join("");
  form.estado.innerHTML = '<option value="">Selecione...</option>' + ESTADOS_PRODUTO.map(c => `<option>${esc(c)}</option>`).join("");
  const ind = indicacaoAtual();
  if (ind) form.parceira.value = ind.codigo;

  form.addEventListener("submit", e => {
    e.preventDefault();
    const erro = document.getElementById("erroVender");
    erro.textContent = "";
    const f = Object.fromEntries(new FormData(form));
    if (soDigitos(f.whatsapp).length < 10) { erro.textContent = "Informe um WhatsApp válido, com DDD."; return; }
    registrarNoServidor("/api/solicitacoes", { nome: f.nome.trim(), whatsapp: f.whatsapp.trim(), cidade: f.cidade.trim(), categoria: f.categoria, estado: f.estado, produto: f.produto, valor: Number(String(f.preco || "").replace(/\./g, "").replace(",", ".")) || 0, descricao: f.descricao.trim(), parceira: f.parceira.trim() });
    const msg = `Olá! Quero vender um produto pela Cata Ofertas:\n\n• Produto: ${f.produto}\n• Categoria: ${f.categoria}\n• Estado: ${f.estado}\n• Cidade: ${f.cidade}` +
      (f.preco ? `\n• Preço desejado: R$ ${f.preco}` : "") + (f.descricao.trim() ? `\n• Descrição: ${f.descricao.trim()}` : "") +
      `\n\nNome: ${f.nome}\nWhatsApp: ${f.whatsapp}` + (f.parceira.trim() ? `\nCódigo da parceira: ${f.parceira.trim()}` : "");
    document.getElementById("btnWhats").href = linkWhats(CONFIG.whatsapp, msg);
    form.classList.add("oculto");
    document.getElementById("sucesso").classList.remove("oculto");
    document.getElementById("sucesso").scrollIntoView({ behavior: "smooth", block: "center" });
  });
})();
