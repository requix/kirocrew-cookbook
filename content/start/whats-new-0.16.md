---
title: What's new in 0.16
description: A quick scan of what changed in Kiro Crew 0.16, with links to the pages that cover each piece.
category: Start
difficulty: beginner
time: 8 min
surfaces: [dashboard, cli]
tags: [release, upgrade, whats-new]
updated: 2026-12-21
featured: false
prerequisites:
  - Kiro Crew 0.16.0 or later
---

**Problem.** You upgraded to 0.16 and you want to know what is new before you go looking for it. This release has several changes that affect how updates install, what unattended jobs may do, and what the agent's browser can reach.

Scan the list below and follow the links for the parts you use.

## Before you upgrade

Review these changes before upgrading. The first ones change how updates install and what the agent can reach:

- **Updates install overnight.** On a cli.sh install, or the desktop app on macOS, Windows, or a Linux AppImage, Kiro Crew now installs a ready update overnight. To keep it from updating on its own, turn off **Update overnight** in Settings > About. An old `auto_update: false` no longer turns it off.
- **Shell auto-approve patterns approve only what they name.** A hand-written auto-approve pattern for a shell call approves only the commands it names, so a broad pattern may now ask where it approved before.
- **Script jobs follow your deny rules.** A script cron job's `ctx.call_tool` call stops when your deny rules or governance policy would refuse it in chat.
- **The agent's browser can reach your private network.** Pages in Kiro's Chromium can send requests to private-network addresses by default. Turn this off under Settings > Security > Browser.
- **Lessons from unattended turns become findings.** `memory.lesson_origin_gate` now defaults to `enforce`, so a lesson learned only from turns no person sent is stored as an on-topic finding instead of a standing rule. Set it to `off` to keep the previous behavior.
- **Tighter security defaults.** An unsupported proxy scheme such as SOCKS now fails closed instead of connecting directly. In a Shared Crew only the owner can start a Kiro sign-in, switch the account or sign it out. Channels refuse tool calls from a non-owner even with auto-approve on. On Windows, a command grant asks before it covers a second statement in the same command.
- **Settings pages moved.** Language and Import / Export are on the new General page, usage and WakaTime reports are on the new Usage page, and the health readout is on About instead of Overview. Memory sits under Preferences.

## Bot Soul

Each Bot now has its own **Soul**. In the bot editor, describe the Bot in the Soul section and turn on **This Soul sets how it talks**. The Bot then follows its Soul instead of the reply style in Settings, and your reply language still applies.

A Bot's Dashboard tab has a **Refresh** button beside Download that asks the Bot to update its page, and a line above the page says when the Bot last wrote a value. When a worker in the Bot's Sessions list is browsing, its row offers **Live**, which opens that browser in the side panel's Preview tab.

See [Bots](../concepts/bots.md).

## Do not disturb

Turn on **Do not disturb** in Settings > Notifications to hold notifications on every device for a set time (1 hour, 2 hours, until 8:00) or until you turn it off. Held notes wait in the bell under **Show muted**. Critical notifications, approvals, and chats that ask you something or fail still come through.

Under Settings > Notifications > Desktop alerts, **Silence chats opened by Bots and scheduled jobs** (off by default) mutes the sound and desktop toast of their routine turn ends.

Turn off **Remind me about updates** on Settings > About to hide the update popup, the desktop notice and the top bar's update button.

## Let Kiro Agent approve routine actions

On KAS engine 0.66.127 and later, the chat's approval mode picker offers **Approve for me**. Kiro Agent then approves routine actions itself and asks you when it is unsure. The choice resets to off after a gateway restart.

**Approve for me** is offered only in chats you drive from the dashboard, not in chats linked to a channel, a schedule or an app. It also needs the security policy's `approval_modes` rule to list `approve_for_me`. Kiro Crew still checks each action first: risky commands, sensitive files, your approval rules and hooks still apply.

See [Security](../concepts/security.md).

## Sign in with a work account

The Kiro sign-in screen now offers **Work account**, which signs you in with your work email through Okta, Entra ID, or another identity provider. You can add a work email domain or start URL and a Region if your organization needs them. Work account appears only where the sign-in can return to a browser on the same computer.

As since 0.15, if your company sign-in has several Kiro profiles, choose **Change Kiro profile** on Settings > Kiro account to switch profile without signing in again.

## Find chats

### Search one folder
A folder's menu in the sidebar has **Search in this folder**, which limits session search to that folder and its subfolders and shows a removable **In:** chip under the search box.

### Search past the chips
Typing in the session search box shows every match even when a tag or status chip such as Unread or Pinned is on. The chips apply again when you clear the box.

### Search by meaning
With **Session Search by Meaning** (`session.semantic_search`, off by default) on, a result found by meaning carries a **Related** chip.

## Memory graph updates

