---
name: number-theory-and-algebra-computation
description: Compute exact number-theoretic and algebraic invariants (L-functions, elliptic curves, modular forms, Galois groups, class groups, lattices) with certified or independently verified results.
whenToUse: A problem involves primes, arithmetic functions, elliptic curves, modular forms, Galois theory, algebraic number fields, or exact integer/rational computation.
tags: [number-theory, algebra, pari, sage, elliptic-curves, modular-forms]
benchmarks: []
answer_form: exact_invariant
access: either
evidence_standard: independent CAS computation or certificate
phase: compute
---

# Number theory and algebra computation

## 1. Choose the right engine

- **PARI/GP** (`gp`) for L-functions, elliptic curves, class groups, modular forms,
  quadratic forms, primality, factorization.
- **SageMath** for a unified interface, Galois groups, algebraic number fields, schemes,
  and exact linear algebra.
- **SymPy** for light symbolic work and small exact computations.
- **FLINT/Arb** for fast exact arithmetic and certified enclosures.

Record the engine and version. A result from a CAS is evidence; for a evaluation answer,
verify it independently or with a second algorithm.

## 2. Exact arithmetic first

- Use `ZZ`, `QQ`, `Fraction`, not floats.
- For algebraic numbers, use minimal polynomials and interval isolation.
- For modular computations, state the modulus and check consistency across two moduli.
- For Galois groups, verify the order and the resolvent; a group name alone is not a
  certificate.

## 3. Common computations

| Task | Route |
|---|---|
| class number / unit group | `bnfinit`, Sage `number_field` |
| elliptic curve rank / torsion | `ellinit`, `ellrank`, 2-descent |
| L-function value | `lfun`, `lfunlambda`, functional equation check |
| modular form coefficients | `mffields`, `mfeigenbasis`, `mfcoefs` |
| Galois group | `polgalois`, Sage `galois_group` |
| factorization | `factorint`, ECM, NFS for large inputs |
| lattice reduction | LLL (`qflll`, `fplll`) |
| Diophantine | `thue`, `bnfisintnorm`, Sage `integral_points` |

## 4. Verification

- Check functional equations and known special values.
- Compute the same invariant via a second method (e.g. analytic class number formula vs
  `bnfinit`).
- Check consistency under a lift/reduction (mod p for several p).
- For a construction, verify every defining property exactly.
- For a large computation, record the input, the command, and the output hash.

## 5. Traps

- Numerical L-values without a rigorous error bound.
- Assuming a point is rational because a float is close to an integer.
- Confusing the analytic and algebraic rank.
- Using a non-minimal model for an elliptic curve.
- Forgetting the conductor or the sign of the functional equation.
- Trusting a CAS group name without checking the order.

## 6. Checklist

- [ ] Engine and version recorded.
- [ ] Exact arithmetic used where possible.
- [ ] Invariant verified by a second route.
- [ ] Functional equation / consistency check.
- [ ] Construction properties verified exactly.
- [ ] Command and output hash saved.
