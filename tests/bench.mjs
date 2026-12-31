import os from "node:os";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { solve } from "../site/engine.mjs";
const seed = 31671;
let state = seed;
function rand(n) {
  state = (Math.imul(1664525, state) + 1013904223) >>> 0;
  return Math.floor((n * state) / 4294967296);
}
function sample(size, width, categories, budget, open) {
  const labels = "12345".slice(0, categories);
  const rows = Array.from({ length: size }, () =>
    Array.from({ length: width }, () => labels[rand(categories)]).join(""),
  );
  if (!open) rows[0] = "12--";
  const options = rows.map((row) => Array(row.length).fill(""));
  let left = open ? width * size : 10;
  while (left) {
    const i = open ? Math.floor((left - 1) / width) : 1 + rand(size - 1);
    const j = open ? (left - 1) % width : rand(width);
    if (options[i][j]) continue;
    options[i][j] = labels.replace(rows[i][j], "");
    left--;
  }
  return { categories, budget, rows, options };
}

// For these small tables a full recomputation uses exact integer
// products below 2^53. A locked 12 pair guarantees nonzero denominator.
function score(rows) {
  let n = 0,
    obs = 0;
  const totals = [0, 0, 0, 0, 0];
  for (const row of rows) {
    const count = [0, 0, 0, 0, 0];
    let m = 0;
    for (const c of row)
      if (c !== "-") {
        count[c]++;
        totals[c]++;
        m++;
      }
    n += m;
    for (const x of count) obs += x * (m - x) * (6 / (m - 1));
  }
  const den = 6 * totals.reduce((s, x) => s + x * (n - x), 0);
  return { num: den - obs * (n - 1), den };
}
const cmp = (a, b) => Math.sign(a.num * b.den - b.num * a.den);
const fraction = (x) => x.num + "/" + x.den;
function baseline(input, greedy) {
  const rows = input.rows.map((r) => [...r]);
  const cells = input.options.flatMap((r, i) => r.map((s, j) => [i, j, s])).filter((x) => x[2]);
  let low = score(rows),
    high = low;
  if (!greedy) {
    function visit(start, k) {
      if (!k) return;
      for (let t = start; t < cells.length; t++) {
        const [i, j, options] = cells[t];
        for (const c of options) {
          rows[i][j] = c;
          const value = score(rows);
          if (cmp(value, low) < 0) low = value;
          if (cmp(value, high) > 0) high = value;
          visit(t + 1, k - 1);
        }
        rows[i][j] = input.rows[i][j];
      }
    }
    visit(0, input.budget);
    return { low, high };
  }
  function walk(direction) {
    const remaining = cells.slice();
    let best = score(rows);
    for (let t = 0; t < input.budget; t++) {
      let step = null,
        choice;
      for (const cell of remaining) {
        const [i, j, options] = cell;
        for (const c of options) {
          rows[i][j] = c;
          const value = score(rows);
          if (!step || cmp(value, step) === direction) {
            step = value;
            choice = [cell, c];
          }
        }
        rows[i][j] = input.rows[i][j];
      }
      const [[r, col], digit] = choice;
      rows[r][col] = digit;
      remaining.splice(remaining.indexOf(choice[0]), 1);
      if (cmp(step, best) === direction) best = step;
    }
    for (const [i, j] of cells) rows[i][j] = input.rows[i][j];
    return best;
  }
  return { low: walk(-1), high: walk(1) };
}
function measure(fn) {
  const t = performance.now(),
    result = fn();
  return [result, Number((performance.now() - t).toFixed(3))];
}
const cases = [];
let lowMiss = 0,
  highMiss = 0,
  anyMiss = 0;
for (let id = 0; id < 250; id++) {
  const input = sample(8, 4, 4, 3, false);
  const [exact, dpMs] = measure(() => solve(input).bounds.at(-1));
  const [all, enumMs] = measure(() => baseline(input, false));
  const [greedy, greedyMs] = measure(() => baseline(input, true));
  assert(!cmp(exact.low, all.low) && !cmp(exact.high, all.high));
  const l = cmp(greedy.low, exact.low),
    h = cmp(exact.high, greedy.high);
  assert(l >= 0 && h >= 0);
  lowMiss += l;
  highMiss += h;
  anyMiss += l || h;
  cases.push({
    id,
    dpMs,
    enumMs,
    greedyMs,
    low: fraction(exact.low),
    high: fraction(exact.high),
    greedyLow: fraction(greedy.low),
    greedyHigh: fraction(greedy.high),
    ...(l || h ? { input } : {}),
  });
}
const stress = [];
for (let i = 0; i < 12; i++) {
  const input = sample(200, 6, 4, 4, true);
  const [last, ms] = measure(() => solve(input).bounds.at(-1));
  stress.push({ ms, low: fraction(last.low), high: fraction(last.high) });
}
function quantile(array, p) {
  return array.sort((a, b) => a - b)[Math.ceil(p * array.length) - 1];
}
const summary = {
  seed,
  cases: cases.length,
  anyMiss,
  lowMiss,
  highMiss,
  medianMs: Object.fromEntries(
    ["dpMs", "enumMs", "greedyMs"].map((k) => [
      k,
      quantile(
        cases.map((r) => r[k]),
        0.5,
      ),
    ]),
  ),
  p95Ms: quantile(
    stress.map((s) => s.ms),
    0.95,
  ),
  peakMiB: process.resourceUsage().maxRSS / 1024,
  cpu: os.cpus()[0].model,
  platform: process.platform,
  arch: process.arch,
  node: process.version,
};
console.log(JSON.stringify(summary));
writeFileSync("dist/bench.json", JSON.stringify({ summary, stress, cases }) + "\n");
assert(summary.peakMiB < 400 && summary.p95Ms < 3000 && anyMiss > 0);
