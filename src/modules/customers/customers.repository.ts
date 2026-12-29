// Camada de persistência de clientes: traduz operações do domínio em consultas Drizzle/PostgreSQL.
import { and, desc, eq, ilike, or, sql } from 'drizzle-orm'
import { db as defaultDb } from '../../db/index.js'
import { customers, type CustomerRow } from '../../db/schema.js'
import type {
  CreateCustomerInput,
  Customer,
  CustomerRepository,
  ListCustomersQuery,
  UpdateCustomerInput,
} from './customers.types.js'

type Database = typeof defaultDb

/** Converte uma linha do banco no DTO público (datas serializadas como ISO-8601). */
function toCustomer(row: CustomerRow): Customer {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

/** Escapa `%`, `_` e `\` para que a busca trate a entrada do usuário como texto literal. */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&')
}

/** Condição de busca case-insensitive por nome ou e-mail. */
function searchCondition(search?: string) {
  if (!search) return undefined
  const pattern = `%${escapeLike(search)}%`
  return or(ilike(customers.name, pattern), ilike(customers.email, pattern))
}

/** Cria o repositório de clientes, aceitando uma instância alternativa do Drizzle para testes. */
export function createCustomerRepository(database: Database = defaultDb): CustomerRepository {
  return {
    async create(data: CreateCustomerInput): Promise<Customer> {
      const [row] = await database.insert(customers).values(data).returning()
      if (!row) throw new Error('Falha ao inserir cliente: nenhuma linha retornada.')
      return toCustomer(row)
    },

    async findById(id: string): Promise<Customer | null> {
      const [row] = await database.select().from(customers).where(eq(customers.id, id)).limit(1)
      return row ? toCustomer(row) : null
    },

    async findMany(query: ListCustomersQuery): Promise<Customer[]> {
      const rows = await database
        .select()
        .from(customers)
        .where(searchCondition(query.search))
        .orderBy(desc(customers.createdAt), desc(customers.id))
        .limit(query.limit)
        .offset((query.page - 1) * query.limit)
      return rows.map(toCustomer)
    },

    async count(search?: string): Promise<number> {
      const [result] = await database
        .select({ total: sql<number>`count(*)::int` })
        .from(customers)
        .where(and(searchCondition(search)))
      return result?.total ?? 0
    },

    async update(id: string, data: UpdateCustomerInput): Promise<Customer | null> {
      const [row] = await database
        .update(customers)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(customers.id, id))
        .returning()
      return row ? toCustomer(row) : null
    },

    async delete(id: string): Promise<boolean> {
      const rows = await database
        .delete(customers)
        .where(eq(customers.id, id))
        .returning({ id: customers.id })
      return rows.length > 0
    },
  }
}
