---
name: rsi-skill-router
description: Select a reusable method when it helps produce the requested answer or artifact.
whenToUse: Injected at the start of a root session. Reconsider the choice if the requested deliverable changes.
tags: [router, skill-selection, self-organizing, rsi]
benchmarks: []
answer_form: routing_decision
access: either
evidence_standard: explicit match between task contract and skill triggers
phase: route
---

# Choosing a skill

Identify the required result and how to submit it. A file or wrapper function that returns a mathematical result keeps the same method. Follow explicitly requested, permitted skills and loaded `<skill_content>` instructions.

- **Prove, disprove, or assess a claim.** Use the proof checks below. The outcome depends on the evidence. If invoking a known theorem, state it precisely and check its hypotheses and direction. If the cited result is the disputed step itself, identify what independently establishes it.
- **Formal proof or construction.** Use `lean-proof` for a real gap. For isolated conjecture and negation slots, complete exactly one and preserve the unused placeholder. Follow the task's rules for construction claims. Put the proof in the submitted source, build, and audit its axioms. If blocked, try smaller lemmas or a different decomposition.
- **Exact value or formula.** Consider `research-math-solver` for a derivation, `extremal-construction` for matching bounds, or `closed-form-discovery` for a symbolic expression to identify. Use `high-precision-numerics` for a requested numerical value.
- **Explicit object.** Consider `construction-and-search` when a search method would help. Check the returned object against the defining conditions and compare any stated objective.
- **Solver program.** Implement the specified interface and test it on public or self-derived examples when the task asks for an algorithm over inputs.
- **Physics.** Consider `long-horizon-physics` for a coupled derivation and computation. Choose specialist guidance only for a missing physical or numerical method.

For a construction or optimization task, first produce a feasible candidate and check each constraint directly. Keep that checked candidate available while trying improvements. Replace it only after verifying feasibility and recomputing the objective from the replacement. If the task requires a file, keep the best checked candidate in the requested file.

For an exact value, distinguish an attainable value from a bound. Work from the definitions on one independent example to check the proposed expression. Identify the argument that extends the result to the requested domain. Preserve established intermediate results if that last step is unresolved.

Work directly when the next step is clear. Otherwise load one entry with `skill`, using the catalog or names below. Search with `rsi_skill_search` when metadata would help. Add up to two supports only for distinct unresolved steps.

Before finishing, re-read the task's acceptance check and the submitted artifact. If the required proof still depends on a placeholder or the build fails, continue in the same run. A long trace that ends without the deliverable is unfinished.

Use methods supported by the tools and time available. For closed-book work, use the problem and explicitly permitted tools or materials. External retrieval requires permission. Cite any sources used. Use only checkers exposed for the solver's use. Answer keys, evaluator internals, grading rubrics and prior submissions are out of bounds. The user's output format and file requirements govern the submission. Keep routing out of the answer unless requested.

## Proof checks

Use this reference when establishing a mathematical claim. For other deliverables follow the applicable route above.

## 1. Restate and negate

Write the claim with explicit quantifiers and hypotheses:

- universal: one counterexample suffices;
- existential: a construction is needed;
- conditional: find the antecedent true and the consequent false;
- numerical bound: find a value that crosses it.

Write the negation. That is the search target.

## 2. Falsify before proving

Try, in order:

1. Small, boundary, and degenerate cases.
2. Extremal or adversarial constructions that make the claim tight.
3. Numerical or symbolic search for a violation.
4. A known result that contradicts the claim under its exact hypotheses — never rely on
   a name alone.
5. Ill-posedness: vacuity, ambiguity, or a missing hypothesis.

## 3. Certify a counterexample

A counterexample must be independently checkable:

- state the object explicitly;
- verify every hypothesis;
- compute the quantity that violates the conclusion;
- give the margin;
- include a short exact or interval-arithmetic certificate for large objects.

A floating-point near-miss is not a counterexample.

## 4. If you cannot falsify it

Attempt a proof with an assumption ledger. If a gap remains:

- say explicitly that you cannot prove the statement;
- identify the failing step;
- do not fill the gap with a fabricated citation, a vague "standard result", or a
  silently strengthened hypothesis.

Bundled candidates by category

<!-- RSI_LIBRARY_INDEX -->
