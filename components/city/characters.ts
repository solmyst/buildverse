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
// Matches the portrait: warm skin, dark curls, black track jacket with cream stripes.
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
  const root = new THREE.Group();
  // Every joint animates, so the body stays out of static batching.
  root.userData.batch = "skip";
  const hero = look === heroLook;
  root.scale.setScalar(hero ? 0.9 : 0.84);
  const pivot = (parent: THREE.Object3D, x: number, y: number, z = 0) => {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  };
  // Limb: tapered cylinder hanging from its joint with a rounded end (hand or knee cap).
  const limb = (parent: THREE.Object3D, top: number, bottom: number, length: number, color: string, end = color) => {
    kit.cylinder(parent, bottom, length, [0, -length / 2, 0], color, 12, top);
    kit.sphere(parent, bottom * 1.05, [0, -length, 0], end);
  };
  const body = pivot(root, 0, 0.93);
  const legs = [-0.095, 0.095].map((x) => {
    const hip = pivot(body, x, 0);
    limb(hip, 0.1, 0.075, 0.45, look.bottom);
    const knee = pivot(hip, 0, -0.45);
    limb(knee, 0.075, 0.06, 0.4, look.bottom);
    kit.box(knee, [0.12, 0.075, 0.27], [0, -0.43, 0.06], look.shoes);
    return { hip, knee };
  });
  const torso = pivot(body, 0, 0);
  // Hips, waist and chest as three overlapping rounded volumes.
  kit.sphere(torso, 0.19, [0, 0.04, 0], look.bottom).scale.set(1.05, 0.7, 0.8);
  kit.cylinder(torso, 0.21, 0.5, [0, 0.3, 0], look.top, 16, 0.18).scale.z = 0.72;
  kit.sphere(torso, 0.25, [0, 0.55, 0], look.top).scale.set(1.08, 0.55, 0.78);
  if (hero) {
    // Jacket stripe down the chest and a collar.
    kit.box(torso, [0.03, 0.5, 0.02], [0, 0.32, 0.17], look.accent);
    kit.cylinder(torso, 0.13, 0.09, [0, 0.69, 0], look.top, 12, 0.11);
  }
  if (look.backpack) kit.box(torso, [0.3, 0.4, 0.15], [0, 0.36, -0.21], look.backpack);
  const arms = [-1, 1].map((side) => {
    const shoulder = pivot(torso, side * 0.29, 0.56);
    shoulder.rotation.z = side * 0.08;
    kit.sphere(shoulder, 0.075, [0, 0, 0], look.top);
    limb(shoulder, 0.07, 0.058, 0.3, look.top);
    if (hero) kit.box(shoulder, [0.016, 0.27, 0.05], [side * 0.058, -0.15, 0], look.accent);
    const elbow = pivot(shoulder, 0, -0.3);
    limb(elbow, 0.058, 0.045, 0.27, look.top, look.skin);
    return { shoulder, elbow };
  });
  const head = pivot(torso, 0, 0.66);
  kit.cylinder(head, 0.06, 0.07, [0, 0.06, 0], look.skin, 10);
  const skull = kit.sphere(head, 0.14, [0, 0.22, 0], look.skin);
  skull.scale.set(0.95, 1.08, 1);
  for (const x of [-0.052, 0.052]) kit.sphere(head, 0.013, [x, 0.23, 0.132], "#1b1618");
  const hairBall = (r: number, x: number, y: number, z: number) => kit.sphere(head, r, [x, y, z], look.hair);
  if (look.hairStyle === "curly") {
    // Dark curls swept up and back.
    for (const [r, x, y, z] of [[0.09, 0, 0.36, 0.02], [0.08, -0.08, 0.33, 0], [0.08, 0.08, 0.33, 0], [0.085, 0, 0.31, -0.08], [0.075, -0.1, 0.27, -0.05], [0.075, 0.1, 0.27, -0.05], [0.07, 0, 0.4, -0.03], [0.065, -0.05, 0.37, 0.07], [0.065, 0.05, 0.37, 0.07]])
      hairBall(r, x, y, z);
  } else {
    const cap = hairBall(0.15, 0, 0.245, -0.015);
    cap.scale.set(1, 0.88, 1.02);
    if (look.hairStyle === "long") hairBall(0.13, 0, 0.14, -0.08).scale.set(1.05, 1.5, 0.7);
    if (look.hairStyle === "bun") hairBall(0.07, 0, 0.4, -0.06);
    if (look.hairStyle === "cap") kit.sphere(head, 0.155, [0, 0.27, 0], look.accent).scale.y = 0.62;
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
