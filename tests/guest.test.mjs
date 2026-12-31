import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
// CI runs Node 20, which cannot import TypeScript directly.
const source = ts.transpileModule(readFileSync(new URL("../lib/guest.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
const { guestName } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

test("a personal link greets only with short plain text", () => {
  assert.equal(guestName(""), "");
  assert.equal(guestName("?for="), "");
  assert.equal(guestName("?for=Acme"), "Acme");
  assert.equal(guestName("?for=Acme%20Labs%20%26%20Co"), "Acme Labs & Co");
  assert.equal(guestName("?for=%E0%A4%A8%E0%A4%AE%E0%A4%B8%E0%A5%8D%E0%A4%A4%E0%A5%87"), "नमस्ते");
  assert.equal(guestName("?for=<img src=x onerror=alert(1)>"), "img srcx onerroralert1");
  assert.equal(guestName("?for=%ZZ%"), "ZZ");
  assert.ok(guestName("?for=" + "a".repeat(500)).length <= 24);
});
