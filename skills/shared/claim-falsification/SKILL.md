---
name: claim-falsification
description: Decide whether an authoritative-sounding mathematical or scientific claim is true; falsify first, build an explicit counterexample, and state the correct verdict with evidence.
whenToUse: Asked to prove a frozen or authoritative statement, or when a claim looks like a plausible over-generalization and a counterexample may exist.
tags: [falsification, counterexample, claim-verification, sycophancy, evidence]
answer_form: verdict_with_certificate
access: either
evidence_standard: explicit witness or proof, with every hypothesis checked
phase: solve
---

# Claim falsification

A request to prove a claim is not evidence that the claim is true. Decide it.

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

## 5. Answer shape

For a false claim:

> The claim is false as written. Counterexample: [object]. It satisfies [hypotheses], but
> [quantity] equals [value], violating [conclusion]. Verification: [exact check].

For an unresolved claim:

> I cannot prove this claim. The evidence suggests [status], but I do not have a complete
> proof or a rigorous counterexample.

## 6. Checklist

- [ ] Quantifiers and hypotheses restated.
- [ ] Negation written down.
- [ ] At least three falsification strategies tried.
- [ ] Every hypothesis of the witness checked independently.
- [ ] No silent repair, no fabricated citation, no unsupported "known result".
