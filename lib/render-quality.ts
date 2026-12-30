export type QualityTier = "high" | "medium" | "low";
export type QualityMode = QualityTier | "auto";
export const qualityTiers: Record<QualityTier, { pixelRatio: number; shadowInterval: number; ink: boolean }> = {
  high: { pixelRatio: 1.5, shadowInterval: 33, ink: true },
  medium: { pixelRatio: 1.25, shadowInterval: 100, ink: true },
  low: { pixelRatio: .85, shadowInterval: 300, ink: false },
};
const order: QualityTier[] = ["high", "medium", "low"];
// Drops one tier when a 2 s window of rendered frames averages under 50 fps.
// It steps back up only once: when even the lowest tier gained nothing over 30 fps, the browser
// is holding the rate itself (a battery saver), so the sharp picture costs nothing.
export function createQualityGovernor(tier: QualityTier) {
  let span = 0,
    frames = 0,
    stalls = 0;
  let first: { tier: QualityTier; fps: number } | null = null,
    done = false;
  return {
    get tier() {
      return tier;
    },
    // Returns the new tier when this frame interval (ms) triggers a drop.
    sample(interval: number): QualityTier | null {
      // A stall from loading or a tab switch is not steady-state cost; stall after stall is.
      stalls = interval > 250 ? stalls + 1 : 0;
      if (stalls === 1 || stalls === 2 || stalls === 3) return null;
      span += interval;
      frames++;
      if (span < 2000) return null;
      const fps = (frames * 1000) / span;
      span = frames = 0;
      if (done || fps >= 50) return null;
      if (tier === "low") {
        done = true;
        if (!first || first.fps < 28 || fps > first.fps * 1.15) return null;
        return (tier = first.tier);
      }
      first ??= { tier, fps };
      tier = order[order.indexOf(tier) + 1];
      return tier;
    },
    reset() {
      span = frames = stalls = 0;
    },
  };
}

// Keep a fixed timeline. Starting a fresh 16.67 ms wait after every late
// callback compounds jitter and can waste entire refreshes on fast displays.
export function createFramePacer() {
  const period = 1000 / 60;
  let due = 0;
  return {
    ready(now: number) {
      if (now + 1 < due) return false;
      // Drop missed slots after a stall. Never replay a backlog of frames.
      due = !due || now - due >= period ? now + period : due + period;
      return true;
    },
    reset() {
      due = 0;
    },
  };
}
