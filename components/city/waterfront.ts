import * as THREE from "three";
import { islandEdge } from "@/lib/city-layout";
import type { SceneKit } from "./scene-kit";

// A continuous sloping beach. The inner loop follows the square promenade,
// the outer loops form small coves and disappear below the wave troughs.
export function buildWaterfront(scene: THREE.Scene, kit: SceneKit) {
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const segments = 384;
  for (let i = 0; i <= segments; i++) {
    const a = (2 * Math.PI * i) / segments;
    const x = Math.cos(a),
      z = Math.sin(a);
    const edge = islandEdge / Math.max(Math.abs(x), Math.abs(z));
    // ocean.ts repeats this curve in its shader to lay foam along the waterline.
    const width =
      5 +
      1.4 * Math.sin(7 * a) +
      0.9 * Math.cos(13 * a) +
      0.45 * Math.sin(23 * a);
    for (const [offset, y, tint] of [
      [0, 0.079, "#ebd8ad"],
      [width * 0.62, 0.015, "#f5deac"],
      [width * 0.81, -0.24, "#d3b182"],
      [width, -0.68, "#c9ab83"],
      [width + 3, -1.6, "#92cbb4"],
    ] as const) {
      positions.push(x * (edge + offset), y, z * (edge + offset));
      colors.push(...new THREE.Color(tint).toArray());
    }
    if (i)
      for (let j = 0; j < 4; j++) {
        const k = (i - 1) * 5 + j;
        indices.push(k, k + 5, k + 1, k + 1, k + 5, k + 6);
      }
  }
  const geometry = kit.track(new THREE.BufferGeometry());
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const beach = new THREE.Mesh(
    geometry,
    kit.track(new THREE.MeshStandardMaterial({ vertexColors: true })),
  );
  beach.receiveShadow = true;
  beach.userData.xray = "hide";
  scene.add(beach);
}
