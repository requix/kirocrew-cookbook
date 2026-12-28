---
title: Give a bot a dashboard
description: Set up a custom dashboard so your bot shows where its work stands in one glance.
category: Automation
difficulty: intermediate
time: 15 min
surfaces: [dashboard]
tags: [bots, crewmates, dashboard, goals]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew running (see Your first hour)
  - A bot with a goal set (see Design your first bot)
---

**Problem.** To see what your bot has done, you scroll its chat transcript. What is in flight? What is blocked? What needs you? The answers are in there, but you have to read a lot of messages to find them.

A dashboard is one page that answers those questions. The bot writes it and keeps it current, so you open the tab, see the state, and go back to your own work.

## What the dashboard shows

A bot's Dashboard tab is a live view of the bot's work. The bot can write its own page or use a built-in one. The built-in **Project report** page has:

| Block | What it answers |
|---|---|
| Headline | How many tasks are in flight, what the bot spent, how many need you |
| Status cards | In flight, accepted, credits spent, needs attention |
| Trend lines | Credits per hour, tasks accepted over time |
| Needs you | One card per item: blocked tasks, open questions, decisions waiting |
| Work tree | Every workstream and task, with progress and cost on each row |

The bot fills these from its work ledger and its own notes. When it finishes a task, the dashboard updates. When something blocks, it shows up in the "needs you" section.

## Steps

### 1. Make sure the bot has a goal and milestones

The bot builds its page around its goal and milestones, and the offer card below only comes once it has a goal and confirmed milestones. If you skipped those:

```prompt
Let's set a goal for this bot.
```

The bot proposes a goal card. Press it, and the bot proposes milestones. Press those too.

### 2. Accept the dashboard offer

If the Dashboard tab has no page yet, the bot builds its own page when it has progress to report, with no card. If the tab shows a template page you picked, the bot asks once, after milestones are confirmed, with `offer_dashboard_page`. You see a card in the chat:

> Want me to build a Dashboard page around your goal?

Press the card. The bot writes the page and it goes live on the bot's Dashboard tab.

If you already dismissed this card, the bot does not offer again by default. You can ask it directly:

```prompt
Build me a dashboard page for this work.
```

### 3. Check the Dashboard tab

Open the bot on the Bots page. Switch from Chat to the **Dashboard** tab. On the Project report page you should see:

- The headline summary
- Cards for status and spend
- The needs-you section (empty if nothing is blocked)
- The work tree (populated as tasks run)

If the page is blank, the bot has no page yet or has not run any tasks yet. Give it something to do and check back.

### 4. Let the bot update it

Numbers on the page come from the bot's crew log, so they update on their own. The bot fills its own fields (the verdict, notes) with `dashboard_write` when:

- A task completes or changes state
- Something gets blocked
- The bot records a milestone reading
- The heartbeat wakes and the bot does work

You do not need to ask the bot to refresh the page.

### 5. Customize what it shows (optional)

If you want a different layout or different data:

```prompt
Add a section showing the last 5 completed tasks with their duration.
```

The bot adjusts the page. What it can show depends on what it tracks: the work ledger, milestone readings, and any notes the bot writes itself.

## How the bot writes to the dashboard

The dashboard is a template filled from folds in the bot's crew log. A fold is a summary computed from the log entries. This has three consequences:

- **No model call to read it.** The page renders from stored data, so opening it does not ask the model anything.
- **Agentic values are marked.** When the bot writes something itself (a verdict, a note, a priority), the page shows that this is the bot's own claim and not a recorded fact.
- **The bot cannot fake the numbers.** Credits, task counts, and durations come from the log. The bot fills only the qualitative parts (the verdict, the blocked-item notes), and those are labeled.

The bot uses these tools:

- `dashboard_write`: writes one of the bot's own fields (a verdict, a note)
- `dashboard_save`: saves a draft of the page
- `dashboard_apply`: puts a page live as a new version
- `dashboard_preview`: shows you a built-in page to look at, without changing yours

## The verdict line

At the top of the Project report page is a one-line verdict. The bot writes this to summarize the state:

- **on_track**: work is moving, nothing blocked
- **needs_you**: something is waiting on your input
- **blocked**: the bot is stuck
- **no_word**: the page's fallback, shown as "No word yet"

A verdict can go stale. When the project log moves on after the bot wrote it, the page shows `no_word` instead, so an old "on track" does not stay up over a run that has changed since.

## Verify

- The Dashboard tab shows real data, at least in the summary cards.
- Run a task and watch the dashboard update.
- Block something deliberately (ask the bot a question it cannot answer without you). It should show in the needs-you section.
- Check that the verdict line matches the state of the tasks.

## Gotchas

- **No offer without a goal.** The offer card only comes after goals and milestones are set. If you skip those, there is nothing to build the page around.
- **The offer comes once.** If you dismiss the card, the bot does not offer again automatically. Ask directly if you change your mind.
- **Agentic values are the bot's opinion.** The log does not record the verdict, the notes or the priorities as facts. They are what the bot thinks, and the page marks them so you can tell them apart.
- **A blank page means no page or no work yet.** The dashboard draws from the bot's work, so without tasks there is no data. Run something first.
- **The dashboard is per-bot.** Each bot gets its own page. There is no cross-bot rollup.

## What you learned

A dashboard shows where a bot's work stands, so you do not have to scroll the transcript. The bot builds it, or offers to, around the goals and milestones you set, and it updates automatically as work happens. When you read it, remember that the numbers come from the log, while the verdict line and notes are the bot's own claims.
