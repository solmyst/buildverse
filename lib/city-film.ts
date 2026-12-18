import { cityBuildings, floorHeight } from "@/lib/city-layout";
import { cityTour } from "@/lib/city-tour";

type V3 = [number, number, number];
export type Shot = { pos: V3; look: V3 };
const aerial: Shot = { pos: [81, 102, 94], look: [0, 5, 0] };
const approach: Shot = { pos: [0, 10, -13], look: [0, 2, 7] };
// Same pose the walking camera starts from, so the film hands over without a jump.
export const playerShot: Shot = { pos: [0, 2.18, 1.6], look: [0, 1.4, 7] };

// One continuous camera path: high above the island, past each story building, down the
// boulevard and up behind the player. stops[k] is where along the path (0..1) panel k sits.
export function filmShots() {
  const chapters = cityTour.map((step, i): Shot => {
    const b = cityBuildings.find((item) => item.id === step.id)!;
    // Shoot from the cross streets to keep adjacent facades out of frame.
    if(step.id==="interview-ace") return {pos:[0,12,-14],look:[b.x,5,b.z]};
    if(step.id==="relay-voice") return {pos:[1,12,-14],look:[b.x,5,b.z]};
    if(step.id==="contact") return {pos:[1,9,29],look:[b.x,2,b.z]};
    const height = b.floors.length * floorHeight;
    const distance = Math.max(14, height * 1.33) * 1.4;
    // Two chapters share Experience HQ: show it from both sides.
    const side = i > 0 && cityTour[i - 1].id === step.id ? -0.38 : 0.38;
    return {
      pos: [b.x + distance * side, height * 0.45 + distance * 0.26, b.z + distance * 0.85],
      look: [b.x, height * 0.45, b.z],
    };
  });
  // Between two close-up chapters the camera hops up in an arc instead of cutting
  // through the buildings in between.
  const hop = (a: Shot, b: Shot): Shot => {
    const mid = (k: number) => (a.pos[k] + b.pos[k]) / 2;
    const travel = Math.hypot(a.pos[0] - b.pos[0], a.pos[2] - b.pos[2]);
    return {
      pos: [mid(0), Math.max(a.pos[1], b.pos[1]) + Math.max(13, travel * 0.4), mid(2)],
      look: [0, 1, 2].map((k) => (a.look[k] + b.look[k]) / 2) as V3,
    };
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
