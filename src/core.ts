/**
 * clj-std/core
 *
 * Clojure core standard library for TypeScript/ES6.
 *
 * Design choices:
 *  - Plain JS objects / arrays / Map / Set as collection types — full JSON /
 *    existing-code interoperability.
 *  - Immer `produce` for all structural updates: structural sharing, frozen
 *    output, zero external mutation.
 *  - LazySeq (cached generator) for seq producers: range, iterate, cycle,
 *    repeat, map, filter, etc.
 *  - Curried single-collection arity for map/filter/etc. so they compose
 *    naturally inside `pipe`.
 *  - `Reduced` for early termination in reduce.
 *  - Keyword interning so kw('foo') === kw('foo').
 */

import { produce, enableMapSet } from 'immer'
import { Reduced, LazySeq } from './types'
import type { Seqable, AnyMap, ObjMap, DeepGet, DeepSet } from './types'

// Enable Immer Map/Set support once at module init.
enableMapSet()

// Re-export the primitive types so consumers import from one place.
export { Reduced, LazySeq }
export type { Seqable, AnyMap, ObjMap, DeepGet, DeepSet }

// ─── Internal helpers ────────────────────────────────────────────────────────

/** Normalise any Seqable to an Iterable (never null). */
function _iter<T>(coll: Seqable<T>): Iterable<T> {
  if (coll == null) return [] as unknown as Iterable<T>
  return coll as Iterable<T>
}

/** Convert a map key to a plain string for object storage. */
function _ks(k: unknown): string {
  return String(k)
}

/** True if x is an ES6 Map. */
const _isESMap = (x: unknown): x is Map<unknown, unknown> => x instanceof Map

// ─── Predicates ──────────────────────────────────────────────────────────────

export const isNil = (x: unknown): x is null | undefined => x == null
export const isSome = (x: unknown): boolean => x != null
export const isTrue = (x: unknown): x is true => x === true
export const isFalse = (x: unknown): x is false => x === false
// Numeric predicates are typed (x: number) — mirrors Clojure where odd?/even?/pos?
// only accept numbers. This lets TypeScript infer T through filter/map/pipe without
// needing explicit generic annotations.
export const isZero = (x: number): boolean => x === 0
export const isPos  = (x: number): boolean => x > 0
export const isNeg  = (x: number): boolean => x < 0
export const isEven = (x: number): boolean => x % 2 === 0
export const isOdd  = (x: number): boolean => x % 2 !== 0
export const isString = (x: unknown): x is string => typeof x === 'string'
export const isNumber = (x: unknown): x is number => typeof x === 'number'
export const isInteger = (x: unknown): x is number => Number.isInteger(x)
export const isBoolean = (x: unknown): x is boolean => typeof x === 'boolean'
export const isFn = (x: unknown): x is (...args: unknown[]) => unknown =>
  typeof x === 'function'
export const isVector = (x: unknown): x is unknown[] => Array.isArray(x)
export const isMap = (x: unknown): boolean =>
  x != null &&
  typeof x === 'object' &&
  !Array.isArray(x) &&
  !(x instanceof Set) &&
  !(x instanceof Map) &&
  !(x instanceof LazySeq)
export const isSet = (x: unknown): x is Set<unknown> => x instanceof Set
export const isLazySeq = (x: unknown): x is LazySeq<unknown> => x instanceof LazySeq
export const isColl = (x: unknown): boolean =>
  isVector(x) || isMap(x) || isSet(x) || isLazySeq(x) || x instanceof Map
export const isSeqable = (x: unknown): boolean =>
  isColl(x) || isString(x) || isNil(x)

export const not = (x: unknown): boolean => !x
export const identical = (x: unknown, y: unknown): boolean => x === y

/** Deep value equality (collections compared structurally). */
export function equals(x: unknown, y: unknown): boolean {
  if (x === y) return true
  if (x == null || y == null) return x === y
  if (Array.isArray(x) && Array.isArray(y)) {
    if (x.length !== y.length) return false
    for (let i = 0; i < x.length; i++) if (!equals(x[i], y[i])) return false
    return true
  }
  if (x instanceof Set && y instanceof Set) {
    if (x.size !== y.size) return false
    for (const v of x) if (!y.has(v)) return false
    return true
  }
  if (x instanceof Map && y instanceof Map) {
    if (x.size !== y.size) return false
    for (const [k, v] of x) if (!equals(v, y.get(k))) return false
    return true
  }
  if (isMap(x) && isMap(y)) {
    const xk = Object.keys(x as object)
    const yk = Object.keys(y as object)
    if (xk.length !== yk.length) return false
    for (const k of xk) {
      if (!equals((x as ObjMap)[k], (y as ObjMap)[k])) return false
    }
    return true
  }
  return false
}

// ─── Collection constructors ─────────────────────────────────────────────────

/** Creates a frozen vector (array). */
export const vec = <T>(coll?: Seqable<T>): readonly T[] => {
  if (coll == null) return Object.freeze([]) as readonly T[]
  if (Array.isArray(coll)) return Object.freeze([...coll]) as readonly T[]
  return Object.freeze(Array.from(_iter(coll))) as readonly T[]
}

/** Creates a frozen vector from variadic args. */
export const vector = <T>(...args: T[]): readonly T[] =>
  Object.freeze([...args]) as readonly T[]

/** Creates a frozen map from alternating key/value args. */
export function hashMap(): Readonly<Record<string, never>>
export function hashMap<V>(...kvs: unknown[]): Readonly<ObjMap<V>>
export function hashMap<V>(...kvs: unknown[]): Readonly<ObjMap<V>> {
  if (kvs.length % 2 !== 0) throw new Error('hashMap requires even number of args')
  const m: ObjMap<V> = {}
  for (let i = 0; i < kvs.length; i += 2) m[_ks(kvs[i])] = kvs[i + 1] as V
  return Object.freeze(m)
}

/** Creates a frozen Set. */
export const hashSet = <T>(...xs: T[]): ReadonlySet<T> =>
  Object.freeze(new Set(xs)) as ReadonlySet<T>

/** Creates a frozen Map sorted by key (uses JS Map with insertion-sort). */
export function sortedMap<V>(...kvs: unknown[]): ReadonlyMap<string, V> {
  if (kvs.length % 2 !== 0) throw new Error('sortedMap requires even number of args')
  const entries: [string, V][] = []
  for (let i = 0; i < kvs.length; i += 2) entries.push([_ks(kvs[i]), kvs[i + 1] as V])
  entries.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)
  return Object.freeze(new Map(entries)) as ReadonlyMap<string, V>
}

/** Creates a frozen sorted Set. */
export const sortedSet = <T>(...xs: T[]): ReadonlySet<T> =>
  Object.freeze(new Set([...xs].sort((a: unknown, b: unknown) =>
    String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0
  ))) as ReadonlySet<T>

// ─── Seq primitives ──────────────────────────────────────────────────────────

/**
 * Returns the seq of `coll`, or undefined if empty / nil.
 * For lazy seqs returns the LazySeq itself (does not force).
 */
