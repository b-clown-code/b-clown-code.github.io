---
title: Systems and ML Portfolio
description: Language model development, research automation, and programmable hardware.
claims: [vl-distributed, nb-s2, nb-llm3001, memory-dual-mode, rocm-liger, rocm-baseline, rocm-radiance-v12, corpus-v10, corpus-v10-browser, mini-wave1-actus, forge-v12-emergence-sft, gpuq-features, gpuq-dec2026, labctl-retirement, cpu-design, cpu-isa]
---

# Selected projects

## Distributed Verilog testbench pipeline

A home server and two laptops shared the work of turning Verilog circuits into simulation data. Workers claimed jobs from a coordinator over HTTP: generate a testbench to drive a circuit’s inputs, run the simulation, or convert the resulting waveforms into signal traces. A laptop could join a run already in progress, finish its assigned work, and disconnect while the other machines continued.

Early runs supplied examples for fine-tuning the models that wrote the next batch of testbenches. A Python generator later made that model-based step unnecessary for creating new data. Training stopped at the testbench generators, before the planned downstream Verilog model.

[Pipeline architecture and generator results](/projects/verilog-testbench-pipeline/)

## Language model memory

How can a language model use something it learned earlier without rereading it in the prompt or retraining its base weights? Experiments tested two ways to pass information into a frozen model: a learned signal from another model and an external memory connected to the model’s internal state. The memory could make the model reproduce a stored answer. It also produced that answer when the question changed. Matching the right memory to the right question remains unresolved.

**Two modes in one model.** An ancient-language model gained an English mode by training a small set of adapter weights. Switching off the adapter reproduced the original ancient-language outputs exactly on the test prompts. A separate experiment tested an idea from research on weight superposition: give each mode its own way to scale a shared weight update. This improved prediction on a task where learning to read text forward interfered with learning to read it backward. [Weight superposition paper](https://arxiv.org/abs/1902.05522)

## Hardware-aware training and inference

On consumer AMD and NVIDIA GPUs and integrated graphics, available memory limits which models fit and how fast they can run. The benchmarks test where to spend that memory: how much precision to keep, which intermediate values to recompute, and when a small trainable adapter is enough to fine-tune a model.

The AMD training study tested fused kernels from the Liger Kernel project on a fixed model. Combining operations raised training throughput to 1.289 times baseline. Recomputing feed-forward activations during the backward pass gave up some of that speed but reduced peak memory to about two-thirds of baseline. Both configurations passed checks on loss, gradients, and exact recovery from a saved checkpoint.

Later benchmarks on the same 32 GB R9700 moved local 35B educational data generation from Vulkan `llama-server` (162.8 decode tokens/s) to a custom C++/HIP runtime with speculative decoding, reaching 1,012.5 tokens/s at 32 concurrent requests (218 W). In parallel, the card sustained 338.1 productive GPU-hours of 775.2M-parameter byte-level Mixture-of-Experts pretraining across 86 checkpoint-yielded sessions without numerical instability. [Liger Kernel paper](https://arxiv.org/abs/2410.10989) · [Hardware benchmarks](/projects/rocm-training-throughput/)

## ancientGPT: from corpus to browser

ancientGPT is a language model trained from scratch on a versioned corpus of ancient texts. The corpus records each source and its license. The project includes a custom model with approximately 202 million parameters, evaluations of its generated text, a set of fine-tuned translation models, and follow-on work on corpus provenance, tool use, and recurrent byte-level architectures.

Recent experiments compared recurrent byte-level models at two scales (165.35M and 775.2M parameters). Trained strictly on Latin and Greek, the 165.35M model learned to emit valid structured tool calls 93.8% of the time while preserving reading quality across 12 of 13 genres, but a controlled distance probe showed its 16-byte local window failed to copy unfamiliar arguments from 20 to 180 bytes back in context (0 of 8, versus 7 of 8 on the 775.2M model). Linear probes inside the 775.2M model's recurrent loops then showed that 20.97 GB of web pretraining encoded individual numbers (100%) while leaving pairwise number comparison near chance (54%); 30 MB of space-separated digit-by-digit fine-tuning raised probe accuracy to 87% and multi-digit carry addition on unseen number ranges from 5% to 70%.

The public demo runs locally in the browser using WebGPU. It generates continuations of Greek and Latin passages and pairs each continuation with word-by-word dictionary glosses.

[Try ancientGPT](/v10/) · [Corpus, models, and evaluation](/projects/ancient-language-corpus/)

## Research automation and GPU scheduling

Labctl coordinated research agents on a workstation with AMD and NVIDIA GPUs during a three-week run (1,959 wakes), assigning tasks, preserving history between sessions, and surfacing decisions on a status board. In December 2026 I retired the daemon in favor of plain version-controlled ledgers paired directly with the GPU scheduler.

The GPU scheduler (`gpuq`) enforces per-job cgroup memory and runtime limits, manages approvals, and runs 28 GB R9700 pretraining concurrently alongside 9 GB memory-mapped RTX 4060 Ti fine-tuning within 38 GB of reservable host RAM. Long training runs yield a GPU through SHA-256-verified checkpoints and resume automatically (1,548 regular jobs and 107 multi-session pretraining slices scheduled through late December). A separate research library pairs a searchable paper catalog with a topic map connecting research problems and methods.

<figure>
<img src="/img/labctl-board.png" alt="Labctl board with a pending decision and a GPU approval request in the Needs you list." width="1080" height="590" loading="lazy">
<figcaption>Labctl status board showing pending decisions and GPU approval requests, using test data.</figcaption>
</figure>

[Labctl](/projects/lab-orchestrator/) · [GPU scheduler](/projects/gpu-scheduler/) · [Research library](/projects/research-library/)

## Hardware projects

### 8-bit FPGA processor

<img src="/img/old-cpu.jpg" alt="Nexys A7 running the single-cycle processor with a value on its seven-segment display." loading="lazy">

The Nexys A7 switches double as an instruction input. After the stored program finishes, a button press executes the word on the switches. A later version divides instruction execution across five pipeline stages.

[Processor design](/projects/8-bit-pipelined-cpu/) · [CPU demos](/cpu-lab/)

### FPGA timer with VGA output

<img src="/img/old-timer.jpg" alt="Three photographs of the FPGA timer driving a monitor with different background colors." loading="lazy">

Push buttons set, start, and reset the countdown. The board displays the time on its seven-segment display and a VGA monitor. Switches select the foreground and background colors.

### Rock paper scissors

<img src="/img/old-game.jpg" alt="Wired Arduino game with three input buttons and a character LCD." loading="lazy">

Three buttons select a move. An Arduino displays the round on a character LCD and lights a red or green LED to signal the outcome.

### Game Boy cartridge

<img src="/img/old-cartridge.jpg" alt="The labeled business-card cartridge between two photos of its menu running on a Game Boy Color." loading="lazy">

A business card in cartridge form. A C program built with GBDK displays a text menu and a button tester on a Game Boy Color.

[All projects](/projects/)
