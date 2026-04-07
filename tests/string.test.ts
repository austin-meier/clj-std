import { describe, it, expect } from 'vitest'
import {
  trim, trimLeft, trimRight,
  lowerCase, upperCase, capitalize,
  split, join,
  startsWith, endsWith, includes,
  indexOfStr, lastIndexOfStr,
  replace, replaceAll,
  reMatches, reFind,
  isBlank, reverseStr, repeat,
  padLeft, padRight,
  camelToKebab, kebabToCamel,
} from '../src/string'

describe('clojure.string', () => {
  it('trim', () => { expect(trim('  hello  ')).toBe('hello') })
  it('trimLeft', () => { expect(trimLeft('  hello  ')).toBe('hello  ') })
  it('trimRight', () => { expect(trimRight('  hello  ')).toBe('  hello') })

  it('lowerCase / upperCase', () => {
    expect(lowerCase('HELLO')).toBe('hello')
    expect(upperCase('hello')).toBe('HELLO')
  })
  it('capitalize', () => {
    expect(capitalize('hELLO')).toBe('Hello')
    expect(capitalize('')).toBe('')
  })

  it('split', () => {
    expect(split('a,b,c', ',')).toEqual(['a', 'b', 'c'])
    expect(split('abc', /b/)).toEqual(['a', 'c'])
    // frozen
    expect(() => { (split('a,b', ',') as string[]).push('x') }).toThrow()
  })
  it('join', () => {
    expect(join(', ', ['a', 'b', 'c'])).toBe('a, b, c')
    expect(join('', ['x', 'y'])).toBe('xy')
  })

  it('startsWith / endsWith / includes', () => {
    expect(startsWith('hello', 'he')).toBe(true)
    expect(endsWith('hello', 'lo')).toBe(true)
    expect(includes('hello', 'ell')).toBe(true)
    expect(includes('hello', 'xyz')).toBe(false)
  })

  it('indexOfStr / lastIndexOfStr', () => {
    expect(indexOfStr('abcabc', 'b')).toBe(1)
    expect(lastIndexOfStr('abcabc', 'b')).toBe(4)
  })

  it('replace — first occurrence', () => {
    expect(replace('aabbcc', 'bb', 'XX')).toBe('aaXXcc')
  })
  it('replaceAll', () => {
    expect(replaceAll('aabbaa', 'a', 'X')).toBe('XXbbXX')
  })

  it('reMatches', () => {
    expect(reMatches(/^hello$/, 'hello')).not.toBeNull()
    expect(reMatches(/^hello$/, 'nope')).toBeNull()
  })
  it('reFind', () => {
    expect(reFind(/\d+/, 'abc123def')).toBe('123')
    expect(reFind(/\d+/, 'abc')).toBeNull()
  })

  it('isBlank', () => {
    expect(isBlank('')).toBe(true)
    expect(isBlank('   ')).toBe(true)
    expect(isBlank(null)).toBe(true)
    expect(isBlank('a')).toBe(false)
  })

  it('reverseStr', () => { expect(reverseStr('hello')).toBe('olleh') })
  it('repeat', () => { expect(repeat('ab', 3)).toBe('ababab') })

  it('padLeft / padRight', () => {
    expect(padLeft('5', 3, '0')).toBe('005')
    expect(padRight('hi', 5, '.')).toBe('hi...')
  })

  it('camelToKebab / kebabToCamel', () => {
    expect(camelToKebab('helloWorld')).toBe('hello-world')
    expect(kebabToCamel('hello-world')).toBe('helloWorld')
  })
})
