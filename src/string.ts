/**
 * clj-std/string
 *
 * Port of clojure.string — string manipulation functions.
 */

/** Returns the string with whitespace trimmed from both ends. */
export const trim = (s: string): string => s.trim()
export const trimLeft = (s: string): string => s.trimStart()
export const trimRight = (s: string): string => s.trimEnd()

/** Returns the string converted to lower case. */
export const lowerCase = (s: string): string => s.toLowerCase()
/** Returns the string converted to upper case. */
export const upperCase = (s: string): string => s.toUpperCase()

/** Capitalizes the first character of s, lowercases the rest. */
export const capitalize = (s: string): string =>
  s.length === 0 ? s : s[0]!.toUpperCase() + s.slice(1).toLowerCase()

/** Splits s on re (string or RegExp). Returns a frozen array. */
export const split = (s: string, re: string | RegExp, limit?: number): readonly string[] =>
  Object.freeze(s.split(re, limit)) as readonly string[]

/** Joins a collection of strings with sep. */
export const join = (sep: string, coll: Iterable<unknown>): string =>
  Array.from(coll).join(sep)

/** Returns true if s starts with substr. */
export const startsWith = (s: string, substr: string): boolean => s.startsWith(substr)
/** Returns true if s ends with substr. */
export const endsWith = (s: string, substr: string): boolean => s.endsWith(substr)
/** Returns true if s includes substr. */
export const includes = (s: string, substr: string): boolean => s.includes(substr)

/** Returns the index of the first occurrence of substr, or -1. */
export const indexOfStr = (s: string, substr: string, fromIndex?: number): number =>
  s.indexOf(substr, fromIndex)

/** Returns the index of the last occurrence of substr, or -1. */
export const lastIndexOfStr = (s: string, substr: string, fromIndex?: number): number =>
  fromIndex !== undefined ? s.lastIndexOf(substr, fromIndex) : s.lastIndexOf(substr)

/** Replaces the first occurrence of match with replacement. */
export const replace = (s: string, match: string | RegExp, replacement: string): string =>
  s.replace(match, replacement)

/** Replaces all occurrences of match with replacement. */
export const replaceAll = (s: string, match: string | RegExp, replacement: string): string =>
  typeof match === 'string'
    ? s.split(match).join(replacement)
    : s.replace(new RegExp(match.source, match.flags.includes('g') ? match.flags : match.flags + 'g'), replacement)

/** Returns true if s matches re. */
export const reMatches = (re: RegExp, s: string): RegExpMatchArray | null => s.match(re)

/** Returns the first re match in s. */
export const reFind = (re: RegExp, s: string): string | null => {
  const m = s.match(re)
  return m ? m[0] : null
}

/** Returns a lazy sequence of all re matches in s. */
export function* reSeq(re: RegExp, s: string): Generator<RegExpExecArray> {
  const flags = re.flags.includes('g') ? re.flags : re.flags + 'g'
  const globalRe = new RegExp(re.source, flags)
  let m: RegExpExecArray | null
  while ((m = globalRe.exec(s)) !== null) yield m
}

/** Returns true if s is blank (null, empty, or only whitespace). */
export const isBlank = (s: string | null | undefined): boolean =>
  s == null || s.trim().length === 0

/** Reverses the characters in s. */
export const reverseStr = (s: string): string => Array.from(s).reverse().join('')

/** Returns a string of n copies of s. */
export const repeat = (s: string, n: number): string => s.repeat(n)

/** Pads s on the left to at least width characters. */
export const padLeft = (s: string, width: number, pad = ' '): string => s.padStart(width, pad)
/** Pads s on the right to at least width characters. */
export const padRight = (s: string, width: number, pad = ' '): string => s.padEnd(width, pad)

/** Converts a camelCase string to kebab-case. */
export const camelToKebab = (s: string): string =>
  s.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()

/** Converts a kebab-case string to camelCase. */
export const kebabToCamel = (s: string): string =>
  s.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
