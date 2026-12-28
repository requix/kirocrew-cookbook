---
title: Schedule real work
description: Build a cron job you would keep, test it once, and make it report only when it finds something.
category: Automation
difficulty: intermediate
time: 15 min
surfaces: [dashboard, cli]
tags: [cron, schedules, notifications]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew running (see Your first hour)
---

**Problem.** A morning check or a weekly report should run without you. You do not want to remember to start it, and you do not want to sit and watch it. For this you need a **cron job**: a task Kiro Crew runs on a schedule, on its own.

## Steps

### 1. Ask for it in plain words

You do not write cron syntax. You say when and what:

```prompt
Every weekday at 8am, check my main repo for open PRs that have no review yet, and send me a summary.
```

Kiro Crew creates the job. It picks the schedule from your words ("every weekday at 8am").

### 2. Say where the result goes

By default a scheduled result shows up as a dashboard notification. You can send it to a channel instead:

```prompt
Post the result to my Slack DM.
```

### 3. Smoke-test it now

Do not wait until tomorrow morning to find out it is broken. Trigger it once:

```prompt
Run that scheduled job now so I can see the output.
```

Check the result, and fix the wording if the output is not what you want.

### 4. List and manage your jobs

```prompt
List my scheduled jobs.
Pause the PR-check job.
Change it to run at 9am instead of 8am.
```

You can pause, resume, re-time, or remove any job by asking.

From a terminal, `kirocrew cron list` shows the jobs of every session. Since 0.17.0 `--json` prints them for a script, with each job's last run time and status:

```bash
kirocrew cron list --json
```

### 5. Decide what it may do alone

Nobody sits at the screen at 8am to press Allow. Since 0.17.0 you set each job's approval mode in the **Approval** field on the Schedule page:

| Mode | What a run does without asking | `--approval-mode` |
|---|---|---|
| **Normal** | Read-only commands. This is the default. | `normal` or `default` |
| **Reads** | The same, plus searches of memory, past chats, skills and the knowledge library | `trust_reads` or `reads` |
| **Trust** | Everything your safety and deny rules let through | `trust` or `auto` |

A call that nobody approves in time does not run, and the result names it. So a job that has to write files or call a service while you sleep needs Trust, or a narrower task. **Approve for me** does not work for jobs.

Only you can turn on Reads or Trust. The agent can create the job but not raise its mode, so set it on the Schedule page or from a terminal:

```bash
kirocrew cron update <job-id> --approval-mode trust_reads
```

You can also create the job with its mode in one step. `--every` takes seconds or a unit, such as `90s`, `30m`, `1h` or `1d`:

```bash
kirocrew cron add "pr-check" "List open PRs that have no review yet" --every 2h --approval-mode trust_reads
```

If the agent later changes the job's message, model or schedule, the mode goes back to Normal and you turn it on again.

A cloud command that cannot be undone, such as a bucket delete, asks you in a chat, but in a Trust job it runs without a card and is only written to the security log.

## Pick the right kind of job

There are two kinds of job that run an agent. They differ in cost and in what a run knows about earlier runs.

| Kind | Use for | Why |
|---|---|---|
| **Conversational** | Reminders, summaries, anything that should remember past runs | Keeps context between runs |
| **Lightweight poll** | Checkers, scanners, digests that just report a fact | Cheap, no memory carried, fresh each run |

If your job only checks something and reports ("is the build green?", "any new tickets?"), ask for the **lightweight** kind:

```prompt
Make it a lightweight polling job — no need to remember past runs.
```

That keeps it cheap, because old context is not loaded on every run.

A check that needs no judgment can skip the model altogether. Ask for a **script job** or a **command job**. Since 0.17.0 `cron.max_workers` sets how many of those run at the same time, 4 by default, and the rest wait in line. Jobs that run an agent are not counted. A change needs a gateway restart:

```bash
kirocrew config set cron.max_workers 8
```

## A job worth keeping

For a first cron job, pick one you would miss if it stopped. Some examples:

- **PR babysitter.** Every 2 hours, check your open PR for new review comments; ping you only if there are any.
- **Morning digest.** Weekdays at 8am, summarize overnight activity on your repos.
- **Cost watch.** Daily, read one cloud bill figure and alert only if it crossed a line.

Tell the job to **report only when there is something to report.** If it pings you every run with "nothing happened", you will mute it in a week.

## Verify

- Trigger the job once by hand (step 3). You should get the output you expected.
- List your jobs. The schedule and target should read right.
- Wait for one real fire. It should arrive where you said, on time.

## Gotchas

- **Say the timezone for clock times.** "8am" is ambiguous across zones. Name yours ("8am Berlin time") so it fires when you mean.
- **"List my jobs" shows this session's jobs.** A job you made in another session or on the dashboard may not show here. That does not mean it is gone. Check the Schedule page in the dashboard.
- **A muted job also hides the real alert.** Once you mute a noisy job, you miss the one run that found something. Say in the job's prompt when it should stay quiet.
- **A job on Normal can wait for you.** The smoke test passes because you are there to press Allow, and the 8am run does not. Check the approval mode after the test.
- **Smoke-test before you trust it.** A broken job that says nothing is worse than no job, because you believe the check is running. Trigger it once, right after you make it.

## What you learned

You describe the schedule in words and Kiro Crew builds the job. Say where the result goes, and pick the lightweight kind for jobs that only check something. Trigger the job once by hand before you rely on it, and make it report only when there is something to report.
