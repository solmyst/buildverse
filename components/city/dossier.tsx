"use client";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { floorContent } from "@/lib/city-content";
import type { CityBuilding } from "@/lib/city-layout";
import CityDialog from "./dialog";
import CopyLink from "./copy-link";
export default function Dossier({
  building,
  fromStory,
  floor,
  open,
  onClose,
  onFloor,
  next,
  onNext,
}: {
  building: CityBuilding | null;
  fromStory?:boolean;
  floor: number;
  open: boolean;
  onClose: () => void;
  onFloor: (floor: number) => void;
  next?: string;
  onNext: () => void;
}) {
  const content = building ? floorContent(building, floor) : null;
  // Decisions are notes to page through; every other building has floors.
  const page = building?.kind === "decisions" ? "note" : "floor";
  const last = !!building && floor === building.floors.length - 1;
  return (
    <CityDialog
      open={open && !!building}
      onClose={onClose}
      label={page === "note" ? "Decision notes" : "Building overview"}
      side="dossier"
    >
      {building && content && (
        <>
          {fromStory&&<button className="city-primary" onClick={onClose}><ArrowLeft size={16}/>Back to my story</button>}
          <div
            className="dossier-heading"
            style={
              { "--district-color": building.color } as React.CSSProperties
            }
          >
            <p className="city-kicker">
              {building.name}
            </p>
            <h2>{content.title}</h2>
            <p>{content.subtitle}</p>
          </div>
          <div className="dossier-copy">
            {content.glance && (
              <dl className="dossier-glance" aria-label="At a glance">
                {content.glance.map((row) => (
                  <div key={row.label}>
                    <dt>{row.label}</dt>
                    <dd>{row.text}</dd>
                  </div>
                ))}
              </dl>
            )}
            {content.sections.map((section, index) => (
              <section key={`${section.heading}-${index}`}>
                <h3>{section.heading}</h3>
                {section.text && <p>{section.text}</p>}
                {section.bullets && (
                  <ul>
                    {section.bullets.map((text) => (
                      <li key={text}>{text}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
            <div className="dossier-links">
              <CopyLink floor={floor} />
              {content.links.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {link.label}
                  <ArrowUpRight size={15} />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              ))}
            </div>
          </div>
          <div className="dossier-elevator">
            {building.floors.length > 1 && <><button
              type="button"
              disabled={floor === 0}
              onClick={() => onFloor(floor - 1)}
            >
              <ArrowLeft size={16} />
              Previous {page}
            </button>
            <span>
              {floor + 1} / {building.floors.length}
            </span></>}
            <button
              type="button"
              disabled={last && fromStory}
              onClick={() => (last ? onNext() : onFloor(floor + 1))}
            >
              {last && !fromStory ? `Up next: ${next ?? "Get in touch"}` : `Next ${page}`}
              <ArrowRight size={16} />
            </button>
          </div>
        </>
      )}
    </CityDialog>
  );
}
