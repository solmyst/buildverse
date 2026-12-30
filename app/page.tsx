"use client";
import dynamic from "next/dynamic";
import { useEffect, useState, useRef } from "react";
import {
  UserRound,
  BriefcaseBusiness,
  Layers,
  Mail,
  Gamepad2,
  Download,
  MapPin,
  ArrowUpRight,
  ChevronRight,
  Volume2,
  VolumeX,
  FolderOpen,
} from "lucide-react";
import {
  personal,
  projects,
  labProjects,
  experiences,
  skillGroups,
  featuredProjectIds,
  heroData,
  proofAttribution,
  currently,
} from "@/lib/data";
import "./city.css";
import "./profile.css";
import Film from "@/components/city/film";
import { guestName } from "@/lib/guest";
const City = dynamic(() => {
  // Fetched side by side: one after the other doubles the wait on a slow connection. The city reports a failure itself.
  import("@/components/city/engine").catch(() => {});
  return import("@/components/city/city-app");
}, {
  ssr: false,
  loading: () => <div className="starting">Loading the island…</div>,
});
const tabs = ["Profile", "Projects", "Career", "Skills", "Contact"];
const icons = [UserRound, FolderOpen, BriefcaseBusiness, Layers, Mail];
const builds = [
  ...projects.filter((p) => featuredProjectIds.includes(p.id)),
  ...projects.filter((p) => !featuredProjectIds.includes(p.id)),
  ...labProjects,
];

function Records({ tab }: { tab: number }) {
  if (tab === 1)
    return (
      <>
        <p>{projects.length} case studies first, then {labProjects.length} smaller builds from The Lab.</p>
        {builds.map((p, i) => (
          <details key={p.id}>
            <summary>
              <span> {String(i + 1).padStart(2, "0")}</span>
              <div>
                {p.name}
                <small>{p.status} · {p.tagline}</small>
              </div>
              <ChevronRight />
            </summary>
            <article>
              <b>
                {p.status} / {p.stack.join(" · ")}
              </b>
              <h3>{"idea" in p ? "The idea" : "The problem"}</h3><p>{"idea" in p ? p.idea : p.userProblem}</p>
              <h3>What I built</h3><p>{p.whatIBuilt}</p>
              <h3>Result</h3><p>{p.outcome}</p>
              {"limits" in p && <><h3>Current limits</h3><p>{p.limits}</p></>}
              {"decisions" in p &&
                p.decisions.map((d) => (
                  <div key={d.id}>
                    <b>{d.statement}</b>
                    <p>{d.because}</p>
                  </div>
                ))}
              {p.links.live && <a href={p.links.live}>Visit project ↗</a>}{" "}
              {p.links.github && <a href={p.links.github}>GitHub ↗</a>}
            </article>
          </details>
        ))}
      </>
    );
  if (tab === 2)
    return (
      <>
        <p>{proofAttribution}</p>
        {experiences.map((e) => (
          <details key={e.id}>
            <summary>
              <div>
                {e.role} · {e.company}
                <small>
                  {e.period} / {e.location}
                </small>
              </div>
              <ChevronRight />
            </summary>
            <article>
              <p>{e.description}</p>
              {e.achievements.map((a) => (
                <p key={a}>{a}</p>
              ))}
            </article>
          </details>
        ))}
        <h3>Education</h3>
        {personal.university}
        <p>{personal.year}</p>
      </>
    );
  if (tab === 3)
    return (
      <>
        {skillGroups.map((g) => (
          <div key={g.label}>
            <h3>{g.label}</h3>
            <p>{g.skills.map((s) => s.name).join("  ·  ")}</p>
          </div>
        ))}
        <h3>Currently learning</h3>
        <p>{currently.learning}</p>
        <h3>Certifications</h3>
        {personal.certifications.map((c) => (
          <p key={c}>{c}</p>
        ))}
      </>
    );
  return (
    <>
      <p>I’m looking for {personal.openTo}.</p>
      {Object.entries({
        [personal.email]: "mailto:" + personal.email,
        LinkedIn: personal.linkedin,
        GitHub: personal.github,
        LeetCode: personal.leetcode,
        X: personal.twitter,
      }).map(([name, url]) => (
        <a className="channel" key={name} href={url}>
          {name}
          <ArrowUpRight />
        </a>
      ))}
      <h3>Off duty</h3>
      <p>{personal.outsideCode}</p>
    </>
  );
}

