// Browser check: opens Match a job from Contact, reads the sample, opens a proof, comes back to the answer and leaves.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.CITY_URL || "http://localhost:3100/", shots = process.env.PREVIEW;
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  async function visit(width, height) {
    const page = await browser.newPage({ viewport: { width, height } }), errors = [], sent = [];
    page.setDefaultTimeout(30000);
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("request", (request) => sent.push(request.url() + (request.postData() ?? "")));
    const shot = (name) => shots && page.screenshot({ path: `${shots}/job-${name}-${width}.png` });
    const panel = page.locator(".job-match"), lit = page.locator(".city-pins .is-proof");
    await page.goto(base + "#city");
    await page.locator(".city-hint").waitFor();
    await page.getByRole("button", { name: "Contact", exact: true }).click();
    await page.getByRole("button", { name: /Paste your job post/ }).click();
    await panel.waitFor();
    assert.match(page.url(), /#city\/match$/);
    assert.equal(await page.evaluate(() => document.activeElement.id), "job-post", "ready to paste");
    await page.keyboard.type("Zebra wrangler wanted");
    await page.getByRole("button", { name: "Show the proof" }).click();
    await page.getByRole("alert").filter({ hasText: "found no skill" }).waitFor();
    await shot("paste");
    await page.locator("#job-post").fill("Zebra Corp needs user research, LLM work and Kubernetes. 5+ years of experience.");
    await page.getByRole("button", { name: "Show the proof" }).click();
    await panel.getByRole("heading", { name: "Proof for 2 of the 3 needs I found" }).waitFor();
    assert.match(await panel.innerText(), /Not shown in this city\s+Kubernetes/);
    assert.match(await panel.innerText(), /asks for 5\+ years/);
    assert.doesNotMatch(await panel.locator("a").getAttribute("href"), /Zebra/, "the email leaves the pasted text out");
    assert.equal(await lit.count(), 3);
    await page.getByRole("button", { name: "Change the post" }).click();
    await page.getByRole("button", { name: "Try a sample post" }).click();
    await panel.getByRole("heading", { name: /Proof for \d+ of the \d+ needs/ }).waitFor();
    await page.waitForTimeout(1500);
    await shot("answer");
    const box = await panel.boundingBox();
    assert.ok(box.y >= 0 && box.y + box.height <= height, "the panel fits the screen");
    const hidden = await lit.evaluateAll((pins, edge) => pins.filter((pin) => !pin.hasAttribute("data-dot") && pin.getBoundingClientRect().left < edge).map((pin) => pin.dataset.id), box.x + box.width);
    assert.deepEqual(hidden, [], "no lit name sits behind the panel");
    await panel.getByRole("button", { name: /Park\+ · Test drives/ }).first().click();
    await page.waitForURL(/#city\/experience\/2\/read$/);
    await page.locator("dialog[open]").waitFor();
    await page.keyboard.press("Escape");
    await panel.getByRole("heading", { name: /Proof for/ }).waitFor();
    assert.match(page.url(), /#city\/match$/);
    await page.keyboard.press("Escape");
    await page.locator(".city-hint").waitFor();
    assert.equal(await lit.count(), 0);
    assert.ok(!sent.some((text) => /zebra/i.test(text)), "the pasted text never leaves the browser");
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`job match ok at ${width}x${height}`);
  }
  try { for (const size of [[1280, 720], [1440, 900], [2560, 1440]]) await visit(...size); }
  finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exit(1); });
