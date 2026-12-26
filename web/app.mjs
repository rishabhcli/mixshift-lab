import { cases, measure, crossing } from "./model.mjs";
const $ = (id) => document.getElementById(id),
  pct = (v) => (100 * v).toFixed(1) + "%",
  labels = (c) => [...c.groups, "Tie"];
let active = 0,
  records = cases.map(() => ({ guess: null, t: 0, seen: false, answer: null }));
const exercise = [
  [
    "Only the mix changed.",
    "The rates within rows changed.",
    "This proves which group received fair treatment.",
  ],
  [
    "Overall rates always give the same ranking.",
    "Most Red shots came after the sprint.",
    "Both teams took equal shares of tired shots.",
  ],
  [
    "Matching always flips the leader.",
    "East and West now have equal rates.",
    "East leads within each traffic condition.",
  ],
  [
    "Print and Audio have identical rates within each item type.",
    "Print does better on short items.",
    "Audio does better on long items.",
  ],
];
const key = [0, 1, 2, 0];
const winner = (c, m) =>
  m.leader === 2
    ? "Tie"
    : c.groups[m.leader] +
      " higher by " +
      (Math.abs(m.gap) * 100).toFixed(Math.abs(m.gap) < 0.001 ? 3 : 1) +
      " points";
function render() {
  const c = cases[active],
    r = records[active],
    started = r.guess !== null,
    raw = measure(c.rows),
    matched = measure(c.rows, 1);
  $("tabs").innerHTML = cases
    .map(
      (v, i) =>
        `<button data-go="${i}" aria-current="${i === active ? "step" : "false"}"><b>${records[i].answer !== null ? "✓" : `0${i + 1}`}</b> ${v.title}</button>`,
    )
    .join("");
  $("stage").innerHTML =
    `<div class="intro"><div class="eyebrow">${c.source} &nbsp; / &nbsp; ${(raw.totals[0] + raw.totals[1]).toLocaleString("en-US")} ${c.unit}</div><h1 tabindex="-1" id="title">${c.title}</h1><p>${c.story}</p></div>
 <div class="bench"><article><div class="sub"><h2 id="caption">Observed rates</h2><span class="unit">${c.metric}</span></div><div id="plot"></div><div class="gap" id="gap" aria-live="polite"></div><div class="legend">Width: share of ${c.unit} &nbsp; · &nbsp; Filled height: % ${c.metric}</div></article>
 <aside><div class="eyebrow">${started ? "02 / Experiment" : "01 / Predict"}</div>
 ${
   !started
     ? `<h2>Who comes out ahead with the same mix?</h2><p>Choose a prediction to try it. The original counts are below.</p><div class="choices">${labels(
         c,
       )
         .map((s, i) => `<button data-guess="${i}">${s}</button>`)
         .join("")}</div>`
     : `<h2>Change the mix</h2><p>Keep the rates in each row fixed. Move both groups toward the pooled mix.</p><label for="mix">Mix adjustment <output id="amount"></output></label><input type="range" id="mix" min="0" max="100" value="${r.t}"><div class="presets"><button data-set="0">Original</button><button data-set="100">Match both</button></div><p class="prediction">Your prediction: ${labels(c)[r.guess]}</p><div id="verdict" role="status"></div>`
 }</aside></div>
 <section class="check" id="check" ${r.seen ? "" : "hidden"}><div class="eyebrow">03 / Explain</div><h2>${winner(c, matched)} at the common mix.</h2>${r.answer === null ? "" : `<p>${c.note}</p>`}<h3>Which claim does the evidence support?</h3><div class="answers">${exercise[active].map((s, i) => `<button data-answer="${i}" ${r.answer === null ? "" : `disabled class="${i === key[active] ? "right" : r.answer === i ? "wrong" : ""}"`}>${s}</button>`).join("")}</div>${r.answer === null ? "" : `<p role="status">${r.answer === key[active] ? "Correct." : "Review the highlighted answer."} ${exercise[active][key[active]]}</p><button class="primary" data-go="${(active + 1) % cases.length}">${active === 3 ? "Back to admissions" : "Next: " + cases[active + 1].title}</button>`}</section>
 <section class="data"><div class="sub"><h2>Inside each row</h2><span class="unit">Original counts</span></div><table><thead><tr><th>${c.by}</th>${c.groups.map((g, i) => `<th class="ink${i}">${g} · ${c.metric}</th>`).join("")}</tr></thead><tbody>${raw.parts.map((row) => `<tr><th>${row.name}</th>${row.rate.map((x, i) => `<td><span>${row.counts[i].join(" / ")}</span> <b>${pct(x)}</b></td>`).join("")}</tr>`).join("")}</tbody></table><p>${active === 0 ? "Source: UC Berkeley’s six largest graduate departments, 1973. These historical categories come from the original table." : "Synthetic practice data. No real participants."}</p></section>`;
  draw();
  if (started)
    $("mix").oninput = (e) => {
      r.t = +e.target.value;
      draw();
    };
}
function draw() {
  const c = cases[active],
    r = records[active],
    m = measure(c.rows, r.t / 100);
  $("caption").textContent =
    r.t === 0
      ? "Observed rates"
      : r.t === 100
        ? "Matched rates"
        : "Reweighted rates";
  $("plot").innerHTML = c.groups
    .map(
      (g, i) =>
        `<div class="bar ink${i}"><div class="sub"><strong>${g}</strong><b>${Math.abs(m.gap) < 0.001 && m.leader !== 2 ? (m.rates[i] * 100).toFixed(3) + "%" : pct(m.rates[i])}</b></div><div class="strip" role="img" aria-label="${m.parts.map((row) => `${row.name}: ${pct(row.weight[i])} of ${c.unit}, ${pct(row.rate[i])} ${c.metric}`).join("; ")}">${m.parts.map((p) => `<div class="cell" style="width:${100 * p.weight[i]}%" title="${p.name}: weight ${pct(p.weight[i])}, rate ${pct(p.rate[i])}"><i style="height:${p.rate[i] * 100}%"></i><span>${p.weight[i] > 0.048 ? p.name : ""}</span></div>`).join("")}</div></div>`,
    )
    .join("");
  $("gap").textContent = winner(c, m);
  if (!$("mix")) return;
  $("amount").textContent = r.t + "%";
  if (r.t === 100) {
    r.seen = true;
    $("check").hidden = false;
  }
  const cross = crossing(c.rows);
  $("verdict").textContent =
    r.t === 100
      ? `${m.leader === r.guess ? "You called it." : "Compare this with your prediction."} ${cross === null ? "" : "The lead switches at " + pct(cross) + " adjustment."} Check your reasoning below.`
      : r.seen
        ? "Compare the changes in width with the fixed heights."
        : "Move to 100% to check your prediction.";
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset,
    r = records[active];
  if (d.go !== undefined) {
    active = +d.go;
    render();
    $("title").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  if (d.guess !== undefined) {
    r.guess = +d.guess;
    render();
    $("mix").focus({ preventScroll: true });
  }
  if (d.set !== undefined) {
    r.t = +d.set;
    $("mix").value = r.t;
    draw();
  }
  if (d.answer !== undefined && r.answer === null) {
    r.answer = +d.answer;
    render();
    document.querySelector(".primary").focus({ preventScroll: true });
  }
});
$("guide").onclick = () => $("notes").showModal();
$("reset").onclick = () => {
  records = cases.map(() => ({ guess: null, t: 0, seen: false, answer: null }));
  active = 0;
  render();
  window.scrollTo(0, 0);
};
$("export").onclick = () => {
  const lines = [
    "Mixshift | Session notes",
    "First attempts only. Unfinished predictions are not scored.",
  ];
  cases.forEach((c, i) => {
    const r = records[i];
    if (r.guess === null) return;
    lines.push(
      "",
      c.title + " | " + c.source,
      "Prediction: " + labels(c)[r.guess],
      "Observed: " + winner(c, measure(c.rows)),
      r.seen ? "Matched: " + winner(c, measure(c.rows, 1)) : "Match not viewed",
      r.answer === null
        ? "Explanation pending"
        : "Explanation: " +
            exercise[i][r.answer] +
            " (" +
            (key[i] === r.answer ? "correct" : "review") +
            ")",
    );
    if (r.answer !== null) lines.push(c.note);
  });
  if (lines.length === 2) lines.push("No predictions yet.");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([lines.join("\n")], { type: "text/plain" }),
  );
  a.download = "mixshift-notes.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
};
render();
