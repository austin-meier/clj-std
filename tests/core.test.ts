import { describe, it, expect } from "vitest";
import type { ObjMap } from "../src/types";
import {
  // Types
  LazySeq,
  Reduced,
  // Constructors
  vec,
  vector,
  hashMap,
  hashSet,
  sortedMap,
  sortedSet,
  // Predicates
  isNil,
  isSome,
  isTrue,
  isFalse,
  isZero,
  isPos,
  isNeg,
  isEven,
  isOdd,
  isString,
  isNumber,
  isInteger,
  isBoolean,
  isFn,
  isVector,
  isMap,
  isSet,
  isLazySeq,
  not,
  identical,
  equals,
  // Seq primitives
  seq,
  first,
  second,
  ffirst,
  fnext,
  nnext,
  rest,
  next,
  last,
  butlast,
  nth,
  count,
  isEmpty,
  peek,
  pop,
  cons,
  conj,
  into,
  // Map ops
  get,
  getIn,
  assoc,
  assocIn,
  dissoc,
  update,
  updateIn,
  merge,
  mergeWith,
  keys,
  vals,
  findEntry,
  contains,
  selectKeys,
  mapVals,
  mapKeys,
  reduceKv,
  zipmap,
  frequencies,
  groupBy,
  // Set ops
  disj,
  // Higher-order seq
  map,
  filter,
  remove,
  reduce,
  reductions,
  mapcat,
  concat,
  take,
  drop,
  takeWhile,
  dropWhile,
  takeLast,
  dropLast,
  sort,
  sortBy,
  reverse,
  shuffle,
  distinct,
  flatten,
  interleave,
  interpose,
  splitAt,
  splitWith,
  some,
  every,
  notEvery,
  notAny,
  partition,
  partitionAll,
  partitionBy,
  // Lazy producers
  range,
  repeat,
  iterate,
  cycle,
  // Forcing
  doall,
  dorun,
  forEach,
  // Function utils
  identity,
  constantly,
  complement,
  comp,
  pipe,
  partial,
  juxt,
  memoize,
  fnil,
  everyPred,
  someFn,
  apply,
  // Atom
  atom,
  deref,
  reset,
  swap,
  // Math
  inc,
  dec,
  abs,
  mod,
  quot,
  rem,
  max,
  min,
  gcd,
  lcm,
  // String
  str,
  subs,
  // Printing
  prStr,
} from "../src/core";

// ─── LazySeq ─────────────────────────────────────────────────────────────────
describe("LazySeq", () => {
  it("is iterable and cacheable", () => {
    const lazy = new LazySeq<number>(function* () {
      yield 1;
      yield 2;
      yield 3;
    });
    expect([...lazy]).toEqual([1, 2, 3]);
    expect([...lazy]).toEqual([1, 2, 3]); // second pass uses cache
  });
  it("isEmpty", () => {
    expect(new LazySeq(function* () {}).isEmpty).toBe(true);
    expect(
      new LazySeq(function* () {
        yield 1;
      }).isEmpty,
    ).toBe(false);
  });
  it("nth", () => {
    const lazy = new LazySeq<number>(function* () {
      yield 10;
      yield 20;
      yield 30;
    });
    expect(lazy.nth(1)).toBe(20);
    expect(lazy.nth(5)).toBeUndefined();
  });
});

