import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { labProjects, personal, projects } from "@/lib/data";

export const dynamic = "force-static";

const city = `data:image/jpeg;base64,${readFileSync(join(process.cwd(), "assets/share-city.jpg")).toString("base64")}`;

// Exported as /og.png so static hosts serve it with an image content type.
// The picture is a capture of the city itself; the words are drawn over its sky at build time.
export function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", color: "#fff6e6" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={city} alt="" width={1200} height={630} style={{ position: "absolute", left: 0, top: 0 }} />
        <div style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 420, display: "flex", backgroundImage: "linear-gradient(to bottom, #0b1a28f2 0%, #0b1a28cc 45%, #0b1a2800 100%)" }} />
        <div style={{ display: "flex", flexDirection: "column", padding: "44px 56px" }}>
          <div style={{ fontSize: 78, fontWeight: 700, lineHeight: 1 }}>{personal.name}</div>
          <div style={{ fontSize: 34, marginTop: 14, color: "#ffc861" }}>Four product internships at Park+</div>
          <div style={{ fontSize: 27, marginTop: 10 }}>
            {`A city you can walk through. ${projects.length + labProjects.length} projects, one building at a time.`}
          </div>
        </div>
        <div style={{ position: "absolute", right: 40, bottom: 32, display: "flex", padding: "10px 20px", borderRadius: 10, fontSize: 25, backgroundColor: "#0b1a28e6" }}>
          buildverse.anush.tech
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
