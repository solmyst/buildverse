import { plantPalm } from "./boulevard";
import { streetMaterials } from "./surfaces";
import * as THREE from "three";
import { cityProps, islandEdge, ringRoad } from "@/lib/city-layout";
import type { SceneKit } from "./scene-kit";
const road = "#252534";
const paint = "#ffb747";
// Island ground, streets, ring highway, beach, ocean and the waterfront landmarks.
export function buildIsland(
  city: THREE.Group,
  scene: THREE.Scene,
  kit: SceneKit,
) {
  const { asphalt, concrete } = streetMaterials(kit);
  const size = islandEdge * 2 + 2;
  kit.box(city, [size, 1.6, size], [0, -0.95, 0], "#304e5a");
  kit.box(city, [size - 2, 0.2, size - 2], [0, -0.05, 0], "#996a62").material =
    concrete;
  // Beach band between the highway and the water.
  for (const side of [-1, 1]) {
    kit.box(
      city,
      [size - 2, 0.22, 2.8],
      [0, -0.03, side * (islandEdge - 0.4)],
      "#e3cf9f",
    );
    kit.box(
      city,
      [2.8, 0.22, size - 2],
      [side * (islandEdge - 0.4), -0.03, 0],
      "#e3cf9f",
    );
  }
  const reach = ringRoad + 3;
  for (const p of [-15, 0, 15]) {
    kit.box(
      city,
      [p === 0 ? 6 : 3.5, 0.035, reach * 2],
      [p, 0.075, 0],
      road,
    ).material = asphalt;
    kit.box(
      city,
      [reach * 2, 0.035, p === 0 ? 6 : 3.5],
      [0, 0.077, p],
      road,
    ).material = asphalt;
  }
  for (let i = -39; i <= 39; i += 3) {
    if(Math.abs(i)<3 || Math.abs(i)===15)continue;
    kit.box(city, [0.08, 0.012, 1.2], [0, 0.101, i], paint);
    kit.box(city, [1.2, 0.012, 0.08], [i, 0.102, 0], paint);
  }
  // Leave the junctions open. Set drains in the gutters alongside the curb stones.
  for(const side of [-1,1]){
    for(let p=-40;p<=40;p++){
      if(Math.abs(p)<=3 || Math.abs(Math.abs(p)-15)<=2)continue;
      for(const across of [false,true]){
        const place=(r:number,h:number,w:number,d:number,color:string)=>{
          kit.box(city,across?[d,h,w]:[w,h,d],across?[p,.05+h/2,r*side]:[r*side,.05+h/2,p],color);
        };
        place(3.08,.116,.171,.983,p%3?"#b2ada2":"#c5bfb3");
        if(p%9===0){
          place(2.755,.055,.271,.55,"#303439");
          for(let j=0;j<5;j++)place(2.65+j*.052,.062,.018,.496,"#66635e");
        }
      }
    }
  }
  // Ring highway with a dashed centre line.
  for (const side of [-1, 1]) {
    kit.box(
      city,
      [reach * 2, 0.04, 6],
      [0, 0.079, side * ringRoad],
      road,
    ).material = asphalt;
    kit.box(
      city,
      [6, 0.04, reach * 2],
      [side * ringRoad, 0.08, 0],
      road,
    ).material = asphalt;
    for (let i = -ringRoad + 2; i <= ringRoad - 2; i += 3) {
      kit.box(city, [1.2, 0.012, 0.08], [i, 0.104, side * ringRoad], paint);
      if(Math.abs(i)<3 || Math.abs(i)===15)continue;
    kit.box(city, [0.08, 0.012, 1.2], [side * ringRoad, 0.105, i], paint);
    }
  }
  // Street lamps on the inner kerb of the highway; their heads glow at night.
  for (let i = -36; i <= 36; i += 12)
    for (const [x, z] of [
      [i, -ringRoad + 3.6],
      [i, ringRoad - 3.6],
      [-ringRoad + 3.6, i],
      [ringRoad - 3.6, i],
    ]) {
      if (Math.abs(x) < 3.5 || Math.abs(z) < 3.5) continue;
      kit.cylinder(city, 0.08, 4.4, [x, 2.2, z], "#5b7077", 8);
      kit.box(city, [0.8, 0.14, 0.5], [x, 4.45, z], "#ffe2a8", true);
    }
  // Paved seaside footpath with a continuous limestone curb.
  for (const side of [-1, 1]) {
    const center = side * (ringRoad + 3.85);
    kit.box(city, [97.4, 0.04, 1.7], [0, 0.08, center], "#d2c8ba").material =
      concrete;
    kit.box(city, [1.7, 0.04, 94], [center, 0.08, 0], "#d2c8ba").material =
      concrete;
    kit.box(city, [94, 0.06, 0.12], [0, 0.082, side * 47.08], "#ede1c6");
    kit.box(city, [0.12, 0.06, 94], [side * 47.08, 0.082, 0], "#ede1c6");
  }
  // Palms along the beach.
  for (let i = -42; i <= 42; i += 14)
    for (const [x, z] of [
      [i + 4, -islandEdge - 0.5],
      [i - 3, islandEdge + 0.5],
      [-islandEdge - 0.5, i + 2],
      [islandEdge + 0.5, i - 5],
    ]) {
      plantPalm(city, kit, x, z);
    }
  // Timber landing at the boat pickup. Leave space for the bow.
  for (let i = 0; i < 16; i++)
    kit.box(city, [.48, .15, 2.4], [49.25+i*.5, .16, 40], i%2 ? "#b2825c" : "#bb8c66");
  for (const x of [51, 53.5, 56.5])
    for (const z of [39,41])
      kit.cylinder(city,.1,2.6,[x,-.8,z],"#694b36",10);
  // Finger piers frame the slip. Port and starboard beacons mark the opening.
  for(const side of [-1,1]){
    // Join both fingers to the head of the existing pier.
    for(let i=0;i<4;i++)
      kit.box(city,[.29,.16,.88],[55.96+i*.3,.15,40+side*1.62],"#ad764d")
    const z=40+side*2.5
    kit.box(city,[8.6,.34,.86],[60,.02,z],"#634636")
    for(let i=0;i<28;i++)
      kit.box(city,[.285,.08,.94],[55.95+i*.3,.22,z],i%3?"#ad764d":"#bd895e")
    for(const x of [56,60,64]){
      kit.cylinder(city,.115,1.9,[x,-.29,z],"#53352a",16)
      kit.cylinder(city,.13,.12,[x,.64,z],"#dbd6be",16)
      kit.cylinder(city,.125,.7,[x,-.05,z-side*.49],"#243744",12)
    }
    kit.box(city,[.24,.37,.24],[64,.92,z],side===1?"#ff4b37":"#53ffc7",true)
    for(let i=0;i<5;i++){
      const x=49.8+i*1.35
      kit.cylinder(city,.068,.87,[x,.64,40+side*1.09],"#60432f",12)
      if(i<4)kit.box(city,[1.37,.07,.08],[x+.68,1,40+side*1.09],"#ebd6ac")
    }
  }
  // Windsock and striped mast by the west threshold.
  kit.cylinder(city,.065,5,[-55.8,1.7,-25],"#d3c5ae",12)
  for(let i=0;i<6;i++){
    const sock=kit.cylinder(city,.34-i*.035,.35,[-55.8+i*.32,4.1-i*.085,-25],i%2?"#ffefe2":"#f35424",16,.305-i*.035)
    sock.rotation.z=-1.83
  }
  // Pier into the south bay with a kiosk at the end.
  for (let z = islandEdge; z < islandEdge + 14; z += 1)
    kit.box(city, [3.4, 0.14, 0.9], [8, 0.15, z + 0.5], "#b98a5e");
  for (let z = islandEdge + 1; z < islandEdge + 14; z += 3)
    for (const x of [6.5, 9.5])
      kit.cylinder(city, 0.12, 2, [x, -0.6, z], "#6b5038", 8);
  kit.box(city, [3, 1.8, 2.4], [8, 1.1, islandEdge + 12.5], "#e69a6f");
  kit.box(city, [3.6, 0.2, 3], [8, 2.1, islandEdge + 12.5], "#f2c46d");

  // Ocean: a wide plane whose surface swells in the vertex shader.
  const waves = { value: 0 };
  const oceanMaterial = kit.track(
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      vertexColors: true,
      roughness: 0.39,
      metalness: 0.08,
    }),
  );
  oceanMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uWaves = waves;
    shader.fragmentShader="varying vec2 seaPosition; uniform float uWaves;\n"+shader.fragmentShader.replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      vec2 sea=seaPosition;
      float wave=sin(sea.x*5.+uWaves+sin(sea.y*9.))*.05+sin(sea.y*12.-uWaves*1.6)*.042;
      wave*=1.-smoothstep(.08,.44,length(fwidth(sea))); normal=normalize(normal+vec3(wave*.7,wave,0.));
    `);
    shader.vertexShader = "varying vec2 seaPosition;\n"+shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uWaves;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nseaPosition=position.xy; transformed.z += sin(position.x * 0.09 + uWaves) * 0.22 + cos(position.y * 0.12 + uWaves * 0.8) * 0.18;",
      );
  };
  const ocean = new THREE.Mesh(
    kit.track(new THREE.PlaneGeometry(1100, 1100, 160, 160)),
    oceanMaterial,
  );
  const vertices = ocean.geometry.getAttribute("position");
  const colors = [];
  for (let i = 0; i < vertices.count; i++) {
    const d =
      Math.max(Math.abs(vertices.getX(i)), Math.abs(vertices.getY(i))) -
      islandEdge;
    const c = new THREE.Color("#6ae4cb")
      .lerp(new THREE.Color("#198b9b"), THREE.MathUtils.smoothstep(d, 4, 17))
      .lerp(new THREE.Color("#124967"), THREE.MathUtils.smoothstep(d, 15, 68));
    colors.push(...c.toArray());
  }
  ocean.geometry.setAttribute(
    "color",
    new THREE.Float32BufferAttribute(colors, 3),
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -0.55;
  ocean.receiveShadow = true;
  ocean.userData.xray = "hide";
  scene.add(ocean);

  // Ferris wheel on the north waterfront.
  const ferrisProp = cityProps.find((prop) => prop.id === "ferris-wheel")!;
  const ferris = new THREE.Group();
  ferris.position.set(ferrisProp.x, 0, ferrisProp.z);
  ferris.userData.action = "ride:ferris";
  city.add(ferris);
  for (const x of [-1.6, 1.6])
    for (const z of [-0.9, 0.9]) {
      const leg = kit.box(
        ferris,
        [0.25, 8.4, 0.25],
        [x * 0.5, 3.9, z],
        "#d9e2df",
      );
      leg.rotation.z = x > 0 ? -0.2 : 0.2;
    }
  const wheel = new THREE.Group();
  wheel.userData.batch = "live";
  wheel.position.y = 7.8;
  ferris.add(wheel);
  for (const z of [-0.45, 0.45]) {
    const rim = new THREE.Mesh(
      kit.track(new THREE.TorusGeometry(6, 0.09, 8, 64)),
      kit.material("#f4f1e8"),
    );
    rim.position.z = z;
    wheel.add(rim);
  }
  const bulbs = ["#f2c46d", "#b9e5ce", "#e69a6f", "#cab4e8"];
  const gondolas: THREE.Group[] = [];
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const spoke = kit.box(
      wheel,
      [0.08, 6, 0.08],
      [Math.cos(angle) * 3, Math.sin(angle) * 3, 0],
      "#d9e2df",
    );
    spoke.rotation.z = angle - Math.PI / 2;
    kit.sphere(
      wheel,
      0.16,
      [Math.cos(angle + 0.26) * 6, Math.sin(angle + 0.26) * 6, 0.5],
      bulbs[i % 4],
    ).material = kit.material(bulbs[i % 4], true);
    const gondola = new THREE.Group();
    gondola.userData.batch = "live";
    gondola.position.set(Math.cos(angle) * 6, Math.sin(angle) * 6, 0);
    wheel.add(gondola);
    kit.box(gondola, [0.9, 0.12, 0.8], [0, -1.05, 0], bulbs[i % 4]);
    kit.box(gondola, [0.9, 0.5, 0.1], [0, -0.8, 0.35], bulbs[i % 4]);
    for (const x of [-0.4, 0.4])
      kit.box(gondola, [0.08, 1.2, 0.08], [x, -0.45, 0.3], "#d9e2df");
    kit.box(gondola, [0.95, 0.1, 0.85], [0, 0.15, 0], "#1d2b33");
    gondolas.push(gondola);
  }
  kit.cylinder(wheel, 0.35, 1.4, [0, 0, 0], "#1d2b33", 16).rotation.x =
    Math.PI / 2;

  // Lighthouse with a sweeping beam after dark.
  const lightProp = cityProps.find((prop) => prop.id === "lighthouse")!;
  const lighthouse = new THREE.Group();
  lighthouse.position.set(lightProp.x, 0, lightProp.z);
  city.add(lighthouse);
  for (let i = 0; i < 5; i++)
    kit.cylinder(
      lighthouse,
      1.5 - i * 0.14,
      2,
      [0, 1 + i * 2, 0],
      i % 2 ? "#d1495b" : "#f4f1e8",
      24,
      1.36 - i * 0.14,
    );
  kit.cylinder(lighthouse, 0.85, 1.2, [0, 10.6, 0], "#fff1c2").material =
    kit.material("#fff1c2", true);
  kit.cylinder(lighthouse, 1.1, 0.25, [0, 10, 0], "#1d2b33", 24);
  kit.cylinder(lighthouse, 1.05, 1, [0, 11.7, 0], "#1d2b33", 8, 0.05);
  const beam = new THREE.Mesh(
    kit.track(new THREE.ConeGeometry(3.4, 34, 24, 1, true)),
    kit.track(
      new THREE.MeshBasicMaterial({
        color: 0xfff1c2,
        transparent: true,
        opacity: 0.05,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    ),
  );
  beam.geometry.translate(0, -17, 0);
  beam.rotation.z = Math.PI / 2 + 0.06;
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 10.6;
  beamPivot.add(beam);
  beamPivot.visible = false;
  lighthouse.add(beamPivot);

  return {
    asphalt,
    update(elapsed: number) {
      waves.value = elapsed * 1.2;
      wheel.rotation.z = elapsed * 0.12;
      for (const gondola of gondolas) gondola.rotation.z = -wheel.rotation.z;
      beamPivot.rotation.y = elapsed * 0.8;
    },
    gondola: gondolas[9],
    setNight(value: boolean) {
      beamPivot.visible = value;
    },
  };
}
