const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.CITY_URL || "http://127.0.0.1:3141/";
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [1280, 320]) {
      const p = await b.newPage({
        viewport: { width, height: 800 },
        hasTouch: width === 320,
      });
      const errors = [];
      p.on("pageerror", (e) => {
        console.log(e.message);
        errors.push(e.message);
      });
      p.setDefaultTimeout(15000);
      const room = p.locator(".showcase[open]");
      const check = async () =>
        assert.ok(await room.evaluate((d) => d.scrollWidth <= d.clientWidth));
      for (const path of [
        "experience/1",
        "experience/3",
        "experience/4",
        ...Array.from({ length: 6 }, (_, i) => "lab/" + (i + 1)),
        ...[
          "krate",
          "resume-tailor",
          "memeforge",
          "f1-dashboard",
          "trip-helper",
          "sand-art",
          "ascii-camera",
          "relay-voice",
        ].map((x) => x + "/1"),
      ]) {
        console.log(width, path);
        await p.goto(base + "#city/" + path + "/read");
        await room.waitFor();
        const stops = room.locator(".sc-stops button");
        for (let i = 0; i < 3; i++) {
          await stops.nth(i).press("Enter");
          assert.ok(
            (await room.getByRole("status").first().innerText()).length,
          );
        }
        await check();
        if (process.env.PREVIEW)
          await p.screenshot({
            path:
              process.env.PREVIEW +
              "/" +
              path.replace("/", "-") +
              "-" +
              width +
              ".jpg",
          });
        if (await room.locator("img").count()) {
          assert.ok(
            await room.locator("img").evaluate(async (img) => {
              await img.decode();
              return img.naturalWidth;
            }),
          );
          await room.getByText("Try illustration").click();
        }
        const demo = room.locator(".sc-demo button");
        if (await demo.count()) await demo.click();
        await check();
        await room.getByText("Full text").click();
        await room.locator("article").waitFor();
        await check();
        await p.keyboard.press("Escape");
        await room.waitFor({ state: "detached" });
        assert.deepEqual(errors, []);
      }
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
