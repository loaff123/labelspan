# Labelspan

[Open the live explorer · 在线体验](https://loaff123.github.io/labelspan/)

One changed label can take the worked example from 0.743 to 0.809. Does that depend on a particular reviewer’s cell? In this case, two different single edits cross 0.8. Neither cell is indispensable.

Labelspan measures how far **nominal Krippendorff’s alpha** can move when a small number of recorded labels are in doubt. Give each cell its own permitted alternatives. Inspect the exact lowest and highest defined scores, whether alpha can become undefined, and which cells every minimum-change threshold crossing must touch. The calculation updates expected disagreement as the labels change. It runs locally in a browser worker or in Node.

Use it to plan a review and disclose sensitivity. Preserve independent ratings and decide the acceptable alternatives before looking at the result. Agreement cannot tell you which label is correct.

## Try it

From the repository root with Node 22.18+ and no packages, run the film review case offline.

```sh
node cli.mjs > films-report.json
node cli.mjs --verify films-report.json
```

The 160 pairs come from published aggregate counts. Labels 1, 2 and 3 mean con, mixed and pro. Only mixed ratings may change in this hypothetical test. Original alpha is 12052/30873. With up to five changes the defined extremes are 9887/30303 and 409/931. Pairs are sorted internally, so columns carry no reviewer identity. The example treats all different labels as equally different.

For the interface run `python3 -m http.server 8000 --bind 127.0.0.1 --directory site` and open http://127.0.0.1:8000/ . The static files use relative paths and need an HTTP origin for JavaScript modules. No data service is involved.

1. In **Worked example** select limit 1 and **Maximum**. Follow the change button to unit 8, coder 3.
2. Run **Check threshold** with 4/5. Select the matrix cell and clear alternative 1. Run the check again. Unit 2, coder 3 is now required to reach that threshold in one edit.
3. Try **Loss of variation** and select **Undefined**. The only remaining usable category has zero expected disagreement. Review how excluded rows are marked.
4. Use Tab and Enter or Space, Escape to close dialogs, and the skip link before the matrix. Scroll the matrix for wide inputs. **Save report** includes all limits. **Save audit** includes alternative witnesses. Both contain the complete input. Paste a saved report under **Edit JSON** to recompute from its input. Use the CLI to check the saved results themselves.

## Prepare data and check an audit

```sh
node cli.mjs --example classic > input.json
node cli.mjs --audit input.json 4/5 > crossing.json
node cli.mjs --verify crossing.json
printf '1\t2\t-\n3\t3\t2\n' > ratings.tsv
node cli.mjs --table ratings.tsv > locked.json
node cli.mjs locked.json
```

TSV has no header. Each row is a unit. Use a single digit per rating and blanks or dashes for missing cells. The converter locks everything, uses the largest observed code (at least 2) for the category count and sets budget 3. Edit the options before testing changes. Use only de-identified labels. Example input:

```json
{"categories":3,"budget":1,"rows":["12-","332"],"options":[["","13",""],["2","",""]]}
```

The second cell of the first unit can keep 2 or become 1 or 3. Each change costs one. JSON coordinates in a witness `[row,column,newDigit]` start at zero. The interface starts at one. The CLI accepts thresholds as fractions in [−1,1] with up to seven digits per component and a positive denominator. The two sides are strictly below and at least. Undefined is separate. A null result means unreachable within the budget. An empty list of changes means the original table already qualifies.

## Limits and reproduction

1–500 rows, 2–8 columns, 2–5 categories numbered from 1, 0–5 changes, 256 KiB input limit. Rows with fewer than two ratings never count. Missingness is fixed. No ordinal weighting, linked corrections or probabilistic error model. Endpoints are attainable but intermediate scores can have gaps. The result gives no confidence level. Large, heterogeneous tables can take seconds and a threshold audit may solve several times.

```sh
sh tests/run.sh
npm ci --ignore-scripts --no-audit --no-fund
BENCH=1 BROWSER=1 sh tests/run.sh
```

The first command is offline with Node and Python 3.11+. Browser checks use the locked development packages and system Chromium. Set CHROMIUM to its executable path if needed. Run on Linux for the RSS measurement. See [technical report](REPORT.md) for the method, sources, test design, results and negative findings. [MIT licence and data notes](LICENSE).

## 中文说明

Labelspan 用于检查多人标注的一致性结论是否依赖少数有争议的分类。每个格子都可以单独指定可替代标签。程序随每种改判重新计算随机分歧基线，求名义型 Krippendorff α 的精确上下界，并单独判断系数能否变成无定义。

在内置计算示例中，最多改动一格就能从 0.743 达到 0.809。点击「检验阈值」，用 4/5 检查最少改判数。第 8 行第 3 列可以替换为 1，但达到阈值还有其他办法。取消该备选后重新检查，就会发现第 2 行第 3 列成为一步达标的必需位置。阈值只是演示参数。请事先说明哪些改判有依据，保留原始评分，避免按分数倒推正确标签。

**离线运行**需要 Node 22.18 或更新版本。在项目根目录执行 `node cli.mjs` 可复现 160 对电影评论分类案例。配对由文献汇总数据重建，列按编号排序，不代表具体影评人。实验假设只有“褒贬不一”可以改判。原始 α 约为 0.3904，改动不超过五格时约为 0.3263 至 0.4393。用上方命令启动静态网页并选择「中文」，或使用命令行导入无表头 TSV。导入默认锁定所有格子，需要自行填写备选项。下载报告含全部输入，可用 `node cli.mjs --verify 报告文件名` 复算，注意保护数据。

每行代表一个对象，允许 1–500 行、2–8 列、2–5 类、最多 5 次改判。空缺写作短横线，不补全。每行少于两次有效评分时整行排除。网页从 1 编号，JSON 下标从 0 开始。仅适用无序分类和独立可选的改判，不能据此判断标注正误。上下界之间可能有空档，也没有置信区间含义。

运行 `sh tests/run.sh` 可离线复核，另需 Python 3.11 以上。完整测试按英文部分安装锁定的测试依赖并运行。算法、反例、压力测试、数据来源与许可见 [技术报告](REPORT.md) 和 [许可说明](LICENSE)。