export function seq<T>(coll: Seqable<T>): Iterable<T> | undefined {
  if (coll == null) return undefined
  if (typeof coll === 'string') return coll.length === 0 ? undefined : (coll as unknown as Iterable<T>)
  if (coll instanceof LazySeq) return coll.isEmpty ? undefined : coll
  if (Array.isArray(coll)) return coll.length === 0 ? undefined : coll
  // Generic iterable — peek one element to check emptiness
  const it = (coll as Iterable<T>)[Symbol.iterator]()
  const head = it.next()
  if (head.done) return undefined
  // Re-wrap so the first element isn't lost
  return (function* () { yield head.value as T; yield* { [Symbol.iterator]: () => it } })()
}

/** Returns the first element, or undefined if empty/nil. */
export function first<T>(coll: Seqable<T>): T | undefined {
  if (coll == null) return undefined
  if (typeof coll === 'string') return coll[0] as unknown as T | undefined
  if (Array.isArray(coll)) return coll.length > 0 ? (coll[0] as T) : undefined
  if (coll instanceof LazySeq) return coll.nth(0)
  for (const x of coll as Iterable<T>) return x
  return undefined
}

/** Returns the second element, or undefined. */
export const second = <T>(coll: Seqable<T>): T | undefined => nth(coll, 1)

/** first of first */
export const ffirst = <T>(coll: Seqable<Seqable<T>>): T | undefined =>
  first(first(coll))

/** next of first */
export const nfirst = <T>(coll: Seqable<Seqable<T>>): readonly T[] | undefined =>
  next(first(coll))

/** first of next */
export const fnext = <T>(coll: Seqable<T>): T | undefined => first(next(coll))

/** next of next */
export const nnext = <T>(coll: Seqable<T>): readonly T[] | undefined =>
  next(next(coll))

/**
 * Returns everything after the first element as a frozen array.
 * Returns [] (not null) when empty — matches Clojure rest semantics.
 */
export function rest<T>(coll: Seqable<T>): readonly T[] {
  if (coll == null) return Object.freeze([]) as readonly T[]
  if (typeof coll === 'string') return Object.freeze(Array.from(coll.slice(1))) as unknown as readonly T[]
  if (Array.isArray(coll)) return Object.freeze(coll.slice(1)) as readonly T[]
  if (coll instanceof LazySeq) return Object.freeze(coll.realizeAll().slice(1)) as readonly T[]
  const arr = Array.from(coll as Iterable<T>)
  return Object.freeze(arr.slice(1)) as readonly T[]
}

/**
 * Like rest but returns undefined when the result would be empty.
 * Matches Clojure next semantics.
 */
export function next<T>(coll: Seqable<T>): readonly T[] | undefined {
  const r = rest(coll)
  return r.length === 0 ? undefined : r
}

/** Returns the last element, or undefined. O(n). */
export function last<T>(coll: Seqable<T>): T | undefined {
  if (coll == null) return undefined
  if (Array.isArray(coll)) return coll.length > 0 ? (coll[coll.length - 1] as T) : undefined
  if (coll instanceof LazySeq) {
    const a = coll.realizeAll()
    return a.length > 0 ? a[a.length - 1] : undefined
  }
  let result: T | undefined
  for (const x of coll as Iterable<T>) result = x
  return result
}

/** Returns all but the last element as a frozen array, or undefined for single-element/empty. */
export function butlast<T>(coll: Seqable<T>): readonly T[] | undefined {
  const a = Array.from(_iter(coll))
  return a.length <= 1 ? undefined : Object.freeze(a.slice(0, -1)) as readonly T[]
}

/** Returns the nth element (0-indexed), or notFound (default undefined). */
export function nth<T>(coll: Seqable<T>, n: number, notFound?: T): T | undefined {
  if (coll == null) return notFound
  if (typeof coll === 'string') return n < coll.length ? (coll[n] as unknown as T) : notFound
  if (Array.isArray(coll)) return n < coll.length ? (coll[n] as T) : notFound
  if (coll instanceof LazySeq) return coll.nth(n) ?? notFound
  let i = 0
  for (const x of coll as Iterable<T>) {
    if (i++ === n) return x
  }
  return notFound
}

/** Returns the number of items. Forces lazy seqs. Accepts plain objects (counts keys). */
export function count(coll: Seqable<unknown> | object | null | undefined): number {
  if (coll == null) return 0
  if (typeof coll === 'string') return coll.length
  if (Array.isArray(coll)) return coll.length
  if (coll instanceof LazySeq) return coll.realizeAll().length
  if (coll instanceof Set || coll instanceof Map) return coll.size
  if (isMap(coll)) return Object.keys(coll as object).length
  let n = 0
  for (const _ of coll as Iterable<unknown>) n++
  return n
}

/** Returns true if coll has no items. */
export const isEmpty = (coll: Seqable<unknown>): boolean => count(coll) === 0

/** Returns undefined for non-empty coll, else the coll itself. */
export const empty = <T>(coll: Seqable<T>): Seqable<T> | undefined =>
  isEmpty(coll) ? undefined : coll

/**
 * peek — for arrays returns last element (efficient), for lists returns first.
 * Returns undefined if empty.
 */
export const peek = <T>(coll: readonly T[]): T | undefined =>
  Array.isArray(coll) && coll.length > 0 ? (coll[coll.length - 1] as T) : undefined

/**
 * pop — for arrays removes the last element (efficient).
 * Returns a new frozen array.
 */
export const pop = <T>(coll: readonly T[]): readonly T[] => {
  if (!Array.isArray(coll) || coll.length === 0)
    throw new Error('pop called on empty collection')
  return Object.freeze(coll.slice(0, -1)) as readonly T[]
}

// ─── conj / cons / into ──────────────────────────────────────────────────────

/**
 * conj — adds items to a collection.
 * - Vector: appends to end.
 * - Set / Map: as in Clojure (set adds item, map conj-s a [k v] pair or another map).
 */
export function conj<T>(coll: null | undefined, ...xs: T[]): readonly T[]
export function conj<T>(coll: readonly T[], ...xs: T[]): readonly T[]
export function conj<T>(coll: Set<T>, ...xs: T[]): ReadonlySet<T>
export function conj<V>(coll: ObjMap<V>, ...kvPairs: ObjMap<V>[]): Readonly<ObjMap<V>>
export function conj(coll: unknown, ...xs: unknown[]): unknown {
  if (coll == null) return Object.freeze([...xs])
  if (Array.isArray(coll)) return Object.freeze([...coll, ...xs])
  if (coll instanceof Set) {
    return produce(coll, (d: Set<unknown>) => { for (const x of xs) d.add(x) })
  }
  if (isMap(coll)) {
    return produce(coll as ObjMap, (d: ObjMap) => {
      for (const x of xs) {
        if (isMap(x)) Object.assign(d, x)
        else if (Array.isArray(x) && x.length === 2) d[_ks(x[0])] = x[1]
      }
    })
  }
  return Object.freeze([...(_iter(coll as Seqable<unknown>)), ...xs])
}

/**
 * cons — prepends x to a sequence, returning a new frozen array.
 */
export const cons = <T>(x: T, coll: Seqable<T>): readonly T[] =>
  Object.freeze([x, ...Array.from(_iter(coll))]) as readonly T[]

