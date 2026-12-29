// Testes unitários das regras de negócio do serviço de clientes (sem HTTP e sem banco).
import { beforeEach, describe, expect, it } from 'vitest'
import { BadRequestError, NotFoundError } from '../src/shared/errors/app-error.js'
import { createCustomerService } from '../src/modules/customers/customers.service.js'
import { InMemoryCustomerRepository } from './helpers/in-memory-customer-repository.js'

describe('CustomerService', () => {
  let repository: InMemoryCustomerRepository
  let service: ReturnType<typeof createCustomerService>

  beforeEach(() => {
    repository = new InMemoryCustomerRepository()
    service = createCustomerService(repository)
  })

  it('normaliza nome, e-mail e telefone na criação', async () => {
    const customer = await service.create({
      name: '  Ana Silva  ',
      email: '  ANA@EXAMPLE.COM ',
      phone: '   ',
    })

    expect(customer.name).toBe('Ana Silva')
    expect(customer.email).toBe('ana@example.com')
    expect(customer.phone).toBeNull()
  })

  it('calcula a paginação corretamente', async () => {
    await service.create({ name: 'A', email: 'a@example.com' })
    await service.create({ name: 'B', email: 'b@example.com' })
    await service.create({ name: 'C', email: 'c@example.com' })

    const result = await service.list({ page: 2, limit: 2 })

    expect(result.data).toHaveLength(1)
    expect(result.meta).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 })
  })

  it('rejeita atualização sem campos', async () => {
    await expect(service.update('00000000-0000-4000-8000-000000000000', {})).rejects.toBeInstanceOf(
      BadRequestError,
    )
  })

  it('lança NotFoundError quando o cliente não existe', async () => {
    await expect(service.findById('00000000-0000-4000-8000-000000000000')).rejects.toBeInstanceOf(
      NotFoundError,
    )
    await expect(service.remove('00000000-0000-4000-8000-000000000000')).rejects.toBeInstanceOf(
      NotFoundError,
    )
  })

  it('não sobrescreve o telefone quando ele não é enviado no PATCH', async () => {
    const created = await service.create({ name: 'Ana', email: 'ana@example.com', phone: '11999999999' })
    const updated = await service.update(created.id, { name: 'Ana Maria' })

    expect(updated.name).toBe('Ana Maria')
    expect(updated.phone).toBe('11999999999')
  })
})
