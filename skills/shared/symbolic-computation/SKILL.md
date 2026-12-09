---
name: symbolic-computation
description: Use computer algebra to derive, simplify, and verify exact expressions, with explicit assumptions and independent checks instead of trusting simplify().
whenToUse: A derivation involves algebra, series, limits, differential equations, or special functions, or an exact identity needs verification.
tags: [sympy, symbolic, algebra, series, limits, verification]
benchmarks: []
answer_form: symbolic_derivation
access: either
evidence_standard: explicit assumptions plus independent numerical or symbolic check
phase: derive
---

# Symbolic computation

Computer algebra is a derivation assistant, not an oracle. `simplify` returning 0 is
evidence; it is not a proof unless you know the assumptions and branch cuts.

## 1. Declare assumptions

```python
import sympy as sp
x = sp.symbols('x', real=True, positive=True)
n = sp.symbols('n', integer=True, positive=True)
```

Without assumptions, SymPy cannot cancel `sqrt(x**2)`, choose a branch of `log`, or
decide convergence. State the domain in the answer too.

## 2. Build the expression exactly

- Use `sp.Rational(1, 3)`, not `0.333`.
- Use `sp.pi`, `sp.E`, `sp.I`, `sp.oo`.
- Keep parameters symbolic as long as possible; substitute numbers late.
- For roots, use `sp.sqrt`, `sp.root`, not floats.
- For special functions, use `sp.gamma`, `sp.zeta`, `sp.polylog`, `sp.elliptic_k`,
  `sp.hyper`.

## 3. Manipulate with intent

| Goal | Function |
|---|---|
| combine fractions | `sp.together`, `sp.cancel` |
| expand products | `sp.expand` |
| factor | `sp.factor`, `sp.factorint` |
| simplify with assumptions | `sp.simplify`, `sp.trigsimp`, `sp.powsimp` |
| partial fractions | `sp.apart` |
| series | `sp.series`, `sp.aseries` |
| limit | `sp.limit` |
| solve | `sp.solve`, `sp.solveset` |
| ODE | `sp.dsolve` |
| sum | `sp.summation` |
| integral | `sp.integrate` |
| identity test | `sp.simplify(lhs - rhs)`, `sp.trigsimp(...)` |

## 4. Verify, do not trust

Three independent checks:

1. **Random substitution.** Substitute several rational values for the symbols and
   evaluate both sides at high precision (`mpmath`). A true identity holds for all.
2. **Series/limit check.** Expand both sides; compare the first few terms. Check the
   limit at a boundary.
3. **Structural check.** Does the result have the right dimensions, symmetries, poles,
   branch points, and asymptotic behavior?

For an identity involving special functions, use known functional equations and a
numerical check at two parameter points.

## 5. Branch cuts and principal values

- `log`, `sqrt`, `acos`, `atanh`, `polylog` have branch cuts; SymPy's simplification may
  assume the principal branch.
- State the branch in the answer.
- Check both sides numerically just above and below the cut if the problem is sensitive.
- For real problems, declare `real=True` and verify the result stays real.

## 6. Common traps

- `simplify` returning a different but equivalent form; compare numerically, not
  structurally.
- `solve` dropping solutions or returning extraneous ones; substitute back.
- `integrate` returning an unevaluated integral; that is not a closed form.
- `series` at the wrong expansion point; check the order and the remainder.
- Assuming `0**0`, `oo - oo`, or `0 * oo` is defined.
- Using a floating constant inside an exact derivation.

## 7. Checklist

- [ ] Assumptions declared and stated.
- [ ] Exact rational/symbolic inputs.
- [ ] Result checked by random substitution at high precision.
- [ ] Series/limit behavior checked.
- [ ] Branch cuts and domains addressed.
- [ ] No unevaluated integral/series/root object in the final answer.
