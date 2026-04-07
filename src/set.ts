/**
 * clj-std/set
 *
 * Port of clojure.set — set algebra operations.
 * All operations return frozen ReadonlySets.
 */

/** union — returns the set of all elements in any of the sets. */
export function union<T>(...sets: Iterable<T>[]): ReadonlySet<T> {
  const result = new Set<T>()
  for (const s of sets) for (const x of s) result.add(x)
  return Object.freeze(result) as ReadonlySet<T>
}

/** intersection — returns elements present in ALL sets. */
export function intersection<T>(first: Iterable<T>, ...rest: Iterable<T>[]): ReadonlySet<T> {
  const sets = rest.map(s => s instanceof Set ? s : new Set(s))
  const result = new Set<T>()
  for (const x of first) {
    if (sets.every(s => s.has(x))) result.add(x)
  }
  return Object.freeze(result) as ReadonlySet<T>
}

/** difference — returns elements in the first set not in any subsequent set. */
export function difference<T>(first: Iterable<T>, ...rest: Iterable<T>[]): ReadonlySet<T> {
  const sets = rest.map(s => s instanceof Set ? s : new Set(s))
  const result = new Set<T>()
  for (const x of first) {
    if (sets.every(s => !s.has(x))) result.add(x)
  }
  return Object.freeze(result) as ReadonlySet<T>
}

/** isSubset — returns true if every element of sub is in sup. */
export function isSubset<T>(sub: Iterable<T>, sup: Iterable<T>): boolean {
  const supSet = sup instanceof Set ? sup : new Set(sup)
  for (const x of sub) if (!supSet.has(x)) return false
  return true
}

/** isSuperset — returns true if sup contains every element of sub. */
export const isSuperset = <T>(sup: Iterable<T>, sub: Iterable<T>): boolean =>
  isSubset(sub, sup)

/**
 * rename — returns a new set of maps, renaming keys per kmap.
 * `rename(#{...}, {:old-key :new-key})`
 */
export function rename<T extends Record<string, unknown>>(
  s: Iterable<T>,
  kmap: Record<string, string>,
): ReadonlySet<Readonly<Record<string, unknown>>> {
  const result = new Set<Readonly<Record<string, unknown>>>()
  for (const m of s) {
    const next: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(m)) {
      next[kmap[k] ?? k] = v
    }
    result.add(Object.freeze(next))
  }
  return Object.freeze(result) as ReadonlySet<Readonly<Record<string, unknown>>>
}

/**
 * project — returns a new set of maps, keeping only the given keys.
 */
export function project<T extends Record<string, unknown>>(
  s: Iterable<T>,
  ks: Iterable<string>,
): ReadonlySet<Readonly<Record<string, unknown>>> {
  const keys = Array.from(ks)
  const result = new Set<Readonly<Record<string, unknown>>>()
  for (const m of s) {
    const next: Record<string, unknown> = {}
    for (const k of keys) if (k in m) next[k] = m[k]
    result.add(Object.freeze(next))
  }
  return Object.freeze(result) as ReadonlySet<Readonly<Record<string, unknown>>>
}

/**
 * select — returns a subset of s for which pred returns true.
 */
export function select<T>(pred: (x: T) => boolean, s: Iterable<T>): ReadonlySet<T> {
  const result = new Set<T>()
  for (const x of s) if (pred(x)) result.add(x)
  return Object.freeze(result) as ReadonlySet<T>
}

/**
 * index — returns a map of f(x) → set of items with that key value.
 */
export function index<T>(
  s: Iterable<T>,
  ks: (x: T) => unknown,
): ReadonlyMap<unknown, ReadonlySet<T>> {
  const m = new Map<unknown, Set<T>>()
  for (const x of s) {
    const k = ks(x)
    let bucket = m.get(k)
    if (!bucket) { bucket = new Set(); m.set(k, bucket) }
    bucket.add(x)
  }
  const frozen = new Map<unknown, ReadonlySet<T>>()
  for (const [k, v] of m) frozen.set(k, Object.freeze(v) as ReadonlySet<T>)
  return Object.freeze(frozen) as ReadonlyMap<unknown, ReadonlySet<T>>
}

/**
 * mapInvert — returns a new map with keys and values swapped.
 */
export function mapInvert<K extends string, V extends string>(
  m: Record<K, V>,
): Readonly<Record<V, K>> {
  const result: Record<string, string> = {}
  for (const [k, v] of Object.entries(m)) result[v as string] = k
  return Object.freeze(result) as Readonly<Record<V, K>>
}

/**
 * join — relational join of two sets of maps on the shared keys.
 */
export function joinSets<T extends Record<string, unknown>>(
  xset: Iterable<T>,
  yset: Iterable<T>,
  km?: Record<string, string>,
): ReadonlySet<Readonly<Record<string, unknown>>> {
  const ys = Array.from(yset)
  const result = new Set<Readonly<Record<string, unknown>>>()
  for (const x of xset) {
    for (const y of ys) {
      const merged: Record<string, unknown> = { ...y }
      let match = true
      for (const [xk, xv] of Object.entries(x)) {
        const yk = km ? (km[xk] ?? xk) : xk
        if (yk in y && y[yk] !== xv) { match = false; break }
        merged[yk] = xv
      }
      if (match) result.add(Object.freeze(merged))
    }
  }
  return Object.freeze(result) as ReadonlySet<Readonly<Record<string, unknown>>>
}
