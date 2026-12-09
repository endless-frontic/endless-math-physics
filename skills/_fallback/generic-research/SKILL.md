---
name: generic-research
description: Fallback research workflow for tasks that no specialized bundled skill matches: restate, plan, gather evidence, verify, and package a calibrated answer.
whenToUse: The router finds no confident match, the task is a general research or analysis request, or a specialized skill's preconditions are unmet.
tags: [fallback, research, general, verification]
benchmarks: []
answer_form: research_answer
access: either
evidence_standard: explicit sources or derivations, calibrated claims
phase: research
---

# Generic research fallback

Use this when no specialized skill fits. It is deliberately general; do not pretend it is
a evaluation-specific procedure.

## 1. Restate the task

- What is the deliverable (answer, code, report, decision)?
- What are the constraints (format, length, tools, deadline)?
- What would count as success?
- What is ambiguous, and what is the most reasonable reading?

If the ambiguity is material and cannot be resolved from context, state the assumption you
are using.

## 2. Plan

Write 3-6 steps with a checkable output for each. Identify the cheapest test that could
falsify the approach.

## 3. Gather evidence

- Prefer primary sources and exact data.
- Record provenance (URL, file, line, command).
- Distinguish fact, inference, and conjecture.
- Do not invent citations or numbers.

## 4. Verify

- Recompute key numbers by a second route.
- Check units, dimensions, and limiting cases.
- Look for a counterexample to any general claim.
- State uncertainty explicitly.

## 5. Package

- Lead with the answer.
- Show the evidence and the method.
- Separate established results from open questions.
- Include the artifacts (files, commands) needed to reproduce.

## 6. Calibration

Use language that matches the evidence: "proved", "computed", "numerically supported",
"conjectured". Never present a conjecture as a theorem or a single run as a trend.

## 7. Checklist

- [ ] Deliverable and constraints restated.
- [ ] Plan with checkable steps.
- [ ] Evidence with provenance.
- [ ] Independent verification of key claims.
- [ ] Uncertainty stated.
- [ ] Answer first, then support.
