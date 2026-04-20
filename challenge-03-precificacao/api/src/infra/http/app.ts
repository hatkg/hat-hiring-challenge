import fastifyCors from '@fastify/cors'
import fastifySwagger from '@fastify/swagger'
import fastifySwaggerUi from '@fastify/swagger-ui'
import Fastify, { type FastifyInstance } from 'fastify'
import { buildContainer, type ContainerOptions } from './container.js'
import { registerProposalRoutes } from './routes/proposals.routes.js'

export async function buildApp(opts: ContainerOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({ logger: true })

  await app.register(fastifyCors, { origin: true, credentials: true })

  await app.register(fastifySwagger, {
    openapi: {
      info: {
        title: 'HAT — Pricing Engine',
        description:
          'Proposal pricing engine with cascading discount rules and state machine.',
        version: '0.1.0',
      },
    },
  })
  await app.register(fastifySwaggerUi, { routePrefix: '/docs' })

  const deps = buildContainer(opts)
  await registerProposalRoutes(app, deps)

  app.get('/health', async () => ({ status: 'ok', challenge: '03-precificacao' }))

  return app
}
