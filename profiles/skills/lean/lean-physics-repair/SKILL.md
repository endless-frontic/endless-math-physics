---
name: lean-physics-repair
description: Prove fixed Lean 4 quantum-physics goals by reducing the statement to linear-algebra lemmas, repairing compiler diagnostics in order, and leaving trusted grading to Comparator.
whenToUse: The task is a Lean/lake project with a fixed Statement.lean about gates, tensor products, phase kickback, Fourier transforms, unitaries, partial trace, Choi/Kraus representations, channels, entropy, or fidelity.
tags: [lean, quantum, formal-proof, compiler-repair, physics]
benchmarks: []
answer_form: lean_proof
access: either
evidence_standard: lake build succeeds with no sorry and Comparator accepts
phase: prove
---

# Lean physics repair

This is for a fixed Lean 4 statement, not for informal derivation. The goal is a
compileable proof with no `sorry`, no extra axioms, and no changes outside the target
file.

## 1. Read the target and its definitions

- Read `Statement.lean` and the immediate `Definitions.lean`.
- Record the exact Lean version, imports, and project layout (`lakefile`, toolchain).
- Identify the underlying linear-algebra equality or proposition before touching tactics:
  entrywise equality, operator equality, trace identity, PSD order, or a bundled
  structure equality.
- Check whether the statement is about states, channels, gates, or a resource monotone;
  the needed lemmas differ.

## 2. Reduce to local lemmas

- Prove small `have` blocks for the algebraic core.
- Check coercions and instance parameters (`Fintype`, `DecidableEq`, `Module`, `Star`,
  `NormedAddCommGroup`, `InnerProductSpace`) before assembling the goal.
- For tensor products, fix the index order and the associativity/commutation lemmas.
- For finite sums, rewrite with `Finset.sum_congr`, `Finset.sum_comm`, and
  `Finset.sum_mul_sum`.
- For extensional structures, use the relevant `ext` lemma and discharge entrywise goals.
- For matrices, prefer `Matrix.ext` and `Matrix.mul_apply`; check `trace` and `conjTranspose`
  lemmas.

## 3. Domain-specific targets

- **Gates / unitaries**: `U * U† = 1`, `U† * U = 1`, determinant modulus, tensor-product
  unitaries.
- **Phase kickback / Fourier**: controlled-phase action on basis states, `QFT` matrix
  entries, normalization.
- **Partial trace**: `partialTrace (ρ ⊗ σ) = ρ * trace σ` (with the correct subsystem
  order), `trace (partialTrace ρ) = trace ρ`.
- **Choi / Kraus**: `choi (krausMap K) = Σ ...`, CP iff Choi PSD, TP iff partial trace
  condition.
- **Channels**: composition, identity, tensor product, unitary conjugation.
- **Entropy / fidelity**: definitions on finite-dimensional states, positivity,
  normalization, data-processing statements only if the project provides them.

## 4. Compiler-guided repair

Run:

```bash
lake env lean TARGET.lean
```

Repair the **earliest meaningful diagnostic**, not the last one. Keep a last-good scratch
copy. Common repairs:

- missing instance argument → provide it explicitly or add a local `letI`;
- coercion mismatch → insert `↑`, `Subtype.val`, or the project's coercion lemma;
- tensor index order → rewrite with `TensorProduct.assoc` / `comm` before `simp`;
- finite-sum mismatch → `Finset.sum_congr` with an explicit pointwise proof;
- `simp` loop → restrict with `simp only [...]`;
- extensional goal → `ext i j; simp`.

If `simp` or `exact?` is stuck, use the project's search helper:

```bash
./bench_tools/python bench_tools/lean_find.py KEYWORDS
```

## 5. Constraints

- Add no extra imports or axioms.
- Keep all changes in the original `Statement.lean`.
- Finish all holes; no `sorry`, `admit`, or `native_decide` unless the project allows it.
- Do not change the statement to make it provable.
- Leave the final verification to Comparator; local checks and trusted grading use
  separate project copies.

## 6. Common traps

- Changing the statement or a definition to fit the proof.
- Adding an axiom or an import that hides the missing lemma.
- Proving a propositionally equal but not definitionally equal form and failing the final
  `exact`.
- Ignoring the subsystem order in partial trace / Choi.
- Using `simp` with the whole lemma set and looping.
- Leaving a `sorry` that `lake build` accepts but Comparator rejects.
- Mixing local and trusted project copies.

## 7. Checklist

- [ ] Target and Definitions read; version/imports fixed.
- [ ] Underlying linear-algebra statement identified.
- [ ] Local lemmas compile.
- [ ] No extra imports or axioms.
- [ ] No `sorry`; all holes closed.
- [ ] `lake env lean TARGET.lean` succeeds.
- [ ] Comparator verification left to the frozen toolchain.
