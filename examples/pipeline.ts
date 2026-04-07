/**
 * Data pipeline
 *
 * The bread and butter: transform a collection through a series of steps.
 * pipe() is ->> (thread-last).
 */

import {
  pipe, map, filter, reduce, groupBy, sortBy,
  frequencies, mapVals, vec, count, get,
} from '../src/core'

// ─── word frequency ───────────────────────────────────────────────────────────

const words = 'the quick brown fox jumps over the lazy dog the fox'.split(' ')

const topWords = pipe(
  words,
  frequencies,                              // { the: 3, fox: 2, ... }
  Object.entries,
  xs => sortBy(([, n]) => -(n as number), xs),
  take3 => vec(take3).slice(0, 3),          // top 3
)

console.log('top words:', topWords)
// [ ['the', 3], ['fox', 2], ['brown', 1] ]  (brown is first alphabetically among 1s)


// ─── orders ───────────────────────────────────────────────────────────────────

type Order = { customer: string; item: string; amount: number }

const orders: Order[] = [
  { customer: 'alice', item: 'book', amount: 12 },
  { customer: 'bob',   item: 'pen',  amount: 2  },
  { customer: 'alice', item: 'pen',  amount: 4  },
  { customer: 'alice', item: 'book', amount: 8  },
  { customer: 'bob',   item: 'book', amount: 15 },
]

// Total spend per customer
const totals = pipe(
  orders,
  xs => groupBy(o => o.customer, xs),
  g  => mapVals(os => reduce((sum, o) => sum + o.amount, 0, os), g),
)

console.log('totals:', totals)
// { alice: 24, bob: 17 }

// Customers who spent more than 20
const bigSpenders = pipe(
  Object.entries(totals),
  filter(([, total]) => (total as number) > 20),
  map(([customer]) => customer),
  vec,
)

console.log('big spenders:', bigSpenders)
// ['alice']


// ─── stats ────────────────────────────────────────────────────────────────────

const amounts = map(o => o.amount, orders)
const total   = reduce((a, b) => a + b, 0, amounts)
const avg     = total / count(orders)

console.log(`total: ${total}, avg: ${avg.toFixed(2)}`)
// total: 41, avg: 8.20
