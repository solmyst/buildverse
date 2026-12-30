import * as THREE from "three";
import type { SceneKit } from "./scene-kit";

const HEIGHT = 4.6;
const COLUMNS = 40;

/** The cloth banner the seaplane tows. A personal link puts the visitor's name on it. */
export function createBanner(kit: SceneKit, plane: THREE.Object3D, text: string) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const font = "800 104px Geist, Arial, sans-serif";
  ctx.font = font;
  canvas.width = Math.ceil(ctx.measureText(text).width) + 120;
  canvas.height = 160;
  ctx.fillStyle = "#fff4df";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ff7a55";
  ctx.fillRect(0, 0, canvas.width, 12);
  ctx.fillRect(0, 148, canvas.width, 12);
  ctx.font = font; // resizing the canvas cleared it
  ctx.fillStyle = "#1b2433";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 60, 85);
  const map = kit.track(new THREE.CanvasTexture(canvas));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const length = (HEIGHT * canvas.width) / canvas.height;
  // Built along the flight line, first letter next to the tail
  const geometry = kit.track(new THREE.PlaneGeometry(length, HEIGHT, COLUMNS, 1).rotateY(Math.PI / 2).translate(0, 0, -length / 2));
  const material = kit.track(new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }));
  material.onBeforeCompile = (shader) => {
    // The cloth reads the right way round from both sides
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      "diffuseColor *= texture2D(map, gl_FrontFacing ? vMapUv : vec2(1.0 - vMapUv.x, vMapUv.y));",
    );
  };
  const cloth = new THREE.Mesh(geometry, material);
  cloth.position.z = -7;
  cloth.frustumCulled = false;
  const ropes = [-1, 1].map((end) => {
    const rope = kit.box(plane as THREE.Group, [0.05, 0.05, 1], [0, 0, 0], "#4b5560");
    rope.position.set(0, (end * HEIGHT) / 4, -4.75);
    rope.scale.z = 5;
    rope.rotation.x = (end * HEIGHT) / 2 / 5;
    return rope;
  });
  plane.add(cloth);
  const points = geometry.getAttribute("position");
  return {
    /** light: 1 by day, less at night and when the city goes dark for a job match. */
    update(time: number, light: number) {
      material.color.setScalar(light);
      // No room for it when the plane is on the runway or the water
      const flying = plane.position.y > 12;
      cloth.visible = flying;
      for (const rope of ropes) rope.visible = flying;
      if (!flying) return;
      for (let i = 0; i < points.count; i++) {
        const back = -points.getZ(i);
        points.setX(i, Math.sin(back * 0.55 - time * 4.5) * Math.min(1, back / 9) * 0.42);
      }
      points.needsUpdate = true;
    },
  };
}
