---
name: additive-combinatorics-and-difference-bases
description: Construct and optimize difference bases, sparse rulers, sum-difference sets, and additive-combinatorics objects with exact coverage checks and bounded searches.
whenToUse: A research mathematics task asks for a difference basis, a covering system, an additive-energy bound, or an extremal additive-combinatorics construction.
tags: [additive-combinatorics, difference-basis, sparse-ruler, construction, exact-search]
benchmarks: []
answer_form: explicit_object
access: either
evidence_standard: exact difference coverage plus metric comparison
phase: solve
---

# Additive combinatorics and difference bases

A difference basis `B ⊂ Z` for `{1,...,n}` is a set such that every `k <= n` is
`|a-b|` for some `a,b ∈ B`. The standard metric is `|B|^2/n`; the task is usually to beat
a verified upper bound.

## 1. Formalize before searching

- Domain: integers, allowed negative elements, `0 ∈ B` or not.
- Coverage: every `k` in `[1,n]`, or only a subset.
- Metric: `|B|^2/n`, `|B|`, or a weighted cost.
- Baseline: the exact value to beat and its direction.
- Validator: exact coverage, no duplicates required, output schema.

Write a coverage checker first:

```python
def covered(B, n):
    seen = set()
    for a in B:
        for b in B:
            d = abs(a - b)
            if 1 <= d <= n:
                seen.add(d)
    return len(seen) == n
```

For large `n`, use bitsets or a boolean array; O(|B|^2) is fine for moderate sizes.

## 2. Candidate families

- **Singer difference sets** from projective planes: perfect difference sets modulo
  `q^2+q+1`; lift to integers and truncate.
- **Bose–Chowla** constructions from finite fields.
- **Sparse rulers** and Wichmann rulers; known near-optimal rulers for moderate lengths.
- **Greedy** add the element covering the most missing differences.
- **Random restarts** with local repair: remove an element, re-cover, add a better one.
- **CP-SAT / ILP** for small `n`: binary `x_b`, coverage constraints for each `k`,
  minimize `Σ x_b` or a linearized `|B|^2/n`.

## 3. Search strategy

1. Build a feasible basis with a known construction or greedy.
2. Compute the metric and the uncovered set.
3. Improve with local search: swap one element, repair coverage, accept if the metric
   improves (or with annealing).
4. For a fixed `|B|`, maximize `n` covered; then increase `n` and repair.
5. Keep the best feasible `(n, B)` on disk.

## 4. Verification

- Recompute every difference from the serialized `B`.
- Check `1..n` coverage exactly, not by sampling.
- Recompute `|B|^2/n` and compare with the baseline.
- Check the output schema (`n` integer, `basis` list of integers).
- Run the task's validator if available.

## 5. Related objects

- **Sum-difference sets**: require both `a+b` and `|a-b|` coverage; the search is
  harder, use CP-SAT for small sizes.
- **Covering systems**: congruences rather than differences; exact cover/ILP.
- **Additive energy**: `E(A,B) = #{(a,b,a',b'): a+b=a'+b'}`; compute with a hash map,
  not a quadruple loop.
- **Sidon sets / B_h sequences**: greedy + modular constructions; verify the defining
  condition exactly.

## 6. Common traps

- Off-by-one in the covered range (`0..n` vs `1..n`).
- Allowing `a=b` and counting `0` as coverage.
- Using a probabilistic coverage estimate as a certificate.
- Optimizing `|B|` but reporting `|B|^2/n` with the wrong `n`.
- A construction that works modulo `m` but not over the integers after lifting.
- Forgetting that negative elements are allowed (or not) by the schema.

## 7. Checklist

- [ ] Coverage checker written independently.
- [ ] Baseline and direction confirmed.
- [ ] Feasible incumbent kept on disk.
- [ ] Exact coverage verified for the final `B`.
- [ ] Metric recomputed and compared.
- [ ] Output schema matches the task.
