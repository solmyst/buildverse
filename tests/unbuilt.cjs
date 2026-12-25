// Browser check: opens the unbuilt city, moves the cut, answers two decisions and leaves again.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.CITY_URL || "http://localhost:3100/";
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const errors = [];
  async function open(options, hash) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, ...options });
    page.setDefaultTimeout(45000);
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error" && /three|webgl|shader|react/i.test(message.text())) errors.push(message.text()); });
    await page.goto(base + hash);
    return page;
  }
  async function visitor() {
    const page = await open({}, "#city");
    await page.locator(".city-more").click();
    await page.getByRole("button", { name: /^The Unbuilt City/ }).click();
    assert.match(page.url(), /#city\/unbuilt$/);
    const cut = page.getByRole("slider"), at = async () => (await cut.boundingBox()).x + 22;
    await cut.waitFor(); // The menu answers while the city is still loading.
    await page.waitForFunction(() => Math.abs(new DOMMatrix(getComputedStyle(document.querySelector(".unbuilt-cut")).transform).e - 720) < 6);
    // Both cities are really drawn: sea on the left edge, paper on the right.
    const colours = async () => {
      const shot = `data:image/png;base64,${(await page.screenshot()).toString("base64")}`;
      return page.evaluate(async (src) => {
        const image = new Image(); image.src = src; await image.decode();
        const canvas = new OffscreenCanvas(image.width, image.height), context = canvas.getContext("2d"); context.drawImage(image, 0, 0);
        return [40, 1400].map((x) => Math.max(...context.getImageData(x, 500, 1, 1).data.slice(0, 3)) - Math.min(...context.getImageData(x, 500, 1, 1).data.slice(0, 3)));
      }, shot);
    };
    const [sea, paper] = await colours();
    assert.ok(sea > 40 && paper < 30, `left is colour and right is paper (${sea}, ${paper})`);
    await page.mouse.move(720, 300); await page.mouse.down(); await page.mouse.move(1000, 300, { steps: 6 }); await page.waitForTimeout(600); await page.mouse.up();
    assert.ok(Math.abs((await at()) - 1000) < 12, "the cut follows the hand");
    await page.keyboard.press("ArrowLeft"); await page.waitForTimeout(1600);
    assert.ok(Math.abs((await at()) - 928) < 12, "arrow keys move the cut");
    assert.equal(await cut.getAttribute("aria-valuenow"), "64");
    await page.getByRole("button", { name: "Start" }).click();
    await page.locator(".is-built button").click();
    await page.getByRole("heading", { name: /^Same choice\./ }).waitFor();
    await page.getByRole("button", { name: "Next" }).click();
    await page.locator(".is-unbuilt button").click();
    await page.getByRole("heading", { name: /another way/ }).waitFor();
    await page.getByRole("button", { name: "Next" }).click();
    await page.locator(".is-built button").click();
    await page.getByRole("button", { name: "See the result" }).click();
    await page.getByRole("heading", { name: "We agree on 2 of 3." }).waitFor();
    assert.match(await page.getByRole("link", { name: /Talk to me/ }).getAttribute("href"), /^mailto:.+agreed%20on%202%20of%203/);
    await page.getByRole("button", { name: "Try 6 more" }).click();
    await page.getByText("Choice 4 of 9").waitFor();
    await page.keyboard.press("Escape");
    await page.locator(".city-hint").waitFor();
    assert.match(page.url(), /#city$/);
    assert.equal(await page.locator(".unbuilt").count(), 0);
  }
  async function shared() {
    const page = await open({ reducedMotion: "reduce" }, "#city/unbuilt");
    await page.getByRole("button", { name: "Start" }).click();
    await page.locator(".is-unbuilt button").click();
    await page.getByRole("button", { name: "Open InterviewAce" }).click();
    await page.waitForURL(/#city\/interview-ace\/1\/read/);
    assert.equal(await page.locator(".unbuilt").count(), 0, "opening a project ends the comparison");
  }
  await Promise.all([visitor(), shared()]);
  assert.deepEqual(errors, []);
  await browser.close();
  console.log("Unbuilt City: cut, keyboard, decisions, message, shared link and exit passed.");
})().catch((error) => { console.error(error); process.exit(1); });
