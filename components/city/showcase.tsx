"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  CodeXml,
  Lightbulb,
  ClipboardList,
} from "lucide-react";
import { projects, labProjects, experiences } from "@/lib/data";
import { journeys, projectStops } from "@/lib/studio-scenes";
import Demo from "./studio-demo";
import NumberWall from "./number-wall";
import CopyLink from "./copy-link";
import FloorTabs, { internshipTabs } from "./floor-tabs";
import "./showcase.css";

const shape = [
  [Lightbulb, "Idea"],
  [ClipboardList, "Plan"],
  [CodeXml, "Code"],
] as const;
/** The first internship has no figures to show, so it keeps a drawing of the steps. */
function Journey({ step }: { step: number }) {
  return (
    <div className="sc-map" aria-hidden="true">
      <svg viewBox="0 0 600 240" preserveAspectRatio="none">
        <path
          d="M-10 160 H90 C195 160 190 60 300 60 S400 160 510 160 H610"
          fill="none"
          stroke="currentColor"
          strokeDasharray="6 7"
          strokeWidth="2"
        />
      </svg>
      {shape.map(([Icon, label], i) => (
        <div key={label} data-lit={step === i}>
          <Icon size={42} />
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}

type Props = {
  id: string;
  floor: number;
  onFloor: (n: number) => void;
  onStory?: () => void;
  onExit: () => void;
  next?: string;
  onNext: () => void;
};
export default function Showcase({
  id,
  floor,
  onFloor,
  onStory,
  onExit,
  next,
  onNext,
}: Props) {
  const job = id === "experience" ? experiences[floor] : undefined;
  const lab = id === "lab" ? labProjects[floor] : undefined;
  const main = projects.find((p) => p.id === id);
  const project = main ?? lab;
  const scene = job && journeys[job.id];
  const [step, select] = useState(2); // the result comes first
  const [full, setFull] = useState(!!main && floor === 2);
  const [demo, setDemo] = useState(!main || !!main.concept);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current!;
    node.showModal();
    return () => node.close();
  }, []);
  const labels = scene?.labels ?? [
    "The problem",
    "The experience",
    "What I built",
  ];
  const notes = scene?.notes ?? projectStops[project!.id];
  const accent = job
    ? ["#65e4ca", "", "#ffbd78", "#c1afff"][floor]
    : lab
      ? "#a3ec96"
      : [
          "#6adfea",
          "#ffc487",
          "#a0baff",
          "#ffa2bd",
          "#ff907e",
          "#a4ebbd",
          "#ecc184",
          "#aff3c7",
          "#b4adff",
        ][projects.indexOf(main!)];
  return (
    <dialog
      ref={ref}
      className="showcase"
      style={{ "--ink": accent } as CSSProperties}
      aria-labelledby="sc-title"
      onKeyDown={(e) => e.stopPropagation()}
      onCancel={(e) => {
        e.preventDefault();
        onExit();
      }}
    >
      <header>
        <button onClick={onExit}>
          <ArrowLeft size={16} /> Back to city
        </button>
        {onStory && <button onClick={onStory}>Resume tour</button>}
        <button onClick={() => setFull(!full)}>
          {full ? "Back to scene" : "Full text"}
        </button>
        <CopyLink floor={floor} />
        {project?.links.live && (
          <a href={project.links.live} target="_blank" rel="noreferrer">
            Open project ↗
          </a>
        )}
        {project?.links.github && (
          <a href={project.links.github} target="_blank" rel="noreferrer">
            Source ↗
          </a>
        )}
      </header>
      <div className="sc-body">
        {!main && <FloorTabs label={job ? "My four internships" : "Builds in The Lab"} floor={floor} onFloor={onFloor}
          tabs={job ? internshipTabs : labProjects.map((item) => [item.name])} />}
        {main && <small>{main.status}</small>}
        <h1 id="sc-title">{scene?.title ?? project?.name}</h1>
        <p>
          {job
            ? job.company + " · " + job.role + " · " + job.period
            : project?.tagline}
        </p>
        {full ? (
          <article>
            {job ? (
              <>
                <h2>{job.location}</h2>
                <p>{job.description}</p>
                {job.achievements.map((a) => (
                  <p key={a}>{a}</p>
                ))}
              </>
            ) : (
              <>
                {[
                  main?.userProblem ?? lab?.idea,
                  project?.outcome,
                  project?.whatIBuilt,
                ].map((v, i) => (
                  <section key={i}>
                    <h2>{labels[i]}</h2>
                    <p>{v}</p>
                  </section>
                ))}
                {lab && (
                  <>
                    <h2>Limitations</h2>
                    <p>{lab.limits}</p>
                  </>
                )}
                {main?.decisions.map((d) => (
                  <section key={d.id}>
                    <h2>{d.statement}</h2>
                    {([["A", d.optionA], ["B", d.optionB]] as const).map(([key, option]) => (
                      <p key={key}>
                        <b>{d.chose === key ? "I chose" : "I turned down"} {option.label}.</b> {option.why}
                      </p>
                    ))}
                    <p>
                      <b>Why:</b> {d.because}
                    </p>
                    <p>
                      <b>What I would do differently:</b> {d.wouldDoDifferently}
                    </p>
                  </section>
                ))}
              </>
            )}
            <h2>{job ? "Skills" : "Tools"}</h2>
            <p>{(job?.tech ?? project?.stack)?.join(" · ")}</p>
          </article>
        ) : (
          <div className="sc-grid">
            <div className="sc-screen">
              <div className="sc-stage">
                {job ? (
                  scene?.walls ? <NumberWall wall={scene.walls[step]} /> : <Journey step={step} />
                ) : demo ? (
                  <Demo id={project!.id} />
                ) : (
                  <Image
                    unoptimized
                    fill
                    src={main!.image!}
                    style={{ objectFit: "contain" }}
                    alt={main!.name + (main!.concept ? ", concept image" : ", running")}
                  />
                )}
              </div>
              <footer>
                <small>
                  {job
                    ? scene?.walls ? "One light counts for one" : "Journey illustration"
                    : demo
                      ? "Interactive illustration"
                      : main!.concept ? "Concept image" : "Project preview"}
                </small>
                {main && (
                  <button onClick={() => setDemo(!demo)}>
                    {demo ? "Show preview" : "Try illustration"}
                  </button>
                )}
              </footer>
            </div>
            <div className="sc-stops">
              {labels.map((label, i) =>
                job ? (
                  <button key={label} aria-pressed={step === i} onClick={() => select(i)}>
                    <b>{label}</b>
                    {notes[i]}
                  </button>
                ) : (
                  <section key={label}>
                    <h2>{label}</h2>
                    <p>{notes[i]}</p>
                  </section>
                ),
              )}
              {main?.links.note && <p className="sc-note">{main.links.note}</p>}
            </div>
          </div>
        )}
        {job && !full && (
          <article>
            <h2>What I did</h2>
            <ul>{job.achievements.map((a) => <li key={a}>{a}</li>)}</ul>
          </article>
        )}
        {!onStory && (
          <button className="sc-next" onClick={onNext}>
            <small>{next ? "Up next" : "That was the last one"}</small>
            {next ?? "Get in touch"}
            <ArrowRight size={18} />
          </button>
        )}
      </div>
    </dialog>
  );
}
