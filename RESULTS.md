# Reported results — Skill Router

English | [中文](RESULTS.zh.md)

Excerpt of the December 2026 *Endless Frontier* technical report
“Runtime Parallel Context Managing and Skill Routing for Long-Horizon Agents”, for the skill-router
configuration only. All configurations run DeepSeek-V4.1-Flash at maximum reasoning effort; DSH is
the standard harness with native compaction.

| Benchmark | DSH baseline | + Skill Router | Change |
|---|---:|---:|---:|
| BrokenArxiv0926 (share of 159 points) | 49.69% | **59.71%** | +10.02 pp |
| ArxivMath 0926 (accuracy) | 45.28% | 49.05% | +3.77 pp |
| TCSExam construction (mean verifier reward) | 0.8013 | 0.8221 | +0.0208 |
| PRL-Bench (mean rubric score) | 83.40% | **87.32%** | +3.92 pp |

Weighting the four benchmarks equally, the report gives a **mean relative gain of 8.9%** over DSH.
The same excerpt reports estimated cost per task rising by **24.3%**.

## Evaluation scope

- The report routes on both MathArena benchmarks and TCSExam and loads a preselected
  `prl-bench-researcher` card on PRL-Bench, so the PRL result is not purely router-selected.
- The evaluation library contains **41 cards** (including the router). This public package bundles
  **34 cards**; seven further cards can be installed separately as the optional external pack and
  are selected by the same router (`endless-skill-router`). Public scores may therefore differ.
- These are report numbers from a fixed harness and task-specific judges/verifiers, not an official
  leaderboard.

## Reproduce / more

- [Full report excerpt](https://github.com/libertywing/endless-plugins/blob/main/reports/context-manager-and-skill-router.md)
- [Benchmark freeze provenance](https://github.com/libertywing/endless-plugins/blob/main/reports/standalone-20261211.md)
- [Install and enable in DSH](https://github.com/libertywing/endless-plugins/blob/main/reports/installing-in-dsh.md)
