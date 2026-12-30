export type CityKind =
  "project" | "lab" | "experience" | "skills" | "about" | "education" | "decisions" | "contact";
export type CityBuilding = {
  id: string;
  name: string;
  kind: CityKind;
  x: number;
  z: number;
  width: number;
  depth: number;
  color: string;
  floors: string[];
  style:
    "studio" | "tower" | "warehouse" | "academy" | "observatory" | "terminal";
};
const projectFloors = [
  "The problem & outcome",
  "Engineering & architecture",
  "Decisions & tradeoffs",
];
export const cityBuildings: CityBuilding[] = [
  {
    id: "jecrc", name: "JECRC / My College Journey", kind: "education",
    x: 22, z: 22, width: 10, depth: 8, color: "#c17b62", style: "academy",
    floors: ["2023 / Foundations", "The project lab", "Learning beyond campus", "2027 / Still building"],
  },
  {
    id: "krate",
    name: "krate Works",
    kind: "project",
    x: -22,
    z: -22,
    width: 6,
    depth: 6,
    color: "#e2bb72",
    floors: projectFloors,
    style: "warehouse",
  },
  {
    id: "interview-ace",
    name: "InterviewAce Studios",
    kind: "project",
    x: -8,
    z: -22,
    width: 6,
    depth: 6,
    color: "#9fdfc8",
    floors: projectFloors,
    style: "studio",
  },
  {
    id: "relay-voice",
    name: "Relay Voice Tower",
    kind: "project",
    x: 8,
    z: -22,
    width: 6,
    depth: 6,
    color: "#eeab91",
    floors: projectFloors,
    style: "tower",
  },
  {
    id: "resume-tailor",
    name: "Resume Tailor Atelier",
    kind: "project",
    x: 22,
    z: -22,
    width: 6,
    depth: 6,
    color: "#a6c9ed",
    floors: projectFloors,
    style: "studio",
  },
  {
    id: "memeforge",
    name: "MemeForge House",
    kind: "project",
    x: -22,
    z: -8,
    width: 6,
    depth: 6,
    color: "#cab4e8",
    floors: projectFloors,
    style: "studio",
  },
  {
    id: "experience",
    name: "Experience HQ",
    kind: "experience",
    x: -8,
    z: -8,
    width: 7,
    depth: 7,
    color: "#e7cf96",
    floors: [
      "Motor Insurance / Park+",
      "Automotive & Discovery",
      "Execution & Growth",
      "Onboarding & Foundations",
    ],
    style: "tower",
  },
  {
    id: "skills",
    name: "Skills Academy",
    kind: "skills",
    x: 8,
    z: -8,
    width: 7,
    depth: 7,
    color: "#91c5db",
    floors: [
      "Product",
      "Data",
      "Design",
      "Languages",
      "Frameworks",
      "Tools",
      "Databases",
      "Concepts",
    ],
    style: "academy",
  },
  {
    id: "f1-dashboard",
    name: "Pit Wall Garage",
    kind: "project",
    x: 22,
    z: -8,
    width: 6,
    depth: 6,
    color: "#e79881",
    floors: projectFloors,
    style: "warehouse",
  },
  {
    id: "trip-helper",
    name: "Trip Helper Station",
    kind: "project",
    x: -22,
    z: 8,
    width: 6,
    depth: 6,
    color: "#a9ce97",
    floors: projectFloors,
    style: "terminal",
  },
  {
    id: "about",
    name: "The Observatory",
    kind: "about",
    x: 8,
    z: 8,
    width: 7,
    depth: 7,
    color: "#c2b7e7",
    floors: ["Meet Anush", "The journey", "Outside the screen"],
    style: "observatory",
  },
  {
    id: "sand-art",
    name: "Sand Lab",
    kind: "project",
    x: 22,
    z: 8,
    width: 6,
    depth: 6,
    color: "#ebce8d",
    floors: projectFloors,
    style: "studio",
  },
  {
    id: "ascii-camera",
    name: "ASCII Camera Club",
    kind: "project",
    x: -22,
    z: 22,
    width: 6,
    depth: 6,
    color: "#9ad6c9",
    floors: projectFloors,
    style: "studio",
  },
  {
    id: "decisions",
    name: "Decisions Library",
    kind: "decisions",
    x: -8,
    z: 22,
    width: 7,
    depth: 7,
    color: "#adbdc7",
    floors: [
      "Coaching into practice",
      "Conversation before automation",
      "Go vs. Rust",
      "The tailoring engine",
      "Local vision models",
      "State management",
      "Styling systems",
    ],
    style: "academy",
  },
  {
    id: "lab",
    name: "The Lab",
    kind: "lab",
    x: 33,
    z: 10,
    width: 6,
    depth: 6,
    color: "#b7e08a",
    floors: ["Daykit", "Meetingport", "AI Chat Analyzer", "TruthGraph AI", "Context OS", "Synapse Company Brain"],
    style: "studio",
  },
  {
    id: "contact",
    name: "Contact Terminal",
    kind: "contact",
    x: 8,
    z: 22,
    width: 7,
    depth: 7,
    color: "#a8dfbe",
    floors: ["Start a conversation"],
    style: "terminal",
  },
];
// Projects and the Lab both hold project work.
export const holdsProjects = (building: CityBuilding) => building.kind === "project" || building.kind === "lab";
export type CityPoint = { x: number; z: number };
export type CityRoute = { id: string; floor: number; reading: boolean };
export const floorHeight = 3.2;
// The district sits on an island; a ring highway circles it inside the beach.
export const islandEdge = 49;
export const ringRoad = 44;
// Solid landmarks outside the building grid, as footprint boxes.
export const planterStops = [5.5, 8, 12];
export const boulevardPalms = [-37,-28,-20,-10,4,11,20,28,37];
export const cityProps = [
  ...[-1,1].flatMap(side=>[
    ...planterStops.map(z=>({id:`planter-${side}-${z}`,x:side*3.15,z,width:.6,depth:1})),
    ...boulevardPalms.map(z=>({id:`palm-${side}-${z}`,x:side*3.35,z,width:.4,depth:.4})),
  ]),
  {id:"south-east-housing",x:7.5,z:34,width:6.5,depth:9},
  {id:"south-west-housing",x:-7.5,z:34,width:6.5,depth:9},
  {id:"north-east-housing",x:8,z:-34,width:9,depth:6.5},
  {id:"north-west-housing",x:-8,z:-34,width:9,depth:6.5},
  {id:"west-housing",x:-34,z:-8,width:6.5,depth:9},
  { id: "courtyard-guitar", x: -10.6, z: 6.5, width: 1.8, depth: 1.8 },
  { id: "courtyard-race-display", x: -5.5, z: 6.5, width: 2, depth: 1.7 },
  { id: "courtyard-arcade", x: -8, z: 5.2, width: 1.35, depth: 0.9 },
  { id: "outdoor-cinema-screen", x: -23, z: 30.4, width: 9.6, depth: 0.4 },
  { id: "construction", x: -33, z: 22, width: 8, depth: 10 },
  { id: "ferris-wheel", x: -28, z: -38.5, width: 13, depth: 2.4 },
  { id: "lighthouse", x: 38.5, z: -38.5, width: 3.4, depth: 3.4 },
];
const solidFootprints = [...cityBuildings, ...cityProps];
export function isBlocked(point: CityPoint, margin: number) {
  return solidFootprints.some(
    (item) =>
      Math.abs(point.x - item.x) < item.width / 2 + margin &&
      Math.abs(point.z - item.z) < item.depth / 2 + margin,
  );
}
export type CarState = { x: number; z: number; heading: number; speed: number; steering?: number; slip?: number };
export type CarInput = {
  throttle: number;
  steer: number;
  boost: boolean;
  brake: boolean;
};
// Arcade handling: heading is the yaw whose forward vector is (sin, cos).
export function driveCar(car: CarState, input: CarInput, delta: number): CarState {
  const dt = Math.min(Math.max(delta, 0), 0.1);
  // Resolve even a boosted frame in increments smaller than a tree trunk.
  if (dt > 1/60) {
    const steps = Math.ceil(dt*60);
    let current=car;
    for(let i=0;i<steps;i++)current=driveCar(current,input,dt/steps);
    return current;
  }
  const top = input.boost ? 30 : 20;
  let speed = car.speed;
  if (input.throttle) {
    const braking = speed && Math.sign(input.throttle) !== Math.sign(speed);
    speed += input.throttle * (braking ? 32 : input.boost ? 22 : 14) * dt;
  } else speed -= Math.sign(speed) * Math.min(Math.abs(speed), 6 * dt);
  if (input.brake) speed -= Math.sign(speed) * Math.min(Math.abs(speed), 26 * dt);
  speed = Math.max(-8, Math.min(speed, Math.max(top, car.speed - 20 * dt)));
  const grip = Math.max(-1, Math.min(1, speed / 6));
  // Steering rack returns to centre faster than it winds up. The rear
  // tyres lose lateral grip under handbrake, then progressively catch.
  const rack = car.steering ?? 0;
  const steering = rack + (input.steer - rack) * (1 - Math.exp(-(input.steer ? 10 : 16) * dt));
  const yaw = steering * grip * (input.brake ? 3.8 : 2.75 / (1 + Math.abs(speed) * .022));
  const heading = car.heading - yaw * dt;
  const slip = ((car.slip ?? 0) + yaw * dt) * Math.exp(-(input.brake ? 2.2 : 12) * dt);
  const step = speed * dt;
  const motion = {heading, steering, slip};
  const depth=penetration(car.x,car.z,car.heading);
  const fits=(x:number,z:number,yaw:number)=>penetration(x,z,yaw)<=depth;
  const x = car.x + Math.sin(heading + slip) * step;
  const z = car.z + Math.cos(heading + slip) * step;
  if (fits(x,z,heading)) return { x,z,...motion,speed };
  // Try sliding along the longer free axis first. Never commit a yaw that
  // embeds the rear quarter in a corner. Reverse can then retrace the approach.
  const axes = [[x,car.z],[car.x,z]];
  if(Math.abs(z-car.z)>Math.abs(x-car.x)) axes.reverse();
  for(const [nx,nz] of axes){
    if(Math.hypot(nx-car.x,nz-car.z)<Math.abs(step)*.12) continue;
    if(fits(nx,nz,heading))return {x:nx,z:nz,...motion,speed:speed*.92};
  }
  const straightX=car.x+Math.sin(car.heading)*step;
  const straightZ=car.z+Math.cos(car.heading)*step;
  if(fits(straightX,straightZ,car.heading))
    return {...car,x:straightX,z:straightZ,speed,steering:0,slip:0};
  return {...car,speed:-speed*.16,steering:0,slip:0};
}

