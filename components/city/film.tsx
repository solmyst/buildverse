"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { ChevronDown, Gamepad2 } from "lucide-react";
import { cityTour } from "@/lib/city-tour";
import { filmShots } from "@/lib/city-film";
import { filmBus } from "@/lib/film-bus";

const { stops } = filmShots();
// Viewports of scrolling between two neighbouring stops.
const gap = 1.1;
const span = (stops.length - 1) * gap;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// One scroll, one movie: panels slide up through the screen while the camera flies the city.
export default function Film({ hero, ready }: { hero: ReactNode; ready: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const panels = useRef<(HTMLElement | null)[]>([]);
  useEffect(() => {
    const lobby = root.current?.closest<HTMLElement>(".lobby");
    let frame = 0;
    const apply = () => {
      frame = 0;
      const scroll = window.scrollY / window.innerHeight;
      const t = Math.min(1, Math.max(0, scroll / span));
      filmBus.set(t);
      // Distance from each panel's resting point, in viewports.
      stops.forEach((stop, k) => {
        const el = panels.current[k];
        if (!el) return;
        const d = scroll - stop * span;
        const fade = 1 - smooth(0.3, 0.85, Math.abs(d));
        el.style.opacity = String(fade);
        el.style.transform = `translate3d(0, ${(-d * 46).toFixed(2)}vh, 0)`;
        el.style.pointerEvents = Math.abs(d) < 0.35 ? "auto" : "none";
        el.toggleAttribute("inert", Math.abs(d) >= 0.35);
      });
      lobby?.style.setProperty("--hero", String(1 - smooth(0.05, 0.75, scroll)));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    apply();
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
    <div ref={root} className="film-track" style={{ height: `${(span + 1) * 100}vh` }} data-ready={ready || undefined}>
      <section ref={(el) => void (panels.current[0] = el)} className="film-panel player">
        {hero}
        <p className="film-cue">
          Scroll <ChevronDown />
        </p>
      </section>
      {cityTour.map((step, i) => (
        <section key={i} ref={(el) => void (panels.current[i + 1] = el)} className="film-panel" aria-label={step.name}>
          <p className="eyeline">
            <span /> {String(i + 1).padStart(2, "0")} / {String(cityTour.length).padStart(2, "0")} · {step.period}
          </p>
          <h2 className="film-title">{step.name}</h2>
          <p className="film-line">{step.line}</p>
          <p className="film-proof">
            <b>{step.proof}</b>
            <small>{step.detail}</small>
          </p>
        </section>
      ))}
      <section ref={(el) => void (panels.current[cityTour.length + 1] = el)} className="film-panel" aria-label="Enter the city">
        <p className="eyeline">
          <span /> Player 01
        </p>
        <h2 className="film-title">Your turn.</h2>
        <p className="film-line">Walk the city, drive the car, open any building. Every one is a project I built.</p>
        <div className="actions">
          <a href="#city">
            <Gamepad2 />
            Enter City
          </a>
          <a href="#city/story">My Story · 60s</a>
        </div>
      </section>
    </div>
  );
}
