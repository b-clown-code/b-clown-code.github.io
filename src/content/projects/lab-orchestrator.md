---
title: labctl research orchestrator
summary: Scheduled research tasks, recorded decisions, and resumed agent sessions after GPU jobs across a three-week November 2026 run (1,959 wakes) before being retired in December 2026 in favor of file-backed ledgers and gpuq checkpoint-yield scheduling.
status: Complete · Retired Dec 2026
order: 5
area: infrastructure
metric: "1,959 agent wakes in 20.71 days"
tags: [Python (stdlib), SQLite, systemd, event sourcing]
repo: null
claims: [labctl-wakes, labctl-size, labctl-wakes-detail, labctl-guardrails, labctl-retirement]
---

## From directive to result

A directive assigned work to a project. The daemon started an agent session with the project brief, outstanding decisions, and the last recorded result. A session could submit an experiment through the [GPU scheduler](/projects/gpu-scheduler/) and exit; when the job finished, the next session picked up its output from the event record.

SQLite stored the event history. Each session had a token that expired when its successor started. A retried report carried the same key, so it contributed one result even if delivery took several attempts. Repeated failures put the task on hold for review.

## Results

| Measure | Value |
|---|---:|
| Agent wakes, 2026-11-10 07:00 to 2026-12-01 00:00 UTC (20.71 days) | 1,959 |
| GPU-only wakes (sole trigger: finished GPU job) | 223 |
| Directives completed (DONE) | 476 |
| Code | 8,104 lines of standard-library Python in the `labctl` package (counted 2026-12-01) |
| Tests | 527 test functions / 608 collected pytest cases (608 passed on 2026-11-30) |

The two charts below come from the initial 5.92-day baseline (533 wakes, 2026-11-10 07:00 to 2026-11-16 05:00 UTC), recorded before the streamlining changes.

<figure data-chart="labctl-wakes-role"></figure>

<figure data-chart="labctl-triggers"></figure>

<figure class="shot">
<img src="/img/labctl-board.png" alt="The labctl status board showing a pending decision and a GPU approval request." width="1080" height="590" loading="lazy">
<figcaption>The read-only status board (test data)</figcaption>
</figure>

## Why I retired it

On 2026-12-01, after 1,959 wakes and 81 completed studies, I shut `labctl` down. An always-on wake daemon added state to debug and nudged experiments toward short-horizon metric chasing without providing OS-level isolation, whereas multi-week model training mostly needed reliable checkpointing and clear plain-text provenance. Later work replaced `labctl` with version-controlled Markdown and JSON ledgers paired directly with [gpuq](/projects/gpu-scheduler/) checkpoint-yield scheduling.

## Limits

- **Short run.** The cumulative wake counts cover about three weeks (2026-11-10 to 2026-11-30); the two breakdown charts above are from the initial 5.92-day baseline before the streamlining changes, not a record of long-term reliability.
- **Same-user process model.** Agents ran as the same OS user, so the guard rails were policy, not isolation. Prompt injection was a known, unmitigated risk.
- **Unbuilt before retirement.** Several designed features—quotas, session resume, and a randomized chaos suite—were not built before `labctl` was archived on 2026-12-01.
