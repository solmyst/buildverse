import { cityBuildings, floorHeight } from "@/lib/city-layout";
import { cityTour } from "@/lib/city-tour";

type V3 = [number, number, number];
export type Shot = { pos: V3; look: V3 };
const aerial: Shot = { pos: [81, 102, 94], look: [0, 5, 0] };
const approach: Shot = { pos: [0, 7, -14], look: [0, 2, 7] };
// Same pose the walking camera starts from, so the film hands over without a jump.
export const playerShot: Shot = { pos: [0, 2.18, 1.6], look: [0, 1.4, 7] };

// One continuous camera path: high above the island, past each story building, down the
// boulevard and up behind the player. stops[k] is where along the path (0..1) panel k sits.
export function filmShots() {
  const chapters = cityTour.map((step, i): Shot => {
    const b = cityBuildings.find((item) => item.id === step.id)!;
    const height = b.floors.length * floorHeight;
    const distance = Math.max(11, height * 1.33) * 1.1;
    // Two chapters share Experience HQ: show it from both sides.
    const side = i > 0 && cityTour[i - 1].id === step.id ? -0.38 : 0.38;
    return {
      pos: [b.x + distance * side, height * 0.45 + distance * 0.18, b.z + distance * 0.85],
      look: [b.x, height * 0.45, b.z],
    };
  });
  const shots = [aerial, ...chapters, approach, playerShot];
  const last = shots.length - 1;
  // Hero, each chapter, then the player (the approach shot is only a transition).
  const stops = [0, ...chapters.map((_, i) => (i + 1) / last), 1];
  return { shots, stops };
}
