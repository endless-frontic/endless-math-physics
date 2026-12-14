---
name: reproducibility-artifacts
description: Package a computational research result so it can be rerun from a clean directory, with environment capture, seeds, entrypoints, checksums, and a manifest.
whenToUse: A task asks for code, a reproduction, a figure, or a numerical result that another person or validator must be able to rerun.
tags: [reproducibility, environment, seeds, manifest, packaging]
benchmarks: []
answer_form: runnable_artifact
access: either
evidence_standard: clean-directory rerun with recorded environment
phase: deliver
---

# Reproducibility artifacts

A result that cannot be rerun is a claim, not a result. Package the minimum needed for an
independent rerun, and prove it runs from a clean directory.

## 1. Layout

```
project/
  README.md
  pyproject.toml | requirements.txt | environment.yml
  src/ or task*.py
  data/            (download script or small committed inputs)
  runs/<timestamp>/ (logs, figures, raw data)
  out/
  manifest.json
  smoke_test.sh
```

## 2. Capture the environment

- Python version, OS, CPU/GPU, CUDA.
- `pip freeze` or `uv.lock` / `conda env export`.
- Package versions for every imported scientific library.
- Any non-Python dependency (LaTeX, Sage, Julia, compiler).

## 3. Seed everything

```python
import random, numpy as np, torch
random.seed(0); np.random.seed(0); torch.manual_seed(0)
torch.use_deterministic_algorithms(True)
```

Record the seed in the run directory and the manifest. For Monte Carlo, record the number
of samples and the RNG.

## 4. One entrypoint

Provide a single command:

```bash
python run.py --config configs/base.yaml
# or
make reproduce
```

The entrypoint must:

- create its output directory;
- run the smoke test or fail loudly;
- write logs and figures to `runs/<timestamp>/`;
- print the key numbers;
- exit non-zero on a failed assertion.

## 5. Smoke test

A tiny-input version that runs in under a minute and exercises the full pipeline. Commit
it. If the smoke test fails, do not run the full job.

## 6. Manifest

```json
{
  "paper": {"id": "2604.15411", "version": "v1"},
  "code": {"entrypoint": "run.py", "commit": "..."},
  "env": {"python": "3.12", "numpy": "2.x", "qutip": "5.x"},
  "seeds": {"global": 0},
  "data": [{"path": "data/input.npz", "sha256": "..."}],
  "results": [{"path": "runs/.../fig2.png", "command": "..."}],
  "generated_at": "..."
}
```

## 7. Clean-directory verification

Copy the artifact to a fresh directory (or container), create the environment from the
lockfile, run the entrypoint, and compare the key numbers/figures. Record the result. If
you cannot do a full clean run, state exactly what was not verified.

## 8. Reporting

- Map each paper number/figure to an exact command.
- Report deltas and tolerances, not just "reproduced".
- Mark partial/failed claims with the closest achieved value.
- Never replace a failed reproduction with a plausible number.

## 9. Checklist

- [ ] Environment captured.
- [ ] Seeds recorded.
- [ ] Single entrypoint.
- [ ] Smoke test passes.
- [ ] Manifest with hashes.
- [ ] Clean-directory run attempted or its absence stated.
- [ ] Results table maps claims to commands.
