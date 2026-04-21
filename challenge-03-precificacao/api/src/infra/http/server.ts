import { buildApp } from './app.js'

async function start(): Promise<void> {
  const app = await buildApp()
  const port = Number(process.env.PORT ?? 3000)
  try {
    await app.listen({ host: '0.0.0.0', port })
  } catch (err) {
    app.log.error(err)
    process.exit(1)
  }
}

void start()