/**
 * into — pours all items from `from` into `to`.
 * - to is a vector: appends.
 * - to is a set: adds items.
 * - to is a map: expects [k, v] pairs or maps.
 */
export function into<T>(to: readonly T[], from: Seqable<T>): readonly T[]
export function into<T>(to: Set<T>, from: Seqable<T>): ReadonlySet<T>
export function into<V>(to: ObjMap<V>, from: Seqable<[string, V]>): Readonly<ObjMap<V>>
export function into(to: unknown, from: unknown): unknown {
  return (conj as (...a: unknown[]) => unknown)(to, ...Array.from(_iter(from as Seqable<unknown>)))
}

// ─── Map operations ───────────────────────────────────────────────────────────

/**
 * get — returns value at key, or notFound (default undefined).
 * Works on plain objects, ES6 Maps, arrays (numeric index), and Sets (membership check).
 * Infers the value type from the collection and key when both are statically known.
 */
export function get<T>(m: readonly T[], key: number): T | undefined
export function get<T>(m: readonly T[], key: number, notFound: T): T
export function get<K, V>(m: ReadonlyMap<K, V> | Map<K, V>, key: K): V | undefined
export function get<K, V>(m: ReadonlyMap<K, V> | Map<K, V>, key: K, notFound: V): V
export function get<T>(m: ReadonlySet<T> | Set<T>, key: T): T | undefined
export function get<T extends Record<string, unknown>, K extends keyof T>(m: T | null | undefined, key: K): T[K] | undefined
export function get<T extends Record<string, unknown>, K extends keyof T>(m: T | null | undefined, key: K, notFound: NonNullable<T[K]>): NonNullable<T[K]>
export function get<V>(m: ObjMap<V> | null | undefined, key: unknown, notFound?: V): V | undefined
export function get(m: any, key: any, notFound?: any): any {
  if (m == null) return notFound
  if (m instanceof Map) return m.has(key) ? m.get(key) : notFound
  if (m instanceof Set) return m.has(key) ? key : notFound
  if (Array.isArray(m)) {
    const i = key as number
    return i >= 0 && i < m.length ? m[i] : notFound
  }
  const k = _ks(key)
  return k in (m as object) ? (m as Record<string, unknown>)[k] : notFound
}

/**
 * getIn — nested get.
 * `(getIn m [:a :b :c])` → `m[:a][:b][:c]`
 * Infers the return type from the literal path when keys are passed as a tuple literal.
 */
export function getIn<T, const P extends readonly (string | number | symbol)[]>(
  m: T, keys: P, notFound?: unknown
): DeepGet<T, P> | undefined
export function getIn(m: unknown, keys: unknown[], notFound?: unknown): unknown
export function getIn(m: unknown, keys: unknown[], notFound?: unknown): unknown {
  let cur: unknown = m
  for (const k of keys) {
    if (cur == null) return notFound
    cur = get(cur as ObjMap, k)
  }
  return cur ?? notFound
}

/**
 * assoc — returns a new map with key set to val.
 * Accepts alternating key/val pairs: assoc(m, k1, v1, k2, v2, ...)
 * Single k/v call on a typed object infers the precise merged return type.
 * Multi-pair or ObjMap fallback returns Readonly<ObjMap<V>>.
 */
export function assoc<T extends object, K extends string, V>(m: T, key: K, val: V): Readonly<Omit<T, K> & Record<K, V>>
export function assoc<K, V>(m: Map<K, V>, ...kvs: unknown[]): ReadonlyMap<K, V>
export function assoc<V>(m: ObjMap<V> | null | undefined, ...kvs: unknown[]): Readonly<ObjMap<V>>
export function assoc<V>(
  m: ObjMap<V> | Map<unknown, V> | null | undefined,
  ...kvs: unknown[]
): Readonly<ObjMap<V>> | ReadonlyMap<unknown, V> {
  if (kvs.length === 0) return (m ?? {}) as Readonly<ObjMap<V>>
  if (kvs.length % 2 !== 0) throw new Error('assoc expects even number of key/value args')

  if (m instanceof Map) {
    return produce(m, (d: Map<unknown, V>) => {
      for (let i = 0; i < kvs.length; i += 2) d.set(kvs[i], kvs[i + 1] as V)
    }) as ReadonlyMap<unknown, V>
  }

  return produce(m ?? {}, (d: ObjMap<V>) => {
    for (let i = 0; i < kvs.length; i += 2) d[_ks(kvs[i])] = kvs[i + 1] as V
  }) as Readonly<ObjMap<V>>
}

/**
 * assocIn — nested assoc.
 * `assocIn(m, [':a', ':b'], v)` → sets `m[:a][:b] = v`
 * Infers the precise return type from the literal path and value type.
 */
export function assocIn<T, const P extends readonly (string | number | symbol)[], V>(
  m: T, keys: P, val: V
): DeepSet<NonNullable<T>, P, V>
export function assocIn(m: unknown, keys: unknown[], v: unknown): unknown
export function assocIn(m: unknown, [k, ...ks]: unknown[], v: unknown): unknown {
  if (ks.length === 0) return assoc(m as ObjMap, k, v)
  const nested = get(m as ObjMap, k) ?? {}
  return assoc(m as ObjMap, k, assocIn(nested, ks, v))
}

/**
 * dissoc — returns a new map without the given key(s).
 * Infers Omit<T, K> return type when keys are statically known.
 */
export function dissoc<T extends object, K extends keyof T & string>(m: T, ...keys: K[]): Readonly<Omit<T, K>>
export function dissoc<V>(m: ObjMap<V> | null | undefined, ...keys: unknown[]): Readonly<ObjMap<V>>
export function dissoc(m: any, ...keys: unknown[]): any {
  if (m == null || keys.length === 0) return Object.freeze({ ...(m ?? {}) })
  return produce(m, (d: Record<string, unknown>) => {
    for (const k of keys) delete d[_ks(k)]
  })
}

/**
 * update — applies f to the value at key, returns new map.
 * `update(m, k, f, ...extraArgs)` → `assoc(m, k, f(get(m, k), ...extraArgs))`
 * Infers the return type from the key and transform function when both are statically known.
 */
export function update<T extends object, K extends keyof T>(
  m: T, key: K, f: (v: T[K] | undefined) => T[K]
): Readonly<T>
export function update<T extends object, K extends keyof T, V>(
  m: T, key: K, f: (v: T[K] | undefined) => V
): Readonly<Omit<T, K> & Record<K & string, V>>
export function update<V>(
  m: ObjMap<V>, key: unknown, f: (v: V | undefined, ...args: unknown[]) => V, ...args: unknown[]
): Readonly<ObjMap<V>>
export function update(m: any, key: any, f: any, ...args: any[]): any {
  return assoc(m, key, f(get(m, key), ...args))
}

/**
 * updateIn — nested update.
 */
export function updateIn(
  m: unknown,
  keys: unknown[],
  f: (v: unknown, ...args: unknown[]) => unknown,
  ...args: unknown[]
): unknown {
  const [k, ...ks] = keys
  if (ks.length === 0)
    return assoc(m as ObjMap, k, f(get(m as ObjMap, k), ...args))
  return assoc(m as ObjMap, k,
    updateIn(get(m as ObjMap, k) ?? {}, ks, f, ...args))
}

