# Changelog

## 0.4.6 — 2027-01-01

### Changed

- Explicit route admission: the `/endless-math-physics/api` route now declares
  `auth: 'required'` (existing same-origin check retained). This addresses DSH
  route-admission expectations and marketplace review feedback.

## 0.4.5 — 2027-01-01

### Changed

- Added DSH 0.4 support: `engines.dsh` now also accepts `0.4.0-rc.2` through `0.4.x`
  (`|| >=0.4.0-rc.2 <0.5.0-0`); tested on DSH 0.4.0-rc.2 and on frozen skill/both profiles.
  Existing DSH 0.2 / 0.3 support is unchanged.

## 0.4.4 — 2026-12-24

### Changed

- Added DSH 0.3 compatibility: `engines.dsh` now accepts `0.2.1-rc.5` through `0.2.x` and
  `0.3.0-rc.1` through `0.3.x` (`>=0.2.1-rc.5 <0.3.0-0 || >=0.3.0-rc.1 <0.4.0-0`); tested on DSH
  0.2.2-rc.5 and 0.3.0-rc.5.
- Migrated the metadata search tool to the DSH 0.3 tool registry: registration now follows the
  live Self-organizing skill switch instead of the removed `{ when }` option (main plugin and
  frozen math/tcs profiles).
- Added the arXiv technical-report link and discovery keywords. No behavior change.

## 0.4.3 — 2026-12-14

### Added

- Optional frozen profiles selected at process start with `ENDLESS_PROFILE=memory|skill|both` and
  `ENDLESS_SUITE=math|broken|tcs|prl` (both must be set; leave unset for normal desktop behavior).
  `skill` mounts the V12 standalone router; `both` mounts the V12 joint router; `memory` mounts no
  skill router. PRL uses a dedicated research instruction.
- `profiles/` in the package carries the selected V12 plugins and the 34 redistributable cards;
  `ENDLESS_V12_SKILLS` can point at an authorized complete 41-card library, and auxiliary usage for
  the profiles is recorded under `DSH_HOME/context-manager/profile-usage.jsonl`.
- Documentation for the environment switches and privacy notes in the README/README.zh.

### Notes

- Default behavior with `ENDLESS_PROFILE` unset is unchanged. The public package still ships only 34
  cards; the seven restricted cards are not redistributed, and results from the full 41-card library
  do not describe the reduced public library.

## 0.4.2 — 2026-12-14

### Changed

- Display name aligned with the December 2026 technical report: **Skill Router**.
- Added `RESULTS.md`, a per-plugin excerpt of the report's evaluation numbers and caveats. No runtime
  behavior changed.

## 0.4.1 — 2026-12-11

### Changed

- Display name is now **Math-Physics Skills** in the plugin metadata and market
  index. The npm package name `endless-math-physics`, bundle row ids, slash
  commands, routes, on-disk state paths, and the durable message source kind are
  unchanged.

## 0.4.0 — first public release

Extracted from the experimental, private `dsh-rsi` 0.3.1 bundle. The release
keeps only the self-organizing skill provider; the `rsi-memory` and
`rsi-capability` plugins were empty stubs and are not shipped.

### Added

- Public package identity: `endless-math-physics` (npm, MIT), bundle rows
  `endless-math-physics` (host entry) and `endless-math-physics-skill` (feature
  plugin).
- 34 bundled skills (`math` 5, `physics` 10, `shared` 12, `lean` 3,
  `_meta` 2, `_fallback` 1, `_router` 1).
- `/endless-skill` command: `status`, `list`, `usage`, `profiles`, `outcome`,
  `audit`, `evolve`.
- Optional **external math/physics pack bridge** for seven license-sensitive
  cards that are intentionally not bundled: `externalSkillDirs` plugin config
  (absolute or `~/...` paths), read-only scanning through the same provider,
  router index group with a third-party trust boundary note, `[external]`
  labels, bundled-wins duplicate protection, external-directory watching, and
  status reporting for configured directories and loaded external cards.
- Web sidebar panel reduced to the single self-organizing skill switch.
- `locale/en.json` metadata for the plugin manager, package icon, and a closed
  npm `files` payload.
- `NOTICE`, `THIRD_PARTY.md`, and `licenses/` with the upstream license texts
  required for the redistributed skill content.

### Changed

- Bundle/plugin/route/state/command identities now use the public name:
  - route prefix `/dsh-rsi/api` → `/endless-math-physics/api` (no old alias);
  - state dir `storages/dsh-rsi/` → `storages/endless-math-physics/`;
  - command `/rsi-skill` → `/endless-skill` (no old alias);
  - router skill `rsi-skill-router` → `endless-skill-router`;
  - provider `rsi-library` → `endless-library`;
  - search tool `rsi_skill_search` → `endless_skill_search`;
  - router message source kind `dsh-rsi-skill` → `endless-math-physics-skill`;
  - profile/route paths documented for migration in `README.md`.
- `SWITCHES` reduced from three switches to one; the panel shows a single row.
- Runtime UI, log, and command text translated to English; fixed corrupted
  dash/`régime` characters in the router and research skill cards.
- `dsh` engines pinned to `>=0.2.1-rc.5 <0.3`; Node `>=24.9.0`.
- `PROFILE.md` rewritten as implemented-vs-roadmap: the shipped profile store
  records `triggered/succeeded/failed` only. Attempt-level counters, assist
  counters, per-benchmark splits, and `lift` remain roadmap items.
- Third-party provenance corrected: imported cards now point at the shipped
  `licenses/` notices instead of a snapshot path outside the npm package.

### Removed

- Seven vendor-pack cards (`knot-invariants`, `graph-certificates`,
  `exact-operator-algebra`, `interval-verification`, `proof-construction`,
  `theoretical-physics-checks`, `physics-computational-verification`) were
  removed from the bundled library because the vendor pack declares no
  redistribution license for them. They are reachable only through the optional
  external pack bridge, and the pack owner's license governs them.
- The vendor snapshot (`third_party/`) and archived pre-production material
  (`_archive/`) were moved outside the publishable package; the npm payload
  carries no vendor or archived content, only the required license texts.
- The experimental `rsi-memory` and `rsi-capability` stub plugins and their rows
  are not shipped.

### Known gaps

- The external pack bridge serves cards from absolute filesystem paths; it is
  read-only and local, but the DSH skill provider does not sandbox those paths,
  so configure only directories you trust.
- Skill evolution remains proposal-only; there is no evaluator integration.
- The panel and command text are hardcoded English rather than routed through
  the Client locale service.
- 5 bundled cards still lack `whenToUse` (audit warnings only; pre-existing).
