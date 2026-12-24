// Run against a local production export using Playwright and Chrome.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.CITY_URL || "http://127.0.0.1:3141/";
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [1366, 390, 320]) {
      const p = await browser.newPage({
        viewport: { width, height: width === 1366 ? 820 : 740 },
        hasTouch: width < 600,
        reducedMotion: "reduce",
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      if (width === 320)
        await p.addInitScript(() => {
          const context = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (type, ...args) {
            return type.startsWith("webgl")
              ? null
              : context.call(this, type, ...args);
          };
        });
      p.setDefaultTimeout(15000);
      await p.goto(base + "#city/interview-ace/1/read");
      const studio = p.locator("dialog.ia-studio[open]");
      await studio.waitFor();
      assert.equal(await studio.locator(".ia-detail").count(), 0);
      assert.equal(await studio.locator('a[href^="https://"]').count(), 1, "the pilot; the repository is private");
      const check = async () => {
        assert.ok(await studio.evaluate((d) => d.scrollWidth <= d.clientWidth));
        const image = studio.locator("img");
        if (await image.isVisible()) await image.evaluate((img) => img.decode());
      };
      await check();
      await studio.locator(".ia-strip button").click();
      await check();
      await studio.getByRole("button", { name: "Hiring team" }).click();
      await check();
      await studio.locator(".ia-strip button").click();
      await check();
      for (const name of ["The problem", "The experience", "What I built"]) {
        await studio
          .getByRole("button", { name: new RegExp(name) })
          .press("Enter");
        await studio.getByRole("heading", { name }).waitFor();
      }
      await studio.getByRole("button", { name: "Text view" }).click();
      await studio.locator("article").waitFor();
      await studio.getByRole("button", { name: "Studio view" }).click();
      await p.keyboard.press("Escape");
      await studio.waitFor({ state: "detached" });
      if (width === 320) await p.locator(".city-directory[open]").waitFor();
      else {
        await p.locator(".city-camera-mode").waitFor({ state: "attached" });
        await p
          .locator(".city-travel-controls")
          .getByText("Projects", { exact: true })
          .click();
        await p
          .getByRole("button", { name: "Visit InterviewAce Studios" })
          .click();
        await studio.getByRole("button", { name: "Back to city" }).click();
        await studio.waitFor({ state: "detached" });
      }
      assert.deepEqual(errors, []);
      console.log(width, "studio passed");
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
