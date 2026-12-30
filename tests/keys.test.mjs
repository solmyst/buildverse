import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const source = readFileSync(new URL("../lib/keys.ts", import.meta.url), "utf8");
const { keyName } = await import("data:text/javascript;base64," + Buffer.from(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText).toString("base64"));

test("movement follows the place of the key and shortcuts follow the letter", () => {
  assert.equal(keyName({ key: "W", code: "KeyW" }), "w");
  assert.equal(keyName({ key: "z", code: "KeyW" }), "w"); // French layout, same place
  assert.equal(keyName({ key: "ц", code: "KeyW" }), "w"); // Russian layout
  assert.equal(keyName({ key: "а", code: "KeyF" }), "f"); // Cyrillic а
  assert.equal(keyName({ key: "a", code: "KeyQ" }), "q"); // never two keys for one direction
  assert.equal(keyName({ key: "m", code: "Semicolon" }), "m");
  assert.equal(keyName({ key: "ArrowUp", code: "ArrowUp" }), "arrowup");
  assert.equal(keyName({ key: " ", code: "Space" }), " ");
  assert.equal(keyName({ key: "Shift", code: "ShiftLeft" }), "shift");
});
