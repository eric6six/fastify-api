<!-- API.md: contrato de referência do recurso /customer — payloads, status codes, paginação e exemplos. -->
# Contrato da API — `/customer`

Base URL local: `http://localhost:3333` · Documentação interativa: `/docs` · Especificação OpenAPI 3.1: `/docs/json`

> O contrato é gerado a partir dos schemas Zod em `src/modules/customers/customers.schemas.ts`.

## Recurso `Customer`

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `id` | `string (uuid)` | Identificador gerado pelo PostgreSQL (`gen_random_uuid()`) |
| `name` | `string` | Nome do cliente (1–120 caracteres, `trim`) |
| `email` | `string (email)` | E-mail único, normalizado para minúsculas (até 255 caracteres) |
| `phone` | `string \| null` | Telefone opcional (até 30 caracteres); string vazia é normalizada para `null` |
| `createdAt` | `string (date-time)` | Data de criação em ISO-8601 (UTC) |
| `updatedAt` | `string (date-time)` | Data da última atualização em ISO-8601 (UTC) |

## Operações

### `POST /customer` — criar

**Body** (`application/json`, campos desconhecidos são rejeitados):

```json
{
  "name": "Ana Silva",
  "email": "ana@example.com",
  "phone": "11999999999"
}
```

- `name` e `email` obrigatórios; `phone` opcional (`string` ou `null`).
- **201 Created** — retorna o `Customer` criado e o cabeçalho `Location: /customer/{id}`.
- **400** — `VALIDATION_ERROR`; **409** — `EMAIL_ALREADY_EXISTS`.

### `GET /customer` — listar

**Query:**

| Parâmetro | Tipo | Padrão | Descrição |
| --- | --- | --- | --- |
| `page` | inteiro >= 1 | `1` | Página solicitada |
| `limit` | inteiro 1–100 | `20` | Itens por página |
| `search` | string 1–100 | — | Busca case-insensitive por nome ou e-mail |

**200 OK:**

```json
{
  "data": [
    {
      "id": "4e1c0f6f-3d1c-4b8e-9d0a-1c2f5b7a9e01",
      "name": "Ana Silva",
      "email": "ana@example.com",
      "phone": "11999999999",
      "createdAt": "2026-12-29T12:00:00.000Z",
      "updatedAt": "2026-12-29T12:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

Ordenação: `createdAt` decrescente (mais recentes primeiro), desempate por `id`.

### `GET /customer/:id` — buscar por id

`:id` deve ser um UUID válido.

- **200 OK** — `Customer`.
- **400** — `VALIDATION_ERROR` (UUID inválido); **404** — `CUSTOMER_NOT_FOUND`.

### `PATCH /customer/:id` — atualizar parcialmente

**Body:** ao menos um de `name`, `email`, `phone`; campos ausentes são preservados.

```json
{ "name": "Ana Maria" }
```

- **200 OK** — `Customer` atualizado (inclui `updatedAt` novo).
- **400** — `VALIDATION_ERROR` ou `EMPTY_UPDATE`; **404** — `CUSTOMER_NOT_FOUND`;
  **409** — `EMAIL_ALREADY_EXISTS`.

### `DELETE /customer/:id` — remover

- **204 No Content** (sem corpo).
- **400** — `VALIDATION_ERROR` (UUID inválido); **404** — `CUSTOMER_NOT_FOUND`.

### `GET /health` — liveness (infraestrutura)

- **200 OK** — `{ "status": "ok" }`. Oculto na documentação OpenAPI.

## Formato de erro

Todas as falhas usam a mesma estrutura:

```json
{
  "code": "VALIDATION_ERROR",
  "message": "Os dados enviados são inválidos.",
  "details": [
    { "path": "name", "message": "O nome é obrigatório." },
    { "path": "email", "message": "Informe um e-mail válido." }
  ]
}
```

| Código | Status | Quando ocorre |
| --- | --- | --- |
| `VALIDATION_ERROR` | 400 | Schema Zod inválido (todos os problemas retornados juntos) |
| `EMPTY_UPDATE` | 400 | `PATCH` sem nenhum campo editável |
| `BAD_REQUEST` | 400 | JSON malformado ou outro erro HTTP 4xx |
| `CUSTOMER_NOT_FOUND` | 404 | Cliente inexistente para o `id` informado |
| `EMAIL_ALREADY_EXISTS` | 409 | Violação da constraint `UNIQUE` do e-mail |
| `INTERNAL_SERVER_ERROR` | 500 | Erro inesperado (detalhes apenas nos logs do servidor) |

Toda resposta inclui o cabeçalho `x-request-id` para correlação com os logs.
