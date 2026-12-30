import * as THREE from "three";
import type { SceneKit } from "./scene-kit";
// Use world units so the paving joints continue across adjacent road meshes.
export function streetMaterials(kit: SceneKit) {
  const { world } = kit;
  function surface(name: string, average: string, span: number, gain: number, gloss: number) {
    const m = kit.track(new THREE.MeshStandardMaterial({ roughness: 0.84 }));
    kit.photo(name, average, (map) => { m.map = map; });
    m.color.setScalar(gain);
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        span: { value: span },
        gloss: { value: gloss },
        uTime: world.time,
        uWet: world.wet,
        uRain: world.rain,
        uHorizon: world.horizon,
        uTop: world.top,
      });
      shader.vertexShader =
        "uniform float span; varying vec3 streetAt;\n" +
        shader.vertexShader.replace(
          "#include <uv_vertex>",
          `#include <uv_vertex>
        streetAt=(modelMatrix*vec4(position,1.)).xyz;
        vMapUv=streetAt.xz/span;`,
        );
      // Rain darkens the surface, fills the low spots into mirrors of the sky, and drops rings in them.
      shader.fragmentShader = `uniform float gloss, uTime, uWet, uRain; uniform vec3 uHorizon, uTop; varying vec3 streetAt;
float streetHash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float streetNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(streetHash(i),streetHash(i+vec2(1.,0.)),f.x),mix(streetHash(i+vec2(0.,1.)),streetHash(i+1.),f.x),f.y);}
` + shader.fragmentShader
        .replace("#include <map_fragment>", `#include <map_fragment>
 float puddle=0.;
 if(uWet>.005){
  puddle=smoothstep(.62-.22*uWet,.8-.16*uWet,streetNoise(streetAt.xz*.42)*.7+streetNoise(streetAt.xz*1.5)*.3)*uWet*gloss;
  diffuseColor.rgb*=1.-uWet*mix(.24,.5,gloss)-puddle*.16;
 }`)
        .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
 roughnessFactor=mix(roughnessFactor,mix(.6,.44,puddle),uWet*mix(.55,1.,gloss)); // Not lower: it would mirror the studio lights in the environment map.`)
        .replace("#include <opaque_fragment>", `if(uWet>.005){
  vec3 eye=normalize(vViewPosition);
  float glance=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
  float ring=0.;
  if(uRain>.02){
   vec2 cell=floor(streetAt.xz*4.2),at=fract(streetAt.xz*4.2)-.5;
   float seed=streetHash(cell),age=fract(uTime*1.3+seed*7.);
   float fade=1.-smoothstep(.12,.5,length(fwidth(streetAt.xz*4.2)));
   ring=(1.-smoothstep(0.,.05,abs(length(at)-age*.45)))*(1.-age)*step(seed,.75*uRain)*fade;
  }
  vec3 mirrored=mix(uHorizon,uTop,.35);
  outgoingLight=mix(outgoingLight,mirrored,clamp(glance*uWet*(.12+.85*puddle)+puddle*.16,0.,.85));
  outgoingLight+=mirrored*ring*(.1+.4*puddle);
 }
 #include <opaque_fragment>`);
    };
    return m;
  }
  return {
    asphalt: surface("asphalt_02", "#5b5a54", 7, 0.82, 1),
    concrete: surface("concrete_pavement", "#7f7566", 3.8, 1.84, 0.45),
  };
}

// A soft round texture: dark for contact shadows, light for lamp pools and halos.
export function radialTexture(kit: SceneKit, stops: [number, string][]) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!,
    fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, color] of stops) fade.addColorStop(at, color);
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 128, 128);
  const texture = kit.track(new THREE.CanvasTexture(c));
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
function contact(kit: SceneKit) {
  const material = kit.track(
    new THREE.MeshBasicMaterial({
      map: radialTexture(kit, [[0, "rgba(14,9,18,.78)"], [0.55, "rgba(14,9,18,.4)"], [1, "rgba(14,9,18,0)"]]),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  return { material, plane: kit.track(new THREE.PlaneGeometry()) };
}
export function contactMaterial(kit: SceneKit) {
  const { material, plane } = contact(kit);
  return (parent: THREE.Object3D, w: number, d: number, y: number) => {
    const mesh = new THREE.Mesh(plane, material);
    mesh.scale.set(w, d, 1);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    parent.add(mesh);
    return mesh;
  };
}
// The same shadow for a moving group of things, in one draw call.
export function contactShadows(kit: SceneKit, parent: THREE.Object3D, count: number, w: number, d: number, y: number) {
  const { material, plane } = contact(kit);
  const mesh = kit.track(new THREE.InstancedMesh(plane, material, count));
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  parent.add(mesh);
  const at = new THREE.Object3D();
  at.rotation.order = "YXZ";
  return (i: number, x: number, z: number, heading: number, shown = true) => {
    at.position.set(x, y, z);
    at.rotation.set(-Math.PI / 2, heading, 0);
    at.scale.set(shown ? w : 0, shown ? d : 0, 1);
    at.updateMatrix();
    mesh.setMatrixAt(i, at.matrix);
    mesh.instanceMatrix.needsUpdate = true;
  };
}

// Panes, blinds and, after dark, lived-in rooms: each window has its own hour, warmth and lamp.
// full: every window of the building is lit, and brightly enough to find it from the air.
export function glaze(material: THREE.MeshStandardMaterial, night: { value: number }, full = false) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = night;
    shader.vertexShader =
      "varying vec3 worldPos;\n" +
      shader.vertexShader.replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>
 worldPos=(modelMatrix*vec4(transformed,1.)).xyz;`,
      );
    shader.fragmentShader =
      `varying vec3 worldPos; uniform float uNight; const float FULL=${full ? "1." : "0."};\n` +
      shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
 vec2 coords=vec2((worldPos.x+worldPos.z)*.86,(worldPos.y-.5)/3.);
 vec2 pane=fract(coords);
 float frame=step(.04,pane.x)*step(.08,pane.y)*step(pane.y,.94);
 float roomLight=fract(sin(dot(floor(coords),vec2(12.9898,78.233)))*43758.5453);
 float tone=fract(roomLight*57.31),hour=fract(roomLight*131.7);
 float blinds=step(.79,roomLight)*step(.57,pane.y)*step(.52,fract(pane.y*18.));
 float edge=smoothstep(.08,.28,pane.y)*(1.-smoothstep(.8,.96,pane.y));
 diffuseColor.rgb*=mix(.17,.45+roomLight*.7+blinds*.8,frame);
 totalEmissiveRadiance+=frame*edge*vec3(.029,.056,.074)*(.3+.7*pane.y)*(1.-.6*uNight);
 float lit=max(step(.42,tone),FULL)*smoothstep(hour*.55,hour*.55+.2,uNight)*(1.+2.4*FULL);
 vec3 bulb=tone>.93+FULL?vec3(.42,.72,1.):mix(vec3(1.,.5,.16),vec3(1.,.8,.52),fract(tone*9.));
 bulb=mix(bulb,vec3(1.,.6,.24),FULL);
 vec2 lamp=(pane-vec2(.25+.5*hour,.82))*vec2(1.,1.5);
 float room=.26+.95*exp(-dot(lamp,lamp)*7.)-.22*(1.-smoothstep(.2,.34,pane.y));
 totalEmissiveRadiance+=bulb*lit*frame*room*(1.-.55*blinds)*(.45+.55*hour);
`,
      );
  };
  material.customProgramCacheKey = () => `glaze-${full}`;
}
