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
  if (Math.abs(x) < 42 && Math.abs(z) < 42) {
    tree.userData.palm = true;
    tree.userData.batch = "live";
  }
  city.add(tree);
  const h = 5.4 + 1.2 * Math.sin(z * x);
  const bend = 0.38 * Math.sin(z + x);
  const bark = kit.cylinder(
    tree,
    0.158,
    h,
    [bend / 2, h / 2, 0],
    "#8b7156",
    10,
    0.085,
  );
  bark.rotation.z = -Math.atan2(bend, h);
  for (let j = 0; j < 18; j++) {
    const t = j / 18;
    kit.cylinder(
      tree,
      0.169 - 0.071 * t,
      0.042,
      [bend * t, t * h, 0],
      "#635141",
      9,
      0.143 - 0.067 * t,
    );
  }
  const material = kit.track(
    new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
    }),
  );
  const pos: number[] = [],
    rgb: number[] = [];
  for (let j = 0; j < 17; j++) {
    const angle = j * 2.4 + z,
      dx = Math.sin(angle),
      dz = Math.cos(angle);
    const lift = 1.3 + (2.55 * j) / 17,
      length = 2.66 - j * 0.067;
    const leaf = new THREE.Color(
      j % 3 === 0 ? "#64943c" : j % 3 === 1 ? "#347141" : "#28614b",
    );
    const point = (t: number, side: number) => {
      const width =
        side *
        Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.65) *
        (0.39 + 0.075 * Math.cos(t * 99 + j));
      const reach = length * t + 0.52 * Math.abs(width);
      pos.push(
        bend + reach * dx + width * dz,
        h + t * lift - 2.91 * t * t - Math.abs(width) * 0.74,
        reach * dz - width * dx,
      );
      const shade = 0.61 + 0.4 * t + 0.16 * side;
      rgb.push(leaf.r * shade, leaf.g * shade, leaf.b * shade);
    };
    for (let k = 0; k < 28; k++) {
      const t = k / 28,
        f = (k + 1) / 28;
      for (const side of [-1, 1]) {
        point(t, 0);
        point(t, side);
        point(f, 0);
        point(f, 0);
        point(t, side);
        point(f, side * 0.58);
      }
    }
  }
  const geo = kit.track(new THREE.BufferGeometry());
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(rgb, 3));
  geo.computeVertexNormals();
  const fronds = new THREE.Mesh(geo, material);
  fronds.castShadow = fronds.receiveShadow = true;
  tree.add(fronds);
}
