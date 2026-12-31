import { examples } from "../site/examples.mjs";
import { solve, compare } from "../site/engine.mjs";
import { audit } from "../site/audit.mjs";
import assert from "node:assert/strict";
const item = examples.classic,
  saved = structuredClone(item);
const base = solve(item);
assert.deepEqual(item, saved);
assert.deepEqual(base.ignored, [11]);
assert.equal(base.pairable, 40);
assert.equal(base.bounds[0].low.num, 113);
assert.equal(base.bounds[0].low.den, 152);
const check = audit(item, { num: 113, den: 152 });
assert.equal(check.atLeast.budget, 0);
assert.equal(check.below.budget, 1);
assert.deepEqual(solve(examples.collapse).bounds[1].undefined, [[2, 1, "1"]]);
assert(compare({ num: 4000000001, den: 4000000000 }, { num: 4000000002, den: 4000000001 }) > 0);
const bad = [
  null,
  "",
  {},
  [],
  { categories: 6 },
  { categories: 1 },
  { categories: 3.5 },
  { budget: -1 },
  { budget: true },
  { budget: 2.1 },
  { budget: 6 },
  { unknown: 1 },
  { rows: [] },
  { rows: Array(501).fill("11") },
  { options: [] },
  { rows: ["111"] },
  { options: null },
  { budget: "3" },
];
for (const v of bad)
  assert.throws(() =>
    solve({
      ...item,
      ...(v === null || typeof v !== "object" || Array.isArray(v) || !Object.keys(v).length
        ? { budget: v }
        : v),
    }),
  );
for (const s of ["1", "22", "6", "-", " 1", 1, ["2"], null, "2\n"]) {
  const c = structuredClone(item);
  c.options[0][0] = s;
  assert.throws(() => solve(c));
}
for (const row of ["11--1", "11z1", "1101", "1161", "---1", "11\n1"]) {
  const c = structuredClone(item);
  c.rows[0] = row;
  assert.throws(() => solve(c));
}
for (const x of [null, [], {}, { num: 0, den: 0 }, { num: 0, den: 1.1 }, { num: 5, den: 3 }])
  assert.throws(() => audit(item, x));
const swapped = { ...item, rows: item.rows.toReversed(), options: item.options.toReversed() };
for (const [i, b] of solve(swapped).bounds.entries()) {
  for (const key of ["low", "high"]) assert.equal(compare(b[key], base.bounds[i][key]), 0);
}
for (const { low, high, greedyLow, greedyHigh, input } of (
  await import("../evidence/bench.json", { with: { type: "json" } })
).default.cases) {
  if (!input) continue;
  const bound = solve(input).bounds.at(-1);
  for (const [v, w] of [
    [low, bound.low],
    [high, bound.high],
  ])
    assert.equal(v, w.num + "/" + w.den);
  const parse = (s) => {
    const [num, den] = s.split("/").map(Number);
    return { num, den };
  };
  assert(compare(bound.low, parse(greedyLow)) < 0 || compare(bound.high, parse(greedyHigh)) > 0);
}
// A JavaScript caller can reuse the same options array for multiple units.
const alias = { categories: 2, budget: 1, rows: ["12", "12"], options: Array(2).fill(["", "1"]) };
assert.equal(audit(alias, { num: 0, den: 1 }).atLeast.checks[0].required, false);
console.log("Core, permutations, shared options and saved greedy misses passed");
