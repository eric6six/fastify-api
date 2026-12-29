// Camada de regras de negócio de clientes: normaliza dados, valida invariantes e traduz ausência em erro de domínio.
import { BadRequestError, NotFoundError } from '../../shared/errors/app-error.js'
import type {
  CreateCustomerInput,
  Customer,
  CustomerList,
  CustomerRepository,
  ListCustomersQuery,
  UpdateCustomerInput,
} from './customers.types.js'

export interface CustomerService {
  create(input: CreateCustomerInput): Promise<Customer>
  findById(id: string): Promise<Customer>
  list(query: ListCustomersQuery): Promise<CustomerList>
  update(id: string, input: UpdateCustomerInput): Promise<Customer>
  remove(id: string): Promise<void>
}

function normalizeCreate(input: CreateCustomerInput): CreateCustomerInput {
  return {
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    ...(input.phone !== undefined ? { phone: input.phone?.trim() || null } : {}),
  }
}

function normalizeUpdate(input: UpdateCustomerInput): UpdateCustomerInput {
  const normalized: UpdateCustomerInput = {}
  if (input.name !== undefined) normalized.name = input.name.trim()
  if (input.email !== undefined) normalized.email = input.email.trim().toLowerCase()
  if (input.phone !== undefined) normalized.phone = input.phone?.trim() || null
  return normalized
}

/** Cria o serviço de clientes sobre uma implementação de repositório (injeção de dependência). */
export function createCustomerService(repository: CustomerRepository): CustomerService {
  return {
    async create(input) {
      return repository.create(normalizeCreate(input))
    },

    async findById(id) {
      const customer = await repository.findById(id)
      if (!customer) {
        throw new NotFoundError('Cliente não encontrado.', 'CUSTOMER_NOT_FOUND')
      }
      return customer
    },

    async list(query) {
      const [data, total] = await Promise.all([
        repository.findMany(query),
        repository.count(query.search),
      ])
      return {
        data,
        meta: {
          page: query.page,
          limit: query.limit,
          total,
          totalPages: Math.ceil(total / query.limit),
        },
      }
    },

    async update(id, input) {
      const normalized = normalizeUpdate(input)
      if (Object.keys(normalized).length === 0) {
        throw new BadRequestError('Informe ao menos um campo para atualizar.', 'EMPTY_UPDATE')
      }
      const customer = await repository.update(id, normalized)
      if (!customer) {
        throw new NotFoundError('Cliente não encontrado.', 'CUSTOMER_NOT_FOUND')
      }
      return customer
    },

    async remove(id) {
      const deleted = await repository.delete(id)
      if (!deleted) {
        throw new NotFoundError('Cliente não encontrado.', 'CUSTOMER_NOT_FOUND')
      }
    },
  }
}
