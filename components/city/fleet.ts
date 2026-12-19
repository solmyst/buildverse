import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
type Point = [number, number, number];
const white = "#f7f4eb",
  ink = "#10263a",
  glass = "#225169",
  copper = "#dc5529",
  metal = "#a4bbc2",
  rubber = "#151821";
function workshop() {
  const pieces = new Map<string, T.BufferGeometry[]>();
  function add(color: string, g: T.BufferGeometry) {
    const part = g.index ? g.toNonIndexed() : g;
    part.deleteAttribute("uv");
    if (!pieces.has(color)) pieces.set(color, []);
    pieces.get(color)!.push(part);
  }
  // Stations along the longitudinal axis: z, beam radius, lower and upper surface.
  function loft(color: string, rows: number[][], power = 1, rotate = 0) {
    const v: number[] = [],
      indices: number[] = [],
      n = 32;
    const curve = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), power);
    rows.forEach(([z, w, b, t], j) => {
      for (let i = 0; i < n; i++) {
        const a = (i * Math.PI * 2) / n;
        v.push(
          w * curve(Math.cos(a)),
          (b + t) / 2 + ((t - b) * curve(Math.sin(a))) / 2,
          z,
        );
        const k = j * n + i,
          l = j * n + ((i + 1) % n);
        if (j) indices.push(k - n, l - n, k, k, l - n, l);
      }
    });
    const end = (rows.length - 1) * n;
    for (let i = 1; i < n - 1; i++)
      indices.push(0, i + 1, i, end, end + i, end + i + 1);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    add(color, g.rotateY(rotate));
  }
  function rail(c: string, r: number, ...points: Point[]) {
    add(
      c,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        points.length * 3,
        r,
        8,
        false,
      ),
    );
  }
  function pad(c: string, p: Point, size: Point, r = 0.06, tilt = 0) {
    add(c, new RoundedBoxGeometry(...size, 2, r).rotateX(tilt).translate(...p));
  }
  function finish() {
    const group = new T.Group();
    pieces.forEach((parts, color) => {
      const mesh = new T.Mesh(
        mergeGeometries(parts),
        new T.MeshStandardMaterial({
          color,
          roughness: color === glass ? 0.12 : 0.38,
          metalness: color === metal ? 0.48 : 0.1,
          side: T.DoubleSide,
        }),
      );
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    });
    return group;
  }
  return { add, loft, rail, pad, finish };
}
export function aircraft() {
  const { loft, rail, add, finish } = workshop();
  loft(
    white,
    [
      [-3.4, 0.06, 0.16, 0.32],
      [-2.8, 0.15, 0.07, 0.44],
      [-1.5, 0.36, -0.21, 0.52],
      [-0.55, 0.54, -0.38, 0.55],
      [0.6, 0.56, -0.4, 0.49],
      [1.45, 0.46, -0.32, 0.31],
      [2.05, 0.39, -0.21, 0.26],
      [2.21, 0.2, -0.13, 0.17],
    ],
    0.84,
  );
  loft(
    glass,
    [
      [-1.42, 0.2, 0.36, 0.56],
      [-0.65, 0.46, 0.22, 0.88],
      [0.37, 0.51, 0.19, 0.89],
      [1.36, 0.36, 0.18, 0.37],
    ],
    0.7,
  );
  loft(white, [
    [-0.99, 0.28, 0.71, 0.75],
    [-0.64, 0.4, 0.8, 0.92],
    [0.33, 0.41, 0.81, 0.93],
    [0.52, 0.34, 0.77, 0.82],
  ]);
  loft(copper, [
    [2.18, 0.21, -0.16, 0.2],
    [2.41, 0.14, -0.11, 0.15],
    [2.54, 0.01, 0.01, 0.03],
  ]);
  loft(
    ink,
    [
      [-3.38, 0.025, 0.24, 1.65],
      [-3.16, 0.06, 0.24, 1.68],
      [-2.77, 0.09, 0.23, 1.16],
      [-2.25, 0.04, 0.23, 0.42],
    ],
    0.44,
  );
  for (const s of [-1, 1]) {
    // Sweep the chord aft and raise each wingtip.
    for (const [span, z, y, w, h] of [
      [4.25, 0, -0.18, 0.84, 0.104],
      [1.55, -2.87, 0.31, 0.44, 0.055],
    ]) {
      const g = new T.SphereGeometry(1, 36, 18);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const u = (pos.getX(i) + 1) * 0.5;
        pos.setXYZ(
          i,
          s * span * u,
          y + u * u * span * 0.066 + pos.getY(i) * h,
          z - u * 0.32 + pos.getZ(i) * w * (1.2 - u * 0.48),
        );
      }
      g.computeVertexNormals();
      add(white, g);
    }
    rail(
      ink,
      0.026,
      [s * 0.17, 0.32, -2.8],
      [s * 0.39, 0.1, -1.42],
      [s * 0.55, 0.04, -0.45],
      [s * 0.565, 0.015, 0.56],
      [s * 0.415, 0.08, 1.93],
    );
    rail(
      copper,
      0.042,
      [s * 0.17, 0.25, -2.8],
      [s * 0.39, 0.02, -1.42],
      [s * 0.55, -0.045, -0.45],
      [s * 0.55, -0.07, 0.56],
      [s * 0.4, 0, 1.93],
    );
    for (const z of [-0.59, 0.46])
      rail(
        white,
        0.039,
        [s * 0.5, 0.25, z],
        [s * 0.48, 0.66, z],
        [s * 0.32, 0.86, z],
      );
    rail(
      copper,
      0.032,
      [s * 3.75, 0.04, -0.59],
      [s * 4.2, 0.095, -0.34],
      [s * 4.24, 0.21, -0.24],
    );
    add(
      s > 0 ? "#ef3841" : "#12dbab",
      new T.SphereGeometry(0.061).translate(s * 4.21, 0.21, -0.24),
    );
    rail(
      ink,
      0.012,
      [s * 1, -0.087, -0.59],
      [s * 2, 0.02, -0.58],
      [s * 3, 0.06, -0.55],
    );
  }
  for (const [x, z] of [
    [-0.99, -0.47],
    [0.99, -0.47],
    [0, 1.53],
  ]) {
    rail(metal, 0.045, [x * 0.32, -0.22, z + 0.16], [x, -0.73, z]);
    add(
      rubber,
      new T.TorusGeometry(0.133, 0.054, 10, 24)
        .rotateY(Math.PI / 2)
        .translate(x, -0.77, z),
    );
    add(
      metal,
      new T.CylinderGeometry(0.086, 0.086, 0.12, 18)
        .rotateZ(Math.PI / 2)
        .translate(x, -0.77, z),
    );
    add(
      ink,
      new T.SphereGeometry(1, 20, 12)
        .scale(0.124, 0.118, 0.32)
        .translate(x, -0.685, z - 0.04),
    );
  }
  const plane = finish(),
    propeller = new T.Group();
  for (let i = 0; i < 3; i++) {
    const blade = new T.Mesh(
      new T.SphereGeometry(1, 12, 10)
        .scale(0.07, 0.47, 0.026)
        .translate(0, 0.54, 0),
      new T.MeshStandardMaterial({ color: rubber }),
    );
    blade.rotation.z = (i * Math.PI * 2) / 3;
    propeller.add(blade);
  }
  propeller.position.z = 2.23;
  plane.add(propeller);
  return { plane, propeller };
}
export function launch() {
  const { loft, rail, pad, finish } = workshop();
  const lines = [
    [-3.2, 0.81, 0.43],
    [-2.8, 1, 0.51],
    [-1, 1.13, 0.57],
    [0.8, 1.1, 0.62],
    [1.9, 0.92, 0.7],
    [2.75, 0.54, 0.81],
    [3.48, 0.025, 0.92],
  ];
  loft(
    ink,
    lines.map(([z, w, y]) => [z, w, z > 3 ? 0.41 : z > 2 ? -0.27 : -0.62, y]),
    0.53,
  );
  loft(
    metal,
    lines.map(([z, w, y]) => [z, w + 0.014, y - 0.13, y + 0.025]),
    0.4,
  );
  loft(
    "#a5532c",
    lines.map(([z, w, y]) => [z, w, y - 0.06, y + 0.055]),
    0.43,
  );
  for (let i = -9; i <= 9; i++) {
    const x = i * 0.095;
    rail(
      "#f7bb7a",
      0.006,
      [x, 0.59, -2.6],
      [x, 0.64, 0.1],
      [x, 0.69, 1.1],
      [x, 0.76, 1.86],
      [x * 0.55, 0.87, 2.73],
      [x * 0.02, 0.98, 3.4],
    );
  }
  pad(ink, [0, 0.64, -0.51], [1.89, 0.16, 2.9]);
  for (const s of [-1, 1]) {
    rail(
      metal,
      0.028,
      ...lines.map(([z, w, y]) => [s * w * 0.94, y + 0.065, z] as Point),
    );
    rail(
      metal,
      0.033,
      [s * 0.88, 0.7, -2.45],
      [s * 0.87, 0.82, -2.25],
      [s * 0.87, 0.83, -1.86],
      [s * 0.88, 0.7, -1.69],
    );
    for (const z of [-1.51, 0.02]) {
      pad(white, [s * 0.44, 0.78, z], [0.8, 0.21, 0.68], 0.09);
      pad(white, [s * 0.44, 1, z - 0.31], [0.8, 0.56, 0.19], 0.09, -0.21);
    }
    for (let i = 0; i < 4; i++)
      pad(white, [s * (0.1 + 0.21 * i), 0.695, -2.47], [0.203, 0.17, 0.94]);
    pad(metal, [s * 0.54, 0.39, -3.19], [0.34, 0.11, 0.08]);
  }
  loft(
    glass,
    [
      [0.48, 0.97, 0.66, 0.7],
      [0.7, 0.97, 0.66, 1.19],
      [1, 0.87, 0.67, 1.31],
      [1.34, 0.53, 0.7, 0.78],
    ],
    0.5,
  );
  rail(
    metal,
    0.026,
    [-0.97, 0.78, 0.45],
    [-0.92, 1.18, 0.74],
    [0, 1.33, 1],
    [0.92, 1.18, 0.74],
    [0.97, 0.78, 0.45],
  );
  pad(white, [0, 0.27, -3.34], [1.72, 0.11, 0.49]);
  return finish();
}
