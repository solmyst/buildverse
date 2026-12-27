import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const load = (path) => ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
const url = (source) => `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const layoutUrl = url(load("../lib/city-layout.ts"));
const { driveCar, carFits } = await import(layoutUrl);
const { advanceRace, createRace, gateCount, gatePose, gridPose, isRecord, lapPose, paceLap, parseLap, raceTurn } = await import(url(load("../lib/race.ts").replaceAll('"@/lib/city-layout"', `"${layoutUrl}"`)));
const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
// Drives the real car physics towards each gate, like a careful visitor.
function drive(race, top = 17) {
  let car = gridPose();
  for (let frame = 0; frame < 60 * 90; frame++) {
    const gate = gatePose(race.gate), off = wrap(Math.atan2(gate.x - car.x, gate.z - car.z) - car.heading);
    const limit = Math.abs(off) > 0.35 ? 9 : top;
    if (race.clock >= 0) car = driveCar(car, { throttle: car.speed < limit ? 1 : 0, steer: Math.max(-1, Math.min(1, -off * 3)), boost: false, brake: car.speed > limit + 3 }, 1 / 60);
    const lap = advanceRace(race, car, 1 / 60);
    if (lap) return lap;
  }
  assert.fail(`stuck at gate ${race.gate}: ${JSON.stringify(car)}`);
}
test("the start, every gate and the whole pace lap are on clear road", () => {
  const poses = [gridPose(), ...Array.from({ length: gateCount }, (_, i) => gatePose(i + 1))];
  const pace = paceLap();
  for (let t = 0; t <= pace.time; t += 0.25) poses.push(lapPose(pace, t));
  for (const { x, z, heading } of poses) assert.ok(carFits(x, z, heading), JSON.stringify({ x, z, heading }));
});
test("a lap can be driven with the real car, and an ordinary lap beats the pace car", () => {
  const race = createRace(null);
  const lap = drive(race);
  assert.equal(lap.splits.length, gateCount);
  assert.ok(lap.time < paceLap().time);
  assert.ok(isRecord(race));
  const again = createRace(lap);
  drive(again, 12);
  assert.ok(!isRecord(again), "a slower lap keeps the old record");
  assert.ok(again.gap > 0);
});
test("the countdown holds the clock and gates only count in order", () => {
  const race = createRace(null);
  assert.equal(advanceRace(race, gatePose(1), 1), null);
  assert.equal(race.gate, 1, "no gate counts before the start");
  advanceRace(race, gridPose(), 2.5);
  advanceRace(race, gatePose(gateCount), 0.1);
  assert.equal(race.gate, 1, "driving backwards to the finish does not count");
  advanceRace(race, gatePose(1), 0.1);
  assert.equal(race.gate, 2);
});
test("the ghost replays the recorded line and stops at both ends", () => {
  const lap = drive(createRace(null)), last = lap.path.slice(-3);
  const { x, z } = lapPose(lap, lap.time + 50);
  assert.deepEqual([x, z], last.slice(0, 2));
  for (let t = -3, before = lapPose(lap, -3); t < lap.time; t += 0.05) {
    const now = lapPose(lap, t);
    assert.ok(Math.hypot(now.x - before.x, now.z - before.z) < 1.6 && Math.abs(wrap(now.heading - before.heading)) < 0.5, `jump at ${t}`);
    before = now;
  }
});
test("a saved lap survives storage, and damaged ones are ignored", () => {
  const lap = drive(createRace(null));
  assert.deepEqual(parseLap(JSON.stringify(lap)), lap);
  for (const bad of [null, "", "{", "null", "[]", '{"time":3}', JSON.stringify({ ...lap, path: [1, 2, 3, 4] }), JSON.stringify({ ...lap, time: "fast" }), JSON.stringify({ ...lap, splits: [1] })])
    assert.equal(parseLap(bad), null, String(bad).slice(0, 40));
});

test("the arrow points at the gate, and turns right before each corner", () => {
  const race = createRace(null), grid = gridPose();
  assert.ok(Math.abs(raceTurn(race, grid)) < 0.1, "straight ahead from the grid");
  const corner = gatePose(1);
  assert.ok(raceTurn(race, { ...grid, x: corner.x + 12, z: corner.z }) > 0.7, "right, before the first corner");
  assert.ok(raceTurn(race, { ...grid, heading: grid.heading + Math.PI / 2 }) > 1.4, "facing left of the road, the gate is to the right");
});