// ─── Predicates ──────────────────────────────────────────────────────────────
describe("predicates", () => {
  it("isNil", () => {
    expect(isNil(null)).toBe(true);
    expect(isNil(undefined)).toBe(true);
    expect(isNil(0)).toBe(false);
    expect(isNil("")).toBe(false);
  });
  it("isSome", () => {
    expect(isSome(null)).toBe(false);
    expect(isSome(0)).toBe(true);
  });
  it("isZero / isPos / isNeg", () => {
    expect(isZero(0)).toBe(true);
    expect(isPos(1)).toBe(true);
    expect(isNeg(-1)).toBe(true);
    expect(isPos(-1)).toBe(false);
  });
  it("isEven / isOdd", () => {
    expect(isEven(4)).toBe(true);
    expect(isOdd(3)).toBe(true);
    expect(isEven(3)).toBe(false);
  });
  it("type predicates", () => {
    expect(isString("hello")).toBe(true);
    expect(isNumber(42)).toBe(true);
    expect(isInteger(3)).toBe(true);
    expect(isInteger(3.5)).toBe(false);
    expect(isBoolean(true)).toBe(true);
    expect(isFn(() => {})).toBe(true);
    expect(isVector([1, 2])).toBe(true);
    expect(isMap({ a: 1 })).toBe(true);
    expect(isMap([1, 2])).toBe(false);
    expect(isSet(new Set())).toBe(true);
  });
  it("equals — structural", () => {
    expect(equals([1, 2, 3], [1, 2, 3])).toBe(true);
    expect(equals([1, 2], [1, 3])).toBe(false);
    expect(equals({ a: 1 }, { a: 1 })).toBe(true);
    expect(equals({ a: 1 }, { a: 2 })).toBe(false);
    expect(equals(new Set([1, 2]), new Set([1, 2]))).toBe(true);
    expect(equals(new Set([1, 2]), new Set([1, 3]))).toBe(false);
  });
  it("not", () => {
    expect(not(false)).toBe(true);
    expect(not(null)).toBe(true);
    expect(not(1)).toBe(false);
  });
  it("identical — reference equality", () => {
    const a = {};
    expect(identical(a, a)).toBe(true);
    expect(identical({}, {})).toBe(false);
  });
});

// ─── Collection constructors ──────────────────────────────────────────────────
describe("constructors", () => {
  it("vec", () => {
    expect(vec([1, 2, 3])).toEqual([1, 2, 3]);
    expect(vec(new Set([1, 2]))).toEqual([1, 2]);
    expect(vec()).toEqual([]);
    // Should be frozen
    expect(() => {
      (vec([1, 2]) as number[]).push(3);
    }).toThrow();
  });
  it("vector", () => {
    expect(vector(1, 2, 3)).toEqual([1, 2, 3]);
  });
  it("hashMap", () => {
    const m = hashMap("a", 1, "b", 2);
    expect(m).toEqual({ a: 1, b: 2 });
    expect(() => {
      (m as Record<string, number>).c = 3;
    }).toThrow();
  });
  it("hashSet", () => {
    const s = hashSet(1, 2, 3);
    expect(s.has(1)).toBe(true);
    expect(s.has(4)).toBe(false);
  });
  it("sortedMap — keys in sorted order", () => {
    const m = sortedMap("b", 2, "a", 1, "c", 3);
    expect([...m.keys()]).toEqual(["a", "b", "c"]);
  });
});

// ─── Seq primitives ───────────────────────────────────────────────────────────
describe("seq primitives", () => {
  it("seq returns null for empty", () => {
    expect(seq([])).toBeUndefined();
    expect(seq(null)).toBeUndefined();
    expect(seq("")).toBeUndefined();
  });
  it("seq returns collection for non-empty", () => {
    expect(seq([1, 2, 3])).toEqual([1, 2, 3]);
  });
  it("first", () => {
    expect(first([1, 2, 3])).toBe(1);
    expect(first([])).toBeUndefined();
    expect(first(null)).toBeUndefined();
    expect(first("hello")).toBe("h");
  });
  it("second", () => {
    expect(second([1, 2, 3])).toBe(2);
    expect(second([1])).toBeUndefined();
  });
  it("rest", () => {
    expect(rest([1, 2, 3])).toEqual([2, 3]);
    expect(rest([1])).toEqual([]);
    expect(rest(null)).toEqual([]);
  });
  it("next returns null when empty", () => {
    expect(next([1])).toBeUndefined();
    expect(next([1, 2])).toEqual([2]);
  });
  it("last", () => {
    expect(last([1, 2, 3])).toBe(3);
    expect(last([])).toBeUndefined();
  });
  it("butlast", () => {
    expect(butlast([1, 2, 3])).toEqual([1, 2]);
    expect(butlast([1])).toBeUndefined();
  });
  it("nth", () => {
    expect(nth([10, 20, 30], 1)).toBe(20);
    expect(nth([10, 20], 5)).toBeUndefined();
    expect(nth([10, 20], 5, -1)).toBe(-1);
  });
  it("count", () => {
    expect(count([1, 2, 3])).toBe(3);
    expect(count(null)).toBe(0);
    expect(count("hello")).toBe(5);
    expect(count(new Set([1, 2]))).toBe(2);
    expect(count({ a: 1, b: 2 })).toBe(2);
  });
  it("isEmpty", () => {
    expect(isEmpty([])).toBe(true);
    expect(isEmpty([1])).toBe(false);
    expect(isEmpty(null)).toBe(true);
  });
  it("peek / pop", () => {
    expect(peek([1, 2, 3])).toBe(3);
    expect(pop([1, 2, 3])).toEqual([1, 2]);
    expect(() => pop([])).toThrow();
  });
  it("ffirst / fnext / nnext", () => {
    expect(
      ffirst([
        [1, 2],
        [3, 4],
      ]),
    ).toBe(1);
    expect(fnext([1, 2, 3])).toBe(2);
    expect(nnext([1, 2, 3])).toEqual([3]);
  });
});

