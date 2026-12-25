"use client";
import { useEffect, useRef } from "react";
import { gateCount } from "@/lib/race";
import type { CitySnapshot } from "./engine";
export const lapTime = (seconds: number) => `${seconds.toFixed(2)} s`;
const gapText = (seconds: number) => `${seconds < 0 ? "−" : "+"}${Math.abs(seconds).toFixed(2)}`;
// The clock reads the engine every frame, so the rest of the city UI does not re-render with it.
export default function RaceHud({ race, clock, onAgain, onLeave }: {
  race: NonNullable<CitySnapshot["race"]>;
  clock: () => number | null;
  onAgain: () => void;
  onLeave: () => void;
}) {
  const face = useRef<HTMLElement>(null);
  const { time } = race;
  useEffect(() => {
    if (time !== null) return;
    let id = 0;
    const tick = () => {
      const now = clock();
      if (face.current && now !== null) face.current.textContent = now < 0 ? String(Math.ceil(-now)) : now.toFixed(2);
      id = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(id);
  }, [clock, time]);
  const rival = race.best ? "your best" : "pace car";
  return (
    <aside className="race-hud" aria-label="Ring road race" data-done={time !== null || undefined}>
      {time === null ? <>
        <strong ref={face} role="timer" aria-label="Lap time" />
        <span>Gate {Math.min(race.gate, gateCount)} / {gateCount}</span>
        <span role="status">{race.gap === null ? `Racing ${rival} · ${lapTime(race.rival)}` : <b data-ahead={race.gap < 0}>{gapText(race.gap)} on {rival}</b>}</span>
        <span className="race-leave">Esc to leave</span>
      </> : <>
        <small>{race.record ? "New best lap" : "Lap complete"}</small>
        <strong>{lapTime(time)}</strong>
        <span><b data-ahead={time < race.rival}>{gapText(time - race.rival)}</b> on {rival}</span>
        <button type="button" onClick={onAgain}>Race again · R</button>
        <button type="button" onClick={onLeave}>Close</button>
      </>}
    </aside>
  );
}
