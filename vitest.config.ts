// Configuração do Vitest: ambiente Node e variáveis de ambiente determinísticas para os testes.
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://postgres:123456@localhost:5433/fastify-master',
      LOG_LEVEL: 'silent',
    },
  },
})
