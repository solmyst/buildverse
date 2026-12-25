// Run against a local production export using Playwright and Chrome.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.CITY_URL || "http://127.0.0.1:3141/";
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [1280, 390]) {
      const p = await browser.newPage({ viewport: { width, height: 800 }, hasTouch: width === 390 });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(20000);
      // Arrive the way a visitor does: from the lobby.
      await p.goto(base);
      await p.locator(".lobby[data-ready]").waitFor();
      await p.getByRole("link", { name: "Enter city" }).first().click();
      const guide = p.locator(".city-guide");
      // The first screen says one thing, names the projects, and one click opens one.
      await p.getByRole("heading", { name: "Each building is a piece of my work." }).waitFor();
      assert.equal(await p.locator(".city-pins button").count(), 16, "every building answers");
      assert.match(await p.locator(".city-pins .is-target").innerText(), /Park\+/);
      assert.equal(await guide.count(), 0, "the walking guide waits for the street");
      if (width > 900) {
        await p.waitForTimeout(3500);
        await p.locator(".city-pins .is-target").click();
        await p.getByRole("button", { name: "Back to city" }).click();
        await p.getByText("Click one to look inside.").waitFor();
        // What was opened stays marked after a reload, and the next stop moves on.
        await p.reload();
        await p.locator('.city-pins [data-id="experience"][data-seen]').waitFor();
        assert.match(await p.locator(".city-pins .is-target").innerText(), /InterviewAce[^]*Open next/);
        await p.waitForTimeout(4000);
        // Closing a text page returns to the city view, not to a street corner.
        await p.locator('.city-pins [data-id="jecrc"]').focus();
        await p.keyboard.press("Enter");
        await p.getByRole("dialog", { name: "Building overview" }).waitFor();
        await p.keyboard.press("Escape");
        await p.getByRole("heading", { name: "Each building is a piece of my work." }).waitFor();
        // The plain housing blocks answer too.
        await p.waitForTimeout(3500);
        await p.mouse.click(width * .413, 495);
        await p.locator(".unbuilt").first().waitFor();
        assert.match(p.url(), /#city\/unbuilt$/);
        await p.keyboard.press("Escape");
        await p.getByRole("heading", { name: "Each building is a piece of my work." }).waitFor();
      }
      await p.locator(".city-travel-controls").getByText("Walk", { exact: true }).click();
      await guide.locator(".guide-summary").click();
      await guide.getByRole("heading", { name: "What do you want to see?" }).waitFor();
      await guide.getByRole("button", { name: "Engineering" }).click();
      assert.match(await guide.innerText(), /krate/);
      assert.ok(await guide.evaluate((e) => e.scrollWidth <= e.clientWidth));
      assert.equal(await p.locator(".city-pins button").count(), 5, "the street shows only this interest");
      await guide.getByRole("button", { name: "Walk me there" }).click();
      await guide.getByText("Walking to").waitFor();
      await p.getByRole("heading", { name: "krate" }).waitFor();
      // Back in the city the guide has moved on by itself.
      await p.getByRole("button", { name: "Back to city" }).click();
      await guide.getByText("F1 Pit Wall Dashboard").first().waitFor();
      await guide.getByRole("button", { name: "Walk me there" }).click();
      await guide.getByText("Walking to").waitFor();
      await p.locator(".city-canvas").focus();
      await p.keyboard.press("w", { delay: 300 });
      await guide.getByText("Next stop").waitFor();
      assert.deepEqual(errors, []);
      console.log(width, "guide passed");
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
