import { examples } from "./examples.mjs";
import { validate } from "./engine.mjs";

const $ = (id) => document.getElementById(id);
const labels = {
  review: ["Which changes matter?", "哪些改判不可替代？"],
  reviewHint: [
    "Test a threshold of your choice across all limits. For each outcome, inspect a smallest set of changes. A required cell must change in every smallest set for that outcome. The fraction here is just an example.",
    "在全部更改上限内检验自选阈值。每种结果都提供一个更改数最少的方案。标为必需的格子，在达到该结果的所有最少更改方案中都要改变。预填分数仅作示例。",
  ],
  cut: ["Threshold (fraction)", "阈值（分数）"],
  check: ["Check threshold", "检验阈值"],
  atLeast: ["At least ", "达到或高于 "],
  below: ["Below ", "低于 "],
  required: ["Required", "必需"],
  unreachable: ["Unreachable within limit", "上限内无法达到"],
  inspectSet: ["Inspect this set", "查看此方案"],
  saveAudit: ["Save audit", "保存检验报告"],
  locked: ["Checking alternatives…", "正在逐格检验…"],
  badCut: [
    "Use a fraction from −1 to 1, e.g. 4/5, up to seven digits per part.",
    "请输入 −1 到 1 之间的分数，如 4/5，分子与分母各不超过七位。",
  ],
  avoidable: ["Replaceable", "可替代"],
  done: ["Minimum changes by outcome", "各结果的最少更改数"],
  open: ["Edit JSON", "编辑 JSON"],
  download: ["Save report", "保存报告"],
  kicker: ["NOMINAL LABELS · KRIPPENDORFF’S α", "名义尺度 · 克里彭多夫 α 系数"],
  title: ["How far can agreement shift?", "一致性系数能变化多少？"],
  intro: [
    "Set a limit on label changes. Explore the lowest and highest α possible under the alternatives you allow for each cell.",
    "设定可更改的标签数量上限，查看各单元格允许的备选标签能让 α 降到多低、升到多高。",
  ],
  example: ["Example", "示例"],
  budget: ["Change limit", "更改上限"],
  classic: ["Worked example", "计算示例"],
  fork: ["Restricted choices", "限定选项"],
  collapse: ["Loss of variation", "无变异情形"],
  films: ["Film reviews", "影评数据"],
  custom: ["Custom data", "自定义数据"],
  classicNote: [
    "Hughes (2021) worked example. Every observed label can switch to any other category.",
    "Hughes（2021）的计算示例。每个已观测标签均可改为其他任一类别。",
  ],
  forkNote: [
    "Synthetic example. Only the marked cells have alternatives.",
    "模拟示例。仅带圆点的单元格有备选标签。",
  ],
  collapseNote: [
    "Synthetic example. A single change can leave every usable rating in the same category.",
    "模拟示例。只需更改一个标签，所有有效评分就可能归入同一类别。",
  ],
  filmsEditedNote: [
    "160 sorted pairs reconstructed from aggregate counts, with custom alternatives. Columns indicate positions within pairs (1 against, 2 mixed, 3 in favour).",
    "根据汇总计数重建的 160 对影评标签，使用自定义备选项。列仅表示对内排序位置（1 差评、2 褒贬不一、3 好评）。",
  ],
  filmsNote: [
    "160 sorted pairs reconstructed from aggregate counts. Columns show positions, not reviewer identities. Only mixed labels can change in this experiment (1 against, 2 mixed, 3 in favour).",
    "根据汇总计数重建的 160 对影评标签。每对按编号排序，列只表示位置，不代表具体影评人。本实验仅允许更改中立或褒贬不一的标签（1 差评、2 褒贬不一、3 好评）。",
  ],
  bounds: ["Possible range of α", "α 的可达范围"],
  original: ["Original", "原始值"],
  chartHint: [
    "Choose a row to inspect changes up to that limit. The dashed line marks the original α when defined.",
    "选择一行，查看该上限内的更改方案。若原始 α 有定义，虚线标出其位置。",
  ],
  cap: ["Limit", "上限"],
  low: ["Minimum", "最小值"],
  high: ["Maximum", "最大值"],
  smallLow: ["Min", "最低"],
  smallHigh: ["Max", "最高"],
  undef: ["Undef.?", "可无定义"],
  undefined: ["Undefined", "无定义"],
  yes: ["Yes", "是"],
  no: ["No", "否"],
  inspect: ["Select an outcome", "选择结果"],
  matrix: ["Label matrix", "标签矩阵"],
  matrixHint: [
    "Select a rating to edit its alternatives. Arrows show one way to reach the selected outcome.",
    "选择评分可编辑备选标签。箭头显示达到所选结果的一种方案。",
  ],
  openCell: ["Alternatives", "有备选项"],
  changed: ["Changed", "已更改"],
  missing: ["Missing", "缺失"],
  skip: ["Skip the label matrix", "跳过标签矩阵"],
  unit: ["Unit", "单元"],
  coder: ["Coder", "编码员"],
  position: ["Position", "位置"],
  excluded: ["Excluded", "已排除"],
  usable: ["Usable ratings", "有效评分数"],
  ignored: ["Excluded rows", "排除行数"],
  read: ["What the range means", "如何解读范围"],
  caution: [
    "These are exact extremes for the allowed changes. Values between the endpoints may be unreachable. The range gives no confidence level and says nothing about which labels are correct.",
    "上下界是在允许的更改范围内精确求得的。区间内的数值未必都能达到。这一范围不代表置信区间，也无法判断标签是否正确。",
  ],
  method: ["Calculation and input format", "计算方法与输入格式"],
  explain: [
    "Nominal α = 1 − observed disagreement / expected disagreement. Rows with fewer than two ratings are excluded. Expected disagreement is recalculated for each assignment. α is undefined when no rows qualify or all usable ratings agree. Min and max cover defined results only. Each row of the chart starts from the original labels. Displayed decimals are rounded.",
    "名义尺度 α = 1 − 实际分歧度 / 期望分歧度。排除评分数少于两个的行。每种分配方案都会重新计算期望分歧度。没有有效行或所有有效评分相同，α 均无定义。最小值和最大值只统计有定义的结果。图表每一行都从原始标签出发。所示小数经过四舍五入。",
  ],
  format: [
    "JSON up to 256 KiB. Set categories to 2–5 and budget to 0–5. Use 1–500 equal-length strings in rows, each with 2–8 ratings. Digits start at 1. Use “-” for missing. In options, give each cell a string of distinct alternative digits excluding its current label, e.g. “23” for a 1. Use “” for fixed or missing ratings.",
    "JSON 大小上限为 256 KiB。categories 为 2–5，budget 为 0–5。rows 包含 1–500 个等长字符串，每行 2–8 个评分。标签从 1 开始，缺失写作 “-”。options 按行列为每格提供一个备选标签字符串，不得重复或包含原标签。例如原标签为 1，可填 “23”。固定或缺失的评分填空字符串。",
  ],
  license: ["MIT licence", "MIT 许可证"],
  privacy: [
    "Calculated in your browser. Saved reports include all input labels and alternatives.",
    "计算在浏览器内完成。保存的报告包含所有输入标签及备选项。",
  ],
  allow: ["Allowed replacements", "允许替换为"],
  cellHint: [
    "Clear all choices to fix this label. Keeping the original is always allowed.",
    "清空所有选项即可固定此标签。始终可以保留原标签。",
  ],
  apply: ["Apply choices", "应用选项"],
  cancel: ["Cancel", "取消"],
  jsonTitle: ["Edit the input", "编辑输入数据"],
  paste: ["Input or report JSON. Only input data is loaded.", "粘贴输入或报告 JSON。仅载入输入数据。"],
  load: ["Use this input", "使用此输入"],
  busy: ["Finding exact bounds…", "正在计算精确上下界…"],
  failure: ["Calculation failed. Please check your input.", "计算失败，请检查输入。"],
  invalid: ["Check the JSON and field constraints.", "请检查 JSON 语法和字段要求。"],
  limit: ["Input exceeds 256 KiB.", "输入超过 256 KiB。"],
  noMoves: ["Original labels unchanged.", "保留全部原标签。"],
  none: ["None", "无"],
  changes: ["Changes", "更改数"],
  undefReason: ["No variation among usable ratings.", "有效评分没有变异。"],
  noRows: ["No unit has two or more ratings.", "没有单元包含至少两个评分。"],
};
let zh = false,
  checkWorker,
  checked,
  feedback;
