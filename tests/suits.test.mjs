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
test("Loom settles on a roof until climb input is released", () => {
  const b = new Traversal({ x: 0, z: 7 }, "loom");
  b.toggleWall();
  const top = b.wall.top;
  step(b, 300, false, false, { x: 0, z: -1 });
  assert.equal(b.y, top);
  assert.ok(b.grounded);
  step(b, 3);
  const x = b.x;
  step(b, 8, false, false, { x: 1, z: 0 });
  assert.notEqual(b.x, x);
});
test("One press chains different anchors and preserves momentum", () => {
  const b = new Traversal({ x: 0, z: 7 }, "loom"),
    dir = { x: 0, z: -1 };
  const seen = new Set();
  for (let i = 0; i < 150; i++) {
    step(b, 1, true, false, dir);
    if (b.anchor) {
      seen.add(b.anchor.id);
      if (seen.size > 1) break;
    }
  }
  assert.ok(seen.size > 1 && b.y > 1);
  step(b, 1);
  assert.equal(b.anchor, null);
  assert.ok(b.vz < -6);
});
test("Loom chains three rooftops at different frame rates", () => {
  for (const fps of [20, 30, 60, 120]) {
    const b = new Traversal({ x: 0, z: 7 }, "loom");
    const dir = { x: 0, z: -1 };
    const seen = new Set();
    for (let i = 0; i < 2 * fps; i++) {
      b.advance(1 / fps, dir, dir, true, false);
      if (b.anchor) seen.add(b.anchor.id);
      assert.ok(b.y > 0);
    }
    assert.equal(seen.size, 3);
  }
});
