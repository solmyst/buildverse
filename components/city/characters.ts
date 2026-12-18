import { bindSuit } from "./rig";

import * as THREE from "three";
import type { SceneKit } from "./scene-kit";
export type Look = {
  skin: string;
  hair: string;
  top: string;
  accent: string;
  bottom: string;
  shoes: string;
  hairStyle: "short" | "long" | "bun" | "cap";
  backpack?: string;
};
export const heroLook: Look = {
  skin: "#ad694c",
  hair: "#1d1a1c",
  top: "#151724",
  accent: "#ffefba",
  bottom: "#282334",
  shoes: "#eef2ea",
  hairStyle: "short",
};
const skins = [
  "#f0c9a5",
  "#d7a57f",
  "#b77b55",
  "#8d5a3c",
  "#e3b48e",
  "#6e4630",
];
const hairs = [
  "#1d1a1c",
  "#3b2a20",
  "#6b4a2e",
  "#c9a46a",
  "#a24b32",
  "#d8d4cc",
];
const tops = [
  "#e07a5f",
  "#3d7ea6",
  "#f2cc8f",
  "#81b29a",
  "#9b6fbf",
  "#e9e4d8",
  "#2f4858",
  "#d1495b",
];
const bottoms = [
  "#2b3f63",
  "#3a3a3a",
  "#6b705c",
  "#a5a58d",
  "#1f2b38",
  "#8a5a44",
];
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
    shoes: pick(["#eef2ea", "#2a2a2a", "#c76b4a", "#4a6fa5"], 6),
    hairStyle: pick(styles, 7),
    backpack: seed % 3 === 0 ? pick(tops, 8) : undefined,
  };
}
export function createCharacter(kit: SceneKit, look: Look) {
  const root = new THREE.Group();
  // Every joint animates, so the body stays out of static batching.
  root.userData.batch = "skip";
  const hero = look === heroLook;
  root.scale.setScalar(hero ? 0.88 : 0.816);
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
        hero ? 20 : 10,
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
  kit.box(torso, [0.013, 0.55, 0.016], [0, 0.345, 0.16], look.accent);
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
    garment(elbow, look.top, [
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
  if (hero) {
    // Anonymous motorsport helmet and wraparound smoked visor.
    kit.sphere(head,.25,[0,.31,0],"#f6efe1").scale.set(.94,1.12,1.05);
    kit.sphere(head,.24,[0,.325,.059],"#112334").scale.set(1,.59,1.04);
    kit.sphere(head,.21,[0,.161,.073],"#f6efe1").scale.set(1,.6,1.07);
    for(const side of [-1,1]){
      kit.cylinder(head,.061,.025,[side*.236,.315,.019],"#ff5828",16).rotation.z=Math.PI/2;
    }
    kit.box(head,[.19,.032,.025],[0,.16,.293],"#242332");
  }
  else {
    garment(head, look.skin, [
      [0.035, 0],
      [0.07, 0.103],
      [0.19, 0.183],
      [0.35, 0.195],
      [0.44, 0.18],
      [0.5, 0],
    ]);
    for (const x of [-0.085, 0.085])
      kit.box(head, [0.047, 0.029, 0.018], [x, 0.28, 0.172], "#35231c");
    kit.sphere(head, 0.217, [0, 0.414, -0.035], look.hair).scale.y = 0.79;
    kit.sphere(head, 0.19, [0, 0.303, -0.089], look.hair).scale.z = 0.82;
    if (look.hairStyle === "long")
      kit
        .sphere(head, 0.21, [0, 0.24, -0.139], look.hair)
        .scale.set(1, 1.56, 0.61);
    if (look.hairStyle === "bun")
      kit.sphere(head, 0.12, [0, 0.62, -0.12], look.hair);
    if (look.hairStyle === "cap") {
      kit.box(head, [0.48, 0.14, 0.46], [0, 0.56, 0], look.accent);
      kit.box(head, [0.4, 0.04, 0.22], [0, 0.5, 0.3], look.accent);
    }
  }
  if (hero) {
    // Racing jacket, two sleeve tapes and a sunset patch on the back.
    garment(
      torso,
      look.top,
      [
        [0.59, 0.182],
        [0.68, 0.158],
        [0.71, 0.16],
        [0.71, 0.133],
        [0.67, 0.123],
      ],
      0.92,
    );
    for (let i = 0; i < 5; i++)
      kit.box(
        torso,
        [0.32 - 0.024 * Math.abs(i - 2), 0.038, 0.018],
        [0, 0.26 + i * 0.055, -0.18],
        i < 2 ? "#ff482d" : "#ffac42",
        true,
      );
    arms.forEach(({ shoulder, elbow }, i) => {
      const side = i ? 1 : -1;

      kit.box(
        shoulder,
        [0.035, 0.3, 0.016],
        [side * 0.035, -0.145, -0.092],
        look.accent,
      );
      kit.cylinder(elbow, 0.072, 0.036, [0, -0.268, 0], "#eb5938", 14);
    });
  }
  head.scale.set(0.64, 0.64, 0.64);
  if (hero) {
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
    },
  };
}
export type Character = ReturnType<typeof createCharacter>;
