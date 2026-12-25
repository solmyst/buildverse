// Run against a served static export with Playwright and Chrome installed.
// Count rendered WebGL frames, not callbacks from unrelated page animations.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const url = process.env.CITY_URL || "http://127.0.0.1:3141/";
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    headless: !process.env.GUI,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1,
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(() => {
      const proto = WebGL2RenderingContext.prototype,
        clear = proto.clear;
      let rendered = false;
      proto.clear = function (...args) {
        rendered = true;
        return clear.apply(this, args);
      };
      window.times = [];
      function frame(t) {
        if (rendered) window.times.push(t);
        rendered = false;
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
    for (const mode of ["drive", "plane", "boat"]) {
      await page.goto(url + "#city");
      await page.locator(".city-hint").waitFor();
      await page.locator(".city-travel-controls").getByText("Walk", { exact: true }).click();
      const keys = page.keyboard;
      if (mode === "drive") {
        await page.waitForTimeout(1800);
        await keys.press("f");
        await page
          .getByText(/Exit car/)
          .first()
          .waitFor({ timeout: 8000 });
      } else {
        await page.locator(".city-more").click();
        await page
          .locator(".city-activity-menu button")
          .filter({ hasText: "Call the " + mode })
          .click();
        await page
          .getByText("Sightseeing", { exact: true })
          .click({ trial: true });
        await keys.press("e");
        await page.locator(".city-ride-hud[data-manual=true]").waitFor();
      }
      await page.waitForTimeout(900);
      await keys.down("w");
      await page.evaluate(() => (window.times = []));
      await page.waitForTimeout(2200);
      await keys.down("a");
      await page.waitForTimeout(1400);
      const ts = await page.evaluate(() => window.times);
      await keys.up("w");
      await keys.up("a");
      assert.ok(ts.length > 2, mode + " did not render");
      const dt = ts
        .slice(1)
        .map((t, i) => t - ts[i])
        .sort((a, b) => a - b);
      console.log(mode, {
        fps: ((1000 * dt.length) / (ts.at(-1) - ts[0])).toFixed(1),
        p95ms: dt[Math.ceil(0.95 * dt.length) - 1].toFixed(1),
        frames: ts.length,
      });
      assert.deepEqual(errors, []);
      await page.goto("about:blank");
    }
  } finally {
    await browser.close();
  }
})();
