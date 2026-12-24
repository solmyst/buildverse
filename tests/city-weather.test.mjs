import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const source = ts.transpileModule(readFileSync(new URL("../lib/city-weather.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { cityWeather, createLightning, lightningGap, nightDarkness, roadWetness } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
test("the simulated world cycles through night, day and rain with bounded temperatures", () => {
  const states = Array.from({ length: 1201 }, (_, i) => cityWeather(i));
  assert.ok(states.some(s => s.night));
  assert.ok(states.some(s => !s.night));
  assert.ok(states.some(s => s.condition === "Rain"));
  assert.ok(states.some(s => s.condition === "Clear"));
  for (const s of states) {
    assert.ok(s.hour >= 0 && s.hour < 24);
    assert.ok(s.temperature >= 15 && s.temperature <= 28);
    assert.ok(s.rain >= 0 && s.rain <= 1);
  }
  assert.equal(cityWeather(0).hour, cityWeather(600).hour);
  assert.equal(cityWeather(-20).hour, cityWeather(0).hour);
});
test("night starts at one shared threshold and the chosen weather overrides the forecast", () => {
  for (let i = 0; i <= 600; i++) {
    const s = cityWeather(i), storm = cityWeather(i, "storm"), clear = cityWeather(i, "clear");
    assert.equal(s.night, s.darkness > nightDarkness);
    assert.equal(storm.condition, "Storm");
    assert.equal(storm.rain, 1);
    assert.equal(clear.rain, 0);
    assert.equal(clear.condition, "Clear");
    assert.equal(storm.hour, s.hour);
  }
});
test("roads soak faster than they dry, at any frame rate", () => {
  const after = (wet, rain, seconds, dt) => { for (let t = 0; t < seconds - 1e-9; t += dt) wet = roadWetness(wet, rain, dt); return wet; };
  assert.ok(after(0, 1, 10, 0.1) > 0.8);
  assert.ok(after(1, 0, 10, 0.1) > 0.6);
  assert.ok(after(1, 0, 120, 0.1) < 0.02);
  assert.ok(Math.abs(after(1, 0, 10, 0.1) - after(1, 0, 10, 1)) < 1e-9);
});
test("lightning is soft and never flashes twice within the gap", () => {
  for (const luck of [0, 0.5, 0.999]) {
    const strike = createLightning(() => luck);
    const dt = 1 / 60, starts = [];
    let last = 0;
    for (let t = 0; t < 120; t += dt) {
      const light = strike(dt, true);
      assert.ok(light >= 0 && light <= 1);
      assert.ok(light - last < 0.12, "rises over several frames");
      if (light > 0 && last === 0) starts.push(t);
      last = light;
    }
    assert.ok(starts.length > 4);
    for (let i = 1; i < starts.length; i++) assert.ok(starts[i] - starts[i - 1] >= lightningGap);
  }
  const calm = createLightning(() => 0);
  for (let i = 0; i < 3600; i++) assert.equal(calm(1 / 60, false), 0);
});
