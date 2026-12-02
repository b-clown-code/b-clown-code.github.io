---
title: Distributed Verilog testbench pipeline
summary: A server and two laptops shared testbench generation, circuit simulation, and waveform processing through an HTTP work queue.
status: Prototype
order: 2
area: infrastructure
repo: https://github.com/b-clown-code/verilog-llm
tags: [Python, Verilog, Icarus Verilog, LoRA, llama.cpp, ROCm]
visual: pipeline
claims: [vl-paired-31b, vl-dataset-rows, vl-sim-pass-definition, vl-e4b-vs-stock-e4b, vl-e4b-passes-1-4, vl-best-stock-small, vl-vs-31b, vl-throughput, vl-abc-selection, vl-training-config, vl-verilogeval-negative, vl-distributed, vl-audit, vl-model-sizes]
---

## Pipeline architecture

The pipeline turned open-source Verilog modules into examples of how a circuit behaves under simulation. A coordinator exposed a shared work queue over HTTP. A home server and two laptops acted as workers, claiming jobs at three stages:

- **Testbench generation.** Generate inputs to exercise a selected circuit.
- **Simulation.** Compile the circuit and testbench with Icarus Verilog and run them to produce a waveform.
- **Waveform processing.** Convert signal changes into traces for the dataset.

Workers could join a run in progress or finish their assigned work and go offline. Stage manifests recorded progress so processing could resume. Dataset assembly and quality checks ran after the distributed stages.

## Testbench generator bootstrapping

The initial generator used a local language model. Testbenches that compiled and produced a waveform supplied examples for fine-tuning smaller models to write further testbenches. A later Python generator could produce testbenches directly, removing the practical need for model inference at that stage. The planned downstream Verilog model never reached training.

<figure data-diagram="verilog-pipeline">
<figcaption>The initial model-based workflow. The training and evaluation stages apply to the testbench generator.</figcaption>
</figure>

- **Edge test.** The fine-tuned E2B model also ran on an Android phone. It was not wired in as a worker.
- **Dataset.** 11,366 training rows (48,978,720 characters) from about 3,400 distinct modules.
- **Training.** LoRA fine-tuning, a low-cost method that trains a small add-on to the model instead of the whole model: rank 16, 3 epochs, 1,452 steps. The E2B run took 2 h 39 min and the E4B run 4 h 3 min.
- **Evaluation harness.** Fresh held-out designs, balanced across four difficulty levels, scored by the same compile-and-simulate check. Paired bootstrap intervals compare models on identical designs.

## Testbench generator results

**Simulation success on held-out designs:** the testbench compiled, ran and wrote a waveform. Each model got the same designs. E2B and E4B are Google's small Gemma 4 models; "fine-tuned" means trained further on this project's data. See Limits for what a pass does not establish.

| Model | File size | Simulation passes |
|---|---:|---:|
| Fine-tuned E4B | 5.2 GB | 559 / 600 (93.2%, preliminary) |
| Stock E4B | 8.7 GB | 54 / 600 (9.0%) |
| Best stock E2B build on passes 1–2 (UD-IQ3_XXS) | 2.4 GB | 214 / 600 (35.7%) |

For each model, the 600 simulation attempts span two passes of 300 distinct held-out designs each.

Over four passes, the fine-tuned E4B scored 1,113 / 1,200 (92.8%, interval 91.1–94.1%).

**Against a much larger stock model.** On the same 300 designs, the 31B model (18.3 GB):

- The fine-tuned E4B scored 16.3 points higher.
- The fine-tuned E2B (IQ4_NL with imatrix build, 3.4 GB) scored 7.0 points higher, 251 vs 230 of 300. The original fine-tuned E2B build scored 233 of 300 on pass 1. Its paired interval barely excludes zero.
- The fine-tuned E2B decoded 3.4x faster (163 vs 48 tokens/s) and completed 3.2x more requests per minute (concurrency 1, same GPU).

The paired intervals are 95% bootstrap intervals from 10,000 resamples of one pass of 300 designs.

<figure data-chart="verilog-sim-passes"></figure>

<figure data-chart="verilog-paired-31b"></figure>


**What moved the number.** Changing how training loss was applied mattered more than anything else:

| Training recipe | Development success (of 300 designs) |
|---|---:|
| Loss on the whole conversation | 41.0% (123 / 300) |
| Loss on the response only | 56.3% (169 / 300) |
| Response-only loss, with training prompts matched to production prompts | 78.0% (234 / 300) |

<figure data-chart="verilog-recipes"></figure>


## Limits

- **What "pass" means.** The simulator exited cleanly and wrote a nonempty waveform. It does not show the testbench checks the design's behaviour.
- **What the comparison isolates.** Stock and fine-tuned models were quantized differently, so this is a comparison of deployable artifacts, not a measurement of training alone. The stock E4B also scored below the stock E2B. Part of its low score may be output-format failures rather than weak Verilog.
- **Audit.** An archive audit checked every headline count against the evaluator's records, and the totals matched. It still rates them "unresolvable": the raw waveform files from those runs were not kept, and some evaluation records are missing (counted as failures, not as passes).
- **No transfer to writing RTL.** On VerilogEval, a benchmark of 156 RTL-writing tasks, later testbench-specialized fine-tunes scored *below* their stock base models (E4B fine-tune 40/156 vs stock 78/156). The specialization did not carry over to writing RTL.


## Evidence

The audit of the underlying evaluator records is summarized under [Limits](#limits).
