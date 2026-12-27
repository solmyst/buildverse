import { laneLength, lanePoint, ringRoad, type CarState, type TrafficLane } from "@/lib/city-layout";
// One clockwise lap of the closed ring road. A gate stands on every corner and halfway between.
const lane: TrafficLane = { kind: "ring", radius: ringRoad, direction: 1 };
const startLine = ringRoad * 5;
export const gateCount = 8;
const leg = laneLength(lane) / gateCount;
const gateReach = 5;
const sampleStep = 0.1;
export const countdown = 3;
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
// Two axles on the lane, so a corner turns the car over several metres.
function pose(s: number, axle = 4) {
  const back = lanePoint(lane, s - axle), front = lanePoint(lane, s + axle);
  return { x: (back.x + front.x) / 2, z: (back.z + front.z) / 2, heading: Math.atan2(front.x - back.x, front.z - back.z) };
}
export const gatePose = (gate: number) => ({ ...lanePoint(lane, startLine + gate * leg), heading: pose(startLine + gate * leg).heading });
export const gridPose = (): CarState => ({ ...pose(startLine - 3), speed: 0 });
// splits: seconds at each gate. path: x, z and heading, one sample every tenth of a second.
export type Lap = { time: number; splits: number[]; path: number[] };
// The rival until the visitor has a lap of their own: a car at one steady speed.
export function paceLap(speed = 13): Lap {
  const time = (leg * gateCount) / speed, path: number[] = [];
  for (let t = 0; t <= time; t += sampleStep) {
    const { x, z, heading } = pose(startLine + t * speed);
    path.push(x, z, heading);
  }
  return { time, splits: Array.from({ length: gateCount }, (_, i) => ((i + 1) * leg) / speed), path };
}
export function lapPose(lap: Lap, clock: number) {
  const last = lap.path.length / 3 - 1;
  const at = Math.min(last, Math.max(0, clock / sampleStep)), i = Math.min(last - 1, Math.floor(at)), k = at - i;
  const [x, z, heading, nx, nz, turned] = lap.path.slice(i * 3, i * 3 + 6);
  return { x: x + (nx - x) * k, z: z + (nz - z) * k, heading: heading + wrap(turned - heading) * k };
}
export function createRace(best: Lap | null) {
  return { clock: -countdown, gate: 1, splits: [] as number[], path: [] as number[], best, rival: best ?? paceLap(), gap: null as number | null, lap: null as Lap | null };
}
export type Race = ReturnType<typeof createRace>;
// Moves the clock and passes gates in order. Returns the lap on the frame that finishes it.
export function advanceRace(race: Race, car: { x: number; z: number; heading: number }, delta: number): Lap | null {
  if (race.lap) return null;
  race.clock += delta;
  if (race.clock < 0) return null;
  while (race.path.length / 3 <= race.clock / sampleStep)
    race.path.push(...[car.x, car.z, car.heading].map((value) => Math.round(value * 100) / 100));
  const gate = gatePose(race.gate);
  if (Math.hypot(car.x - gate.x, car.z - gate.z) > gateReach) return null;
  race.splits.push(race.clock);
  race.gap = race.clock - race.rival.splits[race.gate - 1];
  if (race.gate++ < gateCount) return null;
  return (race.lap = { time: race.clock, splits: race.splits, path: race.path });
}
// Where the HUD arrow points, clockwise from straight ahead. Close to a gate it already looks at the one after, so a corner is announced before it arrives.
export function raceTurn(race: Race, car: { x: number; z: number; heading: number }) {
  const near = gatePose(race.gate);
  const { x, z } = race.gate < gateCount && Math.hypot(near.x - car.x, near.z - car.z) < 16 ? gatePose(race.gate + 1) : near;
  return wrap(car.heading - Math.atan2(x - car.x, z - car.z));
}
export const isRecord = (race: Race) => !!race.lap && (!race.best || race.lap.time < race.best.time);
const storageKey = "buildverse-ring-lap";
// Saved text may be old or edited: anything that is not a whole lap is ignored.
export function parseLap(text: string | null): Lap | null {
  try {
    const { time, splits, path } = JSON.parse(text ?? "null") as Lap;
    const numbers = (list: unknown, length: number) => Array.isArray(list) && list.length >= length && list.every(Number.isFinite);
    return time > 0 && numbers([time], 1) && numbers(splits, gateCount) && numbers(path, 6) && path.length % 3 === 0 ? { time, splits, path } : null;
  } catch {
    return null;
  }
}
export function loadLap() {
  try { return parseLap(localStorage.getItem(storageKey)); } catch { return null; }
}
export function saveLap(lap: Lap) {
  try { localStorage.setItem(storageKey, JSON.stringify(lap)); } catch { /* Racing works without browser storage. */ }
}
