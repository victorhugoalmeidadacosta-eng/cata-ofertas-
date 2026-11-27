// Utilidades usadas pelas páginas (versão sem servidor).
const brl = v => (Number(v) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const soDigitos = s => String(s || "").replace(/\D/g, "");
const linkWhats = (numero, texto) => `https://wa.me/${soDigitos(numero)}${texto ? "?text=" + encodeURIComponent(texto) : ""}`;

// Indicação de parceira: vem do link (?ref=CODIGO) e fica guardada alguns dias neste navegador.
function lerLocal(chave) { try { return JSON.parse(localStorage.getItem(chave)); } catch { return null; } }
function gravarLocal(chave, valor) { try { localStorage.setItem(chave, JSON.stringify(valor)); } catch { /* ignora */ } }
function guardarIndicacao(codigo) {
  const c = String(codigo || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 20);
  if (c) gravarLocal("indicacao", { codigo: c, expira: Date.now() + CONFIG.diasValidadeIndicacao * 86400000 });
}
function indicacaoAtual() {
  const i = lerLocal("indicacao");
  return i && i.expira > Date.now() ? i : null;
}

function iniciarComum() {
  const ano = document.getElementById("ano");
  if (ano) ano.textContent = new Date().getFullYear();
  document.querySelectorAll(".link-whats").forEach(a => {
    a.href = linkWhats(CONFIG.whatsapp, "Olá! Vim pelo site da Cata Ofertas.");
  });
}

// Guarda o pedido no servidor (server.js). Se o servidor não estiver no ar, ignora e o WhatsApp segue normal.
function registrarNoServidor(url, dados) {
  try { fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(dados), keepalive: true }).catch(() => {}); } catch { /* ignora */ }
}
