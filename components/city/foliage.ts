import * as T from "three";
import type { SceneKit } from "./scene-kit";

// Clusters of overlapping, folded leaves. One draw per crown, shared by street instances.
export function canopy(
  kit: SceneKit,
  r: number,
  count: number,
  light: string,
  dark: string,
) {
  const pos: number[] = [],
    rgb: number[] = [];
  let seed = 178;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lo = new T.Color(dark),
    hi = new T.Color(light);
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2,
      u = rand() * 2 - 1;
    const radius =
      r *
      (0.66 + 0.34 * rand()) *
      (1 + 0.105 * Math.sin(a * 5 + u * 2) + 0.055 * Math.cos(a * 9));
    const d = Math.sqrt(1 - u * u) * radius;
    const x = d * Math.cos(a),
      z = d * Math.sin(a),
      y = u * radius * 0.85;
    const b = a + rand() * 2 - 1,
      w = r * (0.048 + 0.092 * rand()),
      dx = Math.sin(b) * w,
      dz = -Math.cos(b) * w;
    const tint = lo
      .clone()
      .lerp(hi, Math.min(1, (u + 1) * 0.32 + rand() * 0.39));
    const base = [x + dz, y - 0.5 * w, z - dx],
      tip = [x - dz * 1.9, y + w * 1.2, z + dx * 1.9];
    pos.push(
      ...base,
      x + dx,
      y,
      z + dz,
      ...tip,
      ...base,
      ...tip,
      x - dx,
      y + 0.5 * w,
      z - dz,
    );
    for (const k of [0.53, 0.86, 1, 0.53, 1, 0.75])
      rgb.push(tint.r * k, tint.g * k, tint.b * k);
  }
  const g = kit.track(new T.BufferGeometry());
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.computeVertexNormals();
  const mesh = new T.Mesh(
    g,
    kit.track(
      new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }),
    ),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
