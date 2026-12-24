import * as THREE from "three";
import type { SceneKit } from "./scene-kit";
// Each spark is a head and a tail: the same flight, drawn again a moment earlier and smaller.
const bursts = 9, sparks = 70, tail = 9, life = 2.2, spacing = 0.42;
// One draw call: every spark's flight is worked out on the graphics card from its burst time.
export function createFireworks(scene: THREE.Scene, kit: SceneKit) {
  const count = bursts * sparks * tail;
  const centre = new Float32Array(count * 3), velocity = new Float32Array(count * 3), colour = new Float32Array(count * 3), birth = new Float32Array(count), lag = new Float32Array(count);
  const direction = new THREE.Vector3(), paint = new THREE.Color();
  const palette = ["#ffc861", "#ff7a59", "#5fe3ff", "#ff9fc7", "#8bffb0"];
  for (let i = 0; i < count; i++) {
    const spark = Math.floor(i / tail), burst = Math.floor(spark / sparks);
    lag[i] = i % tail;
    // Even points on a sphere, thrown a little unevenly.
    const y = 1 - (2 * ((spark % sparks) + 0.5)) / sparks, angle = spark * 2.39996, reach = Math.sqrt(1 - y * y);
    direction.set(Math.cos(angle) * reach, y, Math.sin(angle) * reach).multiplyScalar(15 + (spark % 5) * 1.6);
    // Across the upper half of the picture, sixty metres away.
    centre.set([((burst * 7) % 9) * 7 - 28, 7 + ((burst * 5) % 7) * 2.3, ((burst * 4) % 5) * 3 - 66], i * 3);
    direction.toArray(velocity, i * 3);
    paint.set(palette[burst % palette.length]).lerp(new THREE.Color("#fff6dd"), lag[i] ? 0.1 : 0.7).toArray(colour, i * 3);
    birth[i] = burst * spacing;
  }
  const geometry = kit.track(new THREE.BufferGeometry());
  geometry.setAttribute("position", new THREE.BufferAttribute(centre, 3));
  geometry.setAttribute("aVelocity", new THREE.BufferAttribute(velocity, 3));
  geometry.setAttribute("aColour", new THREE.BufferAttribute(colour, 3));
  geometry.setAttribute("aBirth", new THREE.BufferAttribute(birth, 1));
  geometry.setAttribute("aLag", new THREE.BufferAttribute(lag, 1));
  const material = kit.track(new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScale: { value: 1 }, uSpread: { value: 1 } },
    vertexShader: `attribute vec3 aVelocity, aColour; attribute float aBirth, aLag; uniform float uTime, uScale, uSpread; varying vec4 vColour;
void main() {
  float age = uTime - aBirth - aLag * 0.028, fade = 1.0 - age / ${life.toFixed(1)};
  vec3 at = position * vec3(uSpread, 1.0, 1.0) + aVelocity * (1.0 - exp(-2.4 * age)) / 2.4 - vec3(0.0, 0.9 * age * age, 0.0);
  vec4 view = modelViewMatrix * vec4(at, 1.0);
  bool lit = age > 0.0 && fade > 0.0;
  vColour = vec4(aColour, lit ? smoothstep(0.0, 0.5, fade) * (1.0 - aLag / 10.0) : 0.0);
  gl_PointSize = lit ? max(1.5, uScale * 0.34 * (1.0 - aLag / 14.0) / -view.z) : 0.0;
  gl_Position = lit ? projectionMatrix * view : vec4(2.0, 2.0, 2.0, 1.0);
}`,
    fragmentShader: `varying vec4 vColour;
void main() {
  float edge = 1.0 - smoothstep(0.25, 0.5, length(gl_PointCoord - 0.5));
  gl_FragColor = vec4(vColour.rgb, vColour.a * edge);
  #include <colorspace_fragment>
}`,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  }));
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.visible = false;
  points.renderOrder = 9;
  scene.add(points);
  return {
    // Bursts open inside the picture, wherever the camera points and however narrow the screen is.
    launch(camera: THREE.PerspectiveCamera) {
      points.position.copy(camera.position);
      points.quaternion.copy(camera.quaternion);
      material.uniforms.uSpread.value = Math.min(1, camera.aspect / 1.5);
      material.uniforms.uTime.value = 0;
      points.visible = true;
    },
    update(delta: number, height: number, camera: THREE.PerspectiveCamera) {
      if (!points.visible) return;
      material.uniforms.uTime.value += delta;
      material.uniforms.uScale.value = height / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      points.visible = material.uniforms.uTime.value < bursts * spacing + life;
    },
  };
}
