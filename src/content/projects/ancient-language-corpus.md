---
title: ancientGPT and the ancient-language corpus
summary: I built a corpus of ancient texts, checked the source licenses, and trained a 201.8M-parameter model from scratch. It runs in your browser.
status: V10 released · Research ongoing
order: 1
area: ml
metric: "91.2M V10 tokens · 255.37 MB pre-300 CE supply"
tags: [Python, SQLite FTS5, PyTorch, ONNX WebGPU, LoRA, data provenance]
repo: https://huggingface.co/collections/bclownin/ancient-corpus-and-translator-collection-6b0effe0a1174f78c5b2fbf8
visual: specimen
claims: [corpus-v10, corpus-v9, corpus-360m-run, corpus-retrieval, case-bf16, corpus-v10-languages, corpus-v10-browser, ancient-translators, v11-translators, v11-translator-audit, roman-pre300-supply, roman-stage1-mechanisms, mini-wave1-actus, mini-b1-exposure-confound, forge-v12-emergence-sft, forge-v12-diversified-pilot, forge-v12-curriculum-holdout]
---

## From source texts to a browser model

I built the corpus pipeline, trained the base decoder and translation adapters, and wrote the evaluation harnesses. The V10 weights and browser demo are public releases; the newer V11 and Forge runs below are ongoing experiments. V10 is a continuation model (it extends Latin and Greek prose in register, but does not reliably answer questions).

Ancient-language text is scattered across dozens of scholarly sources, each with its own format and licence. Training a model on it needs a corpus where every row can be traced to its source, licence problems can be removed later, and train and validation data cannot leak into each other.