// ─── conj / cons / into ───────────────────────────────────────────────────────
describe("conj / cons / into", () => {
  it("conj on array appends", () => {
    expect(conj([1, 2], 3, 4)).toEqual([1, 2, 3, 4]);
  });
  it("conj on set adds", () => {
    const s = new Set([1, 2]);
    const s2 = conj(s, 3);
    expect(s2.has(3)).toBe(true);
    expect(s.has(3)).toBe(false); // original unchanged
  });
  it("conj on null returns array", () => {
    expect(conj(null, 1, 2)).toEqual([1, 2]);
  });
  it("conj on map merges another map", () => {
    const m = conj({ a: 1 }, { b: 2 });
    expect(m).toEqual({ a: 1, b: 2 });
    // Original unchanged (Immer)
  });
  it("cons prepends", () => {
    expect(cons(0, [1, 2, 3])).toEqual([0, 1, 2, 3]);
  });
  it("into pours one coll into another", () => {
    expect(into([1, 2], [3, 4])).toEqual([1, 2, 3, 4]);
  });
});

// ─── Map operations ───────────────────────────────────────────────────────────
describe("map operations", () => {
  it("get", () => {
    expect(get({ a: 1, b: 2 }, "a")).toBe(1);
    expect(get({ a: 1 }, "z", 99)).toBe(99);
    expect(get(null, "a")).toBeUndefined();
    expect(get([10, 20, 30], 1)).toBe(20);
    expect(get(new Set(["x"]), "x")).toBe("x");
    expect(get(new Set(["x"]), "y")).toBeUndefined();
  });
  it("getIn", () => {
    const m = { a: { b: { c: 42 } } };
    expect(getIn(m, ["a", "b", "c"])).toBe(42);
    expect(getIn(m, ["a", "x"], "default")).toBe("default");
  });
  it("assoc — returns new frozen map", () => {
    const m = { a: 1 };
    const m2 = assoc(m, "b", 2);
    expect(m2).toEqual({ a: 1, b: 2 });
    expect(m).toEqual({ a: 1 }); // original unchanged
    expect(() => {
      (m2 as Record<string, number>).c = 3;
    }).toThrow();
  });
  it("assoc multi-key", () => {
    const m = assoc({} as Record<string, number>, "x", 1, "y", 2);
    expect(m).toEqual({ x: 1, y: 2 });
  });
  it("assocIn", () => {
    const m = assocIn({ a: { b: 1 } }, ["a", "c"], 99);
    expect(getIn(m, ["a", "c"])).toBe(99);
    expect(getIn(m, ["a", "b"])).toBe(1);
  });
  it("dissoc", () => {
    const m = { a: 1, b: 2, c: 3 };
    const m2 = dissoc(m, "b", "c");
    expect(m2).toEqual({ a: 1 });
    expect(m).toEqual({ a: 1, b: 2, c: 3 }); // original unchanged
  });
  it("update", () => {
    const m = update(
      { score: 10 },
      "score",
      (v: number | undefined) => (v ?? 0) + 5,
    );
    expect(m.score).toBe(15);
  });
  it("updateIn", () => {
    const m = updateIn(
      { a: { count: 0 } },
      ["a", "count"],
      (v: unknown) => (v as number) + 1,
    );
    expect(getIn(m, ["a", "count"])).toBe(1);
  });
  it("merge", () => {
    expect(merge({ a: 1 }, { b: 2 }, { a: 99 })).toEqual({ a: 99, b: 2 });
    expect(merge(null)).toBeUndefined();
  });
  it("mergeWith", () => {
    const m = mergeWith(
      (a: number, b: number) => a + b,
      { x: 1, y: 2 },
      { x: 10, z: 5 },
    );
    expect(m).toEqual({ x: 11, y: 2, z: 5 });
  });
  it("keys / vals", () => {
    const m = { a: 1, b: 2 };
    expect(keys(m)).toEqual(["a", "b"]);
    expect(vals(m)).toEqual([1, 2]);
  });
  it("findEntry", () => {
    expect(findEntry({ a: 42 }, "a")).toEqual(["a", 42]);
    expect(findEntry({ a: 42 }, "z")).toBeUndefined();
  });
  it("contains", () => {
    expect(contains({ a: 1 }, "a")).toBe(true);
    expect(contains({ a: 1 }, "z")).toBe(false);
    expect(contains([10, 20], 0)).toBe(true);
    expect(contains([10, 20], 5)).toBe(false);
    expect(contains(new Set(["x"]), "x")).toBe(true);
  });
  it("selectKeys", () => {
    const m = selectKeys({ a: 1, b: 2, c: 3 }, ["a", "c"]);
    expect(m).toEqual({ a: 1, c: 3 });
  });
  it("mapVals", () => {
    expect(mapVals((v: number) => v * 2, { a: 1, b: 2 })).toEqual({
      a: 2,
      b: 4,
    });
  });
  it("mapKeys", () => {
    expect(mapKeys((k) => k.toUpperCase(), { a: 1, b: 2 })).toEqual({
      A: 1,
      B: 2,
    });
  });
  it("reduceKv", () => {
    const sum = reduceKv((acc: number, _k: string, v: number) => acc + v, 0, {
      a: 1,
      b: 2,
      c: 3,
    });
    expect(sum).toBe(6);
  });
  it("zipmap", () => {
    expect(zipmap(["a", "b"], [1, 2])).toEqual({ a: 1, b: 2 });
  });
  it("frequencies", () => {
    const f = frequencies(["a", "b", "a", "c", "a", "b"]);
    expect(f["a"]).toBe(3);
    expect(f["b"]).toBe(2);
  });
  it("groupBy", () => {
    const g = groupBy(
      (n: number) => (n % 2 === 0 ? "even" : "odd"),
      [1, 2, 3, 4, 5],
    );
    expect(g["even"]).toEqual([2, 4]);
    expect(g["odd"]).toEqual([1, 3, 5]);
  });
});

