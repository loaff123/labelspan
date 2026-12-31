"""Check the JS solver by enumerating complete tables and unordered rating pairs."""

from fractions import Fraction
from itertools import combinations, product
from pathlib import Path
from random import Random
import json
import subprocess

SEED = 20270101
ROOT = Path(__file__).resolve().parents[1]


def usable(rows):
    return [unit for unit in (row.replace("-", "") for row in rows) if len(unit) >= 2]


def disagreements(labels):
    return sum(a != b for a, b in combinations(labels, 2))


def alpha(rows):
    units = usable(rows)
    pooled = "".join(units)
    between = disagreements(pooled)
    if not between:
        return None
    # The factors of two for ordered pairs and the common rating count cancel.
    within = sum(Fraction(disagreements(unit), len(unit) - 1) for unit in units)
    return 1 - within / Fraction(between, len(pooled) - 1)


def brute_force(data):
    """Accumulate all exact values, including None, at each at-most budget."""
    cells = [(r, c, opts) for r, row in enumerate(data["options"])
             for c, opts in enumerate(row) if opts]
    rows = list(map(list, data["rows"]))
    values = set()
    bounds = []
    tables = 0
    for k in range(data["budget"] + 1):
        for chosen in combinations(cells, k):
            for labels in product(*(opts for _, _, opts in chosen)):
                for (r, c, _), label in zip(chosen, labels):
                    rows[r][c] = label
                values.add(alpha(["".join(row) for row in rows]))
                tables += 1
            for r, c, _ in chosen:
                rows[r][c] = data["rows"][r][c]
        defined = values - {None}
        bounds.append((min(defined, default=None), max(defined, default=None),
                       None in values))
    return bounds, tables


def check(condition, message):
    if not condition:
        raise AssertionError(message)


def replay(data, changes, budget):
    check(isinstance(changes, list) and len(changes) <= budget, "invalid edit count")
    rows = list(map(list, data["rows"]))
    seen = set()
    for move in changes:
        check(isinstance(move, list) and len(move) == 3, "invalid edit")
        r, c, digit = move
        check(type(r) is int and type(c) is int and 0 <= r < len(rows)
              and 0 <= c < len(rows[r]), "invalid position")
        check((r, c) not in seen, "repeated position")
        check(isinstance(digit, str) and len(digit) == 1
              and digit in data["options"][r][c], "disallowed replacement")
        seen.add((r, c))
        rows[r][c] = digit
    return alpha(["".join(row) for row in rows])


def verify(data, report, expected):
    check(report["input"] == data, "input changed")
    check(report["pairable"] == sum(map(len, usable(data["rows"]))), "rating count")
    ignored = [i for i, row in enumerate(data["rows"]) if not usable([row])]
    check(report["ignored"] == ignored, "ignored rows")
    check(len(report["bounds"]) == len(expected), "budget count")
    witnesses = 0
    for k, (low, high, undefined) in enumerate(expected):
        result = report["bounds"][k]
        check(result["budget"] == k, "budget order")
        for key, value in (("low", low), ("high", high)):
            point = result[key]
            check((point is None) == (value is None), f"{key} presence at {k}")
            if point is not None:
                n, d = point["num"], point["den"]
                check(type(n) is int and type(d) is int and (n, d) == value.as_integer_ratio(),
                      f"{key} at {k}: expected {value}, got {n}/{d}")
                check(replay(data, point["changes"], k) == value,
                      f"{key} witness at {k}")
                witnesses += 1
        changes = result["undefined"]
        check((changes is not None) == undefined, f"undefined presence at {k}")
        if changes is not None:
            check(replay(data, changes, k) is None, f"undefined witness at {k}")
            witnesses += 1
    return witnesses


def case(categories, budget, rows, edits=()):
    options = [[""] * len(row) for row in rows]
    for r, c, digits in edits:
        options[r][c] = digits
    return dict(categories=categories, budget=budget, rows=rows, options=options)


