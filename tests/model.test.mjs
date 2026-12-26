import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cases, measure, crossing } from "../web/model.mjs";
const near = (x, y) =>
  assert.ok(Math.abs(x - y) < 1e-10, `${x} differs from ${y}`);
const rows = cases[0].rows;
test("reconstruct each row from the 24 archived cells", () => {
  const cells = readFileSync(
    new URL("../web/admissions.csv", import.meta.url),
    "utf8",
  )
    .trim()
    .split("\n")
    .slice(1)
    .map((l) => l.split(","));
  assert.equal(cells.length, 24);
  for (const [name, a, n, b, m] of rows)
    assert.deepEqual(
      cells.filter((r) => r[3] === name).map((r) => +r[4]),
      [a, n - a, b, m - b],
    );
});
test("published totals", () => {
  const r = measure(rows);
  assert.deepEqual(r.wins, [1198, 557]);
  assert.deepEqual(r.totals, [2691, 1835]);
  near(r.rates[0], 1198 / 2691);
  near(r.rates[1], 557 / 1835);
});
test("pooled target by direct standardization", () => {
  const m = measure(rows, 1);
  assert.equal(m.leader, 1);
  for (const i of [0, 1])
    near(
      m.rates[i],
      rows.reduce(
        (s, r) => s + ((r[2] + r[4]) * r[1 + 2 * i]) / r[2 + 2 * i],
        0,
      ) / 4526,
    );
});
test("separate reversal, persistent lead and tie", () => {
  assert.deepEqual(
    cases.map((c) => [measure(c.rows).leader, measure(c.rows, 1).leader]),
    [
      [0, 1],
      [1, 0],
      [0, 0],
      [0, 2],
    ],
  );
});
test("crossings are real and absent for a persistent lead or terminal tie", () => {
  for (const c of cases.slice(0, 2))
    near(measure(c.rows, crossing(c.rows)).gap, 0);
  for (const c of cases.slice(2)) assert.equal(crossing(c.rows), null);
});
for (const c of cases)
  test(
    c.title +
      ": 101 feasible mixtures keep all rates fixed and weights normalized",
    () => {
      const raw = measure(c.rows);
      for (let k = 0; k <= 100; k++) {
        const v = measure(c.rows, k / 100);
        for (const i of [0, 1]) {
          near(
            v.parts.reduce((n, p) => n + p.weight[i], 0),
            1,
          );
          assert.ok(v.rates[i] >= 0 && v.rates[i] <= 1);
          v.parts.forEach((p, j) => near(p.rate[i], raw.parts[j].rate[i]));
          if (k === 100) v.parts.forEach((p) => near(p.weight[0], p.weight[1]));
        }
      }
    },
  );
test("reject empty, zero denominator, impossible, non-integer and invalid mix", () => {
  for (const bad of [
    [],
    [["x", 1, 0, 1, 3]],
    [["x", 3, 2, 1, 2]],
    [["x", 1.5, 2, 1, 2]],
  ])
    assert.throws(() => measure(bad));
  for (const t of [NaN, -1, 2]) assert.throws(() => measure(rows, t));
});
