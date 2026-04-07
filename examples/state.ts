/**
 * Atoms
 *
 * Clojure-style reference type for managed mutable state.
 * swap applies a pure function to the current value and replaces it.
 * Watches fire on every change.
 */

import { atom, deref, swap, reset, assoc, update, get, pipe, map, vec } from '../src/core'


// ─── counter ──────────────────────────────────────────────────────────────────

const counter = atom(0)

swap(counter, n => n + 1)
swap(counter, n => n + 1)
swap(counter, n => n * 10)

console.log(deref(counter))  // 20


// ─── app state ────────────────────────────────────────────────────────────────

type User = { name: string; score: number }
type AppState = { users: User[]; selectedId: number | null }

const state = atom<AppState>({
  users: [
    { name: 'alice', score: 0 },
    { name: 'bob',   score: 0 },
  ],
  selectedId: null,
})

// Watch — fires whenever state changes
state.addWatch('logger', (_key, prev, next) => {
  const prevSelected = prev.selectedId
  const nextSelected = next.selectedId
  if (prevSelected !== nextSelected)
    console.log(`selection: ${prevSelected} → ${nextSelected}`)
})

// Pure transitions
const selectUser = (id: number) =>
  swap(state, s => assoc(s, 'selectedId', id))

const addPoints = (name: string, pts: number) =>
  swap(state, s =>
    update(s, 'users', (users = []) =>
      users.map(u => u.name === name ? assoc(u, 'score', u.score + pts) : u)
    )
  )

selectUser(0)              // logs: selection: null → 0
addPoints('alice', 10)
addPoints('alice', 5)
addPoints('bob', 3)

const scores = pipe(
  deref(state).users,
  map(u => [u.name, u.score] as const),
  vec,
)

console.log('scores:', scores)
// [['alice', 15], ['bob', 3]]


// ─── reset ────────────────────────────────────────────────────────────────────

reset(counter, 0)
console.log(deref(counter))  // 0
