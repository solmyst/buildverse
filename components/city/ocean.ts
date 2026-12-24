import * as THREE from "three";
import { islandEdge } from "@/lib/city-layout";
import type { SceneKit } from "./scene-kit";

// The sea: slow swell in the vertex shader, then depth colour, drifting ripples, foam that
// laps the beach and a glitter path under the sun or moon, all in one draw call.
export function createOcean(scene: THREE.Scene, kit: SceneKit) {
  const { world } = kit;
  const material = kit.track(new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0.02 }));
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uTime: world.time,
      uNight: world.night,
      uRain: world.rain,
      uTop: world.top,
      uHorizon: world.horizon,
      uSun: world.sunDirection,
      uSunColor: world.sunColor,
    });
    shader.vertexShader = "varying vec2 seaAt; uniform float uTime;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
  seaAt=vec2(position.x,-position.y);
  float beat=uTime*1.2;
  transformed.z+=sin(position.x*.09+beat)*.22+cos(position.y*.12+beat*.8)*.18;`,
    );
    shader.fragmentShader = `varying vec2 seaAt; uniform float uTime, uNight, uRain; uniform vec3 uTop, uHorizon, uSun, uSunColor;
float seaHash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
// Value noise with its slope: x is height, yz the gradient.
vec3 seaNoise(vec2 p){
 vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),du=6.*f*(1.-f);
 float a=seaHash(i),b=seaHash(i+vec2(1.,0.)),c=seaHash(i+vec2(0.,1.)),d=seaHash(i+1.);
 return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx));
}
` + shader.fragmentShader
      .replace("#include <map_fragment>", `#include <map_fragment>
 float seaPixel=length(fwidth(seaAt));
 float seaEdge=${islandEdge.toFixed(1)};
 vec2 beyond=max(abs(seaAt)-seaEdge,0.);
 float turn=atan(seaAt.y,seaAt.x),square=max(abs(cos(turn)),abs(sin(turn)));
 float beach=5.+1.4*sin(7.*turn)+.9*cos(13.*turn)+.45*sin(23.*turn);
 float shore=(length(seaAt)-seaEdge/square-beach*.93)*square;
 vec3 swell=seaNoise(seaAt*.11+uTime*vec2(.05,.03));
 float depth=length(beyond)+(swell.x-.5)*7.;
 vec3 seaColor=mix(vec3(.145,.72,.6),vec3(.012,.29,.35),smoothstep(3.,19.,depth));
 seaColor=mix(seaColor,vec3(.006,.07,.14),smoothstep(16.,74.,depth));
 seaColor*=mix(vec3(1.),vec3(.2,.24,.33),uNight)*(1.-.35*uRain);
 seaColor*=mix(vec3(1.),vec3(.74,.6,.68),(1.-smoothstep(.3,.68,uSun.y))*(1.-uNight));
 seaColor=mix(seaColor,vec3(.07,.13,.15)*mix(1.,.3,uNight),.6*uRain);
 // Two lapping lines of foam that break up along their length.
 float lace=seaNoise(seaAt*1.1+uTime*.12).x*.6+seaNoise(seaAt*2.9-uTime*.2).x*.4;
 float reach=.55*sin(uTime*.7+swell.x*5.+turn*9.);
 float foam=(1.-smoothstep(.15,1.05,abs(shore-.2-reach)))*smoothstep(.34,.62,lace);
 foam+=.5*(1.-smoothstep(.1,.7,abs(shore-2.6-reach*1.7)))*smoothstep(.5,.75,lace);
 foam=clamp(foam,0.,1.)*(1.-smoothstep(.5,1.6,seaPixel)*.45);
 diffuseColor.rgb=mix(seaColor,vec3(.86,.93,.92)*mix(1.,.34,uNight),foam*.85);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
 float near1=1.-smoothstep(.25,1.1,seaPixel*.9),near2=1.-smoothstep(.12,.5,seaPixel*2.7*.4);
 vec2 slope=seaNoise(seaAt*.32+uTime*vec2(.16,.1)).yz*.13;
 slope+=seaNoise(seaAt*.9+uTime*vec2(-.3,.22)).yz*.12*near1;
 slope+=seaNoise(seaAt*2.7+uTime*vec2(.5,.6)).yz*(.1+.12*uRain)*near2;
 vec3 seaNormal=normalize(vec3(-slope.x,1.,-slope.y));
 normal=normalize((viewMatrix*vec4(seaNormal,0.)).xyz);`)
      .replace("#include <opaque_fragment>", `vec3 eye=normalize(vViewPosition);
 float glance=pow(1.-clamp(dot(normal,eye),0.,1.),4.);
 outgoingLight=mix(outgoingLight,mix(uHorizon,uTop,.3),glance*.55*(1.-foam));
 vec3 toSun=normalize((viewMatrix*vec4(uSun,0.)).xyz);
 float glint=max(dot(normal,normalize(toSun+eye)),0.);
 outgoingLight+=uSunColor*(pow(glint,420.)*1.5+pow(glint,46.)*mix(.13,.035,uNight))*mix(.75,.85,uNight)*(1.-uRain)*(1.-foam);
 #include <opaque_fragment>`);
  };
  const ocean = new THREE.Mesh(kit.track(new THREE.PlaneGeometry(1100, 1100, 96, 96)), material);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -0.55;
  ocean.receiveShadow = true;
  ocean.userData.xray = "hide";
  scene.add(ocean);
}
