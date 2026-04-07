# clj-std

Clojure's core library for TypeScript. Same functions, same semantics.

The idea is that Clojure's approach to data — immutable values, lazy sequences, pure transforms threaded together — works just as well in TypeScript. There's no reason to give that up when crossing runtimes. Everything runs on plain JS types (arrays, objects, Maps, Sets), so it's fully JSON-compatible and plays nicely with existing code.

```typescript
import { pipe, frequencies, sortBy } from 'clj-std'

const words = 'the quick brown fox jumps over the lazy dog the fox'.split(' ')

const topThree = pipe(
  words,
  frequencies,
  Object.entries,
  xs => sortBy(([, n]) => -(n as number), xs),
  xs => xs.slice(0, 3),
)
// [['the', 3], ['fox', 2], ['brown', 1]]
```

## Install

```
npm install clj-std
```

## Examples

- [pipeline.ts](./examples/pipeline.ts) — map, filter, reduce, groupBy, pipe
- [lazy.ts](./examples/lazy.ts) — range, iterate, cycle, infinite sequences
- [maps.ts](./examples/maps.ts) — assoc, dissoc, update, getIn, assocIn, merge
- [state.ts](./examples/state.ts) — atom, swap, watches
- [functions.ts](./examples/functions.ts) — comp, partial, juxt, memoize, fnil
- [game-of-life.ts](./examples/game-of-life.ts) — Conway's Game of Life (`npx tsx examples/game-of-life.ts`)

## Collections

| Clojure | clj-std |
|---|---|
| `[1 2 3]` vector | `readonly number[]` |
| `{:a 1}` map | `Readonly<Record<string, unknown>>` |
| `#{1 2}` set | `ReadonlySet<number>` |
| lazy-seq | `LazySeq<T>` |

All operations return new frozen values. Immer handles structural sharing under the hood.

## Differences from Clojure

**No Keyword or Symbol types.** Use plain strings. If you want the `:name` convention, just use `':name'` as a string — it's already what Clojure stores under the hood.

**`pipe` is `->>`.** Left-to-right, thread-last. `comp` is right-to-left like Clojure's `comp`.

**Lazy seqs are cached.** A `LazySeq` can be traversed multiple times safely — realized values are stored. This differs from Clojure where seqs are held weakly, but is more practical in JS.

**Curried collection arity.** `map(f)` returns `(coll) => LazySeq` so it composes naturally inside `pipe`.

```typescript
pipe(
  range(1, 11),
  filter((n: number) => n % 2 === 0),
  map((n: number) => n * n),
  vec,
)
// [4, 16, 36, 64, 100]
```

## Modules

```typescript
import { ... } from 'clj-std'         // clojure.core
import { ... } from 'clj-std/string'  // clojure.string
import { ... } from 'clj-std/set'     // clojure.set
```
