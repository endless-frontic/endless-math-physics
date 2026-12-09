---
name: paper-and-literature-mining
description: Find, fetch, parse, and cite research papers with provenance, preferring exact LaTeX source and pinned versions over PDF text extraction.
whenToUse: A research task needs literature retrieval and its access mode is open_book.
tags: [arxiv, literature, pdf, latex, provenance, citation]
benchmarks: []
answer_form: sourced_evidence
access: open_book
evidence_standard: pinned source with file/line provenance
phase: research
---

# Paper and literature mining

Every extracted number or equation must carry provenance: paper id + version, file, and
line or equation label. If it cannot be traced, it is a hypothesis, not a result.


## 0. Access policy

Follow the task's retrieval policy before fetching anything:

- If the task is closed-book, do **not** fetch, open, or search for the source paper,
  its abstract, cached copies, or any evaluation/evaluator/answer file. Work from the
  prompt only.
- Never read reference answers, gold files, grading data, old submissions, or another task's output.

## 1. Resolve and pin

- Normalize the arXiv id and **always pin the version**: `2604.15411v1`, not
  `2604.15411`.
- arXiv serves the latest version by default; v1 and v3 can differ in a theorem.
- Record `{id, version, urls, sha256, fetched_at}` in a manifest.

## 2. Prefer exact source, then HTML, then PDF

1. **LaTeX source** `https://arxiv.org/src/{id}vN` (tar.gz). Equations are exact, macros
   are visible, theorem environments are preserved. This is the exact source text, when access is permitted.
2. **HTML** `https://arxiv.org/html/{id}vN` (LaTeXML) when available; better than OCR for
   equations and tables.
3. **PDF** only when the first two are unavailable. Use a layout-aware extractor
   (Marker, MinerU) rather than raw text extraction; two-column papers interleave.

```bash
curl -L -o paper.tar.gz https://arxiv.org/src/2604.15411v1
tar xzf paper.tar.gz -C paper_src
grep -R "begin{equation}" paper_src | head
```

## 3. Metadata and search APIs

- **arXiv Export API**: `https://export.arxiv.org/api/query?search_query=...&id_list=...`;
  max 30000 results, 3 s between calls, indexes once per day. Use `id_list` for exact
  papers, `all:`/`ti:`/`abs:`/`cat:` for search. Cache results.
- **Semantic Scholar**: `/graph/v1/paper/search`, `/paper/{id}/citations`,
  `/paper/batch` (<=1000 ids), `/snippet/search` for quoted evidence. Unauthenticated
  rate limit ~1 rps; back off on 429.
- **OpenAlex**: `api.openalex.org/works?filter=from_publication_date:...`,
  `per_page=100`, cursor paging, no key. Abstracts are inverted indexes; reconstruct by
  sorting `(word, position)`.
- **Crossref**: deterministic DOI and venue metadata; weaker on abstracts.

Record the exact query/filter string in the artifact so the search is replayable.

## 4. Triage a paper in five minutes

1. Metadata (title, authors, venue, date).
2. Abstract.
3. Last paragraph of the introduction (the claims).
4. Conclusion.
5. The 1-3 display equations the claims depend on.
6. Reproducibility scorecard: code link? data link? seeds? tolerances? hyperparameters?
7. Write a 10-line card: claim, method, key equation, evidence, reproducibility.

Do not read the methods until a claim needs it.

## 5. Extract equations with verification

- Prefer `.tex`; else Marker JSON blocks with bounding boxes.
- Re-render each extracted equation and compare with the PDF crop.
- Check every symbol is defined; an undefined symbol is an extraction bug or a paper
  omission.
- Check dimensions and limiting cases.
- Flag equations containing `\text{...}`, `???`, or missing delimiters.

## 6. Citation discipline

- Cite only papers you actually fetched or whose metadata you verified.
- Never invent a citation, theorem number, or author.
- A remembered result is a hypothesis; check its exact hypotheses before using it.
- For a claim from a paper, quote the sentence and give the section/equation.

## 7. Reproduction workflow

1. Extract the claims table: number, setting, tolerance.
2. Decompose into 3-8 near-independent subtasks.
3. For each: input, method, expected output type, tolerance.
4. Build a toy-input smoke test; run it before scaling.
5. Log command, environment, seed, runtime.
6. Compare to the paper within tolerance; report deltas, never overwrite with your value.
7. Mark each claim reproduced / partial / failed with an evidence path.

## 8. Failure modes

- Unpinned arXiv version.
- PDF text order corrupted (two-column interleaving).
- Garbled text layer or silently dropped pages; count pages in vs out.
- Fabricated citation or result.
- Using a post-cutoff search to answer a pre-cutoff question.
- Extracting an equation without its notation table.

## 9. Checklist

- [ ] Paper id and version pinned.
- [ ] Source/HTML/PDF route recorded.
- [ ] Hashes and timestamps in a manifest.
- [ ] Every number/equation has file/line or equation-label provenance.
- [ ] Citations verified against fetched metadata.
- [ ] Search filters recorded.
