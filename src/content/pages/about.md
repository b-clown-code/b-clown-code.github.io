---
title: About
summary: "How I work across machine learning, systems software, and FPGA design, with links to my public code and model releases."
claims: [lab-hardware, cpu-boards, cpu-design, memory-dual-mode]
---

# About my work

I’m **[b-clown-code](https://github.com/b-clown-code)**. I build and test machine learning systems, Linux scheduling tools, and Verilog hardware on a workstation and FPGA boards at home, keeping the scope small enough that I can verify the behavior directly instead of inferring it from logs.

## What I do

- **Machine learning.** I build provenance-tracked datasets, train small models from scratch in PyTorch, and write held-out checks to see what they actually learned. For [ancientGPT](/projects/ancient-language-corpus/), that covers corpus auditing, model training, translation adapters, and a quantized browser build.
- **Systems software.** I write Linux tooling for resource limits, throughput measurement, and crash recovery. My [GPU scheduler](/projects/gpu-scheduler/) runs jobs on mixed AMD and NVIDIA cards with Python, SQLite, and `systemd` cgroups.
- **Digital hardware.** I wrote a pipelined [processor in Verilog](https://github.com/b-clown-code/8-bit-verilog-processor), ran it on FPGA boards, and checked its [browser simulator](/cpu-lab/) against Icarus Verilog traces.

## How I work

I built the 2024 CPU and earlier hardware projects without AI tools. On later lab projects, I choose the experiments, direct AI coding agents to write the implementation, review the diffs, and audit the measurements myself. Project pages include failed runs, confounds, and the limits of each benchmark.

### Language model memory

When testing external memory on a frozen language model, the module reproduced the stored answer on target prompts, but follow-up checks showed it also forced that same answer when the question changed. In a separate test, adding a dedicated English adapter to an ancient-language model let it switch modes cleanly: with the adapter disabled, the base model reproduced its original outputs exactly on the tested prompts.

## Workbench

- **Compute** — AMD Radeon AI PRO R9700, NVIDIA RTX 4060 Ti, Ryzen 9 5900X, Ubuntu, ROCm and CUDA.
- **Hardware** — Nexys A7, Real Digital Boolean Board and PYNQ-Z2, with Vivado and Icarus Verilog.
- **Software** — Python, C, C++, Verilog, SystemVerilog, SQL, Bash, TypeScript, PyTorch, llama.cpp and vLLM.

[Public code on GitHub](https://github.com/b-clown-code) · [Model releases on Hugging Face](https://huggingface.co/bclownin)
