import { contactShadows } from "./surfaces";
import * as THREE from "three";
import { projects, proofStats, experienceIntro } from "@/lib/data";
import { cityBuildings, type CityPoint } from "@/lib/city-layout";
import type { SceneKit } from "./scene-kit";
import { createCharacter, crowdLook } from "./characters";
// Sidewalk lanes chosen to clear every building footprint and the street trees.
const lanes: Array<{ axis: "x" | "z"; at: number }> = [
  ...[-17.8, -12.2, 3.8, 12.2, 17.8].map((at) => ({ axis: "z" as const, at })),
  ...[-17.8, -12.2, -3.8, 3.8].map((at) => ({ axis: "x" as const, at })),
];
// Every line comes from the real portfolio content, never invented activity.
function crowdLines() {
  const lines = projects.map((project) => {
    const building = cityBuildings.find((item) => item.id === project.id);
    return `${building?.name ?? project.name}? ${project.tagline}`;
  });
  for (const stat of proofStats)
    lines.push(`Heard? ${stat.value} ${stat.label}.`);
  lines.push(experienceIntro.split(",")[0] + ".");
  lines.push("Select a building to read about my work.");
  return lines;
}
function bubble(kit: SceneKit, text: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 200;
  const context = canvas.getContext("2d")!;
  context.font = "600 30px Arial";
  const words = text.split(" ");
  const rows: string[] = [""];
  for (const word of words) {
    const next = `${rows[rows.length - 1]} ${word}`.trim();
    if (context.measureText(next).width > 560 && rows.length < 3)
      rows.push(word);
    else rows[rows.length - 1] = next;
  }
  context.fillStyle = "#fffdf5";
  context.strokeStyle = "#102431";
  context.lineWidth = 5;
  context.beginPath();
  if (context.roundRect) context.roundRect(6, 6, 628, 40 + rows.length * 40, 22);
  else context.rect(6, 6, 628, 40 + rows.length * 40);
  context.fill();
  context.stroke();
  context.fillStyle = "#102431";
  context.textBaseline = "top";
  rows.forEach((row, i) => context.fillText(row, 30, 26 + i * 40, 580));
  const texture = kit.track(new THREE.CanvasTexture(canvas));
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    // A fixed size on screen and hidden by walls: up close it no longer fills the view.
    kit.track(new THREE.SpriteMaterial({ map: texture, sizeAttenuation: false })),
  );
  sprite.scale.set(0.3, 0.094, 1);
  sprite.center.set(0.5, 1 - (46 + rows.length * 40) / 200);
  sprite.renderOrder = 10;
  sprite.visible = false;
  return sprite;
}
export async function createCrowd(parent: THREE.Object3D, kit: SceneKit, breathe: () => Promise<void>, count = 24) {
  const lines = crowdLines();
  const shadow = contactShadows(kit, parent, count, 1.03, 0.84, 0.134);
  const person = (i: number) => {
    const promenade = i >= 16;
    const local = i === 0 || i === 1 || i === 9 || i === 10;
    const lane = local
      ? { axis: "x" as const, at: i % 2 ? 3.84 : 17.8 }
      : promenade
        ? {
            axis: i % 2 ? ("z" as const) : ("x" as const),
            at: (i % 4 < 2 ? -1 : 1) * 48,
          }
        : lanes[i % lanes.length];
    const character = createCharacter(kit, crowdLook(i + 3));
    character.root.scale.setScalar(0.9 * (0.94 + (i % 4) * 0.035));
    // Close people cast a real shadow; the rest keep only the soft one at their feet.
    const casters: THREE.Object3D[] = [];
    character.root.traverse((part) => { if (part instanceof THREE.Mesh) casters.push(part); });
    const speech = bubble(kit, lines[i % lines.length]);
    speech.position.y = 2.35;
    character.root.add(speech);
    parent.add(character.root);
    return {
      lane,
      character,
      casters,
      casting: true,
      lift: 0,
      speech,
      offset: local
        ? i < 2
          ? -6
          : 6
        : promenade
          ? i < 20
            ? -24
            : 24
          : ((i * 37) % 48) - 24,
      limit: local ? 10 : promenade ? 44 : 24,
      gait: i * 1.82,
      direction: local ? (i < 2 ? 1 : -1) : i % 2 ? 1 : -1,
      speed: 1.1 + (i % 5) * 0.12,
    };
  };
  const people: ReturnType<typeof person>[] = [];
  for (let i = 0; i < count; i++) {
    people.push(person(i));
    if (i % 4 === 3) await breathe();
  }
  // From afar a person is a few pixels: legs, body and head shared by the whole crowd cost
  // three draw calls instead of ten each.
  const looks = people.map((_, i) => crowdLook(i + 3)), tint = new THREE.Color();
  const figures = ([
    [new THREE.CylinderGeometry(0.15, 0.13, 0.95, 6).translate(0, 0.48, 0), "bottom"],
    [new THREE.CapsuleGeometry(0.21, 0.32, 3, 8).scale(1.15, 1, 0.8).translate(0, 1.24, 0), "top"],
    [new THREE.SphereGeometry(0.15, 8, 6).translate(0, 1.8, 0), "skin"],
  ] as const).map(([geometry, part]) => {
    const mesh = kit.track(new THREE.InstancedMesh(kit.track(geometry), kit.material("#ffffff"), count));
    mesh.frustumCulled = false;
    looks.forEach((look, i) => mesh.setColorAt(i, tint.set(look[part])));
    parent.add(mesh);
    return mesh;
  });
  const far = people.map(() => false), pose = new THREE.Matrix4(), nowhere = new THREE.Matrix4().makeScale(0, 0, 0);
  const center=new THREE.Vector3(),closest=new THREE.Vector3();
  return {
    clearView(line:THREE.Line3,street:boolean){
      people.forEach(({character:{root}},i)=>{
        far[i]=root.position.distanceToSquared(line.start)>42*42;
        const figure=far[i]?pose.compose(root.position,root.quaternion,root.scale):nowhere;
        for(const mesh of figures)mesh.setMatrixAt(i,figure);
        if(far[i]){root.visible=false;return}
        center.copy(root.position);
        center.y+=1.32;
        line.closestPointToPoint(center,true,closest);
        // Also hide anyone close enough to the camera to fill a corner of the picture.
        root.visible=!street || (closest.distanceToSquared(center)>.52 && center.distanceToSquared(line.start)>7) || center.distanceToSquared(line.end)<.49;
      });
      for(const mesh of figures)mesh.instanceMatrix.needsUpdate=true;
    },
    update(
      delta: number,
      time: number,
      player: CityPoint,
      running: boolean,
      danger: CityPoint | null = null,
      shadowReach = 20,
    ) {
      people.forEach((person, i) => {
        const { root } = person.character;
        const x = person.lane.axis === "z" ? person.lane.at : person.offset;
        const z = person.lane.axis === "z" ? person.offset : person.lane.at;
        const casting = Math.hypot(player.x - x, player.z - z) < shadowReach;
        if (casting !== person.casting) {
          person.casting = casting;
          for (const part of person.casters) part.castShadow = casting;
        }
        // A speeding car sends pedestrians leaping out of the way.
        const scared = !!danger && Math.hypot(danger.x - x, danger.z - z) < 3.4;
        const near = !scared && Math.hypot(player.x - x, player.z - z) < 2.8;
        person.speech.visible = near && !danger;
        const turn = (heading: number) => {
          const d = heading - root.rotation.y;
          root.rotation.y +=
            Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-delta * 9));
        };
        const clock = time + person.gait;
        if (scared) {
          turn(Math.atan2(x - danger.x, z - danger.z));
          person.character.animate(delta, 0, true, clock);
        } else if (near) {
          turn(Math.atan2(player.x - x, player.z - z));
          person.character.animate(delta, 0, false, clock);
        } else if (running) {
          person.offset += person.direction * person.speed * delta;
          if (Math.abs(person.offset) > person.limit) {
            person.offset = Math.sign(person.offset) * person.limit;
            person.direction *= -1;
          }
          const dx = person.lane.axis === "x" ? person.direction : 0;
          const dz = person.lane.axis === "z" ? person.direction : 0;
          turn(Math.atan2(dx, dz));
          person.character.animate(delta, person.speed * 0.75, false, clock);
        }
        // Leap clear and land again; never teleport.
        person.lift += ((scared ? 0.6 : 0) - person.lift) * (1 - Math.exp(-delta * (scared ? 14 : 8)));
        root.position.set(x, 0.1 + person.lift, z);
        shadow(i, x, z, 0, root.visible || far[i]);
      });
    },
  };
}