// ─── Set operations ───────────────────────────────────────────────────────────
describe("disj", () => {
  it("removes items from set", () => {
    const s = new Set([1, 2, 3]);
    const s2 = disj(s, 2);
    expect(s2.has(2)).toBe(false);
    expect(s.has(2)).toBe(true); // original unchanged
  });
});

// ─── Higher-order seq ─────────────────────────────────────────────────────────
describe("map / filter / remove", () => {
  it("map — lazy", () => {
    const result = map((x: number) => x * 2, [1, 2, 3]);
    expect(isLazySeq(result)).toBe(true);
    expect([...result]).toEqual([2, 4, 6]);
  });
  it("map — curried for pipe", () => {
    const double = map((x: number) => x * 2);
    expect([...double([1, 2, 3])]).toEqual([2, 4, 6]);
  });
  it("filter — lazy", () => {
    expect([...filter(isEven, [1, 2, 3, 4, 5])]).toEqual([2, 4]);
  });
  it("filter — curried", () => {
    expect([...filter(isEven)([1, 2, 3, 4])]).toEqual([2, 4]);
  });
  it("remove", () => {
    expect([...remove(isEven, [1, 2, 3, 4, 5])]).toEqual([1, 3, 5]);
  });
});

describe("reduce", () => {
  it("3-arity with init", () => {
    expect(reduce((a: number, b: number) => a + b, 0, [1, 2, 3, 4, 5])).toBe(
      15,
    );
  });
  it("2-arity uses first as init", () => {
    expect(reduce((a: number, b: number) => a + b, [1, 2, 3])).toBe(6);
  });
  it("early termination with Reduced", () => {
    let steps = 0;
    const result = reduce(
      (acc: number, x: number) => {
        steps++;
        return x > 3 ? new Reduced(acc) : acc + x;
      },
      0,
      [1, 2, 3, 4, 5],
    );
    expect(result).toBe(6); // 1+2+3=6, stopped before 4
    expect(steps).toBe(4); // checked 1,2,3,4 (4 triggers stop)
  });
});

