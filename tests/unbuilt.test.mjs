import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const load = (path) => ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ES2022 } }).outputText;
const url = (source) => `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const data = url(load("../lib/data.ts"));
const { projects } = await import(data);
const { unbuiltStops, verdict, debateLink } = await import(url(load("../lib/unbuilt.ts").replaceAll('"@/lib/data"', `"${data}"`)));
test("every project with a recorded decision has one stop, told in the recorded words", () => {
  assert.deepEqual(unbuiltStops.map((stop) => stop.id).sort(), projects.filter((project) => project.decisions.length).map((project) => project.id).sort());
  for (const stop of unbuiltStops) {
    const decision = projects.find((project) => project.id === stop.id).decisions[0];
    assert.equal(stop.built.label, decision[`option${decision.chose}`].label);
    assert.notEqual(stop.built.label, stop.unbuilt.label);
  }
});
test("the verdict counts only answered decisions and the message lists the disagreements", () => {
  const [first, second] = unbuiltStops;
  assert.deepEqual(verdict({}), { total: 0, agreed: 0, apart: [] });
  const picks = { [first.id]: "built", [second.id]: "unbuilt" };
  const { total, agreed, apart } = verdict(picks);
  assert.deepEqual([total, agreed, apart.map((stop) => stop.id)], [2, 1, [second.id]]);
  const message = decodeURIComponent(debateLink(picks));
  assert.match(message, /agreed on 1 of 2/);
  assert.ok(message.includes(second.unbuilt.label) && !message.includes(first.unbuilt.label));
});