/** merge — right-biased merge of any number of maps. */
export function merge<V>(...maps: (ObjMap<V> | null | undefined)[]): Readonly<ObjMap<V>> | undefined {
  const nonNil = maps.filter(m => m != null) as ObjMap<V>[]
  if (nonNil.length === 0) return undefined
  return produce({} as ObjMap<V>, (d: ObjMap<V>) => {
    for (const m of nonNil) Object.assign(d, m)
  }) as Readonly<ObjMap<V>>
}

/** mergeWith — like merge, but uses f to combine duplicate keys. */
export function mergeWith<V>(
  f: (existing: V, incoming: V) => V,
  ...maps: (ObjMap<V> | null | undefined)[]
): Readonly<ObjMap<V>> | undefined {
  const nonNil = maps.filter(m => m != null) as ObjMap<V>[]
  if (nonNil.length === 0) return undefined
  return produce({} as ObjMap<V>, (d: ObjMap<V>) => {
    for (const m of nonNil) {
      for (const k of Object.keys(m)) {
        d[k] = k in d ? f(d[k], m[k]) : m[k]
      }
    }
  }) as Readonly<ObjMap<V>>
}

/** returns the keys of a map as a frozen array. */
export const keys = <V>(m: ObjMap<V> | Map<unknown, V> | null | undefined): readonly unknown[] => {
  if (m == null) return Object.freeze([])
  if (_isESMap(m)) return Object.freeze(Array.from(m.keys()))
  return Object.freeze(Object.keys(m as object))
}

/** Returns the vals of a map as a frozen array. */
export const vals = <V>(m: ObjMap<V> | Map<unknown, V> | null | undefined): readonly V[] => {
  if (m == null) return Object.freeze([])
  if (_isESMap(m)) return Object.freeze(Array.from(m.values())) as readonly V[]
  return Object.freeze(Object.values(m as object)) as readonly V[]
}

/** Returns the map entry [key, val] for key, or undefined. */
export function findEntry<V>(m: ObjMap<V> | null | undefined, key: unknown): readonly [string, V] | undefined {
  if (m == null) return undefined
  const k = _ks(key)
  return k in (m as object) ? Object.freeze([k, (m as ObjMap<V>)[k]]) as readonly [string, V] : undefined
}

/** Returns true if the map/set/vector contains the key/index/value. */
export function contains(
  coll: ObjMap | Map<unknown, unknown> | Set<unknown> | readonly unknown[] | null | undefined,
  key: unknown,
): boolean {
  if (coll == null) return false
  if (coll instanceof Map) return coll.has(key)
  if (coll instanceof Set) return coll.has(key)
  if (Array.isArray(coll)) {
    const i = key as number
    return Number.isInteger(i) && i >= 0 && i < coll.length
  }
  return _ks(key) in (coll as object)
}

/** Returns a new map containing only the given keys. */
export function selectKeys<V>(m: ObjMap<V> | null | undefined, ks: Seqable<unknown>): Readonly<ObjMap<V>> {
  if (m == null) return Object.freeze({}) as Readonly<ObjMap<V>>
  return produce({} as ObjMap<V>, (d: ObjMap<V>) => {
    for (const k of _iter(ks)) {
      const ks_ = _ks(k)
      if (ks_ in (m as object)) d[ks_] = m[ks_]
    }
  }) as Readonly<ObjMap<V>>
}

/** Returns a new map with f applied to each value. */
export function mapVals<V, U>(f: (v: V) => U, m: ObjMap<V>): Readonly<ObjMap<U>> {
  return produce({} as ObjMap<U>, (d: ObjMap<U>) => {
    for (const k of Object.keys(m as object)) d[k] = f((m as ObjMap<V>)[k])
  }) as Readonly<ObjMap<U>>
}

/** Returns a new map with f applied to each key. */
export function mapKeys<V>(f: (k: string) => string, m: ObjMap<V>): Readonly<ObjMap<V>> {
  return produce({} as ObjMap<V>, (d: ObjMap<V>) => {
    for (const k of Object.keys(m as object)) d[f(k)] = (m as ObjMap<V>)[k]
  }) as Readonly<ObjMap<V>>
}

/** reduceKv — like reduce but iterates map entries as (acc, key, val). */
export function reduceKv<V, Acc>(
  f: (acc: Acc, k: string, v: V) => Acc,
  init: Acc,
  m: ObjMap<V> | null | undefined,
): Acc {
  if (m == null) return init
  let acc = init
  for (const k of Object.keys(m as object)) acc = f(acc, k, (m as ObjMap<V>)[k])
  return acc
}

// ─── Set operations ───────────────────────────────────────────────────────────

/** disj — removes items from a Set. */
export function disj<T>(s: Set<T> | null | undefined, ...xs: T[]): ReadonlySet<T> {
  if (s == null) return Object.freeze(new Set<T>()) as ReadonlySet<T>
  return produce(s, (d: Set<T>) => { for (const x of xs) d.delete(x) }) as ReadonlySet<T>
}

// ─── Higher-order sequence functions ─────────────────────────────────────────

/**
 * map — returns a LazySeq of f applied to each element.
 * Single-arity returns a curried function for use inside `pipe`.
 */
export function map<T, U>(f: (x: T) => U): (coll: Seqable<T>) => LazySeq<U>
export function map<T, U>(f: (x: T) => U, coll: Seqable<T>): LazySeq<U>
export function map<T, U>(f: (x: T) => U, coll?: Seqable<T>) {
  if (coll === undefined) return (c: Seqable<T>) => map(f, c)
  const captured = coll
  return new LazySeq<U>(function* () { for (const x of _iter(captured)) yield f(x) })
}

/**
 * filter — returns a LazySeq of elements for which pred returns truthy.
 * Single-arity curries.
 */
export function filter<T>(pred: (x: T) => unknown): (coll: Seqable<T>) => LazySeq<T>
export function filter<T>(pred: (x: T) => unknown, coll: Seqable<T>): LazySeq<T>
export function filter<T>(pred: (x: T) => unknown, coll?: Seqable<T>) {
  if (coll === undefined) return (c: Seqable<T>) => filter(pred, c)
  const captured = coll
  return new LazySeq<T>(function* () {
    for (const x of _iter(captured)) if (pred(x)) yield x
  })
}

/** remove — complement of filter. */
export function remove<T>(pred: (x: T) => unknown): (coll: Seqable<T>) => LazySeq<T>
export function remove<T>(pred: (x: T) => unknown, coll: Seqable<T>): LazySeq<T>
export function remove<T>(pred: (x: T) => unknown, coll?: Seqable<T>) {
  if (coll === undefined) return (c: Seqable<T>) => remove(pred, c)
  return filter((x: T) => !pred(x), coll)
}

/**
 * reduce — folds a collection.
 * 2-arity: (f, coll) uses first element as seed.
 * 3-arity: (f, init, coll) uses explicit init.
 * Supports `Reduced` for early termination.
 */