describe("reductions", () => {
  it("returns intermediate values", () => {
    const r = [...reductions((a: number, b: number) => a + b, 0, [1, 2, 3])];
    expect(r).toEqual([0, 1, 3, 6]);
  });
});

describe("mapcat", () => {
  it("flatMaps", () => {
    const result = [...mapcat((x: number) => [x, x * 2], [1, 2, 3])];
    expect(result).toEqual([1, 2, 2, 4, 3, 6]);
  });
});

describe("concat", () => {
  it("lazily concatenates", () => {
    expect([...concat([1, 2], [3, 4], [5])]).toEqual([1, 2, 3, 4, 5]);
    expect([...concat()]).toEqual([]);
  });
});

// ─── Slicing ──────────────────────────────────────────────────────────────────
describe("take / drop / take-while / drop-while", () => {
  it("take", () => {
    expect([...take(3, [1, 2, 3, 4, 5])]).toEqual([1, 2, 3]);
    expect([...take(10, [1, 2])]).toEqual([1, 2]);
  });
  it("take — curried", () => {
    expect([...take(2)([10, 20, 30])]).toEqual([10, 20]);
  });
  it("drop", () => {
    expect([...drop(2, [1, 2, 3, 4])]).toEqual([3, 4]);
  });
  it("takeWhile", () => {
    expect([...takeWhile((x: number) => x < 4, [1, 2, 3, 4, 5])]).toEqual([
      1, 2, 3,
    ]);
  });
  it("dropWhile", () => {
    expect([...dropWhile((x: number) => x < 3, [1, 2, 3, 4, 5])]).toEqual([
      3, 4, 5,
    ]);
  });
  it("takeLast", () => {
    expect(takeLast(2, [1, 2, 3, 4])).toEqual([3, 4]);
  });
  it("dropLast", () => {
    expect([...dropLast(2, [1, 2, 3, 4])]).toEqual([1, 2]);
  });
  it("splitAt", () => {
    const [a, b] = splitAt(2, [1, 2, 3, 4]);
    expect(a).toEqual([1, 2]);
    expect([...b]).toEqual([3, 4]);
  });
  it("splitWith", () => {
    const [a, b] = splitWith((x: number) => x < 3, [1, 2, 3, 4]);
    expect([...a]).toEqual([1, 2]);
    expect([...b]).toEqual([3, 4]);
  });
});

// ─── Searching ────────────────────────────────────────────────────────────────
describe("some / every / notEvery / notAny", () => {
  it("some returns first truthy result", () => {
    expect(some((x: number) => x > 3, [1, 2, 4, 5])).toBe(true);
    expect(some((x: number) => x > 10, [1, 2, 3])).toBeUndefined();
  });
  it("every", () => {
    expect(every(isNumber, [1, 2, 3])).toBe(true);
    expect(every(isNumber, [1, "a"])).toBe(false);
  });
  it("notEvery / notAny", () => {
    expect(notEvery(isEven, [2, 4, 5])).toBe(true);
    expect(notAny(isNeg, [1, 2, 3])).toBe(true);
    expect(notAny(isNeg, [1, -1, 3])).toBe(false);
  });
});

