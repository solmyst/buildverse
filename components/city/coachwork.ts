import * as T from "three";
import type { SceneKit } from "./scene-kit";

type Point = [number, number, number];
type Style = "sport" | "sedan" | "hatch";
export function coachwork(
  parent: T.Group,
  kit: SceneKit,
  color: string,
  style: Style,
) {
  const sport = style === "sport",
    hatch = style === "hatch";
  const paint = kit.track(
    new T.MeshStandardMaterial({ color, metalness: 0.46, roughness: 0.23 }),
  );
  const glass = kit.finish("#172736", "glass"),
    black = kit.finish("#141822", "glass"),
    silver = kit.finish("#d0d7de", "metal");
  const brake = kit.track(
    new T.MeshStandardMaterial({
      color: "#aa0015",
      emissive: "#ff0016",
      emissiveIntensity: 0.55,
    }),
  );
  const white = kit.material("#ecffff", true);
  function mesh(
    g: T.BufferGeometry,
    m: T.Material,
    at: Point = [0, 0, 0],
    group = parent,
  ) {
    const o = new T.Mesh(kit.track(g), m);
    o.position.set(...at);
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }
  function oval(at: Point, size: Point, m: T.Material) {
    const o = mesh(
      new T.SphereGeometry(1, sport ? 24 : 12, sport ? 14 : 7),
      m,
      at,
    );
    o.scale.set(...size);
    return o;
  }
  function trim(points: Point[], r: number, m: T.Material) {
    return mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        sport ? 24 : 10,
        r,
        sport ? 8 : 5,
      ),
      m,
    );
  }
  // Sample a smooth longitudinal profile, then wrap each cross section in continuous panels.
  function loft(
    rows: Point[],
    count: number,
    section: (p: T.Vector3) => number[][],
    mat: T.Material,
  ) {
    const curve = new T.CatmullRomCurve3(
      rows.map((p) => new T.Vector3(...p)),
      false,
      "catmullrom",
      0.41,
    );
    const vertices: number[] = [],
      idx: number[] = [];
    let n = 0;
    for (const p of curve.getPoints(count)) {
      const ring = section(p);
      n = ring.length;
      const base = vertices.length / 3;
      for (const [x, y] of ring) vertices.push(x, y, p.x);
      if (base)
        for (let j = 0; j < n; j++) {
          const a = base + j,
            b = base + ((j + 1) % n);
          idx.push(a - n, a, b - n, b - n, a, b);
        }
    }
    const end = vertices.length / 3 - n;
    for (let j = 1; j < n - 1; j++)
      idx.push(0, j, j + 1, end, end + j + 1, end + j);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    mesh(g, mat);
  }
  const wheelZ = sport ? 1.21 : 1.32;
  loft(
    [
      [-2.22, 0.76, 0.8],
      [-2.14, 0.91, 0.89],
      [-1.87, 0.982, 0.93],
      [-1.23, 1, 0.95],
      [-0.38, 0.924, 0.885],
      [0.54, 0.92, 0.86],
      [1.26, 0.956, 0.826],
      [1.79, 0.92, sport ? 0.7 : 0.805],
      [2.12, 0.826, sport ? 0.6 : 0.74],
      [2.22, 0.66, sport ? 0.526 : 0.65],
    ],
    sport ? 100 : 46,
    ({ x: z, y: w, z: h }) => {
      const arch = Math.abs(Math.abs(z) - wheelZ);
      const bottom =
        arch < 0.414
          ? 0.37 + Math.sqrt(0.414 ** 2 - arch ** 2)
          : 0.185 + 0.08 * Math.pow(Math.abs(z) / 2.22, 5);
      const crown =
        (sport && z > 1.38 ? h + 0.082 * Math.exp(-16 * (z - 1.7) ** 2) : h) +
        (sport ? 0.132 : 0.062) * Math.exp(-4 * arch * arch);
      const side = [
        [0.935 * w, bottom],
        [0.989 * w, bottom + 0.04],
        [w, bottom + (crown - bottom) * 0.56],
        [0.986 * w, crown - 0.067],
        [0.95 * w, crown - 0.018],
        [0.878 * w, crown],
        [0.79 * w, crown - 0.012],
        [0.65 * w, h + 0.016],
        [0.38 * w, h + 0.012],
      ];
      return [
        ...side.map(([x, y]) => [-x, y]),
        [0, h + 0.025],
        ...side.reverse(),
        [0.52 * w, 0.16],
        [-0.52 * w, 0.16],
      ];
    },
    paint,
  );
  const roof = sport ? 1.356 : hatch ? 1.58 : 1.46;
  const back = sport ? -1.8 : hatch ? -1.91 : -1.65,
    lip = hatch ? -1.4 : sport ? -0.68 : -0.85;
  const cabin: Point[] = [
    [back, 0.8, 0.944],
    [lip - 0.28, 0.748, roof - 0.1],
    [lip, 0.715, roof - 0.027],
    [-0.35, 0.703, roof],
    [0.13, 0.7, roof - 0.024],
    [0.34, 0.723, roof - 0.099],
    [1.03, 0.815, 0.864],
  ];
  loft(
    cabin,
    sport ? 52 : 26,
    ({ x: z, y: w, z: h }) => {
      const sill = 0.818 - 0.022 * z;
      const side = [
        [0.868, sill],
        [0.836, sill + (h - sill) * 0.32],
        [w + 0.036, h - 0.08],
        [w, h - 0.046],
        [w - 0.071, h - 0.022],
        [w * 0.52, h - 0.005],
      ];
      return [...side.map(([x, y]) => [-x, y]), [0, h], ...side.reverse()];
    },
    glass,
  );
  loft(
    cabin.slice(2, 6),
    18,
    ({ y: w, z: h }) => [
      [-w, h - 0.046],
      [-w + 0.07, h + 0.001],
      [-w * 0.5, h + 0.017],
      [0, h + 0.025],
      [w * 0.5, h + 0.017],
      [w - 0.07, h + 0.001],
      [w, h - 0.046],
      [0, h - 0.075],
    ],
    paint,
  );
  for (const s of [-1, 1]) {
    trim(
      [
        [s * 0.813, 0.873, back],
        [s * 0.77, roof - 0.15, lip - 0.28],
        [s * 0.702, roof - 0.047, lip],
        [s * 0.689, roof - 0.03, -0.3],
        [s * 0.71, roof - 0.056, 0.155],
        [s * 0.748, roof - 0.146, 0.34],
        [s * 0.84, 0.862, 1.04],
      ],
      0.034,
      paint,
    );
    trim(
      [
        [s * 0.839, 0.865, back + 0.12],
        [s * 0.83, 0.89, -0.44],
        [s * 0.838, 0.87, 0.88],
      ],
      0.021,
      black,
    );
    trim(
      [
        [s * 0.845, 0.88, -0.495],
        [s * 0.776, (roof + 0.82) / 2, -0.54],
        [s * 0.699, roof - 0.04, -0.56],
      ],
      0.036,
      black,
    );
    oval([s * 0.931, 0.765, -0.45], [0.018, 0.018, 0.099], silver);
    oval([s * 0.968, 0.977, 0.595], [0.134, 0.073, 0.1], paint);
    oval([s * 0.968, 0.977, 0.55], [0.115, 0.058, 0.07], black);
    trim(
      [
        [s * 0.84, 0.88, 0.57],
        [s * 0.9, 0.964, 0.598],
        [s * 0.98, 0.98, 0.586],
      ],
      0.026,
      black,
    );
    if (sport) {
      trim(
        [
          [s * 0.89, 0.232, -0.8],
          [s * 0.909, 0.203, -0.37],
          [s * 0.903, 0.206, 0.46],
          [s * 0.904, 0.238, 0.79],
        ],
        0.035,
        black,
      );
      trim(
        [
          [s * 0.943, 0.85, -0.62],
          [s * 0.946, 0.62, -0.617],
          [s * 0.921, 0.36, -0.584],
          [s * 0.9, 0.248, -0.494],
          [s * 0.895, 0.226, 0.498],
          [s * 0.929, 0.334, 0.59],
          [s * 0.93, 0.721, 0.616],
        ],
        0.006,
        black,
      );
      oval([s * 0.6, 0.392, -2.178], [0.244, 0.015, 0.067], brake);
      const lamp = new T.Group();
      parent.add(lamp);
      lamp.position.set(s * 0.718, 0.664, 1.824);
      lamp.rotation.x = -0.69;
      lamp.rotation.y = s * 0.18;
      mesh(
        new T.SphereGeometry(0.183, 28, 14),
        paint,
        [0, 0, -0.064],
        lamp,
      ).scale.set(1.045, 1.075, 1.16);
      mesh(
        new T.SphereGeometry(0.172, 32, 12),
        black,
        [0, 0, 0.085],
        lamp,
      ).scale.set(1, 1.09, 0.56);
      mesh(
        new T.TorusGeometry(0.147, 0.012, 8, 36),
        white,
        [0, 0, 0.14],
        lamp,
      ).scale.y = 1.08;
      for (const x of [-0.056, 0.056])
        for (const y of [-0.052, 0.052])
          mesh(new T.SphereGeometry(0.018, 10, 6), white, [x, y, 0.173], lamp);
      trim(
        [
          [s * 0.455, 0.897, 0.974],
          [s * 0.5, 0.811, 1.451],
          [s * 0.491, 0.665, 1.95],
          [s * 0.418, 0.607, 2.08],
        ],
        0.005,
        black,
      );
      oval([s * 0.686, 0.387, 2.163], [0.18, 0.113, 0.07], black);
      oval([s * 0.685, 0.447, 2.223], [0.129, 0.009, 0.012], white);
      for (const r of [0.102, 0.079])
        mesh(
          new T.CylinderGeometry(r, r, r > 0.09 ? 0.18 : 0.196, 32),
          r > 0.09 ? silver : black,
          [s * 0.639, 0.293, -2.17],
        ).rotation.x = Math.PI / 2;
    } else {
      oval([s * 0.667, 0.391, 2.179], [0.131, 0.103, 0.061], black);
      oval([s * 0.651, 0.41, 2.234], [0.084, 0.014, 0.019], white);
      trim(
        [
          [s * 0.27, 0.61, 2.192],
          [s * 0.626, 0.628, 2.196],
          [s * 0.789, 0.67, 2.113],
        ],
        0.086,
        black,
      );
      trim(
        [
          [s * 0.284, 0.623, 2.274],
          [s * 0.65, 0.65, 2.27],
          [s * 0.851, 0.7, 2.069],
        ],
        0.026,
        white,
      );
      trim(
        [
          [s * 0.37, 0.714, -2.232],
          [s * 0.737, 0.724, -2.225],
          [s * 0.917, 0.753, -2.09],
        ],
        0.052,
        brake,
      );
    }
  }
  if (!sport) {
    trim(
      [
        [-0.485, 0.59, 2.219],
        [0, 0.478, 2.248],
        [0.485, 0.59, 2.219],
      ],
      0.021,
      silver,
    );
    mesh(new T.BoxGeometry(0.432, 0.132, 0.032), silver, [0, 0.477, -2.231]);
  }
  oval([0, 0.39, 2.21], [0.515, sport ? 0.102 : 0.142, 0.054], black);
  oval([0, 0.239, 2.11], [0.85, 0.028, 0.187], black);
  oval([0, 0.285, -2.144], [0.837, 0.113, 0.134], black);
  if (sport) {
    for (const [r, m] of [
      [0.064, black],
      [0.024, brake],
    ] as const)
      trim(
        [
          [-0.929, 0.733, -2.048],
          [-0.762, 0.732, -2.182],
          [0, 0.731, -2.225],
          [0.762, 0.732, -2.182],
          [0.929, 0.733, -2.048],
        ],
        r,
        m,
      ).position.z = m === brake ? -0.052 : 0;
    for (let i = -11; i <= 11; i++)
      trim(
        [
          [i * 0.046, 0.893, -2.094],
          [i * 0.046, 0.944, -1.898],
          [i * 0.046, 0.966, -1.784],
        ],
        0.013,
        black,
      );
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 124;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#11151e";
    ctx.fillRect(0, 0, 512, 124);
    ctx.fillStyle = "#faf0dc";
    ctx.font = "bold 88px monospace";
    ctx.textAlign = "center";
    ctx.fillText("SOLMYST", 256, 93);
    const map = kit.track(new T.CanvasTexture(canvas));
    map.colorSpace = T.SRGBColorSpace;
    mesh(
      new T.PlaneGeometry(0.53, 0.129),
      kit.track(new T.MeshBasicMaterial({ map })),
      [0, 0.472, -2.235],
    ).rotation.y = Math.PI;
  }
  const wheels = [-1, 1].flatMap((s) =>
    [-wheelZ, wheelZ].map((z) => {
      const pivot = new T.Group(),
        spin = new T.Group();
      parent.add(pivot);
      pivot.add(spin);
      pivot.position.set(s * 0.849, 0.38, z);
      const n = sport ? 40 : 20;
      mesh(
        new T.CylinderGeometry(0.38, 0.38, 0.263, n),
        kit.material("#13151a"),
        [0, 0, 0],
        spin,
      ).rotation.z = Math.PI / 2;
      mesh(
        new T.CylinderGeometry(0.278, 0.278, 0.27, n),
        black,
        [0, 0, 0],
        spin,
      ).rotation.z = Math.PI / 2;
      mesh(
        new T.TorusGeometry(0.269, 0.016, 6, n),
        silver,
        [s * 0.139, 0, 0],
        spin,
      ).rotation.y = Math.PI / 2;
      if (sport) {
        mesh(
          new T.TorusGeometry(0.196, 0.022, 6, n),
          kit.finish("#514f51", "metal"),
          [s * 0.123, 0, 0],
          spin,
        ).rotation.y = Math.PI / 2;
        mesh(
          new T.BoxGeometry(0.025, 0.158, 0.072),
          kit.material("#ed3614"),
          [s * 0.14, 0, -0.184],
          pivot,
        );
      }
      for (let i = 0; i < (sport ? 10 : 5); i++) {
        const a = (i * Math.PI) / (sport ? 5 : 2.5);
        const spoke = mesh(
          new T.BoxGeometry(0.024, sport ? 0.024 : 0.063, 0.249),
          silver,
          [s * 0.144, -0.128 * Math.sin(a), 0.128 * Math.cos(a)],
          spin,
        );
        spoke.rotation.x = a + (sport && i % 2 ? -0.14 : 0.14);
      }
      mesh(
        new T.CylinderGeometry(0.059, 0.059, 0.035, 14),
        silver,
        [s * 0.156, 0, 0],
        spin,
      ).rotation.z = Math.PI / 2;
      return { pivot, spin, front: z > 0 };
    }),
  );
  return { wheels, brake, paint };
}
