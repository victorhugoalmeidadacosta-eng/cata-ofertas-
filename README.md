# Cata Ofertas — site + backend

Site de vendas por encomenda: o cliente cadastra o produto **com fotos**, e a equipe (admin) acompanha a situação de cada pedido, conversa com o cliente, anuncia no site e controla comissões das parceiras.

## Como rodar (Windows)
1. Instale o **Node.js 22.13 ou mais novo** (versão LTS): https://nodejs.org
2. Dê dois cliques em **`iniciar.bat`** (ou, no terminal do VS Code: `npm start`).
3. Abra **http://localhost:3000**.

> O Live Server do VS Code **não funciona** aqui: o site precisa do servidor Node (banco de dados, login e fotos).

**Admin:** usuário `victor`, senha `admin123` (padrão na primeira execução). Painel: http://localhost:3000/admin.html. Para trocar: `npm run senha-admin` (ou defina `ADMIN_SENHA` antes da 1ª execução). **Troque antes de divulgar.**

## O que cada um faz
- **Cliente:** cria conta → *Quero vender* → preenche os dados e anexa até 8 fotos → acompanha o andamento (recebido → fotografando → anunciado → negociando → vendido) e lê as mensagens da equipe em *Minha conta*; pode enviar mais fotos depois.
- **Admin:** **autoriza ou recusa cada pedido** (venda ou interesse de compra) antes dele andar; depois vê todos os pedidos com as fotos, muda o andamento, escreve mensagem ao cliente, adiciona fotos próprias, chama no WhatsApp, anuncia o produto em *Ofertas anunciadas* e marca comissões pagas.
- **Parceira:** cadastro com senha, link de indicação e painel de comissões (não vê dados dos clientes).

## Configuração (`config.json`)
`nomeLoja`, `whatsapp` (com DDI, ex. 5511999999999), `comissaoPercentual`, `diasValidadeIndicacao`, `porta`, `host`, `maxFotosPorPedido`, `cookieSeguro`.

## Estrutura
- `server/` — backend (Node, sem dependências; banco SQLite embutido)
- `public/` — páginas do site
- `data/` — banco e fotos enviadas (**faça backup desta pasta**)

## Segurança
Senhas com scrypt, sessões em cookie HttpOnly, fotos de pedidos visíveis só ao dono e ao admin, verificação do tipo real da imagem, limite de tentativas de login e proteção contra requisições de outros sites.

## Autorização do admin
Todo pedido (quero vender / tenho interesse) chega como **⏳ aguardando autorização** (contador no painel e no título da aba). Enquanto isso o andamento fica travado, não dá para anunciar e a comissão não conta. Ao **Autorizar**, o pedido segue; ao **Recusar**, é cancelado. O cliente vê o estado na conta dele. Interesse autorizado deixa o produto **reservado**; ao marcar **vendido**, o produto sai como vendido; recusado ou cancelado, volta a ficar disponível. Pedidos que já existiam num banco antigo são marcados como autorizados.

## Publicar na internet (Render, Railway, VPS)
- Comando de início: `npm start` (Node 22.13+).
- Variáveis: `ADMIN_SENHA` (senha forte antes da 1ª execução), `COOKIE_SEGURO=1` e `TRUST_PROXY=1` (site em HTTPS). A porta e o `host` 0.0.0.0 a hospedagem já define sozinha (`PORT`).
- **Disco persistente na pasta `data/`** (ou defina `DATA_DIR`): ali ficam o banco e as fotos. Faça backup.
- Atualizar o site = trocar os arquivos no GitHub; `data/` não vai para o repositório.
- Troque o WhatsApp (`config.json`, hoje `5511999999999`) e a comissão.
