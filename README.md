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

Se o backend estiver desligado ou inacessível, o catálogo e a página de demonstração do filme exibem dados de exemplo e um aviso. Se a API responder com uma lista vazia, o catálogo também ficará vazio — os exemplos só são usados quando a requisição falha.

## Deploy no Jenkins

O pipeline publica o frontend Next.js como servidor Node: a porta externa `7505` aponta para a porta `3001` do container. O backend é publicado externamente na porta `7504`, e o Jenkins configura `CINEMA_API_URL` com o endereço do gateway para o servidor do frontend consultar a API.

O agente Jenkins precisa ter a ferramenta global `NodeJS-22` e acesso ao Docker. O pipeline executa lint, verificação de tipos, build, deploy e testes HTTP do frontend e das rotas `/filmes` e `/sessoes` do gateway.

## Páginas

- `/` mostra o catálogo. Selecione um filme ou use **Ver sessões** para abrir seus detalhes.
- `/filmes/:id` mostra os dados do filme e permite filtrar as sessões por data.

A tela usa os dados de filme, sala e horário disponíveis na API. O backend ainda não informa preços nem a quantidade de assentos livres; por isso, a página não simula esses valores. Selecionar um horário apenas indica que a etapa de escolha de assentos será implementada depois.

## Verificações

```powershell
npm run lint
npm run typecheck
npm run build
```

As imagens de fundo são carregadas do Unsplash. É necessário acesso à internet para vê-las; o restante da tela continua funcionando sem elas.
