# Documentação da API

Esta documentação descreve os principais endpoints REST disponíveis na API.  Todos os recursos estão versionados implicitamente na URL base `/`.

* **Base URL (local)**: `http://localhost:4000`
* Todas as respostas são em JSON (exceto exportações de relatórios).
* Endpoints protegidos exigem cabeçalho `Authorization: Bearer <token>` com token JWT obtido no login.

## Autenticação

### `POST /auth/login`

Realiza o login de um usuário.

**Body (JSON)**

```json
{
  "email": "usuario@exemplo.com",
  "senha": "senha123"
}
```

**Respostas**

* `200 OK` – retorna o token JWT e os dados básicos do usuário:

  ```json
  {
    "token": "eyJhbGci...",
    "usuario": {
      "id": "uuid",
      "nome": "Fulano",
      "email": "usuario@exemplo.com",
      "papel": "VENDEDOR"
    }
  }
  ```

* `401 Unauthorized` – credenciais incorretas.

### `POST /auth/forgot`

Envia e‑mail com link de redefinição de senha.

**Body (JSON)**

```json
{
  "email": "usuario@exemplo.com"
}
```

**Respostas**

* `200 OK` – sempre retorna `{"message":"E-mail enviado"}` por motivos de segurança.

### `POST /auth/reset`

Redefine a senha utilizando o token enviado por e‑mail.

**Body (JSON)**

```json
{
  "token": "token_redefinicao",
  "novaSenha": "senhaSegura123"
}
```

## Usuário atual

### `GET /me`

Retorna os dados do usuário autenticado.  Útil para recuperar o papel e permissões no carregamento inicial do frontend.

**Respostas**

* `200 OK` – retorna objeto `usuario`.

## Vendas

### `GET /vendas`

Lista vendas registradas.  Somente usuários com papel GERENTE ou FINANCEIRO veem todas as vendas.  Vendedores veem apenas suas vendas.

**Query Parameters (todos opcionais)**

* `dataInicio` e `dataFim` – strings no formato `YYYY-MM-DD` para filtrar por data/hora da venda (inclusive).  Horário considerado em America/Sao_Paulo.
* `vendedorId` – filtra pelo ID do vendedor (somente para gerentes/financeiro).
* `formaPagamentoId` – filtra por forma de pagamento.
* `status` – filtra por status (`PAGO`, `PENDENTE` ou `ESTORNADO`).
* `q` – busca textual no campo `nome`.
* `pagina` e `limite` – paginação (por padrão `pagina=1`, `limite=20`).

**Respostas**

* `200 OK` – retorna lista paginada de vendas e contagem total.  Exemplo:

  ```json
  {
    "vendas": [
      {
        "id": "uuid",
        "dataHora": "2025-08-17T15:30:00Z",
        "nome": "Venda de camiseta",
        "valorBruto": 100.0,
        "desconto": 0,
        "valorLiquido": 100.0,
        "formaPagamento": { "id": "...", "nome": "PIX" },
        "status": "PAGO",
        "vendedor": { "id": "...", "nome": "José" },
        "fotoUrl": "https://.../foto.jpg"
      },
      ...
    ],
    "total": 50,
    "pagina": 1,
    "limite": 20
  }
  ```

### `POST /vendas`

Cria uma nova venda.  Somente vendedores autenticados podem registrar suas próprias vendas.  O valor líquido é calculado a partir de `valorBruto` e `desconto` no backend.

**Body (FormData)**

Este endpoint aceita `multipart/form-data` porque pode incluir upload de imagem.  Os campos são:

* `nome` (string, obrigatório)
* `valorBruto` (decimal, obrigatório)
* `desconto` (decimal, opcional)
* `formaPagamentoId` (string, obrigatório)
* `status` (enum: `PAGO`, `PENDENTE`, `ESTORNADO`, padrão `PAGO`)
* `observacoes` (string, opcional)
* `foto` (arquivo de imagem opcional)

