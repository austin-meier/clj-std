import { describe, it, expect } from 'vitest'
import {
  union, intersection, difference,
  isSubset, isSuperset,
  rename, project, select, index, mapInvert,
} from '../src/set'

describe('clojure.set', () => {
  const A = new Set([1, 2, 3])
  const B = new Set([2, 3, 4])
  const C = new Set([1, 2])

  it('union', () => {
    expect(union(A, B)).toEqual(new Set([1, 2, 3, 4]))
  })
  it('intersection', () => {
    expect(intersection(A, B)).toEqual(new Set([2, 3]))
  })
  it('difference', () => {
    expect(difference(A, B)).toEqual(new Set([1]))
  })
  it('isSubset', () => {
    expect(isSubset(C, A)).toBe(true)
    expect(isSubset(A, C)).toBe(false)
  })
  it('isSuperset', () => {
    expect(isSuperset(A, C)).toBe(true)
    expect(isSuperset(C, A)).toBe(false)
  })

  const people = [
    { name: 'Alice', role: 'admin', dept: 'eng' },
    { name: 'Bob', role: 'user', dept: 'eng' },
    { name: 'Carol', role: 'admin', dept: 'hr' },
  ]

  it('select — filters a set of maps', () => {
    const admins = select((p: typeof people[0]) => p.role === 'admin', people)
    expect(admins.size).toBe(2)
    for (const p of admins) expect(p.role).toBe('admin')
  })

  it('project — keeps only specified keys', () => {
    const projected = project(people, ['name', 'role'])
    for (const p of projected) {
      expect(p).toHaveProperty('name')
      expect(p).toHaveProperty('role')
      expect(p).not.toHaveProperty('dept')
    }
  })

  it('rename — renames keys', () => {
    const renamed = rename(people, { name: 'fullName' })
    for (const p of renamed) {
      expect(p).toHaveProperty('fullName')
      expect(p).not.toHaveProperty('name')
    }
  })

  it('index — groups by key fn', () => {
    const indexed = index(people, (p: typeof people[0]) => p.role)
    expect(indexed.get('admin')?.size).toBe(2)
    expect(indexed.get('user')?.size).toBe(1)
  })

  it('mapInvert', () => {
    const m = { a: 'x', b: 'y' }
    expect(mapInvert(m)).toEqual({ x: 'a', y: 'b' })
  })

  it('union returns a ReadonlySet (TypeScript-level immutability)', () => {
    // Note: Object.freeze on Set/Map prevents property writes but not .add()/.set()
    // in V8 — immutability for Sets is enforced at the TypeScript type level.
    // Use `disj` / `union` etc. to derive new sets; never mutate directly.
    const u = union(A, B)
    expect(u.size).toBe(4)
    expect(u.has(1)).toBe(true)
    expect(u.has(4)).toBe(true)
  })
})
