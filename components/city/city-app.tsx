"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  BookOpen,
  Building2,
  CarFront,
  Camera,
  ChevronDown,
  ChevronUp,
  CloudLightning,
  Footprints,
  Gauge,
  Link2,
  Home,
  Info,
  Map,
  Moon,
  Pause,
  Play,
  Star,
  SquareTerminal,
  Sun,
} from "lucide-react";
import {
  cityBuildings,
  cityMissions,
  cityRoute,
  doorPoint,
  parseCityRoute,
  type CityRoute,
} from "@/lib/city-layout";
import { labProjects, personal, projects } from "@/lib/data";
import { nextProject } from "@/lib/city-content";
import type { createCity, CitySnapshot } from "./engine";
import DiscoveryJournal from "./discovery-journal";
import { isDiscovery, restoreDiscoveries, advanceSecret, type DiscoveryId } from "@/lib/city-discoveries";
import CityDirectory from "./directory";
import CityDialog from "./dialog";
import { activities, type ActivityId } from "@/lib/city-activities";
import dynamic from "next/dynamic";
import Dossier from "./dossier";
import SuitHud from "./suit-hud";
import CityMinimap from "./minimap";
import PerfHud from "./perf-hud";
import Terminal from "./terminal";
import GithubPulse from "./github-pulse";
import type { TermAction } from "@/lib/terminal";
import HireCard from "./hire-card";
import Story from "./story";
import { cityTour } from "@/lib/city-tour";
import DirectionPad from "./dpad";
import PhotoMode from "./photo-mode";
import { filmShots } from "@/lib/city-film";
import { filmBus } from "@/lib/film-bus";
const initialSnapshot: CitySnapshot = {
  mode: "overview",
  position: { x: 0, z: 7 },
  nearby: null,
  heading: 0,
  sprinting: false,
  driving: false,
  nearCar: false,
  car: { x: -1.56, z: 8.8, heading: 0, speed: 0 },
};
const visitKey = "anush-buildverse-city-addresses";
// Addresses discovered to reach each Hire Level star.
const hireSteps = [1, 3, 6, 9, 12];
const buildingName = (id: string) =>
  cityBuildings.find((building) => building.id === id)?.name ?? id;
const hireLevel = (count: number) =>
  hireSteps.filter((step) => count >= step).length;
