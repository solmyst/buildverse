import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { bindSuit } from "./rig";
import * as THREE from "three";
import type { SceneKit } from "./scene-kit";
// Friendly low-poly people: simple shapes, natural proportions, a hint of a face.
export type Look = {
  skin: string;
  hair: string;
  top: string;
  accent: string;
  bottom: string;
  shoes: string;
  hairStyle: "short" | "long" | "bun" | "cap" | "curly";
  backpack?: string;
};
// The player wears the dark tee from the movement reference.
export const heroLook: Look = {
  skin: "#b98563",
  hair: "#1b1618",
  top: "#1f1d21",
  accent: "#eadfc4",
  bottom: "#2c2e38",
  shoes: "#f1eee6",
  hairStyle: "curly",
};
const skins = ["#e2b894", "#c99572", "#b98563", "#96653f", "#74482d"];
const hairs = ["#1b1618", "#3a2a20", "#5e4630", "#b79a6c", "#8e4a33"];
const tops = ["#b8a99a", "#8f9fa6", "#9aa889", "#b4a0aa", "#c7bfae", "#7d8aa0"];
const bottoms = ["#3f4656", "#5a5650", "#6c7468", "#2e3440"];
const styles: Look["hairStyle"][] = ["short", "long", "bun", "cap"];
// Deterministic so the same crowd greets every visitor.
export function crowdLook(seed: number): Look {
  const pick = <T>(list: T[], salt: number) =>
    list[(seed * 7 + salt * 13 + ((seed * salt) % 5)) % list.length];
  return {
    skin: pick(skins, 1),
    hair: pick(hairs, 2),
    top: pick(tops, 3),
    accent: pick(tops, 5),
    bottom: pick(bottoms, 4),
    shoes: pick(["#eef2ea", "#2a2a2a", "#8a6f5a"], 6),
    hairStyle: pick(styles, 7),
    backpack: seed % 3 === 0 ? pick(tops, 8) : undefined,
  };
}
export function createCharacter(kit: SceneKit, look: Look) {
  if (look === heroLook) return createPlayer(kit, look);
  const root = new THREE.Group();
  // Every joint animates, so the body stays out of static batching.
  root.userData.batch = "skip";
  root.scale.setScalar(0.84);
  const pivot = (parent: THREE.Object3D, x: number, y: number, z = 0) => {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  };
  // Limb: tapered cylinder hanging from its joint with a rounded end (hand or knee cap).
  const limb = (
    parent: THREE.Object3D,
    top: number,
    bottom: number,
    length: number,
    color: string,
    end = color,
  ) => {
    kit.cylinder(parent, bottom, length, [0, -length / 2, 0], color, 12, top);
    kit.sphere(parent, bottom * 1.05, [0, -length, 0], end);
  };
  function form(
    parent: THREE.Object3D,
    color: string,
    depth: number,
    profile: number[][],
  ) {
    const mesh = new THREE.Mesh(
      kit.track(
        new THREE.LatheGeometry(
          profile.map(([y, r]) => new THREE.Vector2(r, y)),
          16,
        ),
      ),
      kit.material(color),
    );
    mesh.scale.z = depth;
    parent.add(mesh);
    return mesh;
  }
  const body = pivot(root, 0, 0.93);
  const legs = [-0.095, 0.095].map((x) => {
    const hip = pivot(body, x, 0);
    limb(hip, 0.1, 0.075, 0.45, look.bottom);
    const knee = pivot(hip, 0, -0.45);
    limb(knee, 0.075, 0.06, 0.4, look.bottom);
    kit
      .sphere(knee, 0.078, [0, -0.419, 0.063], look.shoes)
      .scale.set(0.93, 0.76, 1.89);
    kit
      .sphere(knee, 0.075, [0, -0.461, 0.062], "#ddd5c7")
      .scale.set(0.98, 0.235, 1.99);
    return { hip, knee };
  });
  const torso = pivot(body, 0, 0);
  form(torso, look.bottom, 0.76, [
    [-0.079, 0.13],
    [0, 0.185],
    [0.126, 0.163],
  ]);
  form(torso, look.top, 0.647, [
    [0.025, 0.203],
    [0.05, 0.214],
    [0.12, 0.204],
    [0.25, 0.188],
    [0.442, 0.229],
    [0.54, 0.241],
    [0.588, 0.22],
    [0.635, 0.113],
    [0.65, 0.065],
  ]);
  form(torso, look.accent, 0.79, [
    [0.627, 0.118],
    [0.652, 0.088],
    [0.66, 0.063],
  ]);
  if (look.backpack) {
    kit
      .sphere(torso, 0.205, [0, 0.334, -0.169], look.backpack)
      .scale.set(0.833, 1.2, 0.57);
    for (const side of [-1, 1])
      kit.box(
        torso,
        [0.046, 0.412, 0.036],
        [side * 0.128, 0.413, 0.104],
        "#30303a",
      ).rotation.z = -side * 0.12;
  } else {
    for (const y of [0.36, 0.408])
      kit.box(torso, [0.116, 0.019, 0.016], [0.082, y, 0.135], look.accent);
  }
  const arms = [-1, 1].map((side) => {
    const shoulder = pivot(torso, side * 0.221, 0.54);
    shoulder.rotation.z = side * 0.08;
    kit.sphere(shoulder, 0.075, [0, 0, 0], look.top);
    limb(shoulder, 0.068, 0.05, 0.3, look.skin);
    form(shoulder, look.top, 1, [
      [-0.19, 0.078],
      [-0.166, 0.082],
      [0.018, 0.084],
      [0.061, 0.051],
    ]);

    const elbow = pivot(shoulder, 0, -0.3);
    limb(elbow, 0.058, 0.045, 0.27, look.skin, look.skin);
    return { shoulder, elbow };
  });
  const head = pivot(torso, 0, 0.66);
  kit.cylinder(head, 0.06, 0.07, [0, 0.06, 0], look.skin, 10);
  form(head, look.skin, 1.08, [
    [0.052, 0.041],
    [0.085, 0.078],
    [0.146, 0.102],
    [0.188, 0.114],
    [0.254, 0.118],
    [0.31, 0.089],
    [0.35, 0.002],
  ]);
  for (const side of [-1, 1]) {
    kit
      .sphere(head, 0.026, [side * 0.111, 0.166, 0], look.skin)
      .scale.set(0.735, 1.43, 0.74);
    kit
      .sphere(head, 0.011, [side * 0.045, 0.196, 0.114], "#271e20")
      .scale.set(1.42, 0.78, 0.62);
    kit
      .sphere(head, 0.014, [side * 0.046, 0.218, 0.112], look.hair)
      .scale.set(1.82, 0.35, 0.57);
  }
  kit
    .sphere(head, 0.018, [0, 0.166, 0.117], look.skin)
    .scale.set(0.84, 1.56, 1.1);
  kit
    .sphere(head, 0.014, [0, 0.127, 0.106], "#8c5649")
    .scale.set(1.98, 0.39, 0.484);
  const hairBall = (r: number, x: number, y: number, z: number) =>
    kit.sphere(head, r * 0.893, [x, y + 0.021, z - 0.013], look.hair);
  if (look.hairStyle === "curly") {
    // Dark curls swept up and back.
    for (const [r, x, y, z] of [
      [0.09, 0, 0.36, 0.02],
      [0.08, -0.08, 0.33, 0],
      [0.08, 0.08, 0.33, 0],
      [0.085, 0, 0.31, -0.08],
      [0.075, -0.1, 0.27, -0.05],
      [0.075, 0.1, 0.27, -0.05],
      [0.07, 0, 0.4, -0.03],
      [0.065, -0.05, 0.37, 0.07],
      [0.065, 0.05, 0.37, 0.07],
    ])
      hairBall(r, x, y, z);
  } else {
    const cap = hairBall(0.15, 0, 0.263, -0.015);
    cap.scale.set(1, 0.72, 1.04);
    if (look.hairStyle === "long")
      hairBall(0.13, 0, 0.14, -0.08).scale.set(1.05, 1.5, 0.7);
    if (look.hairStyle === "bun") hairBall(0.07, 0, 0.4, -0.06);
    for (let i = 0; i < 5; i++)
      hairBall(
        0.047,
        (i - 2) * 0.041,
        0.262 + 0.015 * Math.sin(i),
        0.084 - Math.abs(i - 2) * 0.014,
      );
    if (look.hairStyle === "cap")
      kit.sphere(head, 0.148, [0, 0.306, 0], look.accent).scale.y = 0.62;
  }
  if (look.hairStyle === "cap")
    kit
      .sphere(head, 0.124, [0, 0.276, 0.106], look.accent)
      .scale.set(1, 0.088, 0.776);
  // Bake clothing and face detail per joint, keeping the articulated skeleton mobile.
  const cloth = kit.track(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 }),
  );
  const joints: THREE.Group[] = [];
  root.traverse((o) => {
    if (o instanceof THREE.Group) joints.push(o);
  });
  for (const joint of joints) {
    const pieces: THREE.BufferGeometry[] = [];
    for (const part of [...joint.children]) {
      if (!(part instanceof THREE.Mesh)) continue;
      const base =
        part.geometry.type === "SphereGeometry"
          ? new THREE.SphereGeometry(part.geometry.parameters.radius, 12, 8)
          : part.geometry;
      const g = kit.indexedCopy(base);
      if (base !== part.geometry) base.dispose();
      part.updateMatrix();
      g.applyMatrix4(part.matrix);
      const attr = new THREE.Float32BufferAttribute(
        new Float32Array(g.attributes.position.count * 3),
        3,
      );
      for (let i = 0; i < attr.count; i++)
        attr.setXYZ(
          i,
          part.material.color.r,
          part.material.color.g,
          part.material.color.b,
        );
      g.setAttribute("color", attr);
      pieces.push(g);
      joint.remove(part);
    }
    if (pieces.length) {
      const combined = new THREE.Mesh(
        kit.track(mergeGeometries(pieces)),
        cloth,
      );
      combined.castShadow = combined.receiveShadow = true;
      combined.matrixAutoUpdate = false; // The parent joint carries the animation.
      joint.add(combined);
      pieces.forEach((g) => g.dispose());
    }
  }
  let phase = 0,
    landing = 0,
    wasAirborne = false;
  return {
    root,
    legs,
    head,
    // speed: 0 idle, 1 walk, ~1.8 sprint. airborne overrides the gait with a tuck.
    animate(
      delta: number,
      speed: number,
      airborne = false,
      time = 0,
      vertical = 0,
    ) {
      if (wasAirborne && !airborne) landing = 0.14;
      wasAirborne = airborne;
      landing *= Math.exp(-delta * 13);
      if (!airborne) phase += delta * (3.2 + speed * 3.8);
      const idle = 1 - Math.min(1, speed);
      const breath = Math.sin(time * 2.45) * idle;
      torso.scale.y = 1 + 0.009 * breath;
      head.rotation.x = breath * 0.017 - speed * 0.064;
      body.rotation.y = -Math.sin(phase) * speed * 0.085;
      body.position.x = 0.027 * Math.cos(phase) * Math.min(speed, 1);
      const tuck = THREE.MathUtils.clamp(0.68 + vertical * 0.055, 0.25, 1);
      const amount = Math.min(speed, 1.6) * 0.43;
      const swing = Math.sin(phase) * amount;
      legs.forEach(({ hip, knee }, i) => {
        const s = i ? -swing : swing;
        hip.rotation.x = airborne ? -tuck + i * 0.32 : s - landing * 3;
        knee.rotation.x = airborne
          ? tuck * 1.4
          : landing * 6 +
            Math.max(0, -Math.cos(phase + i * Math.PI)) * amount * 1.35;
      });
      arms.forEach(({ shoulder, elbow }, i) => {
        shoulder.rotation.x = airborne ? -1.2 + i * 0.7 : i ? swing : -swing;
        shoulder.rotation.z = airborne ? (i ? -0.5 : 0.5) : i ? 0.11 : -0.11;
        elbow.rotation.x = airborne ? 0 : -0.25 - amount * 0.7;
      });
      torso.rotation.x = Math.min(speed, 1.8) * 0.09;
      torso.rotation.y = swing * 0.23;
      torso.rotation.z = Math.cos(phase) * amount * 0.055;
      body.position.y =
        0.928 -
        landing +
        Math.abs(Math.sin(phase)) * 0.031 * Math.min(speed, 1.6) +
        (speed ? 0 : breath * 0.008);
      head.rotation.y = speed ? -swing * 0.2 : Math.sin(time * 0.6) * 0.25;
    },
  };
}
export type Character = ReturnType<typeof createCharacter>;

