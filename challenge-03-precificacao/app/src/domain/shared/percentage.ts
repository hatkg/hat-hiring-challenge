import { Decimal } from 'decimal.js';

import { ValidationError } from './errors';

export class Percentage {
  private constructor(private readonly value: Decimal) {}

  public static zero(): Percentage {
    return new Percentage(new Decimal(0));
  }

  public static from(value: Decimal.Value): Percentage {
    const percentage = new Decimal(value);

    if (!percentage.isFinite() || percentage.isNegative()) {
      throw new ValidationError('Percentual invalido.', { value: value.toString() });
    }

    return new Percentage(percentage.toDecimalPlaces(2, Decimal.ROUND_HALF_UP));
  }

  public add(other: Percentage): Percentage {
    return Percentage.from(this.value.add(other.value));
  }

  public greaterThan(other: Percentage): boolean {
    return this.value.greaterThan(other.value);
  }

  public greaterThanOrEqual(other: Percentage): boolean {
    return this.value.greaterThanOrEqualTo(other.value);
  }

  public lessThan(other: Percentage): boolean {
    return this.value.lessThan(other.value);
  }

  public lessThanOrEqual(other: Percentage): boolean {
    return this.value.lessThanOrEqualTo(other.value);
  }

  public toDecimal(): Decimal {
    return this.value;
  }

  public toNumber(): number {
    return this.value.toNumber();
  }

  public toString(): string {
    return this.value.toFixed(2);
  }
}
