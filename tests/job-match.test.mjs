import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const load = (path) => ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
const url = (source) => `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const data = url(load("../lib/data.ts"));
const { cityBuildings } = await import(url(load("../lib/city-layout.ts")));
const { experiences, labProjects, projects } = await import(data);
const { matchJob, litBuildings, roleLink, samplePost } = await import(url(load("../lib/job-match.ts").replaceAll('"@/lib/data"', `"${data}"`)));
const ids = (needs) => needs.map((need) => need.id);
// One long post that names every need, so every proof is checked.
const everything = `user research, PRDs, funnel, growth, launch, cross-functional, data-driven, prototypes, prioritization, B2B, B2C, fintech, automotive, AI, voice, RAG, computer vision,
privacy, CI/CD, REST, Linux, React, Next.js, TypeScript, JavaScript, Node.js, Python, FastAPI, Flask, Golang, Java, Spring Boot, Flutter, Docker, MySQL, SQLite, Electron, Tailwind`;
test("every proof is a line from the page it opens", () => {
  const { proven } = matchJob(everything);
  assert.equal(proven.length, 37);
  for (const need of proven) for (const { building, floor, line } of need.proofs) {
    const home = cityBuildings.find((item) => item.id === building);
    assert.ok(home && floor < home.floors.length, `${need.id}: ${building}/${floor}`);
    const source = building === "experience" ? experiences[floor] : building === "lab" ? labProjects[floor] : projects.find((item) => item.id === building);
    const lines = (value) => typeof value === "string" ? value : Object.values(value ?? {}).map(lines).join("\n");
    assert.ok(lines(source).includes(line), `${need.id}: "${line}" is not in ${building}/${floor}`);
  }
});
test("the sample post splits into proven, listed and not shown", () => {
  const match = matchJob(samplePost);
  for (const id of ["research", "prd", "funnel", "launch", "team", "ai", "voice", "python"]) assert.ok(ids(match.proven).includes(id), id);
  assert.deepEqual(ids(match.listed), ["sql", "ab"]);
  assert.deepEqual(ids(match.missing), ["roadmap ownership"]);
  assert.equal(match.years, "1+ years");
  const lit = litBuildings(match);
  assert.ok(lit.experience.includes("User research") && lit["relay-voice"].includes("Voice and conversation"));
  assert.ok(!lit["sand-art"]);
});
test("ordinary words are not mistaken for tools", () => {
  const match = matchJob("We go fast and trust each other. Go beyond the brief, excel at writing, and react to feedback. JavaScript only. We have been here 10 years.");
  assert.deepEqual(ids([...match.proven, ...match.listed, ...match.missing]).filter((id) => ["go", "java", "excel", "react"].includes(id)), []);
  assert.equal(match.years, null);
  const casual = matchJob("Talk to customers every week. 5+ years building distributed systems.");
  assert.ok(ids(casual.proven).includes("research"));
  assert.equal(casual.years, "5+ years");
  assert.ok(ids(matchJob("Backend in Go, Rust or Python").proven).includes("go"));
  assert.ok(ids(matchJob("React Native developer").missing).includes("react native"));
  assert.ok(!ids(matchJob("React Native developer").proven).includes("react"));
});
test("the email names the needs but never carries the pasted post", () => {
  const body = decodeURIComponent(roleLink(matchJob("Secret Corp wants user research and Kubernetes")));
  assert.match(body, /User research/);
  assert.match(body, /Kubernetes/);
  assert.doesNotMatch(body, /Secret Corp/);
});
