---
title: "Notifications and Do not disturb"
description: How notifications reach you, what Do not disturb holds back, and which alerts always come through.
category: Concepts
difficulty: beginner
time: 8 min
surfaces: [dashboard]
tags: [notifications, dnd, alerts]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew 0.16.0 or later
---

Kiro Crew sends notifications when work finishes, when something needs your attention, and when things go wrong. Some of these you want to see right away, and others can wait. Do not disturb holds back the ones that can wait.

## The notification sources

Notifications come from several places:

- **Turn finished**: an agent completed a reply.
- **Approval needed**: a tool call needs your yes before it runs.
- **Chat failed**: a turn ended with an error.
- **Bot routine work**: a Bot's heartbeat or scheduled job finished.
- **Waiting for answer**: the agent asked you a question.

Each source is either **routine** (can wait) or **critical** (should interrupt you). Critical notifications always come through, even with Do not disturb on.

## Do not disturb

Turn on **Do not disturb** in Settings > Notifications to hold routine notifications. Pick how long: for 1 hour, for 2 hours, until the next 8:00, or until you turn it off yourself. Do not disturb applies on every device and for everyone on this install, and it holds chat app messages too.

```widget notification-flow
```

Press Play to run one night, then change how long Do not disturb lasts or mute one chat and watch where each note lands. Click a note to see its route in every mode.

While DND is on:
- Routine notifications (turn finished, Bot work, job results) stay in the bell under **Show muted**, with no badge, sound, banner, push or chat app message
- A failed chat and a Bot reply that offers choices still come through
- Approvals, agent questions and critical alerts always come through
- Nothing is replayed when Do not disturb ends: read what waited under **Show muted**

## Silence Bot chats

Under Settings > Notifications > Desktop alerts, **Silence chats opened by Bots and scheduled jobs** (off by default) goes further: it mutes the sound and desktop toast of routine turn completions in those chats. It applies only in this browser: those chats still show in the bell and the in-app banner, and push notifications are not affected. Use it when you have Bots working in the background and you do not want a notification every time one finishes a step.

This setting works alongside Do not disturb. With both on, Bot chats are completely quiet unless something needs your attention.

## Update reminders

Turn off **Remind me about updates** on Settings > About to hide the update popup, the desktop notice and the top bar's update button. Since 0.17, **Update overnight** on the same page is off by default, so an update waits until you restart Kiro Crew. An install that already stored it as on keeps updating overnight (see [What's new in 0.17](../start/whats-new-0.17.md)). A required update is always shown.

## What always comes through

These notifications ignore Do not disturb:

| Notification | Why it comes through |
|---|---|
| Approval needed | Work is blocked until you answer |
| Chat failed | You need to know something went wrong |
| Waiting for answer | The agent asked you a question |
| Approvals from muted chats | A muted chat still asks before a tool runs |

## Gotchas

- **Muted notes are still there.** Open the bell and choose **Show muted** to see what arrived while DND was on.
- **Phone notifications follow DND.** A notification that is held on the dashboard does not reach your phone either.
- **Approvals always ring.** A tool call waiting for your yes is not routine, so it always notifies you, in the bell and as a sound.
- **Silence Bot chats is per-browser.** The setting applies only in this browser, not to other browsers or devices.
- **Muting a chat is stricter than Do not disturb.** A muted chat's questions and failed turns stay silent; only its approvals and critical notes come through.

For how approvals work, see [Security](security.md). For what Bots are, see [Bots](bots.md).
