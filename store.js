// Camada de dados: guarda tudo no servidor (server.js, pasta data/). Mesmas funções de antes.
// Usa requisições síncronas para o resto do site continuar funcionando sem alterações.
function api(metodo, url, corpo) {
  const x = new XMLHttpRequest();
  x.open(metodo, url, false);
  x.setRequestHeader("Content-Type", "application/json");
  try { x.send(corpo ? JSON.stringify(corpo) : null); } catch { return { erro: "Sem conexão com o servidor." }; }
  let r = {};
  try { r = JSON.parse(x.responseText); } catch {}
  if (x.status >= 400 && !r.erro) r.erro = "Falha na comunicação com o servidor.";
  return r;
}
let _admin = null, _adminEm = 0;
const Store = {
  ler(chave, padrao) {
    try { const v = localStorage.getItem(chave); return v ? JSON.parse(v) : padrao; }
    catch { return padrao; }
  },
  gravar(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); } catch {}
  },

  // ---- Admin (só funciona com o admin logado no servidor) ----
  async entrarAdmin(senha) { return api("POST", "/api/admin/entrar", { senha }); },
  adminLogado() { return !api("GET", "/api/admin/dados").erro; },
  _dadosAdmin() {
    if (!_admin || Date.now() - _adminEm > 800) { const r = api("GET", "/api/admin/dados"); _admin = r.erro ? { solicitacoes: [], interesses: [], parceiras: [] } : r; _adminEm = Date.now(); }
    return _admin;
  },

  // ---- Parceiras ----
  parceiras() { return this._dadosAdmin().parceiras; },
  criarParceira(dados) {
    const r = api("POST", "/api/parceiras", dados);
    if (r.erro) { alert(r.erro); throw new Error(r.erro); }
    return r.parceira;
  },
  buscarParceira(codigo) {
    codigo = (codigo || "").trim();
    if (!codigo) return undefined;
    const r = api("GET", "/api/parceira?codigo=" + encodeURIComponent(codigo));
    return r.codigo ? r : undefined;
  },

  // ---- Indicação (guardada por alguns dias) ----
  guardarIndicacao(codigo) {
    if (!this.buscarParceira(codigo)) return;
    const expira = Date.now() + CONFIG.diasValidadeIndicacao * 86400000;
    this.gravar("indicacao", { codigo: codigo.toUpperCase(), expira });
  },
  indicacaoAtual() {
    const i = this.ler("indicacao", null);
    if (!i || i.expira < Date.now()) return null;
    return i.codigo;
  },
  calcularComissao(valor) { return Math.round((valor || 0) * CONFIG.comissaoPercentual) / 100; },

  // ---- Solicitações de venda e interesses de compra ----
  _criar(url, dados) {
    const r = api("POST", url, dados);
    if (r.erro) { alert(r.erro); throw new Error(r.erro); }
    return r.registro;
  },
  solicitacoes() { return this._dadosAdmin().solicitacoes; },
  interesses() { return this._dadosAdmin().interesses; },
  criarSolicitacao(dados) { return this._criar("/api/solicitacoes", dados); },
  criarInteresse(dados) { return this._criar("/api/interesses", dados); },

  // ---- Utilidades usadas pelo admin ----
  buscarRegistro(id) {
    const tipo = id[0] === "V" ? "V" : "I";
    const lista = (tipo === "V" ? this.solicitacoes() : this.interesses()).map(x => ({ ...x }));
    return { lista, item: lista.find(x => x.id === id), salvar: l => { const r = api("POST", "/api/admin/salvar", { tipo, lista: l }); _admin = null; if (r.erro) alert(r.erro); } };
  },
  comissoesDaParceira(codigo) {
    const r = api("GET", "/api/parceira/extrato?codigo=" + encodeURIComponent(codigo));
    return r.itens ? r : { itens: [], pendente: 0, paga: 0 };
  },

  // ---- Clientes (usuário comum): cadastro, login e conta guardados no servidor ----
  soDigitos(s) { return (s || "").replace(/\D/g, ""); },
  async criarCliente({ nome, whatsapp, senha }) { return api("POST", "/api/clientes", { nome, whatsapp, senha }); },
  async entrarCliente(whatsapp, senha) { return api("POST", "/api/clientes/entrar", { whatsapp, senha }); },
  clienteAtual() { return api("GET", "/api/eu").cliente || null; },
  sairCliente() { api("POST", "/api/sair"); },
  solicitacoesDoCliente() { return api("GET", "/api/minha-conta").solicitacoes || []; },
  interessesDoCliente() { return api("GET", "/api/minha-conta").interesses || []; }
};

const brl = v => (v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = iso => new Date(iso).toLocaleDateString("pt-BR");
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
