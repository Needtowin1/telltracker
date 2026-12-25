# TellTracker — VALORANT Tactical Scouting, Utility Tell Miner & OpWarn Lab

> Built for **Cloud9 × JetBrains: Sky's The Limit Hackathon 2026** (Category 1: VALORANT / Game Changers — *Tactical Scouting, Utility Placement & Operator Profiler*).

TellTracker turns raw match telemetry into **statistically validated, round-cited scouting tells** before the halftime timeout ends — presented in a high-contrast esports broadcast interface featuring custom illustrated arena/map banners, stylized agent portraits, alternating ice-white stat cards over cobalt blue, and slanted progress bars.

1. **Deterministic Utility Tell Miner (`src/core/engine.ts`)** — Detects fake-exec pivots, sub-24s burst tendencies, Operator angle locks, late-round lurk bias, and post-pistol-loss force buys using **conservative Wilson 95% lower confidence bounds** so tiny samples (`2/2 = 100%`) never outrank strong patterns.
2. **Illustrated 2D Broadcast Map & Replay (`src/components/TacticalMap.tsx`)** — Animated round replay across **Ascent**, **Haven** (3-site), and **Bind** (dashed teleporter arcs) with painted map banners, toggleable layers (`SMK`, `RCN`, `OP`, `HEAT`, `PATH`), phase scrubber, hover tooltips, and click-to-jump evidence rounds (`R3`, `R14`...).
3. **Roster Rates Table & Profile Cards (`src/components/TellCard.tsx`, `src/components/RoleBadge.tsx`)** — High-contrast detached profile cards with circular stylized portraits framed in signature accent rings, monochrome role icons, and dual slanted **Orange** (Raw/Impact) and **Cobalt** (Wilson 95%/Win) bars.
4. **OpWarn & Economy Profiler (`src/components/OpWarnPanel.tsx`)** — Operator Threat Index gauge with full-color holder portrait, favorite hold-angle mini-map preview, peek-timing bar chart, full 24-round economy/buy-state curve, and a **guardrailed coach game-plan brief** (zero-LLM instant mode + optional BYO-key AI mode that strips hallucinated round references).
5. **Spot the Bluff (`src/components/SpotTheBluff.tsx`)** — A 60-second booth mini-game that freezes a real round right as early utility lands, starts a 10-second shot clock (`A EXEC`, `B EXEC`, `FAKE / ROTATE`, `OP TRAP`), and animates the reveal with Scout IQ scoring.
6. **Reproducible A/B Benchmark & Local GRID Importer (`src/components/BenchmarkAndData.tsx`)** — Series leaderboard table across 9 series / 216 rounds + drag-and-drop browser-side `.jsonl` importer compatible with [`cloud9esports/stl-hackathon-2026-grid-starter`](https://github.com/cloud9esports/stl-hackathon-2026-grid-starter).

## Competitive Integrity & Architecture FAQ
- **Is this allowed in VCT / tournaments?** **Yes, strictly as pre-match & post-match prep.** Riot bans live mid-round external coaching apps on stage — TellTracker has **zero live game hooks or stage comms**. Coaches generate and export printable Markdown Huddle Packs (`Export Huddle Brief`) before matches.
- **Does it require gameplay video footage?** No — it consumes structured **GRID event telemetry JSONL** directly (not VOD scrubbing).
- **How long does adding a new map take?** Minutes. Every map is a single normalized `1000×1000` `MapBlueprint` config entry in `src/core/maps.ts` — the SVG renderer, heat layer, replay animation, and OpWarn preview work automatically for any new map.
- **Is there a real backend or is it hardcoded?** Both a **Vercel Serverless API (`api/analyze.ts`: `GET/POST /api/analyze`)** and the browser engine execute the exact same deterministic Wilson-95% miner dynamically on raw round/ability arrays (`216` rounds, zero hardcoded tells).

## Data Ethics & GRID License Compliance

Raw GRID telemetry files are strictly **not** redistributed or committed in this repository.
- Out of the box, TellTracker ships with clearly badged **`SYNTHETIC GRID-SCHEMA`** telemetry (9 deterministic 24-round series = 216 rounds across Team Nova, Apex Vipers, and Iron Lotus GC on Ascent, Haven, and Bind).
- Coached teams and judges can drop local GRID `.jsonl` exports into **Data & Benchmark → Local GRID JSONL Importer** (`src/core/gridParser.ts`). Parsing happens 100% client-side in browser memory.

## Reproducible Benchmark Results (`npm run eval`)

Across **9 synthetic GRID-schema series (216 rounds)** vs. a naive K/D summary baseline:

| Metric | TellTracker (Deterministic Miner) | Naive K/D Baseline |
| --- | ---: | ---: |
| Actionable Scouting Tells Surfaced | **26** | 0 |
| Critical Tells (Wilson 95% validated) | **8** | 0 |
| Avg Top Tell Raw Probability | **86%** | N/A |
| Avg Top Tell Wilson 95% Lower Bound | **55%** | N/A |
| Avg Operator Threat Index | **41/100** | N/A |
| Avg Series Analysis Latency | **0.082 ms** | — |

Full per-series output lives in [`eval/RESULTS.md`](eval/RESULTS.md) and [`eval/results.json`](eval/results.json).

## JetBrains Tools & Workflow

- Developed and validated with **TypeScript 7 strict mode**, **React 19**, **Vite 8**, **Tailwind CSS v4**, and **Recharts 3**.
- Designed for **JetBrains WebStorm + AI Ultimate (Junie / Air)** workflows: open the folder directly in WebStorm to run typechecks, the Node test runner (`npm run test`), and reproducible evals (`npm run eval`).

## Local Development

```bash
npm install
npm run test       # 7/7 unit tests (Wilson CI, fake/Op/tempo tells, citation guardrail, JSONL parser)
npm run typecheck  # tsc --noEmit
npm run eval       # regenerates eval/RESULTS.md and eval/results.json
npm run build      # production bundle
npm run dev        # http://localhost:5174
```

## Optional AI Coach Brief (BYO Key)

TellTracker runs **100% deterministically with zero API key**. Optionally click **AI Key** in the top bar to supply a session-only (`sessionStorage`) key for:
- **Adaption Labs** (`api.prod.adaptionlabs.ai`)
- **Google Gemini** (`gemini-2.0-flash`)
- **OpenAI** (`gpt-4o-mini`)
- **Anthropic Claude** (`claude-3-5-haiku-latest`)

A deterministic guardrail (`sanitizeRoundCitations` in `src/core/aiBrief.ts`) validates every `R<n>` round citation in the model response and strips hallucinated references before displaying the brief.

## License

[MIT](LICENSE)
