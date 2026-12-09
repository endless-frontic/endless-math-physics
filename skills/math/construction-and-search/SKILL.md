---
name: construction-and-search
description: Build and improve explicit discrete mathematical objects (matrices, packings, codes, graphs, configurations) that must satisfy constraints and beat a baseline metric.
whenToUse: The answer is a construction or optimization object rather than a formula, a validator checks feasibility and a metric, or the task asks to improve a best-known bound.
tags: [construction, optimization, cp-sat, local-search, combinatorics]
benchmarks: []
answer_form: explicit_object
access: either
evidence_standard: independent validator plus metric comparison
phase: solve
---

# Construction and search

research mathematics constructions are validatord by a deterministic validator: all constraints must
hold and the metric must strictly improve the baseline. Search quality matters, but
**feasibility and exact serialization matter more**.

## 1. Read the contract from the validator

Extract:

- exact input schema (dict keys, list vs tuple, integer vs float);
- every constraint, including non-degeneracy, distinctness, symmetry, and boundary
  conditions;
- the metric key, its direction (minimize/maximize), and the baseline value;
- any maximum size or runtime limit.

Run the validator on a trivial candidate to learn its failure messages. If the validator
is not available, re-implement it from the definition and keep the two implementations
separate.

## 2. Model the search

Choose the formulation before choosing the solver:

| Structure | Formulation |
|---|---|
| binary/selection with linear constraints | ILP / CP-SAT |
| permutation, assignment, scheduling | CP-SAT / min-cost flow |
| graph object with local constraints | backtracking + symmetry breaking |
| continuous parameters | nonlinear programming / local search |
| metric with cheap incremental evaluation | simulated annealing / hill climbing |
| exact cover / tiling | DLX / SAT |

For CP-SAT (OR-Tools):

```python
from ortools.sat.python import cp_model
model = cp_model.CpModel()
x = [model.NewBoolVar(f'x{i}') for i in range(n)]
model.Add(sum(x) == k)
model.Maximize(sum(w[i] * x[i] for i in range(n)))
solver = cp_model.CpSolver()
solver.parameters.max_time_in_seconds = 300
status = solver.Solve(model)
```

Use exact integer arithmetic for the objective whenever the validator uses exact
arithmetic. A floating-point objective can rank candidates differently from the
validator.

## 3. Symmetry breaking

Most construction search spaces are dominated by symmetry. Break it:

- fix the first row/column, or the first vertex's neighborhood;
- canonicalize graphs with `nauty`/`pynauty`;
- quotient by the automorphism group when enumerating;
- for matrices, fix the first row and column, or use a lexicographic constraint.

Without symmetry breaking, the search wastes most of its time on isomorphic copies.

## 4. Incremental improvement

Keep a best-feasible object on disk. Every iteration:

1. propose a local change (swap, flip, move, add/remove);
2. repair feasibility if needed;
3. evaluate the metric exactly;
4. accept if better, or with a temperature schedule for annealing;
5. log the metric and the object hash.

For constructions with a hard feasibility core, use a two-level search: a CP-SAT/SAT
model for feasibility, and a local search for the metric.

## 5. Verify independently

Write a second script that:

- loads the serialized answer;
- checks every constraint from the definition (not from the search code);
- recomputes the metric;
- compares to the baseline with the correct direction and strictness.

If the validator is available, run it too. A candidate that passes your checker but fails
the validator is a serialization or convention bug.

## 5.5 Uniform bounds for a family

When the task asks for an upper bound on a **supremum over a family** (for example a
maximal operator constant over all step functions `h`):

- one candidate's lower bound does not prove the supremum;
- produce a uniform upper bound over the whole family (Lipschitz/compactness argument,
  interval branch-and-bound, or an exact inequality);
- separately produce a candidate whose ratio gives the matching lower bound;
- keep the two directions labelled: `sup <= U` and `candidate >= L`, with `U` and `L`
  close enough to meet the target;
- a grid scan only supports the lower bound; say so explicitly.

## 6. Serialize exactly

- Convert NumPy integers/floats to Python `int`/`float`.
- Use lists, not tuples, if JSON is involved.
- Avoid `NaN`, `Infinity`, and complex numbers unless requested.
- Round-trip: `json.loads(json.dumps(answer)) == answer`.
- Keep the object small enough to embed; if huge, the validator may accept a compressed
  or generated form only if documented.

## 7. Common construction families

- **Hadamard matrices**: Paley constructions, Sylvester doubling, Williamson; check
  order and orthogonality exactly.
- **Packings / kissing numbers**: candidate configurations from lattices, then local
  optimization; verify minimum distance exactly.
- **Codes**: greedily extend, then local search; check minimum distance and size.
- **Graphs**: start from known extremal families, then edge swaps; check the property
  with an independent routine.
- **Latin squares / MOLS**: cyclic constructions, then trades; check all symbols.
- **Autocorrelation / uncertainty**: optimize a signed step function; verify the
  inequality with interval arithmetic.

## 8. Failure modes

- Optimizing the wrong metric or direction.
- A construction that satisfies a relaxed constraint but not the stated one.
- Returning floats where exact integers are required.
- Search code and validator sharing the same buggy helper.
- Overfitting to the validator's examples instead of the definition.
- Spending the whole budget on a huge object when a small extremal one exists.

## 9. Checklist

- [ ] Validator contract extracted and restated.
- [ ] Independent feasibility checker written.
- [ ] Metric computed exactly, direction and baseline confirmed.
- [ ] Symmetry broken.
- [ ] Best object persisted with its metric.
- [ ] Serialization round-trips.
- [ ] Validator (or independent checker) passes from a clean process.
