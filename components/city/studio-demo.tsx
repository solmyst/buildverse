import { useState, useEffect, useRef } from "react";
import { projects } from "@/lib/data";
import {
  Video,
  UserRound,
  Users,
  Server,
  ShieldCheck,
  Network,
  BookOpen,
  FileText,
  Mic,
  AudioLines,
  CheckCircle,
} from "lucide-react";

function Sand() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d")!;
    const grid = new Uint8Array(120 * 70);
    let frame = 0,
      color = 1;
    function fall() {
      let moved = false;
      for (let i = grid.length - 121; i >= 0; i--) {
        if (!grid[i]) continue;
        const side = Math.random() < 0.5 ? 1 : -1;
        for (const offset of [0, side, -side]) {
          const j = i + 120 + offset;
          if ((i % 120) + offset < 0 || (i % 120) + offset >= 120 || grid[j])
            continue;
          grid[j] = grid[i];
          grid[i] = 0;
          moved = true;
          break;
        }
      }
      ctx.clearRect(0, 0, 120, 70);
      grid.forEach((grain, i) => {
        if (grain) {
          ctx.fillStyle = "hsl(" + grain + " 90% 70%)";
          ctx.fillRect(i % 120, Math.floor(i / 120), 1, 1);
        }
      });
      frame = moved ? requestAnimationFrame(fall) : 0;
    }
    canvas.onclick = (e) => {
      const x = e.detail
        ? Math.floor((e.offsetX * 120) / canvas.clientWidth)
        : Math.floor(Math.random() * 100) + 10;
      for (let i = 0; i < 100; i++)
        grid[
          Math.floor(i / 10) * 120 +
            Math.max(0, Math.min(119, x + (i % 10) - 5))
        ] = color;
      color = (color % 220) + 29;
      if (!frame) fall();
    };
    return () => {
      cancelAnimationFrame(frame);
      canvas.onclick = null;
    };
  }, []);
  return (
    <>
      <canvas width="120" height="70" ref={ref} />
      <button onClick={() => ref.current?.click()}>Drop sand</button>
    </>
  );
}
function Ascii({ dense }: { dense: boolean }) {
  const [value, set] = useState("");
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas"),
        ctx = c.getContext("2d")!;
      c.width = 48;
      c.height = 16;
      ctx.drawImage(img, 0, 0, 48, 16);
      const bytes = ctx.getImageData(0, 0, 48, 16).data;
      const chars = dense ? "@#MW%*+=-. " : "@*· ";
      let text = "";
      for (let i = 0; i < bytes.length; i += 4)
        text +=
          chars[
            Math.floor(
              ((bytes[i] + bytes[i + 1] + bytes[i + 2]) * chars.length) / 768,
            )
          ] + (i % 192 === 188 ? "\n" : "");
      set(text);
    };
    img.src = "/projects/studio/drive.webp";
    return () => {
      img.onload = null;
    };
  }, [dense]);
  return <pre aria-label="Island car rendered as characters">{value}</pre>;
}
const examples = {
  krate: [Server, "Host process", ShieldCheck, "Isolated process", "Isolate"],
  "resume-tailor": [
    FileText,
    "Role requires Go",
    CheckCircle,
    "Match · krate uses Go",
    "Compare résumé",
  ],
  "relay-voice": [
    Mic,
    "Voice call",
    AudioLines,
    "Call review · transcript",
    "End example call",
  ],
  meetingport: [UserRound, "In frame", Video, "Empty room", "Simulate gesture"],
  "chat-analyzer": [
    Users,
    "Group conversation",
    Network,
    "Relationship graph",
    "Map connections",
  ],
  truthgraph: [
    BookOpen,
    "Claim · krate uses Go",
    CheckCircle,
    "Supported by the krate project record",
    "Check evidence",
  ],
  synapse: [
    Network,
    "Why local captions?",
    ShieldCheck,
    "MemeForge · keep photos on device",
    "Trace decision",
  ],
} as const;
export default function Demo({ id }: { id: string }) {
  const [on, toggle] = useState(false);
  const [text, set] = useState(
    id === "daykit" ? "Hello island" : id === "trip-helper" ? "300" : "krate",
  );
  const [efficiency, setEfficiency] = useState(18);
  const example = examples[id as keyof typeof examples];
  const Icon = example?.[on ? 2 : 0];
  const flip = (action: string) => (
    <button onClick={() => toggle(!on)}>{on ? "Reset" : action}</button>
  );
  return (
    <div className="sc-demo">
      {example && (
        <>
          <Icon size={66} strokeWidth={1.2} />
          <strong aria-live="polite">{example[on ? 3 : 1]}</strong>
          {flip(example[4])}
        </>
      )}
      {id === "daykit" && (
        <>
          <label>
            Text
            <input
              maxLength={30}
              value={text}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <strong>{text.toUpperCase()}</strong>Uppercase on this device
        </>
      )}
      {id === "context-os" && (
        <>
          <label>
            Search portfolio
            <input value={text} onChange={(e) => set(e.target.value)} />
          </label>
          <strong>
            {projects
              .filter((p) => p.name.toLowerCase().includes(text.toLowerCase()))
              .map((p) => p.name)
              .slice(0, 3)
              .join(" · ") || "No matches"}
          </strong>
        </>
      )}
      {id === "trip-helper" && (
        <>
          <label>
            Trip distance (km)
            <input
              type="number"
              min="0"
              value={text}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <label>
            Fuel efficiency (km/L)
            <input
              type="number"
              min="0"
              defaultValue={efficiency}
              onChange={(e) => setEfficiency(Number(e.target.value))}
            />
          </label>
          <output>
            {efficiency > 0 && Number(text) > 0
              ? (Number(text) / efficiency).toFixed(1) + " L of fuel"
              : "Enter both values"}
          </output>
        </>
      )}
      {id === "memeforge" && (
        <>
          <div className="sc-meme">
            {on
              ? "My other ride is a plane"
              : "Parallel parking, island edition"}
          </div>
          {flip("Switch caption")}
        </>
      )}
      {id === "sand-art" && <Sand />}
      {id === "ascii-camera" && (
        <>
          <Ascii dense={on} />
          {flip("More shades")}
        </>
      )}
      {id === "f1-dashboard" && (
        <>
          <div className="sc-track" data-mini={on}>
            <i />
            Pit wall
          </div>
          {flip("Shrink widget")}
        </>
      )}
    </div>
  );
}