// ─── Sorting ──────────────────────────────────────────────────────────────────
describe("sort / sortBy / reverse", () => {
  it("sort natural", () => {
    expect(sort([3, 1, 4, 1, 5])).toEqual([1, 1, 3, 4, 5]);
  });
  it("sort with comparator", () => {
    expect(sort((a: number, b: number) => b - a, [1, 3, 2])).toEqual([3, 2, 1]);
  });
  it("sortBy", () => {
    const people = [
      { name: "Charlie", age: 30 },
      { name: "Alice", age: 25 },
      { name: "Bob", age: 28 },
    ];
    const sorted = sortBy((p: { name: string; age: number }) => p.age, people);
    expect(sorted.map((p) => p.name)).toEqual(["Alice", "Bob", "Charlie"]);
  });
  it("reverse", () => {
    expect(reverse([1, 2, 3])).toEqual([3, 2, 1]);
  });
});

// ─── Grouping ─────────────────────────────────────────────────────────────────
describe("partition / partitionAll / partitionBy / distinct / flatten", () => {
  it("partition", () => {
    const parts = [...partition(2, [1, 2, 3, 4, 5])];
    expect(parts).toEqual([
      [1, 2],
      [3, 4],
    ]);
  });
  it("partition with step", () => {
    const parts = [...partition(3, 1, [1, 2, 3, 4, 5])];
    expect(parts).toEqual([
      [1, 2, 3],
      [2, 3, 4],
      [3, 4, 5],
    ]);
  });
  it("partitionAll includes partial last chunk", () => {
    const parts = [...partitionAll(2, [1, 2, 3])];
    expect(parts).toEqual([[1, 2], [3]]);
  });
  it("partitionBy", () => {
    const parts = [...partitionBy((x: number) => x % 2, [1, 1, 2, 2, 3])];
    expect(parts).toEqual([[1, 1], [2, 2], [3]]);
  });
  it("distinct", () => {
    expect([...distinct([1, 2, 1, 3, 2, 4])]).toEqual([1, 2, 3, 4]);
  });
  it("flatten", () => {
    expect([...flatten([1, [2, [3, [4]]]])]).toEqual([1, 2, 3, 4]);
  });
  it("interleave", () => {
    expect([...interleave([1, 2, 3], ["a", "b", "c"])]).toEqual([
      1,
      "a",
      2,
      "b",
      3,
      "c",
    ]);
  });
  it("interpose", () => {
    expect([...interpose(",", ["a", "b", "c"])]).toEqual([
      "a",
      ",",
      "b",
      ",",
      "c",
    ]);
  });
});

// ─── Lazy producers ───────────────────────────────────────────────────────────
describe("range / repeat / iterate / cycle", () => {
  it("range(end)", () => {
    expect([...range(5)]).toEqual([0, 1, 2, 3, 4]);
  });
  it("range(start, end)", () => {
    expect([...range(2, 6)]).toEqual([2, 3, 4, 5]);
  });
  it("range(start, end, step)", () => {
    expect([...range(0, 10, 2)]).toEqual([0, 2, 4, 6, 8]);
  });
  it("range — infinite, take first 5", () => {
    expect([...take(5, range())]).toEqual([0, 1, 2, 3, 4]);
  });
  it("repeat(n, x)", () => {
    expect([...repeat(3, "hi")]).toEqual(["hi", "hi", "hi"]);
  });
  it("repeat — infinite", () => {
    expect([...take(4, repeat(0))]).toEqual([0, 0, 0, 0]);
  });
  it("iterate", () => {
    expect([
      ...take(
        5,
        iterate((x: number) => x * 2, 1),
      ),
    ]).toEqual([1, 2, 4, 8, 16]);
  });
  it("cycle", () => {
    expect([...take(7, cycle([1, 2, 3]))]).toEqual([1, 2, 3, 1, 2, 3, 1]);
  });
});

