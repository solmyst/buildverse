import {
  cityBuildings,
  cityProps,
  floorHeight,
  isBlocked,
  type CityPoint,
} from "./city-layout";

export type Suit = "kestrel" | "loom";
export type Command = "mute" | Suit | "exit" | "wall" | "primary" | "down";
export const routes: Record<Suit, CityPoint[]> = {
  kestrel: [
    { x: 0, z: 14 },
    { x: 0, z: 23 },
    { x: 0, z: 31 },
  ],
  loom: [
    { x: 0, z: 0 },
    { x: 0, z: -8 },
    { x: 0, z: -23.5 },
  ],
};
export type SuitStatus = {
  muted: boolean;
  target: CityPoint | null;
  hunt: Suit | null;
  unlocked: Suit[];
  suit: Suit | null;
  step: number;
  altitude: number;
  state: string;
  progress: number;
};
const towers = cityBuildings.map((b) => ({
  ...b,
  roof: b.floors.length * floorHeight + 1.6,
}));
const blocks = [
  ...towers,
  ...cityProps.map((b) => ({
    ...b,
    roof: b.id.endsWith("housing")
      ? 9.3
      : b.id === "lighthouse"
        ? 12
        : b.id === "ferris-wheel"
          ? 15
          : 3.5,
  })),
];
const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
export function surface(x: number, z: number) {
  let y = 0;
  for (const b of blocks)
    if (
      Math.abs(x - b.x) < b.width / 2 + 0.36 &&
      Math.abs(z - b.z) < b.depth / 2 + 0.36
    )
      y = Math.max(y, b.roof);
  return y;
}

