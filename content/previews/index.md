---
title: Preview Features
description: Features you can turn on early. They may change before they go GA.
category: Previews
difficulty: beginner
time: 5 min
surfaces: [dashboard]
tags: [previews, feature-previews, beta]
updated: 2026-12-28
featured: false
---

Preview features are finished enough to use but not yet stable. Almost all ship off, and you turn each one on in **Settings > Developer > Feature Previews**. Expect changes between releases — the UI, the behavior, and sometimes the whole approach can shift before a feature goes GA.

## What's in preview now

| Feature | What it does | Since |
|---------|--------------|-------|
| [Session Environments](session-environments.md) | Run a session in a Coder, Fly.io or boxd workspace instead of the gateway machine | 0.12.0 |
| [Bot messaging](bot-messaging.md) | Channels where you and your Bots talk | 0.17.0 |
| Give each bot its own Slack app and full Slack tools | Connect a Bot to a Slack app of its own (see [Bot messaging](bot-messaging.md)) | 0.17.0 |
| [Ask Kiro Crew](ask-kiro-crew-on-mac.md) | Open a panel over any Mac app and say what to do in it | 0.17.0 |
| [Automations tab](automations.md) | One read-only list of everything that starts work on its own | 0.17.0 |
| [Shared Crew](../concepts/crew-for-teams.md) | Share the gateway over Tailscale with teammates | 0.12.0 |
| Remote dispatch | Let conductor mode run tasks on machines connected via Remote Crew | 0.12.0 |

The settings page lists more switches than this table, which covers the ones the cookbook writes about.

Pinned memory is no longer a preview. Since 0.17.0 it is [on by default](../recipes/make-it-remember.md), with its switch under Settings > Memory.

Ultra Mode left preview in 0.13.0. It is now [conductor mode](../concepts/conductor-mode.md) and needs no switch.

## How to turn one on

1. Open **Settings > Developer > Feature Previews**.
2. Find the feature and turn on its switch.
3. Most switches take effect right away. Some, such as Shared Crew and Bot messaging, need a restart.

Some previews need more than a switch. Session Environments, for example, also needs `KIROCREW_DEV_MODE` set in the gateway's environment and an account with a supported workspace provider.

## What "preview" means

- **It works.** The feature is not a stub. You can use it for real work.
- **It may change.** The team can rename things, move controls, change defaults, or rethink the design between releases.
- **Feedback matters.** The preview period is when the team wants to hear what's awkward, missing, or broken. Use **Request a Feature** in the dashboard.
- **It will graduate or be dropped.** A preview either becomes GA (and the switch goes away) or is removed. Nothing stays in preview forever.

## See also

- [What's new in 0.17](../start/whats-new-0.17.md): the release that added Bot messaging, Ask Kiro Crew and the Automations tab
- [What's new in 0.12](../start/whats-new-0.12.md): the release that added the older previews
