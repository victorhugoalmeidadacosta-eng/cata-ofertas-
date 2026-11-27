# Cata Ofertas — site + back-end

Site de vendas por encomenda: o cliente cadastra o produto **com fotos**; a equipe (admin) autoriza cada pedido, acompanha o andamento, conversa com o cliente, anuncia no site e controla as comissões das parceiras.

## Rodar no computador
1. Instale o **Node.js 22.13 ou mais novo** (https://nodejs.org).
2. Na pasta do projeto: `npm start` (no Windows, também dá para clicar em `iniciar.bat`).
3. Abra http://localhost:3000 (site) e http://localhost:3000/admin.html (painel).

O Live Server não serve: o site precisa do servidor Node (banco, login e fotos).

## Administradores
- Primeiro acesso: usuário **victor**, senha **admin123** (ou a senha definida em `ADMIN_SENHA`). **Troque antes de divulgar.**
- Painel → aba **Administradores**: adicionar novos admins (usuário + senha de 8+ caracteres), remover admins e **trocar a própria senha**. Um admin não consegue remover a si mesmo.
- Esqueceu a senha? `npm run senha-admin` (ou `node server/senha-admin.js usuario "NovaSenha"`), rodando no servidor.

## Como funciona
- **Cliente:** cria conta → *Quero vender* (dados + até 8 fotos) ou *Tenho interesse* num produto → acompanha tudo em *Minha conta* e lê as mensagens da equipe.
- **Autorização:** todo pedido chega como **⏳ aguardando autorização** (contador no painel e no título da aba). Enquanto pendente, o andamento fica travado, não dá para anunciar e a comissão não conta. **Autorizar** libera o pedido; **Recusar** cancela. Interesse autorizado deixa o produto *reservado*; ao marcar *vendido*, o produto sai como vendido; recusado ou cancelado, volta a ficar disponível.
- **Admin:** vê pedidos e fotos, muda o andamento, escreve ao cliente, chama no WhatsApp, anuncia produtos, edita valores e marca comissões pagas.
- **Parceira:** cadastro com senha, link de indicação e painel de comissões (não vê dados dos clientes).

## Publicar no Render (passo a passo)
1. Envie o **conteúdo** desta pasta para a **raiz** do repositório no GitHub (`package.json`, `server/`, `public/` e `render.yaml` devem aparecer na primeira tela do repositório).
2. No Render: **New + → Blueprint**, escolha o repositório. Ele lê o `render.yaml` e cria o serviço com disco, variáveis e comando de início.
3. Quando pedir, preencha `ADMIN_SENHA` (senha inicial do victor) e `WHATSAPP` (55 + DDD + número, só números).
4. Espere a publicação e abra o endereço do Render. O painel fica em `/admin.html`.

Sem Blueprint (manual): **New + → Web Service**, build `npm install`, start `npm start`, e as variáveis `NODE_VERSION=22`, `COOKIE_SEGURO=1`, `TRUST_PROXY=1`, `DATA_DIR=/var/data`, `ADMIN_SENHA`, `WHATSAPP`, mais um **Disk** com *Mount Path* `/var/data`.

**Importante:** o banco e as fotos ficam no disco (`DATA_DIR`). Sem disco persistente tudo some a cada publicação, e disco exige plano pago (confira o preço atual no Render). GitHub Pages, Netlify e similares não rodam este servidor.

## Atualizar o site
Troque os arquivos no GitHub e faça o commit: o Render publica sozinho. Os dados não ficam no repositório (`data/` está no `.gitignore`) e não são apagados. Faça backup do disco de vez em quando.

## Configuração
`config.json`: `nomeLoja`, `whatsapp`, `comissaoPercentual`, `diasValidadeIndicacao`, `maxFotosPorPedido`.
Variáveis de ambiente: `PORT`, `HOST`, `DATA_DIR`, `ADMIN_SENHA`, `ADMIN_USUARIO`, `WHATSAPP`, `COOKIE_SEGURO=1`, `TRUST_PROXY=1`.

## Estrutura
`server/` back-end (Node, sem dependências; SQLite embutido) · `public/` páginas do site · `data/` banco e fotos (local).

## Segurança
Senhas com scrypt, sessões em cookie HttpOnly, fotos de pedidos visíveis só ao dono e ao admin, verificação do tipo real da imagem, limite de tentativas de login e proteção contra requisições de outros sites.
