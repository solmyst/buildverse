import { cityBuildings, floorHeight } from "@/lib/city-layout";
import { cityTour } from "@/lib/city-tour";

type V3 = [number, number, number];
export type Shot = { pos: V3; look: V3 };
const aerial: Shot = { pos: [81, 102, 94], look: [0, 5, 0] };
const approach: Shot = { pos: [0, 10, -13], look: [0, 2, 7] };
// Same pose the walking camera starts from, so the film hands over without a jump.
export const playerShot: Shot = { pos: [0, 2.18, 1.6], look: [0, 1.4, 7] };
// Where the camera stands for each chapter. The words fill the left of the frame, so it aims left of the building.
const stands: V3[] = [[31, 13, 47], [1, 11, 12.5], [1.5, 12, -27], [2.2, 11, -11.5], [-3, 10, -8.5], [15, 7, 31.5]];
// Scrolling moves the sun: 0 is noon, 0.5 sunset, 1 night. One value per stop.
const daylight = [0.42, 0.08, 0.2, 1, 0.44, 0.15, 0.5, 0.5];
export const insuranceChapter = "Insurance at Park+";
const insurance = cityTour.findIndex((step) => step.name === insuranceChapter) + 1;
export const policies = { before: 5, after: 60 };

// What the city shows at a point of the film: how dark it is, and how many policy lights are on.
export function filmScene(t: number, stops: number[]) {
  const next = Math.max(1, stops.findIndex((stop) => stop >= t));
  const at = next - 1 + (t - stops[next - 1]) / (stops[next] - stops[next - 1]);
  // Night falls early on the way to the insurance chapter, so the first five lights are seen alone.
  const along = next === insurance ? Math.min(1, (at - next + 1) * 1.7) : at - next + 1;
  const sold = Math.min(1, Math.max(0, (at - insurance + 0.36) / 0.3));
  return {
    darkness: daylight[next - 1] + (daylight[next] - daylight[next - 1]) * along,
    lights: Math.round(policies.before + (policies.after - policies.before) * sold),
  };
}

// One continuous camera path: high above the island, past each story building, down the
// boulevard and up behind the player. stops[k] is where along the path (0..1) panel k sits.
export function filmShots() {
  const chapters = cityTour.map((step, i): Shot => {
    const b = cityBuildings.find((item) => item.id === step.id)!;
    const [x, y, z] = stands[i];
    const height = b.floors.length * floorHeight;
    const dx = b.x - x, dz = b.z - z, aside = 0.24;
    return { pos: [x, y, z], look: [b.x + dz * aside, height * 0.5, b.z - dx * aside] };
  });
  // Between two close-up chapters the camera hops up in an arc instead of cutting
  // through the buildings in between. It looks past them, so the skyline stays in the picture.
  const hop = (a: Shot, b: Shot): Shot => {
    const mid = (k: number) => (a.pos[k] + b.pos[k]) / 2;
    const travel = Math.hypot(a.pos[0] - b.pos[0], a.pos[2] - b.pos[2]);
    const pos: V3 = [mid(0), Math.max(a.pos[1], b.pos[1]) + Math.max(9, travel * 0.3), mid(2)];
    const beyond = (k: number) => pos[k] + (a.look[k] * 0.3 + b.look[k] * 0.7 - pos[k]) * 2.6;
    // About twenty degrees down, whatever the distance: roofs below, sea and sky above.
    const look: V3 = [beyond(0), 0, beyond(2)];
    look[1] = pos[1] - Math.hypot(look[0] - pos[0], look[2] - pos[2]) * 0.36;
    return { pos, look };
  };
  const shots: Shot[] = [aerial];
  const at: number[] = [0];
  chapters.forEach((shot, i) => {
    if (i) shots.push(hop(chapters[i - 1], shot));
    at.push(shots.push(shot) - 1);
  });
  // Bank to the side during the final turn, keeping a horizontal look
  // direction even as the camera crosses over the boulevard.
  shots.push({pos:[-6,27,9],look:[5,3,12]},approach,playerShot);
  const last = shots.length - 1;
  // Hero, each chapter, then the player; hops and the approach are only transitions.
  const stops = [...at.map((index) => index / last), 1];
  return { shots, stops };
}
