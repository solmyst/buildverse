export const valleyPlaces = [
  {
    id: "courtyard",
    name: "Solmyst Courtyard",
    detail: "Guitar, F1 & hidden developer curiosities",
    x: -8,
    z: 13,
  },
  {
    id: "garden",
    name: "Sakura Garden",
    detail: "Cherry blossoms, lanterns & a quiet pond",
    x: 23,
    z: 34,
  },
  {
    id: "cinema",
    name: "After Hours Cinema",
    detail: "Original animation, coding & a seated audience",
    x: -23,
    z: 38,
  },
] as const;
export function boatPose(time: number, index: number) {
  // Orbit beyond the widest beach and the end of the pier.
  const angle = time * (0.035 + index * 0.005) + index * 2.1;
  const radius = 82 + 6 * index;
  return {
    x: Math.cos(angle) * radius,
    z: Math.sin(angle) * radius,
    heading: -angle,
  };
}

export const boatDock = { x: 60.7, z: 40 };
// Where the slip opens to the sea. Boats line up here before turning.
const mouth = { x: 72, z: 40 };
const join = 1.05;
const smooth = (t: number) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};
const towards = (from: number, to: number, t: number) =>
  from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * t;
// Sightseeing: leave the slip bow first, curve left into the coastal orbit, then follow it.
export function boatCruise(seconds: number) {
  const out = 6.6, turn = 12;
  if (seconds < out) {
    const u = seconds / out;
    return { x: boatDock.x + (mouth.x - boatDock.x) * u * u, z: mouth.z, heading: Math.PI / 2 };
  }
  const start = join / 0.035;
  if (seconds >= out + turn) return boatPose(start + seconds - out - turn, 0);
  const end = boatPose(start, 0), u = (seconds - out) / turn, v = 1 - u;
  const p = [
    mouth,
    { x: mouth.x + 16, z: mouth.z },
    { x: end.x - Math.sin(end.heading) * 13, z: end.z - Math.cos(end.heading) * 13 },
    end,
  ];
  const at = (k: "x" | "z") => v * v * v * p[0][k] + 3 * v * v * u * p[1][k] + 3 * v * u * u * p[2][k] + u * u * u * p[3][k];
  const slope = (k: "x" | "z") => v * v * (p[1][k] - p[0][k]) + 2 * v * u * (p[2][k] - p[1][k]) + u * u * (p[3][k] - p[2][k]);
  return { x: at("x"), z: at("z"), heading: Math.atan2(slope("x"), slope("z")) };
}
// Pickup: come along the coast facing forward, swing the bow out to sea, then back into the slip.
export function boatArrival(origin: { x: number; z: number }, seconds: number) {
  const berth = Math.atan2(mouth.z, mouth.x), radius = Math.hypot(mouth.x, mouth.z);
  const away = Math.atan2(origin.z, origin.x) - berth;
  // Start at most this far round the coast, so the last leg is a boat's speed, not a jet's.
  const arc = Math.max(-0.7, Math.min(0.7, Math.atan2(Math.sin(away), Math.cos(away))));
  const t = smooth(seconds / 3.2), angle = berth + arc * (1 - t);
  const backing = smooth((seconds - 3.2) / 1.8);
  const travel = arc > 0 ? Math.PI - angle : -angle;
  return {
    x: Math.cos(angle) * radius + (boatDock.x - mouth.x) * backing,
    z: Math.sin(angle) * radius,
    heading: towards(travel, Math.PI / 2, smooth((seconds - 2) / 1.6)),
  };
}
