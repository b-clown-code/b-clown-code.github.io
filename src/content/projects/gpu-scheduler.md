---
title: gpuq — a GPU job scheduler for a shared workstation
summary: A shared-workstation GPU queue with cgroup memory limits, approval tiers, SHA-256-verified checkpoint yield and auto-resume, and reboot recovery across seven weeks of dual-GPU operation.
status: Complete
order: 4
area: infrastructure
metric: "1,548 regular jobs · 107 Long Bake sessions"
tags: [Python, SQLite, systemd, cgroups, ROCm, CUDA, Vulkan]
visual: queue
repo: null
claims: [gpuq-policy, gpuq-jobs, gpuq-size, gpuq-cooperative, gpuq-jobs-per-day, gpuq-features, gpuq-dec2026]
---

## The problem

Several people and automated agents share one workstation with two GPUs (an AMD R9700 and an NVIDIA RTX 4060 Ti). Jobs collided over GPU memory, reboots dropped running work, and long jobs could start without review. gpuq coordinates that work with resource limits, approval rules and recovery. Its three-week records show how it was used, not whether it prevented every collision.

## What was built

<figure data-diagram="gpuq-states">
<figcaption>Job states in gpuq. HELD and BLOCKED are side states; an interrupted job is automatically requeued up to a fixed limit.</figcaption>
</figure>


- **One job, one unit.** Each job runs as a transient `systemd-run` unit with a memory cap and CPU quota, to limit the damage a runaway job can do to the host. The scheduler can restart without killing running jobs.
- **Approval by size.** A job's own time cap decides its tier: jobs capped at 6 hours or less run automatically, and longer ones need owner approval. Per-project daily and per-experiment weekly GPU-hour budgets back this up.
- **Approval bound to content.** An approval is tied to a hash of the command, environment, resources and script contents. If someone edits the script after approval, the job is blocked until it is amended and re-approved.
- **No self-review.** The reviewer must be a different session from the submitter.
- **Recovery.**
  - After a reboot, running jobs are marked interrupted and requeued automatically, at most three times per job.
  - The next job waits until GPU memory reads as released twice in a row.
  - Stops escalate from SIGTERM to SIGKILL after a grace period.
- **Fast lane.** Jobs of 10 minutes or less can go ahead of the queue within a time budget.
- **Night window.** Between 00:00 and 08:00 local time, a job still waiting for approval starts without it, once the card is free.
- **RAM admission.** A job starts only if its memory reservation fits the host's reservable RAM and free memory (counting a bounded swap credit and temporarily yielded helper services) covers the request plus headroom. Shorter jobs (up to 6 hours) can backfill behind a RAM-blocked head.
- **Long Bake and fast-track.** A preemptible training campaign that spans many sessions. It uses idle GPU hours and gives the card back when regular work needs it, resuming from verified checkpoints. One owner approval covers the whole campaign. An owner-only `fast-track` mode can hold a card's regular queue for an active campaign until it ends or is paused.
- **Cap warnings, ETA checks and `gpuq extend`.** Agent submissions require an expected runtime (`--est`); jobs running well past it (more than 10 minutes and 25% over) are flagged `QUESTIONED` without stopping. Before a job reaches `--max-time` (up to 30 minutes ahead: 20% of the cap, clamped between 10 and 30 minutes), `gpuq` asks the submitter, who can extend a running job once up to the lesser of 2× its original cap or 12 hours. The wrapper owns the deadline timer, updates a live deadline file and warns the job (15% of the cap, clamped between 2 and 15 minutes; skipped at 4 minutes or less) before enforcing SIGTERM/SIGKILL.
- **Auto-hold on failure.** When a non-bake job ends `FAILED` or `TIMED_OUT`, the scheduler moves waiting jobs from the same project and experiment (submitted before the failure ended) to `HELD`; `gpuq release` restores them without losing their queue place.
- **Card isolation and notify tokens.** Because Vulkan ignores `HIP_VISIBLE_DEVICES` and `CUDA_VISIBLE_DEVICES` (a job booked on the R9700 once put 5.2 GB on the RTX 4060 Ti), `gpuq` pins every job and bake session to its booked card via `MESA_VK_DEVICE_SELECT` (verified once per process with `vulkaninfo`, falling back to `GGML_VK_VISIBLE_DEVICES` alone, never both), sets `GPUQ_GPU`, and attributes any cross-card VRAM spill back to the running job so the other card is not double-booked. `LABCTL_NOTIFY_TOKEN` is passed from the submitter's environment and redacted in CLI output.
- **Verified checkpoint yield and auto-resume.** Jobs longer than the 6-hour automatic cap can enroll a checkpoint manifest (`--resumable-checkpoint`, up to 20 resumes, default 8). Before reaching its time cap, the job saves model, optimizer, RNG, and data-cursor state, writes per-file SHA-256 digests and an advancing step count, and exits with code 85 (leaving code 75 reserved for lock contention). The scheduler verifies every file digest and step advance before requeuing the next slice and automatically re-attaches downstream `--after` evaluation jobs so evaluations wait for final completion.
- **Dual-GPU host-RAM isolation.** On the 48 GB DDR4 host (38 GB reservable RAM, 1 GB headroom, 8 GB swap credit), per-job `MemoryMax` cgroups allow a 28 GB R9700 pretraining run and 9 GB memory-mapped RTX 4060 Ti fine-tuning jobs to execute concurrently without host OOM stalls.

