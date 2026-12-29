// Camada HTTP de clientes: adapta requisições/respostas do Fastify para o serviço de domínio.
import type { FastifyReply, FastifyRequest } from 'fastify'
import type { z } from 'zod'
import type { customerParamsSchema } from './customers.schemas.js'
import type { CustomerService } from './customers.service.js'
import type { CreateCustomerInput, ListCustomersQuery, UpdateCustomerInput } from './customers.types.js'

type CustomerParams = z.infer<typeof customerParamsSchema>

/** Cria os handlers HTTP de /customer vinculados a uma instância do serviço. */
export function createCustomersController(service: CustomerService) {
  return {
    async create(request: FastifyRequest<{ Body: CreateCustomerInput }>, reply: FastifyReply) {
      const customer = await service.create(request.body)
      return reply.code(201).header('Location', `/customer/${customer.id}`).send(customer)
    },

    async list(request: FastifyRequest<{ Querystring: ListCustomersQuery }>, reply: FastifyReply) {
      return reply.code(200).send(await service.list(request.query))
    },

    async findById(request: FastifyRequest<{ Params: CustomerParams }>, reply: FastifyReply) {
      return reply.code(200).send(await service.findById(request.params.id))
    },

    async update(
      request: FastifyRequest<{ Params: CustomerParams; Body: UpdateCustomerInput }>,
      reply: FastifyReply,
    ) {
      return reply.code(200).send(await service.update(request.params.id, request.body))
    },

    async remove(request: FastifyRequest<{ Params: CustomerParams }>, reply: FastifyReply) {
      await service.remove(request.params.id)
      return reply.code(204).send()
    },
  }
}