const t = (name) => labels[name][Number(zh)];
const create = (tag, text) => {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  return el;
};
const format = (point) => (point ? (point.num / point.den).toFixed(3).replace("-", "−") : "—");
const coordinate = (i, j) => t("unit") + " " + (i + 1) + ", " + column() + " " + (j + 1);
const column = () => (source.startsWith("films") ? t("position") : t("coder"));
let source = "classic",
  input = examples.classic,
  report,
  worker;
let selected = input.budget,
  target = "low",
  editing;
const outcomes = ["low", "high", "undefined"];

function translate() {
  document.documentElement.lang = zh ? "zh-Hans" : "en";
  document.title = "Labelspan · " + t("kicker");
  $("language").lang = zh ? "en" : "zh-Hans";
  $("language").textContent = zh ? "English" : "中文";
  for (const node of document.querySelectorAll("[data-t]")) node.textContent = t(node.dataset.t);
  $("source").textContent = source ? t(source + "Note") : "";
  renderAudit();
  if (report) render();
  else if ($("status").dataset.state === "busy") $("status").textContent = t("busy");
  else $("error").textContent = t("failure");
}

function solve(data, returnToCell) {
  resetAudit();
  $("review").hidden = true;
  worker?.terminate();
  input = data;
  report = null;
  selected = input.budget;
  $("preset").value = source && examples[source]?.options === input.options ? source : "custom";
  $("source").textContent = source ? t(source + "Note") : "";
  $("budget").value = input.budget;
  $("results").hidden = true;
  $("download").disabled = true;
  $("error").textContent = "";
  $("status").dataset.state = "busy";
  $("status").textContent = t("busy");
  function fail() {
    $("status").dataset.state = "error";
    $("status").textContent = "";
    $("error").textContent = t("failure");
  }
  try {
    const current = new Worker(new URL("./worker.mjs", import.meta.url), { type: "module" });
    worker = current;
    current.onerror = () => {
      if (worker === current) fail();
    };
    current.onmessage = (event) => {
      if (worker !== current) return;
      current.terminate();
      if (!event.data.report) return fail();
      report = event.data.report;
      render();
      $("results").hidden = false;
      $("review").hidden = false;
      if (returnToCell && document.activeElement === document.body) {
        const [i, j] = returnToCell;
        $("matrix")
          .querySelector('[data-row="' + i + '"][data-col="' + j + '"]')
          .focus();
      }
      $("download").disabled = false;
      $("status").textContent = "";
      $("status").dataset.state = "ready";
    };
    current.postMessage({ input });
  } catch {
    fail();
  }
}

