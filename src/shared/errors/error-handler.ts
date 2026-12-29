// Tratamento global de erros: converte falhas de validação, domínio, PostgreSQL e inesperadas no formato único da API.
import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify'
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod'
import { AppError } from './app-error.js'

/** Converte `instancePath` do Fastify (ex.: `/email`) em caminho legível (ex.: `email`). */
function toFieldPath(instancePath: string): string {
  return instancePath.replace(/^\//, '').replace(/\//g, '.') || 'body'
}

/** Envia um erro no formato `{ code, message, details? }`. */
function sendError(
  reply: FastifyReply,
  statusCode: number,
  code: string,
  message: string,
  details?: unknown,
): void {
  const payload: { code: string; message: string; details?: unknown } = { code, message }
  if (details !== undefined) payload.details = details
  reply.code(statusCode).send(payload)
}

/** Error handler registrado na instância do Fastify. */
export function errorHandler(error: FastifyError, request: FastifyRequest, reply: FastifyReply): void {
  // 1) Falhas de validação dos schemas Zod retornam todos os problemas de uma vez (400).
  if (hasZodFastifySchemaValidationErrors(error)) {
    const details = error.validation.map((issue) => ({
      path: toFieldPath(issue.instancePath ?? ''),
      message: issue.message ?? 'Valor inválido.',
    }))
    sendError(reply, 400, 'VALIDATION_ERROR', 'Os dados enviados são inválidos.', details)
    return
  }

  // 2) Erros de domínio lançados pela camada de serviço.
  if (error instanceof AppError) {
    sendError(reply, error.statusCode, error.code, error.message, error.details)
    return
  }

  // 3) Violação de constraint UNIQUE do PostgreSQL (e-mail duplicado).
  const pgErrorCode = (error as FastifyError & { code?: string }).code
  if (pgErrorCode === '23505') {
    sendError(reply, 409, 'EMAIL_ALREADY_EXISTS', 'Já existe um cliente cadastrado com este e-mail.')
    return
  }

  // 4) Demais erros HTTP 4xx (JSON malformado, content-type inválido, etc.).
  if (error.statusCode && error.statusCode >= 400 && error.statusCode < 500) {
    sendError(reply, error.statusCode, 'BAD_REQUEST', error.message)
    return
  }

  // 5) Erro inesperado: registra o stack no log e nunca expõe detalhes internos ao cliente.
  request.log.error(error)
  sendError(reply, 500, 'INTERNAL_SERVER_ERROR', 'Erro interno do servidor.')
}
