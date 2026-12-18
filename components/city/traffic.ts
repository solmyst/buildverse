import { contactMaterial } from "./surfaces";
import { coachwork } from "./coachwork";
import * as THREE from "three";
import {
  laneLength,
  vehicleGap,
  lanePoint,
  ringRoad,
  type CityPoint,
  type TrafficLane,
} from "@/lib/city-layout";
import type { SceneKit } from "./scene-kit";
const lanes: Array<{ lane: TrafficLane; cars: number; speed: number }> = [
  {
    lane: { kind: "ring", radius: ringRoad - 1.5, direction: 1 },
    cars: 5,
    speed: 10,
  },
  {
    lane: { kind: "ring", radius: ringRoad + 1.5, direction: -1 },
    cars: 5,
    speed: 11,
  },
  {
    lane: { kind: "street", axis: "z", at: -1.5, direction: 1 },
    cars: 2,
    speed: 6,
  },
  {
    lane: { kind: "street", axis: "z", at: 1.5, direction: -1 },
    cars: 2,
    speed: 6,
  },
  {
    lane: { kind: "street", axis: "x", at: 1.5, direction: 1 },
    cars: 2,
    speed: 6,
  },
  {
    lane: { kind: "street", axis: "x", at: -1.5, direction: -1 },
    cars: 2,
    speed: 6,
  },
];
const paints = [
  "#c9c2b4",
  "#9aa5a8",
  "#b8a99a",
  "#8f9b8a",
  "#d9d3c6",
  "#5b6470",
  "#a7a0b0",
  "#e8734a",
];
function makeCar(kit: SceneKit, color: string, van: boolean) {
  const car = new THREE.Group();
  car.userData.batch = "live";
  car.scale.setScalar(0.9);
  coachwork(car, kit, color);
  if (van) car.scale.y = 1.12;
  for (const x of [-0.64, 0.64]) {
    kit.box(car, [0.4, 0.1, 0.07], [x, 0.53, 1.98], "#fff4d6", true);
    kit.box(car, [0.4, 0.1, 0.07], [x, 0.56, -1.99], "#ff4d5a", true);
  }
  for (const x of [-0.94, 0.94])
    for (const z of [-1.26, 1.26]) {
      const wheel = kit.cylinder(car, 0.375, 0.28, [x, 0.38, z], "#162f3b", 10);
      wheel.rotation.z = Math.PI / 2;
    }
  return car;
}
// Ambient traffic that follows lanes, keeps its distance and stops for the visitor.
export function createTraffic(parent: THREE.Object3D, kit: SceneKit) {
  const shadow = contactMaterial(kit);
  let n = 0;
  const cars = lanes.flatMap(({ lane, cars: count, speed }, laneIndex) =>
    Array.from({ length: count }, (_, i) => {
      const root = makeCar(kit, paints[n % paints.length], n++ % 5 === 4);
      shadow(root, 3, 5.4, 0.033);
      parent.add(root);
      return {
        lane,
        laneIndex,
        root,
        cruise: speed * (0.9 + (i % 3) * 0.08),
        speed: speed,
        s: (laneLength(lane) / count) * i + laneIndex * 7,
      };
    }),
  );
  const ahead = new THREE.Vector3();
  return {
    positions: () =>
      cars.map(({ root }) => ({
        x: root.position.x,
        z: root.position.z,
        heading: root.rotation.y,
      })),
    update(delta: number, obstacles: (CityPoint & { heading?: number })[]) {
      for (const car of cars) {
        const length = laneLength(car.lane);
        // Gap to the next car in the same lane, measured along the lane.
        let gap = Infinity;
        for (const other of cars)
          if (other !== car && other.laneIndex === car.laneIndex)
            gap = Math.min(
              gap,
              (((other.s - car.s) % length) + length) % length || Infinity,
            );
        const point = lanePoint(car.lane, car.s);
        ahead.set(
          point.x + Math.sin(point.heading) * 3,
          0,
          point.z + Math.cos(point.heading) * 3,
        );
        const yielding = obstacles.some((obstacle) => {
          if (obstacle.heading === undefined)
            return Math.hypot(obstacle.x - ahead.x, obstacle.z - ahead.z) < 2.4;
          const dx = obstacle.x - point.x,
            dz = obstacle.z - point.z;
          const forward =
            dx * Math.sin(point.heading) + dz * Math.cos(point.heading);
          const lateral =
            dx * Math.cos(point.heading) - dz * Math.sin(point.heading);
          return forward > 0 && forward < 9 && Math.abs(lateral) < 2.65;
        });
        const target =
          yielding || gap < 4.5 ? 0 : gap < 8 ? car.cruise * 0.5 : car.cruise;
        car.speed +=
          (target - car.speed) *
          Math.min(1, delta * (target < car.speed ? 6 : 2));
        const proposed = car.s + car.speed * delta;
        const next = lanePoint(car.lane, proposed);
        if (
          obstacles.some((o) => {
            if (o.heading === undefined) return false;
            const vehicle = { ...o, heading: o.heading };
            const gap = vehicleGap(next, vehicle);
            return gap < 2.12 && gap < vehicleGap(point, vehicle);
          })
        ) {
          car.speed = 0;
          car.root.position.set(point.x, 0.1, point.z);
          car.root.rotation.y = point.heading;
          continue;
        }
        car.s = proposed;
        car.root.position.set(next.x, 0.1, next.z);
        car.root.rotation.y = next.heading;
      }
    },
  };
}
