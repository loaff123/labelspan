import { films } from "./films.mjs";
// Nominal example in Hughes (2021), transposed to unit rows with '-' missing.
const rows = [
  "11-1",
  "2232",
  "3333",
  "3333",
  "2222",
  "1234",
  "4444",
  "1121",
  "2222",
  "-555",
  "--11",
  "-3--",
];
export const examples = {
  films,
  classic: {
    categories: 5,
    budget: 3,
    rows,
    options: rows.map((r) => [...r].map((c) => (c === "-" ? "" : "12345".replace(c, "")))),
  },
  fork: {
    categories: 3,
    budget: 3,
    rows: ["112", "111", "232", "332"],
    options: [
      ["", "", "1"],
      ["", "2", ""],
      ["3", "2", ""],
      ["", "2", "3"],
    ],
  },
  collapse: {
    categories: 2,
    budget: 2,
    rows: ["11", "11", "12", "1-"],
    options: [
      ["", "2"],
      ["", ""],
      ["", "1"],
      ["", ""],
    ],
  },
};
