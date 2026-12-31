import {suitKit} from "./suit-kit";
import type {Command,SuitStatus} from "@/lib/suit-motion";
import {loadCityModels} from "./city-models";
import { contactMaterial,glaze } from "./surfaces";
import { buildWaterfront } from "./waterfront";
import { createActivities } from "./activities";
import { nearestActivity, type ActivityId } from "@/lib/city-activities";
import { createArrivalStreet } from "./arrival-street";
import { createIllustrationPass } from "./illustration-pass";
import { flightDuration, flightProgress } from "@/lib/camera-flight";
import { createPersonalCourtyard } from "./personal-courtyard";
import { valleyPlaces } from "@/lib/valley-motion";
import { createSakuraValley } from "./sakura-valley";
import { createBanner } from "./banner";
import { guestName } from "@/lib/guest";
import { cityWeather, createLightning, nightDarkness, roadWetness, type WeatherMode } from "@/lib/city-weather";
import { createConstruction } from "./construction";
import { createWeather } from "./weather";
import { createLamplight } from "./lamplight";
import { createFramePacer, createQualityGovernor, qualityTiers, type QualityMode, type QualityTier } from "@/lib/render-quality";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import {
  cityBuildings, cityProps,islandEdge,
  moveCitizen,
  directionsTo,
  clearPath,
  doorPoint,
  nearestDoor,
  driveCar, blocksDrive, carFits, vehicleGap,
  isBlocked,
  type CarState,
  floorHeight,
  type CityBuilding,
  type CityPoint,
} from "@/lib/city-layout";
import { createSceneKit } from "./scene-kit";
import { buildDistrict, createFloorRoom } from "./architecture";
import { buildGardens } from "./gardens";
import { createCharacter, heroLook } from "./characters";
import { createCrowd } from "./crowd";
import { createFireworks } from "./fireworks";
import { guideStop } from "@/lib/city-content";
import { keyName } from "@/lib/keys";
import { createPolicyLights } from "./policy-lights";
import { createUnbuiltCity } from "./unbuilt-city";
import { unbuiltStops } from "@/lib/unbuilt";
import { createRaceTrack } from "./race-track";
import { advanceRace, createRace, gatePose, gridPose, isRecord, loadLap, raceTurn, saveLap, type Lap, type Race } from "@/lib/race";
import { buildBoulevard,plantPalm } from "./boulevard";
import { createHeroCar } from "./vehicles";
import { buildIsland } from "./island";
import { createTraffic } from "./traffic";
import { createSky } from "./sky";
export type City = Awaited<ReturnType<typeof createCity>>;
export type CitySnapshot = {
  gear?: SuitStatus;
  mouseLook?: boolean;
  mode: "overview" | "street" | "room" | "building";
  position: CityPoint;
  nearby: string | null;
  heading: number;
  sprinting: boolean;
  driving: boolean;
  // Walking to the guide's stop by itself.
  escorted?: boolean;
  nearCar: boolean;
  car: CarState;
  // time is null until the lap is finished.
  race?: { gate: number; target: CityPoint; gap: number | null; rival: number; best: boolean; time: number | null; record: boolean } | null;
  activity?: { id: ActivityId; stage: "calling" | "ready" | "riding"; passenger?: boolean; guidance?:string; manual?:boolean; speed?:number; altitude?:number; airborne?:boolean } | null;
  nearbyActivity?: ActivityId | null;
  weather?: ReturnType<typeof cityWeather>;
  weatherMode?: WeatherMode;
  quality?: { tier: QualityTier; mode: QualityMode };
};
type Options = {
  onEnter: (id: string) => void;
  onActivity: (id: ActivityId) => void;
  onUnbuilt: () => void;
  onRead: () => void;
  onDiscover: (id: string) => void;
  onExit: () => void;
  onUpdate: (state: CitySnapshot) => void;
  onHover: (text: string) => void;
  onUnavailable: () => void;
  onRestored?: () => void;
};
// Builds the city in short steps, so the page keeps scrolling and answering while it loads.
export async function createCity(canvas: HTMLCanvasElement, options: Options) {
  const breathe = () => new Promise<void>((resolve) => setTimeout(resolve));
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  // Small screens start with a smaller, less frequently refreshed shadow map.
  const governor = createQualityGovernor(innerWidth >= 900 ? "high" : "medium");
  let quality: QualityMode = "auto",
    tier = governor.tier;
  renderer.setPixelRatio(Math.min(devicePixelRatio, qualityTiers[tier].pixelRatio));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Post-processing renders several passes per frame; count them all for the engineer HUD.
  renderer.info.autoReset = false;
  const scene = new THREE.Scene();
  let environment: THREE.WebGLRenderTarget | null = null;
  // Also runs after a lost context: this map lives only on the GPU.
  function lightEnvironment() {
    environment?.dispose();
    const roomEnvironment = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(renderer);
    environment = pmrem.fromScene(roomEnvironment, 0.04);
    scene.environment = environment.texture;
    roomEnvironment.dispose();
    pmrem.dispose();
  }
  lightEnvironment();
  scene.fog = new THREE.Fog("#d3e4df", 39, 224);
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 600);
  camera.position.set(81, 102, 94);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 5, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.rotateSpeed = 0.65;
  controls.zoomSpeed = 0.7;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.minPolarAngle = 0.18;
  controls.minDistance = 8;
  controls.maxDistance = Math.max(330, overviewPosition().length() + 20);
  controls.update();
  const ambient = new THREE.HemisphereLight(0xd5e8ff, 0xa58c81, 2.7);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xffe3bf, 3.5);
  sun.position.set(-25, 60, 25);
  sun.castShadow = true;
  sun.shadow.autoUpdate=false;
  let shadowTime=-Infinity;
  sun.shadow.mapSize.setScalar(innerWidth < 900 ? 1024 : 2048);
  sun.shadow.camera.near = 0.1;
  sun.shadow.camera.far = 170;
  // The whole island from above; a sharper patch that travels with the visitor at street level.
  const shadowFocus = new THREE.Vector3(), shadowX = new THREE.Vector3(), shadowY = new THREE.Vector3();
  let shadowReach = 0;
  function aimShadow() {
    const street = mode === "street" || mode === "room";
    const reach = activity ? 48 : street ? 46 : 62;
    if (reach !== shadowReach) {
      shadowReach = reach;
      const box = sun.shadow.camera;
      box.left = box.bottom = -reach;
      box.right = box.top = reach;
      box.updateProjectionMatrix();
    }
    shadowFocus.set(0, 0, 0);
    if (street && !cinematic) {
      // Look a little ahead of the camera, where the shadows on screen are.
      shadowFocus.subVectors(controls.target, camera.position).setY(0).normalize().multiplyScalar(24);
      shadowFocus.x += controls.target.x;
      shadowFocus.z += controls.target.z;
    }
    // Move in whole shadow pixels so edges do not shimmer as the patch travels.
    const pixel = (reach * 2) / sun.shadow.mapSize.x, direction = kit.world.sunDirection.value;
    shadowX.set(0, 1, 0).cross(direction).normalize();
    shadowY.crossVectors(direction, shadowX);
    const x = Math.round(shadowFocus.dot(shadowX) / pixel) * pixel, y = Math.round(shadowFocus.dot(shadowY) / pixel) * pixel;
    const depth = shadowFocus.dot(direction);
    sun.target.position.copy(shadowX).multiplyScalar(x).addScaledVector(shadowY, y).addScaledVector(direction, depth);
    sun.position.copy(direction).multiplyScalar(80).add(sun.target.position);
  }
  sun.shadow.bias = -0.00023;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  await breathe();
  const kit = createSceneKit();
  const city = new THREE.Group();
  scene.add(city);
  buildWaterfront(scene,kit);
  await breathe();
  const island = buildIsland(city, scene, kit);
  await breathe();
  const blocks = buildDistrict(city, kit);
  await breathe();
  const windows = ["#254b47","#286471","#173b45"].map((tint) => kit.finish(tint, "glass"));
  for (const glass of windows) glaze(glass, kit.world.night);
  for (const x of [-33, -18, 3.3, 18, 33])
    for (const z of [-30, 30]) {
      kit.lamps.push({ x, y: 4, z, radius: 4.4, post: true });
    }
  for (const [x, z] of [
    [-31, -4],
    [-30, 4],
    [-4, -31],
    [4, -31],
    [30, 17],
    [30, 23],
    [19, 26],
    [23, 27],
    [27, 25],
    [-4, 13],
    [-4, 18],
  ] as const) {
    plantPalm(city,kit,x,z);
  }
  const park = kit.box(city, [10, 0.13, 10], [23, 0.16, 23], "#719b85");
  park.receiveShadow = true;
  await breathe();
  buildGardens(city, kit);
  for (const offset of [-2, 2]) {
    kit.box(city, [2, 0.18, 0.7], [23 + offset, 0.6, 28], "#b8a380");
    for (const x of [-0.7, 0.7])
      kit.box(city, [0.1, 0.5, 0.5], [23 + offset + x, 0.3, 28], "#3d5a5e");
  }
  await breathe();
  const hero = createCharacter(kit, heroLook);
  const player = hero.root;
  scene.add(player);
  const gear = suitKit(scene,kit,hero);
  await breathe();
  createArrivalStreet(city, kit);
  buildBoulevard(city, kit);
  await breathe();
  // People and traffic: the only things missing from the city that was never built.
  const life = new THREE.Group();
  life.userData.batch = "skip";
  city.add(life);
  const crowd = await createCrowd(life, kit, breathe);
  await breathe();
  const heroCar = createHeroCar(kit);
  city.add(heroCar.root);
  // Parked on the plaza, clear of the traffic lanes.
  let carState: CarState = { x: -1.56, z: 8.8, heading: 0, speed: 0 };
  let driving = false;
  heroCar.root.position.set(carState.x, 0.1, carState.z);
  heroCar.root.rotation.y = carState.heading;
  const raceTrack = createRaceTrack(scene, kit, heroCar.root);
  const fireworks = createFireworks(scene, kit);
  let race: Race | null = null, bestLap: Lap | null = loadLap();
  // GTA-style checkpoint: a glowing column at the current mission stop.
  const checkpoint = new THREE.Mesh(
    kit.track(new THREE.CylinderGeometry(1.3, 1.3, 7, 40, 1, true)),
    kit.track(
      new THREE.MeshBasicMaterial({
        color: 0xf2c46d,
        vertexColors: true,
        transparent: true,
        opacity: 0.4,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    ),
  );
  // Bright at the pavement and gone at the top, so it marks the spot without hiding what is behind it.
  const column = checkpoint.geometry.getAttribute("position"), columnLight = new Float32Array(column.count * 3);
  for (let i = 0; i < column.count; i++) if (column.getY(i) < 0) columnLight.fill(1, i * 3, i * 3 + 3);
  checkpoint.geometry.setAttribute("color", new THREE.BufferAttribute(columnLight, 3));
  checkpoint.visible = false;
  scene.add(checkpoint);
  // Gold arrows on the ground from the visitor to the guide's stop.
  const arrow = new THREE.Shape([[0, .42], [.46, -.1], [.46, -.42], [0, .1], [-.46, -.42], [-.46, -.1]].map(([x, y]) => new THREE.Vector2(x, y)));
  const trailGap = 1.7;
  const trail = new THREE.InstancedMesh(
    kit.track(new THREE.ShapeGeometry(arrow).rotateX(-Math.PI / 2).rotateY(Math.PI)),
    kit.track(new THREE.MeshBasicMaterial({ color: 0xffc861, transparent: true, opacity: .95, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })),
    36,
  );
  trail.frustumCulled = false;
  trail.visible = false;
  scene.add(trail);
  let guided: string | null = null, escorted = false, stuck = 0, lastStep: CityPoint = { x: 0, z: 0 };
  let directions: ReturnType<typeof directionsTo> | null = null;
  let path: CityPoint[] = [], pathFrom: CityPoint = { x: 0, z: 0 };
  const arrowPose = new THREE.Object3D(), pinPoint = new THREE.Vector3();
  let pins: HTMLElement | null = null;
  const shadow=contactMaterial(kit);
  const footShadow=shadow(scene,1.25,1.03,.12);
  shadow(heroCar.root,3.85,6.5,.024);
  for (const x of [-.85,.85]) for (const z of [-1.21,1.21])
    shadow(heroCar.root,.85,1.1,.014).position.set(x,.014,z);
  for(const block of cityBuildings){
    const base=shadow(city,block.width*1.97,block.depth*1.97,.112);
    base.position.set(block.x,.112,block.z);
  }
  let position: CityPoint = { x: 0, z: 7 };
  const groundY = 0.1;
  const velocity = new THREE.Vector2();
  // Building volumes the street camera must not pass through.
  const blockers = cityBuildings.map(
    (building) =>
      new THREE.Box3(
        new THREE.Vector3(building.x - building.width / 2 - 0.4, 0, building.z - building.depth / 2 - 0.4),
        new THREE.Vector3(building.x + building.width / 2 + 0.4, building.floors.length * floorHeight + 6, building.z + building.depth / 2 + 0.4),
      ),
  );
  for(const lot of cityProps.filter(prop=>prop.id.endsWith("-housing"))){
    blockers.push(new THREE.Box3(new THREE.Vector3(lot.x-lot.width/2,0,lot.z-lot.depth/2),new THREE.Vector3(lot.x+lot.width/2,10,lot.z+lot.depth/2)));
  }
  // Keep palms and blossom trees out of the follow camera sightline.
  const trunks:THREE.Object3D[]=[];
  city.traverse(obj=>{if(obj.userData.seeThrough)trunks.push(obj)});
  const viewLine=new THREE.Line3(), closest=new THREE.Vector3();
  const cameraRay = new THREE.Ray();
  const cameraHit = new THREE.Vector3();
  let preferredDistance = 10,
    cameraPulled = false;
  // Pull the camera in front of any building between it and the hero, then let it ease back out.
  const lead=new THREE.Vector3(), shift=new THREE.Vector3(), suitOrbit=new THREE.Vector3();
  function avoidWalls(dt=1/60) {
    const offset = camera.position.clone().sub(controls.target);
    if (!cameraPulled) preferredDistance = offset.length();
    cameraRay.set(controls.target, offset.clone().normalize());
    let nearest = preferredDistance;
    for (const box of blockers)
      if (!(gear.rig && box.containsPoint(controls.target)) && cameraRay.intersectBox(box, cameraHit))
        nearest = Math.min(nearest, cameraHit.distanceTo(controls.target) - 0.4);
    const current = offset.length();
    const next =
      nearest < preferredDistance
        ? Math.max(1.6, nearest)
        : current + (preferredDistance - current) * (1-Math.exp(-10*dt));
    cameraPulled = next < preferredDistance - 0.05;
    camera.position.copy(controls.target).add(offset.setLength(next));
  }
  const wrapAngle = (angle: number) =>
    THREE.MathUtils.euclideanModulo(angle + Math.PI, Math.PI * 2) - Math.PI;
  let jumpY = 0,
    jumpSpeed = 0,
    sprinting = false,
    lastDrag = -Infinity;
  player.position.set(position.x, groundY, position.z);
  await breathe();
  const traffic = createTraffic(life, kit);
  const policyLights = createPolicyLights(blocks.get("experience")!.root, kit);
  const sky = createSky(scene, kit);
  const construction = createConstruction(city, kit);
  await breathe();
  const courtyard = createPersonalCourtyard(city, kit);
  await breathe();
  const sakuraValley = createSakuraValley(city, scene, kit);
  await breathe();
  const showRain = createWeather(scene, kit);
  const lamplight = createLamplight(scene, kit);
  const lightning = createLightning();
  const guest = guestName(location.search);
  const banner = createBanner(kit, sakuraValley.plane, guest ? `HELLO ${guest.toUpperCase()}` : "OPEN TO PM ROLES");
  let greeted = false;
  const rides = createActivities(city, kit, sakuraValley.plane, sakuraValley.boat, island.gondola, island.asphalt);
  // Thousands of static props share a few dozen materials; drawing them per material
  // instead of per mesh is what keeps the city interactive on ordinary laptops.
  await breathe();
  const batched = await kit.batchGently(city, breathe);
  await breathe();
  const clearSightline=loadCityModels(scene,kit);
  await breathe();
  const unbuilt = createUnbuiltCity(scene, kit, [life, player, heroCar.root, sakuraValley.plane, ...sakuraValley.boats, ...unbuiltStops.map(({ id }) => blocks.get(id)!.root)]);
  const gl = renderer.getContext(), gpuInfo = gl.getExtension("WEBGL_debug_renderer_info");
  // "ANGLE (Apple, ANGLE Metal Renderer: Apple M2, …)" reads as "Apple M2".
  const gpu = String(gl.getParameter(gpuInfo ? gpuInfo.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    .replace(/^ANGLE \([^,]*, (?:ANGLE \w+ Renderer: )?([^,]+?)(?: Direct3D.*)?(?:,.*)?\)$/, "$1");
  if (process.env.NODE_ENV !== "production")
    setTimeout(() => {
      const stale = batched.stale();
      if (stale.length) console.warn("Batched city objects changed after build; mark them userData.batch = \"live\"", stale);
    }, 4000);
  let activity: CitySnapshot["activity"] = null;
  let returnPosition: CityPoint | null = null;
  const cinemaView = new THREE.Vector3(-23, 4, 34);
  let living = true, worldSeconds = 135;
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  let weatherMode: WeatherMode = "auto", heldTime: number | null = null, parked = false;
  // Time of day: 0 is noon, 1 is night; every change sweeps through a sunset.
  let timeOfDay = 0, manualTime = 0;
  let overcast = 0, wet = 0, dusk = -1;
  function skyGoal() {
    if (cinematic) return filmDark;
    if (staged) return staged.darkness;
    return heldTime ?? (living ? cityWeather(worldSeconds).darkness : manualTime);
  }
  // The weather overhead now. Outside the living world only a chosen storm rains.
  function weatherNow() {
    return cityWeather(worldSeconds, cinematic ? "clear" : living || weatherMode === "storm" ? weatherMode : "clear");
  }
  // Moves the light and weather towards their goals. Without dt they arrive at once.
  function applySky(dt = Infinity) {
    const { cloud, rain } = weatherNow(), { world } = kit;
    const goal = skyGoal(), step = dt / (cinematic ? 1 : 3.5);
    timeOfDay = Math.abs(goal - timeOfDay) <= step ? goal : timeOfDay + Math.sign(goal - timeOfDay) * step;
    const ease = 1 - Math.exp(-dt / 1.8), calm = preference.matches;
    const grey = Math.max(rain, cloud > 0.4 ? (cloud - 0.4) * 0.5 : 0);
    overcast += (grey - overcast) * ease;
    world.rain.value += ((calm ? 0 : rain) - world.rain.value) * ease;
    wet = Number.isFinite(dt) ? roadWetness(wet, rain, dt) : Math.min(1, rain * 1.6);
    world.wet.value = wet;
    // Lightning never runs for visitors who asked for less motion, or on a jump in time.
    const flash = calm || !Number.isFinite(dt) ? 0 : lightning(dt, weatherMode === "storm" && overcast > 0.6);
    const night = sky(timeOfDay, { ambient, sun }, overcast, flash);
    hush += ((staged?.only ? 1 : 0) - hush) * (Number.isFinite(dt) ? 1 - Math.exp(-dt * 1.4) : 1);
    if (hush > 0.001) {
      const left = 1 - 0.74 * hush;
      ambient.intensity *= left; sun.intensity *= left; scene.environmentIntensity *= left;
    }
    if (Math.abs(night - dusk) > 0.004 || night !== dusk && (night === 0 || night === 1)) {
      dusk = night;
      kit.setNight(night);
      room?.kit.setNight(night);
      heroCar.setNight(night);
      island.setNight(timeOfDay > nightDarkness);
    }
    lamplight(night * (1 - 0.8 * hush), wet);
    showRain(mode !== "room");
  }
  let mode: CitySnapshot["mode"] = "overview",
    room: ReturnType<typeof createFloorRoom> | null = null,
    active: CityBuilding | null = null;
  let paused = false,
    visible = true,
    lost = false,
    blocked = false,
    lastTime = 0,
    elapsed = 0,
    lastEmit = 0;
  let frames = 0,
    busy = 0,
    sampled = performance.now();
  let pad: CityPoint = { x: 0, z: 0 };
  const keys = new Set<string>();
    // Scroll film: camera follows a spline driven by scrub progress while the world keeps living.
  // The tour and Match a job choose their own light, and which buildings keep theirs on.
  let staged: { darkness: number; lights: number; only: boolean; clock: number } | null = null;
  // 1 while a single need is lit: moon, sky light and lamps step back so its windows stand out.
  let hush = 0;
  const finishes = windows.map((glass) => {
    const dark = kit.track(glass.clone()), bright = kit.track(glass.clone());
    dark.color.multiplyScalar(0.3);
    glaze(dark, { value: 0 });
    glaze(bright, kit.world.night, true);
    return { glass, dark, bright };
  });
  function lightOnly(ids: string[] | null) {
    blocks.forEach((block, id) => block.root.traverse((part) => {
      if (!(part instanceof THREE.Mesh)) return;
      const finish = finishes.find((item) => Object.values(item).includes(part.material));
      if (finish) part.material = !ids ? finish.glass : ids.includes(id) ? finish.bright : finish.dark;
    }));
  }
  let cinematic=false,filmT=0,filmDark=0,gestureStart=-10;
  let filmPos: THREE.CatmullRomCurve3 | null = null, filmLook: THREE.CatmullRomCurve3 | null = null;
  // The unbuilt city: which stop is compared (null for the whole island), and where the picture is cut.
  let comparing: { id: string | null } | null = null, split = 1, splitGoal = 1, splitHeld = false, cut: HTMLElement | null = null;
  const still = () => blocked && !cinematic && !comparing;
  let flight: { position: THREE.Vector3; target: THREE.Vector3; startPosition: THREE.Vector3; startTarget: THREE.Vector3; elapsed: number; duration: number; lift: number } | null = null;
  const raycaster = new THREE.Raycaster();
  const actions: THREE.Object3D[]=[];
  city.traverse(obj=>{if(obj.userData.action)actions.push(obj)});
  // The plain housing blocks open the Unbuilt City, so from above every building answers a click.
  const housing=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({visible:false}));
  const homes=cityProps.filter(prop=>prop.id.endsWith("-housing")).map(lot=>{
    const home=housing.clone();
    home.position.set(lot.x,5,lot.z);home.scale.set(lot.width,10,lot.depth);
    home.userData.action="unbuilt";home.updateMatrixWorld();
    return home;
  });
  const directoryTargets=[...actions,...homes,construction.root,...Array.from(blocks.values(),block=>block.root)];
  const looking=()=>document.pointerLockElement===canvas;
  let dx=0,dy=0,lastPick=-Infinity;
  let mousePress=false;
  // The scroll film can finish without a click. Capture on the first deliberate
  // gameplay gesture only, so Escape stays effective while the player moves.
  let requestingLook=false;
  function lockFailed(){
    requestingLook=false;
    if(!looking())note("Mouse capture unavailable · Drag to look around");
  }
  function releaseLook(){
    dx=dy=0;
    if(looking())document.exitPointerLock();
  }
  function lockChanged(){
    requestingLook=false;
    dx=dy=0;
    if(looking()&&(blocked||paused||mode!=="street"||cinematic||activity)){releaseLook();return}
    controls.enableRotate=!looking();
    if(!looking())keys.clear();
    pointerLeave();
    update();
  }
  function toggleLook(){
    if(looking()){releaseLook();return}
    if(requestingLook||blocked||paused||cinematic||activity||mode!=="street"||!canvas.requestPointerLock)return;
    requestingLook=true;
    canvas.focus({preventScroll:true});
    try { canvas.requestPointerLock()?.catch(lockFailed); }
    catch { lockFailed(); }
  }
  function mouseMotion(event:MouseEvent){
    if(!looking()||flight||blocked||paused)return;
    dx+=event.movementX;dy+=event.movementY;
    lastDrag=performance.now();
  }
  const orbit=new THREE.Spherical(),offsetLook=new THREE.Vector3();
  function applyLook(){
    if(!dx&&!dy)return;
    orbit.setFromVector3(offsetLook.copy(camera.position).sub(controls.target));
    orbit.theta-=dx*.0026;
    orbit.phi=THREE.MathUtils.clamp(orbit.phi-dy*.0026,controls.minPolarAngle,controls.maxPolarAngle);
    camera.position.copy(controls.target).add(offsetLook.setFromSpherical(orbit));
    dx=dy=0;
  }
  let press = { x: 0, y: 0 },
    dragged = false,
    lastHover = "";
  let hoveredBuilding: string | null = null, showLabels = false;
  // Buildings lit up from outside the world, e.g. the terminal's "skills react".
  let highlighted = new Set<string>();
  function syncNames() {
    const nearbyId = mode === "street" ? nearestDoor(position)?.id : null;
    blocks.forEach((block, id) => {
      block.name.visible = showLabels || highlighted.has(id) || id === hoveredBuilding || id === nearbyId || (mode === "building" && active?.id === id);
      if (highlighted.has(id)) block.beacon.visible = true;
    });
  }
  let lastSnapshot = "";
  function update() {
    // On the street the camera belongs to the hero, and Shift is for sprinting.
    controls.enablePan = mode !== "street";
    syncNames();
    const snapshot: CitySnapshot = {
      gear: gear.status(),
      mouseLook: looking(),
      mode,
      escorted,
      activity,
      nearbyActivity: mode === "street" && !activity && !driving ? nearestActivity(position.x, position.z) : null,
      position: activity ? { x: player.position.x, z: player.position.z } : { ...position },
      nearby:
        mode === "room"
          ? (active?.id ?? null)
          : (nearestDoor(position)?.id ?? null),
      heading: Math.atan2(
        camera.position.x - controls.target.x,
        camera.position.z - controls.target.z,
      ),
      sprinting,
      driving,
      nearCar: !activity && !driving && carDistance() < 3.4,
      car: { ...carState },
      race: race && {
        gate: race.gate, target: gatePose(race.gate), gap: race.gap, rival: race.rival.time, best: !!race.best,
        time: race.lap?.time ?? null, record: isRecord(race),
      },
      weather: living ? cityWeather(worldSeconds, weatherMode) : undefined,
      weatherMode,
      quality: { tier, mode: quality },
    };
    // The HUD re-renders on every snapshot, so skip those it could not show a difference for.
    const seen = JSON.stringify(snapshot, (name, value) =>
      typeof value !== "number" ? value : name === "hour" ? Math.floor(value * 60) : Math.round(value * 100));
    if (seen === lastSnapshot) return;
    lastSnapshot = seen;
    options.onUpdate(snapshot);
  }
  function carDistance() {
    return Math.hypot(position.x - carState.x, position.z - carState.z);
  }
  // Step out on whichever side of the car is clear.
  function parkHero() {
    if (!driving) return;
    endRace();
    driving = false;
    player.visible = true;
    carState.speed = 0;
    velocity.set(0, 0);
    const side = { x: Math.cos(carState.heading), z: -Math.sin(carState.heading) };
    const spot = [1.8, -1.8]
      .map((d) => ({ x: carState.x + side.x * d, z: carState.z + side.z * d }))
      .find((point) => Math.abs(point.x) < islandEdge && Math.abs(point.z) < islandEdge && !isBlocked(point, 0.45));
    position = spot ?? { x: carState.x, z: carState.z };
    player.rotation.y = carState.heading;
  }
  function startRace() {
    walk();
    placeCar(gridPose());
    driving = true;
    player.visible = false;
    race = createRace(bestLap);
    traffic.closeRing(true, position);
    raceTrack.update(race);
    canvas.focus({ preventScroll: true });
    update();
  }
  function endRace() {
    if (!race) return;
    race = null;
    raceTrack.hide();
    traffic.closeRing(false, carState);
    update();
  }
  function celebrate() {
    if (!preference.matches) fireworks.launch(camera);
  }
  function recoverCar(){
    if(!driving||blocked||activity)return;
    if(race){startRace();return}
    const cars=traffic.positions();
    const candidates:CarState[]=[];
    for(const lane of [-1.5,1.5]) for(let along=-37;along<=37;along+=3){
      candidates.push({x:lane,z:along,heading:lane<0?0:Math.PI,speed:0},
        {x:along,z:lane,heading:lane<0?-Math.PI/2:Math.PI/2,speed:0});
    }
    const distance=(a:CityPoint)=>Math.hypot(a.x-carState.x,a.z-carState.z);
    const spot=candidates.sort((a,b)=>distance(a)-distance(b)).find(c=>
      carFits(c.x,c.z,c.heading)&&cars.every(other=>vehicleGap(c,other)>3));
    if(spot)placeCar(spot);
  }
  // Puts the car and the camera behind it on a clear spot.
  function placeCar(spot:CarState){
    keys.clear(); pad={x:0,z:0}; jumpY=jumpSpeed=0;
    flight=null;controls.enabled=true;cameraPulled=false;
    carState=spot; position={x:spot.x,z:spot.z};
    heroCar.root.position.set(spot.x,.1,spot.z);
    heroCar.root.rotation.y=spot.heading;
    controls.target.set(spot.x,1.3,spot.z);
    camera.position.set(spot.x-Math.sin(spot.heading)*6.8,2.65,spot.z-Math.cos(spot.heading)*6.8);
    controls.update(); update();
  }
  function stopGear(){
    if(!gear.rig&&!gear.hunting)return;
    const body=gear.rig;
    lead.set(0,0,0);
    const safe=gear.clear();
    // Over open street, drop from where you are instead of snapping to the last ground spot.
    if(body&&body.y>0.2&&!isBlocked(body,0.46)){
      position={x:body.x,z:body.z};
      jumpY=body.y; jumpSpeed=0;
      velocity.set(0,0);
    } else if(safe){
      position=safe;
      jumpY=jumpSpeed=0;
      player.position.set(position.x,groundY,position.z);
      velocity.set(0,0);
    }
  }
  function suitAction(cmd:Command,pressed=true){
    if(!pressed){gear.command(cmd,position,false);return}
    if(blocked||cinematic||mode!=="street"||activity||driving||paused)return;
    if(cmd==="exit"){walk();return}
    escorted = false;
    controls.minDistance = 5;
    gear.command(cmd,position);
    if(cmd==="kestrel"||cmd==="loom"){
      jumpY=jumpSpeed=0;
      velocity.set(0,0);
      const goal=gear.status().target;
      if(goal){
        const dir=new THREE.Vector3(position.x-goal.x,0,position.z-goal.z).normalize();
        setFlight(dir.multiplyScalar(5.6).add(new THREE.Vector3(position.x,2.7,position.z)),new THREE.Vector3(position.x,1.3,position.z));
      }
    }
    update();
  }
  function toggleCar() {
    if(gear.rig||gear.hunting)return;
    if (activity) return;
    escorted = false;
    if (blocked || mode === "room" || (flight && mode !== "street")) return;
    if (flight && (driving || carDistance()<3.4)) {
      flight=null;
      controls.enabled=true;
    }
    if (driving) {
      parkHero();
      const shift=new THREE.Vector3(position.x-controls.target.x,1.35-controls.target.y,position.z-controls.target.z);
      controls.target.add(shift);
      camera.position.add(shift);
      controls.update();
      avoidWalls();
    }
    else if (carDistance() < 3.4) {
      controls.minDistance = 5;
      driving = true;
      player.visible = false;
      sprinting = false;
      jumpY = jumpSpeed = 0;
      if (mode !== "street") {
        clearRoom();
        active = null;
        mode = "street";
        controls.minDistance = 5;
        controls.maxDistance = 32;
      }
      position = { x: carState.x, z: carState.z };
      setFlight(
        new THREE.Vector3(
          carState.x - Math.sin(carState.heading) * 6.8,
          2.65,
          carState.z - Math.cos(carState.heading) * 6.8,
        ),
        new THREE.Vector3(carState.x, 1.3, carState.z),
      );
    }
    update();
  }
  function setFlight(point: THREE.Vector3, target: THREE.Vector3, lift?: number) {
    options.onHover("");
    lastHover = "";
    hoveredBuilding = null;
    controls.enabled = false;
    cameraPulled = false;
    const distance = camera.position.distanceTo(point);
    flight = { position: point, target, startPosition: camera.position.clone(), startTarget: controls.target.clone(), elapsed: 0, duration: flightDuration(distance), lift: lift ?? Math.min(3, distance * 0.04) };
    if (paused || preference.matches) {
      camera.position.copy(point);
      controls.target.copy(target);
      flight = null;
      controls.enabled = !blocked;
      controls.update();
      draw();
    }
  }
  function clearRoom() {
    if (room) {
      scene.remove(room.root);
      room.kit.dispose();
      room = null;
    }
    blocks.forEach((block) => {
      block.root.visible = true;
      block.beacon.visible = false;
      block.name.visible = false;
    });
  }
  function stopActivity() {
    if (!activity) return;
    activity = null; rides.stop();
    if (returnPosition) position = { ...returnPosition };
    returnPosition = null;
    player.visible = true; player.rotation.set(0, 0, 0);
    player.position.set(position.x, groundY, position.z);
    hero.animate(0, 0);
    controls.enabled = !blocked;
    controls.minDistance = 5; controls.maxDistance = 32;
    keys.clear(); pad = { x: 0, z: 0 };
  }
  function startActivity(id: ActivityId) {
    escorted = false;
    releaseLook();
    stopActivity();
    walk();
    returnPosition = { ...position };
    activity = { id, stage: id === "plane" || id === "boat" ? "calling" : "riding" };
    rides.start(id); flight = null; controls.enabled = false;
    keys.clear(); pad = { x: 0, z: 0 };
    update();
  }
  function overview() {
    escorted = false;
    releaseLook();
    stopGear();
    stopActivity();
    parkHero();
    if (active && room)
      position = { x: active.x, z: active.z + active.depth / 2 + 1.2 };
    player.position.set(position.x, groundY, position.z);
    clearRoom();
    active = null;
    mode = "overview";
    controls.minDistance = 15;
    controls.maxDistance = Math.max(330, overviewPosition().length() + 20);
    setFlight(overviewPosition(), new THREE.Vector3(0, 5, 0));
    if (!greeted) sakuraValley.flyPast(overviewPosition());
    greeted = true;
    update();
  }
  function walk() {
    stopGear();
    stopActivity();
    parkHero();
    // Leaving a door: face the street and frame the hero from the front-side.
    const exiting = !!active;
    if (active) {
      position = { x: active.x, z: active.z + active.depth / 2 + 1.2 };
      player.rotation.y = 0;
    }
    clearRoom();
    active = null;
    mode = "street";
    player.position.set(position.x, groundY, position.z);
    controls.minDistance = 5;
    controls.maxDistance = 32;
    setFlight(
      exiting
        ? new THREE.Vector3(position.x + 5, 4.5, position.z + 8)
        : new THREE.Vector3(
            position.x - Math.sin(player.rotation.y) * 5.4,
            2.18,
            position.z - Math.cos(player.rotation.y) * 5.4,
          ),
      new THREE.Vector3(position.x, 1.4, position.z),
    );
    update();
  }
  function inspect(id: string, shot?: { pos: number[]; look: number[] }) {
    escorted = false;
    releaseLook();
    stopGear();
    stopActivity();
    parkHero();
    const building = cityBuildings.find((item) => item.id === id);
    if (!building) return;
    clearRoom();
    active = building;
    position = { x: building.x, z: building.z + building.depth / 2 + 1.2 };
    player.position.set(position.x, groundY, position.z);
    mode = "building";
    blocks.get(id)!.beacon.visible = true;
    blocks.forEach((block, key) => { block.name.visible = key === id; });
    const height = building.floors.length * floorHeight, distance = Math.max(24, height * 1.8);
    controls.minDistance = 8;
    controls.maxDistance = 80;
    if (shot) {
      const point = new THREE.Vector3().fromArray(shot.pos);
      // High enough to pass over the roofs between two chapters.
      setFlight(point, new THREE.Vector3().fromArray(shot.look), Math.max(3, camera.position.distanceTo(point) * 0.4));
    } else setFlight(
      new THREE.Vector3(building.x + distance * .66, height * .45 + distance * .45, building.z + distance * .85),
      new THREE.Vector3(building.x, height * .45, building.z),
    );
    update();
  }
  function enter(id: string, floor: number) {
    escorted = false;
    releaseLook();
    stopGear();
    stopActivity();
    parkHero();
    const building = cityBuildings.find((item) => item.id === id);
    if (!building || floor < 0 || floor >= building.floors.length) return;
    clearRoom();
    active = building;
    mode = "room";
    blocks.get(id)!.root.visible = false;
    blocks.forEach((block) => { block.name.visible = false; });
    room = createFloorRoom(building, floor);
    room.kit.setNight(dusk);
    scene.add(room.root);
    position = { x: building.x, z: building.z + 1.8 };
    player.position.set(position.x, room.floorY + 0.18, position.z);
    player.rotation.y = Math.PI;
    controls.minDistance = 4;
    controls.maxDistance = 19;
    const target = new THREE.Vector3(
      building.x,
      room.floorY + 1.25,
      building.z,
    );
    setFlight(
      new THREE.Vector3(building.x + 7.5, room.floorY + 6, building.z + 10),
      target,
    );
    update();
  }
  // Only the illustrated finish needs a second pass. Everything else, night included,
  // renders straight to the screen, so day and night share one look and its antialiasing.
  let composer: EffectComposer | null = null;
  let inkPass: ReturnType<typeof createIllustrationPass> | null = null;
  let illustrated = false;
  applySky();
  // A panel may cover the city from the start; the people still need their places.
  crowd.update(1 / 60, 0, position, true, null, 0);
  // The graphics driver prepares every shader in the background; drawing first would freeze the page until it is done.
  await Promise.race([renderer.compileAsync(scene, camera), new Promise((resolve) => setTimeout(resolve, 6000))]);
  function dropEffects() {
    composer?.passes.forEach(pass => pass.dispose());
    composer?.dispose();
    composer = inkPass = null;
  }
  function effects() {
    const size = renderer.getSize(new THREE.Vector2());
    if (!composer) {
      const ratio = renderer.getPixelRatio();
      composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(size.x * ratio, size.y * ratio, { type: THREE.HalfFloatType, samples: 4 }));
      composer.addPass(new RenderPass(scene, camera));
      inkPass = createIllustrationPass();
      composer.addPass(inkPass);
      composer.addPass(new OutputPass());
      composer.setPixelRatio(ratio);
      composer.setSize(size.x, size.y);
    }
    inkPass!.uniforms.uResolution.value.copy(size);
    return composer;
  }
  // Blueprint X-ray: every mesh becomes a see-through shell, and neighbouring draw
  // calls get different colours so the batching is visible.
  const xrayMaterials = Array.from({ length: 24 }, (_, i) => kit.track(new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color().setHSL((0.5 + i * 0.618) % 1, 0.7, 0.58) } },
    vertexShader: `varying vec3 vNormal; varying vec3 vView; varying float vFlat;
void main() {
  vec4 local = vec4(position, 1.0);
  vec3 facing = normal;
  #ifdef USE_INSTANCING
  local = instanceMatrix * local;
  facing = mat3(instanceMatrix) * normal;
  #endif
  vec4 view = modelViewMatrix * local;
  vFlat = abs(normalize(mat3(modelMatrix) * facing).y);
  vNormal = normalize(normalMatrix * facing);
  vView = -view.xyz;
  gl_Position = projectionMatrix * view;
}`,
    fragmentShader: `uniform vec3 uColor; varying vec3 vNormal; varying vec3 vView; varying float vFlat;
void main() {
  // Stacked layers add up, so faces stay faint and only silhouettes glow.
  float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 3.0);
  // Paving is all edge-on from the street, and leaves are all edges: both would burn out to white.
  rim *= 1.0 - 0.94 * smoothstep(0.9, 1.0, vFlat);
  #ifdef USE_INSTANCING
  rim *= 0.1;
  #endif
  gl_FragColor = vec4(uColor * (0.025 + rim * 0.8), 1.0);
}`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })));
  const xrayMaterialSet = new Set<THREE.Material>(xrayMaterials);
  const xrayed = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  const blueprint = new THREE.Color("#06121c");
  let xray = false;
  // Runs every X-ray frame so rooms built later and materials swapped by animations are covered.
  function applyXray() {
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh || xrayMaterialSet.has(mesh.material as THREE.Material)) return;
      if (mesh.userData.xray === "hide") {
        if (mesh.visible && !xrayed.has(mesh)) { xrayed.set(mesh, mesh.material); mesh.visible = false; }
        return;
      }
      xrayed.set(mesh, mesh.material);
      mesh.material = xrayMaterials[mesh.id % xrayMaterials.length];
    });
  }
  function setXray(value: boolean) {
    xray = value;
    scene.background = value ? blueprint : null;
    if (value) return applyXray();
    for (const [mesh, material] of Array.from(xrayed)) {
      if (mesh.userData.xray === "hide") mesh.visible = true;
      else mesh.material = material;
    }
    xrayed.clear();
  }
  function inked() {
    return illustrated && qualityTiers[tier].ink;
  }
  function applyQuality(next: QualityTier) {
    tier = next;
    renderer.setPixelRatio(Math.min(devicePixelRatio, qualityTiers[tier].pixelRatio));
    composer?.setPixelRatio(renderer.getPixelRatio());
    shadowTime=-Infinity;
  }
  // Moves along the path and lays the arrows on what is left of it.
  function followPath() {
    if (!directions) return;
    if (path.length > 1 && Math.hypot(path[0].x - position.x, path[0].z - position.z) < .9) path.shift();
    if (!path.length || Math.hypot(position.x - pathFrom.x, position.z - pathFrom.z) > 4 || !clearPath(position, path[0])) {
      path = directions(position);
      pathFrom = { ...position };
    }
    let count = 0, from = position, along = trailGap * 1.4 - (preference.matches ? 0 : (elapsed * 1.5) % trailGap);
    for (const to of path) {
      const length = Math.hypot(to.x - from.x, to.z - from.z);
      for (; along < length && count < trail.instanceMatrix.count; along += trailGap) {
        arrowPose.position.set(from.x + ((to.x - from.x) * along) / length, .17, from.z + ((to.z - from.z) * along) / length);
        arrowPose.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
        arrowPose.updateMatrix();
        trail.setMatrixAt(count++, arrowPose.matrix);
      }
      along -= length;
      from = to;
    }
    trail.count = count;
    trail.instanceMatrix.needsUpdate = true;
  }
  // Name tags are page elements, so they stay sharp and readable. The guide's stop also points the way from off screen.
  function placePins() {
    if (!pins || !pins.childElementCount) return;
    const width = canvas.clientWidth, height = canvas.clientHeight, wide = width > 900;
    const street = mode === "street";
    const big = width >= 2400 ? 1.45 : width >= 1900 ? 1.2 : 1;
    const tags = (Array.from(pins.children) as HTMLElement[]).flatMap((pin) => {
      const building = cityBuildings.find((item) => item.id === pin.dataset.id);
      if (!building) return [];
      const target = building.id === guided;
      pinPoint.set(building.x, street ? 4.4 : building.floors.length * floorHeight + 3, building.z + (street ? building.depth / 2 : 0)).project(camera);
      const behind = pinPoint.z > 1;
      let x = (pinPoint.x * .5 + .5) * width, y = (-pinPoint.y * .5 + .5) * height, side = "";
      let shown = !behind && x > 0 && x < width && y > (street ? 130 : 0) && y < height
        && (!street || Math.hypot(building.x - position.x, building.z - position.z) < 34);
      if (street && target) {
        const left = wide ? 400 : 84, right = width - (wide ? 230 : 84);
        if (behind) x = pinPoint.x > 0 ? -1 : width + 1;
        side = x < left ? "left" : x > right ? "right" : "";
        x = Math.min(right, Math.max(left, x));
        y = behind ? height * .42 : Math.min(height * .6, Math.max(height * (wide ? .2 : .4), y));
        shown = true;
      }
      return [{ pin, target, x, y, side, shown, reach: (pin.textContent ?? "").length * 2.6 * big + 12 }];
    });
    // The guide's stop takes its place first, then the nearest. A tag that would cover another moves to the nearest free spot, with a line back to its roof, or shrinks to a dot. It stays below the message at the top.
    tags.sort((a, b) => Number(b.target) - Number(a.target) || b.y - a.y);
    const taken: { x: number; y: number; reach: number }[] = [];
    let rank = tags.length; // A line from a far roof passes behind the nearer names.
    for (const { pin, x, y, side, reach, shown: inView } of tags) {
      const covers = (left: number, top: number) => taken.some((other) => Math.abs(other.x - left) < other.reach + reach && Math.abs(other.y - top) < 50 * big);
      const quiet = pin.dataset.quiet !== undefined;
      const ceiling = 156 * big;
      let lift = 0, lean = 0, dot = quiet || covers(x, y) || (wide && !street && y < ceiling);
      if (dot && !quiet && wide && !street) {
        let best = Infinity;
        for (let rise = 0; rise <= 210 * big && y - rise > ceiling; rise += 10)
          for (let aside = -240 * big; aside <= 240 * big; aside += 20 * big) {
            const cost = Math.hypot(rise, aside * 1.3);
            if (cost < best && (rise > 20 || Math.abs(aside) < reach * .8) && !covers(x + aside, y - rise)) { best = cost; lift = rise; lean = aside; dot = false; }
          }
      }
      const shown = inView && !(street && dot);
      if (shown && !dot) taken.push({ x: x + lean, y: y - lift, reach });
      pin.toggleAttribute("data-dot", dot);
      pin.dataset.side = side;
      pin.style.visibility = shown ? "visible" : "hidden";
      pin.style.setProperty("--stem", `${Math.hypot(lift, lean)}px`);
      pin.style.setProperty("--lean", `${Math.atan2(lean, lift)}rad`);
      pin.style.zIndex = String(rank--);
      pin.style.transform = `translate(${(x + lean).toFixed(1)}px, ${(y - lift).toFixed(1)}px) translate(-50%, -100%)`;
    }
  }
  function draw() {
    if (lost || parked) return;
    trail.visible = !!guided && mode === "street" && !activity && !cinematic && !gear.rig;
    if (trail.visible) followPath();
    placePins();
    viewLine.set(camera.position,controls.target);
    crowd.clearView(viewLine,mode==="street"&&!activity);
    // The tour stands among the trees as the walking camera does.
    const onFoot = mode === "street" || mode === "building" && !!staged;
    for(const trunk of trunks){
      viewLine.closestPointToPoint(trunk.position,true,closest);
      // Leaves hang about three metres around a trunk, so a camera under them sees nothing else.
      trunk.visible=!onFoot || Math.hypot(camera.position.x-trunk.position.x,camera.position.z-trunk.position.z)>3.4
        && (closest.y>6 || Math.hypot(closest.x-trunk.position.x,closest.z-trunk.position.z)>.95);
    }
    clearSightline(camera.position,controls.target,onFoot&&activity?.id!=="plane"&&activity?.id!=="boat");
    const fog=scene.fog as THREE.Fog;
    const lift=Math.max(0,camera.position.y-5);
    // The far plane is at 600: fog must close before it, or tall phone views show the sea cut off.
    fog.far=Math.min(575,(224+lift*1.95)*(1-overcast*.22));
    fog.near=Math.min(fog.far-130,(39+lift*1.55)*(1-overcast*.3));
    const now=performance.now();
    // From high up shadows move less than a pixel between frames.
    if(now-shadowTime>=Math.max(qualityTiers[tier].shadowInterval,mode==="overview"?100:0)){
      aimShadow();
      sun.shadow.needsUpdate=true;
      shadowTime=now;
    }
    renderer.info.reset();
    if (comparing) drawBoth();
    else if (xray) {
      applyXray();
      renderer.render(scene, camera);
    } else if (inked()) effects().render();
    else renderer.render(scene, camera);
  }
  // One camera, two cities: each is drawn only on its own side of the cut.
  function drawBoth() {
    const width = canvas.clientWidth, height = canvas.clientHeight, edge = Math.round(split * width);
    if (cut) cut.style.transform = `translateX(${edge}px)`;
    renderer.setScissorTest(true);
    if (edge > 0) {
      renderer.setScissor(0, 0, edge, height);
      renderer.render(scene, camera);
    }
    if (edge < width) {
      renderer.setScissor(edge, 0, width - edge, height);
      unbuilt.render(renderer, camera, [ambient, sun]);
    }
    renderer.setScissorTest(false);
  }
  // Looks at one front door. Whatever stands between it and the camera steps aside, in both cities.
  function compareView(id: string) {
    const building = cityBuildings.find((item) => item.id === id)!;
    const target = new THREE.Vector3(building.x, 5, building.z), across = .42, towards = .91;
    for (const [object, x, z] of [...standing(), [sakuraValley.cinema, -23, 34] as const])
      object.visible = (x - building.x) * across + (z - building.z) * towards < 6;
    setFlight(new THREE.Vector3(across * 22, 9.5, towards * 22).add(target), target);
  }
  function clearAside() {
    for (const [object] of standing()) object.visible = true;
    sakuraValley.cinema.visible = true;
  }
  function standing() {
    return cityBuildings.flatMap(({ id, x, z }) => [blocks.get(id)!.root, unbuilt.models.get(id)].flatMap((object) => (object ? [[object, x, z] as const] : [])));
  }
  // Opens the comparison at one stop or over the whole island; undefined closes it.
  function compare(id?: string | null) {
    if (id === undefined) {
      if (!comparing) return;
      comparing = null;
      clearAside();
      overview();
      return;
    }
    if (!comparing) {
      // The paper city is built from the materials on show, so they must be the real ones.
      if (xray) setXray(false);
      overview();
      unbuilt.prepare();
      split = splitGoal = 1;
    }
    comparing = { id };
    clearAside();
    if (id) compareView(id);
    else {
      // A little lower in the frame than usual: the panel sits under the island.
      const target = new THREE.Vector3(7, 0, 8.5);
      setFlight(overviewPosition().add(target), target);
    }
    unbuilt.refresh();
    update();
  }
  const pacer = createFramePacer();
  const intervals = new Float32Array(120);
  let intervalCount = 0;
  function frame(time: number) {
    if (!pacer.ready(time)) return;
    const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.1) : 0;
    if (lastTime) intervals[intervalCount++ % intervals.length] = time - lastTime;
    // The film and the tour count too. A dialog over a still scene, or the first moments after a pause, do not.
    if (lastTime && quality === "auto" && (!still() || flight) && time > settled) {
      const next = governor.sample(time - lastTime);
      if (next) applyQuality(next);
    }
    lastTime = time;
    const started = performance.now();
    if (cinematic && filmPos && filmLook) {
      flight = null;
      controls.enabled = false;

      filmPos.getPoint(filmT, camera.position);
      filmLook.getPoint(filmT, controls.target);
      camera.lookAt(controls.target);
    }
    if (flight) {
      flight.elapsed += delta;
      const progress = flightProgress(flight.elapsed, flight.duration);
      camera.position.lerpVectors(flight.startPosition, flight.position, progress);
      camera.position.y += Math.sin(progress * Math.PI) * flight.lift;
      controls.target.lerpVectors(flight.startTarget, flight.target, progress);
      if (flight.elapsed >= flight.duration) {
        camera.position.copy(flight.position);
        controls.target.copy(flight.target);
        flight = null;
        controls.enabled = !blocked;
        controls.update();
      } else {
        camera.lookAt(controls.target);
      }
    }
    const canMove = !activity && !blocked && !flight && !paused;
    const raw = {
      x:
        pad.x +
        (keys.has("d") || keys.has("arrowright") ? 1 : 0) -
        (keys.has("a") || keys.has("arrowleft") ? 1 : 0),
      z:
        pad.z +
        (keys.has("s") || keys.has("arrowdown") ? 1 : 0) -
        (keys.has("w") || keys.has("arrowup") ? 1 : 0),
    };
    applyLook();
    const azimuth = Math.atan2(
      camera.position.x - controls.target.x,
      camera.position.z - controls.target.z,
    );
    const previous = { ...position };
    let facing = player.rotation.y,
      moved = false;
    gear.scan(position,canMove?delta:0,mode==="street"&&!driving&&!activity&&!cinematic);
    if(gear.rig){
      gear.advance(canMove?delta:0,canMove?raw:{x:0,z:0},azimuth,keys,preference.matches);
      const body=gear.rig;
      position={x:body.x,z:body.z};
      sprinting=false;
      jumpY=jumpSpeed=0;
      velocity.set(0,0);
      if(!flight){
        const wall=body.wall ?? body.mantle;
        const speed=Math.hypot(body.vx,body.vz);
        const ease=1-Math.exp(-delta*6);
        const lookAhead=preference.matches ? 0 : .085;
        lead.x+=(body.vx*lookAhead-lead.x)*ease;
        lead.z+=(body.vz*lookAhead-lead.z)*ease;
        shift.set(body.x+lead.x-controls.target.x,
          (body.y+1.18+body.vy*.078-controls.target.y)*(1-Math.exp(-delta*10)),
          body.z+lead.z-controls.target.z);
        camera.position.add(shift);
        controls.target.add(shift);
        if(!looking() && (wall || time-lastDrag>1600) && !cameraPulled){
          const lift=Math.min(1,body.y/12);
          const pitch=wall ? .14 : .21+.27*lift;
          const radius=wall ? 5.4 : 5.6+1.2*lift+speed*.095;
          const heading=wall ? Math.atan2(wall.axis==="x"?wall.sign:0,wall.axis==="z"?wall.sign:0) : azimuth;
          const angle=azimuth+wrapAngle(heading-azimuth)*ease;
          suitOrbit.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle));
          camera.position.lerp(suitOrbit.multiplyScalar(radius).add(controls.target),wall?1:1-Math.exp(-4*delta));
        }
      }
    } else if (driving) {
      gestureStart=-10;
      const before=carState;
      const steer = THREE.MathUtils.clamp(raw.x, -1, 1);
      if (canMove && !(race && race.clock < 0))
        carState = driveCar(
          carState,
          {
            throttle: THREE.MathUtils.clamp(-raw.z, -1, 1),
            steer,
            boost: keys.has("shift"),
            brake: keys.has(" "),
          },
          delta,
        );
      for (const other of traffic.positions())
        if (blocksDrive(before,carState,other)) {
          carState = { ...before, speed: 0, steering:0, slip:0 };
          break;
        }
      heroCar.animate(preference.matches ? 0 : delta, carState.speed, carState.steering ?? steer, keys.has(" ") || raw.z * carState.speed > 0);
      heroCar.root.position.set(carState.x, 0.1, carState.z);
      heroCar.root.rotation.y = carState.heading;
      position = { x: carState.x, z: carState.z };
      facing = carState.heading;
      if (race && canMove) {
        const lap = advanceRace(race, carState, delta);
        raceTrack.update(race);
        // The result card has buttons, so the pointer comes back.
        if (lap) releaseLook();
        if (lap && isRecord(race)) {
          saveLap((bestLap = lap));
          celebrate();
        }
      }
      moved = carState.speed !== 0;
      sprinting = keys.has("shift") && Math.abs(carState.speed) > 15;
    } else {
      // Input is relative to where the camera looks, like a third-person game.
      const forward = { x: -Math.sin(azimuth), z: -Math.cos(azimuth) };
      const right = { x: -forward.z, z: forward.x };
      const desired = canMove
        ? new THREE.Vector2(
            right.x * raw.x - forward.x * raw.z,
            right.z * raw.x - forward.z * raw.z,
          )
        : new THREE.Vector2();
      if (mode==="street" && controls.minDistance < 2 && desired.length()) {
        walk();
        desired.set(0,0);
      }
      if (desired.length() || keys.has(" ")) escorted = false;
      if (escorted && canMove && mode === "street" && guided && path.length) {
        const door = doorPoint(guided)!, next = path[0];
        // Half a second without progress means something new is in the way: open the door instead of pushing a wall.
        stuck = velocity.length() > .5 && Math.hypot(position.x - lastStep.x, position.z - lastStep.z) < .01 ? stuck + delta : 0;
        lastStep = { ...position };
        if (stuck > .5 || Math.hypot(door.x - position.x, door.z - position.z) < .9) {
          escorted = false;
          options.onEnter(guided);
        } else desired.set(next.x - position.x, next.z - position.z).normalize();
      }
      if (desired.length() > 1) desired.normalize();
      sprinting = canMove && keys.has("shift") && desired.length() > 0.1;
      velocity.lerp(desired, 1 - Math.exp(-(desired.length() ? 12 : 16) * delta));
      if (velocity.length() < 0.01) velocity.set(0, 0);
      if (canMove && keys.has(" ") && jumpY === 0 && !preference.matches)
        jumpSpeed = 7;
      if (jumpY > 0 || jumpSpeed > 0) {
        jumpSpeed -= 24 * delta;
        jumpY = Math.max(0, jumpY + jumpSpeed * delta);
        if (jumpY === 0) jumpSpeed = 0;
      }
      const pace = velocity.length() * (sprinting ? 1.8 : escorted ? 1.5 : 1);
      if (pace > .1 || jumpY > 0) gestureStart=-10;
      const gesture = cinematic ? (filmT-.925)*62 : elapsed-gestureStart;
      hero.animate(preference.matches ? 0 : delta, preference.matches ? 0 : pace,
        jumpY > 0, preference.matches ? 0 : elapsed, jumpSpeed, preference.matches ? -1 : gesture);
      if (velocity.length() && canMove) {
        if (mode === "overview" || mode === "building") {
          pointerLeave();
          canvas.style.cursor = "grab";
          mode = "street";
          clearRoom();
          active = null;
          controls.minDistance = 5;
          controls.maxDistance = 32;
        }
        const input = { x: velocity.x, z: velocity.y };
        if (mode === "room" && active && room) {
          const step = delta * (sprinting ? 5.5 : 3.5);
          position = {
            x: THREE.MathUtils.clamp(
              position.x + input.x * step,
              active.x - active.width / 2 + 0.7,
              active.x + active.width / 2 - 0.7,
            ),
            z: THREE.MathUtils.clamp(
              position.z + input.z * step,
              active.z - active.depth / 2 + 0.7,
              active.z + active.depth / 2 - 0.7,
            ),
          };
        } else position = moveCitizen(position, input, delta, sprinting ? 11 : escorted ? 9 : 6);
        // Ease the turn instead of snapping to the new heading.
        const turn = wrapAngle(Math.atan2(input.x, input.z) - player.rotation.y);
        player.rotation.y += turn * (1 - Math.exp(-14 * delta));
        facing = player.rotation.y;
        moved = true;
      }
    }
    if (moved && mode === "street") {
      const shift = new THREE.Vector3(
        position.x - previous.x,
        0,
        position.z - previous.z,
      );
      const anchor = new THREE.Vector3(position.x, 0, position.z);
      if (camera.position.distanceTo(anchor) > 34) {
        camera.position.copy(anchor).add(new THREE.Vector3(0, 5.5, 9));
        controls.target.copy(anchor).add(new THREE.Vector3(0, 1.4, 0));
      } else {
        camera.position.add(shift);
        controls.target.add(shift);
      }
      // Swing the camera behind the hero (or car) unless the visitor is steering it.
      const behind = wrapAngle(facing + Math.PI - azimuth);
      const reversing = driving && carState.speed < 0;
      if (!looking() && !gear.hunting && time - lastDrag > 1200 && !reversing && Math.abs(behind) < (driving || escorted ? Math.PI : 1.9)) {
        const offset = camera.position.clone().sub(controls.target);
        offset.applyAxisAngle(
          new THREE.Vector3(0, 1, 0),
          behind * (1 - Math.exp(-(driving ? 4 : sprinting || escorted ? 3 : 1.6) * delta)),
        );
        camera.position.copy(controls.target).add(offset);
      }
      controls.update();
    }
    player.position.set(
      position.x,
      (room ? room.floorY + 0.18 : groundY) + jumpY + (gear.rig ? gear.rig.y+.8*(1-Math.cos(player.rotation.x)):0),
      position.z,
    );
    gear.drawCable();
    footShadow.visible=(!gear.rig || gear.rig.grounded) && player.visible && !activity && !room;
    footShadow.position.set(position.x,.122+(gear.rig?.y??0),position.z);
    const fov = preference.matches
      ? 48
      : gear.rig ? 48+Math.min(9,Math.hypot(gear.rig.vx,gear.rig.vz)*.5) : driving
        ? 48 + Math.min(Math.abs(carState.speed), 30) * 0.4
        : sprinting
          ? 58
          : 48;
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov += (fov - camera.fov) * (1 - Math.exp(-6 * delta));
      camera.updateProjectionMatrix();
    }
    if (living && !still() && !preference.matches) worldSeconds += delta;
    applySky(preference.matches ? undefined : delta);
    // Five lights first, then sixty, once the camera is there and night has fallen.
    if (staged?.lights) {
      staged.clock += delta;
      policyLights.show(preference.matches ? staged.lights : Math.round(5 + (staged.lights - 5) * THREE.MathUtils.clamp((staged.clock - 3.6) / 2.6, 0, 1)));
    }
    checkpoint.material.visible = mode !== "room";
    if (checkpoint.visible && !preference.matches) {
      checkpoint.scale.set(1 + Math.sin(time * 0.004) * 0.08, 1, 1 + Math.sin(time * 0.004) * 0.08);
      checkpoint.rotation.y = time * 0.001;
    }
    if (!paused && !preference.matches && !still()) {
      elapsed += delta;
      // Traffic yields to whatever the visitor is controlling.
      traffic.update(
        delta,
        mode === "street" ? [position, carState] : [carState],
      );

      kit.world.time.value = elapsed;
      island.update(elapsed);
      construction.update(elapsed, delta);
      courtyard.update(elapsed);
      sakuraValley.update(elapsed, mode !== "room" && camera.position.distanceTo(cinemaView) < 95);
      banner.update(elapsed, (1 - 0.35 * dusk) * (1 - 0.7 * hush));
      crowd.update(
        delta,
        elapsed,
        position,
        true,
        driving && Math.abs(carState.speed) > 4 ? carState : null,
        tier === "low" ? 0 : mode === "street" ? 20 : 0,
      );
    } else if (!still()) {
      crowd.update(0, elapsed, position, false);
    }
    if (activity) {
      const ride = rides.update(!paused && !blocked ? delta : 0, preference.matches && !paused && !blocked, raw);
      if (ride) {
        activity = { id: ride.id, stage: ride.stage, passenger: ride.passenger, guidance:ride.guidance,manual:ride.manual, speed:ride.speed, altitude:ride.altitude, airborne:ride.airborne };
        controls.enabled = false;
        const smoothing = 1 - Math.exp(-(ride.manual?9:3) * delta);
        camera.position.lerp(ride.eye, smoothing);
        controls.target.lerp(ride.target, smoothing);
        camera.lookAt(controls.target);
        player.visible = !(ride.id === "plane" && ride.stage === "riding");
        player.position.copy(ride.person); player.rotation.set(0, ride.heading, 0);
        hero.legs.forEach(({ hip, knee }) => { hip.rotation.x = ride.stage === "riding" ? -Math.PI / 2 : 0; knee.rotation.x = ride.stage === "riding" ? Math.PI / 2 : 0; });
      }
    }
    if (!cinematic && !flight && controls.enabled) controls.update(delta);
    if (mode === "street" && !flight && !activity && !cinematic) avoidWalls(delta);
    if (comparing) split += (splitGoal - split) * (1 - Math.exp(-delta * (splitHeld ? 30 : 3.2)));
    fireworks.update(delta, renderer.domElement.height, camera);
    draw();
    frames++;
    busy += performance.now() - started;
    // The film hides the city UI, so skip the React snapshot that would re-render it.
    if (!cinematic && time - lastEmit > 180) {
      lastEmit = time;
      update();
    }
  }
  let settled = 0;
  function sync() {
    renderer.setAnimationLoop(null);
    lastTime = 0;
    settled = performance.now() + 1500;
    pacer.reset();
    governor.reset();
    intervalCount = 0;
    if (lost || parked) return;
    draw();
    if (visible && !document.hidden && !paused)
      renderer.setAnimationLoop(frame);
  }
  // Sweep there while the loop runs; arrive at once when nothing is animating.
  function refreshSky() {
    if (paused || parked || preference.matches || !lastTime) applySky();
    update();
    draw();
  }
  function drawOnControlChange() {
    if (paused) draw();
  }
  controls.addEventListener("change", drawOnControlChange);
  function overviewPosition() {
    return new THREE.Vector3(81, 102, 94).multiplyScalar(Math.max(.92, 1.25 / camera.aspect));
  }
  let sized = false;
  const resize = new ResizeObserver(() => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    // Only an untouched overview is framed again; a view the visitor turned stays as they left it.
    const untouched = !sized || camera.position.distanceTo(overviewPosition()) < 1;
    sized = true;
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();
    // The window may have moved to a sharper screen.
    renderer.setPixelRatio(Math.min(devicePixelRatio, qualityTiers[tier].pixelRatio));
    composer?.setPixelRatio(renderer.getPixelRatio());
    renderer.setSize(rect.width, rect.height, false);
    composer?.setSize(rect.width, rect.height);
    if (mode === "overview" && !comparing) {
      controls.maxDistance = Math.max(330, overviewPosition().length() + 20);
      if (flight) flight.position.copy(overviewPosition());
      else if (untouched) {
        camera.position.copy(overviewPosition());
        controls.target.set(0, 5, 0);
        controls.update();
      }
    }
    draw();
  });
  resize.observe(canvas);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  intersection.observe(canvas);
  function keyDown(event: KeyboardEvent) {
    if (
      blocked ||
      (event.target as HTMLElement)?.closest(
        "input,textarea,dialog,[contenteditable=true]",
      )
    )
      return;
    // Browser shortcuts are not for the hero, and macOS never reports the letter being let go.
    if (event.metaKey || event.ctrlKey) { keys.clear(); return; }
    const key = keyName(event);
    if(!event.altKey&&!event.repeat){
      if(key==="m"){toggleLook();return}
      if(key==="escape"&&looking()){releaseLook();return}
      if(key==="1"||key==="2"){suitAction(key==="1"?"kestrel":"loom");return}
      if((key==="v"||key==="escape")&&(gear.rig||gear.hunting)){suitAction("exit");return}
      if(key==="q"&&gear.rig){suitAction("wall");return}
    }
    if((gear.rig||gear.hunting)&&["c","g","f","e"].includes(key))return;
    if (activity) {
      if (key === "escape") { stopActivity(); walk(); update(); return; }
      if (key === "e" && !event.repeat) rides.board(true);
      if (key === "c" && !event.repeat) rides.toggleView();
      if(key==="l"&&!event.repeat) rides.lineUp();
      if (activity.manual && ["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(key)){
        event.preventDefault();keys.add(key);
      }
      return;
    }
    if(key==="escape"&&race){endRace();return}
    if(key==="r"&&driving&&!event.repeat){recoverCar();return}
    if(key==="g" && mode==="street" && !driving && !event.repeat)gestureStart=elapsed;
    if (key === "c" && !event.repeat && mode === "street" && !driving && !flight) {
      if (controls.minDistance < 2) walk();
      else {
        controls.minDistance = .85;
        const angle = player.rotation.y + .24;
        setFlight(new THREE.Vector3(position.x + Math.sin(angle)*1.08,1.64,position.z + Math.cos(angle)*1.08),new THREE.Vector3(position.x,1.57,position.z));
      }
      return;
    }
    if (key === "e" && !event.repeat && mode === "street" && !driving) {
      const nearby = nearestActivity(position.x, position.z);
      if (nearby && !nearestDoor(position)) { options.onActivity(nearby); return; }
    }
    // Space still activates a focused button.
    if (!gear.rig && key === " " && (event.target as HTMLElement)?.closest("button,a")) return;
    if (
      [
        "w",
        "a",
        "s",
        "d",
        "arrowup",
        "arrowdown",
        "arrowleft",
        "arrowright",
        "shift",
        " ",
      ].includes(key)
    ) {
      event.preventDefault();
      keys.add(key);
    }
    if (key === "f" && !event.repeat) toggleCar();
    if (key === "e" && !event.repeat && !driving) {
      if (mode === "room") options.onRead();
      else {
        const building = nearestDoor(position);
        if (building) options.onEnter(building.id);
        else if (mode === "street" && !event.repeat && carDistance() >= 3.4) pointToDoor();
      }
    }
  }
  // E away from any door names the closest one, seen from the camera.
  let noteTimer = 0;
  function note(text: string) {
    options.onHover(text);
    clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => options.onHover(lastHover), 3500);
  }
  function pointToDoor() {
    const [door] = cityBuildings
      .map(({ id, x, z, depth }) => ({ id, dx: x - position.x, dz: z + depth / 2 + 1 - position.z }))
      .sort((a, b) => Math.hypot(a.dx, a.dz) - Math.hypot(b.dx, b.dz));
    const view = Math.atan2(controls.target.x - camera.position.x, controls.target.z - camera.position.z);
    const side = wrapAngle(view - Math.atan2(door.dx, door.dz));
    const where = Math.abs(side) < Math.PI / 4 ? "ahead" : Math.abs(side) > Math.PI * 0.75 ? "behind you" : side > 0 ? "to your right" : "to your left";
    note(`Nearest door: ${guideStop(door.id).name} · ${Math.round(Math.hypot(door.dx, door.dz))} m ${where}`);
  }
  function keyUp(event: KeyboardEvent) {
    keys.delete(keyName(event));
  }
  function blur() {
    releaseLook();
    gear.blur();
    keys.clear();
    pad = { x: 0, z: 0 };
  }
  function pointerLeave() {
    hoveredBuilding = null; lastHover = ""; options.onHover(""); syncNames();
  }
  function pointerDown(event: PointerEvent) {
    if(looking())return;
    mousePress=event.pointerType==="mouse"&&event.button===0;
    press = { x: event.clientX, y: event.clientY };
    lastDrag = performance.now();
    dragged = false;
    canvas.focus({ preventScroll: true });
  }
  function pointerMove(event: PointerEvent) {
    if(looking())return;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 5)
      dragged = true;
    if (event.buttons) lastDrag = performance.now();
    if (event.buttons || blocked || flight || mode==="street") return;
    if (event.timeStamp-lastPick<65) return;
    lastPick=event.timeStamp;
    const hit = pick(event);
    const object = hit?.object;
    let target: THREE.Object3D | null = object ?? null;
    while (target && !target.userData.buildingId && !target.userData.action)
      target = target.parent;
    const building = cityBuildings.find(
      (item) => item.id === target?.userData.buildingId,
    );
    hoveredBuilding = building?.id ?? null;
    syncNames();
    const text =
      String(target?.userData.action ?? "").startsWith("ride:")
        ? "Take a seat · start activity"
        : String(target?.userData.action ?? "").startsWith("egg:")
        ? "Inspect this courtyard curiosity"
        : target?.userData.action === "unbuilt"
        ? "The Unbuilt City · What I chose not to build"
        : target?.userData.action === "read"
        ? "Open this floor’s dossier"
        : building
          ? `${building.name} · Read overview`
          : "";
    if (text !== lastHover) {
      lastHover = text;
      options.onHover(text);
    }
    canvas.style.cursor = text ? "pointer" : "grab";
  }
  function pick(event: MouseEvent | PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    raycaster.setFromCamera(
      new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        (-(event.clientY - rect.top) / rect.height) * 2 + 1,
      ),
      camera,
    );
    const targets = room ? [room.root] : mode==="street" ? actions : directoryTargets;
    return raycaster.intersectObjects(targets, true).find((hit) => {
      let ancestor: THREE.Object3D | null = hit.object;
      while (ancestor) {
        if (!ancestor.visible) return false;
        ancestor = ancestor.parent;
      }
      let object: THREE.Object3D | null = hit.object;
      while (object && !object.userData.buildingId && !object.userData.action)
        object = object.parent;
      return !!object;
    });
  }
  function click(event: MouseEvent) {
    if (dragged || blocked || looking()) return;
    if(flight)return;
    if(mode==="street" && mousePress && (driving||gear.rig||gear.hunting)){toggleLook();return}
    const hit = pick(event);
    if (!hit) return;
    let object: THREE.Object3D | null = hit.object;
    while (object && !object.userData.buildingId && !object.userData.action)
      object = object.parent;
    if (String(object?.userData.action ?? "").startsWith("ride:")) options.onActivity(object!.userData.action.slice(5));
    else if (String(object?.userData.action ?? "").startsWith("egg:")) options.onDiscover(object!.userData.action.slice(4));
    else if (object?.userData.action === "unbuilt") options.onUnbuilt();
    else if (object?.userData.action === "read") options.onRead();
    else if (object?.userData.action === "exit") options.onExit();
    else if (object?.userData.buildingId) {
      const building = cityBuildings.find((item) => item.id === object!.userData.buildingId);
      if (building) options.onEnter(building.id);
    }
  }
  function contextLost(event: Event) {
    event.preventDefault();
    lost = true;
    dropEffects();
    environment?.dispose();
    environment = null;
    renderer.setAnimationLoop(null);
    options.onUnavailable();
  }
  // Three re-uploads geometry and textures itself; what was only ever drawn on the GPU is redrawn here.
  function contextRestored() {
    lost = false;
    lightEnvironment();
    shadowTime = -Infinity;
    sync();
    options.onRestored?.();
  }
  canvas.addEventListener("pointerdown", pointerDown);
  canvas.addEventListener("pointermove", pointerMove);
  canvas.addEventListener("pointerleave", pointerLeave);
  canvas.addEventListener("click", click);
  document.addEventListener("pointerlockchange",lockChanged);
  document.addEventListener("pointerlockerror",lockFailed);
  document.addEventListener("mousemove",mouseMotion);
  canvas.addEventListener("webglcontextlost", contextLost);
  canvas.addEventListener("webglcontextrestored", contextRestored);
  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);
  window.addEventListener("blur", blur);
  document.addEventListener("visibilitychange", sync);
  preference.addEventListener("change", sync);
  sync();
  update();
  return {
    toggleLook,
    startActivity,
    toggleActivityView() { rides.toggleView(); update(); },
    lineUpActivity(){rides.lineUp()},
    boardActivity(control=true) { rides.board(control); update(); },
    leaveActivity() { stopActivity(); walk(); update(); return; },
    setIllustrated(value: boolean) { illustrated = value; draw(); },
    setQuality(mode: QualityMode) {
      quality = mode;
      governor.reset();
      applyQuality(mode === "auto" ? governor.tier : mode);
      update();
      draw();
    },
    setXray(value: boolean) { setXray(value); draw(); },
    setBatching(value: boolean) { batched.setMerged(value); draw(); },
    // Averages since the previous call, so the HUD controls the sample window.
    stats() {
      const now = performance.now(), { render, memory } = renderer.info;
      const recent = intervals.slice(0, Math.min(intervalCount, intervals.length)).sort();
      const result = {
        p95Ms: recent[Math.ceil(recent.length * .95) - 1] || 0,
        fps: (frames * 1000) / (now - sampled),
        frameMs: frames ? busy / frames : 0,
        calls: render.calls,
        triangles: render.triangles,
        geometries: memory.geometries,
        textures: memory.textures,
        batchedMeshes: batched.before,
        batches: batched.after,
        pixelRatio: renderer.getPixelRatio(),
        shadows: sun.castShadow,
        gpu,
      };
      frames = 0; busy = 0; sampled = now;
      return result;
    },
    setShowLabels(value: boolean) { showLabels = value; syncNames(); draw(); },
    setHighlight(ids: string[]) {
      highlighted.forEach((id) => { if (!ids.includes(id) && active?.id !== id) blocks.get(id)!.beacon.visible = false; });
      highlighted = new Set(ids);
      syncNames();
      draw();
    },
    celebrateDiscovery() { courtyard.celebrate(); },
    visitPlace(id: string) {
      escorted = false;
      stopGear();
      stopActivity();
      const place = valleyPlaces.find(item => item.id === id);
      if (!place) return;
      parkHero(); clearRoom(); active = null; mode = "street";
      position = { x: place.x, z: place.z };
      player.position.set(position.x, groundY, position.z);
      player.rotation.y = Math.PI;
      controls.minDistance = 5; controls.maxDistance = 80;
      const target = new THREE.Vector3(place.x, 2, place.z - 4);
      const offset = (id === "courtyard" ? new THREE.Vector3(14, 8, 6) : new THREE.Vector3(9, 7, 16)).multiplyScalar(Math.max(1, 0.95 / camera.aspect));
      setFlight(target.clone().add(offset), target);
      update();
    },
    overview,
    // Start (shots) or end (null) the scroll film. Ending glides up to the overview.
    film(shots: { pos: number[]; look: number[] }[] | null) {
      if (!shots) {
        if (!cinematic) return;
        cinematic = false;
        policyLights.show(0);
        filmPos = filmLook = null;
        // A project, the tour or the unbuilt city may already have taken the camera.
        if (mode === "street") overview();
        return;
      }
      stopActivity();
      position = { x: 0, z: 7 };
      player.rotation.y = 0;
      walk();
      flight = null;
      const curve = (key: "pos" | "look") =>
        new THREE.CatmullRomCurve3(shots.map((s) => new THREE.Vector3(...(s[key] as [number, number, number]))), false, "centripetal");
      filmPos = curve("pos"); filmLook = curve("look");
      filmT = 0;
      cinematic = true;
    },
    filmAt(t: number, scene: { darkness: number; lights: number }) {
      filmT = Math.min(1, Math.max(0, t));
      filmDark = scene.darkness;
      policyLights.show(scene.lights);
    },
    // The light of one tour chapter or of Match a job; null gives the city its own sky back.
    stage(scene: { darkness: number; lights?: number; only?: string[] } | null) {
      staged = scene && { darkness: scene.darkness, lights: scene.lights ?? 0, only: !!scene.only, clock: 0 };
      policyLights.show(staged && (paused || preference.matches) ? staged.lights : 0);
      lightOnly(scene?.only ?? null);
      if (paused || preference.matches) applySky();
      draw();
    },
    walk() {
      // Starting from the city view, look the way the guide points.
      const next = mode === "overview" && directions?.(position)[0];
      if (next) player.rotation.y = Math.atan2(next.x - position.x, next.z - position.z);
      walk();
    },
    inspect,
    enter,
    recoverCar,
    startRace,
    endRace,
    compare,
    // held: the visitor is dragging, so the cut keeps up with the hand.
    setSplit(value: number, held = false) {
      splitGoal = THREE.MathUtils.clamp(value, 0, 1);
      splitHeld = held;
      if (preference.matches || paused) { split = splitGoal; draw(); }
    },
    setCut(line: HTMLElement | null) { cut = line; },
    raceClock: () => race && { time: race.clock, turn: raceTurn(race, carState) },
    celebrate,
    suitAction,
    toggleCar,
    // Marks one address: a column at its door and arrows on the way there.
    setGuide(id: string | null) {
      const door = id ? doorPoint(id) : null;
      guided = door ? id : null;
      directions = door && directionsTo(door);
      path = [];
      if (!door) escorted = false;
      checkpoint.visible = !!door;
      if (door) checkpoint.position.set(door.x, 3.5, door.z);
      draw();
    },
    // Walks to the guide's stop and opens it. Any movement key hands control back.
    escort(value: boolean) {
      if (value && guided && preference.matches) { options.onEnter(guided); return; }
      if (value && driving) toggleCar();
      controls.minDistance = 5;
      escorted = value && !!guided;
      stuck = 0;
      if (escorted) { releaseLook(); canvas.focus({ preventScroll: true }); }
      update();
    },
    setPins(root: HTMLElement | null) { pins = root; placePins(); },
    setMovement(value: CityPoint) {
      pad = value;
    },
    setBlocked(value: boolean) {
      blocked = value;
      controls.enabled = !value && !flight && !activity;
      blur();
    },
    setPaused(value: boolean) {
      if(value)releaseLook();
      gear.pause(value);
      paused = value;
      if (value && flight) {
        camera.position.copy(flight.position);
        controls.target.copy(flight.target);
        flight = null;
        controls.enabled = !blocked;
        controls.update();
      }
      sync();
    },
    // One fresh frame, read back before the browser may clear the drawing buffer.
    capture(): Promise<Blob | null> {
      return new Promise((resolve) => {
        if (lost || parked) return resolve(null);
        draw();
        canvas.toBlob(resolve, "image/png");
      });
    },
    setWeather(value: WeatherMode) {
      weatherMode = value;
      refreshSky();
    },
    // Holds the city at one time of day; null hands it back to the clock or the day/night button.
    setTimeOfDay(value: number | null) {
      heldTime = value === null ? null : THREE.MathUtils.clamp(value, 0, 1);
      refreshSky();
    },
    // Stops everything while the canvas is hidden behind another tab.
    setParked(value: boolean) {
      if (parked === value) return;
      parked = value;
      if (value) releaseLook();
      gear.pause(value || paused);
      sync();
    },
    setLiving(value: boolean) {
      living = value;
      refreshSky();
    },
    setNight(value: boolean) {
      manualTime = value ? 1 : 0;
      refreshSky();
    },
    dispose() {
    releaseLook();
      renderer.setAnimationLoop(null);
      resize.disconnect();
      intersection.disconnect();
      controls.removeEventListener("change", drawOnControlChange);
      controls.dispose();
      canvas.removeEventListener("pointerdown", pointerDown);
      canvas.removeEventListener("pointermove", pointerMove);
      canvas.removeEventListener("pointerleave", pointerLeave);
      canvas.removeEventListener("click", click);
      document.removeEventListener("pointerlockchange",lockChanged);
      document.removeEventListener("pointerlockerror",lockFailed);
      document.removeEventListener("mousemove",mouseMotion);
      canvas.removeEventListener("webglcontextlost", contextLost);
      canvas.removeEventListener("webglcontextrestored", contextRestored);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", sync);
      preference.removeEventListener("change", sync);
      room?.kit.dispose();
      gear.clear();
      kit.dispose();
      environment?.dispose();
      sun.dispose();
      unbuilt.dispose();
      dropEffects();
      renderer.dispose();
    },
  };
}
