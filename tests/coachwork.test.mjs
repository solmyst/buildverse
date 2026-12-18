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
import * as T from "three";
const { coachwork } = await import(
  url(
    load("../components/city/coachwork.ts").replace(
      '"three"',
      JSON.stringify(import.meta.resolve("three")),
    ),
  )
);
const material = (color) => new T.MeshStandardMaterial({ color });
const kit = { track: (g) => g, material, finish: material };
test("wheel positions and dimensions fit the city on all three bodies", () => {
  const heights = [];
  const previous = globalThis.document;
  try {
    globalThis.document = {
      createElement: () => ({
        getContext: () => ({ fillRect() {}, fillText() {} }),
      }),
    };
    for (const style of ["sport", "sedan", "hatch"]) {
      const car = new T.Group();
      const { wheels } = coachwork(car, kit, "#cc3311", style);
      const b = new T.Box3().setFromObject(car);
      assert.ok(Math.abs(b.min.y) < 0.001);
      assert.ok(b.max.x < 1.15 && b.min.x > -1.15);
      assert.ok(b.max.z < 2.36 && b.min.z > -2.36);
      assert.equal(wheels.length, 4);
      assert.equal(
        wheels.filter((w) => w.front && w.pivot.position.z > 0).length,
        2,
      );
      heights.push(b.max.y);
    }
    assert.ok(heights[0] < heights[1] && heights[1] < heights[2]);
  } finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
});
