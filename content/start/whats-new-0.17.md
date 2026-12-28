---
title: What's new in 0.17
description: A quick scan of what changed in Kiro Crew 0.17, with links to the pages that cover each piece.
category: Start
difficulty: beginner
time: 8 min
surfaces: [dashboard, cli]
tags: [release, upgrade, whats-new]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew 0.17.0 or later
---

**Problem.** You upgraded to 0.17 and you want to know what is new before you go looking for it. This release changes several defaults, and some of them apply to an existing install while others reach only new ones.

Scan the list below and follow the links for the parts you use.

## Before you upgrade

One rule explains most of this list: a value already stored in your `config.json` wins over a new default. `kirocrew config defaults` lists many of the stored values that still match an old default.

- **Built-in denied-command rules are off, also after an upgrade.** A built-in rule now runs only if you turned it on in 0.17. A rule that was on in 0.16 because you never touched it stops applying. Rules you wrote yourself and rules your organization pins still apply, and a recursive force delete of the root or home directory itself is always refused. Turn on the ones you want under **Settings > Security > Denied Commands**. See [Security](../concepts/security.md).
- **Kiro Crew no longer uses kiro-cli.** Kiro Agent runs on the engine that ships with Kiro Crew, and a saved Kiro CLI choice runs on it too. The kiro-cli sign-in is not read, so sign in under **Settings > Kiro account** or run `kirocrew kas login`. See [Bring your Kiro setup](bring-your-kiro-setup.md).
- **Update overnight is off by default.** Without a stored value, an update now waits until you restart. If your `config.json` already holds `overnight_update: true`, it stays on. Check the switch on **Settings > About**, or run `kirocrew config set overnight_update false`.
- **Pinned memory is on by default.** The agent can pin a memory for the whole chat, when you ask or when it decides to. A stored `memory.pinned_memory: off` stays off. See [Make it remember](../recipes/make-it-remember.md).
- **Sub-agents have a credit budget instead of a turn or time limit.** `agent.subagent_max_credits` (5000) stops a run that spends too much. A stored `agent.subagent_max_turns` is ignored. A stored `agent.subagent_timeout_secs` of 1800 or 10800 is kept, and `kirocrew config defaults --adopt agent.subagent_timeout_secs` removes it. See [Control sub-agent spend](../recipes/control-subagent-spend.md).
- **A plugin that declares hooks is refused.** Kiro Crew rejects the whole agent plugin, its skills and MCP servers included.
- **Long commands move to the background.** In your own Kiro Agent chats, a long tool call becomes a background job and the chat replies when it ends. Each job that ends starts a turn, which uses credits. Turn it off with **Move long commands to the background automatically** under **Settings > Chat > Advanced**.
- **Out-of-date Dashboard fields wake a Bot.** A field a Bot wrote more than 24 hours ago counts as out of date, and Kiro Crew starts a short turn to rewrite it. These turns use credits. See [Bots](../concepts/bots.md).

## Approvals

- **New approval card**: a pending approval is a card above the composer with the whole command and the buttons **Reject**, **Trust** and **Allow once**.
- **Approval modes**: the composer's picker sets Normal, Reads, Approve for me or Trust for this chat. **Default Approval Mode** under Settings > Chat > Sessions sets it for new chats, and YOLO is on Settings > Security.
- **Irreversible cloud commands**: a cloud CLI command that cannot be undone, such as a bucket delete, waits for you in a chat on Normal or Trust. A scheduled run has nobody to ask, so it runs the command and logs it. The list is under **Settings > Security > Irreversible cloud commands**.

See [Pick an approval mode](../recipes/pick-an-approval-mode.md).

## Computer Use

Linux has a built-in driver for X11 and Wayland that needs no download, and a gateway with no desktop can start a private one from Settings > Computer Use. On the same page, **Live view of the agent's window** and **Keep the screen awake while Computer Use runs** are both off by default. See [Let it use your desktop](../recipes/let-it-use-your-desktop.md).

## The agent's browser

