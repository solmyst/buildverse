import * as THREE from "three";
import type { SceneKit } from "./scene-kit";
// Day (0) → sunset (0.5) → night (1) keyframes for the sky and the lighting.
const key = (top: string, horizon: string, sun: string, elevation: number, ambient: number, light: number, env: number) => ({
  top: new THREE.Color(top),
  horizon: new THREE.Color(horizon),
  sun: new THREE.Color(sun),
  elevation,
  ambient,
  light,
  env,
});
const keys = [
  key("#498fc8", "#ffe4c6", "#fff1d6", 0.85, 1.47, 3.28, 0.52),
  key("#5f619c", "#eeb287", "#ffb274", 0.27, 1.0, 3.9, 0.38),
  key("#050c1a", "#16304a", "#a9c0ff", 0.6, 0.66, 0.92, 0.17),
];
// Storm light: the same time of day with the colour drained and the sun behind cloud.
const stormDay = new THREE.Color("#707c85"), stormNight = new THREE.Color("#141c26");
const flashColor = new THREE.Color("#b9c8e8");
// The sun gives way to the moon here. The light is at zero for the handover,
// because its direction jumps to the other side of the sky.
const handover = 0.75;
export function createSky(scene: THREE.Scene, kit: SceneKit) {
  const { world } = kit;
  const uniforms = {
    daylight: { value: 1 },
    top: world.top,
    horizon: world.horizon,
    sunColor: world.sunColor,
    sunDirection: world.sunDirection,
    uTime: world.time,
    uNight: world.night,
    glow: { value: 1 },
    disc: { value: 1 },
    moon: { value: 0 },
    overcast: { value: 0 },
  };
  const dome = new THREE.Mesh(
    kit.track(new THREE.SphereGeometry(450, 32, 16)),
    kit.track(
      new THREE.ShaderMaterial({
        uniforms,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: `varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position.z = gl_Position.w;
}`,
        fragmentShader: `uniform float daylight, uTime, uNight, glow, disc, moon, overcast; uniform vec3 top; uniform vec3 horizon; uniform vec3 sunColor; uniform vec3 sunDirection;
varying vec3 vDir;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.545);}
float mist(vec2 p){
 vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);
}
// One star per lucky cell, always about a pixel wide so it neither crawls nor vanishes.
float stars(vec2 p, float rarity){
 vec2 cell=floor(p),at=fract(p)-.5-(vec2(hash(cell+7.),hash(cell+19.))-.5)*.6;
 float pixels=length(at)/max(length(fwidth(p)),1e-4),luck=hash(cell);
 float twinkle=.75+.25*sin(uTime*(1.+3.*hash(cell+3.))+luck*90.);
 return (1.-smoothstep(.2,.95,pixels))*step(rarity,luck)*twinkle*(.35+.65*hash(cell+31.));
}
void main() {
  vec3 dir = normalize(vDir);
  float h = clamp(dir.y, 0.0, 1.0);
  vec3 color = mix(horizon, top, pow(h, 0.55));
  vec2 q=dir.xz*2.3/(.15+h)+uTime*vec2(.004,.0025)*(1.+2.*overcast);
  float cloud=mist(q)*.57+mist(q*2.2)*.25+mist(q*5.)*.12+mist(q*11.)*.06;
  float bank=smoothstep(.51-.3*overcast,.78,cloud)*smoothstep(.01,.22,h);
  color=mix(color,mix(horizon,vec3(1.),.42),bank*.68*daylight*(1.-overcast));
  color*=1.-overcast*.34*bank;
  if(uNight>.01&&overcast<.95){
   vec2 field=dir.xz/(.4+max(dir.y,0.))*46.;
   float sky=stars(field,.95)+.5*stars(field*1.9+40.,.965);
   float river=smoothstep(.45,1.,1.-abs(dot(dir,normalize(vec3(.55,.35,-.76)))*2.4))*mist(q*3.);
   float clear=uNight*(1.-overcast)*smoothstep(.02,.2,h)*(1.-.75*bank);
   color+=vec3(.86,.92,1.)*sky*clear*(1.+river)+vec3(.1,.12,.2)*river*clear*.3;
  }
  float sun = max(dot(dir, sunDirection), 0.0);
  float dusk = (glow - 1.) / 2.5;
  float open = disc * (1. - overcast);
  color = mix(color, vec3(1.,.09,.19), dusk * .22 * exp(-abs(h-.32)*8.) * (1.-overcast));
  color += vec3(1.,.78,.5)*smoothstep(.9993,.9995,sun)*dusk*4.*open*(1.-moon);
  color += sunColor * (pow(sun, 900.0) * 2.0 * (1.-moon) + pow(sun, 26.0) * 0.16 * glow * (1.-.45*moon)) * open;
  // The moon: a lit sphere with a few soft seas.
  float face=smoothstep(.99945,.99955,sun);
  if(face*moon>0.){
   vec3 across=normalize(cross(sunDirection,vec3(0.,1.,0.)));
   vec2 at=vec2(dot(dir,across),dot(dir,cross(across,sunDirection)))/.0332;
   float seas=mist(at*2.3+4.)*.6+mist(at*5.+9.)*.4;
   color=mix(color,vec3(.93,.95,1.)*(.72+.42*smoothstep(.3,.7,seas))*(1.-.22*dot(at,at)),face*moon*open);
  }
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}`,
        toneMapped: false,
      }),
    ),
  );
  dome.renderOrder = -1;
  dome.userData.xray = "hide";
  scene.add(dome);
  const storm = new THREE.Color();
  // Nothing here allocates: it runs every frame while the world keeps its own clock.
  return (
    t: number,
    lights: { ambient: THREE.HemisphereLight; sun: THREE.DirectionalLight },
    overcast = 0,
    flash = 0,
  ) => {
    const [a, b, f] = t < 0.5 ? [keys[0], keys[1], t * 2] : [keys[1], keys[2], t * 2 - 1];
    const number = (name: "elevation" | "ambient" | "light" | "env") => a[name] + (b[name] - a[name]) * f;
    const { smoothstep } = THREE.MathUtils;
    const night = smoothstep(t, 0.4, 0.76);
    uniforms.daylight.value = 1 - smoothstep(t, 0.42, 0.83);
    storm.lerpColors(stormDay, stormNight, smoothstep(t, 0.3, 0.85));
    world.top.value.lerpColors(a.top, b.top, f).lerp(storm, overcast * 0.86).lerp(flashColor, flash * 0.3);
    world.horizon.value.lerpColors(a.horizon, b.horizon, f).lerp(storm, overcast * 0.8).lerp(flashColor, flash * 0.38);
    world.sunColor.value.lerpColors(a.sun, b.sun, f);
    uniforms.glow.value = 1 + Math.sin(t * Math.PI) * 2.5;
    uniforms.overcast.value = overcast;
    uniforms.moon.value = t < handover ? 0 : 1;
    const present = smoothstep(Math.abs(t - handover), 0, 0.09);
    uniforms.disc.value = present;
    // Small steps, not a continuous slide, so shadow edges rest between moves.
    const step = Math.round(t * 400) / 400;
    const elevation = step < 0.5
      ? keys[0].elevation + (keys[1].elevation - keys[0].elevation) * step * 2
      : keys[1].elevation + (keys[2].elevation - keys[1].elevation) * (step * 2 - 1);
    // The sun sets in the west; after dusk the moon rises opposite.
    world.sunDirection.value.setFromSphericalCoords(1, Math.PI / 2 - elevation, t < handover ? Math.PI / 2 - 0.65 : Math.PI / 2 - 3.79);
    lights.sun.color.copy(world.sunColor.value);
    lights.sun.intensity = number("light") * present * (1 - 0.78 * overcast);
    lights.ambient.intensity = number("ambient") * (1 - 0.34 * overcast) + flash * 1.5;
    scene.environmentIntensity = number("env") * (1 - 0.25 * overcast) + flash * 0.25;
    (scene.fog as THREE.Fog).color.copy(world.horizon.value);
    return night;
  };
}
