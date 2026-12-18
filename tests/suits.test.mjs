import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const load = (path) =>
  ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.ES2022 },
  }).outputText;
const url = (source) =>
  `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const layout = url(load("../lib/city-layout.ts"));
const { Traversal, routes, nearestFace, surface } = await import(
  url(
    load("../lib/suit-motion.ts").replaceAll(
      '"./city-layout"',
      JSON.stringify(layout),
    ),
  )
);
const still = { x: 0, z: 0 },
  forward = { x: 0, z: 1 };
function step(body, frames, up = false, down = false, input = still) {
  for (let i = 0; i < frames; i++)
    body.advance(1 / 60, input, forward, up, down);
}
test("hunt markers are at street level and Loom ends in wall range", () => {
  for (const route of Object.values(routes))
    for (const p of route) assert.equal(surface(p.x, p.z), 0);
  assert.ok(nearestFace(routes.loom[2], 0));
});
test("Kestrel can rise, hover, descend and land", () => {
  const b = new Traversal(routes.kestrel[2], "kestrel");
  step(b, 90, true);
  step(b, 60);
  assert.ok(b.y > 15 && Math.abs(b.vy) < 0.1);
  step(b, 150, false, true);
  assert.equal(b.y, 0);
});
test("Loom can climb, detach, tether, then release", () => {
  const b = new Traversal(routes.loom[2], "loom");
  b.toggleWall();
  assert.ok(b.wall);
  step(b, 30, false, false, { x: 0, z: -1 });
  assert.ok(b.y > 3);
  b.toggleWall();
  assert.equal(b.wall, null);
  step(b, 24);
  step(b, 15, true);
  assert.ok(b.anchor);
  step(b, 1);
  assert.equal(b.anchor, null);
});
