// Cata Ofertas - back-end (Node 18+, sem dependências). Rodar: node server.js
// Guarda em data/db.json: clientes (usuários comuns), parceiras, pedidos de venda, interesses e o admin.
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const PORT = process.env.PORT || 3000, ROOT = __dirname, DIR = process.env.DATA_DIR || path.join(ROOT, "data"), DB_FILE = path.join(DIR, "db.json");
fs.mkdirSync(DIR, { recursive: true });

// ---------- banco em arquivo (gravação atômica) ----------
let db = { clientes: [], parceiras: [], solicitacoes: [], interesses: [], admin: null, sessoes: {} };
try { db = { ...db, ...JSON.parse(fs.readFileSync(DB_FILE, "utf8")) }; } catch {}
const salvar = () => { const t = DB_FILE + ".tmp"; fs.writeFileSync(t, JSON.stringify(db)); fs.renameSync(t, DB_FILE); };

// ---------- senhas e sessões ----------
const hash = (s, sal = crypto.randomBytes(16).toString("hex")) => sal + ":" + crypto.scryptSync(s, sal, 32).toString("hex");
const confere = (s, h) => { if (!h) return false; const [sal, k] = h.split(":"); return crypto.timingSafeEqual(Buffer.from(hash(s, sal).split(":")[1], "hex"), Buffer.from(k, "hex")); };
const ADMIN_USER = (process.env.ADMIN_USER || "victor").toLowerCase(), ADMIN_PASS = process.env.ADMIN_PASSWORD || "admin123";
if (!db.admin || db.admin.usuario !== ADMIN_USER || !confere(ADMIN_PASS, db.admin.senha)) { db.admin = { usuario: ADMIN_USER, senha: hash(ADMIN_PASS) }; salvar(); }
if (ADMIN_PASS === "admin123") console.log(`>>> Admin: ${ADMIN_USER} / admin123 (senha padrão: defina ADMIN_PASSWORD antes de publicar)`);
const abrirSessao = (res, tipo, id) => {
  const t = crypto.randomBytes(24).toString("hex");
  db.sessoes[t] = { tipo, id, exp: Date.now() + 7 * 864e5 }; salvar();
  const https = res.req.headers["x-forwarded-proto"] === "https";
  res.setHeader("Set-Cookie", `sid=${t}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${7 * 86400}${https ? "; Secure" : ""}`);
};
const sessao = req => {
  const t = (/(?:^|; )sid=([a-f0-9]+)/.exec(req.headers.cookie || "") || [])[1], s = db.sessoes[t];
  if (s && s.exp < Date.now()) { delete db.sessoes[t]; return null; }
  return s ? { ...s, token: t } : null;
};
const tentativas = {};
const bloqueado = ip => (tentativas[ip] = (tentativas[ip] || []).filter(x => Date.now() - x < 6e5)).length >= 10;

// ---------- regras ----------
const dig = s => String(s || "").replace(/\D/g, "");
const PERCENT = (() => { try { return Number(/comissaoPercentual:\s*([\d.]+)/.exec(fs.readFileSync(path.join(ROOT, "config.js"), "utf8"))[1]); } catch { return Number(process.env.COMISSAO || 5); } })();
const com = v => Math.round((v || 0) * PERCENT) / 100;
const semSenha = ({ senha, ...r }) => r;
const lista = t => t === "V" ? db.solicitacoes : db.interesses;

function criarPedido(tipo, b) {
  const l = lista(tipo);
  if (!String(b.nome || "").trim() || dig(b.whatsapp).length < 10) return [400, { erro: "Informe nome e WhatsApp válidos." }];
  const par = db.parceiras.find(p => p.codigo === String(b.parceira || "").toUpperCase());
  const valor = Number(b.valor) || 0;
  const campos = tipo === "V"
    ? { cidade: b.cidade, categoria: b.categoria, estado: b.estado, produto: b.produto, descricao: b.descricao }
    : { produtoId: b.produtoId, produto: b.produto, obs: b.obs };
  const r = { id: tipo + String(l.length + 1).padStart(4, "0"), criadoEm: new Date().toISOString(), status: tipo === "V" ? "recebido" : "novo", comissaoPaga: false,
    nome: String(b.nome).trim(), whatsapp: String(b.whatsapp), ...campos, valor, parceira: par ? par.codigo : null, comissao: par ? com(valor) : 0 };
  l.push(r); salvar(); return { registro: r };
}
const extrato = cod => {
  const itens = [...db.solicitacoes.map(x => ({ ...x, tipo: "Venda indicada" })), ...db.interesses.map(x => ({ ...x, tipo: "Compra indicada" }))]
    .filter(x => x.parceira === cod).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)).map(({ nome, whatsapp, ...x }) => x);
  return { itens, pendente: itens.filter(x => x.status === "vendido" && !x.comissaoPaga).reduce((s, x) => s + x.comissao, 0), paga: itens.filter(x => x.comissaoPaga).reduce((s, x) => s + x.comissao, 0) };
};

