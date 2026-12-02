---
title: labctl research orchestrator
summary: Schedules research tasks, records decisions, and resumes work after a GPU job finishes or an agent session ends.
status: Complete
order: 5
area: infrastructure
metric: "1,959 agent wakes in 20.71 days"
tags: [Python (stdlib), SQLite, systemd, event sourcing]
repo: null
claims: [labctl-wakes, labctl-size, labctl-wakes-detail, labctl-guardrails]
---

## From directive to result

A directive assigns work to a project. The daemon starts an agent session with the project brief, outstanding decisions, and the last recorded result. A session can submit an experiment through the [GPU scheduler](/projects/gpu-scheduler/) and exit. When the job finishes, the next session picks up its output from the event record.

SQLite stores the event history. Each session has a token that expires when its successor starts. A retried report carries the same key, so it contributes one result even if delivery takes several attempts. Repeated failures put the task on hold for review.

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


## Limits

- **Short run.** The cumulative wake counts cover about three weeks (2026-11-10 to 2026-11-30); the two breakdown charts above are from the initial 5.92-day baseline before the streamlining changes, not a record of long-term reliability.
- **Same-user process model.** Agents run as the same OS user, so the guard rails are policy, not isolation. Prompt injection is a known, unmitigated risk.
- **Not built yet.** Several designed features are not built: quotas, session resume and a randomized chaos suite.