function penetration(x:number,z:number,yaw:number){
    let worst=0;
    for (const offset of [-1, 0, 1]) {
      const px = x + Math.sin(yaw) * offset, pz = z + Math.cos(yaw) * offset;
      for (const item of solidFootprints) {
        const inX = item.width / 2 + 1.1 - Math.abs(px - item.x),
          inZ = item.depth / 2 + 1.1 - Math.abs(pz - item.z);
        if (inX > 0 && inZ > 0) worst = Math.max(worst, Math.min(inX, inZ));
      }
      worst=Math.max(worst,Math.abs(px)-ringRoad-2,Math.abs(pz)-ringRoad-2);
    }
    return worst;
}

export function carFits(x:number,z:number,heading:number){
 return penetration(x,z,heading)===0;
}
// Compare the centre lines of the two vehicles, allowing existing overlaps
// to separate. An adjacent or overtaking car cannot pin a reversing driver.
export function vehicleGap(car:CityPoint & {heading:number},other:CityPoint & {heading:number}){
  const dx=other.x-car.x,dz=other.z-car.z;
  let min=Infinity;
  for(const a of [-1,0,1])for(const b of [-1,0,1]){
    const x=dx+b*Math.sin(other.heading)-a*Math.sin(car.heading);
    const z=dz+b*Math.cos(other.heading)-a*Math.cos(car.heading);
    min=Math.min(min,x*x+z*z);
  }
  return Math.sqrt(min);
}
export function blocksDrive(before:CarState,after:CarState,other:CityPoint & {heading:number}){
  if(Math.hypot(after.x-other.x,after.z-other.z)>4.2)return false;
  const gap=vehicleGap(after,other);
  return gap<1.94 && gap<vehicleGap(before,other)-1e-6;
}
// Ambient traffic: a point and heading at distance s along a lane.
export type TrafficLane =
  | { kind: "ring"; radius: number; direction: 1 | -1 }
  | { kind: "street"; axis: "x" | "z"; at: number; direction: 1 | -1 };
