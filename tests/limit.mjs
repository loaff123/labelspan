import { solve, unpruned } from "../site/engine.mjs";
import assert from "node:assert/strict";
let seed = 171;
const label = () => {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return String(1 + Math.floor((seed * 5) / 2 ** 32));
};
for (const repeated of [true, false]) {
  const rows = Array.from({ length: 500 }, () =>
    repeated ? "12345123" : Array.from({ length: 8 }, label).join(""),
  );
  const input = {
    categories: 5,
    budget: 5,
    rows,
    options: rows.map((r) => [...r].map((c) => "12345".replace(c, ""))),
  };
  const start = performance.now();
  const result = solve(input);
  const ms = performance.now() - start;
  const t = performance.now();
  const reference = unpruned(input);
  const unprunedMs = performance.now() - t;
  assert.equal(result.pairable, 4000);
  for (const [i, b] of result.bounds.entries()) {
    for (const key of ["low", "high"]) {
      assert.equal(b[key].num, reference.bounds[i][key].num);
      assert.equal(b[key].den, reference.bounds[i][key].den);
    }
  }
  for (const b of result.bounds) {
    for (const p of [b.low, b.high]) {
      const copy = rows.map((r) => [...r]);
      for (const [i, j, x] of p.changes) copy[i][j] = x;
      const score = solve({
        ...input,
        budget: 0,
        rows: copy.map((r) => r.join("")),
        options: rows.map(() => Array(8).fill("")),
      }).bounds[0].low;
      assert.equal(score.num, p.num);
      assert.equal(score.den, p.den);
    }
  }
  console.log(
    JSON.stringify({
      repeated,
      unprunedMs,
      shape: [500, 8],
      categories: 5,
      budget: 5,
      ms,
      peakMiB: process.resourceUsage().maxRSS / 1024,
      last: result.bounds.at(-1),
    }),
  );
}
