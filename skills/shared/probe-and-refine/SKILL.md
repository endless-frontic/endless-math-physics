---
name: probe-and-refine
description: Improve a candidate object or design against a trusted validator using a cheap surrogate, controlled one-variable probes, and exact final verification.
whenToUse: A construction or design has an expensive authoritative validator and a cheaper approximate objective, and you need to improve it without overfitting the surrogate.
tags: [optimization, surrogate, validation, search, engineering]
answer_form: verified_artifact
access: either
evidence_standard: authoritative validator passes and the metric improves with a margin
phase: optimize
---

# Probe and refine

Use a cheap surrogate to search, but never let it replace the authoritative validator.

## 1. Define two scores

- **Surrogate**: fast ranking signal (constraint violations, slack, approximate metric).
- **Authoritative**: the real validator or exact objective.

Validate a trivial reference candidate with the authoritative checker before trusting the
surrogate. If they disagree, the surrogate is wrong.

## 2. Probe in small batches

- Change one search parameter at a time.
- Compare candidates on the same seed or a fixed seed set.
- Track surrogate score, feasibility, search cost, and authoritative score separately.
- Reprobe promising candidates at higher resolution before committing.
- Freeze the best complete artifact after each improvement.

## 3. Discrete, continuous, mixed

- **Discrete**: use violated constraints or normalized slack as the fast signal; validate
  exactly at the end.
- **Continuous**: optimize a smooth approximation, then recompute the true objective on
  the final object; never report the smoothed value.
- **Mixed**: search with a relaxation, repair to exact feasibility, then re-score.

## 4. Promotion rules

Promote only when:

1. the object is feasible under the exact constraints;
2. the authoritative score beats the incumbent;
3. the improvement exceeds the validator's tolerance;
4. the serialized artifact round-trips.

Otherwise keep the incumbent.

## 5. Final check

- Rebuild the object from the serialized answer in a clean process.
- Check every constraint with a separate script.
- Recompute the metric and compare with the baseline.
- Run the authoritative validator one final time.
- Record the score, parameters, seed, and artifact path.

## 6. Traps

- Optimizing a proxy that does not match the validator.
- Comparing candidates on different seeds or budgets.
- Reporting a smoothed objective as the true metric.
- Accepting a near-feasible object without exact repair.
- Losing the incumbent when a probe fails.
- Changing several parameters at once and losing attribution.
