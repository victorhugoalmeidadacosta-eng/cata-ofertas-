# Cata Ofertas

Site + back-end (Node.js 18+, sem instalar bibliotecas). Os dados ficam em `data/db.json`: clientes (usuário comum), parceiras, pedidos de venda, interesses e o admin.

## Rodar no computador
`node server.js` e abra http://localhost:3000 (o Live Server não serve: o site precisa do servidor).

## Páginas
`index.html` (início e produtos) · `vender.html` · `parcerias.html` · `login.html` (cadastro/login do cliente e acompanhamento dos pedidos) · `parceira.html` (cadastro da parceira, link e extrato) · `admin.html` (pedidos, andamento, valor final e comissões).

## Admin
Usuário `victor`, senha `admin123` (a tela pede só a senha). **Troque antes de divulgar** com as variáveis `ADMIN_PASSWORD` (e `ADMIN_USER`) na hospedagem.

## O que editar
- `config.js`: WhatsApp (com 55 + DDD), comissão e validade da indicação. O servidor usa a mesma comissão.
- `produtos.js`: produtos à venda. Fotos em `images/ofertas/`.
- `data.js`: slides, categorias e etapas de andamento.

## Como os pedidos chegam
Quem compra ou vende continua caindo no WhatsApp, e o pedido também é salvo no servidor (protocolo V0001/I0001) para aparecer no admin e na conta do cliente. Sem o servidor no ar, o WhatsApp funciona igual, mas nada é salvo.

## Publicar / atualizar
Hospedagem que rode Node (Render, Railway, VPS), comando de início `node server.js`, com variáveis `ADMIN_PASSWORD` e `TRUST_PROXY=1`, e **disco persistente na pasta `data/`** (faça backup dela). GitHub Pages/Netlify (site estático) não rodam o servidor. Para atualizar: troque os arquivos no GitHub; os dados não ficam no repositório (`data/` está no `.gitignore`).
