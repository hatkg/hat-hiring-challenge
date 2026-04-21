import type { DomainEvent } from './DomainEvent.js'

export interface IDomainEventPublisher {
  publish(event: DomainEvent): Promise<void>
}
