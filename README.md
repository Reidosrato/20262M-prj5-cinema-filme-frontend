# Cinema — frontend

Frontend do projeto de cinema, feito com Next.js, React, TypeScript e Tailwind CSS. Ele tem o catálogo de filmes e uma página de detalhes com os horários de sessão.

## Rodar localmente com o backend

Tenha Node.js 20.9+ e npm instalados. O frontend consulta o backend de cinema, que precisa estar rodando na porta `3000`, com MySQL e Redis acessíveis.

### Iniciar o backend

Abra um terminal na pasta [20262M-prj5-cinema-filme-backend](../20262M-prj5-cinema-filme-backend). Confira o `.env` existente e configure nele a URL do MySQL. Depois execute:

```powershell
npm ci
npm run prisma:generate
docker compose up -d redis
npm run start:dev
```

Não execute `prisma db push` nem migrations: este projeto usa tabelas MySQL já existentes.

Confirme que a API está disponível:

```text
GET http://localhost:3000/health
GET http://localhost:3000/filmes
GET http://localhost:3000/sessoes
```

O healthcheck deve indicar que MySQL e Redis estão ativos.

### Iniciar o frontend

Em outro terminal, na pasta deste projeto:

Instale as dependências e crie o arquivo de configuração local:

```powershell
npm ci
Copy-Item .env.example .env.local
```

O `.env.example` aponta para `http://localhost:3000`. Se sua API estiver em outro endereço, altere `CINEMA_API_URL` no `.env.local`. Não versione esse arquivo.

Inicie o frontend:

```powershell
npm run dev
```

Abra `http://localhost:3001`.

O Next.js consulta `GET /filmes` e `GET /sessoes` no servidor, então não é necessário configurar CORS para esse fluxo. Se mudar `CINEMA_API_URL`, reinicie o frontend para carregar a nova configuração.

Se o backend estiver desligado ou inacessível, o catálogo informa que não foi possível conectar ao servidor e oferece uma opção para tentar novamente. Nenhum filme ou sessão fictícia é exibido. Se a API retornar uma lista vazia, o catálogo informa que não há filmes cadastrados. Se apenas as sessões falharem, os filmes retornados pela API continuam visíveis e o frontend informa que os horários não puderam ser carregados.

## Deploy no Jenkins

O pipeline publica o frontend Next.js como servidor Node: a porta externa `7505` aponta para a porta `3001` do container. O backend é publicado externamente na porta `7504`, e o Jenkins configura `CINEMA_API_URL` com o endereço do gateway para o servidor do frontend consultar a API.

O agente Jenkins precisa ter a ferramenta global `NodeJS-22` e acesso ao Docker. O pipeline executa lint, verificação de tipos, build, deploy e testes HTTP do frontend e das rotas `/filmes` e `/sessoes` do gateway.

## Páginas

- `/` mostra o catálogo. Selecione um filme ou use **Ver sessões** para abrir seus detalhes.
- `/alimentacao` mostra as categorias de alimentação e o carrinho vazio; a integração com a API está reservada para implementação posterior.
- `/filmes/:id` mostra os dados do filme e permite filtrar as sessões por data.
- `/admin` mostra um resumo em tempo real dos filmes, salas e sessões retornados pela API.
- `/admin/filmes`, `/admin/salas` e `/admin/sessoes` permitem listar, pesquisar, filtrar, cadastrar, editar e excluir registros pela API do backend.

A tela usa os dados de filme, sala e horário disponíveis na API. O backend ainda não informa preços nem a quantidade de assentos livres; por isso, a página não simula esses valores. Selecionar um horário apenas indica que a etapa de escolha de assentos será implementada depois.

## Administração

O painel utiliza exclusivamente os registros retornados pelos endpoints existentes de filmes, salas e sessões, através do servidor Next.js, e consulta a API sem cache. Configure `CINEMA_API_URL` no ambiente do servidor para alternar entre a API local e o gateway de produção; a variável não é enviada ao navegador.

Para testar localmente:

1. Inicie o backend e configure `CINEMA_API_URL=http://localhost:3000` em `.env.local` (ou use `http://host.docker.internal:7504` quando o frontend estiver em Docker e o backend estiver publicado na porta 7504).
2. Inicie o frontend com `npm run dev` e abra `http://localhost:3001/admin`.
3. Cadastre uma sala e um filme; depois cadastre uma sessão escolhendo esses registros. Edite cada tipo e confira a atualização da listagem e os filtros.
4. Exclua primeiro as sessões de teste. Se um filme ou sala ainda estiver relacionado a sessões, o backend pode rejeitar a exclusão; o painel mostra o erro e não remove os registros relacionados automaticamente.

O status é enviado e exibido como número, sem atribuir significados que não estejam definidos pelo backend. Quando existem registros, o formulário sugere um valor já retornado pela API; em uma lista vazia, informe o código numérico usado pelo seu ambiente.

**Limitação de segurança:** não foi encontrada autenticação/autorização administrativa nos endpoints ou no frontend. Os Server Actions mantêm as chamadas à API no servidor, mas não protegem o painel contra usuários não autorizados. Não exponha o painel publicamente antes de implementar autenticação e autorização adequadas.

### Reconstruir e executar a imagem Docker do frontend

O Dockerfile utiliza a saída de build já gerada. Na pasta do frontend, execute:

```powershell
npm ci
npm run build
docker build -t cinema-filme-frontend .
docker run --rm --name cinema-filme-frontend -p 7505:3001 `
  -e CINEMA_API_URL=http://host.docker.internal:7504 `
  cinema-filme-frontend
```

Para apontar para produção, substitua o valor de `CINEMA_API_URL` pelo gateway configurado no ambiente (`http://academico3.rj.senac.br/cinema/gateway`). Se já houver um container com esse nome, pare e remova-o antes de iniciar outro.

## Verificações

```powershell
npm run lint
npm run typecheck
npm run build
```

As imagens de fundo são carregadas do Unsplash. É necessário acesso à internet para vê-las; o restante da tela continua funcionando sem elas.
