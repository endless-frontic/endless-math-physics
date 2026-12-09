---
name: extremal-construction
description: Find the exact extremal constant or bound in a research-math question by brute-forcing tiny objects, extracting the pattern, constructing a family, and certifying tightness.
whenToUse: The question asks for a best-possible constant, maximum/minimum size, infimum/supremum, or exact extremal value, especially when a trivial bound is obvious and the intended answer is better.
tags: [extremal, brute-force, construction, tightness, combinatorics]
benchmarks: []
answer_form: exact_value
access: either
evidence_standard: matching lower and upper bound with certified construction
phase: solve
---

# Extremal construction

Many closed-book research mathematics questions ask for an exact extremal constant. The winning move is not
literature recall; it is **enumerate the smallest objects that could violate the trivial
bound, compute the ratio, and read off the extremal value**. Then certify it.

## 1. Identify the extremal form

Rewrite the question as:

```
minimize/maximize  f(X)
subject to         X in class C, |X| = n
```

Examples:

- minimum feedback vertex set over oriented graphs with max degree 4, divided by `n`;
- maximum cop number over graphs on 13 vertices with independence number < 4;
- maximum number of circles tangent to three conics;
- best packing density in dimension `d`.

Write down the trivial bound and the object that attains it. The intended answer is
usually strictly better, so the trivial object is a decoy.

## 2. Brute force the smallest cases

For `n = 1, 2, 3, ...` up to the largest feasible size:

1. enumerate all objects in the class (use canonical forms to avoid isomorphic copies);
2. compute the extremal value exactly;
3. divide by `n` or normalize as the question requires;
4. look for a pattern: constant, rational, algebraic number, sequence.

Tools:

- `networkx.graph_atlas_g()` for all graphs up to 7 vertices;
- `geng`/`nauty` for larger graphs with degree constraints;
- `itertools.combinations` + exact checks for small matrices/codes;
- OR-Tools CP-SAT for constrained search;
- exact `fractions.Fraction` for ratios.

If `n = 7` gives `3/7` and `n = 5` gives `2/5`, the answer is likely the larger-`n`
value, with the small case as the trivial decoy.

## 3. Extract the construction

When the brute-force optimum appears at a specific object, inspect it:

- is it a known family (complete graph, incidence graph, Cayley graph, blow-up,
  projective plane, Paley graph)?
- does it generalize to a family indexed by `n`?
- what is the ratio in the limit?

Write the construction explicitly, with exact parameters. If the object is a graph, give
the adjacency list or a rule; if it is a matrix, give the entries or the formula.

## 4. Certify the lower bound

- Verify the construction satisfies every hypothesis (degree, primitivity, distinctness,
  non-degeneracy).
- Compute the extremal quantity exactly.
- Show it attains the claimed value; a numerical near-attainment is not enough.

## 5. Certify the upper bound

The hard direction. Options:

- a counting/averaging argument;
- a discharging argument;
- a known theorem with matching hypotheses;
- a linear-programming or semidefinite-programming bound (flag algebras, Delsarte);
- a reduction to a finite check (then actually run the check).

If you cannot prove the upper bound, still give the construction and state the gap
explicitly. An exact lower bound plus a matching conjecture is a strong answer; a
fabricated proof is not.

## 6. Avoid the classic traps

- **Trivial bound trap**: the naive object attains a weaker constant; the true answer
  needs a special construction.
- **Small-`n` trap**: the pattern at `n = 3` may not persist; check at least two sizes.
- **Normalization trap**: the question may ask for the ratio, the total, or the sum of
  indices; re-read.
- **Attainment trap**: a bound may be a supremum not attained; the question may ask for
  the infimum.
- **Degenerate-object trap**: exclude empty graphs, zero matrices, coincident points, and
  other objects that make the quantity trivially extremal.

## 7. Worked pattern

Question: "For oriented graphs with maximum degree at most 4, what is the infimum `c` such
that every such graph on `n` vertices has a feedback vertex set of size at most `c n`?"

1. Trivial construction: `K_5` oriented, `fvs = 2`, `n = 5`, ratio `2/5`.
2. Search `n = 6, 7` with degree ≤ 4; a 7-vertex 4-regular oriented graph gives
   `fvs = 3`, ratio `3/7 < 2/5`.
3. Check `n = 8, 9`; no ratio below `3/7` appears.
4. Conjecture `c = 3/7`; prove the upper bound or cite the matching theorem.
5. Answer `3/7`, with the 7-vertex construction.

## 8. Checklist

- [ ] Extremal form and trivial bound written down.
- [ ] Small cases enumerated exhaustively with canonical forms.
- [ ] Pattern checked at more than one size.
- [ ] Construction explicit and verified.
- [ ] Upper bound proved or the gap stated.
- [ ] Normalization and attainment checked.
- [ ] Final answer exact, in the requested format.
