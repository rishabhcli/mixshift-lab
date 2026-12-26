import test from "node:test";
import assert from "node:assert/strict";
import { cases, measure, crossing } from "../web/model.mjs";
const almost = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, `${a} != ${b}`);
test("a tiny lead at 77 percent is distinct from the true crossing", () => {
  const rows = cases[0].rows,
    m = measure(rows, 0.77);
  assert.equal(m.leader, 1);
  assert.equal((100 * Math.abs(m.gap)).toFixed(3), "0.025");
  assert.equal(measure(rows, crossing(rows)).leader, 2);
  assert.equal(measure(rows, 0.76).leader, 0);
});
test("a single row and identical weights leave rates unchanged", () => {
  const examples = [
    [["only", 0, 1, 1, 1]],
    [
      ["a", 2, 3, 4, 6],
      ["b", 1, 5, 1, 10],
    ],
  ];
  for (const rows of examples) {
    const observed = measure(rows);
    for (const t of [0, 0.1, 0.5, 0.85, 1]) {
      const m = measure(rows, t);
      almost(m.gap, observed.gap);
      m.rates.forEach((v, i) => almost(v, observed.rates[i]));
    }
    assert.equal(crossing(rows), null);
  }
});
test("changing order, swapping groups and uniformly replicating counts preserve the predicted relationships", () => {
  for (const { rows } of cases) {
    const swap = rows.map(([k, a, n, b, m]) => [k, b, m, a, n]);
    const scale = rows.map(([k, ...xs]) => [k, ...xs.map((v) => v * 17)]);
    for (const t of [0, 0.05, 0.12, 0.39, 0.7, 0.98, 1]) {
      const m = measure(rows, t);
      almost(m.gap, -measure(swap, t).gap);
      almost(m.gap, measure(scale, t).gap);
      almost(m.gap, measure([...rows].reverse(), t).gap);
    }
  }
});
test("250 seeded tables agree with an independent aggregate and pooled calculation", () => {
  let seed = 261226;
  const pick = (n) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed % n;
  };
  for (let j = 0; j < 250; j++) {
    const rows = Array.from({ length: 2 + pick(8) }, (_, k) => {
      const n = 1 + pick(500),
        m = 1 + pick(500);
      return [String(k), pick(n + 1), n, pick(m + 1), m];
    });
    const sum = (fn) => rows.reduce((s, r) => s + fn(r), 0);
    const population = sum((r) => r[2] + r[4]);
    const t = pick(101) / 100;
    const m = measure(rows, t);
    for (const i of [0, 1]) {
      const at = 1 + i * 2;
      const observed = sum((r) => r[at]) / sum((r) => r[at + 1]);
      const expected =
        sum((r) => ((r[2] + r[4]) * r[at]) / r[at + 1]) / population;
      almost(observed + (expected - observed) * t, m.rates[i]);
    }
  }
});