// ─── pipe ─────────────────────────────────────────────────────────────────────
describe("pipe (->>)", () => {
  it("threads value left-to-right", () => {
    const result = pipe(
      [1, 2, 3, 4, 5],
      filter<number>(isOdd),
      map((x: number) => x * 10),
      (xs) => reduce((a: number, b: number) => a + b, 0, xs),
    );
    expect(result).toBe(90); // 1+3+5 = 9 → *10 each → 10+30+50
  });
  it("single value passes through", () => {
    expect(pipe(42)).toBe(42);
  });
  it("composes with curried functions naturally", () => {
    const sumEvens = pipe(
      range(1, 11), // 1..10
      filter(isEven), // 2,4,6,8,10
      map((x: number) => x * x), // 4,16,36,64,100
      (xs) => reduce((a: number, b: number) => a + b, 0, xs),
    );
    expect(sumEvens).toBe(220);
  });
});

// ─── comp ─────────────────────────────────────────────────────────────────────
describe("comp", () => {
  it("composes right-to-left", () => {
    const f = comp(
      (x: number) => x * 2,
      (x: number) => x + 1,
    );
    expect(f(5)).toBe(12); // (5+1)*2
  });
});

// ─── Function utils ───────────────────────────────────────────────────────────
describe("function utilities", () => {
  it("identity", () => {
    expect(identity(42)).toBe(42);
  });
  it("constantly", () => {
    const five = constantly(5);
    expect(five()).toBe(5);
    expect(five(1, 2, 3)).toBe(5);
  });
  it("complement", () => {
    const isOddFn = complement(isEven);
    expect(isOddFn(3)).toBe(true);
    expect(isOddFn(4)).toBe(false);
  });
  it("partial", () => {
    const add = (a: number, b: number) => a + b;
    const add5 = partial(add, 5);
    expect(add5(3)).toBe(8);
  });
  it("juxt", () => {
    const f = juxt(
      (x: number) => x * 2,
      (x) => x + 10,
      (x) => x ** 2,
    );
    expect(f(3)).toEqual([6, 13, 9]);
  });
  it("memoize", () => {
    let calls = 0;
    const expensive = memoize((n: number) => {
      calls++;
      return n * 2;
    });
    expect(expensive(5)).toBe(10);
    expect(expensive(5)).toBe(10);
    expect(calls).toBe(1);
  });
  it("fnil replaces nil args with defaults", () => {
    const add = fnil((a: number, b: number) => a + b, 0, 0);
    expect(add(null, 5)).toBe(5);
    expect(add(3, null)).toBe(3);
    expect(add(null, null)).toBe(0);
  });
  it("everyPred", () => {
    const isPositiveEven = everyPred(isNumber, isPos, isEven);
    expect(isPositiveEven(4)).toBe(true);
    expect(isPositiveEven(3)).toBe(false);
    expect(isPositiveEven(-2)).toBe(false);
  });
  it("someFn", () => {
    const isNumOrStr = someFn(isNumber, isString);
    expect(isNumOrStr(1)).toBeTruthy();
    expect(isNumOrStr("hi")).toBeTruthy();
    expect(isNumOrStr(true)).toBeFalsy();
  });
  it("apply", () => {
    expect(apply(Math.max, [1, 5, 3])).toBe(5);
    expect(apply(Math.max, 10, [1, 5, 3])).toBe(10);
  });
});

