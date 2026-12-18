import { planterStops } from "@/lib/city-layout";
import * as THREE from "three";
import type { SceneKit } from "./scene-kit";
export function streetMaterials(kit: SceneKit) {
  const load = (file: string, normal = false) => {
    const map = kit.track(new THREE.TextureLoader().load("/" + file + ".jpg"));
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 4;
    if (!normal) map.colorSpace = THREE.SRGBColorSpace;
    return map;
  };
  const asphalt = kit.track(
    new THREE.MeshStandardMaterial({
      map: load("asphalt_02"),
      normalMap: load("asphalt-normal", true),
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.81,
      color: 0x89878a,
    }),
  );
  const concrete = kit.track(
    new THREE.MeshStandardMaterial({
      map: load("concrete_tiles_02"),
      roughness: 0.92,
      color: 0xc7bfb4,
    }),
  );
  for (const m of [asphalt, concrete]) {
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>
 vec2 streetUV=(modelMatrix*vec4(position,1.)).xz / 5.;
 vMapUv=streetUV;
 #ifdef USE_NORMALMAP
 vNormalMapUv=streetUV;
 #endif`,
      );
    };
  }
  return { asphalt, concrete };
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

// Baked falloff shared by all the lamps, including on integrated GPUs.
export function streetLighting(kit: SceneKit, city: THREE.Group) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!,
    r = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "#ffca81");
  r.addColorStop(0.45, "#8b4c1f");
  r.addColorStop(1, "#000000");
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, 128, 128);
  const mat = kit.track(
    new THREE.MeshBasicMaterial({
      map: kit.track(new THREE.CanvasTexture(c)),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const spots: number[][] = [];
  for (const side of [-1, 1]) {
    for (let i = -36; i <= 36; i += 12)
      if (i) spots.push([i, side * 42], [side * 42, i]);
    for (const z of planterStops) spots.push([side * 2.2, z]);
    for (const x of [-33, -18, 3.3, 18, 33]) spots.push([x, side * 30]);
  }
  const pools = kit.track(
    new THREE.InstancedMesh(
      kit.track(new THREE.PlaneGeometry(10, 10)),
      mat,
      spots.length,
    ),
  );
  const matrix = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  spots.forEach(([x, z], i) =>
    pools.setMatrixAt(i, matrix.setPosition(x, 0.129, z)),
  );
  pools.userData.batch = "skip";
  city.add(pools);
  return (value: number) => {
    mat.opacity = 0.29 * THREE.MathUtils.smoothstep(value, 0.45, 0.8);
    pools.visible = mat.opacity > 0.001;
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