// ---------- rotas ----------
const R = {}, adm = fn => (b, q, res, ip, s) => (!s || s.tipo !== "admin") ? [401, { erro: "Acesso restrito." }] : fn(b, q);
R["POST /api/clientes"] = (b, q, res) => {
  const w = dig(b.whatsapp);
  if (w.length < 10) return [400, { erro: "Informe um WhatsApp válido, com DDD." }];
  if (!String(b.nome || "").trim() || String(b.senha || "").length < 6) return [400, { erro: "Informe o nome e uma senha de pelo menos 6 caracteres." }];
  if (db.clientes.some(c => c.whatsapp === w)) return [409, { erro: "Já existe uma conta com esse WhatsApp." }];
  const c = { nome: String(b.nome).trim(), whatsapp: w, senha: hash(String(b.senha)), criadoEm: new Date().toISOString() };
  db.clientes.push(c); abrirSessao(res, "cliente", w); return { cliente: semSenha(c) };
};
R["POST /api/clientes/entrar"] = (b, q, res, ip) => {
  if (bloqueado(ip)) return [429, { erro: "Muitas tentativas. Aguarde alguns minutos." }];
  const c = db.clientes.find(x => x.whatsapp === dig(b.whatsapp));
  if (!c || !confere(String(b.senha || ""), c.senha)) { tentativas[ip].push(Date.now()); return [401, { erro: "WhatsApp ou senha incorretos." }]; }
  abrirSessao(res, "cliente", c.whatsapp); return { cliente: semSenha(c) };
};
R["GET /api/eu"] = (b, q, res, ip, s) => { const c = s && s.tipo === "cliente" && db.clientes.find(x => x.whatsapp === s.id); return c ? { cliente: semSenha(c) } : {}; };
R["POST /api/sair"] = (b, q, res, ip, s) => { if (s) { delete db.sessoes[s.token]; salvar(); } res.setHeader("Set-Cookie", "sid=; Max-Age=0; Path=/"); return { ok: 1 }; };
R["GET /api/minha-conta"] = (b, q, res, ip, s) => {
  if (!s || s.tipo !== "cliente") return { solicitacoes: [], interesses: [] };
  const m = x => dig(x.whatsapp) === s.id;
  return { solicitacoes: db.solicitacoes.filter(m), interesses: db.interesses.filter(m) };
};
R["GET /api/parceira"] = (b, q) => { const p = db.parceiras.find(x => x.codigo === String(q.codigo || "").trim().toUpperCase()); return p ? { codigo: p.codigo, nome: p.nome, cidade: p.cidade } : {}; };
R["POST /api/parceiras"] = b => {
  if (!String(b.nome || "").trim()) return [400, { erro: "Informe o nome." }];
  const base = String(b.nome).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 5) || "PARC";
  let codigo; do codigo = base + Math.floor(100 + Math.random() * 900); while (db.parceiras.some(p => p.codigo === codigo));
  const p = { codigo, nome: b.nome.trim(), whatsapp: b.whatsapp, cidade: b.cidade, pix: b.pix, criadaEm: new Date().toISOString() };
  db.parceiras.push(p); salvar(); return { parceira: p };
};
R["GET /api/parceira/extrato"] = (b, q) => extrato(String(q.codigo || "").toUpperCase());
R["POST /api/solicitacoes"] = b => criarPedido("V", b);
R["POST /api/interesses"] = b => criarPedido("I", b);

