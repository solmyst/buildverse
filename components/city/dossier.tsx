"use client";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { floorContent, nextProject } from "@/lib/city-content";
import { holdsProjects, type CityBuilding } from "@/lib/city-layout";
import CityDialog from "./dialog";
export default function Dossier({
  building,
  fromStory,
  floor,
  open,
  onClose,
  onFloor,
  onNext,
}: {
  building: CityBuilding | null;
  fromStory?:boolean;
  floor: number;
  open: boolean;
  onClose: () => void;
  onFloor: (floor: number) => void;
  // Shown on the last floor of a project: where to go after reading it.
  onNext?: (building: CityBuilding | null) => void;
}) {
  const content = building ? floorContent(building, floor) : null;
  const last = !!building && floor === building.floors.length - 1;
  const upNext = building && last && onNext && holdsProjects(building) ? nextProject(building.id) : null;
  return (
    <CityDialog
      open={open && !!building}
      onClose={onClose}
      label={building && holdsProjects(building) ? "Project brief" : "Building overview"}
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
            <button
              type="button"
              disabled={floor === 0}
              onClick={() => onFloor(floor - 1)}
            >
              <ArrowLeft size={16} />
              Previous floor
            </button>
            <span>
              {floor + 1} / {building.floors.length}
            </span>
            {last && onNext && holdsProjects(building) ? (
              <button type="button" className="dossier-next" onClick={() => onNext(upNext)}>
                {upNext ? `Next project: ${upNext.name}` : "Done? Get in touch"}
                <ArrowRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                disabled={last}
                onClick={() => onFloor(floor + 1)}
              >
                Next floor
                <ArrowRight size={16} />
              </button>
            )}
          </div>
        </>
      )}
    </CityDialog>
  );
}
