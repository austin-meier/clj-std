/**
 * Map operations
 *
 * assoc, dissoc, update, merge, getIn, assocIn — same as Clojure.
 * All operations return new frozen objects; originals are untouched.
 * Types are inferred from the path when using literal keys.
 */

import {
  assoc, dissoc, update, merge,
  get, getIn, assocIn, updateIn,
  keys, vals, selectKeys, mapVals,
  contains, findEntry,
} from '../src/core'


// ─── basics ───────────────────────────────────────────────────────────────────

const user = { name: 'Alice', age: 30, role: 'admin' }

assoc(user, 'age', 31)
// { name: 'Alice', age: 31, role: 'admin' }  — TypeScript infers Readonly<{name:string, age:number, role:string}>

dissoc(user, 'role')
// { name: 'Alice', age: 30 }  — TypeScript infers Readonly<{name:string, age:number}>

update(user, 'age', age => (age ?? 0) + 1)
// { name: 'Alice', age: 31, role: 'admin' }


// ─── nested ───────────────────────────────────────────────────────────────────

const db = {
  users: {
    alice: { score: 10, active: true },
    bob:   { score: 5,  active: false },
  },
}

// getIn infers string from the literal path
const score = getIn(db, ['users', 'alice', 'score'])
// score: number | undefined

assocIn(db, ['users', 'bob', 'active'], true)
// updates bob.active — original db unchanged

updateIn(db, ['users', 'alice', 'score'], (s: unknown) => (s as number) + 5)
// alice.score → 15


// ─── merge ────────────────────────────────────────────────────────────────────

const defaults = { theme: 'light', lang: 'en', notifications: true }
const prefs    = { theme: 'dark', lang: 'fr' }

merge(defaults, prefs)
// { theme: 'dark', lang: 'fr', notifications: true }  — right-biased


// ─── querying ─────────────────────────────────────────────────────────────────

const config = { host: 'localhost', port: 5432, ssl: false }

keys(config)       // ['host', 'port', 'ssl']
vals(config)       // ['localhost', 5432, false]
contains(config, 'ssl')    // true
contains(config, 'user')   // false

selectKeys(config, ['host', 'port'])
// { host: 'localhost', port: 5432 }

findEntry(config, 'port')
// ['port', 5432]


// ─── mapVals ──────────────────────────────────────────────────────────────────

const prices = { apple: 1.2, banana: 0.5, cherry: 3.0 }

mapVals(p => Math.round(p * 100), prices)
// { apple: 120, banana: 50, cherry: 300 }
