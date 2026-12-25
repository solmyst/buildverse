"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, MessageCircle, X } from "lucide-react";
import { debateLink, unbuiltStops, verdict, type Picks, type Side } from "@/lib/unbuilt";
import type { City } from "./engine";
type Step = "intro" | "result" | number;
// The visitor cuts the city in two and makes each call themselves before hearing why I made mine.
export default function Unbuilt({ city, onLeave, onRead }: { city: City; onLeave: () => void; onRead: (id: string) => void }) {
  const [step, setStep] = useState<Step>("intro");
  const [picks, setPicks] = useState<Picks>({});
  const line = useRef<HTMLDivElement>(null), pins = useRef<HTMLDivElement>(null), next = useRef<HTMLButtonElement>(null);
  const cut = useRef(0.5);
  const stop = typeof step === "number" ? unbuiltStops[step] : null;
  const pick = stop ? picks[stop.id] : undefined;
  const { total, agreed, apart } = verdict(picks);
  const slice = (value: number, held = false) => {
    cut.current = Math.min(1, Math.max(0, value));
    line.current?.setAttribute("aria-valuenow", String(Math.round(cut.current * 100)));
    city.setSplit(cut.current, held);
  };
  useEffect(() => {
    city.compare(null);
    city.setCut(line.current);
    return () => { city.setPins(null); city.setCut(null); city.compare(); };
  }, [city]);
  // Every view opens on the real city, then the cut slides in by itself to show there is something to drag.
  useEffect(() => {
    city.compare(stop?.id ?? null);
    city.setPins(stop ? null : pins.current);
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
  const advance = () => setStep(typeof step === "number" && step < unbuiltStops.length - 1 ? step + 1 : "result");
  const option = (side: Side) => {
    const { label, why } = stop![side];
    return (
      <article className={`unbuilt-option is-${side}`} data-picked={pick ? pick === side : undefined}>
        <small>{side === "built" ? "The city I built" : "The one I didn’t · imagined"}</small>
        <h3>{label}</h3>
        <p>{why}</p>
        {!pick && <button type="button" onClick={() => choose(side)}>I’d choose this</button>}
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
      <div className="city-pins unbuilt-pins" ref={pins} hidden={!!stop}>
        {unbuiltStops.map((item, i) => (
          <button type="button" key={item.id} data-id={item.id} data-made={picks[item.id]} onClick={() => setStep(i)} aria-label={`${item.name}: ${item.built.label} or ${item.unbuilt.label}`}>
            <strong>{item.name}</strong>
            <span className="pin-built">{item.built.label}</span>
            <span className="pin-unbuilt">{item.unbuilt.label}</span>
          </button>
        ))}
      </div>
      <button type="button" className="unbuilt-close" onClick={onLeave}><X size={18} /> Back to the city <kbd>Esc</kbd></button>
      {step === "intro" && (
        <div className="unbuilt-panel is-intro">
          <h2>The Unbuilt City</h2>
          <p>Every project here had a road not taken. On the left, the city I built. On the right, the one I decided against.</p>
          <p>Make each call yourself, then see what I chose and why.</p>
          <button type="button" className="unbuilt-main" onClick={() => setStep(0)}>Make the calls <ArrowRight size={18} /></button>
          <small>{unbuiltStops.length} real decisions · stop whenever you like · drag anywhere to move the cut</small>
        </div>
      )}
      {stop && <>
        <header className="unbuilt-question">
          <small>Decision {Number(step) + 1} of {unbuiltStops.length} · {stop.name}</small>
          <h2>{stop.question}</h2>
          <p>{stop.tagline}</p>
        </header>
        {!pick && <div className="unbuilt-options">{option("built")}{option("unbuilt")}</div>}
        {pick && (
          <div className="unbuilt-panel is-verdict" role="status">
            <h3>{pick === "built" ? "Same call." : "We’d argue about this one."} I built {stop.built.label}.</h3>
            <p>{stop.because}</p>
            <p><b>What I’d do differently now:</b> {stop.differently}</p>
            <div>
              <button type="button" ref={next} className="unbuilt-main" onClick={advance}>{step === unbuiltStops.length - 1 ? "See the result" : "Next decision"} <ArrowRight size={18} /></button>
              <button type="button" onClick={() => onRead(stop.id)}>Open {stop.name}</button>
              {step !== unbuiltStops.length - 1 && <button type="button" onClick={() => setStep("result")}>Finish here</button>}
              <span>Agreed on {agreed} of {total}</span>
            </div>
          </div>
        )}
      </>}
      {step === "result" && (
        <div className="unbuilt-panel is-result" role="status">
          <h2>We agree on {agreed} of {total}.</h2>
          {apart.length ? <>
            <p>These are the ones worth talking about:</p>
            <ul>{apart.map((item) => <li key={item.id}><b>{item.name}</b> You: {item.unbuilt.label}. Me: {item.built.label}.</li>)}</ul>
          </> : <p>You would have built the same city. We should probably work together.</p>}
          <div>
            <a className="unbuilt-main" href={debateLink(picks)}><MessageCircle size={18} /> {apart.length ? "Debate these with me" : "Say hello"}</a>
            <button type="button" onClick={() => { setPicks({}); setStep(0); }}>Start again</button>
          </div>
        </div>
      )}
    </section>
  );
}
