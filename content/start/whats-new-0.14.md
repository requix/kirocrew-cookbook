---
title: What's new in 0.14
description: A quick scan of what changed in Kiro Crew 0.14, with links to the pages that cover each piece.
category: Start
difficulty: beginner
time: 7 min
surfaces: [dashboard, cli]
tags: [release, upgrade, whats-new]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew 0.14.0 or later
---

**Problem.** You upgraded to 0.14 and you want to know what is new before you go looking for it. Some of it is on new pages, and some defaults changed without you touching them.

Scan the list below and follow the links for the parts you use. 0.14.1 is a hot patch on top of 0.14.0, and its changes are listed at the end.

## Search, canvas and context

### Search all chats and Search this chat
Press Cmd+Shift+F (Ctrl+Shift+F) to search every message across all your chats. Results are grouped by chat, and picking one opens that chat at that message. The same search is in the sidebar's Sort and filter sessions menu as Search all chats.

Inside a chat, Cmd+F (Ctrl+F) opens Search this chat. Before you type anything it browses the chat by date, or by Images, Files, Links, Videos, PDFs, HTML, Widgets and Pinned. If you want search to also find a conversation you can only describe, turn on `session.semantic_search` (off by default).

### Canvas in Artifacts
The Artifacts page has a New canvas button. A canvas is a whiteboard of shapes, stickies, connectors and text that saves as you go, and an agent can save one too. It opens on its own full page. Option+drag (Alt+drag) drags a copy, Ctrl skips snapping, and a sticky comes from the dock or the S key.

### Prompt as sent
The side panel's Context breakdown tab adds Prompt as sent. Select a turn and it shows the text that turn sent, with credentials masked.

## Memory gets its own page

Memory moved out of Settings > Overview and the Developer memory graph. **Settings > Memory** now holds a Graph view, topic search and a store switcher.

- The Audit tab lists every memory write that was made or refused, with filters, a date range, the before and after values and the rule a refusal broke. Each Bot's memory page has the same tab.
- More actions > Test recall shows the memory, lessons and facts a new session would start with, and what a task you type would recall.
- Each experience in the main store shows a strength chip and a fade curve. A Strength filter (Strong, Fading soon, Faded) sorts them.
- Ask a Bot to clean up its memory and it proposes deletes and edits on one card. You tick what to apply.

On the terminal, `kirocrew memory import-text <file>` lists the facts in a text file that memory does not hold yet and saves the ones you confirm. `kirocrew memory forget --file <path>` forgets a list of keys after one confirmation. The relevance rule is on by default, so short shared words no longer pull unrelated findings into a new session. Set `memory.relevance_rule` to `off` to get the old behavior back.

See the [make it remember recipe](../recipes/make-it-remember.md).

## Kiro Crew without a dashboard

`kirocrew gateway --headless` (or `kirocrew service install --headless`) starts the gateway with the Crew API and no dashboard. An OpenAI-style client with a bearer credential from `kirocrew token --bearer` runs a turn through `POST /v1/responses`, streamed if it asks. It can read a finished turn back for 30 days with `GET /v1/responses/{id}`.

Conversations keep several turns together. Create one with `POST /v1/conversations`, then pass `conversation` or `previous_response_id` on the next response. `dashboard.entry_port` (off by default, applied after a restart) serves the Crew API alone on a second loopback port, for a reverse proxy on the same computer.

For a single unattended chat, use `kirocrew chat --headless`. It takes `--mode conductor`, `--approval-mode trust`, `--until-done`, `--timeout` (6 hours unless you set it, `0` for no limit), `--budget` and `--json`, and it exits with a distinct code for each outcome. `kirocrew chat --continue` reopens the latest terminal chat in the current folder. A headless `kirocrew run` also changed in 0.14.1: it exits 1 when a tool call needed an approval it could not get, instead of passing the step.

## Remote Crew is on by default

Settings > Remote Crew adds and connects a crew straight away. No tunnel opens until you connect one. The header Crew switcher shows Local and the crew on screen as tabs, and lists SSH, SSM, Fargate and relay Crews under one Remote Crews heading.

Once you sign in to Kiro, the Crews you can reach through the Kiro relay appear. A Crew on a personal Kiro sign-in hosts through the relay by default, and `kirocrew remote-control on` needs no relay settings first. The launch form takes a custom instance type and shows an approximate price for each size.

## Access you grant

### AWS after approval
An agent in a chat whose AWS files are hidden can now ask for AWS access. When you answer Yes on the approval card for the account and role shown, the `aws` commands of every chat that asks for that account and role get short-lived credentials until Kiro Crew restarts. This does not cover scheduled runs, governed hosts or Windows. Every chat also gets a note on which AWS access works at its sandbox tier, so the agent stops guessing `--profile` names.

