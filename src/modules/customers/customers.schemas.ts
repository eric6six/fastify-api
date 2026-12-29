// Schemas Zod do recurso /customer: única fonte de verdade para validação, inferência de tipos e OpenAPI.
import { z } from 'zod'

const nameSchema = z
  .string()
  .trim()
  .min(1, 'O nome é obrigatório.')
  .max(120, 'O nome deve ter no máximo 120 caracteres.')

const emailSchema = z
  .email('Informe um e-mail válido.')
  .max(255, 'O e-mail deve ter no máximo 255 caracteres.')
  .toLowerCase()

const phoneSchema = z.string().trim().max(30, 'O telefone deve ter no máximo 30 caracteres.')

/** Corpo para criação de um cliente (`strictObject` rejeita campos desconhecidos). */
export const createCustomerBodySchema = z.strictObject({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema.nullable().optional(),
})

/** Corpo para atualização parcial de um cliente; ao menos um campo deve ser enviado. */
export const updateCustomerBodySchema = z.strictObject({
  name: nameSchema.optional(),
  email: emailSchema.optional(),
  phone: phoneSchema.nullable().optional(),
})

/** Parâmetros de rota: identificador UUID do cliente. */
export const customerParamsSchema = z.object({
  id: z.uuid('O id deve ser um UUID válido.'),
})

/** Query string da listagem: paginação e busca opcional por nome ou e-mail. */
export const listCustomersQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1, 'A página deve ser >= 1.').default(1),
  limit: z.coerce.number().int().min(1, 'O limite deve ser >= 1.').max(100, 'O limite deve ser <= 100.').default(20),
  search: z.string().trim().min(1).max(100).optional(),
})

/** Representação de um cliente na resposta (datas em ISO-8601). */
export const customerResponseSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.email(),
  phone: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

/** Resposta paginada da listagem de clientes. */
export const customerListResponseSchema = z.object({
  data: z.array(customerResponseSchema),
  meta: z.object({
    page: z.number().int(),
    limit: z.number().int(),
    total: z.number().int(),
    totalPages: z.number().int(),
  }),
})

/** Formato único de erro retornado por todos os endpoints. */
export const errorResponseSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.unknown().optional(),
})
