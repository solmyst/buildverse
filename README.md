# Buildverse City

A portfolio you drive through. Each of my nine case studies is a building in a
procedurally modelled 3D island city, and every floor tells one part of its
story: the problem and outcome, the engineering, and the decisions.

**Live:** [buildverse.anush.tech](https://buildverse.anush.tech) ·
**Short on time?** Press *60-second tour* on the first screen.

![Buildverse City share card](https://buildverse.anush.tech/og.png)

## For recruiters

- **Scroll story:** the first screen scrolls into the city. The sun crosses the sky while six chapters
  go from campus to contact. In the insurance chapter night falls and sixty windows light up, one for each
  policy our team sold in a day.
- **60-second autopilot tour:** the same six chapters with a play button, at `#city/story`.
- **Terminal:** press <kbd>/</kbd> (or <kbd>Cmd/Ctrl+K</kbd>) for a command line over the city. `ls`, `cat krate`, `cd krate`, `skills react` (lights up the buildings that prove a skill), `repos` and `git log` (live from the GitHub API), `hire`. Every answer is also clickable, so no typing is needed.
- **The Lab:** one more building for six builds outside the case studies, written from each repository's own README, limits included: Daykit (56 private browser tools, live), Meetingport (hand-sign effects for video calls), AI Chat Analyzer, TruthGraph AI (explainable claim verification), Context OS and Synapse.
- **Photo mode:** press <kbd>P</kbd>, pick day, sunset, night or a storm, and save the view as a postcard.
- **One clear start:** the city opens from above with one sentence, "Each building is
  a piece of my work". The Park+ internships, every project and The Lab carry a name;
  the other places show theirs on hover. *Start here* points at Park+, opened buildings
  get a tick, and each page ends by naming the next one.
- **Everything here:** one list of the four internships, nine case studies, six smaller
  builds and the pages about me. Rides, the race, the terminal and settings wait behind *More*.
- **Project guide (Walk):** visitors pick an interest, see what each building holds, and
  are walked there along gold arrows. After each visit it suggests the next stop.
- **Match a job:** paste a job post and the city goes dark. Only the buildings that prove a need keep their
  windows lit, each with a line from the project behind it. Point at one need to see only its buildings. Needs with no proof are named too. The text stays in the browser and no AI reads it. The word
  list and the proofs live in `lib/job-match.ts`; a test checks that every proof is quoted from `lib/data.ts`.
  Opens at `#city/match`, from **More** or from **Contact**.
- **The Unbuilt City:** drag a cut across the island to compare the real city with
  a paper model of the options I turned down. Visitors make three recorded project
  decisions themselves (six more if they like), then read what I chose and why. Opens at `#city/unbuilt`, or by
  clicking any of the plain housing blocks;
  the right-hand side is imagined and labelled that way.
- **Ring road race:** a timed lap through eight gates against a pace car, then
  against a ghost of your own best lap, saved in the browser.
- **Directory:** a searchable list of every address, projects first. It also
  works when WebGL is unavailable.
- **Personal links:** add `?for=` and a name to greet one team, for example `https://buildverse.anush.tech/?for=Acme%20Labs`. The first screen says hello and the seaplane tows the name over the city. Up to 24 letters.
- **Deep links:** every floor has a shareable URL, for example
  [`#city/interview-ace/2`](https://buildverse.anush.tech/#city/interview-ace/2).
  Every building page has a *Copy link* button.
- **Plain résumé:** [anush.tech](https://anush.tech/) and the
  [PDF](public/Anush-Gupta-Product-Resume.pdf).

## Engineering highlights

Press <kbd>~</kbd> in the city to open the engine panel. It shows live numbers
from the renderer, so you can check every claim below yourself.

| Feature | What it does | Where |
| --- | --- | --- |
| Static batching | Merges static meshes that share a material into one draw call. Floors keep their own picking identity; moving parts (`userData.batch = "live"`) are batched relative to themselves. A toggle in the engine panel undoes it live. | [`scene-kit.ts`](components/city/scene-kit.ts) |
| Adaptive quality | Three tiers (pixel ratio, shadows, ink pass). In Auto, a governor drops one tier after a 2 s window under 50 fps. It ignores isolated stalls over 250 ms, but counts repeated ones. It steps back up only when the browser itself was holding frames at 30 fps. | [`render-quality.ts`](lib/render-quality.ts) |
| Blueprint X-ray | Swaps every mesh to a fresnel-rim additive shader, one colour per material. You see through the city, and each colour is a separate draw call. Press <kbd>X</kbd>. | [`engine.ts`](components/city/engine.ts) |
| Illustrated rendering | A single post-process pass draws ink edges from the colour buffer with five samples, instead of a separate ID/depth/normal pipeline. | [`illustration-pass.ts`](components/city/illustration-pass.ts) |
| Live renderer stats | `renderer.info` is reset by hand once per frame, so counts include shadow and post-processing passes, not only the last pass. | [`perf-hud.tsx`](components/city/perf-hud.tsx) |
| Terminal | A command parser in plain TypeScript (`lib/terminal.ts`, unit-tested) drives the city: it flies the camera, opens stories, lights up buildings by technology and reads live repos and commits from GitHub, with an offline fallback. | [`terminal.tsx`](components/city/terminal.tsx) |
| Build-time share image | The Open Graph image puts the project count over a capture of the city (`assets/share-city.jpg`). | [`app/og.png/route.tsx`](app/og.png/route.tsx) |

### Rendering

The engine panel reports draw calls and frame time for the current view.
The sun shadow map refreshes every 33 ms at high quality, every 100 ms at
medium and every 300 ms at low. Contact shadows follow moving characters and cars.

## Architecture

```mermaid
flowchart LR
  data["lib/data.ts<br/>resume content"] --> layout["lib/city-layout.ts<br/>buildings, routes, physics"]
  layout --> engine["components/city/engine.ts<br/>Three.js scene + render loop"]
  kit["scene-kit.ts<br/>shared materials, batching"] --> engine
  quality["lib/render-quality.ts<br/>tiers + governor"] --> engine
  engine -- "onUpdate(snapshot)" --> app["city-app.tsx<br/>React UI: HUD, dialogs, tour"]
  app -- "commands" --> engine
```

- **Engine and UI are separate.** [`engine.ts`](components/city/engine.ts) owns
  the Three.js scene and loop and exposes a small command API. React in
  [`city-app.tsx`](components/city/city-app.tsx) renders the HUD and dialogs
  from engine snapshots. The engine emits a snapshot at most
  every 180 ms, and only when something in it changed, so React does not re-render every frame.
- **Pure logic lives in `lib/`** with no Three.js imports: car physics,
  collision, camera flights, routes, weather, the tour and the quality governor.
  That is what the tests cover.
- **Procedural architecture.** Streets and stucco use [CC0 Poly Haven textures](public/textures/credits.txt). Each of the 16
  addresses has its own massing, built from primitives in
  [`landmarks.ts`](components/city/landmarks.ts) and
  [`architecture.ts`](components/city/architecture.ts).
- **Static export.** Next.js 14 `output: "export"` to GitHub Pages. No backend,
  no API keys, no tracking.

More detail: [`docs/BUILDVERSE_CITY.md`](docs/BUILDVERSE_CITY.md).

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Walk (Shift sprints, Space jumps) |
| E | Enter a nearby door |
| F | Get in or out of the car |
| ~ | Engine panel |
| X | Blueprint X-ray |
| T / N | Walk to the guide's stop / pick the next stop |
| R | Reset the car, or restart the lap during a race |
| P | Photo mode |
| / | Terminal |
| Esc | Stop the tour, close dialogs |

Touch devices get an on-screen direction pad.

### Suit hunts

Choose **Walk** and press <kbd>1</kbd> or <kbd>2</kbd>, or pick a suit under **More**. Walk through two glowing
signals and the final cache to assemble the suit. The minimap tracks the
active signal. Unlocks are saved in this browser when storage is available.

| Key | Action |
| --- | --- |
| 1 | Hunt for Kestrel or equip it again |
| 2 | Hunt for Loom or equip it again |
| V | Cancel a hunt or return to street level |
| Space / Shift in Kestrel | Rise / descend. Release both to hover |
| Space in Loom | Hold to tether to a rooftop in range. Release to coast |
| Q in Loom | Attach to a nearby building or jump off |
| WASD on a wall | W/S climb or descend and A/D move sideways |

Click the street or press **M** for mouse look. Press **Esc** or **M** to release the pointer. Drag to look around on a touchscreen. Use **E** or the Enter button at a door. The overview still supports direct selection. While suited, use the on-screen action buttons on touch
devices. Exit the suit to resume the portfolio trail or drive.

## Run locally

Requires Node 20.

```bash
npm ci
npm run dev
```

Before pushing:

```bash
npm run lint && npx tsc --noEmit && npm test && npm run build
```

Tests use `node --test` and transpile TypeScript on the fly, so they need no
browser. GitHub Actions runs them and deploys `out/` on pushes to `main`.

## Updating portfolio content

Resume-based content lives in `lib/data.ts`. The downloadable source PDF is in
`public/Anush-Gupta-Product-Resume.pdf`. The first Park+ internship date is
Jan–Feb 2024, corrected by Anush; the original PDF still prints 2023.

## Contact

Anush Gupta · [anushgupta105@gmail.com](mailto:anushgupta105@gmail.com) ·
[buildverse.anush.tech](https://buildverse.anush.tech)
