const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.CITY_URL || "http://127.0.0.1:3141/";
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(12000);
    await p.goto(base + "#city");
    const hud = p.locator(".city-ride-hud");
    for (const id of ["plane", "boat"]) {
      await p.locator(".city-mobile-activities").tap();
      await p
        .locator(".city-activity-menu button")
        .filter({ hasText: "Call the " + id })
        .tap();
      await hud.getByText(id === "plane" ? /Pilot plane/ : /Steer boat/).tap();
      const stick = p.locator('[aria-label="Touch joystick. Drag to move."]');
      await stick.waitFor();
      const rect = await stick.boundingBox();
      const session = await p.context().newCDPSession(p);
      const touch = (type, dy) =>
        session.send("Input.dispatchTouchEvent", {
          type,
          touchPoints:
            type === "touchEnd"
              ? []
              : [
                  {
                    x: rect.x + rect.width / 2,
                    y: rect.y + rect.height / 2 + dy,
                  },
                ],
        });
      await touch("touchStart", 0);
      await touch("touchMove", -48);
      await hud.getByText(/[1-9]\d km\/h/).waitFor();
      await touch("touchEnd", 0);
      await hud.getByText(/Reset to/).tap();
      await hud.getByText(id === "plane" ? /Final ·/ : /Pier .* m/).waitFor();
      await touch("touchStart", 0);
      await touch("touchMove", id === "plane" ? 48 : -48);
      await hud
        .getByText(id === "plane" ? /Landed/ : /Pier [01] m/)
        .waitFor({ timeout: 30000 });
      await touch("touchEnd", 0);
      if (id === "boat") await hud.getByText(/Moored/).waitFor();
      await hud.getByText("View from seat").tap();
      await hud.getByText("Outside view").waitFor();
      await hud.getByText("Leave activity").tap();
      await hud.waitFor({ state: "detached" });
      assert.deepEqual(errors, []);
      console.log(id, "touch controls passed");
    }
  } finally {
    await b.close();
  }
})();