export function laneLength(lane: TrafficLane) {
  return lane.kind === "ring" ? lane.radius * 8 : ringRoad * 2;
}
export function lanePoint(lane: TrafficLane, s: number) {
  const length = laneLength(lane);
  const d = ((s % length) + length) % length;
  if (lane.kind === "street") {
    const along = (d - ringRoad) * lane.direction;
    return lane.axis === "z"
      ? { x: lane.at, z: along, heading: lane.direction > 0 ? 0 : Math.PI }
      : { x: along, z: lane.at, heading: (lane.direction * Math.PI) / 2 };
  }
  // Walk the square ring clockwise (direction 1) or counter-clockwise.
  const r = lane.radius,
    side = 2 * r;
  const t = lane.direction > 0 ? d : length - d;
  const leg = Math.min(3, Math.floor(t / side)),
    u = t - leg * side - r;
  const corners = [
    { x: u, z: -r, heading: Math.PI / 2 },
    { x: r, z: u, heading: 0 },
    { x: -u, z: r, heading: -Math.PI / 2 },
    { x: -r, z: -u, heading: Math.PI },
  ][leg];
  return lane.direction > 0
    ? corners
    : { ...corners, heading: corners.heading + Math.PI };
}
// What a visitor may be looking for, and the addresses that answer it.
export const guideTopics = [
  { id: "start", label: "Best work", stops: ["experience", "interview-ace", "relay-voice", "krate", "resume-tailor"] },
  { id: "ai", label: "AI products", stops: ["interview-ace", "relay-voice", "resume-tailor", "memeforge", "lab"] },
  { id: "code", label: "Engineering", stops: ["krate", "f1-dashboard", "trip-helper", "decisions", "lab"] },
  { id: "fun", label: "Fun builds", stops: ["sand-art", "ascii-camera", "memeforge", "f1-dashboard"] },
  { id: "me", label: "About me", stops: ["experience", "about", "jecrc", "skills", "contact"] },
];
export function doorPoint(id: string): CityPoint | null {
  const building = cityBuildings.find((item) => item.id === id);
  return building
    ? { x: building.x, z: building.z + building.depth / 2 + 1.2 }
    : null;
}
export function moveCitizen(
  position: CityPoint,
  input: CityPoint,
  delta: number,
  speed = 6,
): CityPoint {
  const length = Math.hypot(input.x, input.z);
  if (!length) return { ...position };
  const distance = Math.min(Math.max(delta, 0), 0.2) * speed;
  const dx = (input.x / Math.max(length, 1)) * distance,
    dz = (input.z / Math.max(length, 1)) * distance;
  const blocked = (x: number, z: number) => isBlocked({ x, z }, 0.45);
  let x = Math.max(-islandEdge, Math.min(islandEdge, position.x + dx));
  if (blocked(x, position.z)) x = position.x;
  let z = Math.max(-islandEdge, Math.min(islandEdge, position.z + dz));
  if (blocked(x, z)) z = position.z;
  return { x, z };
}
// Walking directions. Steps spread out from the goal once; any position can then read its way there.
const gridSide = islandEdge * 2 + 1;
const gridCell = (value: number) => Math.max(0, Math.min(gridSide - 1, Math.round(value) + islandEdge));
export function clearPath(a: CityPoint, b: CityPoint) {
  const samples = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 2);
  for (let i = 1; i < samples; i++)
    if (isBlocked({ x: a.x + ((b.x - a.x) * i) / samples, z: a.z + ((b.z - a.z) * i) / samples }, 0.6)) return false;
  return true;
}
export function directionsTo(goal: CityPoint) {
  const point = (cell: number) => ({ x: (cell % gridSide) - islandEdge, z: Math.floor(cell / gridSide) - islandEdge });
  const steps = new Int32Array(gridSide * gridSide).fill(-1);
  const near = (cell: number) => {
    const x = cell % gridSide, z = Math.floor(cell / gridSide), cells: number[] = [];
    if (x > 0) cells.push(cell - 1);
    if (x < gridSide - 1) cells.push(cell + 1);
    if (z > 0) cells.push(cell - gridSide);
    if (z < gridSide - 1) cells.push(cell + gridSide);
    return cells;
  };
  const start = gridCell(goal.z) * gridSide + gridCell(goal.x);
  const queue = [start];
  steps[start] = 0;
  for (const cell of queue)
    for (const next of near(cell))
      if (steps[next] < 0) {
        // A cell beside a wall can be left but never crossed.
        if (isBlocked(point(next), 0.8)) steps[next] = steps[cell] + 1000;
        else { steps[next] = steps[cell] + 1; queue.push(next); }
      }
  return (from: CityPoint): CityPoint[] => {
    let cell = gridCell(from.z) * gridSide + gridCell(from.x);
    const cells: CityPoint[] = [];
    while (cell !== start) {
      const next = near(cell).reduce((best, item) => (steps[item] >= 0 && steps[item] < steps[best] ? item : best), cell);
      if (next === cell) break;
      cells.push(point((cell = next)));
    }
    cells.push(goal);
    // Keep only the corners: from each one, walk to the farthest point in plain sight.
    const route: CityPoint[] = [];
    for (let i = 0, at = from; i < cells.length; i++) {
      let far = i;
      for (let j = i + 1; j < cells.length; j++) if (clearPath(at, cells[j])) far = j;
      route.push((at = cells[far]));
      i = far;
    }
    return route;
  };
}
export function nearestDoor(position: CityPoint): CityBuilding | null {
  let nearest: CityBuilding | null = null,
    distance = 3;
  for (const building of cityBuildings) {
    const candidate = Math.hypot(
      position.x - building.x,
      position.z - (building.z + building.depth / 2 + 1),
    );
    if (candidate < distance) {
      distance = candidate;
      nearest = building;
    }
  }
  return nearest;
}
export function cityRoute(route: CityRoute) {
  return `#city/${encodeURIComponent(route.id)}/${route.floor + 1}${route.reading ? "/read" : ""}`;
}
export function parseCityRoute(hash: string): CityRoute | null {
  const match = /^#city\/([a-z0-9-]+)(?:\/(\d+)(\/read)?)?$/.exec(hash);
  if (!match) return null;
  const building = cityBuildings.find((item) => item.id === match[1]);
  const floor = Number(match[2] ?? 1) - 1;
  return building &&
    Number.isSafeInteger(floor) &&
    floor >= 0 &&
    floor < building.floors.length
    ? { id: building.id, floor, reading: !match[2] || !!match[3] }
    : null;
}