def boundary_cases():
    return {
        "wrong_witness_control": case(2, 1, ["11", "22"], [(0, 0, "2")]),
        "no_ratings": case(2, 0, ["--"]),
        "no_pairs": case(2, 5, ["1-", "--", "-2"], [(0, 0, "2"), (2, 1, "1")]),
        "constant": case(2, 5, ["11", "11"]),
        "becomes_defined": case(2, 5, ["22"], [(0, 1, "1")]),
        "becomes_undefined": case(2, 1, ["12"], [(0, 0, "2")]),
        "single_pair": case(2, 0, ["12"]),
        "perfect": case(2, 5, ["11", "22"]),
        "zero": case(2, 0, ["11", "21"]),
        "ignore_mutable": case(3, 5, ["1--", "222", "33-", "--3"],
                               [(0, 0, "32"), (3, 2, "1")]),
        "uneven": case(5, 5, ["1----2--", "12345543", "3--3--2-", "--------",
                             "1234----", "12345---", "123451--", "1234512-"],
                       [(0, 5, "5431"), (1, 2, "15"), (2, 0, "2")]),
        "tied_moves": case(2, 5, ["12", "12", "21"],
                          [(r, c, "2" if digit == "1" else "1")
                           for r, row in enumerate(["12", "12", "21"])
                           for c, digit in enumerate(row)]),
        "largest_shape": case(5, 0, ["12345543"] * 500),
    }


def seeded_cases(count=300):
    rng = Random(SEED)
    for i in range(count):
        cats = rng.randint(2, 5)
        labels = "12345"[:cats]
        width = rng.randint(2, 6)
        missing = rng.choice([0, .1, .3, .6])
        rows = ["".join("-" if rng.random() < missing else rng.choice(labels)
                        for _ in range(width)) for _ in range(rng.randint(1, 5))]
        cells = [(r, c) for r, row in enumerate(rows)
                 for c, digit in enumerate(row) if digit != "-"]
        edits = []
        for r, c in rng.sample(cells, min(len(cells), rng.randint(1, 6))):
            other = labels.replace(rows[r][c], "")
            edits.append((r, c, "".join(rng.sample(other, rng.randint(1, len(other))))))
        yield case(cats, i % 6, rows, edits)


def node(script, data=None):
    result = subprocess.run(["node", "--input-type=module", "-e", script],
                            cwd=ROOT, input=json.dumps(data), text=True,
                            stdout=subprocess.PIPE, check=True)
    return json.loads(result.stdout)


def main():
    cases = boundary_cases()
    random_cases = list(seeded_cases())
    cases.update((f"seeded_{i}", data) for i, data in enumerate(random_cases))
    examples = node("""
        import {examples} from './site/examples.mjs';
        const {classic, fork, collapse} = examples;
        console.log(JSON.stringify({classic, fork, collapse}));
    """)
    # Enumerating the fully open classic table at K=3 would dominate test time.
    examples["classic"]["budget"] = 1
    cases.update(examples)
    for name, value in (("perfect", 1), ("zero", 0), ("constant", None),
                        ("single_pair", 0), ("tied_moves", Fraction(-2, 3)),
                        ("classic", Fraction(113, 152))):
        check(alpha(cases[name]["rows"]) == value, f"{name} baseline")
    reports = node("""
        import {solve} from './site/engine.mjs';
        import {readFileSync} from 'node:fs';
        console.log(JSON.stringify(JSON.parse(readFileSync(0, 'utf8')).map(solve)));
    """, list(cases.values()))
    tables = budgets = witnesses = 0
    for (name, data), report in zip(cases.items(), reports, strict=True):
        expected, count = brute_force(data)
        tables += count
        budgets += len(expected)
        try:
            witnesses += verify(data, report, expected)
            if name == "wrong_witness_control":
                # A legal change with the wrong score must fail even if bounds match.
                report["bounds"][1]["high"]["changes"] = [[0, 0, "2"]]
                try:
                    verify(data, report, expected)
                except AssertionError as exc:
                    check(str(exc) == "high witness at 1", "wrong rejection reason")
                else:
                    raise AssertionError("accepted incorrect witness")
        except AssertionError as exc:
            raise AssertionError(f"{name}: {exc}") from exc
    print(json.dumps(dict(seed=SEED, random_cases=len(random_cases),
                          cases=len(cases), budgets=budgets, tables=tables,
                          witnesses=witnesses, corrupt_witness_rejected=True,
                          example_budgets={k: x["budget"] for k, x in examples.items()})))


if __name__ == "__main__":
    main()
