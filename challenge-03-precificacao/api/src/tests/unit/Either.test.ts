import { describe, expect, it } from 'vitest'
import { left, right } from '../../shared/either.js'

describe('Either', () => {
  it('right.map transforms value', () => {
    const r = right<number>(2).map((n) => n * 10)
    expect(r.isRight()).toBe(true)
    if (r.isRight()) expect(r.value).toBe(20)
  })

  it('left.map preserves left', () => {
    const r = left<string, number>('err').map((n) => n * 10)
    expect(r.isLeft()).toBe(true)
    if (r.isLeft()) expect(r.value).toBe('err')
  })

  it('flatMap chains right computations', () => {
    const r = right<number>(2).flatMap((n) => right(n + 1))
    expect(r.isRight()).toBe(true)
    if (r.isRight()) expect(r.value).toBe(3)
  })

  it('flatMap short-circuits on left', () => {
    const r = left<string, number>('boom').flatMap((n) => right(n + 1))
    expect(r.isLeft()).toBe(true)
  })
})
