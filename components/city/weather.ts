import * as THREE from "three";
import type { SceneKit } from "./scene-kit";
const drops = 2600;
// Rain as falling streaks in one draw call. The vertex shader keeps the box of rain
// centred on the camera, so there is nothing to update or upload per frame.
export function createWeather(scene: THREE.Scene, kit: SceneKit) {
  const { world } = kit;
  const seeds = new Float32Array(drops * 2 * 3), ends = new Float32Array(drops * 2);
  for (let i = 0; i < drops; i++) {
    const seed = [(i * 0.618034) % 1, (i * 0.754878) % 1, (i * 0.569841) % 1];
    seeds.set(seed, i * 6);
    seeds.set(seed, i * 6 + 3);
    ends[i * 2 + 1] = 1;
  }
  const geometry = kit.track(new THREE.BufferGeometry());
  geometry.setAttribute("position", new THREE.BufferAttribute(seeds, 3));
  geometry.setAttribute("tail", new THREE.BufferAttribute(ends, 1));
  const rain = new THREE.LineSegments(
    geometry,
    kit.track(
      new THREE.ShaderMaterial({
        uniforms: { uTime: world.time, uRain: world.rain, uHorizon: world.horizon },
        transparent: true,
        depthWrite: false,
        vertexShader: `attribute float tail; uniform float uTime, uRain; varying float vAlpha;
void main() {
  vec3 size = vec3(34., 22., 34.);
  float speed = 17. + 6. * position.y;
  vec3 at = position * size + vec3(uTime * 2.4, -uTime * speed, uTime * .9);
  at = mod(at - cameraPosition, size) - size * .5 + cameraPosition;
  at += tail * vec3(-.09, .72, -.035) * (.8 + .5 * position.x);
  float away = length(at - cameraPosition);
  vAlpha = uRain * (.85 - .5 * tail) * smoothstep(1.2, 3.5, away) * (1. - smoothstep(9., 17., away)) * step(.12, at.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
}`,
        fragmentShader: `uniform vec3 uHorizon; varying float vAlpha;
void main() {
  gl_FragColor = vec4(uHorizon * .8 + vec3(.2, .24, .28), vAlpha);
  #include <colorspace_fragment>
}`,
      }),
    ),
  );
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);
  return (falling: boolean) => {
    rain.visible = falling && world.rain.value > 0.02;
    geometry.setDrawRange(0, Math.round(drops * Math.min(1, 0.25 + world.rain.value)) * 2);
  };
}
