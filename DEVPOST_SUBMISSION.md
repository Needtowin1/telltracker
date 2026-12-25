# Devpost Submission Copy — TellTracker (Cloud9 × JetBrains 2026)

## Elevator Pitch
Turn VALORANT utility telemetry into Wilson-validated scouting tells, Operator bluff alerts, and a playable Spot-the-Bluff coach drill in <1ms.

## Built With (Tags)
`typescript`, `react`, `tailwindcss`, `vite`, `recharts`, `valorant`, `esports`, `grid-data`, `jetbrains`, `webstorm`, `statistics`, `svg`, `data-visualization`, `ai-guardrails`

## Category
**VALORANT / Game Changers — Tactical Scouting, Utility Placement & Operator Profiler**

## About the Project

### Inspiration
Coaches and IGLs drowning in post-match spreadsheets don't lose timeouts because they lack K/D ratios — they lose because nobody has time between maps to spot subtle **pre-execute utility tells** (e.g., an early A smoke + Mid dart that actually pivots B), recurring **Operator peek timings**, or **post-pistol-loss force-buy habits**. Most AI "coach" demos either hallucinate fake round numbers or dump opaque summaries you can't verify on a minimap.

### What It Does
**TellTracker** is a pro-esports broadcast command center with three tightly coupled tools:
1. **Tactical Scouting & Utility Tell Miner** — Scans utility casts, aim vectors, timing windows, and Operator sightlines deterministically using **conservative Wilson 95% lower confidence bounds** (preventing noisy `2/2 = 100%` tells from outranking reliable reads). Clicking any evidence round chip (`R3`, `R14`...) jumps straight into the animated 2D map replay on **Ascent**, **Haven**, or **Bind** (with dashed teleporter arcs).
2. **OpWarn & Economy Profiler** — Tracks Operator pick rate, first-kill rate, save rate, favorite hold angles (interactive mini-map preview), peek-timing histograms, and a full 24-round economy/buy-state curve — plus a **grounded coach game-plan brief** that works instantaneously with 0 LLM calls and optionally connects to Gemini, Claude, OpenAI, or Adaption Labs with automatic citation scrubbing (`sanitizeRoundCitations`).
3. **Spot the Bluff (60s Booth Mini-Game)** — Freezes a real round right before the execute completes, starts a 10-second shot clock, and challenges analysts or fans to read the tell (`A EXEC`, `B EXEC`, `FAKE / ROTATE`, `OP TRAP`) before animating the full reveal.

### How We Built It & Data Ethics
- **Frontend & Analytics:** React 19, TypeScript 7 strict mode, Tailwind CSS v4, Recharts 3, Vite 8, custom SVG tactical blueprints (`1000×1000` normalized grid).
- **GRID License Compliance:** We commit **zero** raw GRID telemetry files. Out of the box, TellTracker ships with clearly badged `SYNTHETIC GRID-SCHEMA` data across 9 series / 216 rounds, and includes a 100% client-side **Local GRID JSONL Importer** (`src/core/gridParser.ts`) compatible with `cloud9esports/stl-hackathon-2026-grid-starter`.
- **Verification:** `7/7` automated tests (`node:test`), strict `tsc --noEmit`, and a reproducible A/B benchmark (`npm run eval`) showing **26 actionable tells (8 critical)** surfaced at **0.082 ms avg latency** versus **0 tells** from a naive K/D baseline.

## Best AI-Powered Workflow Story ($1,000 JetBrains Bonus Draft)
> **Note for user before submitting:** Customize these bullets with the exact JetBrains WebStorm / AI Ultimate / Junie steps you run when opening the repo locally so every claim is 100% authentic.

1. Opened `telltracker` in **JetBrains WebStorm** with the **Sky's The Limit AI Ultimate** license.
2. Used strict **TypeScript 7** diagnostics + WebStorm inspections to catch control-flow typing issues (`src/core/seriesData.ts` outcome math) and ensure full schema compatibility across the GRID JSONL parser (`src/core/gridParser.ts`).
3. Built a fast, reproducible **verify loop** (`npm run test`, `npm run typecheck`, `npm run eval`, `npm run build`) directly in the WebStorm terminal and kept AI output strictly grounded behind a deterministic **citation-scrubbing guardrail** (`sanitizeRoundCitations`) so LLM coaching briefs can never invent fake round numbers.

## Demo Video Script (≤ 3:00 — Target ~2:15)
- **0:00–0:20 (Hook & Visual Punch):** Show the illustrated hero banner, floating navbar, white filter bar, and painted **Ascent / Haven / Bind** map cards. *"Teams don't lose maps to missing K/D ratios — they lose to unread utility tells. This is TellTracker."*
- **0:20–0:55 (Tell Miner + Map Replay + Roster Table):** Walk through the KPI cards and slanted orange/cobalt Wilson 95% bars. Click an evidence chip (`R17` / `R18`) to jump the replay. Toggle `SMK`, `RCN`, `OP`, `HEAT`. Switch to **APX / Bind** to show the dashed teleporter arcs and updated roster portraits.
- **0:55–1:25 (OpWarn & Economy):** Open **OpWarn**. Show Kael's Threat Index gauge, click a favorite hold angle, point to the peek-timing chart and 24-round economy curve, and show the **Grounded Coach Brief** with exact round citations.
- **1:25–1:55 (Spot the Bluff):** Open **Spot the Bluff**, hit **Start 5-Round Challenge**, read the frozen map before the 10-second shot clock hits zero, pick a call, and show the animated reveal.
- **1:55–2:15 (Benchmark + GRID Importer + Close):** Open **Benchmarks**, show **26 tells / 216 rounds at 0.082ms avg vs. 0 baseline**, click **Load Sample GRID Feed** to show `LIVE GRID` activate client-side, and close with MIT license + JetBrains workflow.
