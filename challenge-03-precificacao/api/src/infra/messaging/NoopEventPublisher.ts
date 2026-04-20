import type { DomainEvent } from '../../domain/events/DomainEvent.js'
import type { IDomainEventPublisher } from '../../domain/events/IDomainEventPublisher.js'

export class NoopEventPublisher implements IDomainEventPublisher {
  async publish(_event: DomainEvent): Promise<void> {}
}
