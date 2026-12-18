import { coachwork } from "./coachwork";
import * as THREE from "three";
import type { SceneKit } from "./scene-kit";
// The hero's coupe. Forward is +z, matching the character and driveCar heading.
export function createHeroCar(kit: SceneKit) {
  const root = new THREE.Group();
  root.userData.batch = "skip";
  root.scale.setScalar(0.91);
  const body = new THREE.Group();
  root.add(body);
  coachwork(body, kit, "#e8734a");
  kit.box(body, [1.8, 0.11, 3.93], [0, 0.317, 0], "#1d2430");
  kit.box(body, [1.7, 0.08, 0.35], [0, 1.05, -1.85], "#1d2b33");
  for (const x of [-0.7, 0.7]) {
    kit.box(body, [0.08, 0.3, 0.08], [x, 0.88, -1.8], "#1d2b33");
    kit.box(body, [0.42, 0.14, 0.06], [x, 0.55, 1.96], "#fff6d8", true);
    kit.box(body, [0.42, 0.12, 0.06], [x, 0.6, -1.96], "#ff4d5a", true);
  }
  for (const side of [-1, 1]) {
    kit.box(body, [0.2, 0.12, 0.28], [side * 1.01, 0.88, 0.47], "#e8734a");
    kit.box(body, [0.09, 0.14, 2.05], [side * 0.96, 0.33, 0], "#121522");
    kit.box(body, [0.32, 0.1, 0.1], [side * 0.63, 0.32, -2], "#848794");
    kit.box(
      body,
      [0.085, 0.5, 0.07],
      [side * 0.77, 0.97, 0.4],
      "#e8734a",
    ).rotation.x = -0.15;
  }
  kit.box(body, [1.84, 0.25, 0.07], [0, 0.58, -1.96], "#160f1e");
  const brakeLight = kit.box(
    body,
    [1.77, 0.05, 0.09],
    [0, 0.62, -1.97],
    "#ff202d",
    true,
  );
  kit.box(body, [0.44, 0.13, 0.02], [0, 0.44, -2.01], "#ffcd78");
  const wheels = [-1, 1].flatMap((side) =>
    [-1.25, 1.25].map((z) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.95, 0.38, z);
      body.add(pivot);
      const tyre = kit.cylinder(pivot, 0.38, 0.3, [0, 0, 0], "#111a20", 18);
      tyre.rotation.z = Math.PI / 2;
      const rim = kit.cylinder(pivot, 0.2, 0.32, [0, 0, 0], "#d9e2df", 12);
      rim.rotation.z = Math.PI / 2;
      const hub = new THREE.Group();
      pivot.add(hub);
      hub.add(tyre, rim);
      for (let i = 0; i < 3; i++)
        kit.box(
          hub,
          [0.02, 0.05, 0.39],
          [side * 0.164, 0, 0],
          "#252434",
        ).rotation.x = (i * Math.PI) / 3;
      return { pivot, spin: [hub], front: z > 0 };
    }),
  );
  // Hidden by day so every material isn't shading an extra light for nothing.
  const headlight = new THREE.SpotLight(0xfff1cc, 60, 34, 0.55, 0.6, 1.2);
  headlight.visible = false;
  headlight.position.set(0, 0.7, 1.9);
  headlight.target.position.set(0, 0, 9);
  root.add(headlight, headlight.target);
  const axles: { pivot: THREE.Group; spin: THREE.Group; front: boolean }[] = [];
  let brakes: THREE.MeshStandardMaterial | undefined;
  let roll = 0,
    previous = 0;
  return {
    root,
    install(model: THREE.Group) {
      body.children.forEach((part) => {
        part.visible = false;
      });
      // Reparent about wheel centres in vehicle space, removing the
      // authored steering pose while preserving each rim's local axis.
      model.updateMatrixWorld(true);
      for (const name of [
        "WheelFrontL",
        "WheelFrontR",
        "WheelRearL",
        "WheelRearR",
      ]) {
        const wheel = model.getObjectByName(name);
        if (!wheel) continue;
        const pivot = new THREE.Group(),
          spin = new THREE.Group();
        pivot.position.copy(wheel.getWorldPosition(new THREE.Vector3()));
        model.add(pivot);
        pivot.add(spin);
        spin.attach(wheel);
        const front = name.includes("Front");
        if (front)
          wheel.quaternion.premultiply(
            new THREE.Quaternion().setFromAxisAngle(
              new THREE.Vector3(0, 1, 0),
              Math.PI / 6,
            ),
          );
        axles.push({ pivot, spin, front });
      }
      model.traverse((part) => {
        if (!(part instanceof THREE.Mesh)) return;
        const mat = part.material;
        if (mat.name === "Paint 1 Carmine") {
          mat.color.set("#ff581c");
          mat.metalness = 0.38;
        }
        if (mat.name === "Brakelight") brakes = mat;
        if (mat.transmission) {
          mat.transmission = 0;
          mat.transparent = true;
          mat.opacity = 0.58;
          mat.color.set("#192733");
        }
      });
      model.position.z = -0.22;
      body.add(model);
    },
    setNight(value: boolean) {
      headlight.visible = value;
    },
    animate(delta: number, speed: number, steer: number, braking = false) {
      for (const axle of axles) {
        axle.spin.rotation.x += (speed * delta) / (0.384 * root.scale.x);
        if (axle.front) axle.pivot.rotation.y = -steer * 0.45;
      }
      if (brakes) {
        brakes.emissive.set("#ff1806");
        brakes.emissiveIntensity = braking ? 3 : 0.35;
      }
      brakeLight.scale.y = braking ? 0.15 : 0.045;
      const acceleration = delta
        ? THREE.MathUtils.clamp((speed - previous) / delta, -30, 25)
        : 0;
      previous = speed;
      for (const wheel of wheels) {
        for (const part of wheel.spin)
          part.rotation.x += (speed * delta) / (0.38 * root.scale.x);
        if (wheel.front) wheel.pivot.rotation.y = -steer * 0.45;
      }
      // Body leans out of corners and squats under speed for weight.
      roll +=
        (steer * Math.min(Math.abs(speed), 20) * 0.0025 - roll) *
        Math.min(1, delta * 8);
      body.rotation.z = roll;
      body.rotation.x = THREE.MathUtils.damp(
        body.rotation.x,
        -acceleration * 0.001,
        9,
        delta,
      );
      for (const { pivot } of wheels)
        pivot.position.y =
          0.38 - pivot.position.x * roll + pivot.position.z * body.rotation.x;
    },
  };
}
