import { boatPose } from "@/lib/valley-motion";
import * as THREE from "three";
import type { SceneKit } from "./scene-kit";
import {
  activities,
  approachProgress,
  type ActivityId,
} from "@/lib/city-activities";

export function createActivities(
  city: THREE.Group,
  kit: SceneKit,
  plane: THREE.Group,
  boat: THREE.Group,
  gondola: THREE.Group,
  asphalt?: THREE.MeshStandardMaterial,
) {
  const swing = new THREE.Group();
  swing.userData.action = "ride:swing";
  swing.position.set(29, 0, 37);
  city.add(swing);
  for (const x of [-1, 1])
    for (const z of [-0.6, 0.6]) {
      const leg = kit.box(swing, [0.12, 3.7, 0.12], [x, 1.9, z], "#765e4e");
      leg.rotation.x = z > 0 ? 0.15 : -0.15;
    }
  kit.box(swing, [2.5, 0.18, 0.2], [0, 3.7, 0], "#765e4e");
  const pivot = new THREE.Group();
  pivot.position.y = 3.6;
  pivot.userData.batch = "live";
  swing.add(pivot);
  for (const x of [-0.6, 0.6])
    kit.box(pivot, [0.035, 2.7, 0.035], [x, -1.35, 0], "#d7caa5");
  kit.box(pivot, [1.5, 0.12, 0.55], [0, -2.7, 0], "#b48660");
  const seat = new THREE.Object3D();
  seat.position.set(0, -2.55, 0);
  pivot.add(seat);
  // The west strip and its footbridge sit outside the perimeter road.
  const strip = -63;
  const pavement = kit.box(city, [13, 1.6, 60], [strip, -0.55, 0], "#45475a");
  if (asphalt) pavement.material = asphalt;
  kit.box(city, [9, 1.5, 4], [-53, -0.5, -20], "#998780");
  for (const sign of [-1, 1]) {
    kit.box(city, [0.14, 0.04, 58], [strip + sign * 5.8, 0.27, 0], "#f8f2db");
    for (let z = -28; z <= 28; z += 4)
      kit.box(
        city,
        [0.22, 0.16, 0.24],
        [strip + sign * 6, 0.36, z],
        "#ffdb87",
        true,
      );
    for (let x = -4; x <= 4; x++)
      kit.box(city, [0.46, 0.035, 3], [strip + x, 0.28, sign * 26], "#fff4de");
  }
  for (const side of [-1, 1]) {
    kit.box(city, [9, 0.04, 0.1], [-53, 0.27, -20 + side * 1.72], "#ffb53e");
    for (let j = 0; j < 5; j++) {
      kit.box(
        city,
        [0.25, 0.045, 0.85],
        [strip + side * 4, 0.28, -18 + j * 2],
        "#fff5de",
      );
      kit.box(
        city,
        [0.18, 0.08, 0.18],
        [strip + side * (1 + j), 0.33, -29],
        "#6cfcba",
        true,
      );
      kit.box(
        city,
        [0.18, 0.08, 0.18],
        [strip + side * (1 + j), 0.33, 29],
        "#ff4635",
        true,
      );
    }
    kit.box(
      city,
      [0.65, 0.04, 3.5],
      [strip + side * 2.9, 0.28, -12],
      "#fff5de",
    );
  }
  // Runway 18, read from the north approach.
  for (const x of [1, -0.4, -1.6])
    kit.box(city, [0.27, 0.04, 2.9], [strip + x, 0.28, -22], "#fff5de");
  for (const z of [-23.32, -22, -20.68])
    kit.box(city, [1.2, 0.04, 0.26], [strip - 1, 0.28, z], "#fff5de");
  for (let z = -17; z <= 22; z += 5)
    kit.box(city, [0.27, 0.04, 2.6], [strip, 0.28, z], "#fff7df");
  kit.label(city, "WEST RUNWAY", [-52, 3, -20], "#ffe7ae", 5);
  kit.label(city, "EAST PIER", [50, 3, 40], "#b9fce6", 4);
  let approach = false,
    parked = false,
    rollout = false,
    missed = false,
    departed = false;
  function lineUp() {
    if (!manual) return;
    const air = id === "plane";
    approach = true;
    parked = rollout = missed = false;
    departed = true;
    airborne = air;
    bank = climb = 0;
    speed = air ? 11 : 0;
    yaw = air ? 0 : -Math.PI / 2;
    position.set(air ? strip : 85, air ? 18 : 0, air ? -82 : 40);
  }
  let manual = false,
    speed = 0,
    yaw = 0,
    bank = 0,
    airborne = false,
    climb = 0;
  const position = new THREE.Vector3();
  const limit = THREE.MathUtils.clamp;
  // A boat may slide along the coast, but never cut through land, runway or pier.
  function water(x: number, z: number) {
    return (
      Math.max(Math.abs(x), Math.abs(z)) > 59 &&
      !(x > 0 && x < 60.6 && Math.abs(z - 40) < 4) &&
      !(x < -56 && x > -73 && Math.abs(z) < 33) &&
      !(Math.abs(x - 8) < 5 && z > 0 && z < 67) &&
      Math.hypot(x, z) < 175
    );
  }
  function drive(dt: number, air: boolean, steer: number, throttle: number) {
    const damp = THREE.MathUtils.damp;
    if (parked) {
      if (throttle <= 0) return;
      parked = approach = rollout = departed = false;
      if (air) {
        position.set(strip, 1.22, -20);
        yaw = 0;
      } else yaw = Math.PI / 2;
    }
    // Enter final directly by flying south down the extended centreline.
    if (
      air &&
      airborne &&
      !approach &&
      position.z < -36 &&
      position.z > -115 &&
      Math.abs(position.x - strip) < 4 &&
      Math.cos(yaw) > 0.97 &&
      throttle < 0
    ) {
      approach = true;
      missed = false;
      speed = 11;
      yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    }
    if (air && approach) {
      const aligned =
        Math.abs(position.x - strip) < 2.5 && Math.abs(yaw) < 0.25;
      if (rollout) {
        speed = Math.max(0, speed - dt * (throttle < 0 ? 9 : 2));
        position.z += speed * dt;
        if (speed === 0) parked = true;
      } else {
        yaw = limit(yaw - steer * dt * 0.48, -0.55, 0.55);
        bank = damp(bank, steer * 0.18, 6, dt);
        position.x += Math.sin(yaw) * speed * dt;
        position.z += Math.cos(yaw) * speed * dt;
        climb = damp(climb, throttle * 3.6, 7, dt);
        position.y = limit(
          position.y + climb * dt,
          position.z < -27 ? 3 : 1.22,
          66,
        );
        if (
          aligned &&
          position.z >= -27 &&
          position.z < 12 &&
          position.y <= 1.23
        ) {
          rollout = true;
          airborne = false;
          bank = climb = yaw = 0;
          position.y = 1.22;
        }
      }
      if (
        (!aligned && position.z >= -27) ||
        Math.abs(position.x - strip) > 6 ||
        (!rollout && position.z >= 12) ||
        position.z > 25
      ) {
        approach = rollout = false;
        airborne = missed = true;
        climb = 9;
      }
      return;
    }
    if (air) {
      if (!airborne) {
        speed = limit(
          speed + dt * (throttle > 0 ? 10 * throttle : throttle < 0 ? -12 : -3),
          0,
          18,
        );
        if (speed >= 14 || position.z > 12) airborne = true;
      }
      if (airborne) {
        speed = damp(speed, 19, 2, dt);
        // Automatic clearance on departure and near the skyline.
        const clearance = limit(
          (86 - Math.max(Math.abs(position.x), Math.abs(position.z))) / 28,
          0,
          1,
        );
        const floor = 6 + clearance * 28;
        const desired =
          position.y <= floor
            ? Math.max(throttle * 11, limit((floor - position.y) * 2, 0, 12))
            : throttle * 11;
        climb = damp(climb, desired, 5, dt);
        position.y = limit(position.y + climb * dt, 1.22, 66);
      }
    } else
      speed = damp(
        speed,
        throttle * (approach ? 3.5 : throttle < 0 ? 5 : 12),
        approach ? 4 : throttle === 0 ? 1.35 : 2,
        dt,
      );
    const turn = air && position.y < 20 ? 0 : steer;
    bank = damp(bank, turn * (air ? 0.52 : 0.1), 5, dt);
    yaw -= turn * dt * (air ? 1.05 : 1.55);
    const insideSlip =
      !air &&
      position.x < 65 &&
      position.x > 55 &&
      Math.abs(position.z - 40) < 1.9;
    if (insideSlip) yaw = ((Math.sin(yaw) > 0 ? 1 : -1) * Math.PI) / 2;
    const x = position.x + Math.sin(yaw) * speed * dt;
    const z = position.z + Math.cos(yaw) * speed * dt;
    if (air) {
      position.x = x;
      position.z = z;
      // Turn back gradually before the island disappears into the fog.
      if (Math.hypot(x, z) > 130) {
        const diff = Math.atan2(-x, -z) - yaw;
        yaw += limit(
          Math.atan2(Math.sin(diff), Math.cos(diff)),
          -2 * dt,
          2 * dt,
        );
      }
    } else {
      const fits = (px: number, pz: number) =>
        water(px, pz) &&
        !(
          px < 65 &&
          px > 55 &&
          Math.abs(pz - 40) < 5 &&
          (Math.abs(pz - 40) > 0.75 || Math.abs(Math.sin(yaw)) < 0.93)
        );

      if (fits(x, position.z)) position.x = x;
      if (fits(position.x, z)) position.z = z;
      const range = Math.hypot(position.x - 60.7, position.z - 40);
      if (range > 6) departed = true;
      if (
        departed &&
        range < 1.65 &&
        Math.abs(speed) < 0.95 &&
        Math.abs(Math.sin(yaw)) > 0.91
      ) {
        parked = true;
        speed = bank = 0;
      }
    }
  }
  kit.box(city, [1.25, 0.25, 1.3], [-21, 0.35, 38.4], "#d49a9f");
  kit.box(city, [1.25, 0.8, 0.18], [-21, 0.7, 38.9], "#d49a9f");
  let id: ActivityId | null = null,
    stage: "calling" | "ready" | "riding" = "riding",
    seconds = 0;
  let passenger = false;
  let origin = new THREE.Vector3();
  const target = new THREE.Vector3(),
    eye = new THREE.Vector3();
  function start(next: ActivityId) {
    id = next;
    seconds = 0;
    passenger = false;
    approach = parked = rollout = missed = departed = false;
    manual = false;
    airborne = false;
    speed = bank = climb = 0;
    yaw = id === "plane" ? 0 : Math.PI / 2;
    position.set(
      id === "plane" ? strip : 60.7,
      id === "plane" ? 1.22 : 0,
      id === "plane" ? -20 : 40,
    );
    stage = next === "plane" || next === "boat" ? "calling" : "riding";
    origin = (next === "plane" ? plane : boat).position.clone();
  }
  function update(
    delta: number,
    reducedMotion = false,
    input = { x: 0, z: 0 },
  ) {
    if (!id) return null;
    if (reducedMotion && !manual) {
      if (stage === "calling") seconds = 5;
      else if (stage === "riding" && (id === "plane" || id === "boat"))
        seconds = Math.max(seconds, 8);
    } else seconds += delta;
    const vehicle = id === "plane" ? plane : boat;
    const dock = new THREE.Vector3(
      id === "plane" ? strip : 60.7,
      id === "plane" ? 1.22 : 0,
      id === "plane" ? -20 : 40,
    );
    if (id === "plane" || id === "boat") {
      if (stage !== "riding") {
        const progress = approachProgress(seconds);
        if (id === "boat" && seconds < 4) {
          const startAngle = Math.atan2(origin.z, origin.x),
            endAngle = Math.atan2(40, 72);
          const arc = Math.atan2(
            Math.sin(endAngle - startAngle),
            Math.cos(endAngle - startAngle),
          );
          const t = approachProgress(seconds * 1.25);
          const angle = startAngle + arc * t;
          const radius = THREE.MathUtils.lerp(
            Math.max(82, Math.hypot(origin.x, origin.z)),
            Math.hypot(72, 40),
            t,
          );
          vehicle.position.set(
            Math.cos(angle) * radius,
            0,
            Math.sin(angle) * radius,
          );
        } else if (id === "boat") {
          vehicle.position.lerpVectors(
            new THREE.Vector3(72, 0, 40),
            dock,
            approachProgress((seconds - 4) * 5),
          );
        } else {
          vehicle.position.lerpVectors(origin, dock, progress);
          vehicle.position.y += Math.sin(progress * Math.PI) * 20;
        }
        vehicle.rotation.set(0, id === "plane" ? 0 : Math.PI / 2, 0);
        if (seconds >= 5) stage = "ready";
        target.copy(dock);
        eye
          .copy(dock)
          .add(
            id === "plane"
              ? new THREE.Vector3(-8, 5, -10)
              : new THREE.Vector3(8, 5, 10),
          );
      } else if (manual) {
        const air = id === "plane";
        drive(delta, air, limit(input.x, -1, 1), limit(-input.z, -1, 1));
        vehicle.position.copy(position);
        vehicle.rotation.set(
          air ? -climb * 0.031 : 0,
          yaw,
          reducedMotion ? 0 : bank,
          "YXZ",
        );
        const distance = air ? 10 : 9;
        target.copy(position);
        target.y += air ? 0.6 : 1;
        eye
          .copy(target)
          .add(
            new THREE.Vector3(
              -Math.sin(yaw) * distance,
              air ? 4.6 : 3.8,
              -Math.cos(yaw) * distance,
            ),
          );
      } else {
        // Ease away from the dock into a broad, continuous scenic loop.
        const a = seconds * (id === "plane" ? 0.06 : 0.035);
        const cruise = boatPose(seconds, 0);
        const path =
          id === "plane"
            ? new THREE.Vector3(
                -Math.cos(a) * 80,
                32 + Math.sin(a * 2) * 4,
                Math.sin(a) * 80,
              )
            : new THREE.Vector3(cruise.x, 0, cruise.z);
        vehicle.position.lerpVectors(dock, path, approachProgress(seconds));
        vehicle.rotation.set(
          0,
          id === "plane" ? a : cruise.heading,
          id === "plane" ? -0.08 : 0,
        );
        target.copy(vehicle.position).add(new THREE.Vector3(0, 0.8, 0));
        eye
          .copy(target)
          .add(
            id === "plane"
              ? new THREE.Vector3(-Math.cos(a) * 18, 9, Math.sin(a) * 18)
              : new THREE.Vector3(
                  -Math.sin(cruise.heading) * 8,
                  3.4,
                  -Math.cos(cruise.heading) * 8,
                ),
          );
      }
    } else if (id === "swing") {
      pivot.rotation.x = Math.sin(seconds * 1.5) * 0.45;
      swing.updateMatrixWorld(true);
      seat.getWorldPosition(target);
      eye.copy(target).add(new THREE.Vector3(4, 2.5, 6));
    } else if (id === "ferris") {
      gondola.updateWorldMatrix(true, false);
      gondola.getWorldPosition(target);
      target.y -= 0.85;
      eye.copy(target).add(new THREE.Vector3(3, 1.8, -5));
    } else {
      target.set(-23, 4, 30.5);
      eye.set(-21, 1.65, 38.8);
    }
    if (id === "boat") vehicle.position.y = -0.22;
    const wake = boat.getObjectByName("wake");
    if (id === "boat" && wake)
      wake.visible = stage === "riding" && (!manual || Math.abs(speed) > 1);
    const person =
      id === "cinema"
        ? new THREE.Vector3(-21, -0.25, 38.4)
        : target.clone().add(new THREE.Vector3(0, -0.83, 0));
    if ((id === "plane" || id === "boat") && stage !== "riding")
      person.set(id === "plane" ? -58 : 56, 0.25, id === "plane" ? -20 : 40);
    if (id === "boat" && stage === "riding") {
      person.copy(boat.localToWorld(new THREE.Vector3(0.43, 0.02, 0.05)));
    }
    if (passenger && stage === "riding" && (id === "plane" || id === "boat")) {
      eye.copy(
        vehicle.localToWorld(
          new THREE.Vector3(
            id === "plane" ? 0.7 : 0.65,
            id === "plane" ? 2.4 : 1.7,
            1.3,
          ),
        ),
      );
      if (manual)
        target.copy(vehicle.localToWorld(new THREE.Vector3(0, 1.2, 24)));
      else target.set(0, id === "plane" ? 8 : 2, 0);
    }
    return {
      id,
      stage,
      passenger,
      guidance: parked
        ? id === "plane"
          ? "Landed · W to restart on runway"
          : "Moored · W to cast off"
        : rollout
          ? "Touchdown · Hold S or pull back to brake"
          : approach && id === "plane"
            ? "Final · " +
              Math.max(0, Math.round(-27 - position.z)) +
              " m to threshold · Hold S or pull back to descend and brake. A/D steer."
            : missed
              ? "Go-around · Retry final or keep flying"
              : id === "boat" && (approach || departed)
                ? "Pier " +
                  Math.round(Math.hypot(position.x - 60.7, position.z - 40)) +
                  " m · Line up between the lights. Release at 1 m to moor."
                : "",
      manual,
      speed,
      airborne,
      altitude: position.y,
      target,
      eye,
      person,
      heading: id === "boat" ? boat.rotation.y : id === "cinema" ? Math.PI : 0,
      label: activities.find((a) => a.id === id)!.name,
    };
  }
  return {
    start,
    lineUp,
    update,
    toggleView() {
      passenger = !passenger;
    },
    board(control = false) {
      if (stage === "ready") {
        manual = control;
        stage = "riding";
        seconds = 0;
      }
    },
    stop() {
      id = null;
      pivot.rotation.x = 0;
    },
  };
}
