// Optional Playwright benchmark. Run against the production export in a fresh Chrome context.
// UNCAP=1 measures render throughput only. Normal runs include browser refresh limits.
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    headless: !process.env.GUI,
    args: process.env.UNCAP
      ? ["--disable-frame-rate-limit", "--disable-gpu-vsync"]
      : [],
  });
  try {
    const p = await b.newPage({
        viewport: { width: 1280, height: 720 },
        deviceScaleFactor: 2,
      }),
      k = p.keyboard,
      wait = (n) => p.waitForTimeout(n);
    p.on("pageerror", (e) => console.log(e.message.slice(0, 120)));
    console.log(
      "empty",
      await p.evaluate(async () => {
        let a = performance.now(),
          n = 0;
        while (performance.now() - a < 1000) {
          await new Promise(requestAnimationFrame);
          n++;
        }
        return n;
      }),
    );
    await p.addInitScript(() => {
      if (!["http:", "https:"].includes(location.protocol)) return;
      localStorage.setItem("buildverse-flight-locker-v1", '["kestrel","loom"]');
      let raf = requestAnimationFrame.bind(window),
        count = 0;
      const proto = WebGL2RenderingContext.prototype,
        old = proto.clear;
      proto.clear = function (...args) {
        count++;
        return old.apply(this, args);
      };
      window.framesLog = [];
      window.requestAnimationFrame = (f) =>
        raf((t) => {
          let c = count,
            start = performance.now();
          f(t);
          if (count > c)
            framesLog.push([t, performance.now() - start, count - c]);
        });
    });
    for (let mode of ["Drive", "Fly", "Swing"]) {
      await p.goto(process.env.CITY_URL || "http://127.0.0.1:3138/#city");
      await p.waitForSelector(".city-camera-mode", { state: "attached" });
      await wait(700);
      const hud = p.locator('[aria-label^="Show engine performance"]');
      await hud.click();
      await p.getByRole("button", { name: /^high$/i }).click({ timeout: 3000 });
      await hud.click();
      await wait(900);
      await k.press({ Drive: "f", Fly: "1", Swing: "2" }[mode]);
      await wait(mode == "Drive" ? 800 : 2700);
      await p.evaluate(() => (window.framesLog = []));
      if (mode !== "Drive") await k.down("Space");
      if (mode == "Fly") {
        await wait(950);
        await k.up("Space");
      }
      let dir = mode == "Swing" ? "s" : "w";
      await k.down(dir);
      await wait(2100);
      const result = await p.evaluate(() => {
        let a = framesLog,
          d = a.slice(1).map(([t], i) => t - a[i][0]),
          cpu = a.map((x) => x[1]),
          q = (a, p) =>
            a.slice().sort((x, y) => x - y)[Math.floor(a.length * p)];
        return {
          fps: (1000 * d.length) / d.reduce((s, v) => s + v, 0),
          p95: q(d, 0.95),
          cpu50: q(cpu, 0.5),
          cpu95: q(cpu, 0.95),
          slow: d.filter((x) => x > 20).length,
          n: d.length,
          width: document.querySelector("canvas.city-canvas")?.width,
          state:
            document.querySelector(".suit-panel strong")?.innerText ||
            document.querySelector(".city-interact")?.innerText,
        };
      });
      console.log(mode, result);
      if (
        !result.n ||
        !result.state?.includes(
          { Drive: "Exit car", Fly: "CRUISING", Swing: "SWINGING" }[mode],
        )
      )
        throw new Error(mode + " route failed");
      await k.up(dir);
      await k.up("Space");
      await p.goto("about:blank");
    }
  } finally {
    await b.close();
  }
})();