[Open the ancientGPT V10 browser demo →](/v10/) · [Hugging Face Collection (`bclownin`) →](https://huggingface.co/collections/bclownin/ancient-corpus-and-translator-collection-6b0effe0a1174f78c5b2fbf8) · [Technical report →](https://huggingface.co/bclownin/ancient-corpus-technical-report) · [Public research repo (`ancient-text-research`) →](https://github.com/b-clown-code/ancient-text-research)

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

All 6 repositories in the public release live under [`bclownin` on Hugging Face](https://huggingface.co/bclownin), alongside the public documentation and harness repository [`ancient-text-research` on GitHub](https://github.com/b-clown-code/ancient-text-research):
- [`ancient-corpus-technical-report`](https://huggingface.co/bclownin/ancient-corpus-technical-report) — architecture, provenance, licensing record, and SHA-256 collection manifest
- [`ancient-corpus-v10`](https://huggingface.co/bclownin/ancient-corpus-v10) — 201.8M Run-2 chat & `r5` base weights, standalone PyTorch code, and `q4_b16_asym` / `q8` ONNX WebGPU exports
- [`ancient-translator-granite-3b`](https://huggingface.co/bclownin/ancient-translator-granite-3b), [`ancient-translator-granite-8b`](https://huggingface.co/bclownin/ancient-translator-granite-8b), and [`ancient-translator-gemma-12b`](https://huggingface.co/bclownin/ancient-translator-gemma-12b) — multilingual ancient-to-modern LoRA adapters (including the rank-32 `B-3B` Akkadian continued-pretraining variant)
- [`ancient-translator-eval`](https://huggingface.co/datasets/bclownin/ancient-translator-eval) — family-cluster bootstrap evaluation harness, deterministic rebuilders, and 300 Public Domain held-out Bible verses

## Follow-up experiments in December 2026

The main failure mode across these runs was surface fluency masking factual mistakes: translators read cleanly while silently altering names or numbers, and the Latin tool-use model picked the right tool while passing wrong arguments. Splitting formatting, tool selection, exact copying, and semantic accuracy into separate checks kept improvements on easier metrics from hiding those errors.


### Translation quality and the December 17 audit

| System / Check | Measured result | Context & audit status |
|---|---|---|
| `K2-0.9B E6c` (Epoch 4, `MBR-16`) | `56.27` `akk-en`, `49.68` `en-akk` (`chrF2`, `366` matched rows) | `53.68` greedy, `55.45` 4-beam; trails external `ATF B2c` (`737.7M`, `64.94` 4-beam; paired bootstrap 95% CI `+6.53` to `+10.92`) |
| `MiniCPM5-2B E7 v3 P0c` (6-dir Greco-Roman) | `40.96` `lat-en`, `40.92` `grc-en` (`n=200` each) | `33.33` `en-lat`, `27.43` `en-grc`, `23.97` `grc-lat`, `21.35` `lat-grc`; passed Apache-2.0 verbatim memorization gate at `0.717%` (`11/1,534` generations with a `>=8`-word train-target match) |
| Lesson `L006` (critic policy) | `E6` BPC-RLOO lost `-7.93` non-loop `chrF2` (`41.40` → `33.47`) | Uncapped byte-LM BPC optimization drops rare names and numerals (`E6c` `argmin-BPC` fell to `40.28` vs `44.80` greedy); keep the `33M` critic as a two-sided band-pass filter, keep the `90M` critic blind, and decode with `MBR-16` |
| Dec 17 forensic audit | `0/21` synthetic pilot survivors usable as written (`17` Greek, `4` Akkadian) | Blind dual-pass review kept synthetic production and new translator adoption on hold; `E9a` Egyptian translator remains quarantined after `88/523` memorization failures |
| `Qwen 4 35B` comparator | `42.74` vs `34.75` `en-lat` (`n=25`); `1.2s` median Pi interpreter | Beat `E7 v3` on `n=25` Latin/Greek (`45.46` vs `42.85` `lat-en`, `48.09` vs `43.24` `grc-en`; `32.00` vs `51.86` `akk-en`; `24/25` `en-grc` truncated); local `UD-Q4_K_XL` ran at `1.182s` `en-lat` / `1.244s` `lat-en` median across `16` short Pi drafts (`0.9393` / `0.9818` similarity vs `0.7735` / `0.6752` for the dictionary) |

Independent human-vs-human multi-reference calibration sits at `44.88` `chrF2` for classical `lat-en` (`n=256`) and `42.73` for `grc-en` (`n=400`), which explains why single-reference `chrF2` around `40.96` (`lat-en`) and `40.92` (`grc-en`) still misses major semantic defects and cannot certify synthetic data generation on its own.

### Restoring Roman texts and testing what Forge Mini learned

- **Dated pre-300 CE supply & `B1` contamination audit.** Structural recovery across TEI verse, drama, letters, and inscriptions brought the dated pre-300 CE candidate inventory to `255.37 MB` (`33.95 MB` Latin + `221.41 MB` Greek) and lifted complete two-sided Terence exchanges from `4/795` to `688/795` (`1/383` to `331/383` direct answers). Separately, a targeted cache audit found that `3.52%` of the frozen `B1` Latin training cache (`1,779,852` of `50,517,737` bytes across `1,017` documents) came from `3` misrouted post-300 CE Gutenberg books (Augustine's *Confessions*, *Haririus Latinus*, and Schottennius's `1566` *Colloquia*); classical-only claims for `B1` were withdrawn while retaining `B1` strictly as a frozen diagnostic baseline.
- **Template generalization vs. unfamiliar vocabulary.** On fixed Latin elementary templates with `3` held-out animal pairings, a disposable `165M` `Forge Mini` student (`100,396,475` trainable + `65,011,712` static Engram parameters) rose from `0/576` to `469/576` (`81.4%`) clean held-out answers (`69/144` complete swap groups), but failed all `13/13` reading-retention checks and scored `0/336` on unfamiliar replacement nouns (`0/144` complete groups under rephrasing or fact reordering across all `6` runs).
- **`DynamicInductionFusion(4, 6)` 4-letter copying relay.** On `22` five-plus-letter families (`88` prompts), supplying `4` starting letters jumped the joint student from `36/88` to `88/88` (`14/88` with induction ablated). With a repeated lead-in cue, both joint and local students hit `96/96` fresh words and fell to `0/96` when induction fusion was ablated.
- **Hourglass `<8`-byte final-patch boundary blind spot.** Because the Byte-Hourglass shifts global output by one patch, in `4` of `12` copy-template and name combinations a short (`<8`-byte) final name and question mark share a patch with the trailing newline; the shifted global path cannot supply that final name for the first answer byte, leaving only the local path to see it.
- **Causal activation-swapping proof of looped reinjection.** Across `118` eligible word-swap pairs (both original first letters correct), swapping the question patch alone after Loop `1` flipped `0/118` pairs because later loops recovered from the original prelude. Pairing the swapped question patch with the reinjected prelude (`h0`) flipped `115/118` pairs after Loop `1` (`116/118` after Loop `2`, `114/118` after Loop `3`, `108/118` after Loop `4`; `118/118` with all `3` signals swapped), proving the reinjected `h0` path carries the active recovery signal across recurrent passes.

### Structured Latin tool use and copy-distance limits (165.35M)

- **Latin tool calling without English training data.** Trained strictly on Latin and Greek (0 English documents, 35% authentic Latin/Greek reading replay), the 165.35M-parameter recurrent byte model (`Forge Mini`: 100.4M trunk + 65M static n-gram table) learned to invoke a structured Latin tool harness (`lege`, `computa`, `emenda`, `exsequere`, `quaere`). Chaining read-compute-edit calls so arithmetic was delegated to the calculator tool raised valid tool-call syntax and tool selection to 93.8% (30/32) at 9 MB of supervised exposure, with 40.6% exact argument fields and 11 of 13 reading genres retained. An earlier 6 MB checkpoint reached 43.8% exact fields and retained 12 of 13 genres, improving mean held-out reading loss by −0.0047 BPC on Latin and −0.0030 on Greek. The model often chose the right tool but supplied the wrong arguments.
- **Copy-distance failure and an exposure confound.** On a byte-distance retrieval probe across 20, 45, 90, and 180 intervening bytes, exact copying on `Forge Mini` dropped to 0 of 8 at every distance once an unfamiliar word or number fell outside its 16-byte local decoder window. On the same probe, the 775.2M `Forge V12` checkpoint at 20.97 GB reached 5 of 8 zero-shot at 20 bytes and 7 of 8 across all four distances after fine-tuning. A December 29 check showed that this gap is confounded: frozen `B1` (165.35M) only received 0.524 GB (524.29 MB) of pretraining in 1024-byte windows (roughly 40× less data than V12's 20.97 GB checkpoint), and 775.2M `Forge V12` itself scored 0 of 8 on the same probe at 0.40 GB. The comparison therefore does not isolate parameter count or local window width from pretraining exposure and context length.

### Loop-probe emergence and digit-level reasoning in a 775.2M byte model

To separate curriculum design from the 165M copy bottleneck without mixing English into the ancient-only model, reasoning experiments ran on frozen checkpoints of `Forge V12` (775.2M parameters: a 270M recurrent Byte-Hourglass Sparse MoE backbone with 4 shared top-2 expert blocks, paired with a 503M static n-gram table). As of December 30, its experimental pretraining run had reached 32.06 GB toward 40 GB. A 1.00 GB pilot on diversified human-authored data improved average loss across 14 domains from 1.5724 to 1.2196 bits per character, while FineWeb-Edu retention loss worsened from 1.0595 to 1.1125 bits per byte. These are prediction-loss measurements, not a demonstration of general reasoning.

- **What next-byte pretraining builds on its own (0.40 to 20.97 GB).** Across 5 frozen checkpoints (0.40, 2.10, 5.24, 10.49, and 20.97 GB of FineWeb-Edu), held-out loss at 4 recurrent loops fell monotonically from 1.2772 to 1.0618 BPB (−0.0288 to −0.0369 BPB improvement from 1 to 4 loops at every scale), and 4-gram repetition loops fell from 70.0% to 0.0% by 10.49 GB. Linear Ridge and 2-layer MLP probes over 50 counterfactual prompt families reached 100% accuracy from Loop 1 onward on individual number magnitude, active-versus-passive semantic roles, negation, and grammatical number, yet pairwise number comparison stayed near chance at 54.0% linear (67.0% MLP)—and remained flat at 54.0% after an equal-compute 40 MB continued-pretraining control on FineWeb-Edu.
- **Aligning arithmetic with byte-patch boundaries (30 MB fine-tuning).** Because the model segments text into patches at whitespace boundaries, contiguous multi-digit numbers (`160`) land in single multi-byte patches that hide place value. Formatting worked comparisons and column carries as space-separated single digits (`1 6 0`, 30 MB total exposure with 16% FineWeb replay, 7.7 GPU-hours on an RTX 4060 Ti while keeping all 710.69M n-gram and routed-expert weights frozen) built a linear comparison representation inside the recurrent trunk and readout (87.0% linear probe, +33.0 percentage points), raised multi-digit carry addition on held-out number ranges from 5.0% to 70.0%, and passed 8 of 10 held-out reasoning gates:

| Evaluation (20.97 GB `Forge V12` checkpoint) | Base 20.97 GB | +40 MB web CPT (2.2 GPU-h) | 30 MB space-digit SFT (7.7 GPU-h) |
|---|---:|---:|---:|
| Post-readout pairwise comparison probe (Linear / MLP) | 54.0% / 67.0% | 54.0% / 65.0% | 87.0% / 86.0% (+33.0 pp) |
| Loop 4 trunk pairwise comparison probe (Linear) | 55.0% | 53.0% | 71.0% |
| Held-out reasoning gates passed | 1/10 | 1/10 | 8/10 |
| Counterfactual pairs, both directions correct (target ≥75%) | 3.3% | 13.3% | 80.0% |
| Two-step relational reasoning (target ≥70%) | 0.0% | 2.5% | 80.0% |
| Multi-digit carry addition on unseen ranges | 0.0% (5.0% whole-number) | 0.0% | 70.0% (14/20) |
| Unseen-template holdout (96 items, 0 vocabulary overlap) | — | 1.0% (0/16 pairs) | 52.1% (10/16 pairs; 55.2% at 20 MB) |
| Held-out FineWeb-Edu retention (64 docs, BPB ↓) | 1.0618 | 1.0713 | 1.0916 |

Inspecting the remaining failures showed that 39 of 40 (97.5%) digit-level inequalities in the comparison suite were already correct; the 2 missed thresholds (paired entity comparisons at 70.0% vs ≥85%, and distractor-sentence invariance at 40.0% vs ≥85%) came from mapping the winning number back to the right person's name across longer 3-digit traces and from unsplit 3-digit operands in addition.

### Did the model generalize?

The follow-up run (`v8`) changed several parts of the training data at once (a wider name pool, explicit number-to-owner pointers, and unpacked multi-digit operands) using the same 20.97 GB base checkpoint and 30 MB fine-tuning budget. It passed all 10 targeted checks and raised accuracy on unseen question templates from 52.1% to 76.04%, though the combined recipe changes do not isolate a single cause. Without the worked format, it still solved only 1 of 16 bare arithmetic prompts.

## Limits

- **Not a question-answering model.** In the 75-prompt evaluation under shipping `sample_rp` decoding, V10 matched the prompt language on 74 of 75 replies (Greek 29 of 30, Latin 45 of 45), but replies continue ancient prose rather than reliably answering questions, and 26 of 75 hit the 256-token cap instead of stopping on EOS. On classical literary Greek and Latin (`CE1b`), the 3B–12B translation adapters still trail stock Gemma 4 31B slightly (42.72 vs 44.0 on Greek, 32.15 vs 33.0 on Latin).
- **Dictionary glosses are gists.** The browser demo's English output is a word-by-word lexicon lookup (Perseus LSJ CC BY-SA 4.0, Morpheus, and Whitaker's Words), not a neural translation.
- **Retrieval labels.** The pilot's relevance labels were built from the systems' own agreement, not independently judged.
- **Defective earlier results.** Results from an earlier 135M trainer with a precision defect are treated as compromised. The 355.6M-parameter run used FP32 weights and optimizer state with BF16 autocast. The earlier trainer stored weights and optimizer state in BF16, causing small updates to be rounded away.


The corpus draws on source texts with mixed licences, so neither this site nor the Hugging Face repositories redistribute non-public-domain source corpora.
