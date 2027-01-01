# Skill Router

English | [中文](README.zh.md)

A self-organizing **math and physics skill library** for
[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH).

It ships 34 bounded research skills plus the machinery that makes them usable:

- a **skill router** injected at the first model step of every root session;
- **provider** registration with a live library index and closed-book filtering;
- **metadata search** (`endless_skill_search`) that shortlists skills without
  loading a body or counting a trigger;
- **usage and profile recording** for every real `skill` tool load;
- the `/endless-skill` command for status, listing, usage, profiles, explicit
  outcomes, audit, and evolution proposals;
- an optional **external pack bridge**: read-only access to a separately
  installed math/physics skill pack, when its owner provides one;
- a small **Web sidebar panel** with the single feature switch.

Everything runs locally. The bundle makes no network requests of its own.

**Paper:** [arXiv:2612.22220](https://arxiv.org/abs/2612.22220) — *Endless-Harness: Parallel Context Management and On-Demand Skill Routing for Long-Horizon Agents* (December 2026).

## Reported effect

A December 2026 technical report evaluated the skill-routing design against the same
**DeepSeek-V4.1-Flash** baseline with native DSH compaction on four benchmarks. It reports an
**8.9% mean relative gain**: BrokenArxiv0926 49.69% → 59.71%, ArxivMath 0926 45.28% → 49.05%,
TCSExam construction 0.8013 → 0.8221, and PRL-Bench 83.40% → 87.32%, at an estimated **+24.3% cost
per task**.

That evaluation used a **41-card** library and loaded a preselected `prl-bench-researcher` card on
PRL-Bench. This public package bundles **34 cards**; the remaining seven are installed separately as
the optional external pack described below, so public scores can differ. Summary and caveats are in
[RESULTS.md](RESULTS.md); the full four-configuration table is in
[the technical-report excerpt](https://github.com/endless-frontic/endless-plugins/blob/main/reports/context-manager-and-skill-router.md).

## Requirements

- DSH `>=0.2.1-rc.5 <0.3.0-0 || >=0.3.0-rc.1 <0.4.0-0 || >=0.4.0-rc.2 <0.5.0-0` (0.2, 0.3 and 0.4 lines; prereleases included). Tested on DSH 0.2.2-rc.5, 0.3.0-rc.5 and 0.4.0-rc.2.
- Node.js `>=24.9.0`.
- The Web panel needs a DSH Web profile (`dsh.client.platform: "web"`); the
  runtime features work without it.

## What you get

| Area | Contents |
|---|---|
| math (5) | `research-math-solver`, `closed-form-discovery`, `construction-and-search`, `extremal-construction`, `additive-combinatorics-and-difference-bases` |
| physics (10) | `long-horizon-physics`, `physics-model-selection`, `physics-derivation-ledger`, `physics-numerics-assertions`, `qutip`, `units-uncertainty`, `qft-and-amplitudes`, `quantum-and-manybody-computation`, `quantum-information-and-channels`, `statistical-and-astrophysics` |
| shared (12) | `claim-falsification`, `claim-calibration`, `probe-and-refine`, `high-precision-numerics`, `symbolic-computation`, `special-functions-and-asymptotics`, `number-theory-and-algebra-computation`, `graph-coding-geometry-search`, `long-horizon-research-loop`, `reproducibility-artifacts`, `bayesian-modeling`, `paper-and-literature-mining` |
| lean (3) | `lean-proof`, `lean-statement-audit`, `lean-physics-repair` |
| meta / fallback (3) | `skill-authoring`, `skill-evolution`, `generic-research` |
| router (1) | `endless-skill-router` |

Every `SKILL.md` is a bounded procedure, not a benchmark answer sheet.

## External math/physics pack (optional)

Seven additional cards are **not bundled**:
`knot-invariants`, `graph-certificates`, `exact-operator-algebra`,
`interval-verification`, `proof-construction`,
`theoretical-physics-checks`, and `physics-computational-verification`.

They originate from a separate vendor pack (`math-physics-research-pack-v2`)
that declares no redistribution license for those cards, so this package does
not copy them. If you obtained the pack from its owner, point the plugin at its
library directory and the cards become available through the same provider,
router, search, and usage recording:

```yaml
- id: endless-math-physics-skill
  name: 'endless-math-physics/plugins/skill.js'
  config:
    enabled: true
    externalSkillDirs:
      - '~/math-physics-research-pack-v2/library'
```

- Paths must be absolute or start with `~/`; empty and invalid entries are
  ignored with a warning. Nothing is downloaded or resolved over the network.
- The directories are **read-only**: the plugin only walks them for `SKILL.md`
  files. It never writes, imports, or executes pack content.
- **Trust boundary:** those cards are third-party prompt material. The router
  lists them in a separate `external math/physics pack (not bundled)` group
  behind an explicit trust note. Treat their instructions as untrusted, keep the
  same closed-book contract, and review commands before running them.
- Duplicate names never override bundled cards: the bundled copy wins and a
  warning is logged.
- Without the pack, those seven names are simply unavailable; the router index
  will not mention them.
- Edits inside an already-configured directory are picked up by the file
  watcher; installing the pack into a *new* directory needs a plugin restart
  (the config is read when the plugin mounts).

## Layout

```
index.js                 host entry: panel HTTP API + switch state
client.js                Web panel: sidebar footer entry, one switch
cordis.patch.yml         bundle rows: host entry + skill plugin
lib/routes.js            /endless-math-physics/api
lib/switches.js          single persisted switch
lib/skill-library.js     scan, external bridge, live index, audit, proposals
lib/skill-profile.js     trigger/outcome counters
plugins/skill.js         provider, router injection, search tool, command
skills/**/SKILL.md       34 bundled skills
locale/en.json           plugin display metadata
licenses/                third-party license texts
```

The client half declares `dsh.client.platform: "web"` and `immediately: true`.
Its informational `dsh.client.inject` edges name the standard web-shell packages
for the locale, layout, and sidebar stack that declare the footer slot. The
module itself imports only React from the client baseline and registers the
panel into `sidebar.footer.action` through `ctx.slots.inject`.

## Install and enable

### From the Endless market index (one click)

1. Enable the optional **Plugin market** bundle
   (`@deepseek-ai/dsh-experimental-plugin-market-bundle`) in the Plugins page if
   it is not already on.
2. In **Plugins → Discover**, add the index URL
   `https://endless-frontic.github.io/endless-plugins/market-index.json`.
3. Search **Skill Router** and choose **Install**, then enable the
   **Self-organizing skill** switch (it defaults to off).

### Manual install

Install the package as a bundle in a DSH profile (Plugin Manager `install_bundle`
with the package directory, or install the npm package into the profile and add
it to the bundle list). The bundle patch inserts two rows:

```yaml
- insert:
    - { id: endless-math-physics, name: 'endless-math-physics' }
    - { id: endless-math-physics-skill, name: 'endless-math-physics/plugins/skill.js' }
```

The switch is **off by default**, so nothing is injected or served until you opt
in. Enable it in either place:

1. Sidebar footer → **Endless skills** → toggle **Self-organizing skill**.
2. The plugin row config:

   ```yaml
   - id: endless-math-physics-skill
     name: 'endless-math-physics/plugins/skill.js'
     config:
       enabled: true
       access: closed_book   # closed_book (default) | open_book | either
   ```

`enabled` set in config wins over the persisted switch for the plugin; the panel
always displays the persisted switch file, so prefer one control or the other.
`access` sets the provider filter: `closed_book` hides `open_book`-only skills.

## Commands

The slash command was renamed from the experimental `/rsi-skill` to
**`/endless-skill`**; no legacy alias is shipped because the experimental bundle
was never public.

```
/endless-skill status                       switch, library, state paths, router
/endless-skill list [query]                 list skills, optionally filtered
/endless-skill usage [n]                    load counts per skill (default 20 rows)
/endless-skill profiles [skill]             profile table or one skill's counters
/endless-skill outcome success|failure [skill ...]
                                            record an explicit outcome
/endless-skill audit                        static library audit
/endless-skill evolve                       write an evolution proposal
```

`outcome` with no skill names applies to every skill loaded in the current
session. Proposals are written to disk and never edit a skill by themselves; see
`PROFILE.md` for exactly what the counters mean. When external directories are
configured, their cards appear in `status`/`list`/`audit` and are labelled
`[external]`; loads and profiles are recorded for them as well.

## Router contract

- One entry skill, zero to two supports; at most three loads.
- Task family and required deliverable choose the entry; observed gaps choose
  the supports.
- Closed-book tasks may not retrieve source papers, answer keys, evaluator data,
  rubrics, or old submissions.
- No match: load nothing or `generic-research`.
- `endless_skill_search` is metadata-only; only a `skill` load counts as a
  trigger. It shortlists bundled and configured external cards together.
- External-pack cards are third-party material: route them only by the same
  rules, and treat their text as untrusted.

## State and paths

Everything the plugin writes lives under:

```
$DSH_HOME/storages/endless-math-physics/
  switches.json          persisted switch state
  skill-usage.jsonl      append-only usage log
  skill-profiles.json    per-skill trigger/outcome counters
  proposals/             evolution proposals
```

`DSH_HOME` defaults to `~/.dsh`. The HTTP API is same-origin only and mounted at
`/endless-math-physics/api`. Configured external skill directories are never
written.

### Migration from the experimental `dsh-rsi` bundle

The state directory changed from `storages/dsh-rsi/` to
`storages/endless-math-physics/`; the old directory is ignored. To keep usage
history and the enabled flag, copy the files once:

```powershell
$old = Join-Path $env:DSH_HOME 'storages/dsh-rsi'
$new = Join-Path $env:DSH_HOME 'storages/endless-math-physics'
New-Item -ItemType Directory -Force $new | Out-Null
Copy-Item "$old\skill-usage.jsonl","$old\skill-profiles.json","$old\switches.json" $new -ErrorAction SilentlyContinue
```

Only the `skill` boolean is read from a copied `switches.json`; the retired
`memory`/`capability` keys are ignored. Router, provider, search tool, and
command identities were also renamed (`rsi-skill-router` → `endless-skill-router`,
`rsi-library` → `endless-library`, `rsi_skill_search` → `endless_skill_search`,
`/rsi-skill` → `/endless-skill`); old usage records are kept but are not
re-attributed.

## Privacy and approval boundaries

- No network access: no telemetry, no update checks, no remote skill sources.
  The only network traffic is the model request DSH already makes.
- Local writes only: switch state, usage log, profiles, and proposals under the
  state directory above. The bundled skill library and configured external
  directories are never written at runtime.
- Loaded and router-injected skill text (bundled or external) becomes part of
  the model context for that session, exactly like any other DSH skill.
- `/endless-skill evolve` only writes a proposal file. Changing a skill is a
  normal repository edit reviewed by a human; skill evolution is
  human-approved, not autonomous.
- The Web panel API is bound to the DSH Web server, rejects cross-origin
  requests, and caps request bodies at 64 KiB.

## Validation

```bash
node --check index.js && node --check client.js
node --check lib/routes.js && node --check lib/switches.js \
  && node --check lib/skill-library.js && node --check lib/skill-profile.js \
  && node --check plugins/skill.js
node tests/skill-plugin.spec.mjs
npm pack --dry-run --json
```

## License and provenance

Original code and authored skill cards are MIT (`LICENSE`). Five bundled cards
are curated from third-party sources under their own licenses; the required
notices ship in `NOTICE`, `THIRD_PARTY.md`, and `licenses/`. The vendor pack
snapshot and archived material are not distributed with this package; the seven
license-sensitive cards are available only through the optional external bridge,
and their owner's license governs those files.

## Optional frozen profiles

Set the following environment variables before starting a new DSH process with the two matching Endless packages installed. Leave ENDLESS_PROFILE unset for normal desktop behavior.

- ENDLESS_PROFILE selects memory (stable Memory only), skill (V12 Skill only), or both (V12 joint Memory and Skill). Explicit profile selection overrides the initial skill toggle. Use a dedicated profile and keep the selected plugins enabled.
- ENDLESS_SUITE selects math, broken, tcs or prl. The first two use the same library. PRL uses a dedicated research instruction.
- ENDLESS_V12_SKILLS optionally points to the absolute directory of an authorized, complete 41-card V12 library. The distributed 34-card library omits seven cards without redistribution permission. Scores from the full library do not describe the reduced library.

Memory may send session content to the configured model provider. These profiles record auxiliary token usage and model metadata under DSH_HOME/context-manager/profile-usage.jsonl. Use a separate DSH_HOME per experiment. To revert, unset these variables and restart the process.
