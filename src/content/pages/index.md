---
title: Systems and ML Portfolio
description: An interactive 8-bit CPU lab and engineering projects in machine learning, infrastructure, and verification.
claims: [vl-e4b-vs-stock-e4b, vl-sim-pass-definition, vl-model-sizes, cpu-sim-rtl-match, gpuq-jobs]
---

# Systems and ML Portfolio

Engineering projects in machine learning, hardware, and verification.

This is my personal research lab, where I work with AI assistants to build the code behind my machine-learning and hardware projects. I follow questions that interest me, look closely at the results, and explore new ways forward when an experiment or development path doesn't work out.

## Selected work

**8-bit pipelined CPU, with a browser lab checked against its Verilog.** I designed the CPU and its instruction set in 2024. Step the 5-stage pipeline one cycle at a time or program the earlier single-cycle design with virtual switches.
*The pipeline mode models the processor core. Switches and the display are available in the single-cycle mode.*
[Project →](/projects/8-bit-pipelined-cpu/)

**Simulation-checked Verilog testbench generation.** The pipeline generates testbenches with a local language model and uses Icarus Verilog to screen training examples. Across two runs on the same held-out designs, the fine-tuned model passed 559 of 600 simulations and the stock model passed 54.
*A pass requires a clean exit and a nonempty waveform. Functional coverage remains unmeasured, and the models use different quantization recipes.*
[Project →](/projects/verilog-testbench-pipeline/)

**GPU job scheduler.** A queue for a shared two-GPU workstation with per-job resource limits, approvals, and reboot recovery. The first week’s snapshot recorded 325 submissions.
*Approvals are cooperative. They depend on users and agents submitting jobs through the queue.*
[Project →](/projects/gpu-scheduler/)

[All projects](/projects/) · [How I verify results](/verification/) · [Research notebook](/notebook/)
