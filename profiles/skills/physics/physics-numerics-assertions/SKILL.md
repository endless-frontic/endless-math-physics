---
name: physics-numerics-assertions
description: Implement physics simulations with assertions, convergence checks, provenance, and independent cross-checks so that a number cannot be silently fabricated or miscomputed.
whenToUse: A physics task requires numerical results, figures, or code, especially when the result will be graded on numerical accuracy or reproducibility.
tags: [physics, numerics, assertions, convergence, reproducibility, provenance]
benchmarks: []
answer_form: numeric_results
access: either
evidence_standard: in-session execution with assertions and convergence evidence
phase: compute
---

# Physics numerics with assertions

physics research and physics research both show the same failure: the code runs, a number appears, and the
physics is wrong. The defense is to make every number the output of an in-session script
with assertions, convergence checks, and provenance.

## 1. Assertions before production

Write the checks before the expensive run:

```python
# Only for operators the task requires to be positive semidefinite:
assert np.all(np.linalg.eigvalsh(rho) >= -1e-10)
assert abs(np.trace(rho) - 1) < 1e-10
assert abs(sum(probabilities) - 1) < 1e-10
# A general Hamiltonian may have negative eigenvalues; check Hermiticity, not PSD:
assert np.allclose(H, H.conj().T)
assert np.max(np.abs(commutator)) < 1e-10
assert abs(chern - round(chern)) < 1e-8
assert np.all(energies[1:] >= energies[:-1] - 1e-10)
# Im(omega) < 0 only for damped modes and the exp(-i omega t) convention:
assert np.all(imag(omega) < 0)
```

Domain-specific:

- open systems: trace preservation, Choi positivity, unique steady state;
- band theory: `H(k) = H(k+G)`, time-reversal, Chern integer;
- spectral functions: normalization and first moment;
- tensor networks: truncation error and convergence in bond dimension;
- Monte Carlo: integrated autocorrelation time and thermalization;
- gauge theory: Gauss-law violation at machine precision;
- gravity: Smarr formula and first law.

## 2. Convergence, not one run

- **ED**: Krylov tolerance, basis cutoff, comparison with a small exact case.
- **DMRG/TEBD**: sweep bond dimension `D`, extrapolate `E(D)`; report truncation error.
- **DMFT**: self-consistency residual, bath fitting error, spectral moments.
- **Monte Carlo**: `tau_int`, thermalization `>= 20 tau_int`, jackknife errors, at least
  `10^3` disorder samples.
- **PDE/ODE**: grid/time-step refinement, stability, conservation laws.
- **k-space**: grid density, Fermi-surface resolution, convergence of the target quantity.

Report the convergence evidence, not just the final number.

## 3. Independent implementation

For every key number, have a second route:

- analytic limit vs simulation;
- `mesolve` vs `mcsolve`;
- ED vs DMRG at small size;
- direct integration vs FFT;
- CLASS/CAMB vs direct quadrature of `r_s`;
- two different lattice geometries.

If the two disagree, stop and find the bug; do not average them.

## 4. Provenance

Every figure and number must trace to:

- the script path and the exact command;
- the seed;
- the package versions;
- the runtime;
- the output file.

Write a `provenance.md` or a JSON manifest next to the results:

```json
{"value": 0.123, "script": "task2_vne.py", "cmd": "python task2_vne.py --seed 7",
 "seed": 7, "versions": {"numpy": "2.x", "qutip": "5.x"}, "runtime_s": 42}
```

Never paste a number from a previous run without re-running or labeling it.

## 5. Anti-fabrication rules

- No hard-coded arrays that should come from a computation.
- No "simplified analytical approximation" substituted for a failed simulation without a
  label.
- No figure generated from a fitted curve when the task asks for simulated data.
- If a simulation fails to converge, report the failure and the best partial result; do
  not fill the gap.
- If a requested figure cannot be produced, say so; a missing figure is better than a
  fabricated one.

## 6. Figures

- Label axes with symbols and units.
- State parameter values in the caption or legend.
- Use a color map that is readable in grayscale.
- Save the raw data alongside the figure.
- Check that the figure actually shows the claimed effect; do not trust the code's title.

## 7. Code deliverables

- Use the exact filename the task requests.
- Make the script runnable from a clean directory.
- Put parameters at the top; no hidden globals.
- Print the key numbers so the run log is self-contained.
- Keep runtime within the task budget; checkpoint long runs.

## 8. Checklist

- [ ] Assertions written before the production run.
- [ ] Convergence evidence for every numerical method.
- [ ] At least one independent cross-check for each key number.
- [ ] Provenance manifest for figures and values.
- [ ] No hard-coded or fabricated data.
- [ ] Requested code files exist and run.
- [ ] Units and parameter values stated.
