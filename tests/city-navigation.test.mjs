import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
// Test the actual TypeScript module using the repository's existing compiler.
// This keeps the tests compatible with the Node 20 CI runtime without another runner.
const source = readFileSync(
  new URL("../lib/city-layout.ts", import.meta.url),
  "utf8",
);
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ES2022,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const {
  cityBuildings,
  moveCitizen,
  nearestDoor,
  parseCityRoute,
  cityRoute,
  driveCar, blocksDrive, carFits,
  guideTopics,
  directionsTo,
  clearPath,
  doorPoint,
  isBlocked,
  islandEdge,
  cityProps,
  lanePoint,
  laneLength,
  ringRoad,
} =
  await import(
    `data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`
  );

test("the city gives each project its own building and houses the whole portfolio", () => {
  assert.equal(
    cityBuildings.filter((building) => building.kind === "project").length,
    9,
  );
  assert.equal(
    new Set(cityBuildings.map((building) => building.id)).size,
    cityBuildings.length,
  );
  for (const kind of ["experience", "skills", "about", "education", "decisions", "contact"])
    assert.ok(cityBuildings.some((building) => building.kind === kind));
  assert.ok(cityBuildings.every((building) => building.floors.length > 0));
});
test("movement is frame-time safe and stays inside the district", () => {
  const moved = moveCitizen({ x: 0, z: 0 }, { x: 1, z: 1 }, 1);
  assert.ok(Math.hypot(moved.x, moved.z) <= 1.21);
  let position = { x: 0, z: 0 };
  for (let i = 0; i < 2000; i++)
    position = moveCitizen(position, { x: 1, z: 0 }, 0.1);
  assert.ok(position.x <= islandEdge && position.x >= -islandEdge);
});
test("sprinting is faster than walking but still frame-time safe and collides", () => {
  const walk = moveCitizen({ x: 0, z: 7 }, { x: 1, z: 0 }, 0.1);
  const sprint = moveCitizen({ x: 0, z: 7 }, { x: 1, z: 0 }, 0.1, 11);
  assert.ok(sprint.x > walk.x);
  assert.ok(moveCitizen({ x: 0, z: 7 }, { x: 1, z: 0 }, 5, 11).x <= 2.21);
  const building = cityBuildings[0];
  const start = { x: building.x - building.width / 2 - 0.5, z: building.z };
  assert.equal(moveCitizen(start, { x: 1, z: 0 }, 0.1, 11).x, start.x);
});
test("a citizen cannot walk through buildings, but can slide along their edge", () => {
  const building = cityBuildings[0];
  const start = { x: building.x - building.width / 2 - 0.5, z: building.z };
  const blocked = moveCitizen(start, { x: 1, z: 0 }, 0.1);
  assert.equal(blocked.x, start.x);
  const slide = moveCitizen(start, { x: 1, z: 1 }, 0.1);
  assert.ok(slide.z > start.z);
  assert.equal(slide.x, start.x);
});
test("interaction chooses a nearby entrance, rather than a distant building", () => {
  assert.equal(nearestDoor({ x: 0, z: 0 }), null);
  const building = cityBuildings[0];
  assert.equal(
    nearestDoor({ x: building.x, z: building.z + building.depth / 2 + 1 })?.id,
    building.id,
  );
});
test("deep links round-trip floors and reading mode and reject invalid destinations", () => {
  const building = cityBuildings.find(
    (building) => building.id === "relay-voice",
  );
  const route = { id: building.id, floor: 1, reading: true };
  assert.deepEqual(parseCityRoute(cityRoute(route)), route);
  assert.deepEqual(parseCityRoute("#city/relay-voice"), { id: "relay-voice", floor: 0, reading: true });
  for (const view of ["story", "match", "unbuilt"]) assert.equal(parseCityRoute(`#city/${view}`), null);
  assert.equal(parseCityRoute("#city/not-a-building/1"), null);
  assert.equal(parseCityRoute("#city/relay-voice/999"), null);
  assert.equal(parseCityRoute("#city/relay-voice/NaN"), null);
  assert.equal(parseCityRoute("#city/relay-voice/-1"), null);
  assert.equal(parseCityRoute("#city/relay-voice/1/unknown"), null);
});

