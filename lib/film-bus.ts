// Scroll progress (0..1) travels from the lobby to the 3D engine without re-rendering React.
type Listener = (t: number) => void;
const listeners = new Set<Listener>();
export const filmBus = {
  t: 0,
  set(t: number) {
    this.t = t;
    listeners.forEach((l) => l(t));
  },
  subscribe(l: Listener) {
    listeners.add(l);
    l(this.t);
    return () => void listeners.delete(l);
  },
};
