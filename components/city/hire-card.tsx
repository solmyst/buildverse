"use client";
import { useState } from "react";
import { ArrowUpRight, Copy, Mail, Play, Search } from "lucide-react";
import { personal } from "@/lib/data";
import CityDialog from "./dialog";
import GithubPulse from "./github-pulse";
export default function HireCard({
  open,
  onClose,
  onTour,
  onMatch,
  stars,
}: {
  open: boolean;
  onClose: () => void;
  onTour: () => void;
  onMatch: () => void;
  stars: number;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <CityDialog open={open} onClose={onClose} label="Hire Anush" side="contact">
      <div className="city-hire-card">
        <p className="city-kicker">{stars ? `EXPLORATION PROGRESS ${stars} / 5` : "LET’S TALK"}</p>
        <h2>{personal.name}</h2>
        <p>
          {personal.year}. Open to {personal.openTo}.
        </p>
        <div className="city-hire-actions">
          <a className="city-primary" href={`mailto:${personal.email}`}>
            <Mail size={15} />
            Email me
          </a>
          <button
            type="button"
            className="city-secondary"
            onClick={() =>
              navigator.clipboard?.writeText(personal.email).then(() => setCopied(true), () => setCopied(false))
            }
          >
            <Copy size={15} />
            {copied ? "Copied" : personal.email}
          </button>
          <a className="city-secondary" href={personal.resume} target="_blank" rel="noopener noreferrer">
            Résumé PDF <ArrowUpRight size={14} />
          </a>
          <a className="city-secondary" href={personal.linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn <ArrowUpRight size={14} />
          </a>
          <a className="city-secondary" href={personal.github} target="_blank" rel="noopener noreferrer">
            GitHub <ArrowUpRight size={14} />
          </a>
        </div>
        <button type="button" className="city-hire-more" onClick={onMatch}>
          <Search size={20} aria-hidden="true" />
          <span><strong>Match a job</strong>Paste your job post and see the proof light up</span>
        </button>
        <button type="button" className="city-hire-more" onClick={onTour}>
          <Play size={20} aria-hidden="true" />
          <span><strong>60-second tour</strong>Campus, Park+ and two projects</span>
        </button>
        {open && <GithubPulse />}
      </div>
    </CityDialog>
  );
}
