export class Money {
  private constructor(private readonly cents: number) {}

  static fromFloat(value: number): Money {
    return new Money(Math.round(value * 100))
  }

  static fromCents(cents: number): Money {
    return new Money(Math.trunc(cents))
  }

  static zero(): Money {
    return new Money(0)
  }

  add(other: Money): Money {
    return new Money(this.cents + other.cents)
  }

  subtract(other: Money): Money {
    return new Money(this.cents - other.cents)
  }

  multiply(factor: number): Money {
    return new Money(Math.round(this.cents * factor))
  }

  applyDiscount(pct: number): Money {
    return this.multiply(1 - pct / 100)
  }

  toFloat(): number {
    return this.cents / 100
  }

  get value(): number {
    return this.cents
  }

  equals(other: Money): boolean {
    return this.cents === other.cents
  }
}
