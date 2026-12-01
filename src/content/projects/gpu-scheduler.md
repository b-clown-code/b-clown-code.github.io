---
title: gpuq — a GPU job scheduler for a shared workstation
summary: A shared-workstation GPU queue with resource limits, approval rules, budgets, preemptible Long Bakes and reboot recovery, measured over three weeks of use.
status: Complete
order: 4
area: infrastructure
metric: "1,045 jobs over 3 weeks"
tags: [Python, SQLite, systemd, cgroups, ROCm, CUDA, Vulkan]
visual: queue
repo: null
claims: [gpuq-policy, gpuq-jobs, gpuq-size, gpuq-cooperative, gpuq-jobs-per-day, gpuq-features]
---

## The problem

Several people and automated agents share one workstation with two GPUs (an AMD R9700 and an NVIDIA RTX 4060 Ti). Jobs collided over GPU memory, reboots dropped running work, and long jobs could start without review. I directed the development of gpuq to coordinate that work with resource limits, approval rules and recovery. Its three-week records show how it was used, not whether it prevented every collision.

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

## Results

Over three weeks of operation (2026-11-10 to 2026-11-30 UTC), gpuq scheduled 1,045 regular jobs and recorded 473.8 hours of GPU time in finished regular-job intervals. Separately, 4 Long Bake campaigns completed 21 sessions before the cutoff. The outcomes describe that snapshot of use.

| Measure | Value |
|---|---:|
| Regular jobs scheduled, 2026-11-10 to 2026-11-30 | 1,045 |
| Completed | 768 |
| Failed (the job's own command failed) | 150 |
| Cancelled | 98 |
| Timed out | 11 |
| Interrupted by reboot | 9 |
| GPU time in finished regular-job intervals | 473.8 hours |

<figure data-chart="gpuq-outcomes"></figure>

<figure data-chart="gpuq-per-day"></figure>

Codebase: 5,856 lines of Python in tracked non-test modules and 218 test functions (230 collected pytest cases; commit `be147ed` on 2026-11-27 records 230 passed), counted 2026-12-01. The tests include integration tests against real systemd transient units. The suite was not re-run for this count.

## Limits

- **Single host.** gpuq schedules one machine, not a cluster.
- **Cooperative approvals.** Any process running as the lab user could bypass the queue. I chose this to avoid root-owned tooling. It is a trust boundary, not a security boundary.
- **Snapshot numbers.** The regular-job counts above cover 2026-11-10 through 2026-11-30, before 2026-12-01 00:00 UTC. The 9 jobs still queued at that moment are not in the outcome counts, and the 21 Long Bake sessions are reported separately because the event-log aggregator tracks jobs submitted through the regular queue.

## Who did what

I set the policy, and I made the calls on each design question as the scheduler evolved: the tiers, the budgets, binding approvals to job content, the no-self-review rule, the recovery behaviour, cap-extension limits, card pinning, and keeping approvals cooperative. I reviewed the code and tests. Later additions came from problems that agents using the queue reported. AI coding agents wrote all of the code and tests under my direction ([how I use AI agents](/about/#how-i-use-ai-agents)).

## Code

Private. Design notes and a code walkthrough are available on request.
