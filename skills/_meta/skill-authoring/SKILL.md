---
name: skill-authoring
description: Author or revise a skill in the bundled library: trigger-shaped description, bounded body, explicit procedure and checks, provenance, and near-miss tests.
whenToUse: Adding a new skill, rewriting a skill that failed, or turning a repeated workflow into a reusable skill.
tags: [meta, skill-authoring, evals, description, provenance]
benchmarks: []
answer_form: skill_file
access: either
evidence_standard: trigger tests plus a with/without check
phase: author
---

# Skill authoring

A skill is a **trigger contract plus a procedure**, not an essay. The description decides
whether the skill is ever used; the body decides whether it helps.

## 1. Frontmatter

```yaml
---
name: kebab-case-name          # must equal the directory name
description: What it does and when to use it, in third person, <= 1024 chars.
whenToUse: The concrete task situations that should trigger it.
tags: [domain, technique, evaluation]
benchmarks: []
answer_form: closed_form
evidence_standard: analytic derivation plus 50-digit check
phase: solve
---
```

Rules:

- `name` is lowercase, hyphenated, unique, and matches the folder.
- `description` contains the domain tokens and the symptoms a model would see in the
  prompt, not just the capability name. Models under-trigger; be specific.
- `whenToUse` lists contexts, including ones where the user does not name the evaluation.
- Do not put evaluation answers, constants, or time-sensitive claims in the skill.

## 2. Body

- Start with the output contract and the first action.
- Use numbered procedures, not prose.
- Put the decision rules and failure modes near the top.
- Include exact commands/code only where fragile.
- Keep the body under ~500 lines; move long material to `references/` and scripts to
  `scripts/`.
- Every claim about the evaluation must be traceable to the task contract or a source.

## 3. Trigger tests

Write 20 queries:

- 8-10 should fire (including paraphrases that do not name the evaluation);
- 8-10 near-misses that should **not** fire (same topic, different answer form).

Run the router on them. If the skill fires on near-misses, tighten `whenToUse` or merge it
with the overlapping skill. If it misses should-fire queries, add the symptom words.

## 4. With/without check

For 3-5 representative tasks, compare:

- no skill;
- this skill loaded.

Score correctness, completeness, and tokens. A skill that does not improve the result, or
that increases wrong-skill anchoring, should be revised or retired. Do not keep a skill
because it is well written.

## 5. Provenance

Record in the skill or its `CHANGELOG.md`:

- source (paper, repo, evaluation, local failure);
- version and date;
- what was verified locally;
- known limitations.

## 6. Versioning

- `metadata.version` in semver.
- Immutable content hash for the active version.
- Keep the last few versions; index only the active one.
- A `candidate` skill stays out of the router index until it passes the trigger and
  with/without checks.

## 7. Checklist

- [ ] Name matches directory.
- [ ] Description has what + when + symptoms.
- [ ] `whenToUse` includes non-obvious triggers.
- [ ] Body has a procedure and a verification checklist.
- [ ] No evaluation leakage.
- [ ] Trigger tests and a with/without check recorded.
- [ ] Version, date, provenance.
