import type { Command, SuitStatus } from "@/lib/suit-motion";
import type { CityPoint } from "@/lib/city-layout";

export default function SuitHud({
  gear: g,
  position,
  action,
}: {
  gear: SuitStatus;
  position: CityPoint;
  action: (cmd: Command, pressed?: boolean) => void;
}) {
  const id = g.hunt ?? g.suit;
  const jet = id === "kestrel";
  const hold = (cmd: Command, label: string) => (
    <button
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        action(cmd);
      }}
      onLostPointerCapture={() => action(cmd, false)}
    >
      {label}
    </button>
  );
  if (!id)
    return (
      <aside className="suit-select" aria-label="Suit hunts">
        {(["kestrel", "loom"] as const).map((key, i) => (
          <button
            key={key}
            onClick={(e) => {
              e.currentTarget.blur();
              action(key);
            }}
          >
            {i + 1} · {i ? "Loom" : "Kestrel"}
            <small>
              {g.unlocked.includes(key) ? "Equip" : "Find"} ·{" "}
              {i ? "Swing" : "Fly"}
            </small>
          </button>
        ))}
      </aside>
    );
  return (
    <aside
      className="city-objective suit-panel"
      data-suit={g.suit}
      data-ready={g.progress === 1}
      style={{ borderColor: jet ? "#53f9da" : "#ff8793" }}
    >
      <button
        className="suit-exit"
        aria-pressed={g.muted}
        onClick={() => action("mute")}
      >
        {g.muted ? "Unmute" : "Mute"}
      </button>
      <button className="suit-exit" onClick={() => action("exit")}>
        Exit · V
      </button>
      <small>
        {jet ? "KESTREL" : "LOOM"} / {g.target ? "HUNT" : g.altitude + " m"}
      </small>
      {g.target ? (
        <>
          <strong>
            {g.step === 2 ? "Suit cache" : "Signal " + (g.step + 1) + " / 2"} ·{" "}
            {Math.round(
              Math.hypot(position.x - g.target.x, position.z - g.target.z),
            )}{" "}
            m
          </strong>
          <p>
            Walk through the glowing beacon. Follow the map to the next one.
          </p>
        </>
      ) : (
        <>
          <strong>
            {g.state}
            {g.progress < 1 ? " " + Math.round(100 * g.progress) + "%" : ""}
          </strong>
          <p>
            {jet
              ? "WASD steer · Space rise · Shift descend"
              : g.state === "Climbing"
                ? "W/S climb · A/D traverse · Q jump off"
                : "Hold Space to swing, release to coast. Q attaches to a nearby wall."}
          </p>
          <div>
            {hold("primary", jet ? "Rise" : "Swing")}
            {jet ? (
              hold("down", "Lower")
            ) : (
              <button onClick={() => action("wall")}>
                {g.state === "Climbing" ? "Detach" : "Wall"}
              </button>
            )}
          </div>
        </>
      )}
    </aside>
  );
}
