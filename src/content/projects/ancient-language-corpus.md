---
title: A provenance-tracked corpus of ancient-language text
summary: A data pipeline that collects, catalogs and versions texts in Greek, Latin, Coptic, Akkadian and other ancient languages with hash-pinned manifests, paired with a browser-native 201.8M decoder and open-weights translation adapters.
status: Released (V10)
order: 7
area: ml
metric: "91.2M tokens in frozen V10 corpus"
tags: [Python, SQLite FTS5, PyTorch, ONNX WebGPU, LoRA, data provenance]
repo: https://huggingface.co/collections/bclownin/ancient-corpus-and-translator-collection-6b0effe0a1174f78c5b2fbf8
visual: specimen
claims: [corpus-v10, corpus-v9, corpus-360m-run, corpus-retrieval, case-bf16, corpus-v10-languages, corpus-v10-browser, ancient-translators]
---

## The problem

Ancient-language text is scattered across dozens of scholarly sources, each with its own format and licence. Training a model on it needs a corpus where every row can be traced to its source, licence problems can be removed later, and train and validation data cannot leak into each other.

[Open the ancientGPT V10 browser demo →](/v10/) · [Hugging Face Collection (`bclownin`) →](https://huggingface.co/collections/bclownin/ancient-corpus-and-translator-collection-6b0effe0a1174f78c5b2fbf8) · [Technical report →](https://huggingface.co/bclownin/ancient-corpus-technical-report)

## What was built

- **Catalog and inventory tools.** Corpus versions have deterministic manifests and checksums.
- **Versioned datasets.** Acceptance receipts record checks on corpus versions. When a source had to be excluded, a clean candidate could be rebuilt instead of patched.
- **Family-level split.** Train and validation are split by *text family*, so near-duplicate copies of one text can't land on both sides.
- **Hybrid retrieval.** A retrieval prototype that fuses lexical search (SQLite FTS5) with dense vectors.
- **From-scratch V10 decoder & WebGPU export.** A 201.8M-parameter custom decoder (`QualityDecoder` + hashed multi-order n-gram `Engram` memory) pretrained from scratch on the clean V10 `r5` split, chat-tuned, and quantized to ONNX (`q4_b16_asym`, 340 MB) for client-side WebGPU and WASM execution.
- **Translation adapter suite.** Apache-2.0 LoRA adapters (`FT1b` on Granite 4.2 3B, `FT2-G8` on Granite 4.2 8B, and `FT2-G12` on Gemma 4 12B) trained on 74,952 parallel rows (`mix-v5`) with a zero-path evaluation harness.

## Results

| Item | Value |
|---|---|
| Frozen rights-checked corpus (V10 r5) | 481,670 rows, 46.2M words and 91.2M tokens |
| From-scratch V10 base decoder ([`ancient-corpus-v10`](https://huggingface.co/bclownin/ancient-corpus-v10)) | 201.8M parameters; 1.498 pooled test BPC across 6,827 held-out documents |
| Clean translation suite (`chrF2`, greedy zero-shot) | [`FT2-G8`](https://huggingface.co/bclownin/ancient-translator-granite-8b) 46.26 `akk-en` and 37.52 `egy-de` (vs 24.5 and 25.3 for stock Gemma 4 31B); [`FT2-G12`](https://huggingface.co/bclownin/ancient-translator-gemma-12b) 42.72 `CE1b grc-en` and 32.15 `CE1b lat-en` |
| Retrieval pilot | Hybrid Recall@10 0.457, vs 0.307 lexical and 0.333 dense (35,000 passages; 120 answerable queries) |
| Largest earlier training run | 355.6M-parameter model trained to 360M tokens on V9, later continued to 750M tokens. Internal research only: V9 is not a release (see below) |

V10 r5 (`91.2M` tokens across `12` languages, about `54%` Latin and `23%` Ancient Greek) was rebuilt cleanly from rights-checked editions; its trained model weights are published under Apache-2.0 while the underlying mixed-licence source texts are not redistributed. The earlier V9 corpus (`745.2M` training tokens) and all models trained on it remain restricted to internal research only: comparing the rights-pass clean total with the V9 word count suggests roughly 90% of V9 words fail the public-release rights gate (an estimate, as the clean total may include words outside V9). The chart shows the V10 r5 language mix.

<figure data-chart="corpus-languages"></figure>

## Live ancientGPT V10 browser demo

The [interactive V10 browser demo](/v10/) runs entirely on your device via WebGPU (`onnxruntime-web`, 6.4–6.8 tokens/s on R9700, 4.2–4.6 tokens/s on RTX 4060 Ti) with a single-threaded WASM fallback (2.1 tokens/s), plus 3 recorded transcripts on the page so visitors on phones or metered links can inspect real outputs before clicking to download the 340 MB weights. English prompts are converted to Latin or Ancient Greek with a client-side dictionary and replies are glossed word by word back into rough English.

All 6 repositories in the public release live under [`bclownin` on Hugging Face](https://huggingface.co/bclownin):
- [`ancient-corpus-technical-report`](https://huggingface.co/bclownin/ancient-corpus-technical-report) — architecture, provenance, licensing record, and SHA-256 collection manifest
- [`ancient-corpus-v10`](https://huggingface.co/bclownin/ancient-corpus-v10) — 201.8M Run-2 chat & `r5` base weights, standalone PyTorch code, and `q4_b16_asym` / `q8` ONNX WebGPU exports
- [`ancient-translator-granite-3b`](https://huggingface.co/bclownin/ancient-translator-granite-3b), [`ancient-translator-granite-8b`](https://huggingface.co/bclownin/ancient-translator-granite-8b), and [`ancient-translator-gemma-12b`](https://huggingface.co/bclownin/ancient-translator-gemma-12b) — multilingual ancient-to-modern LoRA adapters (including the rank-32 `B-3B` Akkadian continued-pretraining variant)
- [`ancient-translator-eval`](https://huggingface.co/datasets/bclownin/ancient-translator-eval) — family-cluster bootstrap evaluation harness, deterministic rebuilders, and 300 Public Domain held-out Bible verses

## Limits

- **Not a question-answering model.** In the 75-prompt evaluation under shipping `sample_rp` decoding, V10 matched the prompt language on 74 of 75 replies (Greek 29 of 30, Latin 45 of 45), but replies continue ancient prose rather than reliably answering questions, and 26 of 75 hit the 256-token cap instead of stopping on EOS. On classical literary Greek and Latin (`CE1b`), the 3B–12B translation adapters still trail stock Gemma 4 31B slightly (42.72 vs 44.0 on Greek, 32.15 vs 33.0 on Latin).
- **Dictionary glosses are gists.** The browser demo's English output is a word-by-word lexicon lookup (Perseus LSJ CC BY-SA 4.0, Morpheus, and Whitaker's Words), not a neural translation.
- **Retrieval labels.** The pilot's relevance labels were built from the systems' own agreement, not independently judged.
- **Defective earlier results.** Results from an earlier 135M trainer with a precision defect are treated as compromised. The 355.6M-parameter run used FP32 weights and optimizer state with BF16 autocast. The [verification page](/verification/#bf16) describes the defect.

## Who did what

I chose the sources and made the licensing, exclusion and release decisions, and I reviewed the results. AI coding agents wrote all of the code (ingestion, cataloging and training) under my direction ([how I use AI agents](/about/#how-i-use-ai-agents)).

The corpus draws on source texts with mixed licences, so neither this site nor the Hugging Face repositories redistribute non-public-domain source corpora.
