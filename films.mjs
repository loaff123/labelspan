// Unordered label pairs derived from published aggregate counts.
// Columns are sorted within each pair, so they do not identify reviewers.
const rows = [];
for (const [labels, count] of Object.entries({ 11: 24, 22: 13, 33: 64, 12: 16, 13: 23, 23: 20 })) {
  for (let i = 0; i < count; i++) rows.push(labels);
}
export const films = {
  categories: 3,
  budget: 5,
  rows,
  options: rows.map((row) => [...row].map((x) => (x === "2" ? "13" : ""))),
};
