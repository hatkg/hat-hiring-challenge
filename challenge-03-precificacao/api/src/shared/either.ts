export type Either<L, R> = Left<L, R> | Right<L, R>

export class Left<L, R> {
  readonly _tag = 'Left' as const
  constructor(readonly value: L) {}

  isLeft(): this is Left<L, R> {
    return true
  }

  isRight(): this is Right<L, R> {
    return false
  }

  map<B>(_fn: (r: R) => B): Either<L, B> {
    return new Left<L, B>(this.value)
  }

  flatMap<L2, B>(_fn: (r: R) => Either<L2, B>): Either<L | L2, B> {
    return new Left<L | L2, B>(this.value)
  }
}

export class Right<L, R> {
  readonly _tag = 'Right' as const
  constructor(readonly value: R) {}

  isLeft(): this is Left<L, R> {
    return false
  }

  isRight(): this is Right<L, R> {
    return true
  }

  map<B>(fn: (r: R) => B): Either<L, B> {
    return new Right<L, B>(fn(this.value))
  }

  flatMap<L2, B>(fn: (r: R) => Either<L2, B>): Either<L | L2, B> {
    return fn(this.value)
  }
}

export const left = <L, R = never>(value: L): Either<L, R> => new Left<L, R>(value)
export const right = <R, L = never>(value: R): Either<L, R> => new Right<L, R>(value)
