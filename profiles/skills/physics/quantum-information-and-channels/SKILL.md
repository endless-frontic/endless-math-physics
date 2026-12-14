---
name: quantum-information-and-channels
description: Work with quantum channels, Choi/Kraus representations, trace norms, Bloch geometry, channel discrimination, and resource monotones with explicit conventions and SDP or numerical checks.
whenToUse: A physics research task concerns quantum operations, channels, imaginarity, entanglement, discrimination, partial trace, or a resource theory of quantum states/channels.
tags: [quantum-information, channels, choi, kraus, trace-norm, sdp, resource-theory]
benchmarks: []
answer_form: derivation_and_numerics
access: either
evidence_standard: convention check plus positivity/normalization certificates
phase: derive
---

# Quantum information and channels

Quantum-information tasks fail mostly on **conventions and normalization**, not on the
abstract idea. Fix the representation and the normalization before deriving a rate,
monotone, or discrimination probability.

## 1. Fix conventions first

Write down:

- Hilbert-space dimensions and subsystem ordering (`A ⊗ B` vs `B ⊗ A`);
- Choi/Jamiolkowski convention: `J(Φ) = (id ⊗ Φ)(|Ω><Ω|)` or `(Φ ⊗ id)`, and the
  unnormalized maximally entangled state `|Ω> = Σ_i |i>|i>`;
- Kraus vs Stinespring vs Bloch representation;
- trace norm `||X||_1 = Tr sqrt(X†X)` and whether a factor `1/2` is included in the
  discrimination formula;
- whether a "channel" is CPTP, Hermiticity-preserving, or just linear;
- resource theory: free states, free operations, and the monotone's normalization.

State these in the answer. A result that is right up to a convention is still wrong for
the requirements.

## 2. Representations and conversions

- **Kraus:** `Φ(ρ) = Σ_k K_k ρ K_k†`, with `Σ_k K_k† K_k = I` for TP.
- **Choi:** `J(Φ)` is PSD iff `Φ` is CP; `Tr_B J(Φ) = I_A` iff `Φ` is TP (for the
  `id ⊗ Φ` convention).
- **Stinespring:** `Φ(ρ) = Tr_E[V ρ V†]` with isometry `V`.
- **Bloch:** qubit states `ρ = (I + r·σ)/2`, `|r| <= 1`; channels are affine maps on `r`.

Check every conversion numerically on a random state:

```python
assert np.allclose(choi, sum(np.kron(I, K) @ omega @ np.kron(I, K).conj().T for K in kraus))
assert np.allclose(partial_trace(choi, [1]), np.eye(dA))
```

## 3. Positivity and normalization

- `J(Φ) >= 0` (CP); `Tr_B J = I_A` (TP); `Φ(I) = I` for unital maps.
- A positive map need not be CP; do not test only on product states.
- For a channel with a steady state, check `Φ(ρ_ss) = ρ_ss`, `Tr ρ_ss = 1`, `ρ_ss >= 0`.
- For a measurement, check POVM elements `E_i >= 0`, `Σ_i E_i = I`.
- For a resource monotone, check non-increase under at least one random free operation.

## 4. Trace distance and discrimination

For two states `ρ_0, ρ_1` with priors `π_0, π_1`, the optimal minimum-error success
probability is

```
p_succ = 1/2 (1 + ||π_0 ρ_0 - π_1 ρ_1||_1)
```

for equal priors this is `1/2 (1 + 1/2 ||ρ_0 - ρ_1||_1)`. Check the limiting cases:

- orthogonal states → `p_succ = 1`;
- identical states → `p_succ = 1/2`.

If a formula gives `1.5` for orthogonal outputs, it is missing the `1/2` or using an
unnormalized trace norm. Fix the convention before using the result.

## 5. Channel discrimination and SDPs

- Minimum-error channel discrimination is an SDP over POVMs or over Choi states.
- For unitary channels, the problem reduces to state discrimination on `J(Φ_i)`.
- Use `cvxpy` or `qutip` for small dimensions; verify the primal/dual gap and the
  complementary slackness.
- For an unbounded/assisted setting, state the resource (entanglement, calls) explicitly.

## 6. Resource theories

For imaginarity, coherence, entanglement, or magic:

1. Define the free states and free operations precisely.
2. State the monotone and its normalization.
3. Prove or verify: positivity, convexity, monotonicity, and asymptotic properties.
4. Check the maximally resourceful state and the free-state value.
5. For a channel resource theory, use the Choi state only if the resource is
   Choi-compatible; otherwise work at the channel level.

## 7. Numerical checks

- Random states: sample Haar-random pure states and random density matrices.
- Random channels: sample Kraus operators and normalize.
- Check TP/CP after every conversion.
- Check the unitary limit and the completely depolarizing limit.
- Use `qutip` for small systems, `cvxpy` for SDPs, and exact `sympy` for 2×2 identities.

## 8. Common traps

- Wrong subsystem order in `partial_trace`.
- Missing `1/2` in the trace-distance discrimination formula.
- Using the normalized maximally mixed state in the Choi definition.
- Treating a positive map as CP.
- Assuming a channel is unital when it is only TP.
- Forgetting the priors in the success probability.
- Using a state monotone for a channel resource without justification.
- Confusing the Schrödinger and Heisenberg pictures.

## 9. Checklist

- [ ] Dimensions, ordering, and Choi convention written down.
- [ ] TP/CP/positivity checked numerically.
- [ ] Discrimination formula checked on orthogonal and identical states.
- [ ] Resource theory free operations and normalization stated.
- [ ] Monotonicity checked on at least one free operation.
- [ ] SDP primal/dual gap checked (if used).
- [ ] Unitary and depolarizing limits checked.
