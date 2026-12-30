"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Mail, X } from "lucide-react";
import { experienceAnswer, matchJob, roleLink, samplePost, type JobMatch as Match } from "@/lib/job-match";
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
// The visitor pastes a job post and the city answers it: buildings with proof light up, and gaps are named.
export default function JobMatch({ post, onPost, match, onMatch, onNeed, onOpen, onLeave }: {
  post: string;
  onPost: (post: string) => void;
  match: Match | null;
  onMatch: (match: Match | null) => void;
  onNeed: (id: string | null) => void;
  onOpen: (building: string, floor: number) => void;
  onLeave: () => void;
}) {
  const [empty, setEmpty] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null), heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // After the frame in which a closing dialog hands focus back to its button.
    const frame = requestAnimationFrame(() => (match ? heading.current : field.current)?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [match]);
  useEffect(() => {
    const keys = (event: KeyboardEvent) => { if (event.key === "Escape" && !document.querySelector("dialog[open]")) onLeave(); };
    // The Escape that closes a building is still travelling when this panel returns; it must not close the panel too.
    const timer = setTimeout(() => window.addEventListener("keydown", keys));
    return () => { clearTimeout(timer); window.removeEventListener("keydown", keys); };
  }, [onLeave]);
  function read(text: string) {
    const found = matchJob(text);
    const none = !found.proven.length && !found.listed.length && !found.missing.length;
    setEmpty(none);
    onPost(text);
    if (!none) onMatch(found);
  }
  const total = match ? match.proven.length + match.listed.length + match.missing.length : 0;
  return (
    <section className="job-match" aria-label="Match a job">
      <button type="button" className="job-close" onClick={onLeave} aria-label="Close Match a job"><X size={18} /></button>
      {!match ? (
        <form onSubmit={(event) => { event.preventDefault(); read(post); }}>
          <h2>Hiring? Paste the job post.</h2>
          <label htmlFor="job-post">The buildings that prove each need will light up.</label>
          <textarea id="job-post" ref={field} value={post} maxLength={20000} onChange={(event) => { onPost(event.target.value); setEmpty(false); }} placeholder="Paste the requirements here" aria-describedby="job-note" />
          {empty && <p className="job-empty" role="alert">I found no skill I know in that text. Paste the part that lists the requirements.</p>}
          <button type="submit" className="job-main" disabled={!post.trim()}>Show the proof <ArrowRight size={18} aria-hidden="true" /></button>
          <button type="button" onClick={() => read(samplePost)}>Try a sample post</button>
          <p id="job-note">The text stays in your browser. No AI reads it: this is a word list matched to my own pages.</p>
        </form>
      ) : <>
        <h2 ref={heading} tabIndex={-1}>{match.proven.length ? `Proof for ${match.proven.length} of the ${plural(total, "need")} I found` : "No proof here for this one"}</h2>
        {match.proven.length > 0 && match.proven.length < total && <p>The {plural(total - match.proven.length, "need")} without proof {total - match.proven.length === 1 ? "is" : "are"} at the end of the list.</p>}
        <div className="job-results">
          {match.proven.length > 0 && <ul>
            {match.proven.map((need) => (
              <li
                key={need.id}
                // Moving onto a need, not merely lying under a still mouse, leaves only its buildings lit.
                onPointerMove={() => onNeed(need.id)}
                onPointerLeave={() => onNeed(null)}
                onFocus={() => onNeed(need.id)}
                onBlur={() => onNeed(null)}
              >
                <h3>{need.label}</h3>
                {need.proofs.map((proof) => (
                  <button type="button" key={proof.where} onClick={() => onOpen(proof.building, proof.floor)}>
                    <strong>{proof.where}</strong>
                    <span>{proof.line}</span>
                  </button>
                ))}
              </li>
            ))}
          </ul>}
          {match.listed.length > 0 && <><h3>On my skills list, not shown in a project</h3><p>{match.listed.map((need) => need.label).join(", ")}</p></>}
          {match.missing.length > 0 && <><h3>Not shown in this city</h3><p>{match.missing.map((need) => need.label).join(", ")}. Ask me about {match.missing.length === 1 ? "it" : "these"}.</p></>}
          {match.years && <><h3>The post asks for {match.years}</h3><p>I have {experienceAnswer}</p></>}
        </div>
        <footer>
          <a className="job-main" href={roleLink(match)}><Mail size={17} aria-hidden="true" /> Email Anush</a>
          <button type="button" onClick={() => onMatch(null)}>Change the post</button>
        </footer>
      </>}
    </section>
  );
}
