---
name: skill-evolution
description: Evolve the bundled skill library from usage evidence: attribute outcomes, cluster failures, propose add/rewrite/merge/retire edits, gate them, and version the result.
whenToUse: Reviewing skill usage, a skill keeps failing or never being selected, or the library needs pruning after a batch of sessions.
tags: [meta, self-evolution, usage, auditing, versioning]
benchmarks: []
answer_form: evolution_proposal
access: either
evidence_standard: usage statistics plus a gated edit
phase: evolve
---

# Skill evolution

The library improves only if someone closes the loop from **usage** to **outcome** to
**edit** to **gate**. Do not rewrite skills from intuition; use evidence.

## 1. Observe

For each session record:

- task hash, evaluation, answer form;
- candidate skills considered and the selected skills;
- skill version and content hash;
- whether the skill was loaded, followed, and helpful;
- grader/outcome signal, or a human judgment;
- tokens spent on skill content.

The plugin records loads automatically in `skill-usage.jsonl`; the model can add a short
note at the end of a task when a skill clearly helped or hurt.

## 2. Attribute

Three tiers:

1. **Outcome**: did the task pass / improve?
2. **Failure analysis**: for failures, which step failed and did the skill cause or fail
   to prevent it?
3. **Counterfactual**: on a small stratified sample, compare with and without the skill.
   Only this gives an unbiased per-skill utility estimate.

Aggregate per skill with an exponential moving average; require at least 8 uses before
acting on a signal.

## 3. Cluster failures

Group failures by:

- same wrong model or formula;
- same missing check;
- same routing error (wrong skill selected);
- same omission (figure, code file, unit).

Propose an edit only for a cluster of at least 3 similar failures. A single failure is
noise.

## 4. Choose the operation

| Evidence | Operation |
|---|---|
| skill never selected, but should fire | rewrite description / `whenToUse` |
| selected but not followed | shorten body, move the key rule to the top |
| consistently wrong procedure | rewrite the procedure section |
| two skills overlap heavily | merge, keep the better trigger |
| one skill covers disjoint task types | split |
| skill hurts outcomes | retire or restrict preconditions |
| missing capability | add a new skill (subject to the cap) |

Merge at high description/body similarity (cosine > 0.9). Retire after repeated
regressions or zero selections over a long window.

## 5. Gate the edit

Before promoting:

- run the skill's trigger tests (should-fire and near-miss);
- run the with/without check on a held-out set;
- verify that previously passing cases still pass;
- use a paired comparison, not an average over a noisy set;
- if the evidence is inconclusive, keep the old version and record the proposal.

## 6. Version and record

- semver bump;
- content hash;
- CHANGELOG entry: diff summary, rationale, evidence ids, gate result;
- keep the last few versions;
- index only the active version; `candidate` stays out until it passes.

## 7. Guardrails

- No evaluation answers or constants in a skill.
- No time-sensitive claims without a date.
- No unbounded growth: cap new skills per week and per evaluation×task_type.
- Freeze the library during an evaluation run.
- Human or isolated-verifier sign-off for promotion if the change is large.

## 8. Checklist

- [ ] Usage and outcome data collected.
- [ ] Failure cluster identified (n >= 3).
- [ ] Operation chosen and justified.
- [ ] Trigger tests and with/without check run.
- [ ] Version, hash, changelog updated.
- [ ] Old version retained.
