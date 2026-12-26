const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const b = await chromium.launch({ headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    p.setDefaultTimeout(4500);
    const root = process.argv[2] || "http://localhost:4186/";
    await p.goto(root);
    const click = (sel) => p.locator(sel).click();
    await click('[data-guess="2"]');
    await click('[data-set="100"]');
    await click('[data-answer="1"]');
    assert.match(await p.locator("#check [role=status]").innerText(), /Review/);
    assert.equal(await p.locator('[data-answer="0"]').isDisabled(), true);
    await click('[data-go="2"]');
    await click('[data-guess="1"]');
    await click('[data-go="0"]');
    assert.equal(await p.locator("#mix").inputValue(), "100");
    assert.match(await p.locator(".prediction").innerText(), /Tie/);
    assert.match(await p.locator(".wrong").innerText(), /rates within rows/);
    const [dl] = await Promise.all([
      p.waitForEvent("download"),
      click("#export"),
    ]);
    const txt = fs.readFileSync(await dl.path(), "utf8");
    assert.match(txt, /\(review\)/);
    assert.match(txt, /Match not viewed/);
    assert.match(txt, /Explanation pending/);
    console.log("PASS incorrect answer, tab persistence, incomplete notes");
    await p.goto(new URL("demo.mp4", root).href);
    await p.waitForFunction(
      () => document.querySelector("video")?.readyState >= 1,
    );
    const duration = await p.locator("video").evaluate((v) => v.duration);
    assert.ok(duration > 58 && duration < 61);
    console.log("PASS video metadata:", duration, "seconds");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
