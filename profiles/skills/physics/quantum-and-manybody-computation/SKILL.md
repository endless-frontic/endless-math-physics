---
name: quantum-and-manybody-computation
description: Simulate quantum many-body and open quantum systems with exact diagonalization, tensor networks, or master equations, with symmetry, convergence, and sum-rule checks.
whenToUse: A task involves a quantum Hamiltonian, Lindblad dynamics, entanglement, spectral functions, or a many-body phase.
tags: [quantum, qutip, dmrg, tensor-networks, lindblad, entanglement]
benchmarks: []
answer_form: numeric_and_analytic
access: either
evidence_standard: independent solver plus convergence and sum rules
phase: compute
---

# Quantum and many-body computation

## 1. Choose the method by size and entanglement

| System | Method |
|---|---|
| few sites / few modes | exact diagonalization (sparse `eigsh`) |
| 1D moderate entanglement | DMRG / MPS (TeNPy, quimb, ITensor) |
| 2D / strongly entangled | PEPS, CTMRG, VUMPS (small bond dimension) |
| open system, small Hilbert space | `qutip.mesolve` |
| open system, many trajectories | `qutip.mcsolve` |
| finite temperature | purification / METTS / QMC |

State the method and its control parameter.

## 2. Build the Hamiltonian correctly

- Fix the basis ordering and the boundary conditions.
- Use symmetry sectors (particle number, momentum, spin) to reduce the dimension.
- Check `H = H†` and the spectrum's reality when required.
- Check `H(k) = H(k+G)` and time-reversal for lattice models.
- For spins, fix `S = sigma/2` vs `sigma` conventions once and use them everywhere.

## 3. Open systems

Lindblad:

```python
import qutip as qt
H = ...
c_ops = [np.sqrt(kappa) * a]
rho0 = ...
result = qt.mesolve(H, rho0, times, c_ops)
```

Checks:

- `Tr(rho) = 1` and `rho >= 0`;
- unique steady state (null space dimension 1);
- detailed balance if equilibrium;
- `mesolve` vs `mcsolve` (>= 1e3 trajectories) for a small system;
- Choi matrix positivity for the channel.

## 4. Tensor networks

- Sweep bond dimension `D`; extrapolate `E(D)` and report truncation error.
- Check convergence in sweeps and in `D`; never report a single `D`.
- Check entanglement entropy scaling and area-law behavior.
- For time evolution, check the truncation error at each step.

## 5. Sum rules and invariants

- `integral A(omega) d omega = 1` for a spectral function.
- First moment `integral omega A(omega) d omega = <[H, c], c†>` or the appropriate
  commutator.
- Friedel sum rule / Luttinger theorem for impurity models.
- Gauss-law violation zero for lattice gauge theory.
- Energy, charge, and momentum conservation.
- Positivity of the spectral function.

## 6. Convergence

- ED: Krylov tolerance, basis cutoff, comparison with a small exact case.
- DMRG: bond dimension, sweeps, truncation error, excited-state orthogonalization.
- QuTiP: time-step, `nsteps`, `atol`, `rtol`; compare with a smaller time step.
- QMC: autocorrelation, thermalization, disorder samples.

## 7. Traps

- Wrong operator ordering (`a` vs `a†`, Jordan-Wigner signs).
- Missing `1/2` in the Lindblad dissipator.
- Forgetting the `2*pi` in the Fourier transform.
- Reporting a single bond dimension as converged.
- Ignoring the sign problem in fermionic QMC.
- Comparing energies from different boundary conditions.

## 8. Checklist

- [ ] Method and control parameter stated.
- [ ] Hamiltonian Hermitian and symmetries checked.
- [ ] Open-system positivity and trace preservation.
- [ ] Convergence in `D`/time step/samples.
- [ ] At least one sum rule checked.
- [ ] Independent solver cross-check for a key number.
