import { Decimal } from 'decimal.js';

import { ValidationError } from './errors';

export class Money {
  private constructor(private readonly amount: Decimal) {}

  public static zero(): Money {
    return new Money(new Decimal(0));
  }

  public static from(value: Decimal.Value): Money {
    const amount = new Decimal(value);

    if (!amount.isFinite() || amount.isNegative()) {
      throw new ValidationError('Valor monetario invalido.', { value: value.toString() });
    }

    return new Money(amount.toDecimalPlaces(2, Decimal.ROUND_HALF_UP));
  }

  public add(other: Money): Money {
    return Money.from(this.amount.add(other.amount));
  }

  public subtract(other: Money): Money {
    const result = this.amount.sub(other.amount);

    if (result.isNegative()) {
      throw new ValidationError('Operacao monetaria resultou em valor negativo.');
    }

    return Money.from(result);
  }

  public multiply(multiplier: Decimal.Value): Money {
    return Money.from(this.amount.mul(multiplier));
  }

  public percentageDiscount(discountPercentage: Decimal.Value): Money {
    const factor = new Decimal(1).sub(new Decimal(discountPercentage).div(100));
    return Money.from(this.amount.mul(factor));
  }

  public divideBy(other: Money): Decimal {
    if (other.amount.isZero()) {
      throw new ValidationError('Nao e possivel dividir por zero.');
    }

    return this.amount.div(other.amount);
  }

  public isZero(): boolean {
    return this.amount.isZero();
  }

  public toDecimal(): Decimal {
    return this.amount;
  }

  public toNumber(): number {
    return this.amount.toNumber();
  }

  public toString(): string {
    return this.amount.toFixed(2);
  }
}
