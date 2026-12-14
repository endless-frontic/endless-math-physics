---
name: physics-derivation-ledger
description: Keep a numbered derivation ledger with step types, justifications, assumptions, dimensional checks, limiting cases, and sum rules for a multi-step physics derivation.
whenToUse: A physics derivation spans many steps, uses approximations, or will be graded on intermediate equations rather than only the final number.
tags: [physics, derivation, dimensional-analysis, limiting-cases, sum-rules, ledger]
benchmarks: []
answer_form: derivation_with_checks
access: either
evidence_standard: every nontrivial step justified plus invariant checks
phase: derive
---

# Physics derivation ledger

Long derivations fail at the step nobody checked. A ledger makes each step visible,
typed, and independently attackable.

## 1. Ledger format

| # | Step | Type | Justification | Assumption used | Check |
|---|---|---|---|---|---|
| 1 | Hamiltonian in rotating frame | definition | `U = exp(i omega t a^dag a)` | `hbar = 1` | unitary |
| 2 | integrate out bath | approximation | Markov + secular | `kappa << omega` | positivity |
| ... | | | | | |

Step types: definition, symmetry, conservation, expansion, integration, approximation,
algebra, limit, numerical input.

## 2. Rules

- Every nontrivial step gets a justification: a named theorem, a displayed identity, or a
  short derivation.
- Every approximation is listed with its small parameter and the dropped term's order.
- Every assumption not in the problem statement is marked as an assumption; these are the
  usual source of fabricated physics.
- If a step is "standard", write the one line that makes it standard.
- Keep the ledger in the answer or in a file; do not rely on memory across a long task.

## 3. Dimensional analysis

Write the dimensions of every quantity in a table, using one convention:

```
[mass] = 1, [length] = -1, [time] = -1, [action] = 0   (hbar = c = 1)
```

Checks:

- every additive term has the same dimension;
- every exponent is dimensionless;
- every special function argument is dimensionless;
- the final answer has the dimension the question requests;
- `sympy.physics.units` can convert and simplify units if needed.

## 4. Limiting cases

Evaluate the result in at least three corners:

- weak / strong coupling;
- low / high temperature;
- small / large system;
- massless / heavy;
- classical / quantum;
- equilibrium / far from equilibrium.

If the known limit disagrees, bisect the derivation to find the first step where the
limit fails. That step is the bug.

## 5. Sum rules and invariants

Use exact identities as oracles:

- f-sum rule / TRK sum rule for optical conductivity;
- Ward identities `k_mu M^mu = 0`;
- Smarr formula and the first law for black holes;
- Knill-Laflamme conditions for quantum codes;
- normalization `integral A(omega) d omega = 1` for spectral functions;
- Friedel sum rule / Luttinger theorem;
- charge, energy, momentum conservation;
- positivity of the density matrix and of spectral functions.

A result that violates a sum rule is wrong even if it looks plausible.

## 6. Symbolic-to-numeric bridge

1. Derive exactly with `sympy`/`xAct`/`Cadabra`.
2. Assert `simplify(lhs - rhs) == 0` at the step where an identity is claimed.
3. `lambdify(..., modules="mpmath")` at `dps >= 30` for a numerical value.
4. Verify with a second route (quadrature vs sum, ED vs perturbation).
5. Only then report a number.

## 7. Common derivation errors

- Dropping a term of the same order as the retained one.
- Using a commutation relation before fixing the ordering.
- Forgetting the Jacobian in a change of variables.
- Confusing `d` and `d-1`, `N` and `N-1`, `S` and `S+1`.
- Sign errors in the Fourier convention or the metric.
- Assuming a symmetry that the model breaks.
- Using an approximation outside its validity range.

## 8. Checklist

- [ ] Every step numbered and typed.
- [ ] Every nontrivial step justified.
- [ ] Assumptions and dropped terms listed.
- [ ] Dimensions checked.
- [ ] At least three limits checked.
- [ ] At least one sum rule / invariant checked.
- [ ] Symbolic identity verified before numeric evaluation.
