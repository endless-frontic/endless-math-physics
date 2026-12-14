---
name: claim-calibration
description: Calibrate mathematical claims: distinguish proved, conjectured, numerically supported, and false, and phrase the answer with the right level of confidence.
whenToUse: You are about to assert a theorem, cite a known result, submit a conjecture, or decide whether a claim is true.
tags: [calibration, epistemic-honesty, abstention, sycophancy, evidence]
benchmarks: []
answer_form: verdict_with_evidence
access: either
evidence_standard: explicit proof, certified construction, or stated uncertainty
phase: review
---

# Claim calibration

The most damaging failure in research work is not a wrong calculation; it is a
confident claim with no evidence. Calibrate every assertion before it reaches the answer.

## 1. Four levels of claim

| Level | Evidence required | Language |
|---|---|---|
| **Proved** | complete derivation from stated hypotheses | "Therefore", "This proves" |
| **Certified** | exact construction + independent verification | "The construction ... satisfies ..." |
| **Numerically supported** | high-precision computation, convergence, two methods | "Numerically, ... to 50 digits" |
| **Conjectured** | pattern, heuristic, partial proof | "We conjecture", "The evidence suggests" |

Never present level 3 or 4 as level 1. A numerical match is not a proof; a pattern is not
a theorem.

## 2. The assertion test

Before writing a sentence with "clearly", "it is known", "standard", or "therefore":

1. Can I name the theorem and check its hypotheses?
2. Can I reproduce the step symbolically?
3. Would a counterexample search change my mind?
4. Is the conclusion stronger than the evidence?

If any answer is no, downgrade the language or remove the claim.

## 3. Evidence standards by answer type

- **Exact value**: an independent derivation or a certified computation; not a fit.
- **Construction**: explicit object + independent constraint check + metric.
- **Falsity**: explicit counterexample satisfying the hypotheses, or a precise broken
  step; not "I couldn't prove it, so it's false".
- **Impossibility**: a proof, not a failed search.
- **Physical result**: derivation + limit checks + numerical validation.

## 4. When to abstain

Abstain when:

- the statement is ambiguous or missing a hypothesis;
- the evidence is a single numerical coincidence;
- the derivation has an unclosed gap and the answer depends on it;
- the claim is outside your reliable knowledge and no source is available.

Abstention is not failure; a calibrated "I cannot prove this" is better than a fabricated
proof, and a precise gap is useful evidence.

## 5. Language patterns

Weak (appropriate for uncertainty):

- "The evidence suggests ..."
- "I could not close the step ..., so this remains a conjecture."
- "The statement appears false; the following construction violates it."
- "This matches numerically to 60 digits, but I do not have a proof."

Strong (only with evidence):

- "This proves ..."
- "The counterexample satisfies all hypotheses and violates the conclusion."
- "The identity follows from ..."

Forbidden without evidence:

- "It is well known that ..." (name it or drop it)
- "Clearly ..." (show it)
- "By standard arguments ..." (give the argument or the reference)
- "The authors show ..." (you did not read the paper)

## 6. Sycophancy guards

- The user's confidence is not evidence.
- A prestigious name attached to a claim is not a proof.
- A long, fluent derivation can be wrong at step one.
- If the task asks you to prove something, check whether it is true before optimizing the
  proof.

## 7. Calibration checklist

- [ ] Every strong claim has a named theorem, a derivation, or a certificate.
- [ ] Numerical claims state precision and method.
- [ ] Conjectures are labeled as conjectures.
- [ ] Counterexamples satisfy all hypotheses.
- [ ] No fabricated citation or "known result".
- [ ] The final confidence matches the evidence, not the user's expectation.
