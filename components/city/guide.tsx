"use client";
import Image from "next/image";
import { ArrowUpRight, Check, ChevronDown, ChevronLeft, ChevronRight, Footprints, Square } from "lucide-react";
import { guideStop } from "@/lib/city-content";
import { guideTopics } from "@/lib/city-layout";
export type GuideTopic = (typeof guideTopics)[number];
// Answers "what should I look at?": pick an interest, see what each building holds, then be walked there.
export default function Guide({ topic, stop, open, metres, walking, visited, onTopic, onStop, onOpen, onWalk, onVisit }: {
  topic: GuideTopic;
  stop: string;
  open: boolean;
  metres: number;
  walking: boolean;
  visited: string[];
  onTopic: (id: string) => void;
  onStop: (id: string) => void;
  onOpen: (open: boolean) => void;
  onWalk: () => void;
  onVisit: () => void;
}) {
  const place = guideStop(stop);
  const index = topic.stops.indexOf(stop);
  const step = (by: number) => onStop(topic.stops[(index + by + topic.stops.length) % topic.stops.length]);
  const walk = (
    <button type="button" className="guide-walk" onClick={onWalk}>
      {walking ? <Square size={14} /> : <Footprints size={15} />}
      {walking ? "Stop" : "Walk me there"}
      {!open && <kbd>T</kbd>}
    </button>
  );
  if (!open)
    return (
      <section className="city-guide" aria-label="Project guide">
        <button type="button" className="guide-summary" aria-expanded={false} onClick={() => onOpen(true)}>
          <small>{walking ? "Walking to" : "Next stop"} · {metres} m</small>
          <strong>{place.name}</strong>
          <span>{place.what}</span>
          <ChevronDown size={16} />
        </button>
        {walk}
      </section>
    );
  return (
    <section className="city-guide is-open" aria-label="Project guide">
      <header>
        <h2>What do you want to see?</h2>
        <button type="button" aria-label="Collapse the guide" aria-expanded={true} onClick={() => onOpen(false)}>
          <ChevronDown size={18} />
        </button>
      </header>
      <div className="guide-topics" role="group" aria-label="Interests">
        {guideTopics.map((item) => (
          <button type="button" key={item.id} aria-pressed={item.id === topic.id} onClick={() => onTopic(item.id)}>
            {item.stops.every((id) => visited.includes(id)) && <Check size={12} aria-label="All seen" />}
            {item.label}
          </button>
        ))}
      </div>
      <div className="guide-stop" role="status">
        {place.image && <Image src={place.image} alt="" width={288} height={162} sizes="288px" />}
        <small>
          {index + 1} of {topic.stops.length} · {visited.includes(stop) ? "Seen" : place.what}
        </small>
        <strong>{place.name}</strong>
        <p>{place.line}</p>
      </div>
      <div className="guide-actions">
        {walk}
        <button type="button" onClick={onVisit}>
          Open <ArrowUpRight size={14} />
        </button>
        <span>
          <button type="button" aria-label="Previous stop" onClick={() => step(-1)}><ChevronLeft size={18} /></button>
          <button type="button" aria-label="Next stop (N)" onClick={() => step(1)}><ChevronRight size={18} /></button>
        </span>
      </div>
    </section>
  );
}
