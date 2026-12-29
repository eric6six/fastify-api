// Definição das rotas HTTP do recurso /customer com schemas Zod (validação + documentação OpenAPI).
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { createCustomersController } from './customers.controller.js'
import {
  createCustomerBodySchema,
  customerListResponseSchema,
  customerParamsSchema,
  customerResponseSchema,
  errorResponseSchema,
  listCustomersQuerySchema,
  updateCustomerBodySchema,
} from './customers.schemas.js'
import { createCustomerService, type CustomerService } from './customers.service.js'
import { createCustomerRepository } from './customers.repository.js'

export interface CustomersRoutesOptions {
  /** Permite injetar o serviço (ou repositório em memória) em testes e integrações. */
  customerService?: CustomerService | undefined
}

const badRequestResponse = { 400: errorResponseSchema }
const notFoundResponse = { 404: errorResponseSchema }
const conflictResponse = { 409: errorResponseSchema }

/** Registra o CRUD completo de /customer na instância do Fastify. */
export const customersRoutes: FastifyPluginAsyncZod<CustomersRoutesOptions> = async (app, options) => {
  const service = options.customerService ?? createCustomerService(createCustomerRepository())
  const controller = createCustomersController(service)

  app.post(
    '/customer',
    {
      schema: {
        tags: ['Customer'],
        summary: 'Cria um novo cliente',
        description: 'Cria um cliente com e-mail único e retorna o recurso criado com o cabeçalho Location.',
        body: createCustomerBodySchema,
        response: {
          201: customerResponseSchema,
          ...badRequestResponse,
          ...conflictResponse,
        },
      },
    },
    controller.create,
  )

  app.get(
    '/customer',
    {
      schema: {
        tags: ['Customer'],
        summary: 'Lista clientes com paginação e busca',
        querystring: listCustomersQuerySchema,
        response: {
          200: customerListResponseSchema,
          ...badRequestResponse,
        },
      },
    },
    controller.list,
  )

  app.get(
    '/customer/:id',
    {
      schema: {
        tags: ['Customer'],
        summary: 'Busca um cliente pelo id',
        params: customerParamsSchema,
        response: {
          200: customerResponseSchema,
          ...badRequestResponse,
          ...notFoundResponse,
        },
      },
    },
    controller.findById,
  )

  app.patch(
    '/customer/:id',
    {
      schema: {
        tags: ['Customer'],
        summary: 'Atualiza parcialmente um cliente',
        params: customerParamsSchema,
        body: updateCustomerBodySchema,
        response: {
          200: customerResponseSchema,
          ...badRequestResponse,
          ...notFoundResponse,
          ...conflictResponse,
        },
      },
    },
    controller.update,
  )

  app.delete(
    '/customer/:id',
    {
      schema: {
        tags: ['Customer'],
        summary: 'Remove um cliente pelo id',
        params: customerParamsSchema,
        response: {
          204: z.null().describe('Cliente removido com sucesso.'),
          ...badRequestResponse,
          ...notFoundResponse,
        },
      },
    },
    controller.remove,
  )
}
