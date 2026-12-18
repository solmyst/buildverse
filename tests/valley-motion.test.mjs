import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const source = ts.transpileModule(readFileSync(new URL("../lib/valley-motion.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ES2022 } }).outputText;
const { boatPose, valleyPlaces } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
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