export function reduce<T>(f: (acc: T, x: T) => T | Reduced<T>, coll: Seqable<T>): T
export function reduce<T, U>(f: (acc: U, x: T) => U | Reduced<U>, init: U, coll: Seqable<T>): U
export function reduce<T, U>(
  f: (acc: T | U, x: T) => T | U | Reduced<T | U>,
  initOrColl: T | U | Seqable<T>,
  coll?: Seqable<T>,
): T | U {
  if (coll === undefined) {
    // 2-arity: (f, coll)
    const xs = Array.from(_iter(initOrColl as Seqable<T>))
    if (xs.length === 0) return (f as unknown as () => T)()
    let acc = xs[0]
    for (let i = 1; i < xs.length; i++) {
      const r = (f as (a: T, x: T) => T | Reduced<T>)(acc as T, xs[i] as T)
      if (r instanceof Reduced) return r.value
      acc = r as T
    }
    return acc as T
  }
  // 3-arity: (f, init, coll)
  let acc = initOrColl as U
  for (const x of _iter(coll)) {
    const r = (f as (a: U, x: T) => U | Reduced<U>)(acc, x as T)
    if (r instanceof Reduced) return r.value
    acc = r as U
  }
  return acc
}

/** reduced — wraps a value so reduce terminates early. */
export const reduced = <T>(x: T): Reduced<T> => new Reduced(x)
export const isReduced = (x: unknown): x is Reduced<unknown> => x instanceof Reduced

/** reductions — like reduce but returns a lazy seq of intermediate values. */
export function reductions<T>(f: (acc: T, x: T) => T, coll: Seqable<T>): LazySeq<T>
export function reductions<T, U>(f: (acc: U, x: T) => U, init: U, coll: Seqable<T>): LazySeq<U>
export function reductions<T, U>(
  f: (acc: T | U, x: T) => T | U,
  initOrColl: T | U | Seqable<T>,
  coll?: Seqable<T>,
): LazySeq<T | U> {
  if (coll === undefined) {
    const xs = Array.from(_iter(initOrColl as Seqable<T>))
    return new LazySeq<T>(function* () {
      if (xs.length === 0) return
      let acc = xs[0] as T
      yield acc
      for (let i = 1; i < xs.length; i++) {
        acc = (f as (a: T, x: T) => T)(acc, xs[i] as T)
        yield acc
      }
    })
  }
  const init = initOrColl as U
  const captured = coll
  return new LazySeq<U>(function* () {
    let acc = init
    yield acc
    for (const x of _iter(captured)) {
      acc = (f as (a: U, x: T) => U)(acc, x as T)
      yield acc
    }
  })
}

/** mapcat — map then concat (flatMap). */
export function mapcat<T, U>(f: (x: T) => Seqable<U>): (coll: Seqable<T>) => LazySeq<U>
export function mapcat<T, U>(f: (x: T) => Seqable<U>, coll: Seqable<T>): LazySeq<U>
export function mapcat<T, U>(f: (x: T) => Seqable<U>, coll?: Seqable<T>) {
  if (coll === undefined) return (c: Seqable<T>) => mapcat(f, c)
  const captured = coll
  return new LazySeq<U>(function* () {
    for (const x of _iter(captured)) yield* _iter(f(x))
  })
}

/** concat — lazily concatenates collections. */
export function concat<T>(...colls: Seqable<T>[]): LazySeq<T> {
  return new LazySeq<T>(function* () {
    for (const c of colls) yield* _iter(c)
  })
}

// ─── Slicing ─────────────────────────────────────────────────────────────────

/** take — lazy first n items. */
export function take<T>(n: number): (coll: Seqable<T>) => LazySeq<T>
export function take<T>(n: number, coll: Seqable<T>): LazySeq<T>
export function take<T>(n: number, coll?: Seqable<T>) {
  if (coll === undefined) return (c: Seqable<T>) => take(n, c)
  const captured = coll
  return new LazySeq<T>(function* () {
    let i = 0
    for (const x of _iter(captured)) {
      if (i++ >= n) return
      yield x
    }
  })
}

/** drop — lazy skip first n items. */
export function drop<T>(n: number): (coll: Seqable<T>) => LazySeq<T>
export function drop<T>(n: number, coll: Seqable<T>): LazySeq<T>
export function drop<T>(n: number, coll?: Seqable<T>) {
  if (coll === undefined) return (c: Seqable<T>) => drop(n, c)
  const captured = coll
  return new LazySeq<T>(function* () {
    let i = 0
    for (const x of _iter(captured)) { if (i++ >= n) yield x }
  })
}

/** takeWhile — lazy items while pred is truthy. */
export function takeWhile<T>(pred: (x: T) => unknown): (coll: Seqable<T>) => LazySeq<T>
export function takeWhile<T>(pred: (x: T) => unknown, coll: Seqable<T>): LazySeq<T>
export function takeWhile<T>(pred: (x: T) => unknown, coll?: Seqable<T>) {
  if (coll === undefined) return (c: Seqable<T>) => takeWhile(pred, c)
  const captured = coll
  return new LazySeq<T>(function* () {
    for (const x of _iter(captured)) { if (!pred(x)) return; yield x }
  })
}

/** dropWhile — lazy skip items while pred is truthy. */
export function dropWhile<T>(pred: (x: T) => unknown): (coll: Seqable<T>) => LazySeq<T>
export function dropWhile<T>(pred: (x: T) => unknown, coll: Seqable<T>): LazySeq<T>
export function dropWhile<T>(pred: (x: T) => unknown, coll?: Seqable<T>) {
  if (coll === undefined) return (c: Seqable<T>) => dropWhile(pred, c)
  const captured = coll
  return new LazySeq<T>(function* () {
    let dropping = true
    for (const x of _iter(captured)) {
      if (dropping && pred(x)) continue
      dropping = false
      yield x
    }
  })
}

/** takeLast — returns a frozen array of the last n items. Forces realization. */
export function takeLast<T>(n: number, coll: Seqable<T>): readonly T[] {
  const arr = Array.from(_iter(coll))
  return Object.freeze(arr.slice(Math.max(0, arr.length - n))) as readonly T[]
}

/** dropLast — returns a lazy seq omitting the last n items. */
export function dropLast<T>(n: number, coll: Seqable<T>): LazySeq<T>
export function dropLast<T>(n: number): (coll: Seqable<T>) => LazySeq<T>
export function dropLast<T>(n: number, coll?: Seqable<T>) {
  if (coll === undefined) return (c: Seqable<T>) => dropLast(n, c)
  const arr = Array.from(_iter(coll!))
  return new LazySeq<T>(function* () {
    for (let i = 0; i < arr.length - n; i++) yield arr[i] as T
  })
}

/** splitAt — [take(n), drop(n)]. */
export const splitAt = <T>(n: number, coll: Seqable<T>): [readonly T[], LazySeq<T>] =>
  [vec(take(n, coll)), drop(n, coll)]

/** splitWith — [takeWhile(pred), dropWhile(pred)]. */
export const splitWith = <T>(
  pred: (x: T) => unknown,
  coll: Seqable<T>,
): [LazySeq<T>, LazySeq<T>] => [takeWhile(pred, coll), dropWhile(pred, coll)]

// ─── Searching ───────────────────────────────────────────────────────────────

