import { audit } from "./site/audit.mjs";
import { readFileSync, statSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { solve, validate } from "./site/engine.mjs";
import { examples } from "./site/examples.mjs";
import { films } from "./site/films.mjs";

function read(path) {
  const stat = statSync(path);
  if (!stat.isFile() || stat.size > 262144) throw Error("Expected a regular file up to 256 KiB");
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(path)));
}
const presets = examples;
function run(args) {
  const [mode, file] = args;
  const print = (value) => console.log(JSON.stringify(value));
  if (!args.length) return print(solve(films));
  if (args.length === 1 && !mode.startsWith("--")) return print(solve(read(mode)));
  if (args.length === 3 && mode === "--audit") {
    if (!/^-?[0-9]{1,7}\/[1-9][0-9]{0,6}$/.test(args[2])) throw Error("Expected a fraction such as 4/5");
    const [num, den] = args[2].split("/").map(Number);
    if (Math.abs(num) > den) throw Error("Threshold outside [-1,1]");
    return print(audit(read(file), { num, den }));
  }
  if (args.length === 2) {
    if (mode === "--example" && Object.hasOwn(presets, file)) return print(presets[file]);
    if (mode === "--verify") {
      const report = read(file);
      const expected = Object.hasOwn(report ?? {}, "threshold")
        ? audit(report.report.input, report.threshold)
        : solve(report.input);
      if (!isDeepStrictEqual(expected, report)) throw Error("Report differs from replay");
      return console.log("Verified");
    }
    if (mode === "--table") {
      const stat = statSync(file);
      if (!stat.isFile() || stat.size > 262144) throw Error("Expected a regular file up to 256 KiB");
      const lines = readFileSync(file, "utf8")
        .replace(/\r?\n$/, "")
        .split(/\r?\n/);
      const rows = lines.map((line) =>
        line
          .split("\t")
          .map((x) => {
            if (!/^[1-5-]?$/.test(x)) throw Error("Use digits 1 to 5, dash or an empty cell");
            return x || "-";
          })
          .join(""),
      );
      const categories = Math.max(
        2,
        ..."12345"
          .split("")
          .filter((c) => rows.some((r) => r.includes(c)))
          .map(Number),
      );
      // Start with everything locked. Review alternatives before solving.
      return print(
        validate({ categories, budget: 3, rows, options: rows.map((r) => Array(r.length).fill("")) }),
      );
    }
  }
  throw Error(
    "Usage: node cli.mjs [input.json | --table units.tsv | --example classic|fork|collapse|films | --audit input.json 4/5 | --verify report.json]",
  );
}
try {
  run(process.argv.slice(2));
} catch (e) {
  console.error(e instanceof SyntaxError ? "Invalid JSON" : e.message);
  process.exitCode = 1;
}