export function nearestFace(p: CityPoint, y: number) {
  let nearest = 5.5;
  let hit: null | {
    axis: "x" | "z";
    sign: number;
    center: number;
    limit: number;
    plane: number;
    top: number;
  } = null;
  for (const b of towers) {
    if (y > b.roof) continue;
    for (const axis of ["x", "z"] as const) {
      const other = axis === "x" ? "z" : "x";
      const half = (axis === "x" ? b.width : b.depth) / 2;
      const limit = (axis === "x" ? b.depth : b.width) / 2 - 1.15;
      const sign = Math.sign(p[axis] - b[axis]);
      const gap = Math.abs(p[axis] - b[axis]) - half;
      const outside = Math.max(0, Math.abs(p[other] - b[other]) - limit);
      const distance = Math.hypot(gap, outside);
      if (gap >= 0 && distance < nearest && outside < 1.8) {
        nearest = distance;
        hit = {
          axis,
          sign,
          center: b[other],
          limit,
          plane: b[axis] + sign * (half + 0.48),
          top: b.roof,
        };
      }
    }
  }
  return hit;
}
export class Traversal {
  x: number;
  z: number;
  y = 0;
  vx = 0;
  vz = 0;
  vy = 0;
  anchor: null | { x: number; y: number; z: number } = null;
  wall: ReturnType<typeof nearestFace> = null;
  length = 0;
  held = false;
  safe: CityPoint;
  constructor(
    p: CityPoint,
    public suit: Suit,
  ) {
    this.x = p.x;
    this.z = p.z;
    this.safe = { ...p };
  }
  toggleWall() {
    if (this.suit !== "loom") return;
    if (this.wall) {
      const { axis, sign } = this.wall;
      this.wall = null;
      this.vy = 4;
      if (axis === "x") this.vx = sign * 4;
      else this.vz = sign * 4;
      return;
    }
    const face = nearestFace(this, this.y);
    if (!face) return;
    this.wall = face;
    this.anchor = null;
    this[face.axis] = face.plane;
    const side = face.axis === "x" ? "z" : "x";
    this[side] = clamp(
      this[side],
      face.center - face.limit,
      face.center + face.limit,
    );
    this.y = clamp(this.y, 1, face.top);
    this.vx = this.vy = this.vz = 0;
  }
  hook(dx: number, dz: number) {
    let best = Infinity;
    for (const b of towers) {
      const x = clamp(this.x, b.x - b.width / 2, b.x + b.width / 2);
      const z = clamp(this.z, b.z - b.depth / 2, b.z + b.depth / 2);
      const distance = Math.hypot(x - this.x, z - this.z);
      const forward = (x - this.x) * dx + (z - this.z) * dz;
      const score = Math.abs(distance - 12) - forward * 0.72;
      if (distance < 3 || distance > 30 || b.roof < this.y + 2 || score >= best)
        continue;
      best = score;
      this.anchor = { x, z, y: b.roof };
    }
    if (this.anchor) {
      this.length = Math.hypot(
        this.x - this.anchor.x,
        this.y + 1 - this.anchor.y,
        this.z - this.anchor.z,
      );
      this.vy = Math.max(8, this.vy);
      this.vx += dx * 6;
      this.vz += dz * 6;
    }
  }
  advance(
    dt: number,
    input: CityPoint,
    forward: CityPoint,
    primary: boolean,
    down: boolean,
  ) {
    const move = Math.hypot(input.x, input.z);
    if (this.wall) {
      const w = this.wall;
      const side = w.axis === "x" ? "z" : "x";
      this[side] = clamp(
        this[side] + input.x * dt * 4 * w.sign * (side === "x" ? 1 : -1),
        w.center - w.limit,
        w.center + w.limit,
      );
      this.y = clamp(
        this.y + dt * 5 * ((primary ? 1 : 0) - (down ? 1 : 0) - input.z),
        0.85,
        w.top,
      );
      if (this.y >= w.top) {
        this[w.axis] -= w.sign * 0.85;
        this.wall = null;
      }
      return;
    }
    if (this.suit === "loom") {
      if (primary && !this.held)
        this.hook(move ? input.x : forward.x, move ? input.z : forward.z);
      if (!primary) this.anchor = null;
      this.held = primary;
    }
    const n = Math.max(1, Math.ceil(dt * 90)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      const flying = this.suit === "kestrel";
      const ground = this.y <= surface(this.x, this.z) + 0.01;
      const speed = flying && !ground ? 17 : 6.5;
      if (flying || ground) {
        const k = 1 - Math.exp(-h * (ground ? 12 : 4));
        this.vx += (input.x * speed - this.vx) * k;
        this.vz += (input.z * speed - this.vz) * k;
      } else {
        this.vx += h * (input.x * 14 - this.vx * 0.32);
        this.vz += h * (input.z * 14 - this.vz * 0.32);
      }
      if (flying)
        this.vy +=
          ((primary ? 11 : 0) - (down ? 10 : 0) - this.vy) *
          (1 - Math.exp(-h * 7));
      else this.vy -= h * 18;
      if (this.anchor) {
        // Reel in the line and remove outward radial velocity while taut.
        const x = this.x - this.anchor.x,
          y = this.y + 1 - this.anchor.y,
          z = this.z - this.anchor.z;
        const r = Math.hypot(x, y, z) || 1;
        this.length = Math.max(4, this.length - h * 6);
        const radial = (x * this.vx + y * this.vy + z * this.vz) / r;
        const impulse =
          ((Math.max(0, r - this.length) * 75 + Math.max(0, radial) * 12) * h) /
          r;
        this.vx -= x * impulse;
        this.vy -= y * impulse;
        this.vz -= z * impulse;
      }
      const scale = Math.min(1, 22 / (Math.hypot(this.vx, this.vz) || 1));
      this.vx *= scale;
      this.vz *= scale;
      const nx = clamp(this.x + this.vx * h, -47, 47),
        nz = clamp(this.z + this.vz * h, -47, 47);
      if (surface(nx, this.z) <= this.y + 0.02) this.x = nx;
      else this.vx = 0;
      if (surface(this.x, nz) <= this.y + 0.02) this.z = nz;
      else this.vz = 0;
      const floor = surface(this.x, this.z);
      this.y = clamp(this.y + this.vy * h, floor, 38);
      if (this.y === floor || this.y === 38) this.vy = 0;
    }
    if (!isBlocked(this, 0.46)) this.safe = { x: this.x, z: this.z };
  }
}
