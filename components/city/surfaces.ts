import * as THREE from "three";
import type { SceneKit } from "./scene-kit";
// Flat matte clay: no photo textures on the ground.
export function streetMaterials(kit: SceneKit) {
  const flat = (color: string) =>
    kit.track(new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0 }));
  return { asphalt: flat("#5d6068"), concrete: flat("#d6d0c4") };
}

export function contactMaterial(kit: SceneKit) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!,
    fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, "rgba(14,9,18,.78)");
  fade.addColorStop(0.55, "rgba(14,9,18,.4)");
  fade.addColorStop(1, "rgba(14,9,18,0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 128, 128);
  const mat = kit.track(
    new THREE.MeshBasicMaterial({
      map: kit.track(new THREE.CanvasTexture(c)),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  const plane = kit.track(new THREE.PlaneGeometry());
  return (parent: THREE.Object3D, w: number, d: number, y: number) => {
    const mesh = new THREE.Mesh(plane, mat);
    mesh.scale.set(w, d, 1);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    parent.add(mesh);
    return mesh;
  };
}

export function glaze(material: THREE.MeshStandardMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 worldPos;\n" +
      shader.vertexShader.replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>
 worldPos=(modelMatrix*vec4(transformed,1.)).xyz;`,
      );
    shader.fragmentShader =
      "varying vec3 worldPos;\n" +
      shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
 vec2 coords=vec2((worldPos.x+worldPos.z)*.86,(worldPos.y-.5)/3.);
 vec2 pane=fract(coords);
 float frame=step(.04,pane.x)*step(.08,pane.y)*step(pane.y,.94);
 float roomLight=fract(sin(dot(floor(coords),vec2(12.9898,78.233)))*43758.5453);
 diffuseColor.rgb*=mix(.24,.58+roomLight*.65,frame);
 totalEmissiveRadiance+=vec3(1.,.59,.23)*max(0.,emissive.g-.02)*18.*frame*step(.58,roomLight);
 `,
      );
  };
}
