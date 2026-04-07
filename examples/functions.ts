/**
 * Function utilities
 *
 * comp, pipe, partial, juxt, memoize, fnil — same as Clojure.
 */

import {
  pipe, comp, partial, juxt, memoize, fnil,
  map, filter, remove, vec, range,
} from '../src/core'


// ─── pipe (->>)  ──────────────────────────────────────────────────────────────

pipe(
  range(1, 11),
  filter((n: number) => n % 2 === 0),
  map((n: number) => n * n),
  vec,
)
// [4, 16, 36, 64, 100]


// ─── comp  ────────────────────────────────────────────────────────────────────

const normalize = comp(
  (s: string) => s.trim(),
  (s: string) => s.toLowerCase(),
  (s: string) => s.replace(/\s+/g, '-'),
)

normalize('  Hello World  ')   // 'hello-world'


// ─── partial  ─────────────────────────────────────────────────────────────────

const add = (a: number, b: number, c: number) => a + b + c
const add10 = partial(add, 10)

add10(2, 3)   // 15
add10(0, 0)   // 10


// ─── juxt  ────────────────────────────────────────────────────────────────────

const describe = juxt(
  (s: string) => s.length,
  (s: string) => s.toUpperCase(),
  (s: string) => s.split('').reverse().join(''),
)

describe('hello')
// [5, 'HELLO', 'olleh']  — typed as readonly [number, string, string]

vec(map(describe, ['cat', 'bird', 'elephant']))
// [[3,'CAT','tac'], [4,'BIRD','drib'], [8,'ELEPHANT','tnahpele']]


// ─── memoize  ─────────────────────────────────────────────────────────────────

let calls = 0
const expensiveFib = memoize(function fib(n: number): number {
  calls++
  return n <= 1 ? n : expensiveFib(n - 1) + expensiveFib(n - 2)
})

expensiveFib(30)
console.log('calls for fib(30):', calls)
// 31  — each value computed once


// ─── fnil  ────────────────────────────────────────────────────────────────────

// fnil replaces nil arguments with defaults
const safeDivide = fnil((a: number, b: number) => a / b, 0, 1)

safeDivide(10, 2)          // 5
safeDivide(undefined, 2)   // 0 / 2 = 0
safeDivide(10, undefined)  // 10 / 1 = 10
