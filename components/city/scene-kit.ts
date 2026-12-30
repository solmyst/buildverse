import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
// Weather and light shared by every shader in the city. The engine writes, materials read.
function createWorld() {
  return {
    time: { value: 0 },
    night: { value: 0 },
    wet: { value: 0 },
    rain: { value: 0 },
    top: { value: new THREE.Color() },
    horizon: { value: new THREE.Color() },
    sunDirection: { value: new THREE.Vector3(0, 1, 0) },
    sunColor: { value: new THREE.Color() },
  };
}
export function createSceneKit() {
  const world = createWorld();
  // Lamp heads register here; lamplight.ts turns them into pools of light and city-models.ts builds the posts.
  const lamps: { x: number; y: number; z: number; radius: number; post?: boolean }[] = [];
  const resources: Array<{ dispose: () => void }> = [];
  const textSurfaces: THREE.Material[] = [];
  const track = <T extends { dispose: () => void }>(resource: T): T => {
    resources.push(resource);
    return resource;
  };
  const cube=track(new THREE.BoxGeometry());
  const softCube=track(new RoundedBoxGeometry(1,1,1,1,.032));
  // Shows the photo's average colour until it arrives, and for good if it never does.
  function photo(name: string, average: string, use: (map: THREE.Texture) => void) {
    const { r, g, b } = new THREE.Color(average).convertLinearToSRGB();
    const flat = track(new THREE.DataTexture(new Uint8Array([r * 255, g * 255, b * 255, 255]), 1, 1));
    flat.colorSpace = THREE.SRGBColorSpace;
    flat.needsUpdate = true;
    use(flat);
    if (typeof Image === "undefined") return;
    const map = track(new THREE.TextureLoader().load(`/textures/${name}.webp`, () => use(map)));
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
  }
  const plastered: THREE.MeshStandardMaterial[] = [];
  let stucco: THREE.Texture | null = null;
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  const labels = new Map<string, THREE.Texture>();
  const finishes = new Map<string, THREE.MeshStandardMaterial>();
  // Deterministic micro-grain gives stone a surface without downloading textures.
  const grain = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < 128 * 128; i++) {
    const value = 170 + ((i * 73 + (i >> 7) * 19) % 70);
    grain.set([value, value, value, 255], i * 4);
  }
  const roughness = track(new THREE.DataTexture(grain, 128, 128));
  roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping;
  roughness.magFilter = THREE.LinearFilter;
  roughness.minFilter = THREE.LinearMipmapLinearFilter;
  roughness.generateMipmaps = true;
  roughness.needsUpdate = true;
  // House palette: cap saturation so nothing reads as a toy primary. The accent stays loud.
  const accents = new Set(["#e8734a", "#ff8a5b"]);
  const hsl = { h: 0, s: 0, l: 0 };
  function mute(color: string) {
    if (accents.has(color)) return new THREE.Color(color);
    const c = new THREE.Color(color);
    c.getHSL(hsl);
    if (hsl.s > 0.4) c.setHSL(hsl.h, 0.4 + (hsl.s - 0.4) * 0.3, hsl.l);
    return c;
  }
  function finish(color: string, kind: "stone" | "metal" | "glass" | "wood" = "stone") {
    const key = kind + color;
    if (!finishes.has(key)) finishes.set(key, track(new THREE.MeshStandardMaterial({
      color: kind === "glass" ? color : mute(color),
      roughness: kind === "glass" ? 0.17 : kind === "metal" ? 0.29 : 0.78,
      metalness: kind === "glass" ? 0.58 : kind === "metal" ? 0.75 : 0.05,
      ...(kind === "stone" || kind === "wood" ? { roughnessMap: roughness } : {}),
      ...(kind === "glass" ? { emissive: color, emissiveIntensity: 0.12 } : {}),
    })));
    const m=finishes.get(key)!;
    if(kind==="stone"&&!m.map){
      plastered.push(m);
      // Rooms never use stone, so the photo loads with the first wall that does.
      if(!stucco)photo("rough_plaster_03","#918070",map=>{stucco=map;plastered.forEach(wall=>{wall.map=map})});
      m.map=stucco;
      m.onBeforeCompile=shader=>{
        shader.vertexShader=shader.vertexShader.replace("#include <uv_vertex>",`#include <uv_vertex>
          vec3 p=(modelMatrix*vec4(position,1.)).xyz;
          vec3 axis=abs(normalize(mat3(modelMatrix)*normal));
          vMapUv=(axis.y>.7?p.xz:vec2(axis.x>axis.z?p.z:p.x,p.y))*.33;`);
        shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>",
          "diffuseColor.rgb*=.8+.78*texture2D(map,vMapUv).rgb;");
      };
    }
    return m;
  }
  function material(color: string, emissive = false) {
    const key = color + emissive;
    if (!mats.has(key))
      mats.set(
        key,
        track(
          new THREE.MeshStandardMaterial({
            color: emissive ? color : mute(color),
            roughness: 0.82,
            metalness: 0.08,
            ...(emissive ? { emissive: color, emissiveIntensity: 0.45 } : {}),
          }),
        ),
      );
    return mats.get(key)!;
  }
  // One material for every crown, frond and hedge, so they batch. Leaves sway with the wind.
  let foliage: THREE.MeshLambertMaterial | null = null;
  function leaves() {
    if (foliage) return foliage;
    foliage = track(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true }));
    foliage.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uTime: world.time, uRain: world.rain });
      shader.vertexShader = "uniform float uTime, uRain;\n" + shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
  vec4 leafAt = vec4(position, 1.);
  #ifdef USE_INSTANCING
  leafAt = instanceMatrix * leafAt;
  #endif
  leafAt = modelMatrix * leafAt;
  float gust = .5 + .5 * sin(uTime * .5 + dot(leafAt.xz, vec2(.05, .07)));
  float sway = (.022 + .05 * uRain) * gust * smoothstep(.6, 6., leafAt.y);
  transformed.x += sway * (sin(uTime * 1.7 + leafAt.x * .6 + leafAt.z * .4) + .4 * sin(uTime * 4.3 + leafAt.x * 3.));
  transformed.z += sway * cos(uTime * 1.4 + leafAt.z * .7);`,
      );
    };
    return foliage;
  }
  function box(
    parent: THREE.Object3D,
    size: [number, number, number],
    position: [number, number, number],
    color: string,
    emissive = false,
  ) {
    const mesh = new THREE.Mesh(Math.max(...size)<.55?softCube:cube, material(color, emissive));
    mesh.scale.set(...size);
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function cylinder(
    parent: THREE.Object3D,
    radius: number,
    height: number,
    position: [number, number, number],
    color: string,
    vertices = 48,
    top = radius,
  ) {
    const geometry = track(
      new THREE.CylinderGeometry(top, radius, height, vertices),
    );
    const mesh = new THREE.Mesh(geometry, material(color));
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function sphere(
    parent: THREE.Object3D,
    radius: number,
    position: [number, number, number],
    color: string,
  ) {
    const mesh = new THREE.Mesh(
      // Small details keep a round outline with far fewer triangles.
      track(new THREE.SphereGeometry(radius, radius < 0.05 ? 8 : radius < 0.2 ? 16 : 32, radius < 0.05 ? 6 : radius < 0.2 ? 12 : 20)),
      material(color),
    );
    mesh.position.set(...position);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function textTexture(text: string, color = "#e8eee8") {
    const key = text + color;
    if (labels.has(key)) return labels.get(key)!;
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 128;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#122733";
    context.beginPath();
    // Older Safari and Firefox have no rounded rectangle.
    if (context.roundRect) context.roundRect(4, 4, 760, 120, 20);
    else context.rect(4, 4, 760, 120);
    context.fill();
    context.strokeStyle = color;
    context.lineWidth = 3;
    context.stroke();
    context.font = "600 34px Arial";
    context.fillStyle = color;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, 384, 66, 700);
    const texture = track(new THREE.CanvasTexture(canvas));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    labels.set(key, texture);
    return texture;
  }
  // Unlit text ignores the lights, so it stays at full brightness in a dark city. The
  // engine scales these colours down at night to stop the glare.
  function textSurface<T extends THREE.Material>(material: T) {
    textSurfaces.push(material);
    return track(material);
  }
  function label(
    parent: THREE.Object3D,
    text: string,
    position: [number, number, number],
    color: string,
    width = 8,
  ) {
    const sprite = new THREE.Sprite(
      textSurface(
        new THREE.SpriteMaterial({
          map: textTexture(text, color),
          depthTest: true,
        }),
      ),
    );
    sprite.position.set(...position);
    sprite.scale.set(width, width / 6, 1);
    parent.add(sprite);
    return sprite;
  }
  function ring(
    parent: THREE.Object3D,
    radius: number,
    position: [number, number, number],
    color: string,
  ) {
    const mesh = new THREE.Mesh(
      track(new THREE.TorusGeometry(radius, 0.035, 6, 48)),
      material(color, true),
    );
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(...position);
    parent.add(mesh);
    return mesh;
  }
  function screenTexture(
    title: string,
    subtitle: string,
    text: string,
    color: string,
  ) {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 640;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#0d202c";
    context.fillRect(0, 0, 1024, 640);
    context.fillStyle = color;
    context.fillRect(0, 0, 1024, 10);
    context.font = "24px monospace";
    context.fillText(subtitle.toUpperCase(), 55, 70, 920);
    context.font = "bold 62px Arial";
    context.fillStyle = "#f2f7f6";
    const wrap = (value: string, step: number, y: number, limit: number) => {
      let line = "";
      for (const word of value.split(" ")) {
        if (context.measureText(line + word).width > 920 && line) {
          if (y > limit) return y;
          context.fillText(line.trim(), 55, y);
          y += step;
          line = "";
        }
        line += word + " ";
      }
      if (y <= limit) context.fillText(line.trim(), 55, y);
      return y + step;
    };
    let y = wrap(title, 70, 150, 300) + 10;
    // Paragraphs are separated by a newline so each one starts on its own line.
    context.font = "36px Arial";
    context.fillStyle = "#d9e6e9";
    for (const paragraph of text.split("\n")) y = wrap(paragraph, 46, y, 505) + 8;
    context.font = "22px monospace";
    context.fillStyle = color;
    context.fillText(
      "SELECT TO READ THE FULL STORY  ↗",
      55,
      600,
      920,
    );
    const texture = track(new THREE.CanvasTexture(canvas));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }
  function indexedCopy(geometry: THREE.BufferGeometry) {
    // Preserve vertex sharing in both the colour and shadow passes.
    const source = geometry.clone();
    if (!source.index) {
      const count = source.getAttribute("position").count;
      const indices = count >= 65535 ? new Uint32Array(count) : new Uint16Array(count);
      for (let i = 0; i < count; i++) indices[i] = i;
      source.setIndex(new THREE.BufferAttribute(indices, 1));
    }
    return source;
  }
  // Folds static meshes into one draw call per material under their nearest anchor:
  // the root, a pick target (userData.buildingId/action), or anything marked
  // userData.batch = "live" because code moves, swaps or toggles it after build.
  // "skip" and hidden objects keep their whole subtree as built.
  function* batchSteps(root: THREE.Object3D) {
    root.updateWorldMatrix(true, true);
    const batches = new Map<string, { anchor: THREE.Object3D; material: THREE.Material; mesh: THREE.Mesh; geometries: THREE.BufferGeometry[] }>();
    const frozen: Array<{ object: THREE.Object3D; matrix: THREE.Matrix4; visible: boolean; material?: unknown }> = [];
    const inverses = new Map<THREE.Object3D, THREE.Matrix4>();
    const removed: Array<[THREE.Mesh, THREE.Object3D]> = [];
    const combined: THREE.Mesh[] = [];
    let before = 0;
    function* visit(object: THREE.Object3D, anchor: THREE.Object3D): Generator<void> {
      for (const child of [...object.children]) {
        const { batch: mode, buildingId, action } = child.userData;
        if (mode === "skip" || !child.visible) continue;
        const isAnchor = mode === "live" || buildingId !== undefined || action !== undefined;
        if (!isAnchor) {
          child.updateMatrix();
          frozen.push({ object: child, matrix: child.matrix.clone(), visible: true, material: (child as THREE.Mesh).material });
        }
        const mesh = child as THREE.Mesh;
        if (
          !isAnchor && mesh.isMesh && mesh.constructor === THREE.Mesh && !mesh.children.length &&
          !Array.isArray(mesh.material) && !mesh.material.transparent && mesh.matrixWorld.determinant() > 0
        ) {
          before++;
          if (!inverses.has(anchor)) inverses.set(anchor, anchor.matrixWorld.clone().invert());
          const source = indexedCopy(mesh.geometry);
          source.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverses.get(anchor)!, mesh.matrixWorld));
          // Plants are most of the triangles, so each quarter of the city keeps its own batch and can be culled.
          const { elements } = mesh.matrixWorld;
          const quarter = mesh.material === foliage ? Number(elements[12] > 0) * 2 + Number(elements[14] > 0) : 0;
          const key = [anchor.id, quarter, mesh.material.uuid, mesh.castShadow, mesh.receiveShadow, Object.keys(source.attributes).sort()].join();
          const entry = batches.get(key) ?? { anchor, material: mesh.material, mesh, geometries: [] };
          entry.geometries.push(source);
          batches.set(key, entry);
          removed.push([mesh, object]);
          mesh.removeFromParent();
          yield;
          continue;
        }
        yield* visit(child, isAnchor ? child : anchor);
      }
    }
    yield* visit(root, root);
    for (const { anchor, material, mesh, geometries } of Array.from(batches.values())) {
      const merged = geometries.length > 1 ? mergeGeometries(geometries, false) : geometries[0];
      if (merged !== geometries[0]) geometries.forEach((geometry) => geometry.dispose());
      if (!merged) throw new Error(`Cannot batch meshes of material ${material.name || material.uuid}`);
      const batchMesh = new THREE.Mesh(track(merged), material);
      batchMesh.matrixAutoUpdate = false; // Identity in the moving anchor’s space.
      batchMesh.castShadow = mesh.castShadow;
      batchMesh.receiveShadow = mesh.receiveShadow;
      anchor.add(batchMesh);
      combined.push(batchMesh);
      yield;
    }
    return {
      before,
      after: batches.size,
      // Restores the original meshes so the engineer HUD can show the unbatched cost.
      setMerged(value: boolean) {
        combined.forEach((mesh) => (mesh.visible = value));
        for (const [mesh, parent] of removed) {
          if (value) mesh.removeFromParent();
          else parent.add(mesh);
        }
      },
      // Objects changed after batching no longer reach the screen; they need userData.batch = "live".
      stale: () =>
        frozen.filter(({ object, matrix, material }) => {
          object.updateMatrix();
          return !object.matrix.equals(matrix) || !object.visible || (object as THREE.Mesh).material !== material;
        }).map(({ object }) => object),
    };
  }
  function batch(root: THREE.Object3D) {
    const steps = batchSteps(root);
    for (;;) { const step = steps.next(); if (step.done) return step.value; }
  }
  // The same work in slices of a few milliseconds, so the page stays responsive.
  async function batchGently(root: THREE.Object3D, breathe: () => Promise<void>) {
    const steps = batchSteps(root);
    for (let since = performance.now(); ;) {
      const step = steps.next();
      if (step.done) return step.value;
      if (performance.now() - since > 10) { await breathe(); since = performance.now(); }
    }
  }
  return {
    world,
    lamps,
    photo,
    leaves,
    track,
    batch,
    batchGently,
    indexedCopy,
    box,
    cylinder,
    sphere,
    label,
    ring,
    material,
    finish,
    screenTexture,
    textSurface,
    // 0 is daylight, 1 is full night; lamps and signs follow it smoothly.
    setNight(night: number) {
      world.night.value = night;
      for(const mat of Array.from(mats.values()))
        if(mat.emissive.getHex()!==0) mat.emissiveIntensity=.45+1.4*night;
      textSurfaces.forEach((material) => (material as THREE.SpriteMaterial).color.setScalar(1 - 0.3 * night));
    },
    dispose() {
      resources.forEach((resource) => resource.dispose());
    },
  };
}
export type SceneKit = ReturnType<typeof createSceneKit>;
