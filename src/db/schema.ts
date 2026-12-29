// Schema do banco de dados (Drizzle ORM): define a tabela `customers` e seus tipos derivados.
import { index, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core'

export const customers = pgTable(
  'customers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 120 }).notNull(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    phone: varchar('phone', { length: 30 }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).defaultNow().notNull(),
  },
  (table) => [index('customers_created_at_idx').on(table.createdAt)],
)

/** Registro de cliente retornado pelo banco. */
export type CustomerRow = typeof customers.$inferSelect
/** Dados necessários para inserir um novo cliente. */
export type NewCustomerRow = typeof customers.$inferInsert
