---
name: graph-coding-geometry-search
description: Search for extremal graphs, codes, packings, designs, and geometric configurations with exact feasibility checks and certified bounds.
whenToUse: A problem asks for an extremal graph, a code, a packing, a design, a lattice configuration, or a discrete geometric construction.
tags: [graphs, codes, packings, designs, nauty, exact-search]
benchmarks: []
answer_form: explicit_object
access: either
evidence_standard: exact feasibility plus bound/certificate
phase: search
---

# Graph, coding, and geometry search

## 1. Enumerate canonical objects

- Graphs up to 7 vertices: `networkx.graph_atlas_g()`.
- Larger graphs with degree constraints: `nauty-geng` (`geng -c -d2 -D4 n`).
- Oriented graphs: generate undirected graphs, then orient edges (with degree checks).
- Codes: enumerate generator matrices in systematic form; quotient by code equivalence.
- Designs/packings: backtracking with symmetry breaking; use exact cover.

Always canonicalize before storing, or you will search isomorphic copies.

## 2. Model the extremal problem

Write:

```
maximize/minimize  metric(X)
subject to         property P(X)
```

Implement `P` and `metric` independently of the search. For graphs, check the property
with a direct algorithm (BFS/DFS, matrix rank, eigenvalue bounds). For codes, check the
minimum distance exactly.

## 3. Bounds

- Counting/averaging bound.
- Linear programming bound (Delsarte for codes/designs).
- Semidefinite/flag-algebra bound for graphs.
- Eigenvalue/interlacing bound.
- Discharging for planar/geometric problems.

The construction gives a lower bound; the proof gives an upper bound. Report both.

## 4. Geometric constructions

- Packings: start from lattices (A_n, D_n, E_8, Leech), then optimize.
- Kissing configurations: contact graphs, spherical codes.
- Circle/ sphere tangencies: solve polynomial systems exactly with Groebner bases or
  resultants; verify tangency by substitution.
- Designs: spherical designs from groups, then check moments.
- Polyhedra: vertex/face incidence, Euler characteristic, symmetry group.

## 5. Verification

- Rebuild the object from its serialization.
- Check every constraint from the definition.
- Compute the metric exactly.
- Compare with the baseline/bound.
- For a geometric object, check non-degeneracy (distinct points, positive radii, no
  coincident centers).

## 6. Traps

- Isomorphic duplicates inflating the search.
- Floating-point near-tangency counted as exact.
- A code that meets the distance bound but has a trivial construction.
- A graph that satisfies the property only after deleting a vertex.
- Forgetting the degree/regularity constraint.

## 7. Checklist

- [ ] Canonical enumeration.
- [ ] Independent property/metric checks.
- [ ] Construction explicit and verified.
- [ ] Matching bound or stated gap.
- [ ] Non-degeneracy checked.
- [ ] Serialization round-trips.