/**
 * some — returns the first truthy value of (pred x), or undefined.
 * Matches Clojure: `(some pred coll)`.
 */
export function some<T>(pred: (x: T) => unknown, coll: Seqable<T>): unknown {
  for (const x of _iter(coll)) {
    const v = pred(x)
    if (v) return v
  }
  return undefined
}

/** every — returns true if pred is truthy for all items. */
export function every<T>(pred: (x: T) => unknown, coll: Seqable<T>): boolean {
  for (const x of _iter(coll)) if (!pred(x)) return false
  return true
}

/** notEvery — true if pred is not true for at least one item. */
export const notEvery = <T>(pred: (x: T) => unknown, coll: Seqable<T>): boolean =>
  !every(pred, coll)

/** notAny — true if pred is false for all items. */
export const notAny = <T>(pred: (x: T) => unknown, coll: Seqable<T>): boolean =>
  !some(pred, coll)

// ─── Sorting ─────────────────────────────────────────────────────────────────

/** sort — returns a frozen sorted array using natural or custom comparator. */
export function sort<T>(coll: Seqable<T>): readonly T[]
export function sort<T>(comp: (a: T, b: T) => number, coll: Seqable<T>): readonly T[]
export function sort<T>(compOrColl: ((a: T, b: T) => number) | Seqable<T>, coll?: Seqable<T>) {
  if (coll === undefined) {
    const arr = Array.from(_iter(compOrColl as Seqable<T>))
    return Object.freeze(arr.sort()) as readonly T[]
  }
  const comp = compOrColl as (a: T, b: T) => number
  const arr = Array.from(_iter(coll))
  return Object.freeze(arr.sort(comp)) as readonly T[]
}

/** sortBy — sort by keyfn, with optional comparator. */
export function sortBy<T>(keyfn: (x: T) => unknown, coll: Seqable<T>): readonly T[]
export function sortBy<T>(
  keyfn: (x: T) => unknown,
  comp: (a: unknown, b: unknown) => number,
  coll: Seqable<T>,
): readonly T[]
export function sortBy<T>(
  keyfn: (x: T) => unknown,
  compOrColl: ((a: unknown, b: unknown) => number) | Seqable<T>,
  coll?: Seqable<T>,
) {
  const _comp = coll !== undefined
    ? (compOrColl as (a: unknown, b: unknown) => number)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    : (a: any, b: any) => a < b ? -1 : a > b ? 1 : 0
  const _coll = coll !== undefined ? coll : (compOrColl as Seqable<T>)
  const arr = Array.from(_iter(_coll))
  return Object.freeze(arr.sort((a, b) => _comp(keyfn(a), keyfn(b)))) as readonly T[]
}

/** reverse — returns a frozen reversed array. */
export const reverse = <T>(coll: Seqable<T>): readonly T[] =>
  Object.freeze(Array.from(_iter(coll)).reverse()) as readonly T[]

/** shuffle — returns a new array with items in random order (Fisher-Yates). */
export function shuffle<T>(coll: Seqable<T>): readonly T[] {
  const arr = Array.from(_iter(coll))
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j] as T, arr[i] as T]
  }
  return Object.freeze(arr) as readonly T[]
}

// ─── Grouping / Partitioning ──────────────────────────────────────────────────

/** partition — groups n items at a time with step offset. */
export function partition<T>(n: number, coll: Seqable<T>): LazySeq<readonly T[]>
export function partition<T>(n: number, step: number, coll: Seqable<T>): LazySeq<readonly T[]>
export function partition<T>(
  n: number,
  stepOrColl: number | Seqable<T>,
  coll?: Seqable<T>,
): LazySeq<readonly T[]> {
  const step = coll !== undefined ? (stepOrColl as number) : n
  const _coll = coll !== undefined ? coll : (stepOrColl as Seqable<T>)
  return new LazySeq<readonly T[]>(function* () {
    const arr = Array.from(_iter(_coll))
    for (let i = 0; i + n <= arr.length; i += step)
      yield Object.freeze(arr.slice(i, i + n)) as readonly T[]
  })
}

/** partitionAll — like partition but includes incomplete final chunk. */
export function partitionAll<T>(n: number, coll: Seqable<T>): LazySeq<readonly T[]>
export function partitionAll<T>(n: number, step: number, coll: Seqable<T>): LazySeq<readonly T[]>
export function partitionAll<T>(
  n: number,
  stepOrColl: number | Seqable<T>,
  coll?: Seqable<T>,
): LazySeq<readonly T[]> {
  const step = coll !== undefined ? (stepOrColl as number) : n
  const _coll = coll !== undefined ? coll : (stepOrColl as Seqable<T>)
  return new LazySeq<readonly T[]>(function* () {
    const arr = Array.from(_iter(_coll))
    for (let i = 0; i < arr.length; i += step)
      yield Object.freeze(arr.slice(i, i + n)) as readonly T[]
  })
}

/** partitionBy — partitions into runs where f returns the same value. */
export function partitionBy<T>(f: (x: T) => unknown, coll: Seqable<T>): LazySeq<readonly T[]> {
  return new LazySeq<readonly T[]>(function* () {
    let current: T[] = []
    let prevKey: unknown = undefined
    let first = true
    for (const x of _iter(coll)) {
      const k = f(x)
      if (first) { prevKey = k; first = false }
      if (k !== prevKey) { yield Object.freeze([...current]) as readonly T[]; current = [] }
      current.push(x)
      prevKey = k
    }
    if (current.length > 0) yield Object.freeze([...current]) as readonly T[]
  })
}

/** groupBy — returns a map of f(x) → [items with that key]. */
export function groupBy<T, K extends string>(
  f: (x: T) => K,
  coll: Seqable<T>,
): Readonly<ObjMap<readonly T[]>> {
  return produce({} as ObjMap<T[]>, (d: ObjMap<T[]>) => {
    for (const x of _iter(coll)) {
      const k = String(f(x))
      if (!d[k]) d[k] = []
      d[k].push(x)
    }
  }) as Readonly<ObjMap<readonly T[]>>
}

/** frequencies — returns a map of item → count. */
export function frequencies<T>(coll: Seqable<T>): Readonly<ObjMap<number>> {
  return produce({} as ObjMap<number>, (d: ObjMap<number>) => {
    for (const x of _iter(coll)) {
      const k = String(x)
      d[k] = (d[k] ?? 0) + 1
    }
  }) as Readonly<ObjMap<number>>
}

/** distinct — lazy sequence with duplicates removed (by value identity). */
export function distinct<T>(coll: Seqable<T>): LazySeq<T> {
  return new LazySeq<T>(function* () {
    const seen = new Set<unknown>()
    for (const x of _iter(coll)) {
      if (!seen.has(x)) { seen.add(x); yield x }
    }
  })
}

/** flatten — deeply flattens nested arrays (like Clojure flatten). */
export function flatten(coll: Seqable<unknown>): LazySeq<unknown> {
  return new LazySeq<unknown>(function* () {
    for (const x of _iter(coll)) {
      if (Array.isArray(x) || x instanceof LazySeq)
        for (const y of flatten(x as Seqable<unknown>)) yield y
      else yield x
    }
  })
}