function chart() {
  const root = $("chart"),
    baseline = report.bounds[0].low;
  $("baseline").textContent = t("original") + " α " + (baseline ? format(baseline) : t("undefined"));
  const header = create("div");
  header.className = "plot";
  const axis = create("span");
  axis.className = "axis";
  const min = report.bounds.at(-1).low;
  const floor = min && min.num < 0 ? -1 : 0;
  axis.append(create("span", floor), create("span", "1"));
  header.append(
    create("span", t("cap")),
    axis,
    create("span", t("smallLow")),
    create("span", t("smallHigh")),
    create("span", t("undef")),
  );
  root.replaceChildren(header);
  const x = (p) => ((p.num / p.den - floor) * 100) / (1 - floor);
  root.style.setProperty("--guide", baseline ? "block" : "none");
  if (baseline) root.style.setProperty("--base", x(baseline) + "%");
  for (const bound of report.bounds) {
    const { budget, low, high } = bound;
    const row = create("button"),
      track = create("span");
    row.dataset.budget = budget;
    row.className = "plot";
    track.className = "track";
    if (low) {
      const bar = create("span");
      bar.className = "bar";
      bar.style.setProperty("--start", x(low) + "%");
      bar.style.setProperty("--width", x(high) - x(low) + "%");
      track.append(bar);
    }
    const possible = t(bound.undefined ? "yes" : "no");
    row.setAttribute(
      "aria-label",
      [
        t("cap") + " " + budget,
        t("low") + " " + format(low),
        t("high") + " " + format(high),
        t("undefined") + " " + possible,
      ].join(", "),
    );
    row.append(
      create("span", budget),
      track,
      create("span", format(low)),
      create("span", format(high)),
      create("span", possible),
    );
    row.onclick = () => {
      selected = budget;
      showOutcome();
    };
    root.append(row);
  }
}

