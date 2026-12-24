import * as THREE from "three";
import type { SceneKit } from "./scene-kit";
import { radialTexture } from "./surfaces";

// Pools of light under every street lamp and a halo at its head. Two draw calls and
// no real lights, so night costs the same to shade as day.
export function createLamplight(scene: THREE.Scene, kit: SceneKit) {
  const { lamps } = kit;
  const glow = radialTexture(kit, [[0, "rgba(255,255,255,1)"], [0.18, "rgba(255,255,255,.6)"], [0.5, "rgba(255,255,255,.18)"], [1, "rgba(255,255,255,0)"]]);
  const additive = { map: glow, color: "#ffb765", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
  const pool = kit.track(new THREE.MeshBasicMaterial({ ...additive, polygonOffset: true, polygonOffsetFactor: -2 }));
  const pools = kit.track(new THREE.InstancedMesh(kit.track(new THREE.PlaneGeometry().rotateX(-Math.PI / 2)), pool, lamps.length));
  const matrix = new THREE.Matrix4();
  lamps.forEach(({ x, z, radius }, i) => pools.setMatrixAt(i, matrix.makeScale(radius * 2, 1, radius * 2).setPosition(x, 0.135, z)));
  const halo = kit.track(new THREE.PointsMaterial({ ...additive, size: 2.6 }));
  const heads = kit.track(new THREE.BufferGeometry().setFromPoints(lamps.map(({ x, y, z }) => new THREE.Vector3(x, y, z))));
  const halos = new THREE.Points(heads, halo);
  const root = new THREE.Group();
  root.add(pools, halos);
  root.visible = false;
  scene.add(root);
  return (night: number, wet: number) => {
    root.visible = night > 0.02;
    pool.opacity = night * (0.5 + 0.16 * wet);
    halo.opacity = night * 0.55;
  };
}
