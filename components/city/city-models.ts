import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { SceneKit } from "./scene-kit";
import type { createHeroCar } from "./vehicles";

export function loadCityModels(
  scene: THREE.Scene,
  kit: SceneKit,
  car: ReturnType<typeof createHeroCar>,
) {
  const loader = new GLTFLoader();
  let disposed = false;
  const assets = new Set<{ dispose: () => void }>();
  kit.track({
    dispose() {
      disposed = true;
      assets.forEach((a) => a.dispose());
      assets.clear();
    },
  });
  function load(name: string, place: (model: THREE.Group) => void) {
    loader.load(
      "/models/" + name + ".glb",
      ({ scene: model }) => {
        model.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh)) return;
          assets.add(obj.geometry);
          for (const mat of [obj.material].flat()) {
            assets.add(mat);
            for (const v of Object.values(mat))
              if (v instanceof THREE.Texture) assets.add(v);
          }
          obj.castShadow = true;
          obj.receiveShadow = true;
        });
        if (disposed) {
          assets.forEach((a) => a.dispose());
          assets.clear();
          return;
        }
        place(model);
      },
      undefined,
      () => console.warn("Using base city without", name),
    );
  }
  load("car", car.install);
  load("apartments", (model) => {
    // Assemble 3m storefront and upper-storey modules around solid cores.
    const row = new THREE.Group();
    for (const [x, z, yaw] of [
      [8, -34, 0],
      [-8, -34, 0],
      [-34, -8, Math.PI / 2],
      [7.5, 34, -Math.PI / 2],
      [-7.5, 34, Math.PI / 2],
    ]) {
      const house = new THREE.Group();
      house.position.set(x, 0.1, z);
      house.rotation.y = yaw;
      row.add(house);
      kit.box(house, [9, 9, 5.8], [0, 4.5, 0], "#a88772");
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 3; i++) {
          const entrance = j === 0 && i === 1;
          const bay = new THREE.Group();
          bay.position.set((i - 1) * 3, j * 3, 2.97);
          house.add(bay);
          for (const node of model.children) {
            const door = node.name.includes("door");
            if (node.name.startsWith("crown")) {
              if (j === 2) {
                const piece = node.clone();
                piece.position.add(new THREE.Vector3(1.5, -1, 0));
                bay.add(piece);
              }
            } else if (door === entrance) {
              const piece = node.clone();
              piece.position.add(new THREE.Vector3(-9.5, entrance ? 0 : -4, 0));
              bay.add(piece);
            }
          }
        }
    }
    scene.add(row);
    kit.batch(row);
  });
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
  load("shrub", (model) =>
    greenery(
      model,
      [-1, 1].flatMap((side) =>
        [4, 5, 6, 9, 10, 11, 12, 18, 19, 20, 23, 24, 25, 26, 27, 28].map(
          (z) => [side * 3.65, z, 0.48],
        ),
      ),
    ),
  );
  load("tree", (model) =>
    greenery(
      model,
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
    ),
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
