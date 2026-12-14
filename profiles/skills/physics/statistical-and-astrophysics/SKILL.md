---
name: statistical-and-astrophysics
description: Handle statistical-physics simulations, finite-size scaling, cosmology, gravitational waves, and black-hole thermodynamics with exact limit checks and unit discipline.
whenToUse: A task involves phase transitions, Monte Carlo, critical exponents, cosmology, gravitational waves, or compact-object thermodynamics.
tags: [statistical-physics, monte-carlo, finite-size-scaling, cosmology, gravitational-waves]
benchmarks: []
answer_form: numeric_and_scaling
access: either
evidence_standard: exact limit plus convergence/collapse quality
phase: compute
---

# Statistical physics and astrophysics

## 1. Monte Carlo

- Choose the ensemble and update scheme; justify ergodicity.
- Thermalize for at least `20 tau_int`; measure `tau_int` with Sokal windowing.
- Use jackknife or bootstrap errors.
- For disorder, use at least `10^3` samples and check self-averaging.
- Validate against an exact limit (small lattice, infinite temperature, zero coupling).

## 2. Finite-size scaling

Fit:

```
A(L,T) = L^{omega/nu} f(L^{1/nu}(T - T_c))
chi_max ~ L^{gamma/nu}
T_c(L) = T_c + a L^{-1/nu}
```

Checks:

- data collapse quality (residual);
- consistency of `nu`, `gamma/nu`, `beta/nu` with the universality class;
- finite-size corrections before doubting the result;
- at least three sizes.

## 3. RG and criticality

- Momentum-shell / epsilon expansion.
- Check the beta function zero reproduces the mean-field `T_c` and the known shift.
- Compare exponents at `epsilon = 1` with the exact Ising values.
- Check hyperscaling relations.

## 4. Cosmology

- Fix the parameter set (`H0`, `Omega_m`, `Omega_r`, `N_eff`) and units.
- Integrate `H(z)` directly; cross-check CLASS/CAMB.
- Verify `r_s`, `a_eq`, `z_*` to ~1% by independent quadrature.
- Check entropy conservation and `N_eff`.
- State the frame (CMB, baryon, etc.).

## 5. Gravitational waves

- Peters formula for inspiral: `df/dt = (96/5) pi^{8/3} M_c^{5/3} f^{11/3}`.
- SNR: `rho^2 = 4 integral |h(f)|^2 / S_n(f) df`.
- State detector frame, redshift, and cosmology.
- Cross-check with PyCBC for a simple injected signal.

## 6. Black-hole thermodynamics

- `T_H = kappa/(2 pi)`, `S = A/(4 G_N)`.
- Verify the first law `dM = T dS + Omega dJ + Phi dQ`.
- Verify the Smarr formula.
- For modified gravity, re-derive `kappa` from `xi^a nabla_a xi^b = kappa xi^b`.
- Check the sign of `T_H` and the stability of the thermodynamic ensemble.

## 7. Traps

- Missing `h` factors in cosmology (dimensionless vs physical).
- Using the wrong frame for a GW mass.
- Ignoring finite-size corrections and claiming a wrong exponent.
- Thermalizing too briefly and reporting a metastable state.
- Confusing `tau_int` with the autocorrelation time of a different observable.
- Dropping the `2*pi` in a thermodynamic identity.

## 8. Checklist

- [ ] Ensemble/update justified.
- [ ] Thermalization and `tau_int` reported.
- [ ] At least three sizes / samples.
- [ ] Exact limit checked.
- [ ] Units and frame stated.
- [ ] Independent code cross-check.
