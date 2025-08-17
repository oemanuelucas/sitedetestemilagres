# Aplicação de Registro de Vendas

Este repositório contém o código‐fonte de uma aplicação completa para registro de vendas em uma loja.  O sistema foi concebido para ser multiusuário, suportar diferentes papéis de acesso (gerente, vendedor e financeiro) e permitir o registro de vendas com foto, consolidação de relatórios diários e mensais, além de exportação em CSV, XLSX e PDF.

## Funcionalidades Principais

* **Autenticação e RBAC** – Login via e‑mail e senha (e opção de login Google).  Cada usuário possui um papel (gerente/administrador, vendedor ou financeiro) que determina quais funcionalidades ele pode acessar.  Recuperação de senha via e‑mail está incluída.
* **Cadastro de Vendas** – Os vendedores registram suas vendas informando nome/descrição, valor bruto, desconto (opcional), forma de pagamento, status e uma foto opcional.  É possível editar ou excluir apenas as próprias vendas.  As imagens são comprimidas, redimensionadas e armazenadas em um bucket S3 compatível.
* **Relatórios** – Relatórios automáticos diários e mensais apresentam totais gerais, ticket médio, quebra por forma de pagamento e ranking de vendedores.  Os relatórios podem ser exportados em CSV, XLSX e PDF (com layout personalizado) e enviados por e‑mail no fechamento diário ou mensal.
* **Dashboard** – Página inicial com cards e gráficos em tempo real (até o momento do dia) mostrando total vendido, quantidade de vendas, ticket médio e metas.  O gerente visualiza o consolidado da loja e cada vendedor vê apenas seus próprios números.
* **Configurações** – Tela para o gerente configurar a loja (nome, CNPJ, logotipo, fuso‐horário), métodos de pagamento, metas individuais e gerais, horários de envio automático de relatórios e usuários (criação, alteração de papel ou desativação).

## Estrutura do Repositório

```
sales-app/
├── backend/                # API REST em Node.js/TypeScript (Express) com Prisma
│   ├── src/
│   │   ├── controllers/    # Controladores por domínio (auth, vendas, relatórios…)
│   │   ├── middleware/     # Middlewares (autenticação, auditoria…)
│   │   ├── routes/         # Definição das rotas Express
│   │   ├── utils/          # Funções utilitárias (e‑mail, uploads, geração de PDFs…)
│   │   └── index.ts        # Ponto de entrada da API
│   ├── prisma/
│   │   ├── schema.prisma   # Modelo de dados da aplicação
│   │   ├── seed.ts         # Script de popular a base com dados exemplo
│   │   └── .env.example    # Exemplo de variáveis de ambiente para a API/Prisma
│   ├── jest.config.js      # Configuração de testes unitários com Jest
│   ├── package.json        # Dependências e scripts da API
│   ├── tsconfig.json       # Configuração TypeScript
│   └── Dockerfile          # Dockerfile da API
├── frontend/               # Aplicação web (Next.js 14) responsiva, em TypeScript
│   ├── src/
│   │   ├── app/            # Páginas (App Router)
│   │   ├── components/     # Componentes reutilizáveis
│   │   └── lib/            # Hooks e utilidades de frontend
│   ├── public/             # Arquivos estáticos (logotipos, ícones…)
│   ├── tailwind.config.js  # Configuração Tailwind
│   ├── postcss.config.js   # Configuração PostCSS
│   ├── next.config.js      # Configuração Next.js
│   ├── package.json        # Dependências e scripts do frontend
│   ├── tsconfig.json       # Configuração TypeScript do frontend
│   └── Dockerfile          # Dockerfile do frontend
├── docker-compose.yml      # Orquestração de serviços: API, frontend e PostgreSQL
├── .env.example            # Variáveis de ambiente a serem definidas pelo usuário
└── docs/
    ├── API.md             # Documentação da API em formato Swagger/OpenAPI
    └── USO.md             # Guia de uso e deploy passo a passo para leigos
```

