import * as THREE from "three";
import type { SceneKit } from "./scene-kit";

// Longitudinal sections of the coupe, with shoulders rolled into the flanks.
export function coachwork(parent: THREE.Group, kit: SceneKit, paint: string) {
  const section = (rows: number[][], material: THREE.Material) => {
    const points: number[] = [],
      indices: number[] = [];
    for (const [z, w, b, t] of rows) {
      const n = points.length / 3;
      for (const [x, y] of [
        [-0.91, 0],
        [-1, 0.34],
        [-0.99, 0.74],
        [-0.93, 0.92],
        [-0.72, 1],
        [0.72, 1],
        [0.93, 0.92],
        [0.99, 0.74],
        [1, 0.34],
        [0.91, 0],
      ])
        points.push(w * x, b + (t - b) * y, z);
      if (n)
        for (let i = 0; i < 10; i++) {
          const j = (i + 1) % 10;
          indices.push(n + i - 10, n + i, n + j - 10, n + j - 10, n + i, n + j);
        }
    }
    const end = points.length / 3 - 10;
    for (let i = 1; i < 9; i++)
      indices.push(0, i, i + 1, end, end + i + 1, end + i);
    const geo = kit.track(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
  };
  const enamel = kit.finish(paint, "metal");
  enamel.metalness = 0.32;
  section(
    [
      [-1.98, 0.89, 0.34, 0.71],
      [-1.86, 0.98, 0.29, 0.82],
      [-1.24, 1, 0.29, 0.87],
      [-0.48, 0.96, 0.3, 0.81],
      [0.6, 0.95, 0.3, 0.8],
      [1.26, 0.99, 0.29, 0.81],
      [1.88, 0.91, 0.31, 0.65],
      [2, 0.82, 0.36, 0.55],
    ],
    enamel,
  );
  section(
    [
      [-1.55, 0.81, 0.78, 0.82],
      [-0.89, 0.77, 0.77, 1.21],
      [-0.62, 0.76, 0.77, 1.29],
      [0.08, 0.73, 0.77, 1.27],
      [0.94, 0.86, 0.74, 0.8],
    ],
    kit.finish("#192934", "glass"),
  );
  section(
    [
      [-0.97, 0.71, 1.16, 1.19],
      [-0.68, 0.72, 1.25, 1.32],
      [0.07, 0.7, 1.24, 1.31],
      [0.23, 0.7, 1.16, 1.2],
    ],
    enamel,
  );
  for (const x of [-0.76, 0.76]) {
    kit.box(parent, [0.065, 0.58, 0.09], [x, 1, -0.44], paint).rotation.x =
      0.08;
    kit.box(parent, [0.078, 0.76, 0.08], [x, 1, -1.15], paint).rotation.x =
      0.94;
  }
}
