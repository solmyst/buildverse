// Local Playwright smoke test, with optional preview capture.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.CITY_URL || "http://127.0.0.1:3141/";
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [1366, 390, 320]) {
      const page = await browser.newPage({
        viewport: {
          width,
          height: width === 1366 ? 820 : width === 320 ? 720 : 844,
        },
        hasTouch: width < 600,
        reducedMotion: width === 320 ? "reduce" : "no-preference",
      });
      page.setDefaultTimeout(12000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const room = page.locator("dialog.drive-room[open]");
      const shot = async (name) => {
        assert.ok(await room.evaluate((d) => d.scrollWidth <= d.clientWidth));
        if (process.env.PREVIEW) {
          await page.waitForTimeout(1050);
          await page.screenshot({
            path: process.env.PREVIEW + "/drive-" + width + "-" + name + ".jpg",
            quality: 92,
          });
        }
      };
      const button = (name) => room.getByRole("button", { name });
      await page.goto(base + "#city/experience/2/read");
      await room.waitFor();
      assert.match(await room.innerText(), /January 2025/);
      assert.doesNotMatch(await room.innerText(), /100\+/);
      await room.locator("img").evaluate((img) => img.decode());
      await shot("start");
      await button("Start drive").press("Enter");
      await room.getByText(/Where did booking/).waitFor();
      await shot("first");
      await room.locator(".drive-sign").first().press("ArrowRight");
      await room.getByText(/Simplify the booking/).waitFor();
      if (width === 390) await button(/Outcome/).tap();
      else await button(/Outcome/).press("Enter");
      await room.getByText("50 → 100+").waitFor();
      await shot("result");
      await button("Text view").click();
      await room.locator("article").waitFor();
      assert.match(await room.innerText(), /50 to 100\+/);
      await button("Journey view").click();
      await button("Next floor").click();
      const dossier = page.locator(".city-dossier[open]");
      await dossier.waitFor();
      assert.match(await dossier.innerText(), /Execution & Growth/);
      await dossier.getByRole("button", { name: "Previous floor" }).click();
      await room.waitFor();
      if (width === 390) await button("Back to city").click();
      else await page.keyboard.press("Escape");
      await room.waitFor({ state: "detached" });
      assert.equal(new URL(page.url()).hash, "#city");
      assert.deepEqual(errors, []);
      console.log(width, "journey passed");
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
