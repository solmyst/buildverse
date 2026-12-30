"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  ChevronRight,
  Code2,
  Mic,
  Monitor,
  Target,
  X,
} from "lucide-react";
import { projects } from "@/lib/data";
import CopyLink from "./copy-link";
import "./interview-studio.css";

const project = projects.find((p) => p.id === "interview-ace")!;
const stations = [
  { title: "The problem", Icon: Target, copy: project.userProblem },
  {
    title: "The experience",
    Icon: Mic,
    copy: "Maya asks a follow-up based on the spoken answer. In Answer Lab, candidates can retry without changing their original score. Hiring teams review quotes against a role rubric.",
  },
  {
    title: "What I built",
    Icon: Code2,
    copy: "I built separate practice and hiring workspaces on one interview engine. AssemblyAI transcribes speech, NVIDIA generates questions and reports, and Sarvam gives Maya a voice.",
  },
];
const tracks = [
  {
    title: "Candidate",
    Icon: Mic,
    frames: [
      {
        asset: "practice",
        label: "Practice with Maya",
        action: "Sample feedback",
        alt: "Maya asks about a decision made with incomplete information, then asks how the candidate reduced uncertainty.",
      },
      {
        asset: "feedback",
        label: "Sample · Technical round",
        action: "Back to practice",
        alt: "A sample technical interview report links feedback to an Answer Lab exercise for another spoken attempt.",
      },
    ],
  },
  {
    title: "Hiring team",
    Icon: Briefcase,
    frames: [
      {
        asset: "role",
        label: "Define a role",
        action: "Review a sample",
        alt: "The hiring team defines the job, seniority, interview round, difficulty and job description.",
      },
      {
        asset: "review",
        label: "Sample review",
        action: "Back to setup",
        alt: "A reviewer checks the rubric, strengths and concerns, then adds a note and makes the hiring decision.",
      },
    ],
  },
];

export default function InterviewStudio({
  onExit,
  onStory,
  next,
  onNext,
}: {
  onExit: () => void;
  onStory?: () => void;
  next?: string;
  onNext: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [track, setTrack] = useState(0);
  const [step, setStep] = useState(0);
  const [station, setStation] = useState<number | null>(null);
  const [text, setText] = useState(false);
  const frame = tracks[track].frames[step];
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      className="ia-studio"
      ref={dialog}
      aria-label="InterviewAce project studio"
      onCancel={(e) => {
        e.preventDefault();
        onExit();
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="ia-room">
        <header>
          <button onClick={onExit}>
            <ArrowLeft />
            Back to city
          </button>
          {onStory && <button onClick={onStory}>Resume tour</button>}
          <CopyLink />
          <button onClick={() => setText(!text)}>
            {text ? <Monitor /> : <BookOpen />}
            {text ? "Studio view" : "Text view"}
          </button>
          <a
            className="ia-pilot"
            href={project.links.live}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open pilot
            <ArrowUpRight />
          </a>
        </header>
        <div className="ia-heading">
          <small>PROJECT STUDIO　/　{project.number}</small>
          <h2>{project.name}</h2>
        </div>
        {text ? (
          <article className="ia-reading">
            <p>{project.tagline}</p>
            <h3>The problem</h3>
            <p>{project.userProblem}</p>
            <h3>The experience</h3>
            <p>
              Across six practice rounds, candidates answer Maya aloud and get
              adaptive follow-ups. Feedback covers eight dimensions. Answer Lab
              lets them retry without changing the original score.
            </p>
            <p>
              Hiring teams create a role from a job description and rubric, send
              private links and review transcripts, quoted evidence and notes. A
              human makes the decision. Company accounts are in early access.
            </p>
            <h3>What I built</h3>
            <p>{project.whatIBuilt}</p>
            <h3>Product walkthrough</h3>
            {tracks.map((t) => (
              <p key={t.title}>
                <strong>{t.title}. </strong>
                {t.frames.map((f) => f.alt).join(" ")}
              </p>
            ))}
          </article>
        ) : (
          <>
            <div
              className="ia-switch"
              role="group"
              aria-label="Choose a workspace"
            >
              {tracks.map(({ title, Icon }, i) => (
                <button
                  key={title}
                  aria-pressed={track === i}
                  onClick={() => {
                    setTrack(i);
                    setStep(0);
                    setStation(null);
                  }}
                >
                  <Icon />
                  {title}
                </button>
              ))}
            </div>
            <div className="ia-stage">
              <div className="ia-monitor">
                <div className="ia-screen" aria-live="polite">
                  {station === null && (
                    <picture
                      key={frame.asset}
                      className={frame.asset === "practice" ? "ia-wide" : ""}
                    >
                      {frame.asset !== "practice" && (
                        <source
                          media="(max-width: 600px)"
                          srcSet={`/projects/studio/${frame.asset}-small.webp`}
                        />
                      )}
                      <Image
                        unoptimized
                        fill
                        src={`/projects/studio/${frame.asset}.webp`}
                        alt={frame.alt}
                      />
                    </picture>
                  )}
                  {station === null && frame.asset === "practice" && (
                    <div className="ia-prompt">
                      <small>BEHAVIORAL ROUND</small>
                      <p>
                        Tell me about a time you had to make a decision with
                        incomplete information.
                      </p>
                      <strong>Maya’s follow-up</strong>
                      <span>What did you do to reduce the uncertainty?</span>
                    </div>
                  )}
                  {station !== null && (
                    <div className="ia-detail" key={station}>
                      <button
                        aria-label="Close station"
                        onClick={() => {
                          setStation(null);
                          dialog.current
                            ?.querySelectorAll<HTMLButtonElement>(
                              ".ia-deck button",
                            )
                            [station]?.focus();
                        }}
                      >
                        <X />
                      </button>
                      <small>STATION 0{station + 1}</small>
                      <h3>{stations[station].title}</h3>
                      <p>{stations[station].copy}</p>
                      {station === 2 && (
                        <strong>
                          {project.stack.slice(0, 4).join("  ·  ")}
                        </strong>
                      )}
                    </div>
                  )}
                </div>
                <div className="ia-strip">
                  <span aria-live="polite">
                    {station === null ? frame.label : "Project notes"}
                  </span>
                  <button
                    onClick={() =>
                      station === null ? setStep(1 - step) : setStation(null)
                    }
                  >
                    {station === null ? frame.action : "Show product"}
                    <ChevronRight />
                  </button>
                </div>
              </div>
            </div>
            <div
              className="ia-deck"
              role="group"
              aria-label="Explore the project stations"
            >
              {stations.map(({ title, Icon }, i) => (
                <button
                  key={title}
                  aria-pressed={station === i}
                  onClick={() => setStation(station === i ? null : i)}
                >
                  <Icon />
                  <span>
                    <small>0{i + 1}</small>
                    {title}
                  </span>
                  <ChevronRight />
                </button>
              ))}
            </div>
          </>
        )}
        {next && !onStory && (
          <button className="ia-next" onClick={onNext}>
            Up next: {next}
            <ChevronRight />
          </button>
        )}
      </div>
    </dialog>
  );
}
