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