## Results

Over the initial three weeks of operation (2026-11-10 to 2026-11-30 UTC, charted below), gpuq scheduled 1,045 regular jobs (473.8 GPU-hours in finished intervals) and 21 Long Bake sessions across 4 campaigns. Through seven weeks (cutoff 2026-12-28 00:00 UTC), volume reached 1,548 regular jobs (905.9 GPU-hours), 68 enrolled resumable job slices, and 107 Long Bake sessions (91 cleanly yielded, 4 completed, 7 resumed after reboots, 4 failed, 1 running), including 86 sessions (338.1 productive GPU-hours and 417 verified checkpoints) on the active 40 GB R9700 pretraining run.

| Measure | 3-week baseline (to 2026-12-01) | 7-week cumulative (to 2026-12-28) |
|---|---:|---:|
| Regular jobs scheduled | 1,045 | 1,548 |
| Completed | 768 | 1,146 |
| Failed (the job's own command failed) | 150 | 201 |
| Cancelled | 98 | 155 |
| Yielded (verified `exit 85` auto-resume chunks) | — | 16 |
| Timed out | 11 | 18 |
| Interrupted by reboot | 9 | 9 |
| GPU time in finished regular-job intervals | 473.8 hours | 905.9 hours |
| Long Bake sessions (across 4 completed + 1 active campaign) | 21 | 107 |

<figure data-chart="gpuq-outcomes"></figure>

<figure data-chart="gpuq-per-day"></figure>

Codebase: 6,073 lines of Python in tracked non-test modules and 223 test functions on 2026-12-28 (up from 5,856 lines and 218 test functions / 230 collected pytest cases on 2026-12-01), including real systemd transient-unit and forced-cap exit-85 resume integration tests.

## Limits

- **Single host.** gpuq schedules one machine, not a cluster.
- **Cooperative approvals.** Any process running as the lab user could bypass the queue. This avoids root-owned tooling. It is a trust boundary, not a security boundary.
- **Snapshot numbers.** The two charts above retain the initial three-week snapshot (2026-11-10 through 2026-11-30, before 2026-12-01 00:00 UTC, when 9 regular jobs were still queued); the second table column reports cumulative counts through 2026-12-28 00:00 UTC (when 1 regular job was running and 2 were queued). Long Bake sessions (21 at the first cutoff, 107 at the second) are counted separately from regular queue submissions.