function createPlayer(kit: SceneKit, look: Look) {
  const root = new THREE.Group();
  // Every joint animates, so the body stays out of static batching.
  root.userData.batch = "skip";
  root.scale.setScalar(0.88);
  const pivot = (parent: THREE.Object3D, x: number, y: number, z = 0) => {
    const group = new THREE.Bone();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  };
  // Profiles run from the bottom of a garment up to its seam.
  function garment(
    parent: THREE.Object3D,
    color: string,
    profile: number[][],
    depth = 1,
  ) {
    const geometry = kit.track(
      new THREE.LatheGeometry(
        profile.map(([y, r]) => new THREE.Vector2(r, y)),
        20,
      ),
    );
    const mesh = new THREE.Mesh(geometry, kit.material(color));
    mesh.scale.z = depth;
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const body = pivot(root, 0, 0.95);
  const legs = [-0.111, 0.111].map((x) => {
    const hip = pivot(body, x, 0);
    garment(
      hip,
      look.bottom,
      [
        [-0.49, 0.01],
        [-0.46, 0.086],
        [-0.41, 0.092],
        [-0.35, 0.09],
        [-0.19, 0.112],
        [-0.06, 0.119],
        [0.045, 0.1],
        [0.07, 0],
      ],
      1.16,
    );
    const knee = pivot(hip, 0, -0.45);
    garment(
      knee,
      look.bottom,
      [
        [-0.42, 0.01],
        [-0.395, 0.073],
        [-0.34, 0.082],
        [-0.31, 0.074],
        [-0.15, 0.095],
        [-0.025, 0.087],
        [0.04, 0.074],
        [0.07, 0],
      ],
      1.06,
    );
    kit
      .sphere(knee, 0.1, [0, -0.424, 0.045], look.shoes)
      .scale.set(0.95, 0.68, 1.67);
    kit.box(knee, [0.175, 0.039, 0.29], [0, -0.47, 0.047], "#c6bcb0");
    return { hip, knee };
  });
  const torso = pivot(body, 0, 0);
  garment(
    torso,
    look.bottom,
    [
      [-0.105, 0],
      [-0.08, 0.196],
      [0.02, 0.22],
      [0.16, 0.192],
      [0.17, 0],
    ],
    0.68,
  );
  garment(
    torso,
    look.top,
    [
      [0.01, 0],
      [0.012, 0.218],
      [0.06, 0.226],
      [0.08, 0.241],
      [0.18, 0.23],
      [0.29, 0.238],
      [0.47, 0.272],
      [0.57, 0.28],
      [0.62, 0.252],
      [0.67, 0.144],
      [0.68, 0],
    ],
    0.66,
  );

  if (look.backpack) {
    kit.box(torso, [0.42, 0.46, 0.18], [0, 0.36, -0.25], look.backpack);
    kit.box(torso, [0.3, 0.14, 0.06], [0, 0.24, -0.35], look.accent, true);
  }
  const arms = [-1, 1].map((side) => {
    const shoulder = pivot(torso, side * 0.272, 0.567);
    shoulder.rotation.z = side * 0.1;
    garment(shoulder, look.top, [
      [-0.35, 0],
      [-0.335, 0.08],
      [-0.29, 0.09],
      [-0.22, 0.086],
      [-0.08, 0.1],
      [0.02, 0.104],
      [0.075, 0.067],
      [0.09, 0],
    ]);
    const elbow = pivot(shoulder, 0, -0.319);
    garment(elbow, look.skin, [
      [-0.305, 0],
      [-0.3, 0.061],
      [-0.255, 0.067],
      [-0.234, 0.081],
      [-0.12, 0.086],
      [-0.01, 0.084],
      [0.052, 0],
    ]);
    kit
      .sphere(elbow, 0.065, [0, -0.36, 0], look.skin)
      .scale.set(0.82, 1.47, 1.04);
    return { shoulder, elbow };
  });
  const head = pivot(torso, 0, 0.68);
  kit.cylinder(head, 0.08, 0.1, [0, 0.02, 0], look.skin, 10);

  // Hair silhouette and an untextured, anonymous face.
  garment(head, look.skin, [
    [0.035, 0],
    [0.063, 0.105],
    [0.18, 0.174],
    [0.33, 0.19],
    [0.44, 0.16],
    [0.5, 0],
  ]);
  kit
    .sphere(head, 0.215, [0, 0.425, -0.018], look.hair)
    .scale.set(1.04, 0.84, 1.06);
  kit.sphere(head, 0.175, [0, 0.33, -0.089], look.hair);
  for (let i = 0; i < 24; i++) {
    const angle = i * 2.4;
    const r = 0.19 * Math.sqrt((i + 1) / 24);
    const lock = kit.sphere(
      head,
      0.074 + 0.013 * Math.cos(i),
      [
        Math.sin(angle) * r,
        0.53 - (0.12 * r) / 0.19 + 0.03 * Math.sin(i * 3),
        Math.cos(angle) * r,
      ],
      i % 3 ? "#18151c" : "#241e25",
    );
    lock.scale.set(1.08, 1.19, 0.93);
    lock.rotation.z = Math.sin(i) * 0.8;
  }
  for (const side of [-1, 1]) {
    kit.sphere(head, 0.039, [side * 0.179, 0.21, 0], look.skin).scale.y = 1.45;
    kit.sphere(head, 0.065, [side * 0.176, 0.322, -0.063], look.hair).scale.y =
      1.35;
    kit.sphere(head, 0.018, [side * 0.078, 0.239, 0.158], "#271c21").scale.y =
      1.3;
  }
  // Vertical print on the black tee and a small chest mark.
  kit.box(torso, [0.075, 0.024, 0.012], [-0.12, 0.49, 0.161], look.accent);
  for (let i = 0; i < 7; i++) {
    const y = 0.16 + i * 0.052;
    kit.box(
      torso,
      [i % 3 === 0 ? 0.086 : 0.05, 0.028, 0.016],
      [0, y, -(0.154 + Math.max(0, y - 0.26) * 0.12)],
      i < 2 ? look.accent : "#dfded2",
    );
  }
  kit.cylinder(arms[0].elbow, 0.078, 0.045, [0, -0.25, 0], "#15171c", 14);
  kit.cylinder(head, 0.115, 0.045, [0, 0.012, 0], look.top, 16);
  head.scale.set(0.64, 0.64, 0.64);
  {
    body.name = "Hips";
    torso.name = "Spine";
    head.name = "Head";
    const bones = [body, torso, head];
    for (const [i, { hip, knee }] of Array.from(legs.entries())) {
      const side = i ? "L" : "R";
      hip.name = "Thigh." + side;
      knee.name = "Shin." + side;
      const { shoulder, elbow } = arms[i];
      shoulder.name = "UpperArm." + side;
      elbow.name = "Forearm." + side;
      bones.push(hip, knee, shoulder, elbow);
    }
    bindSuit(root, kit, bones);
  }
  let phase = 0,
    landing = 0,
    wasAirborne = false;
  return {
    root,
    legs,
    head,
    // speed: 0 idle, 1 walk, ~1.8 sprint. airborne overrides the gait with a tuck.
    animate(
      delta: number,
      speed: number,
      airborne = false,
      time = 0,
      vertical = 0,
      gesture = -1,
    ) {
      if (wasAirborne && !airborne) landing = 0.14;
      wasAirborne = airborne;
      landing *= Math.exp(-delta * 13);
      if (!airborne) phase += delta * (5 + speed * 6);
      const idle = 1 - Math.min(1, speed);
      const breath = Math.sin(time * 2.45) * idle;
      torso.scale.y = 1 + 0.009 * breath;
      head.rotation.x = breath * 0.017 - speed * 0.064;
      body.rotation.y = -Math.sin(phase) * speed * 0.085;
      body.position.x = 0.027 * Math.cos(phase) * Math.min(speed, 1);
      const tuck = THREE.MathUtils.clamp(0.68 + vertical * 0.055, 0.25, 1);
      const amount = Math.min(speed, 1.6) * 0.55;
      const swing = Math.sin(phase) * amount;
      legs.forEach(({ hip, knee }, i) => {
        const s = i ? -swing : swing;
        hip.rotation.x = airborne ? -tuck + i * 0.32 : s - landing * 3;
        knee.rotation.x = airborne
          ? tuck * 1.4
          : landing * 6 +
            Math.max(0, -Math.cos(phase + i * Math.PI)) * amount * 1.35;
      });
      arms.forEach(({ shoulder, elbow }, i) => {
        shoulder.rotation.x = airborne ? -1.2 + i * 0.7 : i ? swing : -swing;
        shoulder.rotation.z = airborne ? (i ? -0.5 : 0.5) : i ? 0.11 : -0.11;
        elbow.rotation.x = airborne ? 0 : -0.25 - amount * 0.7;
      });
      torso.rotation.x = Math.min(speed, 1.8) * 0.09;
      torso.rotation.y = swing * 0.23;
      torso.rotation.z = Math.cos(phase) * amount * 0.055;
      body.position.y =
        0.95 -
        landing +
        Math.abs(Math.sin(phase)) * 0.06 * Math.min(speed, 1.6) +
        (speed ? 0 : breath * 0.008);
      head.rotation.y = speed ? -swing * 0.2 : Math.sin(time * 0.6) * 0.25;

      // Hand-keyed from the second body take, wave and head-turn references.
      const ease = (a: number, b: number) =>
        THREE.MathUtils.smoothstep(gesture, a, b);
      const wave = ease(0, 0.64) - ease(1.35, 2.04);
      const together = ease(2.05, 2.6) - ease(2.92, 3.44);
      const open = ease(2.99, 3.5) - ease(4.08, 4.65);
      const jog = THREE.MathUtils.smoothstep(speed, 0.55, 1.48);
      const sway = Math.sin(time * 1.23) * idle;
      body.position.x += sway * 0.027;
      torso.rotation.z += 0.034 * sway - 0.085 * wave;
      head.rotation.z = idle * 0.055 * Math.sin(time * 1.8) + wave * 0.14;
      head.rotation.x += 0.19 * together;
      head.rotation.y += idle * 0.35 * Math.sin(time * 1.3) ** 7;
      arms.forEach(({ shoulder, elbow }, i) => {
        const side = i ? 1 : -1;
        const raised = i ? 0 : wave;
        shoulder.rotation.z +=
          side * (1.97 * raised + 1.6 * open - 0.28 * together);
        shoulder.rotation.x -= 0.67 * together + 0.28 * open + 0.17 * raised;
        elbow.rotation.z =
          side *
          ((0.64 + 0.38 * Math.sin(gesture * 12)) * raised +
            0.99 * open -
            0.54 * together);
        elbow.rotation.x -= 0.53 * jog + 1.52 * together;
      });
    },
  };
}
