---
title: Systems and ML Portfolio
description: Language model development, research automation, and programmable hardware.
claims: [vl-e4b-vs-stock-e4b, vl-sim-pass-definition, nb-s2, nb-klm, corpus-v10, corpus-v10-browser, gpuq-features, cpu-design, cpu-isa]
---

# Selected projects

## Verilog testbench generation

A testbench exercises a circuit in simulation. This pipeline generates testbenches for Verilog modules, runs them in Icarus Verilog, and uses the examples that compile and produce a waveform to train a small language model.

Across two runs on the same 300 held-out circuits, testbenches from a fine-tuned model compiled and produced waveforms in 559 of 600 attempts. The stock model did so in 54. The two builds used different quantization settings. Functional coverage was unmeasured.

<figure data-chart="verilog-sim-passes"></figure>

[Training data and evaluation](/projects/verilog-testbench-pipeline/)

## Language model memory and compression

**Learned memory for frozen models.** A trainable memory component supplied new information to a language model while its original weights stayed fixed. The experiments varied the stored information and the question to test when the model used the memory. It reproduced the stored answers in the initial tests, then gave those same answers to unrelated questions. The memory could steer responses. Selective recall remains unresolved.

**Recovering predictive performance after compression.** Replacing a weight matrix with a low-rank approximation increased the model’s test loss. Retraining the compressed matrix to match the original model’s predictions reversed 89% of that increase on one dataset with one random seed.

## ancientGPT: from corpus to browser

ancientGPT is a language model trained from scratch on a versioned corpus of ancient texts. The corpus records each source and its license. The project includes a custom model with approximately 202 million parameters, evaluations of its generated text, and a separate set of fine-tuned translation models.

The public demo runs locally in the browser using WebGPU. It generates continuations of Greek and Latin passages and pairs each continuation with word-by-word dictionary glosses.

[Try ancientGPT](/v10/) · [Corpus, models, and evaluation](/projects/ancient-language-corpus/)

## Research automation and GPU scheduling

Labctl coordinates research agents on a workstation with AMD and NVIDIA GPUs. It assigns tasks, preserves project history between agent sessions, and starts follow-up work when GPU jobs finish. Its status board shows which decisions and approvals need attention.

The GPU scheduler enforces resource limits, manages job approvals, and requeues interrupted work. Long-running training can yield a GPU to another job and resume from a checkpoint. A separate research library pairs a searchable paper catalog with a topic map connecting research problems and methods.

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
