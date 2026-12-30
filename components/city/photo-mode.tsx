"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CloudLightning, Moon, Sun, Sunset, X } from "lucide-react";

const lights = [
  { label: "Day", t: 0, Icon: Sun },
  { label: "Sunset", t: 0.52, Icon: Sunset },
  { label: "Night", t: 1, Icon: Moon },
];

// Sets the captured frame on a paper card with a caption, like a postcard from the island.
async function postcard(shot: Blob) {
  const image = await createImageBitmap(shot);
  const edge = Math.round(Math.min(image.width, image.height) * 0.035);
  const foot = edge * 3.2;
  const card = document.createElement("canvas");
  card.width = image.width + edge * 2;
  card.height = image.height + edge + foot;
  const paint = card.getContext("2d")!;
  paint.fillStyle = "#fff3db";
  paint.fillRect(0, 0, card.width, card.height);
  paint.drawImage(image, edge, edge);
  image.close();
  await document.fonts.load("40px Anton");
  const line = edge + card.height - foot - edge + foot * 0.52;
  paint.textBaseline = "middle";
  paint.fillStyle = "#14171f";
  paint.font = `${edge * 1.35}px Anton`;
  paint.fillText("BUILDVERSE ISLAND", edge, line);
  paint.fillStyle = "#b8452a";
  paint.font = `600 ${edge * 0.7}px ui-monospace, monospace`;
  paint.textAlign = "right";
  paint.fillText("buildverse.anush.tech", card.width - edge, line);
  return new Promise<Blob | null>((done) => card.toBlob(done, "image/png"));
}

export default function PhotoMode({
  capture,
  light,
  storm,
  onStorm,
  onClose,
}: {
  capture: () => Promise<Blob | null>;
  light: (t: number | null) => void;
  storm: boolean;
  onStorm: (on: boolean) => void;
  onClose: () => void;
}) {
  const release = useRef(() => light(null));
  const [time, setTime] = useState<number | null>(null);
  const [status, setStatus] = useState<"idle" | "busy" | "saved" | "failed">("idle");
  const shoot = useCallback(async () => {
    setStatus("busy");
    try {
      const shot = await capture();
      const card = shot && (await postcard(shot));
      if (!card) throw new Error("no frame");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(card);
      link.download = "buildverse-postcard.png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      setStatus("saved");
    } catch {
      setStatus("failed");
    }
  }, [capture]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "Enter" && !(event.target as HTMLElement).closest("button")) void shoot();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose, shoot]);
  // Every way out of photo mode gives the light back to the clock.
  useEffect(() => () => release.current(), []);
  return (
    <aside className="photo-mode" aria-label="Photo mode">
      <i className="photo-frame" aria-hidden="true" />
      {status === "saved" && <i key={Date.now()} className="photo-flash" aria-hidden="true" />}
      <p role="status">
        {status === "busy" ? "Developing…" : status === "saved" ? "Postcard saved to your downloads" : status === "failed" ? "That shot did not work. Try again." : "Drag to frame the shot"}
      </p>
      <div role="group" aria-label="Light and weather">
        {lights.map(({ label, t, Icon }) => (
          <button key={label} type="button" aria-label={label} aria-pressed={time === t} onClick={() => { setTime(t); light(t); }}>
            <Icon size={17} />
            <span>{label}</span>
          </button>
        ))}
        <button type="button" aria-label="Storm" aria-pressed={storm} onClick={() => onStorm(!storm)}>
          <CloudLightning size={17} />
          <span>Storm</span>
        </button>
        <button type="button" className="photo-shutter" disabled={status === "busy"} onClick={shoot} aria-label="Take photo and save postcard">
          <Camera size={22} />
        </button>
        <button type="button" onClick={onClose} aria-label="Close photo mode">
          <X size={17} />
          <span>Done</span>
        </button>
      </div>
    </aside>
  );
}
