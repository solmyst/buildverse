import { planterStops } from "@/lib/city-layout";
import * as THREE from "three";
import type { SceneKit } from "./scene-kit";
import { createCharacter, heroLook } from "./characters";

// An open gateway frames the pedestrian lane without adding a collision volume.
export function createArrivalStreet(city: THREE.Group, kit: SceneKit) {
  const root = new THREE.Group(); city.add(root);
  for (const side of [-1, 1]) {
    const x = side * 2.5;
    kit.box(root, [0.22, 4.2, 0.22], [x, 2.2, -5], "#764e42");
    kit.box(root, [0.6, 0.25, 0.6], [x, 0.3, -5], "#b4ae94");
    for (const z of planterStops) {
      kit.box(root, [0.6, 0.4, 1], [side * 3.15, 0.35, z], "#a1ad96");
      for(let k=0;k<21;k++){
        const blade=kit.cylinder(root,.054,.63,[side*3.15+.19*Math.cos(k*2.4),.76,z+.37*Math.sin(k*2.4)],k%2?"#506e35":"#778d45",5,.002);
        blade.rotation.set(.64*Math.sin(k),0,.52*Math.cos(k));
      }
      kit.box(root, [0.05, 2.8, 0.05], [side * 3.15, 1.5, z], "#5c655a");
      kit.cylinder(root, 0.23, 0.46, [side * 3.15, 2.8, z], "#f4c586", 16).material = kit.material("#f4c586", true);
      kit.lamps.push({ x: side * 3.15, y: 2.8, z, radius: 3 });
      for (const y of [2.6, 3]) kit.cylinder(root, 0.25, 0.05, [side * 3.15, y, z], "#815544", 16);
    }
  }
  kit.box(root, [5.8, 0.22, 0.65], [0, 4.3, -5], "#764e42");
  kit.box(root, [6.4, 0.14, 0.9], [0, 4.5, -5], "#365f58");
  kit.label(root, "BUILDVERSE  /  PINK CITY", [0, 3.85, -5], "#f4d69b", 2.4);
  const guide = createCharacter(kit, { ...heroLook, top: "#345c63", backpack: undefined });
  guide.root.position.set(2.62, 0.12, 10.5); guide.root.rotation.y = -2.45; root.add(guide.root);

}
