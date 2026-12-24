import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { SceneKit } from "./scene-kit";

// Skin the tailored clothing in bind space. Rigid accessories and the head
// remain attached to their respective bones to preserve facial detail.
export function bindSuit(
  root: THREE.Group,
  kit: SceneKit,
  bones: THREE.Bone[],
) {
  root.updateMatrixWorld(true);
  const skeleton = kit.track(new THREE.Skeleton(bones));
  // Every garment shares the skeleton, so each fabric needs one skinned mesh, not one per limb.
  const fabrics = new Map<THREE.Material, THREE.BufferGeometry[]>();
  for (const [index, bone] of Array.from(bones.entries())) {
    if (bone.name === "Head") continue;
    for (const part of [...bone.children]) {
      if (
        !(part instanceof THREE.Mesh) ||
        !(part.geometry instanceof THREE.LatheGeometry)
      )
        continue;
      const geometry = part.geometry;
      const positions = geometry.attributes.position;
      const joints = [],
        weights = [];
      const parentIndex = bones.indexOf(bone.parent as THREE.Bone);
      for (let i = 0; i < positions.count; i++) {
        const y = positions.getY(i);
        const mix =
          parentIndex < 0
            ? 0
            : bone.name === "Spine"
              ? 0.55 * (1 - THREE.MathUtils.smoothstep(y, 0, 0.22))
              : 0.48 * THREE.MathUtils.smoothstep(y, -0.1, 0.04);
        joints.push(index, Math.max(0, parentIndex), 0, 0);
        weights.push(1 - mix, mix, 0, 0);
      }
      geometry.setAttribute(
        "skinIndex",
        new THREE.Uint16BufferAttribute(joints, 4),
      );
      geometry.setAttribute(
        "skinWeight",
        new THREE.Float32BufferAttribute(weights, 4),
      );
      geometry.applyMatrix4(
        root.matrixWorld.clone().invert().multiply(part.matrixWorld),
      );
      fabrics.set(part.material, [...(fabrics.get(part.material) ?? []), geometry]);
      part.removeFromParent();
    }
  }
  fabrics.forEach((pieces, material) => {
    const skin = new THREE.SkinnedMesh(kit.track(mergeGeometries(pieces)), material);
    skin.castShadow = skin.receiveShadow = true;
    skin.frustumCulled = false;
    root.add(skin);
    skin.bind(skeleton, root.matrixWorld);
  });
}
