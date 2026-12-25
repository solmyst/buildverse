import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { cityBuildings } from "@/lib/city-layout";
import { unbuiltStops } from "@/lib/unbuilt";
import type { SceneKit } from "./scene-kit";
// The city that was never built: the same streets as an unpainted paper model, empty of people,
// with each rejected option standing in colour where the real building is.
const modelLayer = 2, paperTone = "#e9e1d1";
type Vec = [number, number, number];
export function createUnbuiltCity(scene: THREE.Scene, kit: SceneKit, hiddenHere: THREE.Object3D[]) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const paper = kit.track(new THREE.MeshStandardMaterial({ color: paperTone, roughness: 0.95, side: THREE.DoubleSide }));
  const paints = new Map<string, THREE.Material>();
  const paint = (color: string) => {
    if (!paints.has(color)) paints.set(color, kit.track(new THREE.MeshStandardMaterial({ color, roughness: 0.5, side: THREE.DoubleSide })));
    return paints.get(color)!;
  };
  function add(parent: THREE.Object3D, geometry: THREE.BufferGeometry, color: string, at: Vec, turn: Vec = [0, 0, 0]) {
    const mesh = new THREE.Mesh(kit.track(geometry), paint(color));
    mesh.position.set(...at);
    mesh.rotation.set(...turn);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const box = (w: number, h: number, d: number, r = 0.12) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2));
  const tube = (r: number, h: number, sides = 40, top = r) => new THREE.CylinderGeometry(top, r, h, sides);
  const extrude = (shape: THREE.Shape, depth: number, bevel = 0.08) =>
    new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 28 }).translate(0, 0, -depth / 2);
  const ink = "#1d2a38";
  const shapes: Record<string, (g: THREE.Group) => void> = {
    // "Report only": a clipboard with a printed report and nothing to do next.
    "interview-ace"(g) {
      add(g, box(7, 9.4, 0.5), "#b9743f", [0, 5.3, 0]);
      for (const [z, turn] of [[0.32, 0.03], [0.42, -0.02], [-0.32, -0.03], [-0.42, 0.02]]) add(g, box(6, 7.9, 0.07, 0.03), "#fffdf6", [0, 4.9, z], [0, 0, turn]);
      add(g, box(2.7, 0.9, 1.1, 0.2), "#3b4a59", [0, 9.7, 0]);
      add(g, new THREE.TorusGeometry(0.5, 0.14, 10, 28), "#3b4a59", [0, 10.4, 0]);
      for (const side of [1, -1]) {
        for (let i = 0; i < 5; i++) add(g, box([4.6, 4.1, 4.5, 3.2, 3.9][i], 0.2, 0.05, 0.02), "#9aa6b0", [[0, -0.25, -0.05, -0.7, -0.35][i] * side, 5.4 - i * 0.65, side * 0.5]);
        for (let i = 0; i < 4; i++) add(g, box(0.75, 0.7 + i * 0.35, 0.05, 0.02), "#e2574c", [(-1.6 + i * 1.05) * side, 6.6 + i * 0.175, side * 0.5]);
      }
    },
    // "Telephone and CRM automation": a switchboard-sized telephone.
    "relay-voice"(g) {
      add(g, tube(3.4, 3.8, 4, 2.4).rotateY(Math.PI / 4), "#d8362f", [0, 2.2, 0]);
      for (const side of [1, -1]) {
        add(g, tube(1.45, 0.4), "#fff4e2", [0, 2.5, side * 2.15], [side * (Math.PI / 2 - 0.2), 0, 0]);
        for (let i = 0; i < 10; i++) {
          const angle = i * 0.56 + 0.4;
          add(g, tube(0.21, 0.14, 16), ink, [Math.cos(angle) * 1.05, 2.5 + Math.sin(angle) * 1.03, side * (2.37 - Math.sin(angle) * 0.2)], [side * (Math.PI / 2 - 0.2), 0, 0]);
        }
      }
      for (const x of [-1.5, 1.5]) add(g, box(0.5, 1.3, 1.5), "#a92620", [x, 4.6, 0]);
      const arc = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-3.1, 5.9, 0), new THREE.Vector3(0, 7.9, 0), new THREE.Vector3(3.1, 5.9, 0));
      add(g, new THREE.TubeGeometry(arc, 30, 0.62, 14), "#d8362f", [0, 0, 0]);
      for (const x of [-3.2, 3.2]) add(g, tube(1.25, 1.3, 32, 0.85), "#d8362f", [x, 5.2, 0]);
      for (const x of [-3.2, 3.2]) add(g, tube(0.95, 0.1), ink, [x, 4.52, 0]);
    },
    // "OpenAI API": the model lives in a cloud, on the end of a cable.
    memeforge(g) {
      for (const [x, y, z, r] of [[0, 8.6, 0, 2.5], [-2.5, 8, 0.3, 1.8], [2.6, 8, -0.2, 1.9], [1.2, 9.8, 0.2, 1.7], [-1.2, 9.4, -0.4, 1.6], [-3.8, 7.5, 0, 1.1], [3.9, 7.5, 0.2, 1.1], [0.4, 7.8, 1.5, 1.6], [-0.4, 7.8, -1.5, 1.6]])
        add(g, new THREE.SphereGeometry(r, 28, 20), "#58aef0", [x, y, z]);
      const cable = new THREE.CatmullRomCurve3([[0, 7, 0], [0.9, 5.2, 0.5], [-0.9, 3.8, -0.3], [0, 2, 0]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      add(g, new THREE.TubeGeometry(cable, 40, 0.17, 10), ink, [0, 0, 0]);
      add(g, box(3.4, 1.5, 3.4), "#22354a", [0, 1.1, 0]);
      for (const side of [1, -1]) for (const x of [-1, 0, 1]) add(g, box(0.5, 0.25, 0.1, 0.04), "#ffc861", [x, 1.2, side * 1.72]);
    },
    // "Rust": a gear standing on its edge.
    krate(g) {
      const gear = new THREE.Shape(), teeth = 14;
      for (let i = 0; i < teeth; i++) for (const [turn, r] of [[0, 3.5], [0.28, 4.3], [0.62, 4.3], [0.9, 3.5]]) {
        const angle = ((i + turn) / teeth) * Math.PI * 2, x = Math.cos(angle) * r, y = Math.sin(angle) * r;
        if (i || turn) gear.lineTo(x, y); else gear.moveTo(x, y);
      }
      gear.holes.push(new THREE.Path().absarc(0, 0, 2.35, 0, Math.PI * 2, true));
      add(g, extrude(gear, 1.3), "#c8562b", [0, 5.7, 0]);
      add(g, tube(1.05, 1.9), "#7d3114", [0, 5.7, 0], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 5; i++) add(g, box(0.6, 1.8, 0.8), "#a3421d", [Math.sin(i * 1.2566) * 1.7, 5.7 + Math.cos(i * 1.2566) * 1.7, 0], [0, 0, -i * 1.2566]);
      add(g, box(5, 1.5, 2.8), "#5a4a44", [0, 1.1, 0]);
    },
    // "Node.js": hexagons, all the way up.
    "resume-tailor"(g) {
      [[3.4, 3], [2.8, 2.8], [2.2, 2.6], [1.5, 2.2]].forEach(([r, h], i, all) => {
        const y = 0.4 + all.slice(0, i).reduce((sum, [, height]) => sum + height + 0.25, 0) + h / 2;
        add(g, tube(r, h, 6), ["#3c873a", "#4fa04a", "#68b85f", "#8ed081"][i], [0, y, 0], [0, (i * Math.PI) / 6, 0]);
        add(g, tube(r * 0.93, 0.25, 6), ink, [0, y + h / 2 + 0.12, 0], [0, (i * Math.PI) / 6, 0]);
      });
    },
    // "Web PWA": it stays inside the browser window.
    "f1-dashboard"(g) {
      add(g, box(8.4, 7, 0.9, 0.3), "#f7f8fa", [0, 4.6, 0]);
      add(g, box(3, 0.8, 2.4), "#8793a0", [0, 0.7, 0]);
      for (const side of [1, -1]) {
        add(g, box(8.3, 1.1, 0.2, 0.1), "#5b6b7d", [0, 7.4, side * 0.42]);
        ["#ff5f57", "#febc2e", "#28c840"].forEach((color, i) => add(g, new THREE.SphereGeometry(0.2, 16, 12), color, [side * (-3.6 + i * 0.6), 7.4, side * 0.55]));
        add(g, box(4.6, 0.5, 0.1, 0.05), "#ffffff", [side * 0.9, 7.4, side * 0.55]);
        add(g, box(3.4, 2.4, 0.1, 0.05), "#e10600", [side * -2, 5, side * 0.48]);
        for (let i = 0; i < 3; i++) add(g, box(3, 0.5, 0.1, 0.05), "#c3ccd6", [side * 2, 5.9 - i * 0.9, side * 0.48]);
        add(g, box(7.2, 1, 0.1, 0.05), "#22354a", [0, 2.5, side * 0.48]);
      }
    },
    // "Firebase": a flame.
    "trip-helper"(g) {
      const flame = (w: number, h: number) => {
        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        shape.bezierCurveTo(w * 1.25, 0, w * 1.2, h * 0.42, w * 0.62, h * 0.62);
        shape.bezierCurveTo(w * 0.5, h * 0.5, w * 0.34, h * 0.46, w * 0.3, h * 0.42);
        shape.bezierCurveTo(w * 0.42, h * 0.72, w * 0.1, h * 0.9, -w * 0.16, h);
        shape.bezierCurveTo(-w * 0.1, h * 0.72, -w * 0.62, h * 0.6, -w * 0.86, h * 0.36);
        shape.bezierCurveTo(-w * 1.1, h * 0.12, -w * 0.6, 0, 0, 0);
        return shape;
      };
      add(g, extrude(flame(3.6, 10.4), 1.6, 0.25), "#f58220", [0, 0.7, 0]);
      add(g, extrude(flame(2.3, 6.4), 2.3, 0.2), "#ffca28", [0, 0.7, 0]);
      add(g, extrude(flame(1.2, 3.4), 2.9, 0.15), "#fff1b8", [0, 0.7, 0]);
    },
    // "Vanilla Canvas": an easel, and nothing drawn for you.
    "sand-art"(g) {
      for (const x of [-1, 1]) add(g, box(0.35, 10.6, 0.35, 0.08), "#8a5a34", [x * 1.9, 5.4, 0], [0, 0, x * 0.2]);
      add(g, box(0.35, 9.8, 0.35, 0.08), "#8a5a34", [0, 5, -1.5], [0.3, 0, 0]);
      add(g, box(6.6, 0.4, 1.2), "#6e4527", [0, 2.6, 0.2]);
      add(g, box(6.6, 5.6, 0.4, 0.06), "#ffffff", [0, 5.6, 0.35]);
      const stroke = new THREE.CatmullRomCurve3([[-2.2, 4.6], [-1, 6.8], [0.2, 4.8], [1.2, 6.7], [2.3, 5.4]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
      for (const z of [0.6, 0.1]) add(g, new THREE.TubeGeometry(stroke, 50, 0.2, 10), "#7a4fd0", [0, 0, z]);
    },
    // "JavaScript": quick to stack, nothing holding the blocks together.
    "ascii-camera"(g) {
      add(g, box(5.4, 5.4, 5.4, 0.25), "#f7df1e", [0, 3.1, 0]);
      add(g, box(3, 3, 3, 0.2), "#f0c800", [0.8, 7.35, -0.4], [0, 0.5, 0]);
      add(g, box(1.7, 1.7, 1.7, 0.15), "#ffe95c", [0.4, 9.7, -0.2], [0, -0.35, 0]);
      const brace = (x: number, side: number, z: number) => {
        const curve = new THREE.CatmullRomCurve3([[0.55, 1.5], [0.05, 1.3], [0, 0.45], [-0.45, 0], [0, -0.45], [0.05, -1.3], [0.55, -1.5]].map(([dx, y]) => new THREE.Vector3(x + dx * side, 3.1 + y, z)));
        add(g, new THREE.TubeGeometry(curve, 40, 0.17, 10), ink, [0, 0, 0]);
      };
      for (const z of [2.75, -2.75]) { brace(-1.3, 1, z); brace(1.3, -1, z); }
    },
  };
  const models = new Map<string, THREE.Object3D>();
  for (const { id } of unbuiltStops) {
    const building = cityBuildings.find((item) => item.id === id)!, group = new THREE.Group();
    group.position.set(building.x, 0, building.z);
    add(group, box(building.width + 2, 0.4, building.depth + 2, 0.1), "#ffffff", [0, 0.2, 0]);
    models.set(id, group);
    shapes[id](group);
    root.add(group);
    kit.batch(group);
  }
  root.traverse((part) => part.layers.set(modelLayer));
  // Its own light: always the same soft noon, and one shadow map drawn once because nothing here moves.
  const sky = new THREE.HemisphereLight("#ffffff", "#b9a88c", 1.15), sun = new THREE.DirectionalLight("#fff1da", 2.9);
  sun.position.set(-38, 62, 30);
  sun.castShadow = true;
  sun.shadow.autoUpdate = false;
  sun.shadow.mapSize.setScalar(2048);
  Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 170 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 4;
  for (const light of [sky, sun]) { light.layers.enable(modelLayer); light.visible = false; scene.add(light); }
  const background = new THREE.Color("#ded5c4"), fog = new THREE.Fog("#ded5c4", 190, 520);
  let leftOut: THREE.Object3D[] = [];
  let fresh = true;
  return {
    models,
    // Something was moved out of the way, so the shadows are drawn again.
    refresh() { fresh = true; },
    // Lists what has no place in a paper model: sky, water shine, glass, glows, people and traffic.
    prepare() {
      fresh = true;
      leftOut = [...hiddenHere];
      scene.traverse((object) => {
        if (object.layers.mask === 1 << modelLayer) return;
        const mesh = object as THREE.Mesh, material = mesh.material as THREE.Material | undefined;
        if (!material) return;
        if (!mesh.isMesh || Array.isArray(material) || material.transparent || (material as THREE.ShaderMaterial).isShaderMaterial) leftOut.push(object);
      });
    },
    // Draws the paper city with the caller's camera into the caller's scissor.
    render(renderer: THREE.WebGLRenderer, camera: THREE.Camera, lights: THREE.Light[]) {
      const seen = leftOut.map((object) => object.visible), shining = lights.map((light) => light.visible);
      const before = { background: scene.background, fog: scene.fog, intensity: scene.environmentIntensity, layers: camera.layers.mask, clear: renderer.autoClear };
      leftOut.forEach((object) => (object.visible = false));
      lights.forEach((light) => (light.visible = false));
      root.visible = sky.visible = sun.visible = true;
      scene.fog = fog;
      scene.background = background;
      scene.environmentIntensity = 0.18;
      scene.overrideMaterial = paper;
      if (fresh) {
        // Shadows follow the camera's layers, so the one shadow pass needs both the streets and the models.
        camera.layers.enable(modelLayer);
        sun.shadow.needsUpdate = true;
        renderer.render(scene, camera);
        camera.layers.mask = before.layers;
        fresh = false;
      }
      renderer.render(scene, camera);
      scene.overrideMaterial = null;
      scene.background = null;
      renderer.autoClear = false;
      camera.layers.set(modelLayer);
      renderer.render(scene, camera);
      Object.assign(scene, { background: before.background, fog: before.fog, environmentIntensity: before.intensity });
      camera.layers.mask = before.layers;
      renderer.autoClear = before.clear;
      root.visible = sky.visible = sun.visible = false;
      leftOut.forEach((object, i) => (object.visible = seen[i]));
      lights.forEach((light, i) => (light.visible = shining[i]));
    },
    dispose() { sun.dispose(); },
  };
}
