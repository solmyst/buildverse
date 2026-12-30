"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CarFront,
  Flag,
  Route,
  Search,
} from "lucide-react";
import { experiences } from "@/lib/data";
import FloorTabs, { internshipTabs } from "./floor-tabs";
import CopyLink from "./copy-link";
import "./test-drive.css";

const internship = experiences.find(
  (item) => item.id === "park-plus-discovery",
)!;
const stops = [
  {
    name: "Find friction",
    Icon: Search,
    title: "Where did booking get difficult?",
    detail:
      "I looked at how people booked a test drive and how the team managed those leads. That analysis guided the redesign.",
  },
  {
    name: "Redesign",
    Icon: Route,
    title: "Simplify the booking flow",
    detail:
      "I worked with designers and engineers to simplify the path from a test-drive request to a booking.",
  },
  {
    name: "Outcome",
    Icon: Flag,
    title: "50 → 100+",
    detail: "Reported daily test-drive bookings before and after the redesign.",
  },
];

// An illustrative skyline, separate from the actual booking figures.
function Skyline() {
  return (
    <svg
      className="drive-sky"
      viewBox="0 0 1200 440"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="drive-dusk" x2="0" y2="1">
          <stop stopColor="#58479a" />
          <stop offset=".32" stopColor="#e77d8e" />
          <stop offset=".63" stopColor="#ffb573" />
          <stop offset="1" stopColor="#ffdd96" />
        </linearGradient>
        <radialGradient id="drive-halo">
          <stop stopColor="#fff6a1" />
          <stop offset="1" stopColor="#ffb55d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="drive-tower" x2="0" y2="1">
          <stop stopColor="#4c436c" />
          <stop offset="1" stopColor="#212947" />
        </linearGradient>
        <pattern
          id="drive-windows"
          width="13"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <rect width="8" height="5" fill="#fea87d" opacity=".52" />
          <rect y="10" width="8" height="5" fill="#a9cadb" opacity=".18" />
        </pattern>
        <g id="drive-palm" fill="#1b2238">
          <path d="M-3 0 Q-15 -100 12 -153 Q-8 -108 7 0Z" />
          {[0, 40, 74, 115, 149, 202, 248, 290].map((a) => (
            <path
              key={a}
              transform={`translate(12 -150) rotate(${a})`}
              d="M0 0 Q34 -38 73 2 L49 -8 52 -4 36 -10 38 -6 23 -8Z"
            />
          ))}
        </g>
      </defs>
      <rect width="1200" height="440" fill="url(#drive-dusk)" />
      <circle cx="764" cy="174" r="312" fill="url(#drive-halo)" />
      <circle cx="764" cy="174" r="81" fill="#fff3b7" />
      <path
        d="M0 102L241 115 66 114 284 127 0 118M552 160L832 175 710 176 906 181 568 171M914 80L1200 56V81L1050 84 1110 78Z"
        fill="#ffca9f"
        opacity=".45"
      />
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d="M-13 -5Q-5 -5 0 0Q5 -7 14 -8Q7 -4 0 3Z"
          transform={`translate(${438 + i * 39} ${76 + ((i * i * 19) % 43)}) scale(${1 - i * 0.11})`}
          fill="#493354"
        />
      ))}
      <path
        d="M0 222L140 168 248 244 374 213 520 241 688 194 727 203 851 181 969 220 1102 182 1200 210V340H0Z"
        fill="#924d76"
        opacity=".42"
      />
      {Array.from({ length: 42 }, (_, i) => (
        <rect
          key={i}
          x={i * 30}
          y={194 + ((i * 47) % 71)}
          width={24 + ((i * 13) % 20)}
          height="180"
          fill="#935674"
          opacity=".68"
        />
      ))}
      {[
        [0, 112, 85],
        [74, 171, 55],
        [148, 242, 135],
        [298, 154, 72],
        [380, 189, 68],
        [456, 222, 60],
        [522, 254, 167],
        [704, 224, 48],
        [758, 245, 58],
        [828, 136, 70],
        [902, 187, 42],
        [951, 207, 128],
        [1088, 127, 70],
        [1162, 84, 40],
      ].map(([x, y, w]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <rect x="9" y="-11" width={w * 0.57} height="13" fill="#524164" />
          <rect width={w} height={370 - y} fill="url(#drive-tower)" />
          <rect
            x="3"
            y="5"
            width={w * 0.74}
            height={338 - y}
            fill="url(#drive-windows)"
          />
          <path
            d={`M${w * 0.79} 0L${w} 6V${360 - y}H${w * 0.79}Z`}
            fill="#24243f"
          />
        </g>
      ))}
      <path d="M0 282H1200V297H0Z M0 322H1200V349H0Z" fill="#24253e" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <path
          key={i}
          transform={`translate(${i * 156} 292)`}
          d="M-30 0H30L9 17V44H-9V17Z"
          fill="#252642"
        />
      ))}
      <g className="drive-train">
        <path
          d="M316 281V258Q320 251 331 251H492L521 274V281Z"
          fill="#ffcb94"
        />
        <path
          d="M328 263H492"
          stroke="#393553"
          strokeWidth="11"
          strokeDasharray="22 5"
        />
        <path d="M316 276H517" stroke="#e3645b" strokeWidth="4" />
      </g>
      {[32, 121, 420, 803, 1060, 1157].map((x, i) => (
        <use
          key={x}
          href="#drive-palm"
          transform={`translate(${x} 346) scale(${[1.35, 0.93, 0.62, 0.7, 0.88, 1.4][i]})`}
        />
      ))}
      <path d="M0 319H1200M0 335H1200" stroke="#171a2f" strokeWidth="6" />
      <path
        d="M0 328H1200"
        stroke="#171a2f"
        strokeWidth="18"
        strokeDasharray="5 32"
      />
    </svg>
  );
}

