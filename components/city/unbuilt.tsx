"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, MessageCircle, X } from "lucide-react";
import { debateLink, unbuiltStops, verdict, type Picks, type Side } from "@/lib/unbuilt";
import type { City } from "./engine";
const firstRound = 3;
type Step = "intro" | "result" | number;
// The visitor cuts the city in two and makes each call themselves before hearing why I made mine.
export default function Unbuilt({ city, onLeave, onRead }: { city: City; onLeave: () => void; onRead: (id: string) => void }) {
  const [step, setStep] = useState<Step>("intro");
  const [picks, setPicks] = useState<Picks>({});
  const line = useRef<HTMLDivElement>(null), next = useRef<HTMLButtonElement>(null);
  const cut = useRef(0.5);
  const stop = typeof step === "number" ? unbuiltStops[step] : null;
  const pick = stop ? picks[stop.id] : undefined;
  // Three choices first; the rest only for visitors who ask for them.
  const last = Number(step) < firstRound ? firstRound - 1 : unbuiltStops.length - 1;
  const { total, agreed, apart } = verdict(picks);
  const slice = (value: number, held = false) => {
    cut.current = Math.min(1, Math.max(0, value));
    line.current?.setAttribute("aria-valuenow", String(Math.round(cut.current * 100)));
    city.setSplit(cut.current, held);
  };
  useEffect(() => {
    city.compare(null);
    city.setCut(line.current);
    return () => { city.setCut(null); city.compare(); };
  }, [city]);
  // Every view opens on the real city, then the cut slides in by itself to show there is something to drag.
  useEffect(() => {
    city.compare(stop?.id ?? null);
    if (step === "intro") city.setSplit(1);
    const timer = setTimeout(() => slice(0.5), step === "intro" ? 1700 : 0);
    return () => clearTimeout(timer);
  }, [city, step]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "Escape") onLeave();
      else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        slice(cut.current + (event.key === "ArrowLeft" ? -0.05 : 0.05));
      }
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [onLeave]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (pick) next.current?.focus({ preventScroll: true }); }, [pick]);
  function choose(side: Side) {
    setPicks({ ...picks, [stop!.id]: side });
    slice(side === "built" ? 0.86 : 0.14);
  }
  const advance = () => setStep(step === last ? "result" : Number(step) + 1);
  const option = (side: Side) => {
    const { label, why } = stop![side];
    return (
      <article className={`unbuilt-option is-${side}`} data-picked={pick ? pick === side : undefined}>
        <small>{side === "built" ? "I built this" : "I said no to this · imagined"}</small>
        <h3>{label}</h3>
        <p>{why}</p>
        {!pick && <button type="button" onClick={() => choose(side)}>I’d pick this</button>}
      </article>
    );
  };
  return (
    <section className="unbuilt" aria-label="The Unbuilt City">
      <div
        className="unbuilt-drag"
        onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); slice(event.clientX / window.innerWidth, true); }}
        onPointerMove={(event) => { if (event.buttons) slice(event.clientX / window.innerWidth, true); }}
        onPointerUp={() => slice(cut.current)}
      />
      <div className="unbuilt-cut" ref={line} role="slider" tabIndex={0} aria-label="Cut between the built and the unbuilt city" aria-valuemin={0} aria-valuemax={100} aria-valuenow={50}
        onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
        onPointerMove={(event) => { if (event.buttons) slice(event.clientX / window.innerWidth, true); }}
        onPointerUp={() => slice(cut.current)}>
        <i aria-hidden="true">‹ ›</i>
      </div>
      <button type="button" className="unbuilt-close" onClick={onLeave}><X size={18} /> Back to the city <kbd>Esc</kbd></button>
      {step === "intro" && (
        <div className="unbuilt-panel is-intro">
          <h2>The Unbuilt City</h2>
          <p>The left is what I built. The right is what I said no to. Which would you pick?</p>
          <button type="button" className="unbuilt-main" onClick={() => setStep(0)}>Start <ArrowRight size={18} /></button>
          <small>{firstRound} quick choices. Drag the line to compare.</small>
        </div>
      )}
      {stop && <>
        <header className="unbuilt-question">
          <small>Choice {Number(step) + 1} of {last + 1} · {stop.name}</small>
          <h2>{stop.question}</h2>
          <p>{stop.tagline}</p>
        </header>
        {!pick && <div className="unbuilt-options">{option("built")}{option("unbuilt")}</div>}
        {pick && (
          <div className="unbuilt-panel is-verdict" role="status">
            <h3>{pick === "built" ? "Same choice." : "You’d go another way."} I built {stop.built.label}.</h3>
            <p>{stop.because}</p>
            <details><summary>What I’d do differently now</summary>{stop.differently}</details>
            <div>
              <button type="button" ref={next} className="unbuilt-main" onClick={advance}>{step === last ? "See the result" : "Next"} <ArrowRight size={18} /></button>
              <button type="button" onClick={() => onRead(stop.id)}>Open {stop.name}</button>
            </div>
          </div>
        )}
      </>}
      {step === "result" && (
        <div className="unbuilt-panel is-result" role="status">
          <h2>We agree on {agreed} of {total}.</h2>
          {apart.length ? <>
            <p>Where we differ:</p>
            <ul>{apart.map((item) => <li key={item.id}><b>{item.name}</b> You: {item.unbuilt.label}. Me: {item.built.label}.</li>)}</ul>
          </> : <p>You would have built the same city. We should probably work together.</p>}
          <div>
            <a className="unbuilt-main" href={debateLink(picks)}><MessageCircle size={18} /> {apart.length ? "Talk to me about it" : "Say hello"}</a>
            {total === firstRound ? <button type="button" onClick={() => setStep(firstRound)}>Try {unbuiltStops.length - firstRound} more</button>
              : <button type="button" onClick={() => { setPicks({}); setStep(0); }}>Start again</button>}
          </div>
        </div>
      )}
    </section>
  );
}
