export type Either<L, R> = Left<L, R> | Right<L, R>;

export class Left<L, R> {
  public readonly kind = 'left';

  public constructor(public readonly value: L) {}

  public map<T>(_mapper: (value: R) => T): Either<L, T> {
    return new Left(this.value);
  }

  public flatMap<T>(_mapper: (value: R) => Either<L, T>): Either<L, T> {
    return new Left(this.value);
  }

  public match<T>(handlers: { left: (value: L) => T; right: (value: R) => T }): T {
    return handlers.left(this.value);
  }
}

export class Right<L, R> {
  public readonly kind = 'right';

  public constructor(public readonly value: R) {}

  public map<T>(mapper: (value: R) => T): Either<L, T> {
    return new Right(mapper(this.value));
  }

  public flatMap<T>(mapper: (value: R) => Either<L, T>): Either<L, T> {
    return mapper(this.value);
  }

  public match<T>(handlers: { left: (value: L) => T; right: (value: R) => T }): T {
    return handlers.right(this.value);
  }
}

export const left = <L, R>(value: L): Either<L, R> => new Left(value);
export const right = <L, R>(value: R): Either<L, R> => new Right(value);

export const isLeft = <L, R>(either: Either<L, R>): either is Left<L, R> => either.kind === 'left';
export const isRight = <L, R>(either: Either<L, R>): either is Right<L, R> =>
  either.kind === 'right';
