"use client";
import { useEffect, useRef } from "react";

export type Wall = {
  total: number;
  columns: number;
  lit: number;
  /** Lit from the start, in white; the rest up to `lit` come on one by one. */
  from?: number;
  /** Top of a range such as 60–80: these are drawn half lit. */
  upTo?: number;
  figure: string;
  caption: string;
};

// A fixed shuffle, so the lights look scattered but every visitor sees the same wall.
const order = (total: number) => {
  let seed = 7;
  const cells = Array.from({ length: total }, (_, i) => i);
  for (let i = total - 1; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells;
};

/** One light per person, call, message or policy, so a visitor can see how big the number is. */
export default function NumberWall({ wall }: { wall: Wall }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const { total, columns, lit, from = 0, upTo = lit } = wall;
    const cells = order(total);
    const rows = Math.ceil(total / columns);
    const color = getComputedStyle(canvas).color;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let start = 0;
    let shown = still ? 1 : 0;

    function draw() {
      const ratio = Math.min(devicePixelRatio, 2);
      const width = (canvas.width = canvas.clientWidth * ratio);
      const height = (canvas.height = canvas.clientHeight * ratio);
      const w = width / columns;
      const h = height / rows;
      const gap = Math.min(w, h) * (total > 200 ? 0.36 : 0.24);
      const on = from + (lit - from) * shown;
      cells.forEach((cell, rank) => {
        // The newest light fades in instead of jumping on
        const light = rank < upTo && rank >= lit ? 0.4 * shown : Math.min(1, Math.max(0, on - rank));
        ctx.fillStyle = ctx.shadowColor = rank < from ? "#fff" : color;
        // Rooms are never all equally bright
        ctx.globalAlpha = 0.13 + (0.87 - (rank < from ? 0 : ((cell * 37) % 11) * 0.03)) * light;
        ctx.shadowBlur = total < 200 ? 18 * ratio * light : 0;
        ctx.fillRect((cell % columns) * w + gap / 2, Math.floor(cell / columns) * h + gap / 2, w - gap, h - gap);
      });
    }
    function tick(now: number) {
      start ||= now + 350;
      const t = Math.min(1, Math.max(0, (now - start) / 1600));
      shown = 1 - (1 - t) ** 3;
      draw();
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    const resize = new ResizeObserver(draw);
    resize.observe(canvas);
    if (!still) frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
    };
  }, [wall]);
  return (
    <figure className="sc-wall">
      <figcaption><strong>{wall.figure}</strong>{wall.caption}</figcaption>
      <canvas ref={ref} aria-hidden="true" />
    </figure>
  );
}
