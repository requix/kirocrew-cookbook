---
title: "Automations: see everything that starts work"
description: One read-only list of the schedules, check-ins, loops, monitors and webhooks that can start work on your Kiro Crew.
category: Previews
difficulty: beginner
time: 5 min
surfaces: [dashboard]
tags: [automations, schedules, monitors, webhooks, preview]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew 0.17.0 or later
---

Work starts on its own from many places: a cron job, a Bot's check-in, a loop in some chat, a webhook. Each has its own page, so when credits go down overnight you have to look through all of them.

The Automations tab, a preview in 0.17.0, puts them in one list. It is read-only, and it may change between releases.

## Turn it on

1. Open **Settings > Developer > Feature Previews** and turn on **Automations tab**. The switch needs no restart.
2. Open **Customize** and choose **Automations**.

## What it lists

The tab has three groups:

| Group | What is in it |
|---|---|
| **Time** | Schedules, Bot check-ins and `HEARTBEAT.md` tasks |
| **Watches** | Loops, monitors and conductor patrols |
| **Events** | Webhook sources, webhook callbacks and MCP resource subscriptions |

Each row shows a name, the kind, the owner and a state such as **Active**, **Paused**, **Held**, **Failing** or **Not running**. Next and last run appear when they are known. Click a row for its details. The list refreshes every 30 seconds.

Rows marked **Managed** are kept by a feature, for example a goal check-in, a `HEARTBEAT.md` task or the job that wakes Bots with out-of-date Dashboard fields.

## Change something

The tab itself has no controls. Open a row and follow its link to the page that has them:

- **Open in Schedule** for a cron job
- **Open Bot** for a check-in
- **Open chat** for a loop, a monitor or a subscription
- **Open in Webhooks** for a webhook

Some rows have no link. You change a `HEARTBEAT.md` task in the file, and you stop the job that wakes Bots with `kirocrew cron pause` and its id from `kirocrew cron list`.

## Verify

1. Open **Time** and compare the schedules with your Schedule page.
2. Open one row and follow its link. It should land on the job, Bot or chat it names.

## Limits and what can go wrong

- **A schedule shows no target.** Where a job delivers is decided when it runs, so the list leaves it empty.
- **A row hides the prompt.** The list never shows a job's message, script or command. Open the job to read it.
- **MCP events are missing.** Subscriptions to MCP events are worked out while Bots run and are not stored, so they are not listed.
- **"Counts leave out unreadable files."** One of the stored lists could not be read. The other sections still work.
- **Not running.** The entry is saved, but the service that would start it is not running in this gateway.

To create the jobs you see here, start with [Schedule real work](../recipes/schedule-real-work.md).