The Memory page's Graph tab draws every memory as a dot at every zoom level, over a dim round for each topic. The Graph tab opens at once from the picture the browser kept and places new memories in the background. A mouse drag pans the graph, the **Select an area** switch draws a selection box on desktop, and one finger draws one on a touch screen.

### Send memories to a Bot
A chat can offer a card that sends a set of its memories to another Bot, with Send and Undo. A chat that started worker chats can pin memories onto them with the `chat` argument of the `pinned_memory` tool.

See [make it remember](../recipes/make-it-remember.md).

## The agent's browser

### Private network pages
Kiro's Chromium can load pages that fetch from private-network addresses. Settings > Security > Browser turns this off with `browser.local_network_access`. Loopback and cloud metadata addresses stay blocked.

### Trust a site for the chat
The browser's upload approval card has a **Trust** choice for the site beside Allow and Deny. This lets the agent read, click, type in and script that site for the rest of the chat.

See [Browser](../concepts/browser.md) and [let it browse](../recipes/let-it-browse.md).

## MCP servers

### Why a server failed
A failing server's row on the MCP Servers page shows when it last failed, the saved error and a fix hint for a missing command, a rejected sign-in, missing environment values or a timeout.

### OAuth servers on KAS
Remote MCP servers set to enterprise, auto or client credentials OAuth work on newer KAS engines. The chat says when a server needs `oauth.clientSecret` in its MCP config entry.

### Slow starts explained
When MCP servers time out at chat start, the message names each waiting server's place in the start queue, such as "position 4 of 12", so you can judge whether a longer `agent.session_start_timeout_secs` would help.

## Crew API for local apps

- **Own conversations and turns**: a local app with its own Crew API credential can create, list, read, update and delete the conversations its own turns ran in, read back their responses, and cancel its own turns with `POST /v1/responses/{response_id}/cancel`.
- **Approvals and chats**: an app can read its own turns' tool approvals with `GET /v1/crew/approvals` without answering them. With the `chats:list` scope it pages through chat names with `GET /v1/crew/chats`, `after` and `limit`.
- **Conversation events**: an app credential with `conversations:read` reads the event stream of its own conversations, as paged JSON or a live stream.
- **Chat with the app's Bots**: an app whose grant holds `bots:chat` can run a turn with a Bot on one of its own agents through `/v1/responses`, and each tool call waits for the owner.

See [Headless API](../concepts/headless-api.md).

## Command line

- **Security report**: `kirocrew security report [--out FILE]` writes one owner-only JSON file with the policy, retention, audit chain check, denied rule counts and app trust. It changes no setting.
- **JSON from a chat**: `kirocrew chat -m` with `--json` prints one JSON result with the reply, model, usage and error, and exits 0 only when the turn succeeded.
- **Dreaming proposals**: with `memory.dream` set to `propose` (off by default), dreaming also lists topics that many rules repeat, procedure rules that could become a script or skill, and experiences no chat used for 30 days. `kirocrew memory dream list` shows the proposals, and `kirocrew memory dream label` marks each one agree or disagree.

## Skill budgets

`skills.index_budget_chars` raises the startup skill index budget, and `skills.project_always_budget_chars` raises a trusted project's always-on skill budget. Customize > Skills > Context budget shows each value and where it came from.

## Smaller changes

- **Recall your prompts**: pressing Up in an empty composer recalls your last 20 prompts, even in a long chat.
- **Copy the reasoning**: an expanded reasoning block has a copy button that copies the whole reasoning text.
- **Times between messages**: Bot chats show the time as a centred line above a message that comes five minutes or more after the one before it, unless Show Timestamps is off.
- **Pop out a file**: right-clicking a file link in chat offers **Pop out to window** directly under Open in side panel.
- **Keyboard shortcuts**: Settings > Shortcuts has **Stop the reply** (unbound by default) and three **Recent filter** keys.
- **Canvas alignment guides**: alignment and spacing guides show while you move, draw or resize a shape.
- **Canvas shadow toggle**: the shape toolbar has a Shadow toggle, and new shapes start with no shadow.
- **Pin a Shared Crew**: a Shared Crew on the Kiro relay can be pinned to the Crew tab bar in the header.
- **Thinking per Slack channel**: `slack.channels.<id>.show_thinking` overrides `slack.show_thinking` for one Slack channel.

## Fixed in 0.16.1

- **MCP OAuth on KAS**: with kiro-cli 3.10 or later, remote MCP servers that use OAuth sign in on the KAS engine again, and sign-ins saved before the update still work.
- **Git panel**: the Git panel refuses a repository whose submodule declares its own content filter.
- **Browser**: if the gateway cannot resolve a host name, the browser tool's `http_get` no longer connects to loopback, link-local or cloud metadata addresses.

## After you upgrade

Run `kirocrew doctor` to check your install. Then open [Your first hour](first-hour.md) for a fresh walkthrough, or [How it fits together](../concepts/how-it-fits.md) for the big picture.
