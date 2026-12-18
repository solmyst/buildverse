import * as THREE from "three";
import type { SceneKit } from "./scene-kit";
// Scale-model people: matte clay, no faces, one tone per body. Only the hero carries the accent.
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
const clay = "#e8e2d6";
export const heroLook: Look = {
  skin: clay,
  hair: clay,
  top: "#2b303b",
  accent: "#ff8a5b",
  bottom: "#3a3f4a",
  shoes: "#e8e2d6",
  hairStyle: "short",
};
const tops = ["#c9c2b4", "#9aa5a8", "#b8a99a", "#8f9b8a", "#a7a0b0", "#d9d3c6"];
const bottoms = ["#5b6470", "#6a645c", "#7a7f78", "#4f5560"];
// Deterministic so the same crowd greets every visitor.
export function crowdLook(seed: number): Look {
  const pick = <T>(list: T[], salt: number) =>
    list[(seed * 7 + salt * 13 + ((seed * salt) % 5)) % list.length];
  return {
    skin: clay,
    hair: clay,
    top: pick(tops, 3),
    accent: pick(tops, 5),
    bottom: pick(bottoms, 4),
    shoes: clay,
    hairStyle: "short",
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
    const group = new THREE.Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  };
  // Limb: tapered cylinder hanging down from its joint, rounded at the end.
  const limb = (parent: THREE.Object3D, top: number, bottom: number, length: number, color: string) => {
    top *= 1.3; bottom *= 1.3;
    kit.cylinder(parent, bottom, length, [0, -length / 2, 0], color, 12, top);
    kit.sphere(parent, bottom, [0, -length, 0], color);
  };
  const body = pivot(root, 0, 0.95);
  const legs = [-0.1, 0.1].map((x) => {
    const hip = pivot(body, x, 0);
    limb(hip, 0.078, 0.062, 0.45, look.bottom);
    const knee = pivot(hip, 0, -0.45);
    limb(knee, 0.062, 0.05, 0.44, look.bottom);
    kit.box(knee, [0.1, 0.05, 0.22], [0, -0.465, 0.05], look.shoes);
    return { hip, knee };
  });
  const torso = pivot(body, 0, 0);
  kit.cylinder(torso, 0.23, 0.62, [0, 0.31, 0], look.top, 16, 0.2).scale.z = 0.74;
  kit.sphere(torso, 0.235, [0, 0.62, 0], look.top).scale.set(1, 0.4, 0.74);
  if (look.backpack) kit.box(torso, [0.3, 0.38, 0.14], [0, 0.34, -0.2], look.backpack);
  const arms = [-1, 1].map((side) => {
    const shoulder = pivot(torso, side * 0.27, 0.58);
    shoulder.rotation.z = side * 0.1;
    limb(shoulder, 0.052, 0.045, 0.3, look.top);
    const elbow = pivot(shoulder, 0, -0.3);
    limb(elbow, 0.045, 0.04, 0.28, look.top);
    return { shoulder, elbow };
  });
  const head = pivot(torso, 0, 0.68);
  kit.cylinder(head, 0.05, 0.1, [0, 0.04, 0], look.skin, 10);
  kit.sphere(head, 0.135, [0, 0.19, 0], look.skin);
  // Hero: one accent scarf. Crew: hard hat (construction passes cap).
  if (hero) kit.cylinder(head, 0.115, 0.07, [0, 0.03, 0], look.accent, 16, 0.105);
  if (look.hairStyle === "cap") kit.sphere(head, 0.15, [0, 0.22, 0], look.accent).scale.y = 0.7;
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
