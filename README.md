# Room 404 — AI Escape Rooms (demo MVP)

Next.js 14 (App Router) · React 18 · TypeScript · Tailwind CSS · HTML5 Canvas 2D.
Backend logic (upload, AI generation, lobby) is simulated for the pitch video.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
```

## Demo flow

1. `/` — Teacher dashboard. Click **Upload Lesson Presentation (PDF)** → fake upload → ~6s "AI" generation → lobby code → auto-redirect.
2. `/select` — Choose a leader (click **Miss Aidana**, then **Enter Room 404**; double-click also works).
3. `/play?leader=aidana` — WASD / arrows to move, **E** at a terminal, **1–4** (or click) to answer. 3 rooms → victory screen.

## Architecture

```
app/
  page.tsx              Teacher dashboard route
  select/page.tsx       Character select route
  play/page.tsx         Game route (reads ?leader=)
components/
  dashboard/            Sidebar, upload card, AI generation overlay
  select/               Character grid + sticky CTA
  game/                 GameCanvas (engine mount), TerminalModal, VictoryScreen, PlayScreen (HUD/state)
  ui/                   Logo, icons, ChibiCanvas (reusable animated portrait)
lib/
  characters.ts         6 characters as data (colors, hair style, outfit, accessories)
  chibi.ts              ONE parametric vector renderer that draws any character config
  lesson.ts             "AI output" fixture: lesson meta + 3 idiom questions
  game/world.ts         World layout, colliders, props
  game/scene.ts         Environment renderer (floors, walls, terminals, doors, props)
  game/engine.ts        Game loop, input, collision, breadcrumb "train", camera, particles
```

- **React owns UI state** (which terminal is open, score, timer, victory). **The engine owns the world**
  and reports events through callbacks (`onNearTerminal`, `onInteract`, `onEnterRoom`). React calls
  `engine.solve(i)` / `engine.setPaused()` back.
- **Train mechanic:** the leader drops a breadcrumb every 3px; follower *k* eases toward breadcrumb `k × 19`.
- **Art:** everything is `arc`, `ellipse`, `roundRect`, `bezierCurveTo` and gradients — no pixel sprites.
  Rendering is in a fixed 1280×720 logical space, scaled to any screen and DPR-aware (crisp on Retina).

## Recording tips

- Record in a 16:9 browser window (e.g. 1920×1080) and hide the bookmarks bar.
- The upload click never opens a file dialog, so the recording stays clean.
- Holding **D** walks the squad through doorways automatically (corner assist).
