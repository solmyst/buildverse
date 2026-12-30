"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { ChevronDown, Gamepad2, Mail } from "lucide-react";
import { cityTour } from "@/lib/city-tour";
import { personal } from "@/lib/data";
import { filmShots } from "@/lib/city-film";
import { filmBus } from "@/lib/film-bus";

const { stops } = filmShots();
// Viewports of scrolling between two neighbouring stops.
const gap = 1.1;
const span = (stops.length - 1) * gap;
const labels = ["Start", ...cityTour.map((step) => step.name), "Explore"];
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// One scroll, one movie: panels slide up through the screen while the camera flies the city.
export default function Film({
  hero,
  ready,
}: {
  hero: ReactNode;
  ready: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const panels = useRef<(HTMLElement | null)[]>([]);
  const cue = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const lobby = root.current?.closest<HTMLElement>(".lobby");
    let frame = 0;
    // Use a single damped playhead for the copy, rail and 3D camera.
    const viewport = () =>
      Math.max(1, (root.current?.offsetHeight ?? 0) - innerHeight);
    const read = () =>
      Math.min(span, Math.max(0, (scrollY / viewport()) * span));
    let scroll = read(),
      last = performance.now();
    const apply = (now: number) => {
      frame = 0;
      const goal = read();
      const delta = Math.min(64, Math.max(0, now - last));
      last = now;
      if (Math.abs(goal - scroll) < 0.0004) scroll = goal;
      else {
        scroll += (goal - scroll) * (1 - Math.exp(-delta / 105));
        frame = requestAnimationFrame(apply);
      }
      // Panels sit one gap apart; the camera eases between their stops along the path.
      const at = Math.min(stops.length - 1, Math.max(0, scroll / gap));
      const seg = Math.min(stops.length - 2, Math.floor(at));
      const t = stops[seg] + (stops[seg + 1] - stops[seg]) * (at - seg);
      filmBus.set(t);
      // Distance from each panel's resting point, in viewports.
      stops.forEach((_, k) => {
        const el = panels.current[k];
        if (!el) return;
        const d = scroll - k * gap;
        if (Math.abs(d) > 0.85 && el.style.opacity === "0") return;
        // Adjacent panels cross the screen together.
        const fade = 1 - smooth(0.2, 0.81, Math.abs(d));
        el.style.opacity = String(fade);
        const shift = -d * 78;
        el.style.transform = `translate3d(0, ${shift.toFixed(2)}vh, 0)`;
        // The mask stays in viewport space as the copy travels through it.
        el.style.maskImage = `linear-gradient(transparent ${10 - shift}vh,black ${16 - shift}vh,black ${84 - shift}vh,transparent ${90 - shift}vh)`;
        el.style.pointerEvents = Math.abs(d) < 0.35 ? "auto" : "none";
        el.toggleAttribute("inert", Math.abs(d) >= 0.35);
      });
      lobby?.style.setProperty(
        "--hero",
        String(1 - smooth(0.05, 0.75, scroll)),
      );
      if (cue.current)
        cue.current.style.opacity = String(1 - smooth(0.02, 0.3, scroll));
      if (rail.current) {
        rail.current.style.setProperty(
          "--film",
          String(at / (stops.length - 1)),
        );
        rail.current
          .querySelectorAll("button")
          .forEach((dot, n) =>
            dot.toggleAttribute("data-on", n === Math.round(at)),
          );
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    apply(last);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
      filmBus.set(0);
      lobby?.style.removeProperty("--hero");
    };
  }, []);
  return (
    <div
      ref={root}
      className="film-track"
      style={{ height: `${(span + 1) * 100}vh` }}
      data-ready={ready || undefined}
    >
      <section
        ref={(el) => void (panels.current[0] = el)}
        className="film-panel player"
      >
        {hero}
      </section>
      {cityTour.map((step, i) => (
        <section
          key={i}
          ref={(el) => void (panels.current[i + 1] = el)}
          className="film-panel"
          aria-label={step.name}
        >
          <p className="eyeline">
            <span /> {String(i + 1).padStart(2, "0")} /{" "}
            {String(cityTour.length).padStart(2, "0")} · {step.period}
          </p>
          <h2 className="film-title">{step.name}</h2>
          <p className="film-line">{step.line}</p>
          <p className="film-proof" data-long={step.proof.length > 14 || undefined}>
            <b>{step.proof}</b>
            <small>{step.detail}</small>
          </p>
          {step.id === "contact" && (
            <div className="actions">
              <a href={`mailto:${personal.email}`}>
                <Mail />
                Email me
              </a>
              <a href={personal.resume} target="_blank" rel="noopener noreferrer">Résumé PDF</a>
            </div>
          )}
        </section>
      ))}
      <section
        ref={(el) => void (panels.current[cityTour.length + 1] = el)}
        className="film-panel"
        aria-label="Enter the city"
      >
        <p className="eyeline">
          <span /> Free exploration
        </p>
        <h2 className="film-title">Explore the island</h2>
        <p className="film-line">
          Every building holds a job, a project or a part of my story. Click one to look inside, or walk, drive and fly there.
        </p>
        <div className="actions">
          <a href="#city">
            <Gamepad2 />
            Enter city
          </a>
          <a href="#city/story">60-second tour</a>
        </div>
      </section>
      <div ref={cue} className="film-cue" aria-hidden>
        <span className="film-mouse" />
        <b>
          <span className="wide">Scroll</span>
          <span className="narrow">Swipe up</span> to follow my journey
        </b>
        <small>{cityTour.length} chapters · from campus to my latest projects</small>
        <ChevronDown />
      </div>
      <div
        ref={rail}
        className="film-rail"
        role="navigation"
        aria-label="Story chapters"
      >
        {stops.map((_, k) => (
          <button
            key={k}
            type="button"
            aria-label={labels[k]}
            onClick={() =>
              window.scrollTo({
                top:
                  (k / (stops.length - 1)) *
                  Math.max(0, (root.current?.offsetHeight ?? 0) - innerHeight),
                behavior: "smooth",
              })
            }
          >
            <span>{labels[k]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
