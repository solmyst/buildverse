"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  PhoneCall,
  Car,
  Users,
  CodeXml,
  Lightbulb,
  ClipboardList,
  ShieldCheck,
  UserRound,
  ChartNoAxesCombined,
  Focus,
  Layers,
  MousePointer2,
} from "lucide-react";
import { projects, labProjects, experiences } from "@/lib/data";
import { journeys, projectStops } from "@/lib/studio-scenes";
import Demo from "./studio-demo";
import "./showcase.css";

function Journey({ id, step }: { id: string; step: number }) {
  const icons =
    id === "park-plus-product"
      ? [PhoneCall, ShieldCheck, ChartNoAxesCombined]
      : id === "park-plus-growth"
        ? [Car, UserRound, Users]
        : [Lightbulb, ClipboardList, CodeXml];
  const labels =
    id === "park-plus-product"
      ? ["Feedback", "Quotes", "Sales"]
      : id === "park-plus-growth"
        ? ["Buyer", "Friend", "Network"]
        : ["Idea", "Plan", "Code"];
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
      {icons.map((Icon, i) => (
        <div key={i} data-lit={step === i}>
          <Icon size={42} />
          <span>{labels[i]}</span>
        </div>
      ))}
      {step === 2 && id !== "park-plus-foundations" && (
        <strong>
          {id === "park-plus-product"
            ? "5 → 60 policies / day"
            : "4,000+ daily active users"}
        </strong>
      )}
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
  const [step, select] = useState(main && floor === 1 ? 2 : -1);
  const [full, setFull] = useState(!!main && floor === 2);
  const [demo, setDemo] = useState(!main);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current!;
    node.showModal();
    return () => node.close();
  }, []);
  const floors = job
    ? experiences.map((item) => item.role)
    : lab
      ? labProjects.map((item) => item.name)
      : [];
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
        <small>
          {job ? "Experience HQ" : lab ? "The Lab" : "Project studio"} /{" "}
          {main ? main.status : "Floor 0" + (floor + 1)}
        </small>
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
                    <p>
                      {d.optionA.label} — {d.optionA.why}
                    </p>
                    <p>
                      {d.optionB.label} — {d.optionB.why}
                    </p>
                    <p>{d.because}</p>
                    <p>{d.wouldDoDifferently}</p>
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
                  <Journey id={job.id} step={step} />
                ) : demo ? (
                  <Demo id={project!.id} />
                ) : (
                  <Image
                    unoptimized
                    fill
                    src={main!.image!}
                    style={{ objectFit: "contain" }}
                    alt={main!.name + " portfolio preview"}
                  />
                )}
              </div>
              <footer>
                <small>
                  {job
                    ? "Journey illustration"
                    : demo
                      ? "Interactive illustration"
                      : "Project preview"}
                </small>
                {main && (
                  <button onClick={() => setDemo(!demo)}>
                    {demo ? "Show preview" : "Try illustration"}
                  </button>
                )}
              </footer>
            </div>
            <div className="sc-stops">
              <small>Choose a {job ? "stop" : "station"}</small>
              {labels.map((label, i) => {
                const Icon = [Focus, MousePointer2, Layers][i];
                return (
                  <button
                    key={label}
                    aria-pressed={step === i}
                    onClick={() => select(step === i ? -1 : i)}
                  >
                    <Icon size={19} />0{i + 1}　{label}
                    <ArrowRight size={16} />
                  </button>
                );
              })}
              <p role="status">{step < 0 ? job?.description : notes[step]}</p>
            </div>
          </div>
        )}
        {!!floors.length && (
          <nav aria-label="Floors">
            <button
              aria-label="Previous floor"
              disabled={!floor}
              onClick={() => onFloor(floor - 1)}
            >
              <ArrowLeft size={18} />
            </button>
            <select
              aria-label="Choose floor"
              value={floor}
              onChange={(e) => onFloor(Number(e.target.value))}
            >
              {floors.map((name, i) => (
                <option key={name} value={i}>
                  {i + 1} · {name}
                </option>
              ))}
            </select>
            <button
              aria-label="Next floor"
              disabled={floor === floors.length - 1}
              onClick={() => onFloor(floor + 1)}
            >
              <ArrowRight size={18} />
            </button>
          </nav>
        )}
        {project && !onStory && (
          <button className="sc-next" onClick={onNext}>
            <small>{next ? "Next project" : "That was the last one"}</small>
            {next ?? "Get in touch"}
            <ArrowRight size={18} />
          </button>
        )}
      </div>
    </dialog>
  );
}
