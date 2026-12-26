const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const [width, height] of [
      [1366, 768],
      [1600, 960],
      [390, 844],
      [320, 640],
    ]) {
      const page = await browser.newPage({ viewport: { width, height } });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() !== "error") return;
        // The host appends a badge in a separate iframe. Keep CSP strict on this page.
        if (
          m.location().url === "about:srcdoc" &&
          m.text().startsWith("Executing inline script violates") &&
          new URL(page.url()).hostname === "mixshift-lab.netlify.app"
        ) {
          console.warn("Host badge: inline script blocked in about:srcdoc.");
          return;
        }
        errors.push(m.text());
      });
      page.setDefaultTimeout(5000);
      const grab = async (name) => {
        if (process.env.SHOTS)
          await page.screenshot({
            path: `${process.env.SHOTS}/${name}-${width}.png`,
          });
      };
      const check = async () =>
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          "page overflow: " + width,
        );
      const click = async (sel) => page.locator(sel).click();
      const notes = async () => {
        const [dl] = await Promise.all([
          page.waitForEvent("download"),
          click("#export"),
        ]);
        return fs.readFileSync(await dl.path(), "utf8");
      };
      await page.goto(process.argv[2] || "http://localhost:4186/");
      await page.waitForSelector("#plot");
      await check();
      await grab("start");
      assert.match(await notes(), /No predictions/);
      await click("#guide");
      assert.equal(await page.locator("dialog").isVisible(), true);
      await page.keyboard.press("Escape");
      for (let i = 0; i < 4; i++) {
        assert.equal(await page.locator("#check").isVisible(), false);
        await click('[data-guess="0"]');
        await check();
        if (i === 0) {
          for (let j = 0; j < 7; j++)
            await page.locator("#mix").press("PageUp");
          for (let j = 0; j < 7; j++)
            await page.locator("#mix").press("ArrowRight");
          assert.match(
            await page.locator("#gap").innerText(),
            /Women higher by 0.025/,
          );
        }
        await page.locator("#mix").press("End");
        if (i === 0)
          assert.doesNotMatch(
            await page.locator("#check").innerText(),
            /A and B admitted/,
          );
        assert.equal(await page.locator("#amount").innerText(), "100%");
        assert.equal(await page.locator("#check").isVisible(), true);
        assert.match(
          await page.locator("#gap").innerText(),
          [
            /Women higher by 4.3/,
            /Red higher by 7.5/,
            /East higher by 10.0/,
            /Tie/,
          ][i],
        );
        if (i === 0) {
          await page.evaluate(() => window.scrollTo(0, 0));
          await grab("match");
          await click('[data-set="0"]');
          assert.match(
            await page.locator("#gap").innerText(),
            /Men higher by 14.2/,
          );
          await click('[data-set="100"]');
        }
        await check();
        await click(`[data-answer="${[0, 1, 2, 0][i]}"]`);
        assert.match(
          await page.locator("#check [role=status]").innerText(),
          /Correct/,
        );
        await click(".primary");
      }
      assert.equal(((await notes()).match(/\(correct\)/g) || []).length, 4);
      await click("#reset");
      assert.match(await notes(), /No predictions/);
      assert.deepEqual(errors, []);
      console.log("PASS", width, height);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