Three built-in rules in Settings > Security > Denied Commands refuse `aws configure export-credentials`, `aws configure get` of a secret key or session token, and `ada credentials print`. Since 0.17 built-in rules are off until you turn them on, see [Security](../concepts/security.md).

### SSH agent
Settings > Security has an SSH agent card. Allow SSH agent lets sessions use your SSH keys for git over SSH and commit signing. Stop allowing SSH agent takes it back.

See [Security](../concepts/security.md).

## Slack

### Steer by default
A Slack message you send while a reply runs is now folded into that reply, and the message gets a hook arrow reaction. Use `!queue <msg>` to answer it after the reply, or `!steer <msg>` to force a steer. If you prefer the old behavior, set `messaging.queue_mode` to `queue`. A top-level message that ends with :thread: or 🧵 gets no reply, so you can name a topic and then talk in its thread.

### Hand a channel to one Bot
`!channel bot <name>` lets one Bot answer every thread of a channel in its own chat. `!channel conductor on` does the same with one Conductor chat, when `slack.thread_conductor` is on. The owner's `!bot <name>` in a thread joins that thread to the Bot's open dashboard chat until `!bot off`.

### Code channels
A code channel whose agent starts helper agents keeps a pinned work board with each helper's state, pull request, CI and wrap-up. It has a Workers tab with Stop, and a context bar with a Create PR button.

See the [Slack code channels recipe](../recipes/slack-code-channels.md).

## A browser per chat

Settings > Browser > Browser isolation adds Isolated browser per chat. Each chat gets its own cookies and sign-ins, so two chats can be signed in to different accounts of the same site.

`browser.run.max_ops`, `browser.run.max_repeats` and `browser.run.max_minutes` (all off by default) stop a chat's browser run after a number of steps, a run of identical steps, or a number of minutes. The agent is told to try something else or to say where it got to.

The browser itself can now read a page's full text, fill fields, paste rich text and tables, upload files and folders, and act in a popup or sign-in window. A browser approval card's Trust menu can trust reading, or reading, clicking, typing and uploading, on one site for the session.

See the [let it browse recipe](../recipes/let-it-browse.md) and [Browser](../concepts/browser.md).

## One-click updates

On a managed install, the owner's Update button in Settings > About, the update dialog, What's new or the update pill installs a newer release of the same channel at once, then offers Restart. There is no host approval step. A channel switch, an unofficial source or a policy-managed install still shows the one command to run on the host.

A Remote Crew update that waits for a busy crew lists the chats and scheduled jobs it waits on in the crew's row. Settings > Notifications > Sources gains Kiro Crew updates, so you can mute update notices without muting agent notes.

## Harnesses and your Kiro account

- **Google Antigravity** joins Settings > Agent Harness. Only Antigravity ACP release 1.4.4 works.
- **Kiro Agent's built-in engine** is the default once Kiro Crew's own sign-in works. Settings > Agent Harness > Engine switches between it and Kiro CLI.
- **Settings > Kiro account** now holds sign-in, sign-out and account switching. The rail's Settings row reads Account & Settings.
- A Bot can run its chats and workers on Pi, and a harness this host cannot sandbox shows as unavailable instead of failing every later session.

## Smaller changes

- `kirocrew usage` prints your credit spend per day, or `--by model`, `agent`, `channel` or `session`.
- `kirocrew cron history <job-id>` lists a job's past runs, and `kirocrew mcp reload <server>` recycles one MCP server.
- `kirocrew artifact show SLUG --docx FILE` writes an artifact to a Word file. `--xlsx FILE` writes its tables to a spreadsheet.
- A Bot's Profile card adds Make a copy, and a Bot's sessions appear in your Sessions list in the Bot's folder. Turn that off with Show <name> in my Sessions on the Bot's Sessions tab.
- The built-in best-of-n skill runs one coding task on several models and shows the attempts on one comparison card. `/workflow ci-red-triage <pr>` is the first built-in workflow.
- The Discord bot gets a Stop button on streaming replies, and the Schedule page's job form adds a Telegram destination.

See [Bots](../concepts/bots.md).

## Fixed in 0.14.1

- A new chat on Kiro's agent engine waits longer while the MCP startup queue keeps moving, and the MCP gateway daemon no longer restarts in a loop.
- On Linux machines with many cores, the gateway uses less CPU when it compares vectors. An `OPENBLAS_NUM_THREADS` you set yourself still decides the pool size.
- When the connection to a remote crew reports that its machine is stopped, Kiro Crew tells you to start the machine and connect again.
- Claude Code chats show the browser live view card when the agent uses the browser.

## After you upgrade

Run `kirocrew doctor` to check your install. Then open [Your first hour](first-hour.md) for a fresh walkthrough, or [How it fits together](../concepts/how-it-fits.md) for the big picture.
