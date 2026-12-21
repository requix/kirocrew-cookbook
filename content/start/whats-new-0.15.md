---
title: What's new in 0.15
description: A quick scan of what changed in Kiro Crew 0.15, with links to the pages that cover each piece.
category: Start
difficulty: beginner
time: 8 min
surfaces: [dashboard, cli]
tags: [release, upgrade, whats-new]
updated: 2026-12-21
featured: false
prerequisites:
  - Kiro Crew 0.15.0 or later
---

**Problem.** You upgraded to 0.15 and you want to know what is new before you go looking for it. Some of it is a new page, some of it is a default that changed under you.

Scan the list below and follow the links for the parts you use.

## Watch a turn

Once a dashboard chat turn has run past a minute, a **Running for** chip above the composer shows how long it has run on the gateway's clock. If the turn-done notification is off, the chip offers **Notify me when done**. Choose **Don't offer again** to hide that offer on this device.

## Bots you can pause and measure

### Bot usage
A Bot's Profile tab has a **Credits used** row. Tapping it opens a page with the Credits used card and a Usage card. The Usage card totals credits or cost, model calls, input tokens and output tokens across the Bot's own chat, its worker sessions and its scheduled jobs. Choose **Today**, **7 days** or **30 days**, and the card shows **Not reported** for any value it did not measure.

### Pause a Bot
**Pause**, beside Fresh start on a Bot's Profile card, asks you to confirm, then stops its current turn and running workers and holds its Heartbeat, check-ins, own schedules and waiting messages until you press **Resume**. A paused Bot's row on the Bots page shows **Paused**.

### Bot faces
On the Bots page, the owner can press the face on a Bot's Profile card to open **Edit avatar**. Under Settings > Display > Bots, **Bot status mark** switches between **Moving dot** (default) and **Colored dot** for a still dot whose color tells you whether the Bot is working, needs you, has failed or is on watch.

See [Bots](../concepts/bots.md).

## Memory graph and pinned memories

### Memory graph
The Graph tab of Settings > Memory groups every fact, lesson and experience into named topics. You can tap a memory to open its details or draw a box around several to see them in the Memories list. Memories light up on the graph when a recall or a new session reads them.

### Pin memories to a chat (Preview)
Turn on **Pinned memory** in the Settings tab of Settings > Memory and ask the agent in a chat to pin memories you already have. With Pinned memory on, a chat's side panel gains a **Pinned memory** item that shows the full text of every pin. Pinned memories survive compaction—the chat gets the current text of every pin again after each compaction.

### Memory search modes
The agent's memory_recall tool gains a **mode** parameter: **words** searches by word, **meaning** searches by meaning, **exact** finds memories that name an identifier, **latest** lists the newest on a subject and **browse** lists keys under a prefix. The default **auto** ranks as before.

See [make it remember](../recipes/make-it-remember.md).

## Canvas and artifacts

### Free lines on the canvas
On the Artifacts page's canvas, the Connector tool (L) now starts a line or arrow from any point. An end dropped on a shape attaches to it; an end dropped on empty canvas stays free and snaps to the grid unless you hold Ctrl. Drag a line with both ends free to move it; double-click it to add a label.

### Pictures on the canvas
Drop or paste a PNG, JPEG, WebP or GIF picture up to 10 MiB, or choose **Add image** in the dock. You can move, resize, connect or describe the picture like a shape.

### Canvas styles
Shapes and stickies gain **Bold** and **Strikethrough** buttons. Cmd+B, Cmd+I, Cmd+U and Cmd+Shift+X (Ctrl instead of Cmd on Windows and Linux) set bold, italic, underline and strikethrough on any box. Right-clicking a selection offers **Set as default style** and **Reset default style**.

## Crew API expansions

### Cancel a turn
The machine owner can stop a running Crew API turn with `POST /v1/responses/{response_id}/cancel` and get its Response back.

### Event stream
The owner can call `GET /v1/crew/events` without a conversation to read the whole instance's stream of created and deleted conversations and revoked grants, with `Accept: text/event-stream` for Server-Sent Events that resume from `Last-Event-ID`.

### Artifacts through the Crew API
The machine owner, or an app holding `artifacts:write`, can save artifacts with `POST /v1/crew/artifacts`. An app holding `artifacts:read` can list and read them, and `PATCH` and `DELETE` change and delete an artifact.

### Bots and retries
The machine owner can read a Bot's goals with `GET /v1/crew/bots/{bot_id}/goals` and its reports with `GET /v1/crew/bots/{bot_id}/reports`. The Crew API honors an `Idempotency-Key` header on `POST /v1/responses`, on the conversation routes and on the artifact routes.

See [Headless API](../concepts/headless-api.md).

## Harnesses on Windows

### Codex, OpenCode and Copilot CLI on Windows
On native Windows you can now start the OpenAI Codex, OpenCode or GitHub Copilot CLI harness by choosing it in `agent.acp_backend`, as long as `agent.sandbox` is not off. The harness then cannot read your credential files or write outside the project and its working folders.

### Leave Claude's auto mode
On Claude Code, the model picker shows an **Auto mode** switch while a chat runs in auto mode. Turning it off moves the session to the default mode between replies, so tool calls come to you for approval again.

## Hooks and skills

### Hooks for one Bot or folder
On the Hooks tab of the Capabilities page, a hook's **Runs in** picker limits it to one Bot, with its chat, tasks and sub-agents, or to chats working in one folder. The hooks folder is now read-only to agents.

### Skills in the terminal
`kirocrew skills list` prints the pending skill candidates (`--live` for the live skills, `--all` for both, `--json` for script output) and `kirocrew skills show <slug>` prints one candidate.

## Apps update themselves

Settings > About gains **Installed app updates** with **Update apps automatically** (off by default), which checks every 6 hours and installs a new version once the app is idle. An update that asks for new permissions waits for you. An app's page has its own **Update automatically** choice to override it.

## Smaller changes

- **Recall your prompts**: pressing Up in an empty composer recalls your last 20 prompts.
- **Copy a message link**: each hit in the Search all chats dialog has a **Copy link** button.
- **Paste code as code**: code you paste into the composer is sent as a fenced code block tagged with its language.
- **Chat expiry per folder**: a chat folder's settings dialog has a **Chat expiry time (hours)** field.
- **Get a closed chat back**: a chat folder's menu gains a **Recently closed** submenu listing up to five sessions.
- **Credit spike alert**: while the dashboard is open, the bell tells you once a day when today's credits reach a multiple of your recent daily average set in `telemetry.day_spike_factor`.
- **Save a chat as an eval**: `kirocrew eval capture <chat key>` saves a recorded chat as an eval scenario file.

## After you upgrade

Run `kirocrew doctor` to check your install. Then open [Your first hour](first-hour.md) for a fresh walkthrough, or [How it fits together](../concepts/how-it-fits.md) for the big picture.