/** interleave — interleaves items from two collections. */
export function interleave<A, B>(a: Seqable<A>, b: Seqable<B>): LazySeq<A | B> {
  return new LazySeq<A | B>(function* () {
    const ia = _iter(a)[Symbol.iterator]()
    const ib = _iter(b)[Symbol.iterator]()
    while (true) {
      const ra = ia.next(); if (ra.done) return
      const rb = ib.next(); if (rb.done) return
      yield ra.value; yield rb.value
    }
  })
}

/** interpose — inserts sep between each element. */
export function interpose<T>(sep: T, coll: Seqable<T>): LazySeq<T> {
  return new LazySeq<T>(function* () {
    let first = true
    for (const x of _iter(coll)) {
      if (!first) yield sep
      yield x
      first = false
    }
  })
}

/** zipmap — creates a map from keys and vals collections. */
export function zipmap<V>(ks: Seqable<unknown>, vs: Seqable<V>): Readonly<ObjMap<V>> {
  return produce({} as ObjMap<V>, (d: ObjMap<V>) => {
    const ki = _iter(ks)[Symbol.iterator]()
    const vi = _iter(vs)[Symbol.iterator]()
    while (true) {
      const rk = ki.next(); if (rk.done) break
      const rv = vi.next(); if (rv.done) break
      d[_ks(rk.value)] = rv.value as V
    }
  }) as Readonly<ObjMap<V>>
}

// ─── Lazy producers ───────────────────────────────────────────────────────────

/** range — lazy sequence of numbers. */
export function range(): LazySeq<number>
export function range(end: number): LazySeq<number>
export function range(start: number, end: number, step?: number): LazySeq<number>
export function range(startOrEnd?: number, end?: number, step = 1): LazySeq<number> {
  if (startOrEnd === undefined) {
    // Infinite
    return new LazySeq<number>(function* () { let i = 0; while (true) yield i++ })
  }
  if (end === undefined) {
    const _end = startOrEnd
    return new LazySeq<number>(function* () { for (let i = 0; i < _end; i++) yield i })
  }
  const _start = startOrEnd
  const _end = end
  const _step = step
  return new LazySeq<number>(function* () {
    if (_step > 0) { for (let i = _start; i < _end; i += _step) yield i }
    else if (_step < 0) { for (let i = _start; i > _end; i += _step) yield i }
  })
}

/** repeat — infinite (or bounded) lazy sequence of x. */
export function repeat<T>(x: T): LazySeq<T>
export function repeat<T>(n: number, x: T): LazySeq<T>
export function repeat<T>(nOrX: number | T, x?: T): LazySeq<T> {
  if (x === undefined) {
    const _x = nOrX as T
    return new LazySeq<T>(function* () { while (true) yield _x })
  }
  const n = nOrX as number
  const _x = x
  return new LazySeq<T>(function* () { for (let i = 0; i < n; i++) yield _x })
}

/** iterate — lazy infinite sequence of x, f(x), f(f(x)), ... */
export function iterate<T>(f: (x: T) => T, x: T): LazySeq<T> {
  return new LazySeq<T>(function* () { let cur = x; while (true) { yield cur; cur = f(cur) } })
}

/** cycle — lazy infinite repetition of coll. */
export function cycle<T>(coll: Seqable<T>): LazySeq<T> {
  return new LazySeq<T>(function* () {
    const arr = Array.from(_iter(coll))
    if (arr.length === 0) return
    let i = 0
    while (true) yield arr[i++ % arr.length] as T
  })
}

// ─── Forcing lazy seqs ────────────────────────────────────────────────────────

/** doall — forces a lazy seq and returns it. */
export function doall<T>(coll: LazySeq<T>): LazySeq<T> {
  coll.realizeAll()
  return coll
}

/** dorun — forces a lazy seq for side effects, returns undefined (nil). */
export function dorun(coll: Seqable<unknown>): undefined {
  for (const _ of _iter(coll)) { /* force */ }
  return undefined
}

/** forEach — runs f on each element for side effects, returns undefined (nil). */
export function forEach<T>(f: (x: T) => unknown, coll: Seqable<T>): undefined {
  for (const x of _iter(coll)) f(x)
  return undefined
}

// ─── Function utilities ───────────────────────────────────────────────────────

export const identity = <T>(x: T): T => x
export const constantly = <T>(x: T) => (..._args: unknown[]): T => x
export const complement = <T extends unknown[]>(f: (...args: T) => unknown) =>
  (...args: T): boolean => !f(...args)

/** comp — right-to-left function composition. */
export function comp<A, B>(f1: (a: A) => B): (a: A) => B
export function comp<A, B, C>(f2: (b: B) => C, f1: (a: A) => B): (a: A) => C
export function comp<A, B, C, D>(f3: (c: C) => D, f2: (b: B) => C, f1: (a: A) => B): (a: A) => D
export function comp<A, B, C, D, E>(f4: (d: D) => E, f3: (c: C) => D, f2: (b: B) => C, f1: (a: A) => B): (a: A) => E
export function comp(...fns: ((...args: unknown[]) => unknown)[]): unknown {
  if (fns.length === 0) return identity
  return (x: unknown) => fns.reduceRight((v, f) => f(v), x)
}

/**
 * pipe — left-to-right function composition (Clojure ->>).
 * Single value is piped through each function in order.
 */
export function pipe<A>(a: A): A
export function pipe<A, B>(a: A, f1: (a: A) => B): B
export function pipe<A, B, C>(a: A, f1: (a: A) => B, f2: (b: B) => C): C
export function pipe<A, B, C, D>(a: A, f1: (a: A) => B, f2: (b: B) => C, f3: (c: C) => D): D
export function pipe<A, B, C, D, E>(a: A, f1: (a: A) => B, f2: (b: B) => C, f3: (c: C) => D, f4: (d: D) => E): E
export function pipe<A, B, C, D, E, F>(a: A, f1: (a: A) => B, f2: (b: B) => C, f3: (c: C) => D, f4: (d: D) => E, f5: (e: E) => F): F
export function pipe<A, B, C, D, E, F, G>(a: A, f1: (a: A) => B, f2: (b: B) => C, f3: (c: C) => D, f4: (d: D) => E, f5: (e: E) => F, f6: (f: F) => G): G
export function pipe<A, B, C, D, E, F, G, H>(a: A, f1: (a: A) => B, f2: (b: B) => C, f3: (c: C) => D, f4: (d: D) => E, f5: (e: E) => F, f6: (f: F) => G, f7: (g: G) => H): H
export function pipe(a: unknown, ...fns: ((x: unknown) => unknown)[]): unknown {
  return fns.reduce((v, f) => f(v), a)
}

/**
 * thread — Clojure -> (thread-first) where each fn receives value as first arg.
 * Works naturally with curried unary functions.
 */
export const thread = pipe

/** partial — partial application (left-to-right). */
export function partial<T extends unknown[], R>(
  f: (...args: T) => R,
  ...partialArgs: Partial<T>
): (...remainingArgs: unknown[]) => R {
  return (...remainingArgs: unknown[]) =>
    f(...([...partialArgs, ...remainingArgs] as T))
}

