import { useEffect, useState } from "react";
import { cityTour, tourStopSeconds } from "@/lib/city-tour";
import { personal, projects } from "@/lib/data";
import { Pause, Play, ArrowRight, ArrowLeft, X, Download } from "lucide-react";
import Image from "next/image";
import "./story.css";

export default function Story({
  index,
  select,
  leave,
  open,
  paused,
}: {
  index: number;
  paused: boolean;
  select: (i: number) => void;
  leave: () => void;
  open: (id: string) => void;
}) {
  const step = cityTour[index];
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") leave();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [leave]);
  const [playing, setPlaying] = useState(
    () => !paused && !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [progress, setProgress] = useState(0);
  const last = index === cityTour.length - 1;
  const project = projects.find((p) => p.id === step.id);
  useEffect(() => {
    setProgress(0);
  }, [index]);
  useEffect(() => {
    if (!playing || last) return;
    let lastTick = performance.now();
    const reset = () => {
      lastTick = performance.now();
    };
    document.addEventListener("visibilitychange", reset);
    const timer = setInterval(() => {
      const now = performance.now();
      const elapsed = now - lastTick;
      lastTick = now;
      if (!document.hidden)
        setProgress((p) => Math.min(tourStopSeconds * 10, p + elapsed / 100));
    }, 100);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", reset);
    };
  }, [playing, last]);
  useEffect(() => {
    if (progress >= tourStopSeconds * 10 && !last) {
      setProgress(0);
      select(index + 1);
    }
  }, [progress, index, last, select]);
  function jump(i: number) {
    setPlaying(false);
    select(i);
  }
  return (
    <section className="story" aria-label="Anush Gupta’s résumé tour">
      <header>
        <button onClick={leave}>
          <X size={17} />
          Explore freely
        </button>
        <a href={personal.resume} target="_blank" rel="noreferrer">
          <Download size={16} />
          Résumé PDF
        </a>
      </header>
      <article key={index} aria-live="polite">
        <small>
          0{index + 1} / 06　{step.period}
        </small>
        <h2>{step.name}</h2>
        {index === 2 && (
          <aside className="growth-panel">
            <small>Park+ · Motor insurance</small>
            <h3>Eight weeks after soft launch</h3>
            {[
              ["Daily active users", "2,000", "14,000", 7],
              ["Policies sold per day", "5", "60", 12],
            ].map(([metric, before, after, lift]) => (
              <div key={metric}>
                <b>
                  {metric} · {lift}×
                </b>
                <div>
                  <i style={{ width: 76 / Number(lift) + "%" }} />
                  {before}
                </div>
                <div>
                  <i style={{ width: "76%" }} />
                  {after}
                </div>
              </div>
            ))}
            <span>Team results　/　Start → Week 8</span>
          </aside>
        )}
        {step.image && (
          <a
            className="proofshot"
            href={project?.links.live || step.image}
            target="_blank"
            rel="noreferrer"
            onClick={() => setPlaying(false)}
          >
            <Image
              src={step.image}
              width={640}
              height={320}
              alt={step.label + " product preview"}
            />
          </a>
        )}
        <p>{step.line}</p>
        {index === 1 && (
          <p className="story-path">Customer interviews → Prototype → Launch</p>
        )}
        <div className="story-result">
          <strong>{step.proof}</strong>
          <span>{step.detail}</span>
        </div>
        {last ? (
          <a className="story-more" href={"mailto:" + personal.email}>
            Email Anush ↗
          </a>
        ) : (
          <button className="story-more" onClick={() => open(step.id)}>
            {project
              ? "Read case study"
              : index
                ? "See all four internships"
                : "Explore campus"}{" "}
            ↗
          </button>
        )}
      </article>
      <footer>
        <nav aria-label="Journey chapters">
          {cityTour.map((s, i) => (
            <button
              key={s.label}
              aria-current={i === index ? "step" : undefined}
              onClick={() => jump(i)}
            >
              <span
                style={{
                  width:
                    (i < index || (i === index && last)
                      ? 100
                      : i === index
                        ? (progress * 10) / tourStopSeconds
                        : 0) + "%",
                }}
              />{" "}
              {s.label}
            </button>
          ))}
        </nav>
        <div>
          <button
            disabled={!index}
            aria-label="Previous chapter"
            onClick={() => jump(index - 1)}
          >
            <ArrowLeft size={18} />
          </button>
          {!last && (
            <button onClick={() => setPlaying(!playing)}>
              {playing ? <Pause size={16} /> : <Play size={16} />}{" "}
              {playing ? "Pause" : "Play"}
            </button>
          )}
          <button onClick={() => (last ? leave() : jump(index + 1))}>
            {last ? "Explore city" : "Next"}
            <ArrowRight size={18} />
          </button>
        </div>
      </footer>
    </section>
  );
}