// ─── Atom ─────────────────────────────────────────────────────────────────────
describe("atom", () => {
  it("deref returns current value", () => {
    const a = atom(42);
    expect(deref(a)).toBe(42);
  });
  it("reset sets new value", () => {
    const a = atom(0);
    reset(a, 99);
    expect(deref(a)).toBe(99);
  });
  it("swap applies fn", () => {
    const a = atom(10);
    swap(a, (v: number) => v + 5);
    expect(deref(a)).toBe(15);
  });
  it("watches fire on change", () => {
    const a = atom(0);
    const log: number[] = [];
    a.addWatch("logger", (_k, _old, newVal) => log.push(newVal));
    swap(a, (v: number) => v + 1);
    swap(a, (v: number) => v + 1);
    expect(log).toEqual([1, 2]);
  });
  it("atom with Immer-based assoc", () => {
    const state = atom(hashMap("count", 0) as Record<string, number>);
    swap(
      state,
      (s) =>
        assoc(s, "count", (get(s, "count") ?? 0) + 1) as Record<
          string,
          number
        >,
    );
    expect(get(deref(state), "count")).toBe(1);
  });
});

// ─── Math ─────────────────────────────────────────────────────────────────────
describe("math", () => {
  it("inc / dec", () => {
    expect(inc(5)).toBe(6);
    expect(dec(5)).toBe(4);
  });
  it("abs", () => {
    expect(abs(-7)).toBe(7);
  });
  it("mod — always positive", () => {
    expect(mod(7, 3)).toBe(1);
    expect(mod(-1, 5)).toBe(4); // Unlike JS %, always non-negative
  });
  it("quot / rem", () => {
    expect(quot(13, 4)).toBe(3);
    expect(rem(13, 4)).toBe(1);
  });
  it("max / min", () => {
    expect(max(1, 5, 3)).toBe(5);
    expect(min(1, 5, 3)).toBe(1);
  });
  it("gcd / lcm", () => {
    expect(gcd(12, 8)).toBe(4);
    expect(lcm(4, 6)).toBe(12);
  });
});

// ─── str / subs ───────────────────────────────────────────────────────────────
describe("str / subs", () => {
  it("str concatenates", () => {
    expect(str("Hello", ", ", "World")).toBe("Hello, World");
    expect(str(null)).toBe("");
    expect(str(1, null, 2)).toBe("12");
  });
  it("subs", () => {
    expect(subs("hello world", 6)).toBe("world");
    expect(subs("hello world", 0, 5)).toBe("hello");
  });
});

// ─── prStr ────────────────────────────────────────────────────────────────────
describe("prStr", () => {
  it('prints nil as "nil"', () => {
    expect(prStr(null)).toBe("nil");
  });
  it("prints strings with quotes", () => {
    expect(prStr("hi")).toBe('"hi"');
  });
  it("prints vectors", () => {
    expect(prStr([1, 2, 3])).toBe("[1 2 3]");
  });
});

// ─── Real-world pipeline example ──────────────────────────────────────────────
describe("real-world pipeline", () => {
  it("processes a list of records", () => {
    const users = [
      { name: "Alice", age: 32, active: true },
      { name: "Bob", age: 17, active: false },
      { name: "Carol", age: 28, active: true },
      { name: "Dan", age: 15, active: true },
    ];

    const result = pipe(
      users,
      filter((u) => u.active && u.age >= 18),
      map((u) => u.name),
      (xs) => sort(xs),
      vec,
    );

    expect(result).toEqual(["Alice", "Carol"]);
  });

  it("nested map update with assoc/getIn", () => {
    const db = {
      users: [
        assoc({} as Record<string, unknown>, "name", "Alice", "score", 0),
        assoc({} as Record<string, unknown>, "name", "Bob", "score", 5),
      ],
    };

    type UserMap = Readonly<ObjMap<unknown>>;
    const givePoints = (name: string, pts: number) =>
      update(db, "users", (users: unknown) =>
        map(
          (u: UserMap) =>
            get(u, "name") === name
              ? assoc(u, "score", (get(u, "score") as number) + pts)
              : u,
          users as UserMap[],
        ),
      );

    const updated = givePoints("Alice", 10);
    const aliceScore = pipe(
      get(updated, "users"),
      (xs) =>
        filter(
          (u: Record<string, unknown>) => get(u, "name") === "Alice",
          xs as Iterable<Record<string, unknown>>,
        ),
      first,
      (u) => get(u as Record<string, unknown>, "score"),
    );
    expect(aliceScore).toBe(10);
  });
});
