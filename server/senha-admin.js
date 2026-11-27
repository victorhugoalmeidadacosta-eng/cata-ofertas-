// Troca a senha do admin:  npm run senha-admin
// (ou: node server/senha-admin.js "NovaSenhaAqui")
const readline = require("node:readline");
const { abrir } = require("./db");
const auth = require("./auth");

function perguntar(texto) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => rl.question(texto, r => { rl.close(); resolve(r); }));
}

(async () => {
  const db = abrir();
  const senha = process.argv[2] || await perguntar("Digite a nova senha do admin (mínimo 8 caracteres): ");
  if (!senha || senha.length < 8) { console.error("Senha muito curta. Use pelo menos 8 caracteres."); process.exit(1); }
  db.prepare("INSERT INTO config (chave, valor) VALUES ('admin_hash', ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor").run(auth.gerarHash(senha));
  db.prepare("DELETE FROM sessoes WHERE tipo = 'admin'").run();
  console.log("Senha do admin atualizada. Quem estava logado como admin foi desconectado.");
  db.close();
})();
