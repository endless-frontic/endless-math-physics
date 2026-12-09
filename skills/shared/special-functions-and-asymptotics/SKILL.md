---
name: special-functions-and-asymptotics
description: Evaluate, transform, and asymptotically expand special functions and integrals with controlled error, using known identities rather than blind numerical quadrature.
whenToUse: A problem involves Gamma/Beta/Zeta/Polylog/hypergeometric/Bessel/elliptic functions, a parameter limit, a saddle point, or an asymptotic constant.
tags: [special-functions, asymptotics, saddle-point, watson-lemma, mpmath]
benchmarks: []
answer_form: closed_form_or_asymptotic
access: either
evidence_standard: identity or expansion plus numerical check
phase: derive
---

# Special functions and asymptotics

## 1. Identify the function family

| Form | Likely representation |
|---|---|
| `int_0^inf t^{a-1} f(t) dt` | Gamma/Beta, Mellin transform |
| `sum_{n>=1} f(n)/n^s` | zeta, polylog, Dirichlet L |
| `int_0^1 t^{a-1}(1-t)^{b-1} dt` | Beta = Gamma ratios |
| `int_0^{pi/2} sin^m cos^n` | Beta |
| `int_0^inf e^{-x} x^a` | Gamma |
| `int e^{-x^2}` | error function / Gamma(1/2) |
| `int_0^1 dx/sqrt((1-x^2)(1-k^2x^2))` | elliptic K |
| `sum x^n/n^p` | polylog |
| `int_0^inf t^{nu-1} e^{-t} L_n(t)` | Gamma and Laguerre identities |

## 2. Transform before evaluating

- **Watson's lemma** for `int_0^inf e^{-lambda t} f(t) dt` as `lambda -> infinity`.
- **Laplace method** for a maximum in the exponent; expand around the saddle.
- **Stationary phase** for oscillatory integrals; endpoints contribute separately.
- **Saddle point** in the complex plane; deform the contour and check crossing poles.
- **Mellin-Barnes** for sums/integrals with powers and Gamma functions.
- **Poisson summation** for lattice sums.
- **Uniform asymptotics** near a coalescing saddle (Airy/Bessel transition).

Always state the error order and the region of validity.

## 3. Use exact identities

- Gamma: reflection, duplication, multiplication, Legendre.
- Beta: `B(a,b) = Gamma(a)Gamma(b)/Gamma(a+b)`.
- Zeta: functional equation, `zeta(2n)`, Euler-Maclaurin.
- Polylog: inversion, duplication, values at roots of unity.
- Hypergeometric: contiguous relations, Pfaff, Euler, quadratic transformations.
- Bessel: recurrence, asymptotics, integral representations.
- Elliptic: modular transformations, AGM, nome.

## 4. Numerical verification

```python
from mpmath import mp
mp.dps = 80
lhs = mp.quad(...); rhs = mp.gamma(...)/...
print(mp.nstr(lhs - rhs, 20))
```

Check at two parameter values and near the boundary of the asymptotic regime. An
asymptotic formula is not an identity; compare the leading term and the first correction
separately.

## 5. Common traps

- Using an asymptotic expansion outside its range (e.g. small `x` with a large-`x` series).
- Missing an exponentially small term that dominates after cancellation.
- Wrong branch of a complex power/log.
- Confusing `Gamma(1/4)` with `Gamma(-1/4)` or `Gamma(3/4)`.
- Forgetting the `2*pi` from a saddle-point Gaussian.
- Summing a conditionally convergent series in the wrong order.

## 6. Checklist

- [ ] Function family identified.
- [ ] Exact identity or expansion with validity region.
- [ ] Error order stated.
- [ ] Numerical check at two points.
- [ ] Branch and normalization fixed.
- [ ] No unevaluated integral/series in the final answer.
