import { coachwork } from "./coachwork";
import * as THREE from "three";
import type { SceneKit } from "./scene-kit";
import { radialTexture } from "./surfaces";
// The hero's coupe. Forward is +z, matching the character and driveCar heading.
export function createHeroCar(kit: SceneKit) {
  const root = new THREE.Group();
  root.scale.setScalar(0.91);
  const body = new THREE.Group();
  root.add(body);
  const { wheels, brake } = coachwork(body, kit, "#ff9fc7", "sport");
  // Everything that moves on its own keeps its own batch; the rest folds together.
  root.userData.batch = body.userData.batch = "live";
  for (const { pivot, spin } of wheels) pivot.userData.batch = spin.userData.batch = "live";
  // Headlights are light painted on the road: a real one would slow every material at night.
  const beam = kit.track(new THREE.MeshBasicMaterial({
    map: radialTexture(kit, [[0, "rgba(255,255,255,1)"], [0.35, "rgba(255,255,255,.45)"], [1, "rgba(255,255,255,0)"]]),
    color: "#fff0cf", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2,
  }));
  const beams = new THREE.Mesh(kit.track(new THREE.PlaneGeometry(5.4, 15).rotateX(-Math.PI / 2)), beam);
  beams.position.set(0, 0.05, 9);
  beams.userData.batch = "live";
  beams.visible = false;
  root.add(beams);
  let roll = 0,
    previous = 0;
  return {
    root,
    setNight(night: number) {
      beams.visible = night > 0.02;
      beam.opacity = night * 0.9;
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