function showOutcome() {
  const bound = report.bounds[selected];
  if (!bound[target]) target = bound.low ? "low" : "undefined";
  for (const row of $("chart").querySelectorAll("button"))
    row.setAttribute("aria-pressed", String(+row.dataset.budget === selected));
  $("focus-title").textContent = zh
    ? "最多更改 " + selected + " 个标签"
    : "Up to " + selected + (selected === 1 ? " change" : " changes");
  for (const key of outcomes) {
    const value = key === "undefined" ? t(bound[key] ? "yes" : "no") : format(bound[key]);
    $(key).disabled = !bound[key];
    $(key).setAttribute("aria-pressed", String(key === target));
    $(key).replaceChildren(create("span", t(key)), create("b", value));
  }
  const point = bound[target];
  const changes = point.changes ?? point;
  const summary = $("summary");
  const exact = point.den
    ? "α = " + point.num + "/" + point.den
    : t(report.pairable ? "undefReason" : "noRows");
  summary.replaceChildren(
    create("strong", exact),
    " · " + (changes.length ? t("changes") + " " + changes.length : t("noMoves")),
  );
  const list = create("ul");
  const replacements = new Map();
  for (const [i, j, digit] of changes) {
    replacements.set(i + "," + j, digit);
    const item = create("li"),
      move = input.rows[i][j] + " → " + digit;
    const button = create("button", i + 1 + " / " + (j + 1) + " · " + move);
    button.setAttribute("aria-label", coordinate(i, j) + " " + move);
    button.onclick = () =>
      $("matrix")
        .querySelector('[data-row="' + i + '"][data-col="' + j + '"]')
        .focus();
    item.append(button);
    list.append(item);
  }
  if (changes.length) summary.append(list);
  matrix(replacements);
}

function matrix(replacements) {
  const { rows, options } = input;
  $("dimensions").textContent = rows.length + " × " + rows[0].length;
  $("counts").textContent =
    t("usable") +
    " " +
    report.pairable +
    " · " +
    t("ignored") +
    " " +
    report.ignored.length +
    (report.ignored.length ? " (*)" : "");
  const head = create("thead"),
    top = create("tr"),
    body = create("tbody");
  top.append(create("th", t("unit")));
  for (let j = 0; j < rows[0].length; j++) top.append(create("th", column() + " " + (j + 1)));
  head.append(top);
  const ignored = new Set(report.ignored);
  rows.forEach((row, i) => {
    const tr = create("tr"),
      label = create("th", i + 1);
    label.scope = "row";
    if (ignored.has(i)) {
      label.textContent += " *";
      label.title = t("excluded");
    }
    tr.append(label);
    [...row].forEach((digit, j) => {
      const cell = create("td");
      tr.append(cell);
      if (digit === "-") {
        cell.textContent = "–";
        cell.setAttribute("aria-label", t("missing"));
        return;
      }
      const replacement = replacements.get(i + "," + j),
        choices = options[i][j];
      const box = create("button", replacement ? digit + "→" + replacement : digit);
      Object.assign(box.dataset, { row: i, col: j, code: digit });
      box.classList.toggle("marker", !!choices);
      box.classList.toggle("changed", !!replacement);
      box.title =
        coordinate(i, j) +
        ", " +
        box.textContent +
        ", " +
        t("openCell") +
        " " +
        ([...choices].join(", ") || t("none"));
      box.setAttribute("aria-label", box.title);
      box.setAttribute("aria-haspopup", "dialog");
      box.onclick = () => editCell(i, j);
      cell.append(box);
    });
    body.append(tr);
  });
  $("matrix").replaceChildren(head, body);
}

function render() {
  chart();
  showOutcome();
}

function editCell(i, j) {
  editing = [i, j];
  $("cell-title").textContent = coordinate(i, j);
  $("original").textContent = t("original") + " " + input.rows[i][j];
  $("choices").replaceChildren();
  for (let digit = 1; digit <= input.categories; digit++) {
    if (String(digit) === input.rows[i][j]) continue;
    const label = create("label"),
      check = create("input");
    check.type = "checkbox";
    check.value = digit;
    check.checked = input.options[i][j].includes(digit);
    label.append(check, String(digit));
    $("choices").append(label);
  }
  $("editor").showModal();
}