**Respostas**

* `201 Created` – retorna a venda criada.
* `400 Bad Request` – dados inválidos (ex.: valor negativo ou forma de pagamento inexistente).

### `GET /vendas/:id`

Retorna os detalhes de uma venda específica.  O acesso é restrito pelo papel do usuário.

### `PUT /vendas/:id`

Atualiza uma venda existente.  Somente o vendedor que criou a venda ou o gerente pode editar.  Aceita o mesmo formato que a criação (`POST /vendas`).

### `DELETE /vendas/:id`

Exclui uma venda.  O registro permanece na auditoria.  Apenas o vendedor responsável ou o gerente podem excluir.

## Uploads de Imagem

### `POST /uploads`

Faz upload de uma imagem e retorna a URL pública armazenada no bucket S3 configurado.  Este endpoint é utilizado internamente pelos controladores de vendas.  As imagens são validadas para tamanho máximo de 4 MB e tipos JPG, PNG ou WebP.

**Body**: `multipart/form-data` com campo `arquivo`.

**Resposta**: `201 Created` com objeto `{ "url": "https://..." }`.

## Formas de Pagamento

### `GET /formas-pagamento`

Lista as formas de pagamento configuradas para a loja.

### `POST /formas-pagamento`

Cria uma nova forma de pagamento ou edita uma existente (caso o `id` seja enviado).  Somente o gerente tem permissão.

**Body (JSON)**

```json
{
  "id": "opcional",
  "nome": "Vale Alimentação",
  "ativa": true
}
```

## Relatórios e Exportações

### `GET /relatorios/diario`

Gera dados consolidados do relatório diário para a data informada.

**Query Parameters**

* `data` – data no formato `YYYY-MM-DD` (obrigatória).

**Resposta**: objeto com totais, ticket médio, tabelas por forma de pagamento e ranking de vendedores, além de arrays para gráficos.  Exemplo:

```json
{
  "totalBruto": 1500.0,
  "totalLiquido": 1450.0,
  "descontos": 50.0,
  "numeroVendas": 25,
  "ticketMedio": 58.0,
  "porFormaPagamento": [ { "nome": "Dinheiro", "valor": 600.0, "percentual": 40.0 }, ... ],
  "porVendedor": [ { "nome": "Carlos", "valor": 500.0, "percentual": 33.3 }, ... ]
}
```

### `GET /relatorios/mensal`

Semelhante ao relatório diário, mas recebendo `ano` e `mes` como parâmetros de query (inteiros).  Retorna evolução diária em um array para gráficos de linha.

### `POST /relatorios/diario/gerar`

Gera o PDF do relatório diário e envia por e‑mail para os usuários configurados.  Corpo da requisição:

```json
{
  "data": "2025-08-17"
}
```

### `POST /relatorios/mensal/gerar`

Gera o PDF mensal e envia por e‑mail.

### `GET /export/:formato`

Exporta um relatório diário ou mensal nos formatos `csv`, `xlsx` ou `pdf`.  Parâmetros de query são os mesmos dos endpoints de relatório (`data` ou `ano`/`mes`).  O cabeçalho `Content-Disposition` fará o navegador baixar o arquivo.

## Usuários

### `GET /usuarios`

Lista todos os usuários da loja (apenas para gerentes).  Suporta filtros por papel e status.

### `POST /usuarios`

Cria ou atualiza um usuário.  O gerente define nome, e‑mail, papel e status (ativo ou pausado).  Uma senha temporária é enviada por e‑mail para novos usuários.

## Auditoria e Metas

A API registra todas as operações de criação, atualização e exclusão de vendas, com os campos anteriores e posteriores, além da identificação do usuário.  Esse histórico está acessível apenas para administradores através de endpoints internos (não documentados aqui).

Metas mensais por vendedor ou globais podem ser definidas via tela de configurações; a API expõe endpoints para criar/editar metas e consultá‑las (omitidos aqui por brevidade).