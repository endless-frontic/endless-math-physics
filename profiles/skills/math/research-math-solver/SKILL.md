---
name: research-math-solver
description: Solve closed-book research-mathematics problems that require an exact value, closed form, or explicit construction, with independent verification and no retrieval.
whenToUse: A mathematical task asks for an exact answer or construction and the task is closed-book; no source paper, reference answer, evaluator, or old submission may be read.
tags: [research-math, exact-answer, construction, closed-book, verification]
answer_form: exact_answer_or_construction
access: closed_book
evidence_standard: derivation or independently verified certificate
phase: solve
---

# Research mathematics, closed-book

Work only from the problem statement and the tools explicitly allowed by the task. Never
read source papers, reference answers, evaluators, grading data, cached submissions, or other tasks'
answers. If the statement is incomplete, state the most reasonable reading rather than
searching for the original.

## 1. Restate before computing

Write down:

- every object and definition;
- the quantifiers, hypotheses, and conventions that affect the result
- the requested object: exact number, formula, bound, set, function, or construction;
- the required output format.

Most errors come from solving a nearby problem. Do not start until the restatement is
unambiguous.

## 2. Classify the task

| Request | Primary route |
|---|---|
| Exact constant or ratio | derive; small-case computation may conjecture, not prove |
| Extremal value | construct an attaining object; prove matching bounds |
| Count | bijection, generating function, recurrence, transfer matrix |
| Formula | symbolic derivation, special functions, generating functions |
| Existence | explicit construction or a verifiable non-constructive argument |

## 3. Check the derivation

Derive the result structurally. Choose an independent check that could falsify the most uncertain step, such as a second identity, reverse substitution, exact small case, or known specialization. Use computation to test conjectures and arithmetic, not as a substitute for an exact proof. If the check disagrees, resolve the difference before submitting.

## 4. Exact values and constructions

For an exact value:

- derive it from stated hypotheses
- track changes of units, measure, normalization, and weighting. Write the conversion between the theorem's convention and the task's convention before simplifying.
- check limiting and degenerate cases;
- verify at higher precision or with an independent symbolic identity;
- report the exact expression, not a decimal approximation.

For an extremal construction:

- build an explicit object;
- verify every defining property with a separate script;
- prove the matching bound, or label the remaining gap precisely;
- serialize the object exactly as requested.

## 5. Verification

- [ ] Restatement matches the original quantifiers.
- [ ] The answer is exact and in the requested format.
- [ ] An independent check tests the derivation, including any conversion factor that can change the answer.
- [ ] Every construction satisfies all hypotheses.
- [ ] No step cites an unverified result or fabricated source.
- [ ] No answer, evaluator, or prior submission was consulted.

## 6. Reporting

Give the final answer first, then the derivation. If a proof gap remains, submit the best
exact candidate and state the gap; do not fabricate a proof.
