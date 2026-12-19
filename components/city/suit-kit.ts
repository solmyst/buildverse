import * as T from "three";
import {
  routes,
  Traversal,
  nearestFace,
  type Suit,
  type Command,
  type SuitStatus,
} from "@/lib/suit-motion";
import type { CityPoint } from "@/lib/city-layout";
import type { SceneKit } from "./scene-kit";
import type { Character } from "./characters";

const colors = {
  kestrel: ["#f5f0df", "#153345", "#39ffdc"],
  loom: ["#d51532", "#201820", "#ffbb71"],
};
const storageKey = "buildverse-flight-locker-v1";
function armor(kit: SceneKit, hero: Character, id: Suit) {
  const jet = id === "kestrel";
  const [paint, dark, light] = colors[id];
  // A fine alternating twill is visible up close and mipmaps away at a distance.
  function fabric() {
    const data = new Uint8Array(64 * 64 * 4);
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        const rib = (x + 2 * y) % 8 < 4;
        const v = (rib ? 251 : 192) - ((x - y + 64) % 4) * 9;
        data.set([v, v, v, 255], 4 * (x + 64 * y));
      }
    const weave = kit.track(new T.DataTexture(data, 64, 64));
    weave.wrapS = weave.wrapT = T.RepeatWrapping;
    weave.repeat.set(7, 3);
    weave.generateMipmaps = true;
    weave.minFilter = T.LinearMipmapLinearFilter;
    weave.magFilter = T.LinearFilter;
    weave.needsUpdate = true;
    const cloth = (color: string) =>
      kit.track(
        new T.MeshPhysicalMaterial({
          color,
          map: weave,
          bumpMap: weave,
          bumpScale: 0.002,
          roughness: 0.62,
          sheen: 0.35,
          sheenColor: new T.Color("#d79b98"),
        }),
      );
    return { red: cloth(paint), black: cloth(dark) };
  }
  const cloth = jet ? null : fabric();
  const parts: { group: T.Group; start: T.Vector3; delay: number }[] = [];
  const fins: T.Group[] = [];
  const flares: T.Mesh[] = [];
  const bone = (name: string) => hero.root.getObjectByName(name)!;
  const create = (name: string, delay: number) => {
    const group = new T.Group();
    bone(name).add(group);
    const a = parts.length * 2.4;
    parts.push({
      group,
      delay,
      start: new T.Vector3(
        Math.sin(a) * 5,
        1 + Math.cos(a) * 1.8,
        Math.cos(a) * 4,
      ),
    });
    group.visible = false;
    return group;
  };
  function shell(
    parent: T.Group,
    y: number,
    h: number,
    r: number,
    top: number,
    tint: string,
    depth = 1,
  ) {
    const m = kit.cylinder(parent, r, h, [0, y, 0], tint, jet ? 10 : 24, top);
    m.material = cloth
      ? tint === paint
        ? cloth.red
        : cloth.black
      : kit.finish(tint, "metal");
    m.scale.z = depth;
    return m;
  }
  const core = create("Spine", 0.29);
  shell(core, 0.14, 0.39, 0.236, 0.22, dark, 0.72);
  shell(core, 0.44, 0.36, 0.237, 0.32, paint, 0.72);
  shell(core, 0.64, 0.12, 0.31, 0.119, dark, 0.72);
  for (const side of [-1, 1]) {
    for (const face of [-1, 1]) {
      kit.box(
        core,
        [0.055, 0.29, 0.038],
        [side * 0.092, 0.45, face * 0.19],
        light,
        true,
      ).rotation.z = -side * 0.64;
    }
    const suffix = side > 0 ? ".L" : ".R";
    const thigh = create("Thigh" + suffix, 0.12);
    shell(thigh, -0.226, 0.46, 0.09, 0.115, dark);
    shell(thigh, -0.29, 0.19, 0.104, 0.117, paint);
    const boot = create("Shin" + suffix, side > 0 ? 0.02 : 0.07);
    shell(boot, -0.19, 0.45, 0.082, 0.107, paint);
    shell(boot, -0.09, 0.075, 0.117, 0.12, dark);
    kit.box(boot, [0.17, 0.13, 0.3], [0, -0.424, 0.056], dark);
    kit.box(boot, [0.17, 0.026, 0.31], [0, -0.48, 0.056], light, true);
    const arm = create("UpperArm" + suffix, 0.39);
    shell(arm, -0.14, 0.39, 0.079, 0.104, dark);
    shell(arm, -0.026, 0.177, 0.126, 0.108, paint);
    const glove = create("Forearm" + suffix, 0.5);
    shell(glove, -0.139, 0.33, 0.077, 0.098, paint);
    shell(glove, -0.229, 0.056, 0.09, 0.093, dark);
    kit.sphere(glove, 0.078, [0, -0.338, 0], dark).scale.y = 1.35;
    kit.box(
      glove,
      [0.024, 0.18, 0.056],
      [side * 0.082, -0.119, 0],
      light,
      true,
    );
    const pack = create("Spine", 0.57);
    if (jet) {
      const fin = new T.Group();
      pack.add(fin);
      fins.push(fin);
      fin.position.set(side * 0.19, 0.41, -0.245);
      fin.rotation.z = -side * 0.67;
      for (let i = 0; i < 3; i++) {
        const h = 0.77 - i * 0.145;
        const blade = kit.box(
          fin,
          [0.096, h, 0.104],
          [side * i * 0.115, h / 2 - 0.15 - i * 0.11, 0],
          i === 1 ? dark : paint,
        );
        blade.rotation.z = side * 0.09;
        kit.box(
          fin,
          [0.034, h * 0.8, 0.012],
          [side * i * 0.115, h / 2 - 0.15 - i * 0.11, -0.055],
          light,
          true,
        ).rotation.z = side * 0.09;
      }
      kit.cylinder(
        pack,
        0.099,
        0.34,
        [side * 0.17, 0.28, -0.22],
        dark,
        10,
        0.079,
      );
      for (const [parent, x, y, z] of [
        [pack, side * 0.17, 0.1, -0.22],
        [boot, 0, -0.5, 0],
      ] as const) {
        const flame = kit.cylinder(
          parent,
          0.002,
          0.65,
          [x, y - 0.32, z],
          light,
          10,
          0.073,
        );
        flame.material = kit.material(light, true);
        flares.push(flame);
      }
    } else {
      const reel = kit.cylinder(
        pack,
        0.125,
        0.09,
        [side * 0.138, 0.39, -0.213],
        dark,
        18,
      );
      reel.rotation.x = Math.PI / 2;
      const rim = new T.Mesh(
        kit.track(new T.TorusGeometry(0.086, 0.015, 6, 24)),
        kit.material(light, true),
      );
      rim.position.set(side * 0.138, 0.39, -0.266);
      pack.add(rim);
      for (let i = 0; i < 3; i++)
        kit.box(
          thigh,
          [0.026, 0.02, 0.145],
          [side * 0.088, -0.17 - i * 0.055, 0],
          light,
          true,
        ).rotation.x = 0.48;
    }
  }
  const helm = create("Head", 0.68);
  if (cloth) {
    const hood = kit.sphere(helm, 0.251, [0, 0.303, 0], paint);
    hood.scale.set(0.87, 1.17, 0.956);
    hood.material = cloth.red;
    const visor = kit.sphere(helm, 0.217, [0, 0.326, 0.082], dark);
    visor.scale.set(0.961, 0.399, 0.824);
    visor.material = kit.finish("#231b21", "glass");
    for (const side of [-1, 1]) {
      const band = kit.box(
        helm,
        [0.028, 0.165, 0.083],
        [side * 0.21, 0.303, 0.006],
        dark,
      );
      band.material = cloth.black;
      kit.box(
        helm,
        [0.016, 0.086, 0.032],
        [side * 0.225, 0.31, 0.008],
        light,
        true,
      );
    }
  } else {
    kit.sphere(helm, 0.26, [0, 0.315, 0], dark).scale.set(0.93, 1.1, 1);
    shell(helm, 0.47, 0.196, 0.255, 0.198, paint);
    shell(helm, 0.149, 0.18, 0.145, 0.235, paint);
    kit
      .sphere(helm, 0.235, [0, 0.333, 0.062], light)
      .scale.set(1.03, 0.32, 0.98);
  }
  let assembled = false;
  return (progress: number, flying: boolean, t: number, dt = 1 / 60) => {
    if (!assembled || progress !== 1)
      for (const part of parts) {
        const u = T.MathUtils.smoothstep(
          progress,
          part.delay,
          part.delay + 0.32,
        );
        part.group.visible = u > 0;
        if (u <= 0) continue;
        part.group.position.copy(part.start).multiplyScalar(1 - u);
        part.group.rotation.y = (1 - u) * Math.PI;
        part.group.scale.setScalar(0.35 + 0.65 * u);
      }
    assembled = progress === 1;
    for (const fin of fins) {
      const spread = flying ? 1.13 : 0.56;
      fin.rotation.z +=
        (-Math.sign(fin.position.x) * spread - fin.rotation.z) * (1 - Math.exp(-12 * dt));
    }
    for (const f of flares) {
      f.visible = flying;
      f.scale.y = 0.92 + 0.15 * Math.sin(t * 28);
    }
  };
}

