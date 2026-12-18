import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { SceneKit } from "./scene-kit";
import type { createHeroCar } from "./vehicles";

// Everything here is procedural: one matte clay language, no downloaded models.
export function loadCityModels(scene: THREE.Scene, kit: SceneKit, car: ReturnType<typeof createHeroCar>) {
  // The one downloaded model: the player's car. The procedural coupe shows until it arrives.
  let disposed = false;
  const assets = new Set<{ dispose: () => void }>();
  kit.track({ dispose() { disposed = true; assets.forEach((a) => a.dispose()); assets.clear(); } });
  new GLTFLoader().load("/models/car.glb", ({ scene: model }) => {
    model.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      assets.add(obj.geometry);
      for (const mat of [obj.material].flat()) {
        assets.add(mat);
        for (const v of Object.values(mat)) if (v instanceof THREE.Texture) assets.add(v);
      }
      obj.castShadow = obj.receiveShadow = true;
    });
    if (disposed) { assets.forEach((a) => a.dispose()); assets.clear(); return; }
    car.install(model);
  }, undefined, () => console.warn("Using the procedural coupe"));
  const house = (x: number, z: number, yaw: number, row: THREE.Group) => {
    const group = new THREE.Group();
    group.position.set(x, 0.1, z);
    group.rotation.y = yaw;
    row.add(group);
    kit.box(group, [9, 9, 5.8], [0, 4.5, 0], "#c9bfae");
    // Window bands and a door: dark slots on the street face.
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 3; i++) {
        const door = j === 0 && i === 1;
        kit.box(group, [1.5, door ? 2.2 : 1.4, 0.12], [(i - 1) * 3, j * 3 + (door ? 1.1 : 1.6), 2.95], door ? "#e8734a" : "#4d5a63");
      }
    kit.box(group, [9.4, 0.4, 6.2], [0, 9.2, 0], "#b3a893");
  };
  const row = new THREE.Group();
  for (const [x, z, yaw] of [
    [8, -34, 0],
    [-8, -34, 0],
    [-34, -8, Math.PI / 2],
    [7.5, 34, -Math.PI / 2],
    [-7.5, 34, Math.PI / 2],
  ])
    house(x, z, yaw, row);
  scene.add(row);
  kit.batch(row);
  const trees: {
    mesh: THREE.InstancedMesh;
    index: number;
    transform: THREE.Matrix4;
    center: THREE.Vector3;
    radius: number;
    hidden: boolean;
  }[] = [];
  function greenery(model: THREE.Group, spots: number[][], tree = false) {
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model),
      center = bounds.getCenter(new THREE.Vector3());
    model.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const group = kit.track(
        new THREE.InstancedMesh(obj.geometry, obj.material, spots.length),
      );
      spots.forEach(([x, z, s], i) => {
        const transform = new THREE.Matrix4()
          .makeTranslation(x, 0.11, z)
          .multiply(new THREE.Matrix4().makeRotationY(i * 2.4))
          .multiply(new THREE.Matrix4().makeScale(s, s, s))
          .multiply(
            new THREE.Matrix4().makeTranslation(
              -center.x,
              -bounds.min.y,
              -center.z,
            ),
          )
          .multiply(obj.matrixWorld);
        group.setMatrixAt(i, transform);
        if (tree)
          trees.push({
            mesh: group,
            index: i,
            transform,
            center: new THREE.Vector3(x, 2.6 * s, z),
            radius: 2.4 * s,
            hidden: false,
          });
      });
      group.castShadow = group.receiveShadow = true;
      scene.add(group);
    });
  }
  // Two clay greens: a rounded shrub and a trunk with two stacked crowns.
  const shrub = new THREE.Group();
  shrub.add(new THREE.Mesh(kit.track(new THREE.SphereGeometry(0.9, 10, 7)), kit.material("#8a9a7b")));
  shrub.children[0].scale.y = 0.75;
  shrub.children[0].position.y = 0.7;
  greenery(shrub,
      [-1, 1].flatMap((side) =>
        [4, 5, 6, 9, 10, 11, 12, 18, 19, 20, 23, 24, 25, 26, 27, 28].map(
          (z) => [side * 3.65, z, 0.48],
        ),
      ),
  );
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(kit.track(new THREE.CylinderGeometry(0.16, 0.22, 2.2, 7)), kit.material("#8c7b6a"));
  trunk.position.y = 1.1;
  const crownA = new THREE.Mesh(kit.track(new THREE.IcosahedronGeometry(1.5, 1)), kit.material("#7d9071"));
  crownA.position.y = 3.1;
  const crownB = new THREE.Mesh(kit.track(new THREE.IcosahedronGeometry(1.05, 1)), kit.material("#93a585"));
  crownB.position.set(0.3, 4.3, 0.1);
  tree.add(trunk, crownA, crownB);
  greenery(tree,
      [
        [4.1, 10, 0.86],
        [-4.2, 12, 0.95],
        [4, 29, 1.17],
        [-4, 31, 1.14],
        [13, 29, 1.2],
        [27, 28, 1.05],
        [-12, -13, 1],
        [29, -19, 1.1],
        ...[-1,1].flatMap(side=>[-34,-22,-9,9,22,34].flatMap((n,i)=>[
          [side*39.6,n,.85+.09*(i%3)], [n,side*39.6,.94+.08*(i%2)]
        ])),
      ],
      true,
  );
  // Move only the tree between the follow camera and its subject out of view.
  const line = new THREE.Line3(),
    closest = new THREE.Vector3();
  const hiddenMatrix = new THREE.Matrix4().makeTranslation(0, -100, 0);
  return (eye: THREE.Vector3, target: THREE.Vector3, following: boolean) => {
    line.set(eye, target);
    for (const tree of trees) {
      const hidden =
        following &&
        line
          .closestPointToPoint(tree.center, true, closest)
          .distanceToSquared(tree.center) <
          tree.radius ** 2;
      if (hidden === tree.hidden) continue;
      tree.hidden = hidden;
      tree.mesh.setMatrixAt(tree.index, hidden ? hiddenMatrix : tree.transform);
      tree.mesh.instanceMatrix.needsUpdate = true;
    }
  };
}
