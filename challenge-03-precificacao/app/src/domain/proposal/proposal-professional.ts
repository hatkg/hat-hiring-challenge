import type { PricingTableEntry } from '../pricing/pricing-table-entry';
import { DomainRuleError } from '../shared/errors';
import type { Money } from '../shared/money';
import type { Seniority } from './enums';

export interface ProposalProfessionalProps {
  id: string;
  name: string;
  seniority: Seniority;
  estimatedHours: number;
}

export class ProposalProfessional {
  public readonly id: string;
  public readonly name: string;
  public readonly seniority: Seniority;
  public readonly estimatedHours: number;

  public constructor(props: ProposalProfessionalProps) {
    if (!props.name.trim()) {
      throw new DomainRuleError('O nome do profissional e obrigatorio.');
    }

    if (props.estimatedHours <= 0) {
      throw new DomainRuleError('Cada profissional precisa ter horas estimadas maiores que zero.', {
        professionalName: props.name,
      });
    }

    this.id = props.id;
    this.name = props.name;
    this.seniority = props.seniority;
    this.estimatedHours = props.estimatedHours;
  }

  public calculateCost(pricing: PricingTableEntry): Money {
    return pricing.hourlyCost.multiply(this.estimatedHours);
  }

  public calculateGrossPrice(pricing: PricingTableEntry): Money {
    return pricing.hourlyPrice.multiply(this.estimatedHours);
  }
}