## Pré‑requisitos

* **Docker e docker‑compose** instalados na máquina ou ambiente de hospedagem.
* Uma conta em um serviço compatível com S3 (pode ser MinIO em ambiente de desenvolvimento via docker‑compose) para armazenar fotos.
* Uma conta de e‑mail com SMTP habilitado para envio dos relatórios (ex.: Gmail, Outlook ou serviço profissional).  O envio é configurável via variáveis de ambiente.

## Configuração e Execução Local

1. **Clone o repositório** e navegue até a pasta principal:

   ```bash
   git clone <REPO_URL>
   cd sales-app
   ```

2. **Crie o arquivo `.env`** na raiz copiando de `.env.example` e ajuste as variáveis conforme seu ambiente (chaves JWT, URL da base de dados, chaves S3 e SMTP).  Repita o procedimento para `backend/prisma/.env.example` se desejar configurações específicas de banco.

3. **Construa e suba os serviços** com docker-compose:

   ```bash
   docker-compose up --build
   ```

   Isso iniciará:
   * Um container PostgreSQL com volume persistente.
   * A API Node.js na porta `4000` por padrão.
   * O frontend Next.js em `http://localhost:3000`.
   * Um serviço MinIO (opcional) acessível em `http://localhost:9000` para armazenamento de uploads.

4. **Aplique as migrações e execute o seed** (somente na primeira vez):

   ```bash
   docker-compose exec api npx prisma migrate deploy
   docker-compose exec api npx ts-node prisma/seed.ts
   ```

   Isso criará as tabelas, 5 usuários vendedores, 1 gerente e 50 vendas aleatórias no mês corrente.

5. **Acesse a aplicação** no navegador: `http://localhost:3000`.  Use o usuário administrador do seed (e‑mail: `admin@loja.com`, senha: `admin123`).  Os vendedores de exemplo têm e‑mails `vendedor1@loja.com` a `vendedor5@loja.com`, senha: `vendedor123`.

## Executando Testes

Para rodar os testes unitários da API:

```bash
docker-compose exec api npm test
```

Os testes cobrem as rotas principais (autenticação, vendas e relatórios) e validam regras de negócios básicas, como cálculo do valor líquido, controle de permissões e filtros por data.

## Deploy em Produção

O arquivo `docker-compose.yml` inclui exemplos para deploy em provedores como Render ou Fly.io.  Para produção recomenda‑se:

1. **Configurar banco PostgreSQL gerenciado** (ex.: Supabase, Planetscale).  Ajuste a variável `DATABASE_URL` no `.env` para apontar para o banco externo.
2. **Armazenar as fotos em um bucket S3** (AWS S3 ou equivalente).  Preencha `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY` e `S3_SECRET_KEY` no `.env`.
3. **Configurar SMTP** para envio de e‑mails de relatórios.  Defina `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` e `SMTP_PASS`.
4. **Configurar domínio e HTTPS**.  O frontend Next.js pode ser publicado no Vercel (recomendado) ou em um container.  A API pode ser publicada em serviços como Fly.io, Render ou AWS ECS.

## Documentação da API

A documentação de endpoints encontra‑se no arquivo [`docs/API.md`](docs/API.md) em formato Swagger/OpenAPI.  Você pode importar a especificação no Postman ou no Swagger UI para testar as rotas.  Cada endpoint define parâmetros, corpo da requisição, respostas e códigos de erro.

## Conteúdo Gerado Aleatoriamente

O script de seed (`prisma/seed.ts`) gera 50 vendas aleatórias para o mês corrente, distribuindo valores, formas de pagamento e status variados, para possibilitar a visualização de gráficos no dashboard.  Para gerar mais dados, ajuste o valor da constante `SEED_SALES_COUNT` no script.

## Observação

Este projeto foi desenvolvido com foco na clareza do código e na educação.  Ajustes para escalabilidade, otimizações de desempenho e configurações específicas de segurança podem ser necessários em ambientes de produção de alta carga.