export default function TestDrive({
  onExit,
  onFloor,
  onStory,
  next,
  onNext,
}: {
  next?: string;
  onNext: () => void;
  onExit: () => void;
  onFloor: (floor: number) => void;
  onStory?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [stop, setStop] = useState<number | null>(null);
  const [text, setText] = useState(false);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  const current = stop === null ? null : stops[stop];
  function choose(i: number) {
    setStop(i);
    dialog.current
      ?.querySelectorAll<HTMLButtonElement>(".drive-sign")
      [i]?.focus({ preventScroll: true });
  }
  return (
    <dialog
      className="drive-room"
      ref={dialog}
      aria-label="Park+ test-drive journey"
      onKeyDown={(e) => e.stopPropagation()}
      onCancel={(e) => {
        e.preventDefault();
        onExit();
      }}
    >
      <div className="drive-wrap">
        <header>
          <button onClick={onExit}>
            <ArrowLeft />
            Back to city
          </button>
          <span>Experience</span>
          {onStory && <button onClick={onStory}>Resume tour</button>}
          <CopyLink />
          <button onClick={() => setText(!text)}>
            {text ? <CarFront /> : <BookOpen />}
            {text ? "Journey view" : "Text view"}
          </button>
        </header>
        <FloorTabs label="My four internships" tabs={internshipTabs} floor={1} onFloor={onFloor} />
        <div className="drive-heading">
          <p>
            <b>{internship.company}</b>　{internship.period}　·　
            {internship.location}
          </p>
          <h2>{internship.role}</h2>
        </div>
        {text ? (
          <article className="drive-text">
            <h3>Test-drive bookings</h3>
            <p>{internship.description}</p>
            {internship.achievements.map((a) => (
              <p key={a}>{a}</p>
            ))}
            <h3>Skills</h3>
            <p>{internship.tech.join(" · ")}</p>
          </article>
        ) : (
          <>
            <div className="drive-scene" data-stop={stop}>
              <Skyline />
              <small>Test-drive journey · Illustration</small>
              <div className="drive-road" aria-hidden="true">
                <div
                  className="drive-car"
                  style={{
                    left:
                      stop === null
                        ? "max(10%, 48px)"
                        : `${((stop + 0.5) * 100) / 3}%`,
                  }}
                >
                  <Image
                    src="/projects/studio/drive.webp"
                    alt=""
                    width="720"
                    height="300"
                    unoptimized
                  />
                </div>
              </div>
              <div
                className="drive-stops"
                role="group"
                aria-label="Test-drive stops"
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                    e.preventDefault();
                    const index = Array.from(e.currentTarget.children).indexOf(
                      e.target as Element,
                    );
                    choose((index + (e.key === "ArrowRight" ? 1 : 2)) % 3);
                  }
                }}
              >
                {stops.map(({ name, Icon }, i) => (
                  <button
                    className="drive-sign"
                    key={name}
                    aria-pressed={stop === i}
                    onClick={() => choose(i)}
                  >
                    <span>
                      <Icon /> 0{i + 1}
                    </span>
                    {name}
                  </button>
                ))}
              </div>
            </div>
            <div className="drive-note">
              <div aria-live="polite" aria-atomic="true">
                <h3 className={stop === 2 ? "drive-result" : ""}>
                  {current?.title ?? "How did test-drive bookings change?"}
                </h3>
                <p>
                  {current?.detail ??
                    "Choose a road sign to explore my work on the booking flow."}
                </p>
              </div>
              <button
                onClick={() => setStop(stop === null ? 0 : (stop + 1) % 3)}
              >
                {stop === null
                  ? "Start drive"
                  : stop === 2
                    ? "Restart"
                    : "Next stop"}
                <ArrowRight />
              </button>
            </div>
          </>
        )}
        <footer>
          <button onClick={onNext}>
            {next ? `Up next: ${next}` : "Get in touch"} <ArrowRight />
          </button>
        </footer>
      </div>
    </dialog>
  );
}
