// Testes de integração HTTP do recurso /customer via app.inject (sem abrir porta nem conectar ao banco).
import type { FastifyInstance } from 'fastify'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { buildApp } from '../src/app.js'
import { createCustomerService } from '../src/modules/customers/customers.service.js'
import { InMemoryCustomerRepository } from './helpers/in-memory-customer-repository.js'

describe('Rotas /customer', () => {
  let app: FastifyInstance
  let repository: InMemoryCustomerRepository

  beforeEach(async () => {
    repository = new InMemoryCustomerRepository()
    app = await buildApp({
      logger: false,
      customerService: createCustomerService(repository),
    })
    await app.ready()
  })

  afterAll(async () => {
    await app.close()
  })

  it('cria um cliente (201) com cabeçalho Location e x-request-id', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/customer',
      payload: { name: 'João', email: 'joao@example.com', phone: '11988887777' },
    })

    expect(response.statusCode).toBe(201)
    expect(response.headers.location).toBe(`/customer/${response.json().id}`)
    expect(response.headers['x-request-id']).toBeTruthy()
    expect(response.json()).toMatchObject({ name: 'João', email: 'joao@example.com', phone: '11988887777' })
  })

  it('retorna 409 quando o e-mail já está cadastrado', async () => {
    const payload = { name: 'João', email: 'joao@example.com' }
    await app.inject({ method: 'POST', url: '/customer', payload })
    const response = await app.inject({ method: 'POST', url: '/customer', payload })

    expect(response.statusCode).toBe(409)
    expect(response.json()).toMatchObject({ code: 'EMAIL_ALREADY_EXISTS' })
  })

  it('retorna 400 com todos os erros de validação', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/customer',
      payload: { name: '', email: 'invalido', extra: true },
    })

    expect(response.statusCode).toBe(400)
    expect(response.json().code).toBe('VALIDATION_ERROR')
    expect(response.json().details.length).toBeGreaterThanOrEqual(3)
  })

  it('lista com paginação e busca', async () => {
    await app.inject({ method: 'POST', url: '/customer', payload: { name: 'Ana', email: 'ana@example.com' } })
    await app.inject({ method: 'POST', url: '/customer', payload: { name: 'Bruno', email: 'bruno@example.com' } })

    const response = await app.inject({ method: 'GET', url: '/customer?page=1&limit=1&search=ana' })

    expect(response.statusCode).toBe(200)
    expect(response.json().data).toHaveLength(1)
    expect(response.json().data[0].name).toBe('Ana')
    expect(response.json().meta).toEqual({ page: 1, limit: 1, total: 1, totalPages: 1 })
  })

  it('busca por id, retorna 404 para id inexistente e 400 para UUID inválido', async () => {
    const created = await app.inject({
      method: 'POST',
      url: '/customer',
      payload: { name: 'Ana', email: 'ana@example.com' },
    })
    const id = created.json().id

    expect((await app.inject({ method: 'GET', url: `/customer/${id}` })).statusCode).toBe(200)
    expect((await app.inject({ method: 'GET', url: '/customer/nao-e-uuid' })).statusCode).toBe(400)

    const missing = await app.inject({
      method: 'GET',
      url: '/customer/00000000-0000-4000-8000-000000000000',
    })
    expect(missing.statusCode).toBe(404)
    expect(missing.json().code).toBe('CUSTOMER_NOT_FOUND')
  })

  it('atualiza parcialmente (PATCH) e valida corpo vazio', async () => {
    const created = await app.inject({
      method: 'POST',
      url: '/customer',
      payload: { name: 'Ana', email: 'ana@example.com', phone: '11999999999' },
    })
    const id = created.json().id

    const empty = await app.inject({ method: 'PATCH', url: `/customer/${id}`, payload: {} })
    expect(empty.statusCode).toBe(400)
    expect(empty.json().code).toBe('EMPTY_UPDATE')

    const updated = await app.inject({ method: 'PATCH', url: `/customer/${id}`, payload: { name: 'Ana Paula' } })
    expect(updated.statusCode).toBe(200)
    expect(updated.json()).toMatchObject({ name: 'Ana Paula', phone: '11999999999' })
  })

  it('remove o cliente (204) e publica a especificação OpenAPI', async () => {
    const created = await app.inject({
      method: 'POST',
      url: '/customer',
      payload: { name: 'Ana', email: 'ana@example.com' },
    })
    const id = created.json().id

    expect((await app.inject({ method: 'DELETE', url: `/customer/${id}` })).statusCode).toBe(204)
    expect((await app.inject({ method: 'GET', url: `/customer/${id}` })).statusCode).toBe(404)

    const spec = await app.inject({ method: 'GET', url: '/docs/json' })
    expect(spec.statusCode).toBe(200)
    expect(spec.json().openapi).toBe('3.1.0')
    expect(Object.keys(spec.json().paths)).toContain('/customer')
    expect(Object.keys(spec.json().paths)).toContain('/customer/{id}')
  })
})
