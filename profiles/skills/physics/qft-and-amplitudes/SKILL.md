---
name: qft-and-amplitudes
description: Compute scattering amplitudes, loop integrals, EFT matching coefficients, and anomaly/symmetry checks with FeynCalc-style tools and independent verification.
whenToUse: A task involves Feynman diagrams, cross sections, loop integrals, effective field theory matching, Ward identities, or anomalous dimensions.
tags: [qft, amplitudes, feyncalc, loop-integrals, eft, ward-identity]
benchmarks: []
answer_form: amplitude_or_coefficient
access: either
evidence_standard: Ward identity plus independent integral check
phase: compute
---

# QFT and amplitudes

## 1. Fix conventions

- Metric signature and gamma-matrix conventions (including `gamma5`).
- Coupling normalization and symmetry factors.
- Dimensional regularization: `d = 4 - 2 epsilon`, and the treatment of `gamma5`.
- Renormalization scale `mu`.

Write these down before computing; most sign/normalization errors come from conventions.

## 2. Diagram generation and algebra

- FeynRules/UFO for a model; FeynArts for diagrams.
- FeynCalc for Dirac algebra, traces, tensor reduction, and amplitude simplification.
- Check the vertex Feynman rules against the Lagrangian by hand for one simple diagram.

## 3. Symmetry checks

- **Ward identity** `k_mu M^mu = 0` for a conserved current (or the Slavnov-Taylor
  generalization).
- Gauge-parameter independence of the final result.
- Bose/Fermi symmetry of the amplitude.
- Cutkosky rules and unitarity for the imaginary part.
- Anomaly coefficients from the triangle diagram.

A result that fails a Ward identity is wrong, regardless of how plausible it looks.

## 4. Loop integrals

- Tensor reduce and IBP-reduce to master integrals (FIRE, Kira, LiteRed).
- Solve the differential equations in `epsilon` with Euclidean boundary conditions, or
  use sector decomposition (pySecDec).
- Cross-check the two methods at a Euclidean point.
- Verify the `1/epsilon` pole against the anomalous dimension.
- Take the finite part and check the massless/soft/collinear limits.

## 5. EFT matching

1. Compute the UV amplitude.
2. Expand in `q/M` **before** integration.
3. Project onto the local operator basis.
4. Fix the Wilson coefficients.
5. Verify the RGE `mu dc_i/dmu = gamma_ij c_j` and reproduce `gamma` from a simpler
   diagram.

## 5.5 DGLAP / fragmentation checks

For a DGLAP convolution of the form

```
dD(z)/dln mu = ∫_z^1 (dy/y) P(y) D(z/y)
```

check the following before accepting a claimed transform:

- A plain Laplace transform in `z` does **not** turn this multiplicative convolution
  into a product: the lower limit depends on `z` and the argument is `z/y`. The Mellin
  transform is the standard diagonalizing transform; a Laplace transform may be used
  only after a change of variable that makes the convolution ordinary, and that change
  must be shown.
- Check the splitting function at the endpoints: for example `3z - 2z^2 -> 1` as
  `z -> 1`, not 3 or 0.
- Check the plus-prescription and the momentum sum rule; a formula that ignores the
  `+` distribution fails at `z = 1` and in the first moment.
- Verify the anomalous dimension from the `1/epsilon` pole and the momentum sum rule
  independently.

## 6. Numerical evaluation

- Use `LoopTools`/`pySecDec` for the finite integrals.
- Check the result at a second phase-space point.
- Verify the dimensions and the coupling power.
- For a cross section, check the threshold and high-energy limits.

## 7. Traps

- Dropping a diagram because it "looks" higher order.
- Wrong symmetry factor for identical particles.
- Sign errors from `gamma5` in `d` dimensions.
- Missing a contribution from the measure or the wavefunction renormalization.
- Confusing the pole mass and the MS-bar mass.
- Using a 4-dimensional trace in a divergent diagram.

## 8. Checklist

- [ ] Conventions stated.
- [ ] Feynman rules checked.
- [ ] Ward identity / gauge independence checked.
- [ ] Loop integrals reduced and cross-checked.
- [ ] Pole vs anomalous dimension checked.
- [ ] Limits checked.
