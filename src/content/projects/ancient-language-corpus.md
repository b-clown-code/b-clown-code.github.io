---
title: A provenance-tracked corpus of ancient-language text
summary: A data pipeline that collects, catalogs and versions texts in Greek, Latin, Coptic, Akkadian and other ancient languages with hash-pinned manifests.
status: In progress
order: 7
area: ml
metric: "91.2M tokens in frozen V10 corpus"
tags: [Python, SQLite FTS5, PyTorch, tokenizers, data provenance]
visual: specimen
claims: [corpus-v10, corpus-v9, corpus-360m-run, corpus-retrieval, case-bf16, corpus-v9-languages, corpus-v10-browser]
---

## The problem

Ancient-language text is scattered across dozens of scholarly sources, each with its own format and licence. Training a model on it needs a corpus where every row can be traced to its source, licence problems can be removed later, and train and validation data cannot leak into each other.

## What was built

- **Catalog and inventory tools.** Corpus versions have deterministic manifests and checksums.
- **Versioned datasets.** Acceptance receipts record checks on corpus versions. When a source had to be excluded, a clean candidate could be rebuilt instead of patched.
- **Family-level split.** Train and validation are split by *text family*, so near-duplicate copies of one text can't land on both sides.
- **Hybrid retrieval.** A retrieval prototype that fuses lexical search (SQLite FTS5) with dense vectors.
- **Training stack.** A tokenizer and a pretraining pipeline for small decoder-only language models.

## Results

| Item | Value |
|---|---|
| Frozen corpus candidate (V10 r5) | 481,670 rows, 46.2M words and 91.2M tokens; unpublished |
| Retrieval pilot | Hybrid Recall@10 0.457, vs 0.307 lexical and 0.333 dense (35,000 passages; 120 answerable queries) |
| Largest earlier training run | 355.6M-parameter model trained to 360M tokens on V9, later continued to 750M tokens. Internal research only: V9 is not a release (see below) |

V9 (745.2M training tokens) and all models trained on it are restricted to internal research. Comparing the rights-pass clean total with the V9 word count suggests roughly 90% of V9 words fail the public-release rights gate. The clean total may include words outside V9, so this is an estimate. V10 r5 is an unpublished clean candidate. The chart shows the historical V9 language mix.

<figure data-chart="corpus-languages"></figure>

## ancientGPT browser prototype

A V10-only model has been trained, chat-tuned and exported for the browser. The unpublished prototype generates plausible ancient-language prose, with limited ability to answer questions.

## Limits

- **Model evaluation.** The V9-trained 360M- and 750M-token checkpoints received full per-language scoring on their validation split. These are internal research checkpoints, and that evaluation does not measure question answering. The V10 chat prototype's small prompt evaluation found repetition and answers that were often off topic.
- **Retrieval labels.** The pilot's relevance labels were built from the systems' own agreement, not independently judged.
- **Defective earlier results.** Results from an earlier 135M trainer with a precision defect are treated as compromised. The 355.6M-parameter run used FP32 weights and optimizer state with BF16 autocast. The [verification page](/verification/#bf16) describes the defect.

## Who did what

I chose the sources and made the licensing, exclusion and release decisions, and I reviewed the results. AI coding agents wrote all of the code (ingestion, cataloging and training) under my direction ([how I use AI agents](/about/#how-i-use-ai-agents)).

The corpus draws on source texts with mixed licences, so this site does not redistribute them.
