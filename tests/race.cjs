// Drives a whole lap with the keyboard, reading only what the page shows: the radar.
const { chromium } = require("playwright"), assert = require("node:assert/strict");
const base = process.env.CITY_URL || "http://127.0.0.1:3141/";
const shots = process.env.PREVIEW;
async function lap(page) {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const gates = [[-44, 44], [-44, 0], [-44, -44], [0, -44], [44, -44], [44, 0], [44, 44], [0, 44]];
    const held = new Set(), began = performance.now();
    const key = (name, down) => {
      if (held.has(name) === down) return;
      down ? held.add(name) : held.delete(name);
      document.body.dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { key: name, bubbles: true }));
    };
    let last = null, heading = -Math.PI / 2, speed = 0, backing = 0;
    const timer = setInterval(() => {
      const hud = document.querySelector(".race-hud"), stop = (end, value) => { clearInterval(timer); [...held].forEach((name) => key(name, false)); end(value); };
      if (!hud || performance.now() - began > 75000) return stop(reject, new Error(`no finish: ${hud?.innerText}`));
      if (hud.dataset.done) return stop(resolve, hud.innerText);
      const [x, z] = document.querySelector(".city-minimap g g").getAttribute("transform").match(/translate\(([^)]+)\)/)[1].split(" ").map((v) => -v);
      if (!last) last = { x, z, at: performance.now() };
      const moved = Math.hypot(x - last.x, z - last.z);
      if (performance.now() < backing) last = { x, z, at: performance.now() };
      else if (moved > 0.3) { heading = Math.atan2(x - last.x, z - last.z); speed = (moved / (performance.now() - last.at)) * 1000; last = { x, z, at: performance.now() }; }
      else if (performance.now() - last.at > 400) speed = 0;
      const gate = gates[Number(hud.innerText.match(/Gate (\d)/)[1]) - 1];
      const aim = Math.atan2(gate[0] - x, gate[1] - z) - heading, off = Math.atan2(Math.sin(aim), Math.cos(aim));
      // The radar lags a little, so small corrections are short taps. Off the road and stuck, back out like a person would.
      const now = performance.now(), tap = Math.abs(off) > 0.5 || now % 200 < 70;
      if (!speed && now - last.at > 900 && Number(hud.querySelector("strong").textContent) > 2) backing = now + 1000;
      const back = now < backing;
      if (back) last.at = now;
      key("s", back); key("w", !back && speed < (Math.abs(off) > 0.3 ? 5 : 10));
      key("a", !back && tap && off > 0.12); key("d", !back && tap && off < -0.12);
    }, 30);
  }));
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const run = async (width, reducedMotion) => {
    const context = await browser.newContext({ viewport: { width, height: width < 600 ? 844 : 900 }, hasTouch: width < 600, reducedMotion });
    const page = await context.newPage(), errors = [];
    page.setDefaultTimeout(20000);
    page.on("pageerror", (error) => errors.push(error.message));
    const shot = (name) => shots && page.screenshot({ path: `${shots}/race-${name}-${width}.png` });
    const hud = page.locator(".race-hud");
    await page.goto(base + "#city");
    await page.waitForSelector(".city-hint");
    await page.locator(".city-more").click();
    await page.getByRole("button", { name: /Race the ring road/ }).click();
    await hud.getByText("Gate 1 / 8").waitFor();
    assert.match(await hud.innerText(), /pace car · 27\.08 s/);
    assert.equal(await page.locator(".city-guide").count(), 0, "the guide leaves the road free");
    assert.ok(await hud.locator(".race-arrow").evaluate((arrow) => arrow.style.rotate), "an arrow points to the next gate");
    const box = await hud.boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= width, `the race panel fits the screen: ${JSON.stringify(box)} of ${width}`);
    const result = await lap(page);
    assert.match(result, /New best lap/i);
    await page.waitForTimeout(2600);
    await shot("finish");
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("buildverse-ring-lap")));
    assert.equal(saved.splits.length, 8);
    await hud.getByRole("button", { name: "Race again" }).click();
    await hud.getByText(new RegExp(`your best · ${saved.time.toFixed(2)} s`)).waitFor();
    await page.keyboard.press("Escape");
    await hud.waitFor({ state: "detached" });
    await page.locator(".city-guide").waitFor();
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`race ok at ${width}px, ${reducedMotion}: ${saved.time.toFixed(2)} s`);
  };
  // A finished interest is celebrated back in the city.
  const trail = async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.setDefaultTimeout(20000);
    await page.goto(base + "#city");
    for (let stop = 0; stop < 5; stop++) {
      const next = page.locator(".city-pins .is-target");
      await next.waitFor();
      await next.evaluate((pin) => pin.click()); // Tags still glide with the camera here.
      await page.locator("dialog[open]").waitFor();
      await page.keyboard.press("Escape");
      await page.locator("dialog[open]").waitFor({ state: "detached" });
    }
    await page.getByText("Trail complete").waitFor();
    await page.waitForTimeout(2000);
    if (shots) await page.screenshot({ path: `${shots}/trail.png` });
    await page.close();
    console.log("trail ok");
  };
  try {
    await Promise.all([run(1280, "no-preference"), run(390, "reduce"), run(391, "no-preference"), trail()]);
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exit(1); });
