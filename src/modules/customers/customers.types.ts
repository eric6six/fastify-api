// Tipos e contrato do repositório de clientes: desacoplam a camada de serviço do Drizzle/PostgreSQL.
import type { z } from 'zod'
import type {
  createCustomerBodySchema,
  customerListResponseSchema,
  customerResponseSchema,
  listCustomersQuerySchema,
  updateCustomerBodySchema,
} from './customers.schemas.js'

/** Cliente serializado na API (DTO público). */
export type Customer = z.infer<typeof customerResponseSchema>
/** Lista paginada de clientes. */
export type CustomerList = z.infer<typeof customerListResponseSchema>
/** Dados validados para criação. */
export type CreateCustomerInput = z.infer<typeof createCustomerBodySchema>
/** Dados validados para atualização parcial. */
export type UpdateCustomerInput = z.infer<typeof updateCustomerBodySchema>
/** Filtros e paginação da listagem. */
export type ListCustomersQuery = z.infer<typeof listCustomersQuerySchema>

/** Interface de persistência do domínio de clientes (facilita testes com implementação em memória). */
export interface CustomerRepository {
  create(data: CreateCustomerInput): Promise<Customer>
  findById(id: string): Promise<Customer | null>
  findMany(query: ListCustomersQuery): Promise<Customer[]>
  count(search?: string): Promise<number>
  update(id: string, data: UpdateCustomerInput): Promise<Customer | null>
  delete(id: string): Promise<boolean>
}
