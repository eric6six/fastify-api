// Conexão com o PostgreSQL: cria o pool do `pg` e a instância tipada do Drizzle ORM.
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { env } from '../env/index.js'
import * as schema from './schema.js'

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
})

/** Cliente Drizzle com o schema tipado (habilita `db.query` e inferência de tipos). */
export const db = drizzle(pool, { schema })

/** Fecha o pool de conexões durante o desligamento gracioso da aplicação. */
export async function closeDatabase(): Promise<void> {
  await pool.end()
}
