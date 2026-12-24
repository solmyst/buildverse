import * as THREE from "three";
import { gateCount, gatePose, lapPose, type Race } from "@/lib/race";
import type { SceneKit } from "./scene-kit";
// Glowing arches over the next two gates, and a see-through copy of the car driving the rival lap.
export function createRaceTrack(scene: THREE.Scene, kit: SceneKit, car: THREE.Object3D) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const arch = kit.track(new THREE.TorusGeometry(4.3, 0.16, 8, 48, Math.PI));
  const gates = [0.95, 0.28].map((opacity) => {
    const mesh = new THREE.Mesh(arch, kit.track(new THREE.MeshBasicMaterial({ transparent: true, opacity, toneMapped: false, fog: false })));
    root.add(mesh);
    return mesh;
  });
  const shell = kit.track(new THREE.MeshBasicMaterial({ color: "#5fe3ff", transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false }));
  let ghost: THREE.Object3D | null = null;
  function rival() {
    if (ghost) return ghost;
    ghost = car.clone();
    const flat: THREE.Object3D[] = [];
    ghost.traverse((part) => {
      if (!(part instanceof THREE.Mesh)) return;
      // Glass, headlight pools and contact shadows would only muddy the outline.
      if ((part.material as THREE.Material).transparent) flat.push(part);
      part.material = shell;
      part.castShadow = part.receiveShadow = false;
    });
    flat.forEach((part) => part.removeFromParent());
    ghost.visible = true;
    root.add(ghost);
    return ghost;
  }
  return {
    hide() { root.visible = false; },
    update(race: Race) {
      root.visible = true;
      gates.forEach((mesh, ahead) => {
        const gate = race.gate + ahead;
        mesh.visible = !race.lap && gate <= gateCount;
        const { x, z, heading } = gatePose(gate);
        mesh.position.set(x, 0.1, z);
        mesh.rotation.y = heading;
        mesh.material.color.set(gate === gateCount ? "#ffffff" : "#ffc861");
      });
      const { x, z, heading } = lapPose(race.rival, race.clock);
      rival().position.set(x, 0.1, z);
      rival().rotation.y = heading;
      rival().visible = !race.lap;
    },
  };
}
