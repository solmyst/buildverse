import { contactShadows, radialTexture } from "./surfaces";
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
type Path = { length: number; at: (s: number) => CityPoint };
const ring = (radius: number, direction: 1 | -1): Path => {
  const lane: TrafficLane = { kind: "ring", radius, direction };
  return { length: laneLength(lane), at: (s) => lanePoint(lane, s) };
};
// Down one side of an avenue, round a tight turn inside the ring road and back up the other.
const avenue = (axis: "x" | "z", from: number, to: number): Path => {
  const run = to - from, middle = (from + to) / 2, r = 1.5, turn = Math.PI * r, length = 2 * (run + turn);
  return {
    length,
    at(s) {
      let d = ((s % length) + length) % length;
      const back = d >= length / 2;
      if (back) d -= length / 2;
      const angle = Math.max(0, d - run) / r;
      const along = Math.min(d, run) - run / 2 + Math.sin(angle) * r;
      const side = -Math.cos(angle) * r;
      const sign = back ? -1 : 1;
      return axis === "z" ? { x: side * sign, z: middle + along * sign } : { x: middle + along * sign, z: -side * sign };
    },
  };
};
const lanes: Array<{ path: Path; cars: number; speed: number }> = [
  { path: ring(ringRoad - 1.5, 1), cars: 5, speed: 10 },
  { path: ring(ringRoad + 1.5, -1), cars: 5, speed: 11 },
  // Two loops, leaving the plaza between them to the visitor and the parked coupe.
  { path: avenue("z", -36, -7), cars: 2, speed: 6 },
  { path: avenue("z", 18, 36), cars: 2, speed: 6 },
  { path: avenue("x", -36, 36), cars: 4, speed: 6 },
];
// Place the two axles on the lane, not the centre: corners become a drawn-out turn.
export function carPose(path: Path, s: number) {
  const back = path.at(s - 1.3), front = path.at(s + 1.3);
  return { x: (back.x + front.x) / 2, z: (back.z + front.z) / 2, heading: Math.atan2(front.x - back.x, front.z - back.z) };
}
export const trafficPaths = lanes.map(({ path }) => path);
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
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
// Ambient traffic that follows lanes, keeps its distance and stops for the visitor.
export function createTraffic(parent: THREE.Object3D, kit: SceneKit) {
  const { world } = kit;
  let n = 0;
  const cars = lanes.flatMap(({ path, cars: count, speed }, laneIndex) =>
    Array.from({ length: count }, (_, i) => {
      const hatch = n % 3 === 1;
      const s = (path.length / count) * i + laneIndex * 7;
      return {
        path,
        laneIndex,
        hatch,
        paint: paints[n++ % paints.length],
        slot: 0,
        cruise: speed * (0.9 + (i % 3) * 0.08),
        speed,
        braking: false,
        roll: 0,
        s,
        ...carPose(path, s),
      };
    }),
  );
  // Each body style, and the wheel they share, is modelled once and drawn as instances:
  // the whole of the traffic is about as many draw calls as one car used to be.
  const instances = (source: THREE.Object3D, count: number, white: THREE.Material | null, glow: THREE.Material | null) => {
    const made: { mesh: THREE.InstancedMesh; paint: boolean; brake: boolean }[] = [];
    source.traverse((part) => {
      if (!(part instanceof THREE.Mesh)) return;
      const mesh = kit.track(new THREE.InstancedMesh(part.geometry, part.material === glow ? lampMaterial : part.material, count));
      mesh.castShadow = mesh.receiveShadow = part.material !== glow;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      parent.add(mesh);
      made.push({ mesh, paint: part.material === white, brake: part.material === glow });
    });
    return made;
  };
  const lampMaterial = kit.track(new THREE.MeshBasicMaterial({ color: "#ffffff" }));
  let wheelParts: ReturnType<typeof instances> = [];
  const styles = [false, true].map((hatch) => {
    const members = cars.filter((car) => car.hatch === hatch);
    members.forEach((car, i) => (car.slot = i));
    const model = new THREE.Group(), shell = new THREE.Group();
    model.add(shell);
    const { wheels, brake, paint } = coachwork(shell, kit, "#ffffff", hatch ? "hatch" : "sedan");
    const spare = wheels.find(({ pivot }) => pivot.position.x > 0)!.spin;
    wheels.forEach(({ pivot }) => pivot.removeFromParent());
    kit.batch(model);
    if (!hatch) {
      const hub = new THREE.Group();
      hub.add(spare);
      kit.batch(hub);
      wheelParts = instances(hub, cars.length * 4, null, null);
    }
    const parts = instances(model, members.length, paint, brake);
    const tint = new THREE.Color();
    for (const { mesh, paint: painted } of parts)
      if (painted) members.forEach((car, i) => mesh.setColorAt(i, tint.set(car.paint)));
    return { parts, scale: new THREE.Vector3(0.89, 0.91, hatch ? 0.867 : 0.954) };
  });
  const shadow = contactShadows(kit, parent, cars.length, 3, 5.4, 0.133);
  // Headlights are a long pool on the road ahead, drawn only after dark.
  const beamMaterial = kit.track(new THREE.MeshBasicMaterial({
    map: radialTexture(kit, [[0, "rgba(255,255,255,.9)"], [0.4, "rgba(255,255,255,.35)"], [1, "rgba(255,255,255,0)"]]),
    color: "#ffe9c4", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2,
  }));
  const beams = kit.track(new THREE.InstancedMesh(kit.track(new THREE.PlaneGeometry(3.6, 9).rotateX(-Math.PI / 2).translate(0, 0, 6)), beamMaterial, cars.length));
  beams.frustumCulled = false;
  beams.visible = false;
  parent.add(beams);
  const matrix = new THREE.Matrix4(), wheel = new THREE.Matrix4(), turn = new THREE.Quaternion(), at = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const upright = new THREE.Euler(0, 0, 0, "YXZ"), brakeOn = new THREE.Color(1.5, 0.05, 0.06), brakeOff = new THREE.Color(0.34, 0.012, 0.016);
  // The ring road is closed to traffic during a race.
  let closed = false;
  const away = (car: { laneIndex: number }) => closed && car.laneIndex < 2;
  const gone = new THREE.Matrix4().makeScale(0, 0, 0);
  function place() {
    cars.forEach((car, i) => {
      if (away(car)) {
        for (const { mesh } of styles[Number(car.hatch)].parts) mesh.setMatrixAt(car.slot, gone);
        for (let k = 0; k < 4; k++) for (const { mesh } of wheelParts) mesh.setMatrixAt(i * 4 + k, gone);
        beams.setMatrixAt(i, gone);
        shadow(i, car.x, car.z, car.heading, false);
        return;
      }
      const { parts, scale } = styles[Number(car.hatch)];
      turn.setFromEuler(upright.set(0, car.heading, 0));
      beams.setMatrixAt(i, matrix.compose(at.set(car.x, 0.14, car.z), turn, one));
      matrix.compose(at.set(car.x, 0.1, car.z), turn, scale);
      for (const { mesh, brake } of parts) {
        mesh.setMatrixAt(car.slot, matrix);
        if (brake) mesh.setColorAt(car.slot, car.braking ? brakeOn : brakeOff);
      }
      for (let k = 0; k < 4; k++) {
        const left = k > 1;
        // The left wheels are the right wheel turned round, so they roll the other way.
        turn.setFromEuler(upright.set(left ? -car.roll : car.roll, left ? Math.PI : 0, 0));
        wheel.compose(at.set(left ? -0.849 : 0.849, 0.38, k % 2 ? 1.32 : -1.32), turn, one).premultiply(matrix);
        for (const { mesh } of wheelParts) mesh.setMatrixAt(i * 4 + k, wheel);
      }
      shadow(i, car.x, car.z, car.heading);
    });
    for (const { mesh } of [...styles[0].parts, ...styles[1].parts, ...wheelParts]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    beams.instanceMatrix.needsUpdate = true;
  }
  place();
  return {
    // Opening again, nobody reappears on top of the visitor.
    closeRing(value: boolean, visitor: CityPoint) {
      closed = value;
      for (const car of cars)
        for (let tries = 0; !closed && car.laneIndex < 2 && tries < 60 && Math.hypot(car.x - visitor.x, car.z - visitor.z) < 9; tries++)
          Object.assign(car, carPose(car.path, (car.s += 3)));
      place();
    },
    positions: () => cars.filter((car) => !away(car)).map(({ x, z, heading }) => ({ x, z, heading })),
    update(delta: number, obstacles: (CityPoint & { heading?: number })[]) {
      beamMaterial.opacity = world.night.value * 0.42;
      beams.visible = world.night.value > 0.02;
      for (const car of cars) {
        if (away(car)) continue;
        const { length } = car.path;
        // Gap to the next car in the same lane, measured along the lane.
        let gap = Infinity;
        for (const other of cars)
          if (other !== car && other.laneIndex === car.laneIndex)
            gap = Math.min(
              gap,
              (((other.s - car.s) % length) + length) % length || Infinity,
            );
        const ahead = { x: car.x + Math.sin(car.heading) * 3, z: car.z + Math.cos(car.heading) * 3 };
        const yielding = obstacles.some((obstacle) => {
          if (obstacle.heading === undefined)
            return Math.hypot(obstacle.x - ahead.x, obstacle.z - ahead.z) < 2.4;
          const dx = obstacle.x - car.x,
            dz = obstacle.z - car.z;
          const forward = dx * Math.sin(car.heading) + dz * Math.cos(car.heading);
          const lateral = dx * Math.cos(car.heading) - dz * Math.sin(car.heading);
          return forward > 0 && forward < 9 && Math.abs(lateral) < 2.65;
        });
        // Slow for a bend before reaching it.
        const bend = Math.abs(wrap(carPose(car.path, car.s + 2 + car.speed * 0.5).heading - car.heading)) > 0.12;
        const cruise = bend ? Math.min(car.cruise, 3.4) : car.cruise;
        const target =
          yielding || gap < 4.5 ? 0 : gap < 8 ? cruise * 0.5 : cruise;
        car.braking = target < car.speed - 0.1 || target === 0;
        car.speed +=
          (target - car.speed) *
          (1 - Math.exp(-delta * (target < car.speed ? 6 : 2)));
        const proposed = car.s + car.speed * delta;
        const next = carPose(car.path, proposed);
        if (
          obstacles.some((o) => {
            if (o.heading === undefined) return false;
            const vehicle = { ...o, heading: o.heading };
            const gap = vehicleGap(next, vehicle);
            return gap < 2.12 && gap < vehicleGap(car, vehicle);
          })
        ) {
          car.speed = 0;
          continue;
        }
        car.s = proposed;
        car.roll += (car.speed * delta) / 0.346;
        Object.assign(car, next);
      }
      place();
    },
  };
}
