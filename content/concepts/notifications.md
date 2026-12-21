---
title: "Notifications and Do not disturb"
description: How notifications reach you, what Do not disturb holds back, and which alerts always come through.
category: Concepts
difficulty: beginner
time: 8 min
surfaces: [dashboard]
tags: [notifications, dnd, alerts]
updated: 2026-12-21
featured: false
prerequisites:
  - Kiro Crew 0.16.0 or later
---

Kiro Crew sends notifications when work finishes, when something needs your attention, and when things go wrong. Some of these you want to see right away. Others can wait. Do not disturb lets you decide which is which.

## The notification sources

Notifications come from several places:

- **Turn finished** — an agent completed a reply.
- **Approval needed** — a tool call needs your yes before it runs.
- **Chat failed** — a turn ended with an error.
- **Bot routine work** — a Bot's heartbeat or scheduled job finished.
- **Waiting for answer** — the agent asked you a question.

Each source is either **routine** (can wait) or **critical** (should interrupt you). Critical notifications always come through, even with Do not disturb on.

## Do not disturb

Turn on **Do not disturb** in Settings > Notifications to hold routine notifications. Pick how long: 1 hour, 2 hours, until 8:00 the next morning, or until you turn it off yourself.

```widget notification-flow
```

While DND is on:
- Routine notifications (turn finished, Bot work) go to the bell under **Show muted**
- Critical notifications (approvals, errors, questions) still show and make a sound
- Push notifications to your phone are also silenced

## Silence Bot chats

Under Settings > Notifications > Desktop alerts, **Silence chats opened by Bots and scheduled jobs** (off by default) goes further: it mutes the sound and desktop toast of routine turn completions in those chats. Use it when you have Bots working in the background and you do not want a notification every time one finishes a step.

This setting works alongside Do not disturb. With both on, Bot chats are completely quiet unless something needs your attention.

## Update reminders

Turn off **Remind me about updates** on Settings > About to hide the update popup, the desktop notice and the top bar's update button. Updates still install overnight by default (see [What's new in 0.16](../start/whats-new-0.16.md)), but Kiro Crew stops telling you about them.

## What always comes through

These notifications ignore Do not disturb:

| Notification | Why it comes through |
|---|---|
| Approval needed | Work is blocked until you answer |
| Chat failed | You need to know something went wrong |
| Waiting for answer | The agent asked you a question |
| Approvals and questions from held chats | Even muted chats can have blocking needs |

## Gotchas

- **Muted notes are still there.** Open the bell and choose **Show muted** to see what arrived while DND was on.
- **Phone notifications follow DND.** A notification that is held on the dashboard does not reach your phone either.
- **Approvals always ring.** A tool call waiting for your yes is not routine, so it always notifies you, in the bell and as a sound.
- **Silence Bot chats is per-device.** The setting applies to this dashboard; it does not propagate to other devices signed into the same account.

For how approvals work, see [Security](security.md). For what Bots are, see [Bots](bots.md).
