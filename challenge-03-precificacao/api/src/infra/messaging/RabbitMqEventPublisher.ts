import type { FastifyBaseLogger } from 'fastify'
import type { DomainEvent } from '../../domain/events/DomainEvent.js'
import type { IDomainEventPublisher } from '../../domain/events/IDomainEventPublisher.js'

type AmqpChannel = {
  assertQueue(
    queue: string,
    options: { durable: boolean },
  ): Promise<unknown>
  sendToQueue(queue: string, content: Buffer, options?: unknown): boolean
  close(): Promise<void>
}

type AmqpConnection = {
  createChannel(): Promise<AmqpChannel>
  close(): Promise<void>
  on(event: 'error' | 'close', cb: (err?: unknown) => void): void
}

type AmqpModule = {
  connect(url: string): Promise<AmqpConnection>
}

export interface RabbitMqPublisherOptions {
  url: string
  queue: string
  logger?: Pick<FastifyBaseLogger, 'info' | 'warn' | 'error'>
}

export class RabbitMqEventPublisher implements IDomainEventPublisher {
  private connection: AmqpConnection | null = null
  private channel: AmqpChannel | null = null
  private connecting: Promise<AmqpChannel> | null = null

  constructor(private readonly opts: RabbitMqPublisherOptions) {}

  async publish(event: DomainEvent): Promise<void> {
    try {
      const channel = await this.getChannel()
      const payload = Buffer.from(
        JSON.stringify({
          name: event.name,
          occurredAt: event.occurredAt.toISOString(),
          payload: event.payload,
        }),
      )
      channel.sendToQueue(this.opts.queue, payload, {
        persistent: true,
        contentType: 'application/json',
      })
      this.opts.logger?.info({ event: event.name, queue: this.opts.queue }, 'domain event published')
    } catch (err) {
      this.opts.logger?.error({ err, event: event.name }, 'failed to publish domain event')
    }
  }

  private async getChannel(): Promise<AmqpChannel> {
    if (this.channel) return this.channel
    if (this.connecting) return this.connecting
    this.connecting = this.connect()
    try {
      this.channel = await this.connecting
      return this.channel
    } finally {
      this.connecting = null
    }
  }

  private async connect(): Promise<AmqpChannel> {
    const amqp = (await import('amqplib')) as unknown as AmqpModule
    const connection = await amqp.connect(this.opts.url)
    connection.on('error', (err) => {
      this.opts.logger?.warn({ err }, 'rabbitmq connection error')
      this.channel = null
      this.connection = null
    })
    connection.on('close', () => {
      this.channel = null
      this.connection = null
    })
    const channel = await connection.createChannel()
    await channel.assertQueue(this.opts.queue, { durable: true })
    this.connection = connection
    return channel
  }

  async close(): Promise<void> {
    try {
      await this.channel?.close()
      await this.connection?.close()
    } catch {
    } finally {
      this.channel = null
      this.connection = null
    }
  }
}