R["POST /api/admin/entrar"] = (b, q, res, ip) => {
  if (bloqueado(ip)) return [429, { erro: "Muitas tentativas. Aguarde alguns minutos." }];
  const u = String(b.usuario || db.admin.usuario).trim().toLowerCase();
  if (u !== db.admin.usuario || !confere(String(b.senha || ""), db.admin.senha)) { tentativas[ip].push(Date.now()); return [401, { erro: "Senha incorreta." }]; }
  abrirSessao(res, "admin", "admin"); return { ok: 1 };
};
R["GET /api/admin/dados"] = adm(() => ({ solicitacoes: db.solicitacoes, interesses: db.interesses, parceiras: db.parceiras }));
R["POST /api/admin/salvar"] = adm(b => { // atualiza só status/valor/comissão de pedidos que já existem (nunca apaga nem cria)
  const l = lista(b.tipo === "V" ? "V" : "I");
  for (const n of Array.isArray(b.lista) ? b.lista : []) {
    const r = l.find(x => x.id === n.id); if (!r) continue;
    r.status = String(n.status); r.valor = Number(n.valor) || 0; r.comissao = r.parceira ? com(r.valor) : 0; r.comissaoPaga = r.status === "vendido" && !!n.comissaoPaga;
  }
  salvar(); return { ok: 1 };
});

// ---------- HTTP + arquivos estáticos ----------
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".mp4": "video/mp4" };
const PRIVADOS = ["server.js", "data" + path.sep, "package", "node_modules", ".git"];
// acha o arquivo ignorando maiúsculas/minúsculas e plural (images/ofertas = Images/Oferta)
function resolver(rel) {
  let atual = ROOT;
  for (const seg of rel.split("/").filter(Boolean)) {
    let nomes; try { nomes = fs.readdirSync(atual); } catch { return null; }
    const alvo = seg.toLowerCase(), sing = alvo.replace(/s$/, "");
    const n = nomes.find(x => x === seg) || nomes.find(x => x.toLowerCase() === alvo) || nomes.find(x => x.toLowerCase().replace(/s$/, "") === sing);
    if (!n) return null; atual = path.join(atual, n);
  }
  return atual;
}
http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  const ip = (process.env.TRUST_PROXY === "1" && String(req.headers["x-forwarded-for"] || "").split(",")[0].trim()) || req.socket.remoteAddress;
  res.setHeader("X-Content-Type-Options", "nosniff");
  const json = (c, o) => { res.writeHead(c, { "Content-Type": "application/json" }); res.end(JSON.stringify(o)); };
  if (u.pathname.startsWith("/api/")) {
    const h = R[req.method + " " + u.pathname]; if (!h) return json(404, { erro: "Rota não encontrada." });
    let corpo = ""; req.on("data", d => { corpo += d; if (corpo.length > 1e6) req.destroy(); });
    return req.on("end", () => {
      try {
        const r = h(corpo ? JSON.parse(corpo) : {}, Object.fromEntries(u.searchParams), res, ip, sessao(req));
        Array.isArray(r) && typeof r[0] === "number" ? json(r[0], r[1]) : json(200, r === undefined ? {} : r);
      } catch (e) { console.error(e); json(500, { erro: "Erro interno." }); }
    });
  }
  let rel = decodeURIComponent(u.pathname); if (rel === "/") rel = "/index.html";
  const arq = resolver(rel);
  if (!arq || !arq.startsWith(ROOT) || PRIVADOS.some(p => path.relative(ROOT, arq).toLowerCase().startsWith(p)) || !MIME[path.extname(arq).toLowerCase()] || !fs.statSync(arq).isFile())
    { res.writeHead(404); return res.end("Não encontrado"); }
  const tam = fs.statSync(arq).size, tipo = MIME[path.extname(arq).toLowerCase()], m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || "");
  if (m) { // suporte a Range (vídeo toca/avança no Safari e no celular)
    const ini = m[1] ? +m[1] : 0, fim = m[2] ? Math.min(+m[2], tam - 1) : tam - 1;
    res.writeHead(206, { "Content-Type": tipo, "Content-Range": `bytes ${ini}-${fim}/${tam}`, "Accept-Ranges": "bytes", "Content-Length": fim - ini + 1 });
    return fs.createReadStream(arq, { start: ini, end: fim }).pipe(res);
  }
  res.writeHead(200, { "Content-Type": tipo, "Content-Length": tam, "Accept-Ranges": "bytes" }); fs.createReadStream(arq).pipe(res);
}).listen(PORT, () => console.log(`Cata Ofertas no ar: http://localhost:${PORT}`));
