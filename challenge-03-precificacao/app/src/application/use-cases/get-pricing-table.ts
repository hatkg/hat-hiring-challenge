import { type Either, left, right } from '../../domain/shared/either';
import { AppError, InfrastructureError } from '../../domain/shared/errors';
import type { PricingTableEntryDto } from '../dto/proposal-dto';
import type { PricingTableRepository } from '../ports/pricing-table-repository';
import { toPricingTableDto } from './proposal-presenter';

export class GetPricingTableUseCase {
  public constructor(private readonly pricingTableRepository: PricingTableRepository) {}

  public async execute(): Promise<Either<AppError, PricingTableEntryDto[]>> {
    try {
      const pricingEntries = await this.pricingTableRepository.getCurrentTable();
      return right(pricingEntries.map(toPricingTableDto));
    } catch (error) {
      if (error instanceof AppError) {
        return left(error);
      }

      return left(
        new InfrastructureError('Falha ao buscar tabela de precos.', { cause: String(error) }),
      );
    }
  }
}
