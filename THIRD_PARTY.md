# Third-party provenance and license obligations

The bundled skill library is not a single-author work. This file records where
the non-original content came from, what license applies to it, and which notice
texts ship inside the npm package.

## What is in the npm package

Only required license/notice material travels in the tarball:

- `NOTICE` — summary attribution.
- `THIRD_PARTY.md` — this file.
- `licenses/` — full upstream license texts:
  - `MIT-K-Dense-AI-scientific-agent-skills.txt`
  - `Apache-2.0-leanprover-skills.txt`
  - `CC-BY-4.0-LeanAutoformalizationSkills.txt`
  - `Apache-2.0-PyMC-declared-reference.txt`

The package contains **no** vendor skill-pack snapshot and no archived
pre-production material. Skill cards installed outside this package through the
optional `externalSkillDirs` bridge are supplied by the user, never by this
package, and are not present in the tarball.

## Bundled cards curated from upstream repositories

Five cards in `skills/` are curated summaries of upstream skills. Each card's
`## Provenance` section links the pinned upstream revision.

| Skill | Upstream repository | Commit | License | Shipped notice |
|---|---|---|---|---|
| `qutip` (physics) | K-Dense-AI/scientific-agent-skills | `ec59a29` | MIT | `licenses/MIT-K-Dense-AI-scientific-agent-skills.txt` |
| `units-uncertainty` (physics) | K-Dense-AI/scientific-agent-skills | `ec59a29` | MIT | same |
| `bayesian-modeling` (shared) | K-Dense-AI/scientific-agent-skills (`pymc` card) | `ec59a29` | MIT; PyMC documentation reference is Apache-2.0 | MIT text + `licenses/Apache-2.0-PyMC-declared-reference.txt` |
| `lean-proof` (lean) | leanprover/skills | `7d3da02` | Apache-2.0 | `licenses/Apache-2.0-leanprover-skills.txt` |
| `lean-statement-audit` (lean) | scottnarmstrong/LeanAutoformalizationSkills | `1837b95` | CC-BY-4.0 | `licenses/CC-BY-4.0-LeanAutoformalizationSkills.txt` |

These cards are curated summaries, not verbatim copies. The
`lean-statement-audit` card is a rewritten, condensed version of the original
(CC-BY-4.0 requires that modifications be indicated); attribution to the original
author and repository is given here and in the card itself. Exact source URLs and
SHA-256 values are recorded in the build workspace's private vendor snapshot,
which is not distributed. The remaining bundled cards are original to this
project.

## Vendor-pack cards: NOT redistributed

The following seven cards previously copied from `math-physics-research-pack-v2`
are **not bundled** in this package:

math: `knot-invariants`, `graph-certificates`, `exact-operator-algebra`,
`interval-verification`, `proof-construction`;
physics: `theoretical-physics-checks`, `physics-computational-verification`.

The vendor pack marks these cards `source.kind: original-local` and declares no
package-level or per-card license, so this package cannot redistribute them.
Evidence copies and the unmodified vendor snapshot are kept **outside** the
publishable tree (the build workspace's `release/_private/` directory) for audit
only; they are not part of the package or its repository artifacts.

### Optional external pack bridge

Users who have the pack from its owner can configure absolute (or `~/...`)
directories on the skill plugin:

```yaml
config:
  externalSkillDirs:
    - '~/math-physics-research-pack-v2/library'
```

Behaviour:

- the plugin walks each configured directory for `**/SKILL.md` and serves those
  cards through the same read-only skill provider (no network, no writes, no
  command execution);
- bundled skills win duplicate names and a warning is logged;
- the router lists external cards in a separate
  `external math/physics pack (not bundled)` group behind an explicit trust
  boundary note;
- the pack owner's license governs the external files. This package claims no
  license over them and provides no warranty.

Without the pack, those seven skill names are simply unavailable and the router
does not mention them.

## Original content

The plugin code (`index.js`, `client.js`, `lib/`, `plugins/`), the remaining 29
bundled skill cards (including the router), and the documentation in this
repository are original work released under the MIT license (see `LICENSE`).
