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
  const { wheels, brake } = coachwork(body, kit, "#ff9fc7", "sport");
  // Hidden by day so every material isn't shading an extra light for nothing.
  const headlight = new THREE.SpotLight(0xfff1cc, 60, 34, 0.55, 0.6, 1.2);
  headlight.visible = false;
  headlight.position.set(0, 0.7, 1.9);
  headlight.target.position.set(0, 0, 9);
  root.add(headlight, headlight.target);
  let roll = 0,
    previous = 0;
  return {
    root,
    setNight(value: boolean) {
      headlight.visible = value;
    },
    animate(delta: number, speed: number, steer: number, braking = false) {
      brake.emissiveIntensity = braking ? 3 : 0.48;
      const acceleration = delta
        ? THREE.MathUtils.clamp((speed - previous) / delta, -30, 25)
        : 0;
      previous = speed;
      for (const wheel of wheels) {
        wheel.spin.rotation.x += (speed * delta) / (0.38 * root.scale.x);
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
