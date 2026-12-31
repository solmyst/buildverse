"use client";
import { useState } from "react";
import { ArrowUpRight, Building2, Search } from "lucide-react";
import Image from "next/image";
import { guideStop } from "@/lib/city-content";
import { labProjects, projects } from "@/lib/data";
import { cityBuildings, holdsProjects } from "@/lib/city-layout";
import { valleyPlaces } from "@/lib/valley-motion";
import CityDialog from "./dialog";
// Recruiters search by tool, so the stacks count too.
const stackOf = (id: string) => (id === "lab" ? labProjects : projects.filter((item) => item.id === id)).flatMap((item) => item.stack).join(" ");
export default function CityDirectory({
  open,
  onClose,
  onVisit,
  onExplore,
  onJournal,
  visited, illustrated, showLabels, renderingAvailable, onIllustrated, onLabels,
}: {
  open: boolean;
  onClose: () => void;
  onVisit: (id: string) => void;
  visited: string[];
  illustrated: boolean; showLabels: boolean; renderingAvailable: boolean;
  onIllustrated: () => void; onLabels: () => void;
  onExplore?: (id: string) => void;
  onJournal: () => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("Everything");
  const results = cityBuildings.filter(
    (building) =>
      (filter === "Everything" ||
        (filter === "Projects"
          ? holdsProjects(building)
          : !holdsProjects(building))) &&
      `${building.name} ${Object.values(guideStop(building.id)).join(" ")} ${building.floors.join(" ")} ${stackOf(building.id)}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  // The whole city on one page, in the order a visitor cares about.
  const groups = [
    { title: "Work experience", note: "4 internships", items: results.filter((item) => item.kind === "experience") },
    { title: "Case studies", note: `${projects.length} projects`, items: results.filter((item) => item.kind === "project") },
    { title: "The Lab", note: `${labProjects.length} smaller builds`, items: results.filter((item) => item.kind === "lab") },
    { title: "About me", note: "", items: results.filter((item) => !["experience", "project", "lab"].includes(item.kind)) },
  ].filter((group) => group.items.length);
  const places = onExplore && filter !== "Projects" ? valleyPlaces.filter(place => `${place.name} ${place.detail}`.toLowerCase().includes(query.toLowerCase())) : [];
  return (
    <CityDialog
      open={open}
      onClose={onClose}
      label="Everything here"
      side="directory"
    >
      <div className="directory-intro">
        <p className="city-kicker">BUILDVERSE ISLAND</p>
        <h2>
          What is in the city
        </h2>
        <p>{`Four internships at Park+, ${projects.length} case studies, ${labProjects.length} smaller builds, and a bit about me.`}</p>
        <a href="https://anush.tech/" className="city-recruiter-link">Open my text portfolio ↗</a>
      </div>
      <div className="directory-controls">
        <label>
          <Search size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try AI, camera, containers or résumé"
            aria-label="Search city destinations"
          />
        </label>
        <div role="group" aria-label="Filter city destinations">
          {["Everything", "Projects", "Life & work"].map((label) => (
            <button
              type="button"
              key={label}
              aria-pressed={filter === label}
              onClick={() => setFilter(label)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <p className="city-directory-count" role="status">
        {results.length + places.length} {results.length + places.length === 1 ? "place" : "places"}
      </p>
      <div className="directory-buildings">
        {groups.map(({ title, note, items }) => <section key={title} aria-label={title}><h3>{title}{note && <small>{note}</small>}</h3>{items.map((building) => {
          const { name, what, line, image } = guideStop(building.id);
          return <button
            type="button"
            key={building.id}
            onClick={() => onVisit(building.id)}
            style={
              { "--district-color": building.color } as React.CSSProperties
            }
          >
            {image ? <Image src={image} alt="" width={96} height={60} className="directory-thumb" /> : <span className="directory-building-icon">
              <Building2 size={20} />
            </span>}
            <span>
              <strong>{name}<i>{what}</i></strong>
              <small>
                {line}
                {visited.includes(building.id) ? " · Visited" : ""}
              </small>
            </span>
            <ArrowUpRight size={16} />
          </button>;
        })}</section>)}
        {places.length > 0 && <h3>Places to visit</h3>}
        {places.map(place => <button type="button" key={place.id} onClick={() => onExplore?.(place.id)} aria-label={`Explore ${place.name}`}><span className="directory-building-icon">✿</span><span><strong>{place.name}</strong><small>{place.detail}</small></span><ArrowUpRight size={16}/></button>)}
      </div>
      {results.length === 0 && places.length === 0 && (
        <div className="directory-empty">
          <p>No matches. Try a project name or clear the filters.</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilter("Everything");
            }}
          >
            Show everything
          </button>
        </div>
      )}
      <div className="city-view-options" role="group" aria-label="World appearance">
        <button type="button" className="city-secondary" disabled={!renderingAvailable} aria-pressed={illustrated} onClick={onIllustrated}>Illustrated rendering {illustrated ? "On" : "Off"}</button>
        <button type="button" className="city-secondary" disabled={!renderingAvailable} aria-pressed={showLabels} onClick={onLabels}>Show all building names {showLabels ? "On" : "Off"}</button>
      </div>
      <button type="button" className="city-secondary" onClick={onJournal}>Hidden secrets</button>
      <p className="directory-note">
        You can read every case study here without loading the 3D city.
      </p>
    </CityDialog>
  );
}
