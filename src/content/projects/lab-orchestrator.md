---
title: labctl — running a research lab with AI agents
summary: A deterministic daemon that wakes short-lived AI agents from durable state, with fencing, idempotent writes, crash recovery and fault injection.
status: Complete
order: 5
area: infrastructure
metric: "1,959 agent wakes in 20.71 days"
tags: [Python (stdlib), SQLite, systemd, event sourcing]
repo: null
claims: [labctl-wakes, labctl-size, labctl-wakes-detail, labctl-guardrails]
---

## The problem

I run several research projects at once, with AI coding agents doing all of the implementation. Long-running agent sessions drift, lose context and fail in ways that are hard to detect. I wanted the agents to be disposable and the *state* to be durable. Then a crash, a reboot or a bad agent could not corrupt the lab's record of what was decided and what was run.

## What was built

<figure data-diagram="labctl-architecture">
<figcaption>Owner, Director, one Lead per project, and their Tracks, plus a Maintainer agent (maintainer:labctl) that maintains labctl itself. A daemon that makes no model calls dispatches wakes from a durable event log; GPU access goes only through gpuq.</figcaption>
</figure>


- **Deterministic core.** A daemon with no AI model calls decides when to wake an agent, based on an event-sourced record in SQLite. Every wake starts a fresh session, with a briefing rebuilt from that durable state.
- **Fencing.** Each wake carries a capability token. Commands that change state are refused unless that wake is still the live one. This stops a stale or restarted agent from writing over newer work.
- **Idempotent writes.** Tasks and reports carry a unique key per creator, so a retried command cannot create a duplicate.
- **Crash recovery.**
  - The result is written before state is updated.
  - Agent processes survive a daemon restart.
  - The daemon tells a reboot apart from a crash.
  - Unacknowledged messages are redelivered, and lingering background processes are stopped after a 60-second grace period once a wake writes its final result.
  - Three failures in a row put an agent on hold and ask me for a decision.
- **Wake chaining and quiet deliveries.**
  - A wake that exits with `continue` schedules a `continue_work` follow-up on the next tick, charged to its directive's wake budget and capped at 6 consecutive wakes (2 when unattributed).
  - Informational `fyi` events (such as closed sub-tasks or clean GPU finishes while dependent or soon-to-finish work within a 1-hour horizon is still live) wait for and are acknowledged by the next real wake instead of triggering one on their own.
  - A 5-minute sweep checks for active directives idle past 4 hours (`shadow` mode alerts the director; `on` mode nudges up to 2 times) and reports exhausted wake budgets.
- **Fault injection.** A test hook kills a wake right after a named operation. Scenario tests then check that the system recovers.
- **Guard rails.**
  - At most two live agents, and one per repository.
  - A usage budget gate: headless Claude wakes emit utilization events (`stream-json`) to keep readings current, with a bounded fallback allowance of 6 blind wakes when a five-hour reading is stale or post-reset and at least 25 percentage points below the priority threshold.
  - Agents can't push to git, and get GPU access only through [gpuq](/projects/gpu-scheduler/); sandboxed wakes route mutating `gpuq` commands through a daemon relay (`labctl gpuq`) that enforces job ownership and caps self-releases at 2 per experiment per 24 hours.
  - A read-only web status board bound to localhost.
  - Per-directive wake budgets (default 12; running out raises a decision for me), time-limited path grants for file access (10 minutes to 14 days, honoured in post-wake scope checks), and limited-use notify tokens (1–20 uses) that let a detached job (such as a GPU run) send a normal-priority message to one named agent.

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
<img src="/img/labctl-board.png" alt="Screenshot of the labctl status board showing a summary banner and a "Needs you" list with a pending decision and a GPU approval request, each with a copyable command." width="1080" height="590" loading="lazy">
<figcaption>The read-only status board (test data)</figcaption>
</figure>


## Limits

- **Short run.** The cumulative wake counts cover about three weeks (2026-11-10 to 2026-11-30); the two breakdown charts above are from the initial 5.92-day baseline before the streamlining changes, not a record of long-term reliability.
- **Same-user process model.** Agents run as the same OS user, so the guard rails are policy, not isolation. Prompt injection is a known, unmitigated risk.
- **Not built yet.** Several designed features are not built: quotas, session resume and a randomized chaos suite.

## Who did what

I decided how the lab should run:
- the role hierarchy,
- what is durable and what is disposable,
- the admission limits,
- what agents may and may not do.

I approve the design changes and review the results. AI coding agents wrote all of the code and tests under my direction ([how I use AI agents](/about/#how-i-use-ai-agents)).

## Code

Private. Available to walk through in an interview.
