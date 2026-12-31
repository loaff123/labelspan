// The scale clears every denominator m - 1 for 2 to 8 ratings.
const SCALE = 420;
const check = (ok, why) => {
  if (!ok) throw new Error(why);
};

export function validate(input) {
  check(
    input &&
      typeof input === "object" &&
      !Array.isArray(input) &&
      Object.keys(input).sort().join(" ") === "budget categories options rows",
    "Expected budget, categories, rows and options",
  );
  const { categories, budget, rows, options } = input;
  check(Number.isInteger(categories) && categories >= 2 && categories <= 5, "Categories must be 2 to 5");
  check(Number.isInteger(budget) && budget >= 0 && budget <= 5, "Budget must be 0 to 5");
  check(Array.isArray(rows) && rows.length && rows.length <= 500, "Expected 1 to 500 rows");
  check(Array.isArray(options) && options.length === rows.length, "One options array per row required");
  const width = rows[0]?.length;
  check(width >= 2 && width <= 8, "Expected 2 to 8 coders");
  const digits = "12345".slice(0, categories);
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i],
      o = options[i];
    check(
      typeof r === "string" && r.length === width && Array.isArray(o) && o.length === width,
      "Wrong width on row " + (i + 1),
    );
    for (let j = 0; j < width; j++) {
      const s = o[j],
        c = r[j];
      check(
        (digits + "-").includes(c) &&
          typeof s === "string" &&
          s.length < categories &&
          (c !== "-" || s === "") &&
          !s.includes(c) &&
          new Set(s).size === s.length &&
          [...s].every((x) => digits.includes(x)),
        "Invalid label or alternatives at " + (i + 1) + ", " + (j + 1),
      );
    }
  }
  return input;
}

function histogram(row, n) {
  const counts = Array(n).fill(0);
  for (const x of row) if (x !== "-") counts[x - 1]++;
  return counts;
}

const squares = (xs) => xs.reduce((a, x) => a + x * x, 0);
function rowMoves(row, i, options, k, powers, base, m) {
  // Each processed prefix can be represented by its net count shift.
  // For the same shift, a cheaper witness covers every at-most budget.
  let moves = new Map([[0, { shift: 0, changes: [], counts: base }]]);
  for (let j = 0; j < row.length; j++) {
    if (!options[j]) continue;
    const next = new Map(moves);
    for (const a of moves.values()) {
      if (a.changes.length === k) continue;
      for (const c of options[j]) {
        const shift = a.shift + powers[c - 1] - powers[row[j] - 1];
        if (next.has(shift) && next.get(shift).changes.length <= a.changes.length + 1) continue;
        const counts = a.counts.slice();
        counts[c - 1]++;
        counts[row[j] - 1]--;
        next.set(shift, { shift, counts, changes: [...a.changes, [i, j, c]] });
      }
    }
    moves = next;
  }
  const result = Array.from({ length: k + 1 }, () => []);
  const old = squares(base);
  for (const a of moves.values())
    if (a.shift !== 0) {
      a.delta = (old - squares(a.counts)) * (SCALE / (m - 1));
      result[a.changes.length].push(a);
    }
  return result;
}

function combine(layers, moves, k) {
  // Descending cost stops a row from being selected twice.
  for (let cost = k; cost >= 1; cost--) {
    const dest = layers[cost];
    for (let d = 1; d <= cost; d++) {
      if (!moves[d].length) continue;
      for (const [key, a] of layers[cost - d]) {
        for (const b of moves[d]) {
          const shift = key + b.shift,
            lo = a.min + b.delta,
            hi = a.max + b.delta;
          const saved = dest.get(shift);
          if (!saved) {
            dest.set(shift, {
              min: lo,
              max: hi,
              left: a.left.concat(b.changes),
              right: a.right.concat(b.changes),
            });
          } else {
            if (lo < saved.min) {
              saved.min = lo;
              saved.left = a.left.concat(b.changes);
            }
            if (hi > saved.max) {
              saved.max = hi;
              saved.right = a.right.concat(b.changes);
            }
          }
        }
      }
    }
  }
}
function gcd(a, b) {
  while (b) [a, b] = [b, a % b];
  return a;
}
function point(den, obs, n, changes) {
  const num = den - (n - 1) * obs;
  const g = gcd(Math.abs(num), den);
  return { num: num / g, den: den / g, changes };
}
export function compare(a, b) {
  const d = BigInt(a.num) * BigInt(b.den) - BigInt(b.num) * BigInt(a.den);
  return d < 0n ? -1 : d > 0n ? 1 : 0;
}
export function solve(input) {
  return compute(input, true);
}
// Same arithmetic without interchangeable-row pruning, for ablation tests.
export function unpruned(input) {
  return compute(input, false);
}

function compute(input, prune) {
  const copies = new Map();
  const { categories: n, budget: k, rows, options } = validate(input);
  const totals = Array(n).fill(0),
    ignored = [];
  let pairable = 0,
    observed = 0;
  // Balanced radix. Last coordinate is redundant since all shifts sum to zero.
  const radix = 2 * k + 1;
  const powers = totals.map((_, j) => (j === n - 1 ? 0 : radix ** j));
  const layers = Array.from({ length: k + 1 }, () => new Map());
  layers[0].set(0, { min: 0, max: 0, left: [], right: [] });
  for (let i = 0; i < rows.length; i++) {
    const base = histogram(rows[i], n);
    const m = base.reduce((s, x) => s + x, 0);
    if (m < 2) {
      ignored.push(i);
      continue;
    }
    pairable += m;
    observed += (m * m - squares(base)) * (SCALE / (m - 1));
    for (let j = 0; j < n; j++) totals[j] += base[j];
    if (!k || !options[i].some(Boolean)) continue;
    if (prune) {
      // Rows with the same multiset of (original, alternative set) pairs
      // can exchange any changed pattern, even after a column permutation.
      // At most k rows can change, but all rows count in the totals above.
      const sig = options[i]
        .map((s, j) => rows[i][j] + [...s].sort().join(""))
        .sort()
        .join("|");
      const count = copies.get(sig) ?? 0;
      if (count === k) continue;
      copies.set(sig, count + 1);
    }
    combine(layers, rowMoves(rows[i], i, options[i], k, powers, base, m), k);
  }
  const bounds = [];
  let low = null,
    high = null,
    missing = null;
  for (let budget = 0; budget <= k; budget++) {
    for (const [key, a] of layers[budget]) {
      let rest = key,
        sum = 0;
      const counts = totals.map((x, j) => {
        if (j === n - 1) return x - sum;
        const next = Math.floor((rest + k) / radix);
        const change = rest - next * radix;
        sum += change;
        rest = next;
        return x + change;
      });
      const den = SCALE * (pairable ** 2 - squares(counts));
      if (!den) {
        missing ??= a.left;
        continue;
      }
      const l = point(den, observed + a.max, pairable, a.right);
      const h = point(den, observed + a.min, pairable, a.left);
      if (!low || compare(l, low) < 0) low = l;
      if (!high || compare(h, high) > 0) high = h;
    }
    bounds.push({ budget, low, high, undefined: missing });
  }
  return { input, pairable, ignored, bounds };
}
