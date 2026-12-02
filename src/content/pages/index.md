---
title: Systems and ML Portfolio
description: Experiments in language models, research infrastructure, and programmable hardware.
claims: [vl-e4b-vs-stock-e4b, vl-sim-pass-definition, nb-s2, nb-klm, corpus-v10-browser, labctl-wakes, cpu-design, cpu-isa]
---

# Selected experiments

## Verilog testbench generation

A testbench supplies inputs to a circuit in simulation. Across two runs on the same 300 held-out circuits, testbenches from a fine-tuned model compiled and produced waveforms in 559 of 600 attempts. The stock model did so in 54. The two builds used different quantization settings. Functional coverage was unmeasured.

<figure data-chart="verilog-sim-passes"></figure>

[Training data and evaluation](/projects/verilog-testbench-pipeline/)

## Model memory and compression

**Can a frozen model recall an answer from learned memory?** The model returned the stored answer in all 32 test episodes. In a follow-up experiment, it also returned that answer to unrelated questions. The memory could steer the response even when the question changed.

**Can training recover information lost during compression?** A rank-64 approximation raised test loss from 2.33 to 6.26. Training the compressed matrix to imitate the original model brought loss down to 2.75, recovering 89% of the gap on one dataset with one random seed.

## Ancient Greek and Latin text generation

Given a passage in Greek or Latin, ancientGPT generates a continuation. In a 75-prompt evaluation, 74 replies continued in the language of the prompt. The browser demo pairs the generated passage with word-by-word dictionary glosses.

[Try ancientGPT](/v10/) · [Corpus and evaluation](/projects/ancient-language-corpus/)

## Lab infrastructure

<figure>
<img src="/img/labctl-board.png" alt="Labctl status board listing a pending decision and a GPU approval request." width="1080" height="590" loading="lazy">
<figcaption>Labctl completed 476 directives over 20.71 days. Each directive assigns a piece of research work and records its outcome. The board, shown with test data, lists decisions and GPU approvals that need attention.</figcaption>
</figure>

[Labctl](/projects/lab-orchestrator/) · [GPU scheduler](/projects/gpu-scheduler/) · [Research paper retrieval](/projects/research-library/)

## Hardware projects

### 8-bit FPGA processor

<img src="/img/old-cpu.jpg" alt="Nexys A7 running the single-cycle processor with a value on its seven-segment display." loading="lazy">

The Nexys A7 switches double as an instruction input. After the stored program finishes, a button press executes the word on the switches. A later version divides instruction execution across five pipeline stages.

[Processor design and browser demos](/projects/8-bit-pipelined-cpu/)

### FPGA timer with VGA output

<img src="/img/old-timer.jpg" alt="Three photographs of the FPGA timer driving a monitor with different background colors." loading="lazy">

Push buttons set, start, and reset the countdown. The board displays the time on its seven-segment display and a VGA monitor. Switches select the foreground and background colors.

### Rock paper scissors

<img src="/img/old-game.jpg" alt="Wired Arduino game with three input buttons and a character LCD." loading="lazy">

Three buttons select a move. An Arduino displays the round on a character LCD and lights a red or green LED to signal the outcome.

### Game Boy cartridge

<img src="/img/old-cartridge.jpg" alt="Game Boy Color running three screens of the cartridge menu." loading="lazy">

A business card in cartridge form. A C program built with GBDK displays a text menu and a button tester on a Game Boy Color.

[All projects](/projects/)
