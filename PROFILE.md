# Skill profile semantics: implemented behavior and roadmap

English | [中文](PROFILE.zh.md)

This file describes exactly what the profile store does in version 0.4.0, and
what it does not do yet. It deliberately does not claim evaluator-grade metrics
that the code does not implement.

## Implemented (v0.4.0)

The store is `$DSH_HOME/storages/endless-math-physics/skill-profiles.json`
(`lib/skill-profile.js`). It keeps one row per skill:

| Field | Meaning |
|---|---|
| `name`, `category`, `benchmarks` | Identity refreshed from the current SKILL.md on every read. |
| `triggered` | Number of `skill` tool loads recorded for this skill. This is a **load count**, not a task count. |
| `succeeded` | Number of explicit `outcome success` recordings for this skill. |
| `failed` | Number of explicit `outcome failure` recordings for this skill. |
| `lastTriggered` | Timestamp of the most recent recorded load, or `null`. |
| `lastOutcome` | `{ ok, at }` for the most recent explicit outcome, or `null`. |
| `sessions` | Up to 50 recent session ids that loaded the skill. |
| `notes` | Reserved; not written by the current code. |

Write paths:

1. **Trigger**: the plugin listens to `tools/result`. A successful or failed
   `skill` tool call with a string `name` argument records one trigger and one
   `kind: "load"` usage record. A load that fails still counts as a trigger
   (`triggered` increments; the usage record carries `ok: false` and shows up as
   an `errors` count in `/endless-skill usage`).
2. **Outcome**: `/endless-skill outcome success|failure [skill ...]` records one
   outcome per named skill. With no names, it applies to every skill loaded in
   the current session (from the usage log). Nothing infers an outcome
   automatically.

Seed rule: when the profile file does not exist yet, the first read seeds
`triggered`, `lastTriggered`, and `sessions` from the existing usage log. After
that, the profile store is authoritative and the usage log is not re-merged.

Skills from a configured external pack participate in the same store: their
cards are read-only third-party content, but loads, profiles, and explicit
outcomes are recorded exactly like bundled skills (category `external`).

## Limits that matter for interpretation

- **Session-level, not run-level.** Whether the model actually followed a loaded
  skill, and whether the task was correct, is not observable from the harness, so
  the profile cannot infer either. `succeeded`/`failed` mean "a human or the
  model recorded this verdict", nothing stronger.
- **Loads are not attempts.** Loading the same skill three times in one session
  increments `triggered` three times.
- **No evaluator integration.** There is no graded-answer join, no benchmark
  split, and no causal baseline.
- **No canonical success rate.** `succeeded / (succeeded + failed)` is a usable
  exploratory ratio, but it is not a task success rate; do not report it as one.

## Roadmap (not implemented in v0.4.0)

These were specified for the experimental bundle but are **not** in this code
and must not be documented as behavior:

- attempt-level counters: `attempts / correct / wrong / missing` per
  `(sessionId, skill)` pair, with `missing` kept distinct from `wrong`;
- support-skill assist counters and fractional credit;
- per-benchmark counters (`byBenchmark`) and the `lift` comparison between loaded
  and not-loaded runs;
- Wilson confidence intervals, minimum-sample gates, and evaluator join;
- recording whether an outcome came from an evaluator versus a manual report.

Adding these requires an evaluator contract and a join step; until then the
profile remains a usage/decision log for the evolution loop, not a scoring
system.

## Using the profile

```
/endless-skill profiles                  # table of all skills
/endless-skill profiles research-math-solver
/endless-skill outcome success research-math-solver
/endless-skill outcome failure construction-and-search
```

`/endless-skill evolve` uses the usage log plus a static library audit to write
a proposal under `$DSH_HOME/storages/endless-math-physics/proposals/`. A proposal
is evidence only; it never edits a skill. Any real skill edit is a normal
repository change reviewed by a human.
