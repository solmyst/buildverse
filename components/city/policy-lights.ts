import * as THREE from "three";
import { cityBuildings, floorHeight } from "@/lib/city-layout";
import type { SceneKit } from "./scene-kit";

// Sixty windows on the back of Experience HQ, one for each policy sold in a day.
export function createPolicyLights(root: THREE.Group, kit: SceneKit) {
  const { width, depth } = cityBuildings.find((item) => item.id === "experience")!;
  const wall = new THREE.Group();
  wall.userData.batch = "skip";
  wall.position.z = -depth * 0.415 - 0.04;
  wall.visible = false;
  root.add(wall);
  const spots: THREE.Vector3[] = [];
  for (const side of [-1, 1]) {
    // The ordinary glass lights itself at night, so a plain dark wall keeps the count honest.
    for (let floor = 0; floor < 4; floor++) kit.box(wall, [width * 0.32 + 0.02, 2.62, 0.03], [side * width * 0.32, 1.95 + floor * floorHeight, 0.02], "#10222c");
    for (let floor = 1; floor < 4; floor++) for (const y of [1.33, 2.6]) for (let i = -2; i <= 2; i++)
      spots.push(new THREE.Vector3(side * width * 0.32 + i * 0.41, y + floor * floorHeight, -0.02));
  }
  // The first lights are spread over the wall, and the rest fill in between them.
  spots.sort((a, b) => ((a.x * 12.9898 + a.y * 78.233) * 43.7 % 1 + 1) % 1 - ((b.x * 12.9898 + b.y * 78.233) * 43.7 % 1 + 1) % 1);
  const lit = kit.track(new THREE.MeshBasicMaterial({ color: "#ffce7a", toneMapped: false }));
  const panes = new THREE.InstancedMesh(kit.track(new THREE.BoxGeometry(0.31, 1, 0.03)), lit, spots.length);
  const pose = new THREE.Matrix4();
  spots.forEach((spot, i) => panes.setMatrixAt(i, pose.setPosition(spot)));
  panes.count = 0;
  wall.add(panes);
  return {
    show(count: number) {
      wall.visible = count > 0;
      panes.count = count;
    },
  };
}
