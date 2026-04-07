/**
 * Type-level smoke tests — these compile-time assertions verify inference.
 * Runtime values don't matter; if this file type-checks, inference works.
 */
import { describe, it, expectTypeOf } from 'vitest'
import {
  get, getIn, assoc, assocIn, dissoc, update, juxt, pipe
} from '../src/core'

const user = { name: 'Alice', score: 10 }
const db = { user: { address: { city: 'NYC', zip: '10001' } } }

describe('type inference', () => {
  it('get infers from typed object', () => {
    expectTypeOf(get(user, 'name')).toEqualTypeOf<string | undefined>()
    expectTypeOf(get(user, 'score')).toEqualTypeOf<number | undefined>()
  })

  it('get infers from array', () => {
    expectTypeOf(get([1, 2, 3], 0)).toEqualTypeOf<number | undefined>()
  })

  it('get infers from Map', () => {
    const m = new Map<string, number>([['a', 1]])
    expectTypeOf(get(m, 'a')).toEqualTypeOf<number | undefined>()
  })

  it('assoc single pair infers merged type', () => {
    const u2 = assoc(user, 'score', 99)
    expectTypeOf(u2.name).toEqualTypeOf<string>()
    expectTypeOf(u2.score).toEqualTypeOf<number>()
  })

  it('dissoc infers Omit type', () => {
    const u2 = dissoc(user, 'score')
    expectTypeOf(u2.name).toEqualTypeOf<string>()
    // @ts-expect-error — score removed
    u2.score
  })

  it('update infers return type', () => {
    const u2 = update(user, 'score', (v: number | undefined) => (v ?? 0) + 1)
    expectTypeOf(u2.score).toEqualTypeOf<number>()
    expectTypeOf(u2.name).toEqualTypeOf<string>()
  })

  it('getIn infers DeepGet path', () => {
    expectTypeOf(getIn(db, ['user', 'address', 'city'])).toEqualTypeOf<string | undefined>()
    // unknown path → unknown | undefined
    expectTypeOf(getIn(db, ['user', 'nope'])).toEqualTypeOf<unknown>()
  })

  it('assocIn infers DeepSet path', () => {
    const db2 = assocIn(db, ['user', 'address', 'city'], 'LA')
    expectTypeOf(db2.user.address.city).toEqualTypeOf<string>()
  })

  it('juxt returns tuple', () => {
    const f = juxt((x: number) => x * 2, (x: number) => String(x))
    expectTypeOf(f(5)).toEqualTypeOf<readonly [number, string]>()
  })

  it('pipe threads types', () => {
    const result = pipe(
      [1, 2, 3],
      (xs) => xs.filter(x => x > 1),
      (xs) => xs.length,
    )
    expectTypeOf(result).toEqualTypeOf<number>()
  })
})