export default function Home() {
  const [tab, setTab] = useState(0),
    [sound, setSound] = useState(false),
    [calm, setCalm] = useState(false),
    [guest, setGuest] = useState(""),
    [ready, setReady] = useState(false),
    // The city loads the first time a view needs it, then stays mounted and parked between tabs.
    [city, setCity] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  function ping() {
    const ctx = (audio.current ??= new AudioContext());
    const tone = ctx.createOscillator(),
      gain = ctx.createGain();
    tone.frequency.value = 440 + tab * 65;
    gain.gain.setValueAtTime(0.07, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    tone.connect(gain).connect(ctx.destination);
    tone.start();
    tone.stop(ctx.currentTime + 0.2);
  }
  useEffect(() => {
    function sync() {
      window.scrollTo(0, 0);
      delete document.documentElement.dataset.city;
      const hash = location.hash.slice(1);
      const next = /^city($|\/)/.test(hash)
        ? -1
        : Math.max(
            0,
            tabs.findIndex((t) => t.toLowerCase() === hash),
          );
      setTab(next);
      if (next < 0 || (next === 0 && !still)) setCity(true);
    }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setGuest(guestName(location.search));
    setCalm(still);
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  function move(n: number) {
    location.hash = tabs[(tab + n + tabs.length) % tabs.length].toLowerCase();
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (tab < 0 || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        move(e.key === "ArrowLeft" ? -1 : 1);
        if (sound) ping();
      }
      if (e.key === "Escape") location.hash = "profile";
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [tab, sound]); // eslint-disable-line react-hooks/exhaustive-deps
  // Reduced motion keeps the plain lobby; otherwise tab 0 is the scroll film over the live city.
  const film = tab === 0 && !calm;
  const hero = (
    <>
      <div className="eyeline">
        <span /> {guest ? `Hello ${guest}` : "Interactive portfolio"}
      </div>
      <h1>
        Anush
        <br />
        <em>Gupta</em>
      </h1>
      <h2>
        {personal.terminalProfile.roles[0]} <strong>×</strong>{" "}
        {personal.terminalProfile.roles[1]}
      </h2>
      <p className="lead">My Park+ internships and {builds.length} builds live in a small city. Step in and open a building.</p>
      <a className="proof" href="#city/experience/1/read"><span>At Park+, our team grew insurance sales from <b>5 to 60 policies a day</b>. See my part</span> <ChevronRight /></a>
      <div className="actions">
        <a href="#city">
          <Gamepad2 />
          Enter city
        </a>
        <a href="#city/story">
          60-second tour <ChevronRight />
        </a>
      </div>
    </>
  );
  return (
    <>
      {city && <City film={tab >= 0} parked={tab >= 0 && !film} onReady={() => setReady(true)} />}
      {tab >= 0 && (
    <main
      id="main-content"
      tabIndex={-1}
      className={"lobby " + (tab ? "reading" : "") + (film ? " film" : "")}
      data-ready={ready || undefined}
      onClick={(e) => {
        if (sound && (e.target as HTMLElement).closest("a,button,summary"))
          ping();
      }}
    >
      <header>
        <a className="wordmark" href="#profile">
          <i />
          BUILDVERSE
        </a>
        <button
          aria-label="Menu sounds"
          aria-pressed={sound}
          onClick={() => {
            if (!sound) ping();
            setSound(!sound);
          }}
        >
          {sound ? <Volume2 /> : <VolumeX />}
        </button>
        <a href={personal.resume} target="_blank" rel="noreferrer">
          <Download />
          Résumé PDF
        </a>
      </header>
      {film ? (
        <Film hero={hero} ready={ready} />
      ) : tab === 0 ? (
        <section className="player">{hero}</section>
      ) : (
        <section
          key={tab}
          className="records"
          tabIndex={0}
          aria-label={tabs[tab]}
        >
          <h2>{tabs[tab]}</h2>
          {tab === 2 && <p>{heroData.description}</p>}
          <Records tab={tab} />
        </section>
      )}
      {!tab && !film && (
        <aside>
          <MapPin /> Jaipur, India
        </aside>
      )}
      <footer>
        <nav>
          {tabs.map((t, i) => {
            const Icon = icons[i];
            return (
              <a
                key={t}
                href={"#" + t.toLowerCase()}
                aria-current={i === tab ? "page" : undefined}
              >
                <Icon />
                {t}
              </a>
            );
          })}
        </nav>
      </footer>
    </main>
      )}
    </>
  );
}
