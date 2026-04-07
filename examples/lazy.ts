/**
 * Lazy sequences
 *
 * range, iterate, cycle, repeat all return LazySeq — values are computed
 * on demand and cached, so you can traverse the same seq multiple times.
 */

import { range, iterate, cycle, repeat, take, drop, map, filter, vec, first, nth } from '../src/core'


// ─── range ────────────────────────────────────────────────────────────────────

vec(range(5))          // [0, 1, 2, 3, 4]
vec(range(2, 8))       // [2, 3, 4, 5, 6, 7]
vec(range(0, 1, 0.25)) // [0, 0.25, 0.5, 0.75]


// ─── infinite sequences ───────────────────────────────────────────────────────

// Fibonacci — iterate over pairs, pluck the first element
const fibs = map(
  ([a]: [number, number]) => a,
  iterate(([a, b]: [number, number]) => [b, a + b], [0, 1]),
)

vec(take(10, fibs))
// [0, 1, 1, 2, 3, 5, 8, 13, 21, 34]

console.log('fib(30):', nth(fibs, 30))
// 832040


// ─── iterate ──────────────────────────────────────────────────────────────────

// Collatz sequence from n until it reaches 1
function collatz(n: number): number[] {
  const seq = iterate((x: number) => x % 2 === 0 ? x / 2 : 3 * x + 1, n)
  const steps: number[] = []
  for (const x of seq) {
    steps.push(x)
    if (x === 1) break
  }
  return steps
}

console.log('collatz(27) length:', collatz(27).length)
// 112 steps


// ─── cycle / repeat ───────────────────────────────────────────────────────────

vec(take(7, cycle([1, 2, 3])))
// [1, 2, 3, 1, 2, 3, 1]

vec(take(4, repeat('na')))
// ['na', 'na', 'na', 'na']


// ─── lazy pipeline ────────────────────────────────────────────────────────────

// Nothing is computed until vec/first/nth forces it
const evens = filter((n: number) => n % 2 === 0, range(0, 1_000_000))
const bigEvens = filter((n: number) => n > 100, evens)

console.log('first big even:', first(bigEvens))
// 102  — only computed 52 values to get here

console.log('10th big even:', nth(bigEvens, 10))
// 122
