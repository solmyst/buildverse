import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const source = ts.transpileModule(readFileSync(new URL("../lib/valley-motion.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ES2022 } }).outputText;
const { boatArrival, boatCruise, boatDock, boatPose, valleyPlaces } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
test("coastal boats stay clear of the island and face their direction of travel", () => {
  for (let i = 0; i < 3; i++) for (let time = 0; time < 700; time += 2) {
    const point = boatPose(time, i), next = boatPose(time + 0.001, i);
    assert.ok(Math.max(Math.abs(point.x), Math.abs(point.z)) > 54);
    const heading = Math.atan2(next.x - point.x, next.z - point.z);
    assert.ok(Math.abs(Math.atan2(Math.sin(heading - point.heading), Math.cos(heading - point.heading))) < 0.001);
  }
  assert.equal(new Set(valleyPlaces.map(place => place.id)).size, 3);
});

test("boats circle all four shores and clear the pier",()=>{
 for(let i=0;i<3;i++){
   const sides=new Set();
   for(let time=0;time<200;time+=.1){
     const {x,z}=boatPose(time,i);
     sides.add(Math.abs(x)>Math.abs(z)?(x>0?"E":"W"):(z>0?"S":"N"));
     assert.ok(Math.max(Math.abs(x),Math.abs(z))>57);
     assert.ok(Math.abs(x-8)>4 || z<45 || z>66);
   }
   assert.equal(sides.size,4);
 }
});

const turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
test("sightseeing leaves the slip bow first, without snapping or reversing", () => {
  let last = boatCruise(0);
  assert.ok(Math.hypot(last.x - boatDock.x, last.z - boatDock.z) < 0.01);
  for (let t = 0.05; t < 60; t += 0.05) {
    const now = boatCruise(t), dx = now.x - last.x, dz = now.z - last.z;
    assert.ok(Math.hypot(dx, dz) < 0.6, `jump at ${t}`);
    assert.ok(turn(now.heading, last.heading) < 0.08, `snap at ${t}`);
    assert.ok(dx * Math.sin(now.heading) + dz * Math.cos(now.heading) >= -1e-6, `backwards at ${t}`);
    // Finger piers stand either side of the slip: stay between them until clear.
    if (t < 6.6) assert.ok(Math.abs(now.z - boatDock.z) < 0.5);
    last = now;
  }
});
test("a called boat sails in facing its course and only backs into the slip", () => {
  for (const origin of [{ x: 0, z: 80 }, { x: 80, z: 0 }, { x: -90, z: -10 }, boatPose(33, 0), boatDock]) {
    let last = boatArrival(origin, 0);
    for (let t = 0.05; t <= 5; t += 0.05) {
      const now = boatArrival(origin, t), dx = now.x - last.x, dz = now.z - last.z, moved = Math.hypot(dx, dz);
      assert.ok(moved < 0.05 * 32, `too fast at ${t}`);
      assert.ok(turn(now.heading, last.heading) < 0.2, `snap at ${t}`);
      if (t < 1.9 && moved > 0.02) assert.ok(turn(now.heading, Math.atan2(dx, dz)) < 0.35, `sideways at ${t}`);
      last = now;
    }
    const end = boatArrival(origin, 5);
    assert.ok(Math.hypot(end.x - boatDock.x, end.z - boatDock.z) < 0.01 && turn(end.heading, Math.PI / 2) < 0.01);
  }
});
