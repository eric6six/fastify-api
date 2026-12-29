// Repositório em memória para testes: implementa CustomerRepository sem depender de PostgreSQL.
import { randomUUID } from 'node:crypto'
import type {
  CreateCustomerInput,
  Customer,
  CustomerRepository,
  ListCustomersQuery,
  UpdateCustomerInput,
} from '../../src/modules/customers/customers.types.js'

/** Simula a constraint UNIQUE do PostgreSQL para testar o mapeamento de conflito (23505). */
function duplicateEmailError(): Error & { code: string } {
  const error = new Error('duplicate key value violates unique constraint') as Error & { code: string }
  error.code = '23505'
  return error
}

export class InMemoryCustomerRepository implements CustomerRepository {
  private readonly items = new Map<string, Customer>()

  async create(data: CreateCustomerInput): Promise<Customer> {
    if (this.findByEmail(data.email)) throw duplicateEmailError()
    const now = new Date().toISOString()
    const customer: Customer = {
      id: randomUUID(),
      name: data.name,
      email: data.email,
      phone: data.phone ?? null,
      createdAt: now,
      updatedAt: now,
    }
    this.items.set(customer.id, customer)
    return customer
  }

  async findById(id: string): Promise<Customer | null> {
    return this.items.get(id) ?? null
  }

  async findMany(query: ListCustomersQuery): Promise<Customer[]> {
    const term = query.search?.toLowerCase()
    return [...this.items.values()]
      .filter((customer) =>
        term
          ? customer.name.toLowerCase().includes(term) || customer.email.toLowerCase().includes(term)
          : true,
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
      .slice((query.page - 1) * query.limit, query.page * query.limit)
  }

  async count(search?: string): Promise<number> {
    const term = search?.toLowerCase()
    return [...this.items.values()].filter((customer) =>
      term
        ? customer.name.toLowerCase().includes(term) || customer.email.toLowerCase().includes(term)
        : true,
    ).length
  }

  async update(id: string, data: UpdateCustomerInput): Promise<Customer | null> {
    const current = this.items.get(id)
    if (!current) return null
    if (data.email !== undefined) {
      const owner = this.findByEmail(data.email)
      if (owner && owner.id !== id) throw duplicateEmailError()
    }
    const updated: Customer = {
      ...current,
      ...data,
      phone: data.phone !== undefined ? data.phone : current.phone,
      updatedAt: new Date().toISOString(),
    }
    this.items.set(id, updated)
    return updated
  }

  async delete(id: string): Promise<boolean> {
    return this.items.delete(id)
  }

  private findByEmail(email: string): Customer | undefined {
    return [...this.items.values()].find((customer) => customer.email === email)
  }
}
