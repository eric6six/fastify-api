// Validação e tipagem das variáveis de ambiente: falha cedo (fail-fast) se a configuração estiver inválida.
import 'dotenv/config'
import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['dev', 'test', 'prod']).default('dev'),
  PORT: z.coerce.number().int().positive().max(65535).default(3333),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL é obrigatória').url('DATABASE_URL deve ser uma URL válida'),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('Variáveis de ambiente inválidas:', z.flattenError(parsed.error).fieldErrors)
  throw new Error('Configuração de ambiente inválida. Verifique o arquivo .env.')
}

/** Configuração validada e fortemente tipada da aplicação. */
export const env = parsed.data
