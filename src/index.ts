/**
 * clj-std
 *
 * Main entry point — re-exports clojure.core.
 * Use named subpath imports for clojure.string and clojure.set:
 *
 *   import { trim, split } from 'clj-std/string'
 *   import { union, intersection } from 'clj-std/set'
 */
export * from './core'
