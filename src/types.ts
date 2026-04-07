// ---------------------------------------------------------------------------
// Reduced — signals early termination from reduce
// ---------------------------------------------------------------------------
export class Reduced<T> {
  readonly _type = 'reduced' as const
  constructor(readonly value: T) {}
}

// ---------------------------------------------------------------------------
// LazySeq
//
// Wraps a generator thunk. Values are realized on demand and cached so the
// sequence can be traversed multiple times (like Clojure's lazy-seq).
// ---------------------------------------------------------------------------
export class LazySeq<T> implements Iterable<T> {
  private readonly _thunk: () => Iterator<T>
  private _iter: Iterator<T> | null = null
  private _cache: T[] = []
  private _done = false

  constructor(thunk: () => Iterator<T>) {
    this._thunk = thunk
  }

  private _getIter(): Iterator<T> {
    if (!this._iter) this._iter = this._thunk()
    return this._iter
  }

  /** Advance the generator until cache has at least `n+1` elements or is done. */
  private _advanceTo(n: number): void {
    while (this._cache.length <= n && !this._done) {
      const { value, done } = this._getIter().next()
      if (done) this._done = true
      else this._cache.push(value as T)
    }
  }

  /** Force full realization and return the backing cache array (not a copy). */
  realizeAll(): T[] {
    while (!this._done) {
      const { value, done } = this._getIter().next()
      if (done) this._done = true
      else this._cache.push(value as T)
    }
    return this._cache
  }

  nth(i: number): T | undefined {
    this._advanceTo(i)
    return this._cache[i]
  }

  get isEmpty(): boolean {
    this._advanceTo(0)
    return this._cache.length === 0
  }

  /** O(n) — forces realization of the whole sequence. */
  get size(): number {
    return this.realizeAll().length
  }

  *[Symbol.iterator](): Iterator<T> {
    let i = 0
    while (true) {
      if (i < this._cache.length) {
        yield this._cache[i++]
      } else if (!this._done) {
        const { value, done } = this._getIter().next()
        if (done) { this._done = true; return }
        this._cache.push(value as T)
        yield this._cache[i++]
      } else {
        return
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Shared type aliases
// ---------------------------------------------------------------------------

/** Anything that can be sequenced. Nil-safe. */
export type Seqable<T = unknown> =
  | readonly T[]
  | T[]
  | LazySeq<T>
  | Iterable<T>
  | string
  | null
  | undefined

/** A plain-object map (string/symbol/Keyword keys). */
export type ObjMap<V = unknown> = Record<string, V>

/** Any supported map type. */
export type AnyMap<V = unknown> = ObjMap<V> | Map<unknown, V>

/**
 * Resolves the type at the end of a literal path through a nested object type.
 * Used by getIn for type inference when the path is a const tuple.
 * Falls back to `unknown` for dynamic (non-tuple) paths.
 */
export type DeepGet<T, Path extends readonly unknown[]> =
  Path extends readonly []
    ? T
    : Path extends readonly [infer K, ...infer Rest]
      ? K extends keyof NonNullable<T>
        ? DeepGet<NonNullable<T>[K], Rest>
        : unknown
      : unknown

/**
 * Resolves the type produced by setting a value at the end of a literal path.
 * Used by assocIn for type inference when the path is a const tuple.
 * Falls back to `unknown` for dynamic paths.
 */
export type DeepSet<T, Path extends readonly unknown[], V> =
  Path extends readonly []
    ? V
    : Path extends readonly [infer K, ...infer Rest]
      ? K extends keyof NonNullable<T>
        ? Readonly<{ [Prop in keyof NonNullable<T>]: Prop extends K ? DeepSet<NonNullable<T>[Prop], Rest, V> : NonNullable<T>[Prop] }>
        : Readonly<NonNullable<T> & Record<K & string, DeepSet<Record<string, unknown>, Rest, V>>>
      : unknown
