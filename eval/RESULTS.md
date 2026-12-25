# TellTracker — Reproducible A/B Benchmark Results

Generated: `2026-12-24T22:38:13.918Z`  
Corpus: **9 synthetic GRID-schema series / 216 rounds** (zero redistributed raw GRID files)

## Summary: TellTracker vs. Naive K/D Baseline

| Metric | TellTracker (Deterministic Miner) | Naive K/D Summary |
| --- | ---: | ---: |
| Actionable Scouting Tells Surfaced | **26** | 0 |
| Critical Tells (Wilson 95% validated) | **8** | 0 |
| Avg Top Tell Raw Probability | **86%** | N/A |
| Avg Top Tell Wilson 95% Lower Bound | **55%** | N/A |
| Avg Operator Threat Index | **41/100** | N/A |
| Avg Series Analysis Latency | **0.082 ms** | — |

## Per-Series Breakdown

| Series | Team | Map | Tells | Critical | Top Tell | Raw % | Wilson % | Op Threat | Latency (ms) |
| --- | --- | --- | ---: | ---: | --- | ---: | ---: | ---: | ---: |
| `nova-ascent` | Team Nova | ascent | 3 | 1 | Defense Operator Locks A Heaven → A Main | 100% | 61% | 16 | 0.327 |
| `nova-haven` | Team Nova | haven | 3 | 1 | Late Round (>0:52) Favors B-Site Finish | 90% | 60% | 44 | 0.067 |
| `nova-bind` | Team Nova | bind | 4 | 2 | Late Round (>0:52) Favors B-Site Finish | 100% | 72% | 23 | 0.06 |
| `vipers-ascent` | Apex Vipers | ascent | 3 | 1 | Defense Operator Locks Mid Window → Courtyard | 90% | 60% | 64 | 0.056 |
| `vipers-haven` | Apex Vipers | haven | 3 | 0 | Late Round (>0:52) Favors B-Site Finish | 67% | 39% | 71 | 0.076 |
| `vipers-bind` | Apex Vipers | bind | 3 | 1 | Defense Operator Locks Mid Window → Courtyard | 88% | 53% | 71 | 0.06 |
| `lotus-ascent` | Iron Lotus GC | ascent | 2 | 1 | Sub-24s Utility Burst → Heavy A Hit | 90% | 60% | 2 | 0.047 |
| `lotus-haven` | Iron Lotus GC | haven | 2 | 0 | Sub-24s Utility Burst → Heavy A Hit | 73% | 43% | 57 | 0.021 |
| `lotus-bind` | Iron Lotus GC | bind | 3 | 1 | Sub-24s Utility Burst → Heavy A Hit | 80% | 49% | 23 | 0.023 |

