// Rows: stratum, successes in group 1, total in group 1, successes in group 2, total in group 2.
export const cases = [
  {
    title: "Berkeley admissions",
    groups: ["Men", "Women"],
    by: "Dept.",
    metric: "admitted",
    unit: "applications",
    source: "UC Berkeley • 1973",
    rows: [
      ["A", 512, 825, 89, 108],
      ["B", 353, 560, 17, 25],
      ["C", 120, 325, 202, 593],
      ["D", 138, 417, 131, 375],
      ["E", 53, 191, 94, 393],
      ["F", 22, 373, 24, 341],
    ],
    story:
      "Six graduate departments. The overall admission rates differ. What if both groups applied to each department in the same proportions?",
    note: "A and B admitted over 60% of each group. About 51% of applications from men went to A or B, compared with 7% from women. The counts cannot tell us why people applied where they did or whether decisions were fair.",
  },
  {
    title: "Free throws",
    groups: ["Red", "Blue"],
    by: "Round",
    metric: "made",
    unit: "shots",
    source: "Practice • synthetic",
    rows: [
      ["Fresh", 18, 20, 68, 80],
      ["Tired", 40, 80, 8, 20],
    ],
    story:
      "Two teams practice free throws before and after a sprint. Which team has the higher make rate if both teams take the same share of shots while tired?",
    note: "Red shot better both fresh and tired. Red took four in five shots while tired. Blue took just one in five. This is a strict Simpson reversal: the overall ordering goes against every row.",
  },
  {
    title: "Bus reliability",
    groups: ["East", "West"],
    by: "Traffic",
    metric: "on time",
    unit: "trips",
    source: "Practice • synthetic",
    rows: [
      ["Quiet", 76, 80, 17, 20],
      ["Busy", 14, 20, 48, 80],
    ],
    story:
      "East and West run different shares of trips at rush hour. Which line is more often on time with the same mix of busy and quiet trips?",
    note: "East has the higher rate in both traffic conditions and overall. The original mix exaggerates its lead. Matching can shrink a gap without reversing it.",
  },
  {
    title: "Exam prep",
    groups: ["Print", "Audio"],
    by: "Item",
    metric: "correct",
    unit: "answers",
    source: "Practice • synthetic",
    rows: [
      ["Short", 72, 80, 18, 20],
      ["Long", 8, 20, 32, 80],
    ],
    story:
      "Two study formats have different proportions of short and long questions. What happens to the score gap with the same question mix?",
    note: "Both formats score 90% on short questions and 40% on long ones. Once the mix matches, the gap disappears. The original scores alone could not tell us which study format works better.",
  },
];
export function measure(rows, t = 0) {
  if (
    !Number.isFinite(t) ||
    t < 0 ||
    t > 1 ||
    !Array.isArray(rows) ||
    !rows.length
  )
    throw RangeError("Expected rows and a mixing fraction from 0 to 1");
  const totals = [0, 0],
    wins = [0, 0];
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 5)
      throw TypeError("Expected five columns");
    for (const i of [0, 1]) {
      const a = row[1 + 2 * i],
        n = row[2 + 2 * i];
      if (
        !Number.isSafeInteger(a) ||
        !Number.isSafeInteger(n) ||
        n <= 0 ||
        a < 0 ||
        a > n
      )
        throw RangeError("Invalid counts");
      totals[i] += n;
      wins[i] += a;
    }
  }
  const population = totals[0] + totals[1];
  if (!Number.isSafeInteger(population))
    throw RangeError("Pooled counts exceed integer precision");
  const rates = [0, 0];
  const parts = rows.map(([name, a, n, b, m]) => {
    const target = (n + m) / population;
    const rate = [a / n, b / m];
    const weight = [n / totals[0], m / totals[1]].map(
      (w) => w + (target - w) * t,
    );
    for (const i of [0, 1]) rates[i] += rate[i] * weight[i];
    return {
      name,
      rate,
      weight,
      target,
      counts: [
        [a, n],
        [b, m],
      ],
    };
  });
  const gap = rates[0] - rates[1];
  return {
    parts,
    rates,
    wins,
    totals,
    gap,
    leader: Math.abs(gap) < 1e-10 ? 2 : gap > 0 ? 0 : 1,
  };
}
export function crossing(rows) {
  // The interpolated gap is linear. Use the same tie rule as the displayed leader.
  const start = measure(rows);
  const end = measure(rows, 1);
  if (start.leader === 2 || end.leader === 2 || start.leader === end.leader)
    return null;
  return start.gap / (start.gap - end.gap);
}