const Showcase = dynamic(() => import("./showcase"));
const TestDrive = dynamic(() => import("./test-drive"));
const InterviewStudio = dynamic(() => import("./interview-studio"));
export default function CityApp({ film = false, parked = false, onReady }: { film?: boolean; parked?: boolean; onReady?: () => void } = {}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof createCity>>();
  const actions = useRef<{
    activity: (id: ActivityId) => void;
    enter: (id: string, floor: number, reading?: boolean) => void;
    discover: (id: string) => void;
    read: () => void;
    exit: () => void;
    play: () => void;
    photo: () => void;
  }>({
    activity: () => {},
    enter: () => {},
    discover: () => {},
    read: () => {},
    exit: () => {},
    play: () => {},
    photo: () => {},
  });
  const filmRef = useRef(film);
  filmRef.current = film;
  const routeRef = useRef<CityRoute | null>(null);
  const [route, setRoute] = useState<CityRoute | null>(null);
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [ready, setReady] = useState(false),
    [unavailable, setUnavailable] = useState(false);
  const [directory, setDirectory] = useState(false),
    [help, setHelp] = useState(false),
    [expanded, setExpanded] = useState(false);
  const [activityMenu, setActivityMenu] = useState(false);
  const [activityRequest, setActivityRequest] = useState<{ id: ActivityId } | null>(null);
  const [journal, setJournal] = useState(false);
  const [selectedDiscovery, setSelectedDiscovery] = useState<DiscoveryId | null>(null);
  const [discoveries, setDiscoveries] = useState<DiscoveryId[]>([]);
  const [illustrated, setIllustrated] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [place, setPlace] = useState<string | null>(null);
  const [living, setLiving] = useState(true);
  const [photo, setPhoto] = useState(false);
  const [night, setNight] = useState(false),
    [paused, setPaused] = useState(false);
  const [hover, setHover] = useState("");
  const [perf, setPerf] = useState(false);
  const [terminal, setTerminal] = useState(false);
  const [xray, setXray] = useState(false);
  const [resumePaused,setResumePaused]=useState(false);
  const [tour, setTour] = useState<number | null>(null);
  const [hire, setHire] = useState(false);
  const [copied, setCopied] = useState(false);
  const perfStats = useCallback(() => engine.current?.stats(), []);
  const perfBatching = useCallback((value: boolean) => engine.current?.setBatching(value), []);
  const tier = snapshot.quality?.tier;
  const [travel, setTravel] = useState<"overview" | "walk">("overview");
  const [enterVersion, setEnterVersion] = useState(0);
  const [visited, setVisited] = useState<string[]>([]);
  // One big GTA-style announcement at a time: level ups, checkpoints, missions.
  const [banner, setBanner] = useState<{
    id: number;
    title: string;
    sub: string;
    stars?: number;
  } | null>(null);
  const announce = (title: string, sub: string, stars?: number) =>
    setBanner({ id: Date.now(), title, sub, stars });
  const [mission, setMission] = useState<{ index: number; stop: number } | null>(
    null,
  );
  const active =
    cityBuildings.find((building) => building.id === route?.id) ?? null;
  const floor = route?.floor ?? 0;
  const upNext = active && nextProject(active.id);
  const driveOpen = active?.id === "experience" && floor === 1;
  const studioOpen = active?.kind === "experience" || active?.kind === "project" || active?.kind === "lab";
  function updateRoute(next: CityRoute | null, replace = false) {
    setTour(null);
    routeRef.current = next;
    setRoute(next);
    const url = next ? cityRoute(next) : "#city";
    // Repeating the current address must not add a Back step.
    window.history[replace || url === window.location.hash ? "replaceState" : "pushState"](null, "", url);
  }
  function visit(id: string, level = 0, reading = false) {
    setPlace(null);
    const building = cityBuildings.find((item) => item.id === id);
    if (!building || level < 0 || level >= building.floors.length) return;
    setDirectory(false);
    setHelp(false);
    setExpanded(false);
    // Walking into a different building opens its story at once; no second click is needed.
    const entering = routeRef.current?.id !== id;
    updateRoute({ id, floor: level, reading: reading || unavailable || entering });
    setEnterVersion((current) => current + 1);
    if (
      !visited.includes(id) &&
      hireLevel(visited.length + 1) > hireLevel(visited.length)
    ) {
      const level = hireLevel(visited.length + 1);
      announce(
        level === 5 ? "All five stars earned" : "New star earned",
        level === 5
          ? "The Contact Terminal is waiting for you."
          : `${hireSteps[level] - visited.length - 1} more addresses to the next star`,
        level,
      );
    }
    setVisited((current) => {
      const next = current.includes(id) ? current : [...current, id];
      try {
        sessionStorage.setItem(visitKey, JSON.stringify(next));
      } catch {
        /* Exploration works without browser storage. */
      }
      return next;
    });
  }
  function openDossier() {
    if (routeRef.current) updateRoute({ ...routeRef.current, reading: true });
  }
  const [returnChapter,setReturnChapter]=useState<number|null>(null);
  function closeDossier() {
    if(returnChapter!==null){
      updateRoute(null,true);
      setResumePaused(true);
      setTour(returnChapter);
      setReturnChapter(null);
      return;
    }
    if (routeRef.current)
      updateRoute({ ...routeRef.current, reading: false }, true);
  }
  function exitStudio() {
    setReturnChapter(null);
    setPlace(null);
    setTravel("walk");
    updateRoute(null, true);
    if (unavailable) setDirectory(true);
    else requestAnimationFrame(() => canvas.current?.focus({preventScroll:true}));
  }
  function goOverview() {
    setPlace(null);
    setHelp(false);
    setTravel("overview");
    updateRoute(null);
    engine.current?.overview();
  }
  function launchActivity(id: ActivityId) {
    setActivityMenu(false); goWalking(); setBanner(null); setActivityRequest({ id });
  }
  function leaveStory(){
    setPlace(null);
    setTravel("walk");
    setMission(current=>current??{index:0,stop:0});
    setBanner(null);
    setResumePaused(false);
    updateRoute(null);
    engine.current?.exitStory();
  }
  function startTour() {
    setResumePaused(false);
    setHelp(false); setDirectory(false); setHire(false); setBanner(null);setPaused(false);
    if (routeRef.current) updateRoute(null);
    setTour(0);
  }
  function startJourney() {
    goWalking();
    setBanner(null);
  }
  function goWalking() {
    setPlace(null);
    if (!mission) {
      setMission({ index: 0, stop: 0 });
    }
    setHelp(false);
    setTravel("walk");
    updateRoute(null);
    engine.current?.walk();
  }
  function discover(id: string) {
    if (!isDiscovery(id)) return;
    setSelectedDiscovery(id); setJournal(true);
    setDiscoveries(current => {
      const next = current.includes(id) ? current : [...current, id];
      try { sessionStorage.setItem("solmyst-discoveries", JSON.stringify(next)); } catch { /* Optional journal storage. */ }
      return next;
    });
    engine.current?.celebrateDiscovery();
  }
  useEffect(() => {
    try { setDiscoveries(restoreDiscoveries(sessionStorage.getItem("solmyst-discoveries"))); } catch { /* Optional storage. */ }
    let progress = 0;
    const handler = (event: KeyboardEvent) => {
      if (filmRef.current) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setTerminal((value) => !value); return; }
      if (event.repeat || (event.target as HTMLElement)?.closest("input,textarea,dialog,[contenteditable=true]")) return;
      if (event.key === "/") { event.preventDefault(); setTerminal(true); return; }
      if (event.key === "~" || event.key === "`") setPerf((value) => !value);
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key.toLowerCase() === "x") setXray((value) => !value);
      if (event.key.toLowerCase() === "p") actions.current.photo();
      if (document.querySelector(".story")) return;
      const result = advanceSecret(progress, event.key); progress = result.progress;
      if (result.unlocked) actions.current.discover("konami");
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  // Photo mode hides the interface; rooms and case studies have nothing to photograph.
  function togglePhoto() {
    if (!photo && (!ready || unavailable || active || tour !== null || snapshot.activity)) return;
    setPhoto(!photo);
    setTerminal(false); setPerf(false); setHelp(false); setBanner(null);
  }
  function setSky(mode: "auto" | "clear" | "storm") {
    engine.current?.setWeather(mode);
  }
  function terminalAction(action: TermAction) {
    const world = engine.current;
    switch (action.type) {
      case "visit": world?.setHighlight([]); setTerminal(false); visit(action.id, action.floor ?? 0); break;
      case "tour": world?.setHighlight([]); setTerminal(false); startTour(); break;
      case "hire": setTerminal(false); setHire(true); break;
      case "night": case "day": setLiving(false); setNight(action.type === "night"); world?.setNight(action.type === "night"); break;
      case "xray": setXray((value) => !value); break;
      case "photo": togglePhoto(); break;
      case "storm": setSky("storm"); break;
      case "calm": setSky(snapshot.weatherMode === "storm" ? "auto" : "clear"); break;
      case "perf": setPerf((value) => !value); break;
      case "overview": if (routeRef.current) goOverview(); break;
      case "highlight": world?.setHighlight(action.ids); break;
      case "unhighlight": world?.setHighlight([]); break;
      case "open": window.open(action.href, "_blank", "noopener,noreferrer"); break;
    }
  }
  actions.current = {
    discover,
    activity: launchActivity,
    enter: visit,
    read: openDossier,
    exit: goWalking,
    play: startJourney,
    photo: togglePhoto,
  };
  useEffect(() => {
    let firstLoad = true;
    const synchronize = () => {
      setReturnChapter(null);
      setTour(window.location.hash==="#city/story"?0:null);
      setPlace(null);
      let next = parseCityRoute(window.location.hash);
      // A shared floor link lands on the story, not on an empty room.
      if (next && firstLoad && !next.reading) next = { ...next, reading: true };
      firstLoad = false;
      if (
        next?.id !== routeRef.current?.id ||
        next?.floor !== routeRef.current?.floor
      )
        setEnterVersion((value) => value + 1);
      if (!next) setTravel(window.location.hash === "#city" ? "walk" : "overview");
      routeRef.current = next;
      setRoute(next);
      if (next) {
        setHelp(false);
        setExpanded(false);
      }
    };
    synchronize();
    if (window.location.hash === "#city") {
      setTravel("walk");
      setMission({ index: 0, stop: 0 });
    }
    window.addEventListener("hashchange", synchronize);
    window.addEventListener("popstate", synchronize);
    try {
      const saved = JSON.parse(sessionStorage.getItem(visitKey) ?? "[]");
      if (Array.isArray(saved))
        setVisited(
          Array.from(
            new Set(
              saved.filter(
                (id: unknown): id is string =>
                  typeof id === "string" &&
                  cityBuildings.some((building) => building.id === id),
              ),
            ),
          ),
        );
    } catch {
      /* Optional local passport. */
    }
    return () => {
      window.removeEventListener("hashchange", synchronize);
      window.removeEventListener("popstate", synchronize);
    };
  }, []);
  useEffect(() => {
    let cancelled = false;
    import("./engine")
      .then(({ createCity }) => {
        if (cancelled) return;
        try {
          engine.current = createCity(canvas.current!, {
            onEnter: (id) => actions.current.enter(id, 0, true),
            onActivity: (id) => actions.current.activity(id),
            onRead: () => actions.current.read(),
            onDiscover: (id) => actions.current.discover(id),
            onExit: () => actions.current.exit(),
            onUpdate: setSnapshot,
            onHover: setHover,
            onUnavailable: () => setUnavailable(true),
            onRestored: () => { setUnavailable(false); setDirectory(false); },
          });
          setReady(true);
        } catch {
          setUnavailable(true);
        }
      })
      .catch(() => {
        if (!cancelled) setUnavailable(true);
      });
    return () => {
      cancelled = true;
      engine.current?.dispose();
    };
  }, []);
  useEffect(() => {
    if (!ready) return;
    if (route?.id) engine.current?.enter(route.id, route.floor);
    else if (place) engine.current?.visitPlace(place);
    else if (travel === "walk") engine.current?.walk();
    else engine.current?.overview();
  }, [ready, route?.id, route?.floor, travel, enterVersion, place]);
  // Without 3D the directory is the city. It must wait for the lobby, where a hidden modal would block every click.
  useEffect(() => {
    if (unavailable && !film && !routeRef.current) setDirectory(true);
    if (film) { setDirectory(false); setPhoto(false); }
  }, [unavailable, film]);
  useEffect(() => { engine.current?.setParked(parked); }, [ready, parked]);
  const titleScreen = help && !route;
  useEffect(() => {
    engine.current?.setBlocked(film || tour!==null || titleScreen || directory || journal || activityMenu || hire || terminal || studioOpen || !!route?.reading);
  }, [film, tour, ready, titleScreen, directory, journal, activityMenu, hire, terminal, studioOpen, route?.reading]);
  // Scroll film: the lobby drives the camera; leaving it hands the player the walking camera.
  const pendingFilmLook = useRef(false);
  const wasFilm = useRef(false);
  useEffect(() => {
    if (!ready) return;
    onReady?.();
    if (film) {
      engine.current?.film(filmShots().shots);
      wasFilm.current = true;
      return filmBus.subscribe((t) => engine.current?.filmAt(t));
    }
    if (wasFilm.current) {
      wasFilm.current = false;
      pendingFilmLook.current = location.hash === "#city" && matchMedia("(pointer: fine)").matches;
      engine.current?.film(null);
      setTravel("walk");
      setMission({ index: 0, stop: 0 });
    }
  }, [ready, film]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (film || !pendingFilmLook.current) return;
    if (route || tour !== null || location.hash !== "#city") {
      pendingFilmLook.current = false;
    } else if (travel === "walk" && !titleScreen) {
      pendingFilmLook.current = false;
      if (navigator.userActivation?.isActive && !document.pointerLockElement) engine.current?.toggleLook();
    }
  }, [film, route, tour, travel, titleScreen]);
  useEffect(() => {
    if (ready && activityRequest) engine.current?.startActivity(activityRequest.id);
  }, [ready, activityRequest]);
  useEffect(() => {
    engine.current?.setNight(night);
  }, [ready, night]);
  useEffect(() => {
    engine.current?.setPaused(paused || studioOpen);
  }, [ready, paused, studioOpen]);
  useEffect(() => {
    engine.current?.setPreview(titleScreen);
  }, [ready, titleScreen]);
  useEffect(() => {
    if (!titleScreen) return;
    const start = (event: KeyboardEvent) => {
      if (
        event.key === "Enter" &&
        !(event.target as HTMLElement)?.closest?.("button,a,input,dialog")
      )
        actions.current.play();
    };
    window.addEventListener("keydown", start);
    return () => window.removeEventListener("keydown", start);
  }, [titleScreen]);
  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(() => setBanner(null), 3600);
    return () => clearTimeout(timer);
  }, [banner]);
  const currentMission =
    mission && mission.index < cityMissions.length
      ? cityMissions[mission.index]
      : null;
  const waypoint =
    currentMission && mission ? doorPoint(currentMission.stops[mission.stop]) : null;
  const suited=!!(snapshot.gear?.hunt||snapshot.gear?.suit);
  const waypointDistance = !suited && waypoint
    ? Math.hypot(snapshot.position.x - waypoint.x, snapshot.position.z - waypoint.z)
    : Infinity;
  useEffect(() => {
    engine.current?.setCheckpoint(route || suited ? null : waypoint);
  }, [ready, route, suited, waypoint?.x, waypoint?.z]); // eslint-disable-line react-hooks/exhaustive-deps
  // Fires once each time the visitor arrives at the current waypoint.
  useEffect(() => {
    if (tour!==null || snapshot.mode!=="street" || snapshot.activity || !currentMission || !mission || waypointDistance > 3.4) return;
    const next = mission.stop + 1;
    if (next < currentMission.stops.length) {
      setMission({ index: mission.index, stop: next });
      announce(
        "Checkpoint",
        `${next}/${currentMission.stops.length} · next: ${buildingName(currentMission.stops[next])}`,
      );
    } else {
      setMission({ index: mission.index + 1, stop: 0 });
      const upcoming = cityMissions[mission.index + 1];
      announce(
        "Trail complete",
        upcoming
          ? `${currentMission.title} · Next stop · ${upcoming.title}`
          : `${currentMission.title} · Both trails complete`,
      );
    }
  }, [tour, snapshot.mode, waypointDistance < 3.4]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { engine.current?.setLiving(living); }, [ready, living]);
  useEffect(() => { engine.current?.setXray(xray); }, [ready, xray]);
  useEffect(() => {
    if (tour === null || !ready) return;

    engine.current?.inspect(cityTour[tour].id,tour);
  }, [ready, tour]);
  useEffect(() => setCopied(false), [route?.id, route?.floor]);
  useEffect(() => { engine.current?.setIllustrated(illustrated); }, [ready, illustrated]);
  useEffect(() => { engine.current?.setShowLabels(showLabels); }, [ready, showLabels]);
  const nearby = cityBuildings.find(
    (building) => building.id === snapshot.nearby,
  );
  return (
    <main
      id="main-content"
      className={`city-app ${film ? "city-film" : ""} ${parked ? "city-parked" : ""} ${perf ? "city-perf-open" : ""} ${photo ? "city-photo" : ""} ${active ? "city-building-focus" : ""} ${titleScreen ? "city-preview" : ""} ${ready ? "city-ready" : ""} ${(living ? snapshot.weather?.night : night) ? "city-night" : ""}`}
      tabIndex={-1}
    >
      <h1 className="sr-only">
        Anush Gupta’s Buildverse City — an explorable 3D portfolio
      </h1>
      <canvas
        ref={canvas}
        className="city-canvas"
        tabIndex={0}
        role="application"
        aria-label="Buildverse City. Click to capture the mouse, move to look around, Escape to release, scroll to zoom, use W A S D or arrow keys to walk, hold Shift to sprint, Space to jump, F to get in or out of the car, E to enter a nearby building or read a room display. The city directory provides keyboard navigation to every destination."
      />
      {!ready && !unavailable && (
        <div className="city-loading" role="status">
          <span className="city-loading-mark">
            a<span>✳</span>
          </span>
          <h2>Opening the district.</h2>
          <p>{cityBuildings.length} buildings. A whole portfolio inside.</p>
          <i />
        </div>
      )}
      {unavailable && (
        <div className="city-unavailable">
          <Building2 size={34} />
          <h2>The city is still open.</h2>
          <p>
            The 3D view is unavailable on this device. Use the directory to
            enter every building and read its floors.
          </p>
          <button type="button" onClick={() => setDirectory(true)}>
            Open city directory
            <ArrowUpRight size={16} />
          </button>
        </div>
      )}
      <header className="city-topbar">
        <button
          type="button"
          className="city-brand"
          onClick={() => { window.location.hash = "profile"; }}
          aria-label="Return to player profile"
        >
          <span>
            a<span>✳</span>
          </span>
          <div>
            <i className="city-brand-arrow">← </i>PROFILE<span>ANUSH GUPTA / BUILDVERSE</span>
          </div>
        </button>
        {active && <div className="city-top-location">
          <span className="city-signal" />
          {active.name}
          <small>
            {`F${String(floor + 1).padStart(2, "0")} / ${snapshot.mode === "building" ? "EXTERIOR" : "INTERIOR"}`}
          </small>
        </div>}
        <button
          type="button"
          className="city-hire"
          aria-label={`Exploration progress ${hireLevel(visited.length)} of 5. Open contact card`}
          onClick={() => setHire(true)}
        >
          <span>
            {hireSteps.map((step, index) => (
              <Star
                key={step}
                size={15}
                className={index < hireLevel(visited.length) ? "is-earned" : ""}
              />
            ))}
          </span>
          <small>CONTACT</small>
        </button>
          <button type="button" className="city-weather-control" aria-pressed={living} aria-label="Automatic simulated weather and day cycle" onClick={() => setLiving(!living)}>
            {living && snapshot.weather ? `SIM · ${String(Math.floor(snapshot.weather.hour)).padStart(2, "0")}:${String(Math.floor(snapshot.weather.hour % 1 * 60)).padStart(2, "0")} · ${snapshot.weather.temperature}°C · ${snapshot.weather.condition}` : "Live world"}
          </button>
        <div className="city-top-actions">

          <button
            type="button"
            className="city-icon"
            onClick={() => { const target = !(living ? snapshot.weather?.night : night); setLiving(false); setNight(target); engine.current?.setNight(target); }}
            aria-label={(living ? snapshot.weather?.night : night) ? "Switch to daylight" : "Switch to night"}
          >
            {(living ? snapshot.weather?.night : night) ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            type="button"
            className="city-icon"
            aria-label={
              paused ? "Resume city animation" : "Pause city animation"
            }
            aria-pressed={paused}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={17} /> : <Pause size={17} />}
          </button>
          <button
            type="button"
            className="city-icon city-storm"
            aria-label={snapshot.weatherMode === "storm" ? "Clear the storm" : "Start a storm"}
            aria-pressed={snapshot.weatherMode === "storm"}
            onClick={() => setSky(snapshot.weatherMode === "storm" ? "auto" : "storm")}
          >
            <CloudLightning size={18} />
          </button>
          <button
            type="button"
            className="city-icon"
            aria-label="Photo mode (P)"
            title="Photo mode (P)"
            onClick={togglePhoto}
          >
            <Camera size={18} />
          </button>
          <button
            type="button"
            className="city-icon"
            aria-label="Open the terminal (/)"
            title="Terminal ( / )"
            aria-pressed={terminal}
            onClick={() => setTerminal(!terminal)}
          >
            <SquareTerminal size={18} />
          </button>
          <button
            type="button"
            className="city-icon"
            aria-label={`Show engine performance (~). Quality: ${tier ?? "loading"}`}
            title={tier && `Quality: ${tier}${snapshot.quality?.mode === "auto" ? " (auto)" : ""}`}
            aria-pressed={perf}
            onClick={() => setPerf(!perf)}
          >
            <Gauge size={18} />
            {tier && <span className={`city-quality-dot city-quality-${tier}`} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="city-icon"
            onClick={() => setHelp(!help)}
            aria-label="Show game controls"
            aria-pressed={help}
          >
            <Info size={18} />
          </button>
          <button className="city-quick-portfolio" onClick={startTour}><Play size={14}/>Tour<span className="city-quick-label"> · 60s</span></button>
          <a
            href={personal.resume}
            target="_blank"
            rel="noopener noreferrer"
            className="city-resume"
          >
            Résumé
            <ArrowUpRight size={14} />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
      </header>
      {!titleScreen && <Terminal open={terminal} onClose={() => setTerminal(false)} onAction={terminalAction} />}
      {perf && ready && <PerfHud stats={perfStats} onBatching={perfBatching} onClose={() => setPerf(false)} quality={snapshot.quality} onQuality={(mode) => engine.current?.setQuality(mode)} xray={xray} onXray={setXray} />}
      {tour !== null && cityTour[tour] && <Story index={tour} paused={resumePaused} select={setTour} leave={leaveStory} open={id=>{setReturnChapter(tour);visit(id,tour===1?2:0,true)}}/>}
      <HireCard open={hire} onClose={() => setHire(false)} onTour={startTour} stars={hireLevel(visited.length)} />
      {xray && ready && (
        <p className="city-xray-legend" role="status">
          <strong>Blueprint X-ray</strong> Colours mark separate draw calls · <kbd>X</kbd> to exit
        </p>
      )}
      {titleScreen && (
        <aside className="city-title" aria-labelledby="city-title-heading">
          <p className="city-title-eyebrow">ANUSH GUPTA PRESENTS</p>
          <h2 id="city-title-heading" className="city-title-logo">
            <span>BUILD</span>
            <span>VERSE</span>
          </h2>
          <p className="city-title-tagline">
            {cityBuildings.length} buildings. {projects.length + labProjects.length} projects. One city you can walk.
          </p>
          <ol className="city-title-steps">
            <li><b>1</b> Pick a building</li>
            <li><b>2</b> Choose a floor</li>
            <li><b>3</b> Read the details</li>
          </ol>
          <a href="https://anush.tech/" className="city-recruiter-link">Short on time? Read my quick portfolio ↗</a>
          <div className="city-title-actions">
            <button type="button" className="city-play" onClick={startJourney}>
              <Play size={18} />
              Explore the city
              <kbd>ENTER</kbd>
            </button>
            <button
              type="button"
              className="city-secondary"
              onClick={() => setDirectory(true)}
            >
              Browse projects
              <ArrowUpRight size={15} />
            </button>
          </div>
          <button type="button" className="city-recruiter-link" onClick={startTour}>
            <Play size={13} /> Watch the 60-second tour
          </button>
          <p className="city-title-hint">
            <button type="button" className="city-recruiter-link" onClick={() => { startJourney(); setTerminal(true); }}>
              <kbd>/</kbd> Open the terminal and type <code>help</code> for commands.
            </button>
          </p>
          <GithubPulse />
          <ul className="city-title-controls">
            <li>
              <kbd>W A S D</kbd>Move
            </li>
            <li>
              <kbd>SHIFT</kbd>Sprint
            </li>
            <li>
              <kbd>SPACE</kbd>Jump
            </li>
            <li>
              <kbd>E</kbd>Enter
            </li>
            <li>
              <kbd>F</kbd>Drive
            </li>
            <li>
              <kbd>Mouse</kbd>Look
            </li>
          </ul>
        </aside>
      )}
      {active && (
        <aside
          className={`city-floor-panel ${expanded ? "is-expanded" : ""}`}
          style={{ "--district-color": active.color } as React.CSSProperties}
        >
          <button
            type="button"
            className="city-floor-heading"
            onClick={() => setExpanded(!expanded)}
            aria-expanded={expanded}
            aria-label={`${active.name}, floor ${floor + 1}. Choose a floor`}
            aria-controls="city-floor-list"
          >
            <span>
              <small>
                {snapshot.mode === "building"
                  ? "BUILDING EXTERIOR"
                  : "YOU ARE INSIDE"}
              </small>
              <strong>{active.name}</strong>
              <small>{active.floors[floor]} · Choose a floor</small>
            </span>
            {expanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
          </button>
          <div
            id="city-floor-list"
            className="city-floor-list"
            role="group"
            aria-label={`Floors in ${active.name}`}
          >
            {active.floors.map((label, index) => (
              <button
                type="button"
                key={label}
                aria-pressed={floor === index && snapshot.mode === "room"}
                onClick={() => visit(active.id, index)}
              >
                <b>{String(index + 1).padStart(2, "0")}</b>
                <span>{label}</span>
              </button>
            ))}
          </div>
          <div className="city-floor-actions">
            <button
              type="button"
              className="city-primary"
              onClick={() =>
                snapshot.mode === "building"
                  ? visit(active.id, floor)
                  : openDossier()
              }
            >
              <BookOpen size={15} />
              {snapshot.mode === "building" ? "Enter floor" : "Read overview"}
            </button>
            <button
              type="button"
              className="city-secondary"
              onClick={() => engine.current?.inspect(active.id)}
            >
              <Building2 size={15} />
              Exterior
            </button>
            <button
              type="button"
              className="city-secondary city-exit-room"
              onClick={goWalking}
            >
              <ArrowDown size={15} />
              Exit to street
            </button>
            {route && (
              <button
                type="button"
                className="city-secondary"
                onClick={() => navigator.clipboard?.writeText(window.location.href).then(() => setCopied(true), () => setCopied(false))}
              >
                <Link2 size={15} />
                {copied ? "Copied" : "Copy link"}
              </button>
            )}
          </div>
        </aside>
      )}
      <CityMinimap
        position={snapshot.position}
        heading={snapshot.heading}
        active={active?.id ?? null}
        car={snapshot.car}
        driving={snapshot.driving}
        waypoint={snapshot.gear?.target ?? (route || suited ? null : waypoint)}
        onOpen={() => setDirectory(true)}
      />
      {snapshot.gear && snapshot.mode==="street"&&!snapshot.driving&&!snapshot.activity&&!titleScreen&&!route&&tour===null&&
        <SuitHud gear={snapshot.gear} position={snapshot.position} action={(cmd,pressed)=>engine.current?.suitAction(cmd,pressed)}/>}
      {!suited && currentMission && mission && !snapshot.activity && !titleScreen && !route && (
        <div className="city-objective" role="status">
          <small>
            MISSION {mission.index + 1}/{cityMissions.length}
          </small>
          <strong>{currentMission.title}</strong>
          <p>
            Go to <b>{buildingName(currentMission.stops[mission.stop])}</b>
            <span>{Math.round(waypointDistance)}m</span>
          </p>
          <i
            style={{
              width: `${(mission.stop / currentMission.stops.length) * 100}%`,
            }}
          />
        </div>
      )}
      {(!snapshot.activity || snapshot.activity.manual) && (snapshot.mode === "street" || snapshot.mode === "room") && (
        <DirectionPad onMove={(point) => engine.current?.setMovement(point)} />
      )}
      <div
        className={`city-speed ${snapshot.sprinting ? "is-on" : ""}`}
        aria-hidden="true"
      />
      <div className="city-levelup" role="status">
        {banner && (
          <div key={banner.id}>
            <strong>{banner.title}</strong>
            {banner.stars !== undefined && (
              <span aria-hidden="true">
                {"★".repeat(banner.stars)}
                <i>{"★".repeat(5 - banner.stars)}</i>
              </span>
            )}
            <p>{banner.sub}</p>
          </div>
        )}
      </div>
      <div className="city-hover-note" role="status">
        {hover && (
          <>
            <span className="city-signal" />
            {hover}
          </>
        )}
      </div>
      <footer className="city-bottom-hud">
        <div className="city-travel-controls">
          <button
            type="button"
            onClick={goOverview}
            className={snapshot.mode === "overview" ? "active" : ""}
          >
            <Home size={17} />
            <span>City overview</span>
          </button>
          <button
            type="button"
            onClick={goWalking}
            className={snapshot.mode === "street" ? "active" : ""}
          >
            <Footprints size={17} />
            <span>Walk</span>
          </button>
          {snapshot.mode==="street"&&!snapshot.activity&&<button type="button" className="city-camera-mode" aria-pressed={!!snapshot.mouseLook} onClick={()=>engine.current?.toggleLook()}>
            <span>{snapshot.mouseLook?"Esc · Free cursor":"M · Mouse look"}</span>
          </button>}
          <button type="button" onClick={() => setDirectory(true)}>
            <Map size={17} />
            <span>Projects</span>
          </button>
          <button type="button" className="city-mobile-activities" onClick={() => setActivityMenu(true)}>
            <Star size={17} />
            <span>Activities</span>
          </button>
        </div>
        <div className="city-interact" style={suited?{display:"none"}:undefined}>
          {snapshot.activity ? <span>{snapshot.activity.stage === "riding" ? "ON BOARD" : "AT PICKUP"} · ESC TO RETURN TO THE STREET</span> : snapshot.driving ? (
            <><button type="button" onClick={() => engine.current?.toggleCar()}>
              <kbd>F</kbd>Exit car · {Math.round(Math.abs(snapshot.car.speed)*3.6)} km/h
              <span className="city-interact-hint">
                SHIFT BOOST · SPACE HANDBRAKE
              </span>
            </button><button type="button" onClick={()=>engine.current?.recoverCar()}><kbd>R</kbd> Reset car</button></>
          ) : snapshot.nearCar && !nearby && snapshot.mode === "street" ? (
            <button type="button" onClick={() => engine.current?.toggleCar()}>
              <kbd>F</kbd>Get in the car
              <CarFront size={14} />
            </button>
          ) : snapshot.mode === "room" ? (
            <button type="button" onClick={openDossier}>
              <kbd>E</kbd>Read this floor
              <ArrowUpRight size={14} />
            </button>
          ) : nearby ? (
            <button type="button" onClick={() => visit(nearby.id, 0, true)}>
              <kbd>E</kbd>Enter {nearby.name}
              <ArrowUpRight size={14} />
            </button>
          ) : (
            <span>
              {snapshot.mode === "street"
                ? "WASD MOVE · E ENTER · F DRIVE"
                : "SELECT A BUILDING TO EXPLORE ITS FLOORS"}
            </span>
          )}
        </div>
        <button type="button" className="city-passport" aria-label={`Open discovery journal, ${discoveries.length} secrets found`} onClick={() => { setSelectedDiscovery(null); setJournal(true); }}>
          <span>
            {String(visited.length).padStart(2, "0")}
            <small> / {cityBuildings.length}</small>
          </span>
          <p>ADDRESSES · {discoveries.length}/4 SECRETS</p>
        </button>
      </footer>
      {snapshot.mode !== "room" && <button className="city-activity-launch" type="button" onClick={() => setActivityMenu(true)}>✳ Things to do</button>}
      {snapshot.nearbyActivity && !snapshot.activity && !titleScreen && !route && (
        <button className="city-activity-nearby" type="button" onClick={() => { launchActivity(snapshot.nearbyActivity!); }}>
          <kbd>E</kbd> {activities.find(a => a.id === snapshot.nearbyActivity)?.name}
        </button>
      )}
      {snapshot.activity && (
        <aside className="city-ride-hud" data-manual={snapshot.activity.manual} aria-label="Current activity">
          <small>{snapshot.activity.id==="plane"?"WEST RUNWAY":snapshot.activity.id==="boat"?"EAST PIER":"ISLAND ACTIVITIES"} · {snapshot.activity.stage==="calling"?"ARRIVING":snapshot.activity.stage==="ready"?"READY":snapshot.activity.manual?"MANUAL":"ON BOARD"}</small>
          {snapshot.activity.manual ? <>
            <h2>{Math.round(Math.abs(snapshot.activity.speed??0)*3.6)} km/h {snapshot.activity.id==="plane" && <> · {Math.round(snapshot.activity.altitude??0)} m</>}</h2>
            <p>{snapshot.activity.guidance || (snapshot.activity.id==="plane" ? snapshot.activity.airborne?"A/D turn · W/S climb and descend. Automatic clearance over buildings.":"Hold W or push up to take off. Steering unlocks after liftoff." : "W/S forward and reverse · A/D steer. Release to coast.")}</p>
            <button onClick={()=>engine.current?.lineUpActivity()}>{snapshot.activity.id==="plane"?"Reset to final approach":"Reset to dock approach"} · L</button>
          </> : <>
            <h2>{snapshot.activity.id==="plane"?"Island flight":snapshot.activity.id==="boat"?"Coastal cruise":activities.find(a=>a.id===snapshot.activity?.id)?.name}</h2>
            {snapshot.activity.stage==="calling" && <p>Your {snapshot.activity.id} is on the way.</p>}
            {snapshot.activity.stage==="ready" && <>
              <button onClick={()=>engine.current?.boardActivity()}>{snapshot.activity.id==="plane"?"Pilot plane":"Steer boat"} · E</button>
              <button onClick={()=>engine.current?.boardActivity(false)}>Sightseeing</button>
            </>}
            {snapshot.activity.stage==="riding" && <p>Enjoy the view. Leave whenever you like.</p>}
          </>}
          {snapshot.activity.stage === "riding" && (snapshot.activity.id === "plane" || snapshot.activity.id === "boat") && <button type="button" aria-pressed={!!snapshot.activity.passenger} onClick={() => engine.current?.toggleActivityView()}>{snapshot.activity.passenger ? "Outside view" : "View from seat"}</button>}
          <button type="button" onClick={() => engine.current?.leaveActivity()}>{snapshot.activity.stage === "riding" ? "Leave activity" : "Cancel pickup"} · Esc</button>
        </aside>
      )}
      <CityDialog open={activityMenu} onClose={() => setActivityMenu(false)} label="Things to do in Buildverse" side="directory">
        <div className="city-activity-menu">
          <small>AFTER HOURS / MAKE YOURSELF AT HOME</small>
          <h2>A city you can live in.</h2>
          <p>Fly from the west runway or steer a boat from the east pier. Both also offer sightseeing rides.</p>
          {activities.map(item => <button type="button" key={item.id} onClick={() => {
            launchActivity(item.id);
          }}><strong>{item.name} ↗</strong><span>{item.detail}</span></button>)}
        </div>
      </CityDialog>
      <CityDirectory
        open={directory && !studioOpen}
        onClose={() => setDirectory(false)}
        onVisit={(id) => visit(id, 0, true)}
        onExplore={unavailable ? undefined : (id) => { setDirectory(false); setHelp(false); setTravel("walk"); setPlace(id); setEnterVersion(value => value + 1); updateRoute(null); }}
        visited={visited}
        illustrated={illustrated}
        showLabels={showLabels}
        renderingAvailable={ready && !unavailable}
        onIllustrated={() => setIllustrated(value => !value)}
        onLabels={() => setShowLabels(value => !value)}
        onJournal={() => { setDirectory(false); setSelectedDiscovery(null); setJournal(true); }}
      />
      <DiscoveryJournal open={journal} onClose={() => setJournal(false)} found={discoveries} selected={selectedDiscovery} onDiscover={discover} />
      {driveOpen ? (
        <TestDrive onExit={exitStudio} onStory={returnChapter !== null ? closeDossier : undefined}
          onFloor={next=>visit("experience",next,true)}/>
      ) : active?.id==="interview-ace" ? (
        <InterviewStudio onExit={exitStudio} onStory={returnChapter !== null ? closeDossier : undefined}
          next={upNext?.name} onNext={() => upNext && visit(upNext.id, 0, true)}/>
      ) : studioOpen && active && (
        <Showcase key={active.id+floor} id={active.id} floor={floor} onExit={exitStudio}
          onStory={returnChapter!==null ? closeDossier : undefined}
          onFloor={next=>visit(active.id,next,true)}
          next={upNext?.name}
          onNext={() => upNext ? visit(upNext.id, 0, true) : (exitStudio(), setHire(true))}/>
      )}
      {photo && <PhotoMode
        capture={() => engine.current?.capture() ?? Promise.resolve(null)}
        light={(t) => engine.current?.setTimeOfDay(t)}
        storm={snapshot.weatherMode === "storm"}
        onStorm={(on) => setSky(on ? "storm" : "auto")}
        onClose={() => { engine.current?.setTimeOfDay(null); setPhoto(false); }}
      />}
      <Dossier
        building={active}
        floor={floor}
        open={!studioOpen && !!route?.reading}
        fromStory={returnChapter!==null}
        onClose={closeDossier}
        onFloor={(next) => active && visit(active.id, next, true)}
      />
    </main>
  );
}
