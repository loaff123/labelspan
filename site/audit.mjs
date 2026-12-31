import { solve, compare } from "./engine.mjs";

// A mandatory cell must appear in any one witness. Lock each of its
// cells in turn and test the entire remaining feasible set at the same cost.
export function audit(input, threshold) {
  if (
    !threshold ||
    Object.keys(threshold).sort().join(",") !== "den,num" ||
    !Number.isInteger(threshold.num) ||
    !Number.isInteger(threshold.den) ||
    threshold.den < 1 ||
    threshold.den > 9999999 ||
    Math.abs(threshold.num) > threshold.den
  )
    throw Error("Invalid threshold");
  const report = solve(input);
  function first(side, accept) {
    const witness = (b) =>
      side === "undefined"
        ? b.undefined
        : b[side] && accept(compare(b[side], threshold))
          ? b[side].changes
          : null;
    const found = report.bounds.find((b) => witness(b) !== null);
    if (!found) return null;
    const changes = witness(found);
    const checks = changes.map(([i, j]) => {
      const locked = { ...input, options: input.options.map((row) => row.slice()) };
      locked.options[i][j] = "";
      locked.budget = found.budget;
      const last = solve(locked).bounds.at(-1);
      const alternative = witness(last);
      return { cell: [i, j], required: alternative === null, alternative };
    });
    return { budget: found.budget, changes, checks };
  }
  return {
    report,
    threshold,
    below: first("low", (d) => d < 0),
    atLeast: first("high", (d) => d >= 0),
    undefined: first("undefined"),
  };
}
