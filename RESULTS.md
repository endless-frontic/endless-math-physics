# Reported results — Skill Router

English | [中文](RESULTS.zh.md)

Excerpt of the December 2026 *Endless Frontier* technical report
“Parallel Context Management and On-Demand Skill Routing for Long-Horizon Agents”, for the
skill-router configuration only. All configurations run DeepSeek-V4.1-Flash at maximum reasoning
effort; DSH is the standard harness with native compaction.

| Benchmark | DSH baseline | + Skill Router | Change |
|---|---:|---:|---:|
| BrokenArxiv0926 (share of 159 points) | 49.69% | **59.71%** | +10.02 pp |
| ArxivMath 0926 (accuracy) | 45.28% | 49.05% | +3.77 pp |
| TCSExam construction (mean verifier reward) | 0.8013 | 0.8221 | +0.0208 |
| PRL-Bench (mean rubric score) | 83.40% | **87.32%** | +3.92 pp |

Weighting the four benchmarks equally, the report gives a **mean relative gain of 8.9%** over DSH.
The same excerpt reports estimated cost per task rising by **24.3%**.

## Evaluation scope

- Ours-Skill uses on-demand routing except on PRL-Bench, where it preloads a preselected
  `prl-bench-researcher` card; the PRL result is therefore not purely router-selected. Table 1 of the
  report groups this dedicated card under Physics.
- The report's Table 1 lists **42 cards** by category, including the dedicated
  `prl-bench-researcher` card. The evaluation's general library contains **41 cards** (including the
  router). This public package bundles **34 cards**; seven further cards can be installed separately
  as the optional external pack and are selected by the same router (`endless-skill-router`). The
  dedicated PRL card is not part of the public package. Public scores may therefore differ.
- These are report numbers from a fixed harness and task-specific judges/verifiers, not an official
  leaderboard.

## Reproduce / more

- [Full technical report (PDF)](https://github.com/endless-frontic/endless-plugins/blob/main/technical-report/endless-context-manager-skill-router-2026-12.pdf)
- [Full report excerpt](https://github.com/endless-frontic/endless-plugins/blob/main/reports/context-manager-and-skill-router.md)
- [Benchmark freeze provenance](https://github.com/endless-frontic/endless-plugins/blob/main/reports/standalone-20261211.md)
- [Install and enable in DSH](https://github.com/endless-frontic/endless-plugins/blob/main/reports/installing-in-dsh.md)
