// Fábrica da aplicação Fastify: registra compilers Zod, error handler, plugins e rotas (facilita testes com app.inject).
import cors from '@fastify/cors'
import fastify, { type FastifyServerOptions } from 'fastify'
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { env } from './env/index.js'
import { customersRoutes } from './modules/customers/customers.routes.js'
import type { CustomerService } from './modules/customers/customers.service.js'
import { registerSwagger } from './plugins/swagger.js'
import { errorHandler } from './shared/errors/error-handler.js'

export interface BuildAppOptions {
  /** Sobrescreve o logger (ex.: `false` em testes). */
  logger?: FastifyServerOptions['logger']
  /** Injeta o serviço de clientes para testes de integração sem banco real. */
  customerService?: CustomerService
}

/** Constrói e configura uma instância do Fastify sem iniciar o servidor HTTP. */
export async function buildApp(options: BuildAppOptions = {}) {
  const app = fastify({
    logger: options.logger ?? (env.NODE_ENV === 'test' ? false : { level: env.LOG_LEVEL }),
    requestIdHeader: 'x-request-id',
  }).withTypeProvider<ZodTypeProvider>()

  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)
  app.setErrorHandler(errorHandler)

  // Devolve o request ID no response para correlação com os logs estruturados.
  app.addHook('onSend', async (request, reply, payload) => {
    void reply.header('x-request-id', request.id)
    return payload
  })

  await app.register(cors, { origin: true })

  await registerSwagger(app)

  // Endpoint de infraestrutura (liveness) — não faz parte do recurso de negócio /customer.
  app.get(
    '/health',
    {
      schema: {
        tags: ['Infra'],
        summary: 'Verifica se a API está viva',
        hide: true,
        response: {
          200: z.object({ status: z.literal('ok') }),
        },
      },
    },
    async () => ({ status: 'ok' as const }),
  )

  await app.register(customersRoutes, { customerService: options.customerService })

  return app
}