export function suitKit(scene: T.Scene, kit: SceneKit, hero: Character) {
  const clothes: T.Mesh[] = [];
  hero.root.traverse((o) => {
    if (o instanceof T.Mesh) clothes.push(o);
  });
  const kits = {
    kestrel: armor(kit, hero, "kestrel"),
    loom: armor(kit, hero, "loom"),
  };
  const marker = new T.Group();
  scene.add(marker);
  const pulse = kit.track(new T.MeshBasicMaterial({ color: 0xffffff }));
  const ring = new T.Mesh(
    kit.track(new T.TorusGeometry(1, 0.044, 8, 40)),
    pulse,
  );
  ring.rotation.x = Math.PI / 2;
  marker.add(ring);
  const shard = new T.Mesh(kit.track(new T.OctahedronGeometry(0.39)), pulse);
  marker.add(shard);
  marker.visible = false;
  const cable = new T.Mesh(
    kit.track(new T.CylinderGeometry(0.022, 0.022, 1, 6)),
    kit.material("#ffd084", true),
  );
  scene.add(cable);
  cable.visible = false;
  const up = new T.Vector3(0, 1, 0),
    hand = new T.Vector3(),
    line = new T.Vector3();
  const downAxis = new T.Vector3(0, -1, 0);
  const grips = [".R", ".L"].map((suffix) => ({
    shoulder: hero.root.getObjectByName("UpperArm" + suffix)!,
    forearm: hero.root.getObjectByName("Forearm" + suffix)!,
  }));
  let climbPhase = 0;
  const spine = hero.root.getObjectByName("Spine")!;
  let hunt: Suit | null = null,
    step = 0,
    rig: Traversal | null = null,
    progress = 0,
    clock = 0;
  const unlocked = new Set<Suit>();
  try {
    for (const id of JSON.parse(localStorage.getItem(storageKey) ?? "[]"))
      if (id === "loom" || id === "kestrel") unlocked.add(id);
  } catch {}
  const target = () => (hunt ? routes[hunt][step] : null);
  let cue: HTMLAudioElement | undefined;
  let muted = false;
  function stopCue() {
    cue?.pause();
    cue = undefined;
  }
  function pause(value: boolean) {
    if (value) cue?.pause();
    else if (cue && !cue.ended) void cue.play().catch(() => {});
  }
  const touches = new Set<Command>();
  function clear() {
    stopCue();
    const safe = rig?.safe;
    hunt = null;
    rig = null;
    step = 0;
    progress = 0;
    touches.clear();
    marker.visible = cable.visible = false;
    for (const item of clothes) item.visible = true;
    for (const render of Object.values(kits)) render(0, false, 0);
    hero.root.rotation.x = hero.root.rotation.z = 0;
    return safe;
  }
  function equip(id: Suit, p: CityPoint) {
    clear();
    rig = new Traversal(p, id);
    if (!muted) {
      cue = new Audio("/audio/" + id + ".mp3");
      cue.volume = 0.52;
      void cue.play().catch(() => {});
    }
    unlocked.add(id);
    try {
      localStorage.setItem(storageKey, JSON.stringify(Array.from(unlocked)));
    } catch {}
  }
  function command(cmd: Command, p: CityPoint, pressed = true) {
    if (cmd === "mute") {
      muted = !muted;
      if (muted) stopCue();
      return;
    }
    if (!pressed) {
      touches.delete(cmd);
      return;
    }
    if (cmd === "kestrel" || cmd === "loom") {
      if (rig) return;
      if (unlocked.has(cmd)) equip(cmd, p);
      else {
        hunt = cmd;
        step = 0;
        pulse.color.set(colors[cmd][2]);
      }
    } else if (cmd === "wall" && rig && progress === 1) rig.toggleWall();
    else if (cmd === "primary" || cmd === "down") touches.add(cmd);
  }
  function scan(p: CityPoint, dt: number, enabled: boolean) {
    clock += dt;
    marker.visible = !!hunt && enabled;
    if (!hunt || !enabled) return;
    const goal = routes[hunt][step];
    marker.position.set(goal.x, 0.16, goal.z);
    shard.position.y = 1.3 + 0.22 * Math.sin(clock * 3);
    shard.rotation.y = clock * 2;
    shard.scale.y = step === 2 ? 2 : 1.4;
    ring.scale.setScalar(1.18 + 0.13 * Math.sin(clock * 4));
    if (dt && Math.hypot(goal.x - p.x, goal.z - p.z) < 1.75) {
      if (step === 2) equip(hunt, p);
      else step++;
    }
  }
  function status(): SuitStatus {
    const state = !rig
      ? ""
      : progress < 1
        ? "Assembling"
        : rig.mantle
          ? "Pulling up"
          : rig.grounded && rig.y > 0
            ? "Rooftop"
            : rig.wall
              ? "Climbing"
              : rig.anchor
                ? "Swinging"
                : rig.suit === "loom"
                  ? nearestFace(rig, rig.y)
                    ? "Wall in reach"
                    : "Find a wall"
                  : rig.y > 0
                    ? "Cruising"
                    : "Ready";
    return {
      target: target(),
      hunt,
      step,
      muted,
      unlocked: Array.from(unlocked),
      suit: rig?.suit ?? null,
      altitude: Math.round(rig?.y ?? 0),
      state,
      progress,
    };
  }
  function advance(
    dt: number,
    raw: CityPoint,
    angle: number,
    keys: Set<string>,
    reduced: boolean,
  ) {
    const body = rig!;
    const oldProgress = progress;
    progress = reduced ? 1 : Math.min(1, progress + dt / 2.1);
    const dir = { x: -Math.sin(angle), z: -Math.cos(angle) };
    const norm = Math.max(1, Math.hypot(raw.x, raw.z));
    const input = body.wall
      ? raw
      : {
          x: (-dir.z * raw.x - dir.x * raw.z) / norm,
          z: (dir.x * raw.x - dir.z * raw.z) / norm,
        };
    if (progress === 1 && dt)
      body.advance(
        dt,
        input,
        dir,
        keys.has(" ") || touches.has("primary"),
        keys.has("shift") || touches.has("down"),
      );
    if (oldProgress < 0.85 && progress >= 0.85)
      for (const item of clothes) item.visible = false;
    const airborne = !body.grounded && !body.wall && !body.mantle;
    kits[body.suit](progress, body.suit === "kestrel" && airborne, clock, dt);
    const speed = Math.hypot(body.vx, body.vz);
    hero.animate(
      reduced ? 0 : dt,
      reduced
        ? 0
        : body.wall
          ? Math.min(norm, Math.hypot(raw.x, raw.z))
          : !body.grounded
            ? 0
            : Math.min(1, speed / 6),
      false,
      reduced ? 0 : clock,
    );
    hero.root.rotation.order = "YXZ";
    const jet = body.suit === "kestrel";
    const cruise = T.MathUtils.smoothstep(speed, 1, 17);
    const pull = body.mantle ? Math.sin(Math.PI * body.mantle.t) : 0;
    const pitch = airborne
      ? jet
        ? cruise * T.MathUtils.clamp(1.24 - body.vy * 0.038, 0.7, 1.45)
        : -0.18 - body.vy * 0.026
      : pull * 0.63;
    const blend = reduced ? 1 : 1 - Math.exp(-dt * 9);
    hero.root.rotation.x += (pitch - hero.root.rotation.x) * blend;
    const yaw = hero.root.rotation.y;
    const bank =
      airborne && !reduced
        ? T.MathUtils.clamp(
            (body.vz * Math.sin(yaw) - body.vx * Math.cos(yaw)) * 0.06,
            -0.46,
            0.46,
          )
        : 0;
    hero.root.rotation.z += (bank - hero.root.rotation.z) * blend;
    if (body.wall)
      hero.root.rotation.y =
        body.wall.axis === "x"
          ? (-body.wall.sign * Math.PI) / 2
          : body.wall.sign > 0
            ? Math.PI
            : 0;
    else if (speed > 0.25) {
      const turn = Math.atan2(body.vx, body.vz) - hero.root.rotation.y;
      hero.root.rotation.y +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 10));
    }
    if (airborne) {
      hero.head.rotation.x = -hero.root.rotation.x * 0.68;
      hero.head.rotation.y = 0;
      spine.rotation.x = jet ? 0.04 : 0.16;
      grips.forEach(({ shoulder, forearm }, i) => {
        const leg = hero.legs[i];
        const tuck = T.MathUtils.clamp(0.55 + body.vy * 0.045, 0.15, 1);
        leg.hip.rotation.x = jet ? -0.1 : -tuck * (i ? 1.25 : 0.6);
        leg.knee.rotation.x = jet
          ? i
            ? 0.12
            : 0.28
          : 0.45 + tuck * (i ? 0.95 : 0.45);
        shoulder.rotation.z = (i ? 1 : -1) * (jet ? 0.29 : 0.83);
        shoulder.rotation.x = jet ? 0.22 + 0.16 * cruise : 0.68;
        forearm.rotation.x = jet ? -0.12 : -0.54;
      });
    }
    if (body.mantle) {
      grips.forEach(({ shoulder, forearm }, i) => {
        shoulder.rotation.x = -1.6 * (1 - body.mantle!.t);
        forearm.rotation.x = -pull;
        hero.legs[i].hip.rotation.x = -pull * (i ? 0.5 : 1.5);
        hero.legs[i].knee.rotation.x = pull * 1.2;
      });
    }
    if (body.wall) {
      if (!reduced)
        climbPhase += dt * 9 * Math.min(1, Math.hypot(raw.x, raw.z));
      grips.forEach(({ shoulder, forearm }, i) => {
        const reach = Math.sin(climbPhase) * (i ? 1 : -1);
        shoulder.rotation.x = -1.66 - 0.65 * reach;
        forearm.rotation.x = -1.45 + 0.64 * reach;
        const leg = hero.legs[i];
        leg.hip.rotation.x = -1.01 + 0.44 * reach;
        leg.knee.rotation.x = 1.15 - 0.61 * reach;
      });
    }
    cable.visible = !!body.anchor;
  }
  function drawCable() {
    if (!rig?.anchor) return;
    const { shoulder, forearm } = grips[rig.casts % 2];
    shoulder.parent!.worldToLocal(line.copy(rig.anchor));
    shoulder.quaternion.setFromUnitVectors(
      downAxis,
      line.sub(shoulder.position).normalize(),
    );
    forearm.rotation.set(-0.08, 0, 0);
    hand.set(0, -0.34, 0);
    forearm.localToWorld(hand);
    line.copy(rig.anchor).sub(hand);
    cable.position.copy(hand).addScaledVector(line, 0.5);
    cable.scale.y = line.length();
    cable.quaternion.setFromUnitVectors(up, line.normalize());
  }
  return {
    get rig() {
      return rig;
    },
    get hunting() {
      return !!hunt;
    },
    clear,
    command,
    scan,
    status,
    advance,
    pause,
    drawCable,
    blur: () => touches.clear(),
  };
}
