import * as THREE from "three";
import type { SceneKit } from "./scene-kit";
// Use world units so the paving joints continue across adjacent road meshes.
export function streetMaterials(kit: SceneKit) {
  function surface(name: string, span: number, gain: number) {
    const map = kit.track(
      new THREE.TextureLoader().load("/textures/" + name + ".jpg"),
    );
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const m = kit.track(
      new THREE.MeshStandardMaterial({ map, roughness: 0.84 }),
    );
    m.color.setScalar(gain);
    m.onBeforeCompile = (shader) => {
      shader.uniforms.span = { value: span };
      shader.vertexShader =
        "uniform float span;\n" +
        shader.vertexShader.replace(
          "#include <uv_vertex>",
          `#include <uv_vertex>
        vMapUv=(modelMatrix*vec4(position,1.)).xz/span;`,
        );
    };
    return m;
  }
  return {
    asphalt: surface("asphalt_02", 7, 0.82),
    concrete: surface("concrete_pavement", 3.8, 1.84),
  };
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
 float blinds=step(.79,roomLight)*step(.57,pane.y)*step(.52,fract(pane.y*18.));
 float edge=smoothstep(.08,.28,pane.y)*(1.-smoothstep(.8,.96,pane.y));
 diffuseColor.rgb*=mix(.17,.45+roomLight*.7+blinds*.8,frame);
 totalEmissiveRadiance+=frame*edge*vec3(.029,.056,.074)*(.3+.7*pane.y);

 totalEmissiveRadiance+=vec3(1.,.59,.23)*max(0.,emissive.g-.02)*18.*frame*step(.58,roomLight);
 `,
      );
  };
}
