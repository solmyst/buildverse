import { canopy } from "./foliage";
import * as THREE from "three";
import type { SceneKit } from "./scene-kit";

export function buildGardens(parent: THREE.Group, kit: SceneKit) {
  const garden = new THREE.Group();
  parent.add(garden);
  for (const [x, z, size] of [
    [29, 27, 1.3],
    [19, 28, 1],
    [-29, -27, 1],
    [-29, 17, 1.2],
    [3, 28, 1.1],
  ] as const) {
    // Each tree stays its own object, so the follow camera can look past it.
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.userData.seeThrough = true;
    tree.userData.batch = "live";
    garden.add(tree);
    kit.cylinder(tree, 0.11, 1.8, [0, 1.1, 0], "#897365", 16);
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 0.4;
      const crown = canopy(kit, size * 0.78, 310, "#ffdfde", "#b0516d");
      crown.position.set(
        Math.cos(angle) * size * 0.55,
        2.4 + (i % 2) * 0.4,
        Math.sin(angle) * size * 0.55,
      );
      tree.add(crown);
      crown.scale.y = 0.75;
    }
  }
  // A small bamboo grove frames the eastern arrival path.
  for (let i = 0; i < 12; i++) {
    const x = 29 + (i % 3) * 0.45,
      z = -27 + Math.floor(i / 3) * 0.5;
    const h = 2.4 + (i % 4) * 0.35;
    kit.cylinder(garden, 0.045, h, [x, h / 2, z], "#68866b", 8);
    const leaves = canopy(kit, 0.36, 92, "#9fae51", "#28503b");
    leaves.position.set(x, h * 0.8, z);
    garden.add(leaves);
    leaves.scale.set(1.3, 0.35, 0.8);
  }
}
