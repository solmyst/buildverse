import { boulevardPalms } from "@/lib/city-layout";
import * as THREE from "three";
import type { SceneKit } from "./scene-kit";

export function buildBoulevard(city: THREE.Group, kit: SceneKit) {
  const ink = "#202334",
    gold = "#ffb25c",
    neon = "#ff5457";
  for (const side of [-1, 1]) {
    for (const z of boulevardPalms) {
      plantPalm(city, kit, side * 3.35, z);
    }
    for (const z of [-28, -7.5, 7.5, 28]) {
      const length = Math.abs(z) > 10 ? 21 : 11;
      kit.box(city, [0.09, 0.012, length], [side * 2.88, 0.104, z], "#f3dfba");
      kit.box(city, [length, 0.012, 0.09], [z, 0.104, side * 2.88], "#f3dfba");
      kit.box(city, [0.12, 0.2, length], [side * 40.7, 0.19, z], ink);
      kit.box(
        city,
        [0.13, 0.05, length],
        [side * 40.7, 0.31, z],
        side > 0 ? neon : gold,
        true,
      );
    }
    for (const z of [-18, -12, 12, 18]) {
      for (let j = 0; j < 5; j++)
        kit.box(
          city,
          [0.35, 0.014, 1.35],
          [side * (0.45 + j * 0.53), 0.11, z],
          "#ede2cd",
        );
    }
  }
}

export function plantPalm(
  city: THREE.Group,
  kit: SceneKit,
  x: number,
  z: number,
) {
  const tree = new THREE.Group();
  tree.position.set(x, 0.1, z);
  if (Math.abs(x)<42 && Math.abs(z)<42) {
    tree.userData.palm=true;
    tree.userData.batch="live";
  }
  city.add(tree);
  const h = 5 + 0.9 * Math.sin(z * x);
  kit.cylinder(tree, 0.19, h, [0, h / 2, 0], "#694139", 8, 0.1);
  for (let i = 0; i < 14; i++) {
    const leaf = new THREE.Group();
    leaf.position.y = h;
    leaf.rotation.y = i * 2.4 + z;
    tree.add(leaf);
    // Tapered, drooping fronds with a folded spine.
    const points: number[] = [],
      faces: number[] = [];
    for (let j = 0; j <= 24; j++) {
      const t = j / 24,
        y = (1.7 + Math.sin(i * 4)) * t - 2.2 * t * t;
      const w = 0.24 * Math.sin(t * Math.PI) ** 0.65 * (j % 2 ? 1 : 0.48);
      points.push(-w, y - w * 0.55, t * 2, 0, y, t * 2, w, y - w * 0.55, t * 2);
      const n = j * 3;
      if (j)
        faces.push(
          n - 3,
          n,
          n - 2,
          n,
          n + 1,
          n - 2,
          n - 2,
          n + 1,
          n - 1,
          n + 1,
          n + 2,
          n - 1,
        );
    }
    const geo = kit.track(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    const mat = kit.material(i % 2 ? "#345933" : "#516e33");
    mat.side = THREE.DoubleSide;
    const frond = new THREE.Mesh(geo, mat);
    frond.castShadow = true;
    leaf.add(frond);
  }
}