Each chat browses in its own window, so one slow page no longer holds up the others. `browser.windows.max_open` caps the open windows and `browser.windows.idle_minutes` closes idle ones. See [Browser](../concepts/browser.md).

## Previews

These are off until you turn them on under **Settings > Developer > Feature Previews**:

- [Bot messaging](../previews/bot-messaging.md): channels where you and your Bots talk, and a Bot's own Slack app.
- [Ask Kiro Crew on a Mac](../previews/ask-kiro-crew-on-mac.md): a small panel over the app in front.
- [Automations](../previews/automations.md): one read-only list of everything that starts work on its own.

## Bots

- **Starred Bots first**: starred Bots stay at the top of the roster. Drag them, or press Alt+Arrow Up and Alt+Arrow Down.
- **Goals without a card**: with `goal` or `key_results` in `agents.<name>.self_apply`, a Bot's own check-ins can change its goals or milestones without asking you.

See [Bots](../concepts/bots.md).

## Sub-agents and usage

- **Health notices**: a dashboard chat gets a notice when one of its sub-agents stalls.
- **Tool calls on the card**: a sub-agent card's **Tool calls** row opens to show each call's input, result and duration.
- **What each model delivered**: `kirocrew usage models` prints runs, clean endings, credits per clean run and median time per model. Add `--by-kind` to split by kind of work.
- **Model per kind of work**: the roles `subagent_coding`, `subagent_research`, `subagent_writing` and `subagent_review` in `agent.role_models` and `agent.role_efforts` are empty by default.

See [Control sub-agent spend](../recipes/control-subagent-spend.md).

## Schedules

- **Approval mode per job**: the **Approval** field on the Schedule page offers Normal, Reads and Trust, and `kirocrew cron add` takes `--approval-mode`.
- **Intervals with a unit**: `--every` accepts `90s`, `30m`, `1h` or `1d`.
- **More jobs at once**: `cron.max_workers` sets how many script and command jobs run at the same time, 4 by default.

See [Schedule real work](../recipes/schedule-real-work.md).

## Knowledge

**Add Source** has an **Available to** choice: every Bot, or one Bot only. Sources you already have stay available to every Bot. See [The knowledge library](../concepts/knowledge-base.md).

## Slack, Telegram and Discord

- **Slack roles**: each person under **Share Slack access** is a **Guest** or a **Member**, and you can change a role from Slack. See [Slack code channels](../recipes/slack-code-channels.md).
- **Slack relay mode**: a Shared Crew on the Kiro relay can use Slack without a Slack token. See [Shared Kiro Crew](../concepts/crew-for-teams.md).
- **Telegram**: `/bots` runs the conversation as one of your Bots. See [Bots](../concepts/bots.md).
- **Discord**: `discord.owner_id` names the one person who approves tool calls. See [Answer from anywhere](../recipes/answer-from-anywhere.md).

## Crew API for local apps

- **Wake a Bot**: `POST /v1/crew/bots/{bot_id}/wake` wakes a Bot.
- **More routes**: an allowed app can search knowledge, start and read workflow runs, upload a file and send a bell notification.

See [Headless API](../concepts/headless-api.md).

## Smaller changes

- **Undo a close**: closing a session shows an **Undo** button.
- **Mark unread**: an agent reply's menu has **Mark unread from here**.
- **Any file type**: chat and Files panel uploads accept every file type, also files with no extension.
- **Office files**: the file panel draws Word, Excel and PowerPoint files without LibreOffice on the host.
- **Traces**: `kirocrew trace list` lists recent traces, newest first.
- **Detached runs**: `kirocrew chat --headless --detach` leaves the run with the gateway after the command exits.
- **App grants**: `kirocrew grants` lists, approves, pauses and revokes the grants apps hold.
- **Turkish**: the dashboard and the reply language are available in Turkish.

## After you upgrade

Run `kirocrew doctor` to check your install, then open **Settings > Security > Denied Commands** and turn on the rules you relied on. For a fresh walkthrough, open [Your first hour](first-hour.md).
