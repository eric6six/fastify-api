<!-- README.md: documentação principal do projeto — visão geral, stack, arquitetura, setup, scripts e decisões de projeto. -->
# Fastify API — KickStart CRUD de Clientes

Projeto de estudo em **TypeScript + Fastify + Drizzle ORM + PostgreSQL** com um único recurso de negócio:
**`/customer` (CRUD completo)**. O objetivo é servir de base limpa, tipada e alinhada às práticas
de mercado para você evoluir entendendo cada camada.

- **Documentação da API:** [`API.md`](./API.md) e Swagger UI em `http://localhost:3333/docs`
- **Especificação OpenAPI 3.1:** `http://localhost:3333/docs/json`

---

## Stack

| Ferramenta | Versão | Por quê |
| --- | --- | --- |
| [Fastify](https://fastify.dev/) | 5.x | Alta performance, schema-driven, ecossistema maduro e logger Pino nativo |
| [TypeScript](https://www.typescriptlang.org/) | 5.9 | `strict: true`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess` |
| [Drizzle ORM](https://orm.drizzle.team/) | 0.45 | Tipagem SQL-first, queries próximas do SQL e migrações versionadas em SQL |
| [Zod](https://zod.dev/) | 4.x | Fonte única de verdade para validação, inferência de tipos e OpenAPI |
| `fastify-type-provider-zod` | 7.x | Concorda validação, serialização e geração de JSON Schema a partir do Zod |
| `pg` (node-postgres) | 8.x | Driver PostgreSQL usado pelo Drizzle (`node-postgres`) |
| [Vitest](https://vitest.dev/) | 3.x | Testes unitários e de integração HTTP com `app.inject` |
| PostgreSQL | 17 | Banco relacional via `docker-compose.yml` |

---

## Arquitetura

Fluxo de uma requisição:

```
HTTP → routes (schemas Zod) → controller (HTTP) → service (regras de negócio) → repository (Drizzle) → PostgreSQL
                                    ↑
                          error handler global (formato único de erro)
```

A injeção de dependência é feita por closures/fábricas (`createCustomerRepository`,
`createCustomerService`, `createCustomersController`), o que permite testar rotas e regras
sem subir banco nem abrir porta HTTP.

```text
.
├── README.md                       # Documentação principal (este arquivo)
├── API.md                          # Contrato detalhado da API /customer
├── .env.example                    # Modelo de variáveis de ambiente
├── docker-compose.yml              # PostgreSQL 17 para desenvolvimento local
├── drizzle.config.ts               # Configuração do Drizzle Kit
├── drizzle/                        # Migrações SQL versionadas (committed)
│   ├── 0000_*.sql
│   └── meta/                       # Snapshot e journal do Drizzle Kit
├── vitest.config.ts                # Configuração dos testes
├── src/
│   ├── server.ts                   # Entry point + graceful shutdown
│   ├── app.ts                      # Fábrica do Fastify (plugins, compilers, rotas)
│   ├── env/index.ts                # Validação fail-fast de variáveis de ambiente
│   ├── db/
│   │   ├── index.ts                # Pool pg + instância Drizzle tipada
│   │   └── schema.ts               # Tabela customers e tipos inferidos
│   ├── modules/customers/
│   │   ├── customers.routes.ts     # Rotas + schemas de request/response
│   │   ├── customers.controller.ts # Adaptador HTTP (status, Location)
│   │   ├── customers.service.ts    # Regras de negócio e erros de domínio
│   │   ├── customers.repository.ts # Consultas Drizzle/PostgreSQL
│   │   ├── customers.schemas.ts    # Schemas Zod (contrato único)
│   │   └── customers.types.ts      # Tipos e interface do repositório
│   ├── plugins/swagger.ts          # OpenAPI + Swagger UI (/docs)
│   └── shared/errors/
│       ├── app-error.ts            # Classes de erro de domínio
│       └── error-handler.ts        # Tratamento global de erros
└── tests/
    ├── helpers/in-memory-customer-repository.ts
    ├── customers.service.test.ts   # Testes unitários
    └── customers.routes.test.ts    # Testes de integração HTTP
```

> **Comentários no topo:** todos os arquivos escritos à mão possuem um cabeçalho explicando sua função
> (com a sintaxe de comentário adequada: `//`, `#`, `--` ou `<!-- -->`). Arquivos JSON estritos
> (`package.json` e os metadados gerados em `drizzle/meta/`) não aceitam comentários por especificação.

---

## Como rodar

**Pré-requisitos:** Node.js >= 22, npm e Docker (para o PostgreSQL).

```bash
# 1. Instale as dependências
npm install

# 2. Configure o ambiente
cp .env.example .env

# 3. Suba o PostgreSQL (porta 5433)
npm run db:up

# 4. Aplique as migrações SQL
npm run db:migrate

# 5. Inicie a API em modo dev (hot reload)
npm run dev
```

A API estará em `http://localhost:3333`, a documentação interativa em
`http://localhost:3333/docs` e o health check em `http://localhost:3333/health`.

### Scripts

| Script | Função |
| --- | --- |
| `npm run dev` | Inicia com `tsx watch` (recarrega ao salvar) |
| `npm run build` | Compila `src/` para `dist/` com `tsc` (ESM) |
| `npm start` | Executa o build compilado (`node dist/server.js`) |
| `npm run typecheck` | Verifica tipos sem emitir arquivos |
| `npm test` | Executa todos os testes com Vitest |
| `npm run test:watch` | Vitest em modo watch |
| `npm run db:generate` | Gera nova migração SQL a partir de `src/db/schema.ts` |
| `npm run db:migrate` | Aplica migrações pendentes no banco |
| `npm run db:studio` | Abre o Drizzle Studio para inspecionar o banco |
| `npm run db:up` / `npm run db:down` | Sobe/desce o container PostgreSQL |

> **Fluxo ao alterar o schema:** edite `src/db/schema.ts` → `npm run db:generate` →
> revise o SQL gerado em `drizzle/` → `npm run db:migrate`. Nunca edite migrações já aplicadas.

---

## Endpoints

| Método | Rota | Descrição | Sucesso |
| --- | --- | --- | --- |
| `POST` | `/customer` | Cria cliente (e-mail único) | `201` + `Location` |
| `GET` | `/customer` | Lista com `page`, `limit`, `search` | `200` |
| `GET` | `/customer/:id` | Busca por UUID | `200` |
| `PATCH` | `/customer/:id` | Atualização parcial | `200` |
| `DELETE` | `/customer/:id` | Remove o cliente | `204` |

Exemplo rápido:

```bash
curl -i -X POST http://localhost:3333/customer \
  -H 'Content-Type: application/json' \
  -d '{"name":"Ana Silva","email":"ana@example.com","phone":"11999999999"}'
```

Detalhes de payloads, paginação, códigos de erro e exemplos em [`API.md`](./API.md).

---

## Boas práticas adotadas

1. **Fail-fast de configuração:** `src/env/index.ts` valida `PORT`, `NODE_ENV`, `LOG_LEVEL` e
   `DATABASE_URL` com Zod antes de qualquer conexão.
2. **Contrato único (Zod):** os mesmos schemas validam entrada, serializam saída e alimentam o
   OpenAPI — sem duplicação entre validação e documentação.
3. **Erro consistente:** todos os erros seguem `{ code, message, details? }`, com códigos estáveis
   (`VALIDATION_ERROR`, `CUSTOMER_NOT_FOUND`, `EMAIL_ALREADY_EXISTS`, `EMPTY_UPDATE`,
   `INTERNAL_SERVER_ERROR`). Falhas de validação devolvem **todos** os campos inválidos de uma vez.
4. **Status HTTP semânticos:** `201 + Location` na criação, `204` na remoção, `400` entrada inválida,
   `404` recurso ausente, `409` conflito de unicidade, `500` sem vazamento de detalhes internos.
5. **Segurança do banco:** constraint `UNIQUE` no e-mail (não apenas checagem em memória), escape de
   `%`, `_` e `\` na busca `ILIKE`, e parâmetros vinculados pelo Drizzle (sem concatenação de SQL).
6. **Observabilidade:** logger Pino estruturado, `x-request-id` propagado no response para correlacionar
   logs com relatos de clientes.
7. **Testabilidade:** DI via fábricas + `buildApp()` + `app.inject()`, permitindo testes rápidos e
   determinísticos sem banco real.
8. **ESM moderno:** `"type": "module"`, `NodeNext` e imports com extensão `.js` → o `npm run build`
   gera JavaScript executável diretamente pelo Node sem bundler ou aliases mágicos.
9. **Desligamento gracioso:** `SIGINT`/`SIGTERM` fecham o Fastify e o pool do PostgreSQL antes de sair.

---

## Decisões e tradeoffs (para estudo)

- **`/customer` no singular:** atende à premissa deste kickStart. Em APIs REST de produção, o mais
  comum é o plural (`/customers`) para coleções. Se quiser evoluir, registre as duas rotas ou faça
  redirect — mas escolha uma convenção antes da primeira versão pública.
- **Sem versão de API no path:** `/v1/customer` pode ser adicionado quando houver consumidores e a
  primeira mudança incompatível; mudanças aditivas (novo campo opcional) não exigem nova versão.
- **Sem autenticação:** intencional para manter o foco no CRUD. Antes de expor a API, adicione autenticação
  (ex.: API key ou Bearer) e limite de requisições.
- **CORS aberto (`origin: true`):** confortável no desenvolvimento local; em produção, restrinja às
  origens conhecidas.
- **`DELETE` retorna `404` para id inexistente:** padrão REST comum e explícito para o cliente. Se
  precisar de idempotência estrita na primeira chamada, retorne `204` mesmo para registros ausentes.
- **Paginação offset/page:** simples e suficiente para este estudo; para feeds com muita escrita,
  paginação por cursor evita pular/repetir itens.
- **Docker não está disponível neste ambiente de desenvolvimento:** as migrações foram geradas pelo
  Drizzle Kit e toda a API foi verificada com `typecheck`, `build` e testes automatizados com
  repositório em memória; a aplicação real contra o PostgreSQL ainda não foi executada aqui.

## Próximos passos sugeridos

1. Gerar uma coleção Postman a partir do OpenAPI (`/docs/json`) e rodar testes de contrato.
2. Evoluir a listagem com filtros e ordenação explícita (ex.: `sort=createdAt:desc`).
3. Introduzir autenticação + rate limiting e restrição de CORS por ambiente.
4. Adicionar `soft delete` (`deleted_at`) e auditoria de alterações.
5. Configurar CI com `npm run typecheck`, `npm test` e validação das migrações.