$("cell-form").onsubmit = (event) => {
  event.preventDefault();
  const [i, j] = editing;
  const options = [...$("choices").querySelectorAll(":checked")].map((c) => c.value).join("");
  $("editor").close();
  if (options === input.options[i][j]) return;
  const data = structuredClone(input);
  data.options[i][j] = options;
  source = source.startsWith("films") ? "filmsEdited" : "";
  solve(data, editing);
};
$("close-cell").onclick = () => $("editor").close();
$("open-json").onclick = () => {
  $("json").value = JSON.stringify(input, null, 2);
  $("json-error").textContent = "";
  $("importer").showModal();
};
$("close-json").onclick = () => $("importer").close();
$("json-form").onsubmit = (event) => {
  event.preventDefault();
  try {
    const text = $("json").value;
    if (new Blob([text]).size > 256 * 1024) {
      $("json-error").textContent = t("limit");
      return;
    }
    const raw = JSON.parse(text);
    const data = raw?.report?.input ?? raw?.input ?? raw;
    validate(data);
    $("importer").close();
    target = "low";
    source = JSON.stringify(data.rows) === JSON.stringify(examples.films.rows) ? "filmsEdited" : "";
    solve(data);
  } catch (e) {
    $("json-error").textContent = t("invalid") + (e instanceof SyntaxError ? "" : " " + e.message);
  }
};
function download(data, name) {
  const link = create("a");
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
$("language").onclick = () => {
  zh = !zh;
  translate();
};
$("preset").onchange = (event) => {
  source = event.target.value;
  target = "low";
  solve(examples[source]);
};
for (let n = 0; n <= 5; n++) $("budget").add(new Option(n, n));
$("budget").onchange = (event) => solve({ ...input, budget: +event.target.value });
for (const key of outcomes)
  $(key).onclick = () => {
    target = key;
    showOutcome();
  };
$("download").onclick = () => download(report, "labelspan-report.json");
$("save-audit").onclick = () => download(checked, "labelspan-audit.json");

function resetAudit() {
  checkWorker?.terminate();
  checkWorker = null;
  checked = null;
  feedback = null;
  renderAudit();
}

function renderAudit() {
  $("save-audit").hidden = !checked;
  $("audit-status").textContent = feedback ? t(feedback) : "";
  const root = $("audit-results");
  root.replaceChildren();
  if (!checked) return;
  const ratio = checked.threshold.num + "/" + checked.threshold.den;
  for (const [key, mode] of [
    ["below", "low"],
    ["atLeast", "high"],
    ["undefined", "undefined"],
  ]) {
    const entry = checked[key],
      col = create("div");
    root.append(col);
    col.append(create("h3", t(key) + (key === "undefined" ? "" : ratio)));
    if (!entry) {
      col.append(create("p", t("unreachable")));
      continue;
    }
    col.append(create("p", t("changes") + " · " + entry.budget));
    for (const {
      cell: [i, j],
      required,
    } of entry.checks) {
      col.append(create("p", coordinate(i, j) + " · " + t(required ? "required" : "avoidable")));
    }
    const show = create("button", t("inspectSet"));
    show.onclick = () => {
      selected = entry.budget;
      target = mode;
      showOutcome();
      $(target).focus();
    };
    col.append(show);
  }
}
$("cut").oninput = resetAudit;
$("audit-form").onsubmit = (event) => {
  event.preventDefault();
  resetAudit();
  const value = $("cut").value.trim();
  const [num, den] = value.split("/").map(Number);
  if (!/^-?[0-9]{1,7}\/[1-9][0-9]{0,6}$/.test(value) || Math.abs(num) > den) {
    feedback = "badCut";
    return renderAudit();
  }
  feedback = "locked";
  renderAudit();
  try {
    const current = new Worker(new URL("./worker.mjs", import.meta.url), { type: "module" });
    checkWorker = current;
    current.onmessage = current.onerror = (event) => {
      if (checkWorker !== current) return;
      current.terminate();
      checked = event.data?.audit;
      feedback = checked ? "done" : "failure";
      renderAudit();
    };
    current.postMessage({ input, threshold: { num, den } });
  } catch {
    feedback = "failure";
    renderAudit();
  }
};
translate();
solve(input);
