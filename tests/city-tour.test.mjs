import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const load = (path) => ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ES2022 } }).outputText;
const url = (source) => `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const data = url(load("../lib/data.ts"));
const layout = url(load("../lib/city-layout.ts"));
const content = url(load("../lib/city-content.ts").replaceAll('"@/lib/data"', `"${data}"`).replaceAll('"@/lib/city-layout"', `"${layout}"`));
const tour = load("../lib/city-tour.ts")
  .replaceAll('"@/lib/data"', `"${data}"`)
  .replaceAll('"@/lib/city-layout"', `"${layout}"`)
  .replaceAll('"@/lib/city-content"', `"${content}"`);
const tourUrl = url(tour);
const { cityTour, tourStopSeconds } = await import(tourUrl);
const filmModule = url(load("../lib/city-film.ts").replaceAll('"@/lib/city-layout"', `"${layout}"`).replaceAll('"@/lib/city-tour"', `"${tourUrl}"`));
test("the autopilot tour fits a minute and every stop has a caption", () => {
  assert.equal(cityTour.length * tourStopSeconds, 60);
  for (const stop of cityTour) assert.ok(stop.name && stop.line.length > 8, stop.id);
  assert.equal(cityTour.at(-1).id, "contact", "the tour ends on how to reach me");
});
const { floorContent, firstSentence } = await import(content);
const { cityBuildings } = await import(layout);
test("every project's entry floor opens with a short glance, not a wall of text", () => {
  for (const building of cityBuildings.filter((b) => b.kind === "project")) {
    const { glance } = floorContent(building, 0);
    assert.deepEqual(glance.map((row) => row.label), ["The problem", "What I built", "Result", "Built with"], building.id);
    for (const row of glance) assert.ok(row.text.length > 3 && row.text.length <= 151, `${building.id} ${row.label}`);
    assert.equal(floorContent(building, 1).glance, undefined);
  }
  const lab = cityBuildings.find((b) => b.kind === "lab");
  for (let floor = 0; floor < lab.floors.length; floor++) {
    const content = floorContent(lab, floor);
    assert.equal(content.title, lab.floors[floor]);
    assert.ok(content.glance.length === 4 && content.sections.some((s) => s.heading === "Honest limits"), `lab floor ${floor}`);
  }
  assert.equal(firstSentence("One. Two."), "One.");
});
const { nextProject } = await import(content);
test("projects chain in city order, end at the Lab, and the Lab has no successor", () => {
  const ids = cityBuildings.filter((b) => b.kind === "project" || b.kind === "lab").map((b) => b.id);
  assert.equal(ids.at(-1), "lab");
  ids.forEach((id, i) => assert.equal(nextProject(id)?.id ?? null, ids[i + 1] ?? null, id));
  assert.equal(nextProject("contact"), null);
});

test("every journey chapter has an address, evidence, and a usable preview",()=>{
  assert.deepEqual(cityTour.map(s=>s.id),["jecrc","experience","experience","interview-ace","relay-voice","contact"]);
  for(const stop of cityTour){
    assert.ok(cityBuildings.some(b=>b.id===stop.id));
    assert.ok(stop.proof && stop.detail);
    if(stop.image) assert.ok(readFileSync(new URL("../public"+stop.image,import.meta.url)).length>0);
  }
});

test("the scroll film is one finite camera path with a panel stop per chapter, ending on the player", async () => {
  const { filmShots } = await import(filmModule);
  const { shots, stops } = filmShots();
  assert.equal(stops.length, cityTour.length + 2);
  assert.equal(stops[0], 0);
  assert.equal(stops.at(-1), 1);
  assert.deepEqual([...stops].sort((a, b) => a - b), stops);
  for (const shot of shots) for (const n of [...shot.pos, ...shot.look]) assert.ok(Number.isFinite(n));
  assert.deepEqual(shots.at(-1).pos, [0, 2.18, 1.6]);
});

test("film spline clears the towers and never looks straight down during a turn", async () => {
  const { CatmullRomCurve3, Vector3 } = await import("three");
  const { filmShots } = await import(filmModule);
  const { shots } = filmShots();
  const { cityProps, floorHeight } = await import(layout);
  const curve = key => new CatmullRomCurve3(shots.map(shot=>new Vector3(...shot[key])));
  const eyes=curve("pos"), targets=curve("look");
  const lots=[...cityBuildings,...cityProps.filter(p=>p.id.endsWith("-housing"))];
  for(let i=0;i<=1000;i++){
    const eye=eyes.getPoint(i/1000),look=targets.getPoint(i/1000);
    assert.ok(Math.hypot(eye.x-look.x,eye.z-look.z)>2,"vertical flip at "+i);
    for(const lot of lots){
      const height=lot.floors?lot.floors.length*floorHeight+4:10;
      assert.ok(eye.y>height||Math.abs(eye.x-lot.x)>lot.width/2+.35||Math.abs(eye.z-lot.z)>lot.depth/2+.35,
        lot.id+" at "+i+" "+eye.toArray().join(","));
    }
  }
});
