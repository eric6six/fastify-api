// Erros de domínio/aplicação: classes tipadas com status HTTP e código estável para o contrato da API.
/** Erro base da aplicação, serializado de forma consistente pelo error handler global. */
export class AppError extends Error {
  readonly statusCode: number
  readonly code: string
  readonly details?: unknown

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = new.target.name
    this.statusCode = statusCode
    this.code = code
    if (details !== undefined) {
      this.details = details
    }
  }
}

/** Recurso solicitado não existe (404). */
export class NotFoundError extends AppError {
  constructor(message = 'Recurso não encontrado.', code = 'NOT_FOUND') {
    super(404, code, message)
  }
}

/** Violação de regra de unicidade ou conflito de estado (409). */
export class ConflictError extends AppError {
  constructor(message = 'Conflito com o estado atual do recurso.', code = 'CONFLICT') {
    super(409, code, message)
  }
}

/** Entrada inválida detectada pela regra de negócio (400). */
export class BadRequestError extends AppError {
  constructor(message = 'Requisição inválida.', code = 'BAD_REQUEST', details?: unknown) {
    super(400, code, message, details)
  }
}
