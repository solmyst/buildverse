import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const source = ts.transpileModule(readFileSync(new URL("../lib/render-quality.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ES2022 } }).outputText;
const { createQualityGovernor, createFramePacer } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
const run = (governor, interval, seconds) => {
  const changes = [];
  for (let t = 0; t < seconds * 1000; t += interval) { const next = governor.sample(interval); if (next) changes.push(next); }
  return changes;
};
test("quality holds on smooth devices and steps down one tier per slow window", () => {
  const smooth = createQualityGovernor("high");
  assert.deepEqual(run(smooth, 1000 / 60, 30), []);
  assert.deepEqual(run(smooth, 1000 / 55, 30), [], "55 fps is fine");
  assert.deepEqual(run(createQualityGovernor("high"), 1000 / 45, 2.1), ["medium"], "45 fps reads as lag");
  const slow = createQualityGovernor("high");
  assert.deepEqual(run(slow, 1000 / 25, 2.1), ["medium"]);
  assert.deepEqual(run(slow, 1000 / 25, 30), ["low"], "stops at low");
  assert.equal(slow.tier, "low");
});
test("quality ignores isolated stalls, reacts to constant ones and never steps back up", () => {
  const governor = createQualityGovernor("medium");
  for (let i = 0; i < 20; i++) {
    for (let k = 0; k < 3; k++) assert.equal(governor.sample(400), null, "a loading stall is not steady speed");
    assert.deepEqual(run(governor, 1000 / 60, 1), []);
  }
  assert.deepEqual(run(createQualityGovernor("medium"), 400, 30), ["low"], "2.5 fps is a slow device, not a stall");
  run(governor, 1000 / 20, 4);
  assert.equal(governor.tier, "low");
  run(governor, 1000 / 60, 30);
  assert.equal(governor.tier, "low");
});

test("a battery saver that holds 30 fps keeps the sharp picture", () => {
  const capped = createQualityGovernor("high");
  assert.deepEqual(run(capped, 1000 / 30, 60), ["medium", "low", "high"]);
  const helped = createQualityGovernor("high");
  run(helped, 1000 / 30, 4.2);
  assert.equal(helped.tier, "low");
  run(helped, 1000 / 42, 30);
  assert.equal(helped.tier, "low", "the low tier did help here");
});

test("60 Hz pacing carries fractional refresh intervals across frames", () => {
  for (const hz of [30, 60, 90, 120, 144, 165]) {
    const pacer = createFramePacer();
    let frames = 0;
    for (let i = 0; i < hz * 10; i++) {
      if (pacer.ready(i * 1000 / hz)) frames++;
    }
    assert.equal(frames, Math.min(60, hz) * 10, String(hz));
  }
});

test("late frames do not shift every deadline or trigger catch-up bursts", () => {
  const pacer = createFramePacer();
  const times = [0, 17, 33, 52, 66, 84, 100, 800, 801, 805, 817];
  assert.deepEqual(times.filter(t => pacer.ready(t)), [0, 17, 33, 52, 66, 84, 100, 800, 817]);
  pacer.reset();
  assert.ok(pacer.ready(818));
});
