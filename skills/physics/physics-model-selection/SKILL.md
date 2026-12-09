---
name: physics-model-selection
description: Choose the correct theoretical model, Hamiltonian, or approximation for a physics research task before deriving anything, with explicit applicability conditions and dimensionless parameters.
whenToUse: A physics task requires setting up a model, choosing between competing frameworks, or deciding which approximation regime applies.
tags: [physics, model-selection, approximations, dimensionless]
benchmarks: []
answer_form: model_derivation
access: either
evidence_standard: stated applicability conditions plus limit checks
phase: setup
---

# Physics model selection

The largest error bucket in physics research is not algebra; it is choosing a model or formula
that partially matches the task but is ultimately inappropriate (45-55% of errors). Spend
real effort here before deriving.

## 1. Classify the task archetype

| Archetype | Typical request |
|---|---|
| Quench / dynamics | time evolution after a sudden change, entanglement growth |
| Transport | conductivity, conductance, currents, response functions |
| Phase transition / criticality | order parameter, exponents, phase diagram, susceptibility |
| Scattering / amplitude | cross section, decay rate, loop amplitude, EFT matching |
| Open-system relaxation | Lindblad evolution, steady state, decoherence |
| Equilibrium thermodynamics | free energy, entropy, equation of state |
| Structure / band theory | band structure, topology, Fermi surface |
| Cosmology / gravity | expansion history, perturbations, black-hole thermodynamics |
| Numerical method task | implement a solver, converge a simulation, reproduce a figure |

The archetype narrows the candidate models and the standard checks.

## 2. List candidate models with applicability conditions

For each candidate, write:

- the Hamiltonian / action / master equation;
- the assumptions (weak coupling, mean field, Markovian, dilute gas, continuum, ...);
- the dimensionless parameter that controls the approximation;
- its numerical value for the task's parameters;
- what breaks if the assumption fails.

Example: for a driven-dissipative cavity, candidates include the Lindblad master equation
(Markovian, weak system-bath coupling), the semiclassical mean-field equations (large
photon number / large spin), and a Keldysh field theory (strong correlations). Compute
`kappa/omega`, `g/sqrt(N)`, and the cooperativity before choosing.

## 3. Evaluate the parameters

Compute every dimensionless ratio the task makes available:

- `m/E`, `T/T_F`, `1/N`, `a/L`, `g/g_c`, `lambda/omega`, `kappa/Delta`,
- `hbar*omega/k_B*T`, `v/c`, `R_s/r`, `ell/L`.

State which regime the task is in. If two regimes are plausible, solve the simpler one
and check whether the answer changes qualitatively.

## 4. Commit to one model explicitly

Write, before any formula:

```
Model: <name>
Degrees of freedom: ...
Hamiltonian/action: ...
Approximation: ...
Validity parameter: <name> = <value>
Dropped terms: ...
Conventions: hbar = ..., metric = ..., Fourier = ...
```

If the task supplies an equation, derive from that equation. Do not substitute a
textbook model that resembles it.

## 5. Derive rather than recall

- If you remember a formula, derive its key structure from the model; this catches
  normalization and sign errors.
- If the formula is standard, state its hypotheses and check them.
- If the task's model differs from the textbook one (anisotropic coupling, finite
  temperature, non-Hermitian, driven), re-derive.

## 6. Check the model against limits

Before trusting the model:

- weak coupling → known perturbative result;
- strong coupling → atomic/classical limit;
- `T -> 0` and `T -> infinity` → known asymptotics;
- `N -> infinity` → mean field;
- `d -> 4` → upper critical dimension;
- massless limit → conformal symmetry.

A model that fails a limit is the wrong model (or the wrong parameter regime).

## 7. Common model-selection errors

- Using a closed-system Hamiltonian for a dissipative task.
- Using a Markovian master equation when the bath is structured / strong coupling.
- Using mean-field theory near a critical point in low dimension.
- Using a nonrelativistic dispersion in a relativistic problem.
- Using a continuum model when the lattice scale matters.
- Using a single-band model when the task involves multiple bands.
- Matching a paper's equation without checking its conventions.

## 8. Checklist

- [ ] Archetype identified.
- [ ] At least two candidate models considered.
- [ ] Applicability conditions and dimensionless parameters evaluated.
- [ ] One model chosen explicitly, with dropped terms and conventions.
- [ ] Model checked against at least two limits.
- [ ] Derivation starts from the stated model, not a remembered template.
