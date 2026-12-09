---
name: high-precision-numerics
description: Compute and certify numerical values at high precision, with convergence checks, cancellation control, and rigorous error bounds.
whenToUse: A result must be trusted to many digits, a closed form is being tested, a numerical claim will be made in an answer, or a computation involves differences, small parameters, or near-singular integrands.
tags: [mpmath, arbitrary-precision, interval-arithmetic, convergence, error-bounds]
benchmarks: []
answer_form: numeric_evidence
access: either
evidence_standard: two independent methods plus a stated error bound
phase: verify
---

# High-precision numerics

Floating point is a tool for exploration, not a certificate. Every number that enters an
answer needs a precision, a method, and an error estimate.

## 1. Set precision deliberately

```python
from mpmath import mp
mp.dps = 60      # decimal digits, not bits
```

- Exploration: 30-50 digits.
- Closed-form testing: 80-120 digits.
- Final certification: at least 20 digits beyond the digits you report.
- Re-run at a second precision; a correct computation converges, a bug often does not.

For rigorous bounds, use interval arithmetic (`mpmath.iv`, `arb`/`python-flint`) rather
than point values.

## 2. Prefer stable formulations

- Sum small terms first; use `mp.fsum` for cancellation-prone sums.
- Compute differences analytically when possible: `log(1+x) - x` near 0 is unstable;
  use `log1p`/series.
- Integrals with endpoint singularities: substitute to remove the singularity.
- Oscillatory integrals: split, average, or use a convergence acceleration method.
- Large cancellations: carry extra digits and subtract only at the end.

## 3. The `(x+r)-(x-r)` trap

A real failure mode from a certified counterexample run: forming an interval width as
`(x+r) - (x-r)` loses about ten significant digits when `r` is a few ULPs of `x`. An
average computed that way can be spuriously inflated by 10%.

Fix: compute the two sides separately from the cell boundaries, or use higher precision
for the endpoints:

```python
# bad: width loses precision
avg = (F(x + r) - F(x - r)) / (2 * r)

# better: accumulate cell masses from distances
left  = mass_between(x - r, x)
right = mass_between(x, x + r)
avg = (left + right) / (2 * r)
```

If a numerical result changes by more than the claimed margin when you change the
formulation, it is not certified.

## 4. Verify convergence

For a sequence `S_N`:

- compute at `N`, `2N`, `4N`;
- estimate the order (ratio of differences);
- extrapolate (Richardson/Aitken) only for exploration;
- report the observed convergence and the residual.

For an integral:

- refine the grid/quadrature order;
- compare two quadrature rules;
- check the integrand's smoothness and the truncation error.

For a sum:

- bound the tail analytically or numerically;
- do not just increase `N` until the printed digits stop changing.

## 5. Rigorous bounds

When a claim depends on a numerical inequality, produce an interval:

```python
from mpmath import iv
iv.dps = 50
lo = iv.mpf('1.008555394009377600349')
hi = iv.mpf('1.008555626222047441507')
```

- Use outward rounding.
- Bound every transcendental evaluation.
- For a maximum over a continuum, use a branch-and-bound or a Lipschitz bound, not a
  grid.
- Keep a margin much larger than the interval width.

## 6. Common traps

- Printing 50 digits from a 15-digit computation.
- Trusting `scipy.integrate.quad` on a singular integrand without splitting.
- Comparing floats with `==`; use a tolerance tied to the error estimate.
- Using a root-finder and reporting the root as exact.
- Forgetting that `mp.dps` is decimal digits while some libraries use binary bits.
- Reusing a cached value computed at lower precision.

## 7. Checklist

- [ ] Precision set and reported.
- [ ] Two independent methods agree to the claimed digits.
- [ ] Convergence or error bound stated.
- [ ] Cancellation-prone expressions reformulated.
- [ ] Interval arithmetic used for any inequality claim.
- [ ] Final number has more digits than reported, with a margin.
