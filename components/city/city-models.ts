import { canopy } from "./foliage";
import * as THREE from "three";
import type { SceneKit } from "./scene-kit";
export function loadCityModels(scene: THREE.Scene, kit: SceneKit) {
  const house = (x: number, z: number, yaw: number, row: THREE.Group) => {
    const group = new THREE.Group();
    group.position.set(x, 0.1, z);
    group.rotation.y = yaw;
    row.add(group);
    const plaster = x < 0 ? "#f4dbba" : z < 0 ? "#efb4a6" : "#95c7bd";
    const wall = kit.box(group, [8.8, 9, 5.6], [0, 4.5, 0], plaster);
    wall.material = kit.finish(plaster, "stone");
    for (let level = 0; level < 3; level++) {
      const y = level * 3;
      for (const side of [-1, 1]) {
        for (let i = -1; i <= 1; i++) {
          const door = !level && !i && side === 1;
          const pane = kit.box(
            group,
            [2.33, door ? 2.43 : 1.87, 0.105],
            [i * 2.85, y + (door ? 1.22 : 1.51), side * 2.82],
            "#173b45",
          );
          pane.material = kit.finish("#173b45", "glass");
          for (const j of [-1, 1])
            kit.box(
              group,
              [0.044, 1.92, 0.12],
              [i * 2.85 + j * 0.44, y + 1.51, side * 2.86],
              "#e9dfc7",
            );
        }
        kit.box(group, [9.07, 0.123, 0.68], [0, y + 2.62, side * 3], "#fff3da");
        if (level) {
          kit.box(group, [8.87, 0.12, 1.04], [0, y, side * 3.28], "#f2e1cb");
          for (const h of [0.38, 0.67, 0.94])
            kit.box(
              group,
              [8.78, 0.036, 0.05],
              [0, y + h, side * 3.73],
              "#556569",
            );
          for (let i = -4; i <= 4; i++)
            kit.box(
              group,
              [0.041, 0.93, 0.055],
              [i * 1.084, y + 0.47, side * 3.73],
              "#435561",
            );
        }
        for (const dz of [-1.35, 1.35]) {
          kit.box(
            group,
            [0.09, 1.8, 1.92],
            [side * 4.42, y + 1.52, dz],
            "#173b45",
          ).material = kit.finish("#173b45", "glass");
          kit.box(
            group,
            [0.49, 0.11, 2.27],
            [side * 4.58, y + 2.55, dz],
            "#fff0d4",
          );
        }
      }
    }
    kit.box(group, [9.35, 0.28, 6.2], [0, 9, 0], "#fff3d8");
    kit.box(group, [5.6, 0.85, 3.7], [0.5, 9.47, 0], plaster);
    for (const i of [-1, 0, 1])
      kit.box(group, [0.94, 0.34, 1.2], [i * 1.5, 10, 0], "#99a2a1");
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
    post?: boolean;
  }[] = [];
  function greenery(model: THREE.Group, spots: number[][], tree = false) {
    kit.batch(model); // Trunk and branches become one instanced mesh.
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
  const shrub = new THREE.Group();
  const hedge = canopy(kit, 0.83, 560, "#96b95d", "#173f33");
  hedge.scale.y = 0.79;
  shrub.add(hedge);
  greenery(
    shrub,
    [-1, 1].flatMap((side) =>
      [4, 5, 6, 9, 10, 11, 12, 18, 19, 20, 23, 24, 25, 26, 27, 28].map((z) => [
        side * 3.65,
        z,
        0.48,
      ]),
    ),
  );
  const tree = new THREE.Group();
  const trunk = kit.cylinder(
    tree,
    0.145,
    3.65,
    [0, 1.825, 0],
    "#71523f",
    10,
    0.06,
  );
  trunk.rotation.z = 0.06;
  for (let j = 0; j < 6; j++) {
    const angle = j * 2.4;
    const branch = kit.cylinder(
      tree,
      0.074,
      1.73,
      [Math.cos(angle) * 0.46 - 0.09, 2.17 + j * 0.176, Math.sin(angle) * 0.46],
      "#71523f",
      7,
      0.022,
    );
    branch.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(Math.cos(angle), 1.24, Math.sin(angle)).normalize(),
    );
  }
  const crown = canopy(kit, 1.68, 1800, "#8fb956", "#103e32");
  crown.position.y = 3.48;
  crown.scale.y = 1.2;
  tree.add(crown);
  greenery(
    tree,
    [
      [4.1, 10, 0.86],
      [-4.2, 12, 0.95],
      [4, 29, 1.17],
      [-4, 31, 1.14],
      [13, 29, 1.2],
      [27, 28, 1.05],
      [-12, -13, 1],
      [29, -19, 1.1],
      ...[-1, 1].flatMap((side) =>
        [-34, -22, -9, 9, 22, 34].flatMap((n, i) => [
          [side * 39.6, n, 0.85 + 0.09 * (i % 3)],
          [n, side * 39.6, 0.94 + 0.08 * (i % 2)],
        ]),
      ),
    ],
    true,
  );
  // Street lamps are instanced so that one post at a time can step out of the camera's way.
  const lampPost = new THREE.Group();
  kit.cylinder(lampPost, 0.08, 1, [0, 0.5, 0], "#5b7077", 8);
  kit.box(lampPost, [0.75, 0.032, 0.6], [0, 1.015, 0], "#ffe2a8", true);
  const posts = kit.lamps.filter((lamp) => lamp.post);
  for (const part of lampPost.children as THREE.Mesh[]) {
    const mesh = kit.track(new THREE.InstancedMesh(part.geometry, part.material, posts.length));
    part.updateMatrix();
    posts.forEach(({ x, y, z }, index) => {
      const transform = new THREE.Matrix4().makeScale(1, y, 1).setPosition(x, 0, z).multiply(part.matrix);
      mesh.setMatrixAt(index, transform);
      trees.push({ mesh, index, transform, center: new THREE.Vector3(x, y, z), radius: 0.5, hidden: false, post: true });
    });
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
  // Move only the tree or lamp between the follow camera and its subject out of view.
  const line = new THREE.Line3(),
    closest = new THREE.Vector3();
  const hiddenMatrix = new THREE.Matrix4().makeTranslation(0, -100, 0);
  const flatLine = new THREE.Line3();
  return (eye: THREE.Vector3, target: THREE.Vector3, following: boolean) => {
    line.set(eye, target);
    flatLine.copy(line);
    for (const tree of trees) {
      // A post blocks the view along its whole height, so only the distance on the ground counts.
      if (tree.post) flatLine.start.y = flatLine.end.y = tree.center.y;
      // Something right beside the lens fills the picture even when the subject is clear of it.
      const beside = tree.post ? Math.hypot(eye.x - tree.center.x, eye.z - tree.center.z) < 2 : eye.distanceTo(tree.center) < tree.radius + 1;
      const hidden =
        following &&
        (beside ||
          (tree.post ? flatLine : line)
            .closestPointToPoint(tree.center, true, closest)
            .distanceToSquared(tree.center) <
            tree.radius ** 2);
      if (hidden === tree.hidden) continue;
      tree.hidden = hidden;
      tree.mesh.setMatrixAt(tree.index, hidden ? hiddenMatrix : tree.transform);
      tree.mesh.instanceMatrix.needsUpdate = true;
    }
  };
}
