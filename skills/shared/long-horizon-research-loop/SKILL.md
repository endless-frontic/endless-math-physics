---
name: long-horizon-research-loop
description: Run a multi-hour research task as a checkpointed loop with a plan, an external progress tree, periodic review, and explicit stop conditions.
whenToUse: The task is expected to take hours, requires many derivations or experiments, or has a large budget where context and strategy, not raw ability, are the bottleneck.
tags: [long-horizon, planning, checkpoints, context-management, research-loop]
benchmarks: []
answer_form: research_report
access: either
evidence_standard: checkpointed artifacts and a final synthesis
phase: orchestrate
---

# Long-horizon research loop

Long tasks fail by drifting, looping, or running out of context with nothing written down.
Externalize the state; do not keep it in the conversation.

## 1. Plan before acting

Write a plan file with:

- the objective and the success test;
- 3-8 subtasks, each with a deliverable and a time budget;
- dependencies (which subtask blocks which);
- the first experiment/derivation for each;
- the stop conditions (deadline, budget, diminishing returns).

Keep the plan short enough to re-read every hour.

## 2. External progress tree

Maintain a tree of attempts, not a linear transcript:

```markdown
## Node 3: bound for c_p
status: open
attempts:
- A: direct optimization -> ratio 1.0089 (promising)
- B: asymptotic expansion -> wrong constant (rejected)
next: tighten A's lower bound with 1024 intervals
```

Each node records: hypothesis, method, result, confidence, artifacts. This is the
context you reload after a compaction or a long detour.

## 3. Work in bounded iterations

One iteration = one hypothesis + one experiment/derivation + one recorded result.
Stop an iteration when:

- the result is decisive (accept/reject);
- the method's error is understood;
- two consecutive attempts produce no new information.

Do not run the same method with cosmetic changes. Change the representation, the
precision, or the object.

## 4. Checkpoint artifacts

After every meaningful result, write:

- the result (equation, number, construction) to a file;
- the command/script that produced it;
- the confidence and the open questions;
- the next action.

A checkpoint must be sufficient to resume without the conversation.

## 5. Periodic review

Every few iterations, ask:

- Is the current route still the best? What is the evidence?
- Which assumption is most likely wrong?
- Is there a cheaper test that could falsify the whole approach?
- Am I optimizing a proxy instead of the graded objective?
- What would a skeptical reviewer attack first?

If the route is failing, switch deliberately and record why; do not drift.

## 6. Context management

- Reload only the current node plus its parent summary, not the whole history.
- Keep a short "state of knowledge" file: established facts, open questions, rejected
  routes.
- Summarize long outputs to a few lines and keep the artifact path.
- Never let a single tool output dominate the context; spill to a file.

## 7. Stop conditions

Stop when:

- the success test is met and verified;
- the budget is exhausted;
- further iterations have negative expected value;
- a fundamental blocker is proven (not merely suspected).

On stop, write the final synthesis: what was established, what was not, the evidence, and
the best-supported answer. A partial result with a clear boundary is valid; a fabricated
completion is not.

## 8. Anti-loop rules

- If you have tried the same fix twice, change the method.
- If a computation is too slow, reduce the problem size or change the algorithm; do not
  wait indefinitely.
- If a proof step resists three approaches, treat it as the likely false locus and search
  for a counterexample.
- If the task is a construction, keep the best feasible object and improve monotonically;
  do not restart from scratch.

## 9. Checklist

- [ ] Plan file with budgets and stop conditions.
- [ ] Progress tree with attempts and artifacts.
- [ ] Checkpoint after every meaningful result.
- [ ] Periodic route review.
- [ ] Context reload uses summaries, not full history.
- [ ] Final synthesis distinguishes established from open.