/**
 * juxt — applies each fn to the same argument and returns a frozen tuple of results.
 * `juxt(f, g, h)(x)` → `[f(x), g(x), h(x)]`
 *
 * Typed with overloads so TypeScript infers A and every return type without
 * any explicit generic annotation at the call site.
 */
export function juxt<A, R1>(
  f1: (x: A) => R1,
): (x: A) => readonly [R1]
export function juxt<A, R1, R2>(
  f1: (x: A) => R1, f2: (x: A) => R2,
): (x: A) => readonly [R1, R2]
export function juxt<A, R1, R2, R3>(
  f1: (x: A) => R1, f2: (x: A) => R2, f3: (x: A) => R3,
): (x: A) => readonly [R1, R2, R3]
export function juxt<A, R1, R2, R3, R4>(
  f1: (x: A) => R1, f2: (x: A) => R2, f3: (x: A) => R3, f4: (x: A) => R4,
): (x: A) => readonly [R1, R2, R3, R4]
export function juxt<A, R1, R2, R3, R4, R5>(
  f1: (x: A) => R1, f2: (x: A) => R2, f3: (x: A) => R3, f4: (x: A) => R4, f5: (x: A) => R5,
): (x: A) => readonly [R1, R2, R3, R4, R5]
export function juxt<A>(...fns: ((x: A) => unknown)[]): (x: A) => readonly unknown[] {
  return (x: A) => Object.freeze(fns.map(f => f(x)))
}

/** memoize — returns a memoized version of f. */
export function memoize<T extends unknown[], R>(f: (...args: T) => R): (...args: T) => R {
  const cache = new Map<string, R>()
  return (...args: T): R => {
    const k = JSON.stringify(args)
    if (cache.has(k)) return cache.get(k)!
    const r = f(...args)
    cache.set(k, r)
    return r
  }
}

/**
 * fnil — wraps f so that any null/undefined arg is replaced by the given default.
 */
export function fnil<T extends unknown[], R>(
  f: (...args: T) => R,
  ...defaults: Partial<T>
): (...args: (T[number] | null | undefined)[]) => R {
  return (...args) =>
    f(...(args.map((a, i) => a ?? defaults[i]) as T))
}

/** everyPred — returns a fn that is true only if all preds return true. */
export const everyPred = <T>(...preds: ((x: T) => unknown)[]) =>
  (x: T): boolean => preds.every(p => p(x))

/** someFn — returns a fn that returns the first truthy pred result. */
export const someFn = <T>(...preds: ((x: T) => unknown)[]) =>
  (x: T): unknown => {
    for (const p of preds) { const r = p(x); if (r) return r }
    return false
  }

/** apply — calls f with args array (optionally with leading fixed args). */
export function apply<T extends unknown[], R>(
  f: (...args: T) => R,
  args: unknown[],
): R
export function apply<T extends unknown[], R>(
  f: (...args: T) => R,
  ...argsAndFinal: unknown[]
): R
export function apply<T extends unknown[], R>(
  f: (...args: T) => R,
  ...argsAndFinal: unknown[]
): R {
  const last_ = argsAndFinal[argsAndFinal.length - 1]
  const leading = argsAndFinal.slice(0, -1)
  const trailing = Array.isArray(last_) ? last_ : Array.from(_iter(last_ as Seqable<unknown>))
  return f(...([...leading, ...trailing] as T))
}

// ─── Atom ─────────────────────────────────────────────────────────────────────

export interface IAtom<T> {
  deref(): T
  reset(newVal: T): T
  swap(f: (val: T, ...args: unknown[]) => T, ...args: unknown[]): T
  addWatch(key: string, f: (key: string, oldVal: T, newVal: T) => void): void
  removeWatch(key: string): void
}

class Atom<T> implements IAtom<T> {
  private _val: T
  private _watches = new Map<string, (key: string, oldVal: T, newVal: T) => void>()

  constructor(init: T) { this._val = init }

  deref(): T { return this._val }

  reset(newVal: T): T {
    const old = this._val
    this._val = newVal
    this._watches.forEach((f, k) => f(k, old, newVal))
    return newVal
  }

  swap(f: (val: T, ...args: unknown[]) => T, ...args: unknown[]): T {
    return this.reset(f(this._val, ...args))
  }

  addWatch(key: string, f: (key: string, oldVal: T, newVal: T) => void): void {
    this._watches.set(key, f)
  }

  removeWatch(key: string): void {
    this._watches.delete(key)
  }
}

/** Creates a new atom with initial value. */
export const atom = <T>(init: T): IAtom<T> => new Atom(init)
/** Dereferences an atom (returns its current value). */
export const deref = <T>(a: IAtom<T>): T => a.deref()
/** Resets an atom to a new value, returns the new value. */
export const reset = <T>(a: IAtom<T>, val: T): T => a.reset(val)
/** Applies f to the atom's current value and sets the result. */
export const swap = <T>(a: IAtom<T>, f: (val: T, ...args: unknown[]) => T, ...args: unknown[]): T =>
  a.swap(f, ...args)

// ─── Math ─────────────────────────────────────────────────────────────────────

export const inc = (n: number): number => n + 1
export const dec = (n: number): number => n - 1
export const abs = Math.abs
export const mod = (n: number, d: number): number => ((n % d) + d) % d
export const quot = (n: number, d: number): number => Math.trunc(n / d)
export const rem = (n: number, d: number): number => n % d
export const max = (...ns: number[]): number => Math.max(...ns)
export const min = (...ns: number[]): number => Math.min(...ns)
export const gcd = (a: number, b: number): number => b === 0 ? Math.abs(a) : gcd(b, a % b)
export const lcm = (a: number, b: number): number => Math.abs(a * b) / gcd(a, b)

// ─── String ───────────────────────────────────────────────────────────────────

/** str — converts all args to strings and concatenates them. Nil → ''. */
export const str = (...args: unknown[]): string =>
  args.map(x => x == null ? '' : String(x)).join('')

/** subs — substring (like Clojure subs). */
export const subs = (s: string, start: number, end?: number): string =>
  end !== undefined ? s.slice(start, end) : s.slice(start)

// ─── Printing ─────────────────────────────────────────────────────────────────

const _pr = (x: unknown): string => {
  if (x == null) return 'nil'
  if (typeof x === 'string') return `"${x}"`
  if (Array.isArray(x)) return `[${x.map(_pr).join(' ')}]`
  if (x instanceof Set) return `#{${Array.from(x).map(_pr).join(' ')}}`
  if (x instanceof Map) return `{${Array.from(x.entries()).map(([k, v]) => `${_pr(k)} ${_pr(v)}`).join(', ')}}`
  if (isMap(x)) return `{${Object.entries(x as object).map(([k, v]) => `${_pr(k)} ${_pr(v)}`).join(', ')}}`
  return String(x)
}

export const prStr = (...args: unknown[]): string => args.map(_pr).join(' ')
export const pr = (...args: unknown[]): void => { console.log(_pr(args.length === 1 ? args[0] : args)) }
export const println = (...args: unknown[]): void => console.log(...args.map(x => x == null ? 'nil' : String(x)))
export const prn = (...args: unknown[]): void => console.log(prStr(...args))