const dataSource = readFileSync(
  new URL("../lib/data.ts", import.meta.url),
  "utf8",
);
const dataCode = ts.transpileModule(dataSource, {
  compilerOptions: {
    module: ts.ModuleKind.ES2022,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const dataUrl = `data:text/javascript;base64,${Buffer.from(dataCode).toString("base64")}`;
const layoutUrl = `data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`;
const contentSource = readFileSync(
  new URL("../lib/city-content.ts", import.meta.url),
  "utf8",
)
  .replaceAll('"@/lib/data"', JSON.stringify(dataUrl))
  .replaceAll('"@/lib/city-layout"', JSON.stringify(layoutUrl));
const contentCode = ts.transpileModule(contentSource, {
  compilerOptions: {
    module: ts.ModuleKind.ES2022,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const { floorContent } = await import(
  `data:text/javascript;base64,${Buffer.from(contentCode).toString("base64")}`
);

test("every physical floor resolves real written content", () => {
  let floorCount = 0;
  for (const building of cityBuildings)
    for (let floor = 0; floor < building.floors.length; floor++) {
      const content = floorContent(building, floor);
      floorCount++;
      assert.ok(content.title.length > 0, `${building.id}/${floor}: title`);
      assert.ok(
        content.sections.length > 0,
        `${building.id}/${floor}: sections`,
      );
      assert.ok(
        content.sections.every(
          (section) => section.text?.length || section.bullets?.length,
        ),
        `${building.id}/${floor}: actual content`,
      );
      assert.ok(
        content.links.every((link) =>
          /^(https:\/\/|mailto:|\/)/.test(link.href),
        ),
        `${building.id}/${floor}: link`,
      );
    }
  assert.equal(floorCount, 60, "54 original floors plus six Lab floors");
});
test("project floors separate the problem, implementation, and decisions", () => {
  const interview = cityBuildings.find(
    (building) => building.id === "interview-ace",
  );
  assert.equal(floorContent(interview, 0).sections[0].heading, "The problem");
  assert.equal(floorContent(interview, 1).sections[0].heading, "What I built");
  assert.match(floorContent(interview, 2).sections[0].text, /Answer Lab/);
});

test("the car accelerates, steers, respects top speed and never enters a building", () => {
  const go = { throttle: 1, steer: 0, boost: false, brake: false };
  let car = { x: 0, z: 0, heading: 0, speed: 0 };
  // Check acceleration on the open boulevard, then keep holding gas at the seawall.
  for (let i = 0; i < 400; i++) {
    car = driveCar(car, go, 1 / 60);
    assert.ok(Math.abs(car.speed)<=20.01);
    if(i===120)assert.ok(car.speed>=19.9);
  }
  assert.ok(car.z<=45 && Math.abs(car.speed)<1);
  const turned = driveCar({ x: 0, z: 0, heading: 0, speed: 10 }, { ...go, steer: 1 }, 0.1);
  assert.ok(turned.heading < 0);
  const parked = driveCar({ x: 0, z: 0, heading: 0, speed: 0 }, { ...go, throttle: 0, steer: 1 }, 0.1);
  assert.equal(parked.heading, 0);
  // Drive straight at a building: the car stops outside it.
  const building = cityBuildings[0];
  car = { x: building.x, z: building.z + building.depth / 2 + 3, heading: Math.PI, speed: 0 };
  for (let i = 0; i < 600; i++) {
    car = driveCar(car, go, 1 / 30);
    assert.ok(!isBlocked(car, 1.1));
  }
});
test("the guide reaches every building and names only real ones", () => {
  const stops = new Set(guideTopics.flatMap((topic) => topic.stops));
  for (const stop of stops) assert.ok(doorPoint(stop), stop);
  assert.deepEqual([...stops].sort(), cityBuildings.map((building) => building.id).sort());
  assert.equal(doorPoint("nowhere"), null);
});
test("walking directions lead from every door to every other without crossing a wall", () => {
  const doors = [{ x: 0, z: 7 }, ...cityBuildings.map((building) => doorPoint(building.id))];
  for (const building of cityBuildings) {
    const goal = doorPoint(building.id);
    const directions = directionsTo(goal);
    for (const from of doors) {
      let at = from;
      const route = directions(from);
      assert.deepEqual(route.at(-1), goal);
      for (const next of route) {
        assert.ok(clearPath(at, next), `${building.id}: wall between ${JSON.stringify(at)} and ${JSON.stringify(next)}`);
        at = next;
      }
    }
  }
});

test("traffic lanes stay on the road and keep a continuous heading", () => {
  const lanes = [
    { kind: "ring", radius: ringRoad - 1.5, direction: 1 },
    { kind: "ring", radius: ringRoad + 1.5, direction: -1 },
    { kind: "street", axis: "z", at: 1.5, direction: -1 },
  ];
  for (const lane of lanes) {
    let previous = lanePoint(lane, 0);
    for (let s = 0.25; s <= laneLength(lane) * 2; s += 0.25) {
      const point = lanePoint(lane, s);
      assert.ok(!isBlocked(point, 0.9), `${lane.kind} hits a footprint at ${s}`);
      const step = Math.hypot(point.x - previous.x, point.z - previous.z);
      // Only the street lanes wrap back to their start.
      if (lane.kind === "ring") assert.ok(step < 0.3);
      // Heading points along the direction of travel (corners excepted).
      const corner =
        lane.kind === "ring" &&
        Math.abs(Math.abs(point.x) - lane.radius) < 0.5 &&
        Math.abs(Math.abs(point.z) - lane.radius) < 0.5;
      if (step > 0.1 && step < 0.3 && !corner) {
        const heading = Math.atan2(point.x - previous.x, point.z - previous.z);
        const diff = Math.abs(Math.atan2(Math.sin(heading - point.heading), Math.cos(heading - point.heading)));
        assert.ok(diff < 0.01, `heading off by ${diff}`);
      }
      previous = point;
    }
  }
});
test("island landmarks block walking like buildings do", () => {
  for (const prop of cityProps) assert.ok(isBlocked({ x: prop.x, z: prop.z }, 0));
  const edge = moveCitizen({ x: islandEdge - 0.1, z: 0 }, { x: 1, z: 0 }, 0.2, 11);
  assert.ok(edge.x <= islandEdge);
});

test("JECRC has a reachable entrance and four distinct, linked education chapters", () => {
  const campus = cityBuildings.find(building => building.id === "jecrc");
  assert.equal(campus.kind, "education");
  assert.equal(campus.floors.length, 4);
  const entrance = doorPoint(campus.id);
  assert.equal(isBlocked(entrance, 0.45), false);
  assert.equal(nearestDoor(entrance)?.id, "jecrc");
  const chapters = campus.floors.map((_, floor) => {
    const route = { id: campus.id, floor, reading: true };
    assert.deepEqual(parseCityRoute(cityRoute(route)), route);
    const content = floorContent(campus, floor);
    assert.ok(content.links.some(link => link.href === "https://jecrcuniversity.edu.in/"));
    return content.sections[0].heading;
  });
  assert.equal(new Set(chapters).size, 4);
});

test("handbrake slides dissipate and the steering self-centres", () => {
  const start = { x: 0, z: 0, heading: 0, speed: 15 };
  const turn = { throttle: 0, steer: 1, boost: false, brake: false };
  const normal = driveCar(start, turn, .1);
  const slide = driveCar(start, { ...turn, brake: true }, .1);
  assert.ok(slide.speed < normal.speed);
  assert.ok(slide.slip > normal.slip);
  let released = slide;
  for(let i=0;i<30;i++)
    released = driveCar(released, { ...turn, steer: 0 }, 1/60);
  assert.ok(Math.abs(released.steering)<.001);
  assert.ok(Math.abs(released.slip)<.005);
});

test("boost cannot tunnel through the street planters",()=>{
 const planter=cityProps.find(p=>p.id.startsWith("planter-"));
 let car={x:0,z:planter.z,speed:30,heading:-Math.PI/2};
 car=driveCar(car,{throttle:1,steer:0,boost:true,brake:false},.1);
 assert.ok(!isBlocked(car,1.1));
 assert.ok(car.x>planter.x);
});

test("the coupe stops before the seafront footpath on all four approaches",()=>{
 for(const heading of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
  let car={x:43*Math.sin(heading),z:43*Math.cos(heading),heading,speed:12};
  for(let i=0;i<80;i++){
   car=driveCar(car,{throttle:1,steer:0,boost:false,brake:false},1/60);
   assert.ok(Math.max(Math.abs(car.x),Math.abs(car.z))<=45.001);
  }
 }
});

test("the coupe never gets stuck: driving into a wall hard, it can always reverse out", () => {
  for (const building of cityBuildings.slice(0, 6)) {
    // Start just south of the building's face, pointing at it, full throttle and full lock.
    let car = { x: building.x, z: building.z + building.depth / 2 + 3, heading: Math.PI, speed: 0 };
    for (let i = 0; i < 240; i++) car = driveCar(car, { throttle: 1, steer: 1, boost: true, brake: false }, 1 / 60);
    const stuck = { x: car.x, z: car.z };
    for (let i = 0; i < 240; i++) car = driveCar(car, { throttle: -1, steer: 0, boost: false, brake: false }, 1 / 60);
    assert.ok(Math.hypot(car.x - stuck.x, car.z - stuck.z) > 1.5, building.id + " traps the car");
    assert.ok(!isBlocked({ x: car.x, z: car.z }, 0.5), building.id + " leaves the car inside a solid");
  }
});
test("nearby traffic cannot block an escape away from contact",()=>{
  const car={x:0,z:0,heading:0,speed:0};
  const other={x:0,z:3.6,heading:Math.PI};
  assert.ok(blocksDrive(car,{...car,z:.12},other));
  assert.ok(!blocksDrive(car,{...car,z:-.12},other));
});
test("corner contacts leave a valid heading and allow reversing",()=>{
  const input={throttle:1,steer:0,brake:false,boost:false};
  let car={x:-1.56,z:8.8,heading:0,speed:0};
  for(let i=0;i<200;i++){
    car=driveCar(car,{...input,steer:1},1/60);
    assert.ok(carFits(car.x,car.z,car.heading));
  }
  const start=car;
  for(let i=0;i<55;i++)car=driveCar(car,{...input,throttle:-1},1/60);
  assert.ok(Math.hypot(car.x-start.x,car.z-start.z)>1);
});
