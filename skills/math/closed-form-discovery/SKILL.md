---
name: closed-form-discovery
description: Discover an exact closed form for a constant, integral, lattice sum, or special-function value using high-precision numerics, integer relations, and analytic identities, then return an admissible symbolic expression.
whenToUse: The target is a definite constant or a function value with no known closed form, the prompt shows only a few significant figures, or you need to conjecture and then prove an exact expression.
tags: [closed-form, pslq, mpmath, special-functions, lattice-sums, conjecture]
benchmarks: []
answer_form: closed_form
access: either
evidence_standard: analytic derivation plus 50-digit numerical agreement
phase: discover
---

# Closed-form discovery

Discovery and admissibility are different jobs. Numerics may **find** the constant; the
final answer must be a symbolic program that **recomputes** it to arbitrary precision.
Never return a float or a fitted decimal.

## 1. Get a trustworthy numerical value

```python
from mpmath import mp
mp.dps = 120
value = ...          # direct sum/integral/ODE solve
print(mp.nstr(value, 80))
```

Requirements:

- at least two independent computational routes (direct and transformed);
- an error estimate, not just a number;
- a second precision (e.g. 60 and 120 digits) to expose convergence bugs;
- avoid catastrophic cancellation: if the result is a small difference of large terms,
  reformulate before trusting it.

## 2. Form a conjecture

Cheap tests, in order:

1. **Known constants.** `mp.identify(value, ['pi','e','euler','catalan'])`.
2. **Simple rescalings.** Try `value/pi`, `value/pi**2`, `value*gamma(1/4)`,
   `exp(value)`, `value**2`, `1/value`.
3. **Integer relation.** `mp.pslq([value, 1, mp.pi**2, mp.zeta(3), mp.log(2)],
   maxcoeff=10**60, maxsteps=10**6)`.
4. **Sequence recognition.** Compute the first 10-20 terms of the underlying sequence and
   compare with OEIS (if internet) or with known generating functions.
5. **Parameter scan.** Compute the same quantity for nearby parameters; fit the
   dependence on a symbolic parameter rather than a single number.

A relation with large coefficients is a coincidence risk. Require at least 50 digits of
agreement and a structural reason.

## 3. Derive, do not fit

Turn the conjecture into a derivation. Common routes:

- **Mellin-Barnes / residue calculus** for sums and integrals over a parameter;
- **Watson's lemma / saddle point** for asymptotic constants;
- **Poisson summation** for lattice sums;
- **modular transformations** for theta/eta/elliptic integrals;
- **differential equations** for special functions (the integrand satisfies a known ODE);
- **orthogonal polynomials / continued fractions** for recurrence-defined constants;
- **creative telescoping** (Zeilberger) for hypergeometric sums;
- **Fourier/Laplace transform** to convert a convolution into a product.

Write the derivation so each step can be checked. If a step uses a named identity, state
its hypotheses.

## 4. Verify at increasing precision

1. Evaluate the candidate at `mp.dps = 30`, compare to the numerical value.
2. Repeat at `mp.dps = 60` and `120`. A true formula improves; a fit degrades.
3. Evaluate at a second parameter value if the problem has one.
4. If possible, verify an identity symbolically (`sympy.simplify(lhs - rhs) == 0`) or via
   a known functional equation.

## 5. Make the answer admissible

The final `proposed_solution()` must contain only permitted operations. Replace:

- `mp.quad(...)` → the closed form;
- `mp.nsum(...)` → the closed form;
- `mp.findroot(...)` → an explicit algebraic/special-function expression;
- a decimal → `mp.mpf('...')` only if the problem explicitly allows a numerical constant
  (usually it does not);
- a PSLQ relation → the derived expression.

Check that mpmath evaluates every special function at the required argument and
precision. `mp.zeta(3)`, `mp.polylog(2, mp.mpf(1)/3)`, `mp.ellipk(mp.mpf(1)/2)` are
fine; an unevaluated `mp.Integral` is not.

## 6. Common structures

| Structure | First attempt |
|---|---|
| `int_0^inf f(x) dx` with exponential decay | Watson's lemma, Laplace transform |
| lattice sum over `Z^d` | Epstein zeta, Poisson summation, theta functions |
| product of Gamma values | reflection/duplication, Barnes lemmas |
| polylog at roots of unity | Fourier decomposition, Clausen functions |
| elliptic integral | modular lambda, AGM, hypergeometric `2F1` |
| sum with binomial coefficients | creative telescoping, hypergeometric `3F2` |
| constant from a recurrence | generating function, continued fraction |

## 7. Failure modes

- Reporting a 20-digit fit that fails at 40 digits.
- Using `identify`/`pslq` in the final function.
- Hard-coding the numerical value as an `mpf`.
- Forgetting a factor of `2*pi`, `sqrt(2*pi)`, or a normalization convention.
- Trusting a numerically unstable integral near a singularity.
- Confusing the sum of a series with its first few terms.

## 8. Checklist

- [ ] Value computed by two routes, with error estimate.
- [ ] Conjecture tested at 50+ digits and at a second precision.
- [ ] Derivation written, not just a fit.
- [ ] Final expression uses only allowed operations.
- [ ] Function recomputes the constant at arbitrary precision.
- [ ] No numerical root-finding, quadrature, series, or PSLQ in the final answer.
