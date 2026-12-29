// Documentação automática da API: gera o OpenAPI 3.1 a partir dos schemas Zod e serve a UI em /docs.
import swagger from '@fastify/swagger'
import swaggerUi from '@fastify/swagger-ui'
import type { FastifyInstance } from 'fastify'
import { jsonSchemaTransform } from 'fastify-type-provider-zod'
import { env } from '../env/index.js'

/** Registra @fastify/swagger (especificação em /documentation/json) e @fastify/swagger-ui (UI em /docs). */
export async function registerSwagger(app: FastifyInstance): Promise<void> {
  await app.register(swagger, {
    openapi: {
      openapi: '3.1.0',
      info: {
        title: 'Fastify API — CRUD de Clientes',
        version: '1.0.0',
        description:
          'API de estudo construída com Fastify, TypeScript, Drizzle ORM e PostgreSQL. ' +
          'Possui um único recurso de negócio: `/customer`.',
      },
      servers: [{ url: `http://localhost:${env.PORT}` }],
      tags: [{ name: 'Customer', description: 'Operações de CRUD de clientes' }],
    },
    transform: jsonSchemaTransform,
  })

  await app.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: { docExpansion: 'full', deepLinking: true },
  })
}
