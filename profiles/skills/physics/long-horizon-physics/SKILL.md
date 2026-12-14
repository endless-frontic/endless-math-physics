---
name: long-horizon-physics
description: Execute a multi-hour physics research task with analytic derivations, numerical validation, figures, and a reproducible evidence package.
whenToUse: A physics task has several coupled subtasks, requires both derivation and computation, or needs a defensible long-form research answer with artifacts.
tags: [physics, research, long-horizon, derivation, numerics, reproducibility]
answer_form: research_report_with_artifacts
access: either
evidence_standard: derivation ledger, convergence evidence, and runnable artifacts
phase: solve
---

# Long-horizon physics research

Treat the task as a small research project: fix conventions, derive, compute, verify, and
package. Do not optimize for a grader's checklist; make the physics and the evidence
correct and reproducible.

## 1. Contract and conventions

Extract:

- the physical system, Hamiltonian/action/master equation, and every symbol's meaning;
- requested derivations, numbers, figures, tables, and code files;
- units, metric signature, Fourier convention, spin normalization, and fixed parameters;
- allowed approximations and their validity regimes.

Write the contract at the top of the work log. If the statement is ambiguous, state the
reading you use.

## 2. Derivation ledger

For each analytic step record:

- the claim;
- the starting equation;
- the approximation or theorem used, with hypotheses;
- the result and its dimensions/limits;
- a check: symmetry, sum rule, known limit, or independent derivation.

Do not let a failed step silently change the model. If a gap remains, label it.

## 3. Numerical work

1. Implement independently of the analytic derivation where possible.
2. Validate against an analytic or exactly solvable limit before scaling.
3. Check convergence in system size, cutoff, time step, bond dimension, samples, and
   tolerance; report the evidence.
4. Use exact diagonalization/sparse methods for small systems, tensor networks for
   moderate entanglement, and Monte Carlo with a sign-problem check for large systems.
5. Save the code and the parameters that produced each figure.

## 4. Figures and artifacts

Every figure needs labeled axes, units, legend, parameter values, and a caption stating
what is computed. Save the generating script next to the figure. A result that cannot be
regenerated from the artifact is not complete.

## 5. Verification

- [ ] Conventions and parameters stated.
- [ ] Each derivation step has a justification or is labeled as a gap.
- [ ] Numerical results reproduce an analytic limit.
- [ ] Convergence evidence reported.
- [ ] Figures and code exist and are runnable.
- [ ] Conclusions match the computed numbers, not the expected narrative.

## 6. Final report

1. Setup and conventions.
2. Methods for each subtask.
3. Results with equations, numbers, and figures.
4. Verification and limitations.
5. Reproduction commands and artifact paths.
