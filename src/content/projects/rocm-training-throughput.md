---
title: Training and inference on AMD GPUs
summary: I benchmarked fused kernels on an AMD R9700. Training reached 1.289× baseline throughput and passed loss, gradient and checkpoint checks.
status: Kernel benchmarks complete
order: 4
area: ml
metric: "1.289× training speed · 1,012.5 decode tok/s"
tags: [PyTorch, ROCm, HIP, Vulkan, Liger kernels, profiling]
repo: null
claims: [rocm-baseline, rocm-liger, rocm-rejected, rocm-radiance-v12, forge-v12-diversified-pilot]
---

## The problem

I wrote a benchmark harness and numerical checks to compare training options on an AMD R9700. In this single-model study, the adopted fused kernels reached 1.289× baseline throughput and passed loss, gradient, and checkpoint-resume checks. I also benchmarked existing third-party inference runtimes (including `Radiance`) on the same card; the reported peak is aggregate multi-request throughput, not single-request speed.

## What was built

- **Benchmark harness.** It trains a fixed 355.6M-parameter model under different kernel and memory settings and records throughput, peak memory and power.
- **Correctness gates.** Every candidate had to pass three checks before its speed counted:
  - loss parity over 100 steps,
  - gradient agreement (cosine ≥ 0.99997),
  - a bit-identical result after resuming from a checkpoint.

## Results

Every configuration uses one seed and runs for up to 300 steps. The baseline was repeated, and the adopted fused-kernel configuration was timed over 3 runs (1.287x to 1.289x) against 13 interleaved baseline runs. The other rows are single runs.

| Configuration | Speed | Peak memory | Adopted |
|---|---:|---:|---|
| Baseline (12,985 tokens/s; 3 runs within 0.21%) | 1.00x | 1.00x | — |
| Fused RMSNorm + RoPE + SwiGLU kernels | 1.289x | 0.867x | Yes, for speed |
| The same, plus feed-forward checkpointing | 1.179x | 0.669x | Yes, for memory |
| TunableOp GEMM tuning | 1.044x | — | No: below the adoption bar, and tuning stalled |
| BLAS backend selection | ~1.00x | — | No effect |

<figure data-chart="rocm-speed"></figure>

<figure data-chart="rocm-memory"></figure>

## High-concurrency inference and multi-week pretraining on RDNA4

Follow-on benchmarks on the same 32 GB R9700 (`gfx1201`) tested two sustained workloads: batch generation of quote-verified classical reading lessons (48 prompts per concurrency tier, 320-token cap, hidden chain-of-thought disabled, 0% HTTP errors) and multi-week pretraining of a 775.2M-parameter byte-level Mixture-of-Experts model.

### Inference runtime comparison

| Runtime and model (32 GB R9700) | Concurrency | Decode (tok/s) | Accepted words / GPU-h | Peak VRAM | GPU util / Power |
|---|---:|---:|---:|---:|---:|
| `llama-server` Vulkan · Gemma 4 26B-A4B (4-bit) | 8 | 210.2 | 267.6K (95.8%) | 13.8 GiB | 70.7% / 174 W |
| `llama-server` Vulkan · Qwen4-35B-A3B (4-bit, CPU embeddings) | 8 | 162.8 | 208.5K (97.9%) | 23.0 GiB | 57.8% / 137 W |
| `vllm-radiance` ROCm · Qwen3.8-27B (MXFP4 + speculative draft) | 8 | 230.1 | 409.2K (97.9%) | 28.5 GiB | 97.8% / 222 W |
| Third-party C++20/HIP `Radiance` · Qwen4-35B-A3B (4-bit + speculative draft + NVMe embeddings) | 32 | 1,012.5 | 1,764,467 (91.7%) | 24.9 GiB | 93.5% / 218 W |

- **Eliminating the Vulkan utilization ceiling.** Turning off host-RAM prompt caching and removing batch drain barriers brought `llama-server` Vulkan to its concurrency-8 peak (210.2 and 162.8 decode tokens/s), where GPU utilization plateaued at 57.8% to 70.7%. Moving the 35B MoE model to a standalone C++20/HIP runtime with 3-token speculative decoding and NVMe-backed per-layer embeddings scaled from 174.0 decode tokens/s at concurrency 1 to 1,012.5 aggregate decode tokens/s at concurrency 32 (43.8 tokens/s per request, 8,105 accepted words/Wh)—8.46 times the accepted-word throughput of Vulkan on the same model family.

I designed the workload, configured each third-party runtime and analyzed the results.

### Long-horizon pretraining stability

- **338.1 productive GPU-hours across 86 sessions.** Pretraining `Forge V12` (775.2M parameters: a 270.1M recurrent byte-level MoE backbone with `grouped_mm` and FP32 master weights under BF16 autocast, plus a 502.9M sparse n-gram table updated row-sparsely in 16.38 GiB reserved VRAM at 25.1 KB/s) reached 29.6 GB of text (1,824,254 steps and 417 SHA-256-verified checkpoints across 19 preemptions for interactive jobs) with 0 non-finite loss events. `torch.compile` and FP8 linear layers were left disabled after earlier RDNA4 parity and throughput checks showed regressions.

A later 1.00 GB diversified-data pilot reduced average prediction loss across 14 domains from 1.5724 to 1.2196 bits per character, while FineWeb-Edu retention loss increased from 1.0595 to 1.1125 bits per byte. As of December 30, the experimental run had reached 32.06 GB toward 40 GB.

## Limits

- **Single seed.** The kernel microbenchmarks used one seed and up to 300 steps each.
- **One model size per study.** The kernel comparison used a single 355.6M dense model on one GPU.
- **Automated acceptance checks.** The 48-packet inference sweeps ran with hidden chain-of-thought disabled (0 reasoning tokens); accepted-word rates measure automated verbatim-quote, 4-gram repetition, and clean-stop checks rather than human grading.
