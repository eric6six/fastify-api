// Ponto de entrada da aplicação: inicia o servidor HTTP e trata o desligamento gracioso (SIGINT/SIGTERM).
import { buildApp } from './app.js'
import { closeDatabase } from './db/index.js'
import { env } from './env/index.js'

async function start(): Promise<void> {
  const app = await buildApp()

  try {
    await app.listen({ host: '0.0.0.0', port: env.PORT })
  } catch (error) {
    app.log.error(error, 'Falha ao iniciar o servidor.')
    await closeDatabase()
    process.exit(1)
  }

  async function shutdown(signal: string): Promise<void> {
    app.log.info({ signal }, 'Encerrando a aplicação...')
    try {
      await app.close()
      await closeDatabase()
      process.exit(0)
    } catch (error) {
      app.log.error(error, 'Erro durante o desligamento.')
      process.exit(1)
    }
  }

  process.once('SIGINT', () => void shutdown('SIGINT'))
  process.once('SIGTERM', () => void shutdown('SIGTERM'))
}

void start()
