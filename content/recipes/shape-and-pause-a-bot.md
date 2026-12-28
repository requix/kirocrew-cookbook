---
title: Shape and pause a Bot
description: Give a Bot its own Soul, starters and face, watch what it spends, and pause it without losing the work it was doing.
category: Recipes
difficulty: beginner
time: 15 min
surfaces: [dashboard]
tags: [bots, soul, pause, usage, schedules]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew 0.15.0 or later for Pause, Usage, starters and faces
  - Kiro Crew 0.16.0 or later for the Soul
  - A Bot you own (see Design your first bot)
---

**Problem.** A Bot that works on its own keeps working when you would rather it did not. Its Heartbeat fires every hour, its schedules run, and people keep sending it messages. During an incident, a release freeze or a week off, you want it quiet, but without deleting it or losing the turn it was halfway through. You also want to decide how it talks, and to know what it costs you.

This recipe sets up how a Bot sounds and looks, shows where its credits go, and pauses it. For what a Bot is made of, read [Bots: agents with their own job](../concepts/bots.md).

## See what a pause holds back

Two Bots, one working day. Pick who is paused and when. Every event in the pause window shows what happens to it: skipped for good, held until Resume, or run anyway. The line under each Bot is the credits it used.

```widget bot-day
```

Press Play to run the day. A held message or turn slides to the Resume line when the day reaches it. Click an event to see what happens to it with each choice. Click a total to pick out its events.

Three rules decide every event:

- **Wakes are skipped, not saved.** A Heartbeat, a check-in or one of the Bot's own schedules that comes due while it is paused does not run, and Resume does not run it later. The next one comes on its usual timer.
- **Work in flight is held.** The turn and the workers running when you press Pause stop, as if you pressed Stop. A message someone sends waits in the queue. Resume continues what the pause stopped and sends what waited.
- **Some things are not held.** A scheduled run already going when you press Pause finishes. A schedule that runs several agents in turn still runs, because it is not this Bot's alone. A chat elsewhere that runs this Bot keeps going. A turn waiting for your approval is left as it is.

## Steps

### 1. Give it a Soul

Open the bot editor and find the **Soul** section. Write who the Bot is in your words: its personality, what it cares about, how it talks. You have up to 4,000 characters. For example:

```text
Short, plain sentences. Says what changed and what needs a person. No greetings.
```

The Bot reads its Soul in every turn, under its permanent rules and its goals. It reads it as a description, not as a rule, so the rules still win. Press **Save Soul**.

Turn on **This Soul sets how it talks** if you want the Soul to replace the reply style in Settings for this Bot. Your reply language still applies. With the switch off, the Bot uses the Settings reply style like every other chat.

Two things to know:

- A Bot with its own Soul leaves out a `SOUL.md` in the project folder. That file is shared by every Bot working there; the Bot's own Soul is not.
- Only you, the owner, can write the Soul, from the dashboard. Nothing the Bot runs can change it. Clear the text and save to remove it.

### 2. Add conversation starters

In the Bot's Profile settings, fill in **Conversation starters**: up to four, one per line, 120 characters each. The Bot's empty chat shows them as buttons, and a press sends that line as the first message.

A line that is too long, repeated, past the fourth or looks like a password or key is left out. The save keeps the rest and tells you which lines it dropped and why.

### 3. Give it a face

On the Bots page, press the face on the Bot's Profile card. **Edit avatar** opens; **Apply** saves the new face without opening the bot editor.

To change how a Bot's face shows what it is doing, go to Settings > Display and find **Bot status mark** under Bots. **Moving dot** (the default) circles the face while the Bot is on watch. **Colored dot** is a still dot whose color says working, needs you, failed or on watch; point at it to read the state. The choice is saved in this browser only.

### 4. Check what it spends

On the Bot's Profile tab, tap **Credits used**. The page shows the Credits used card and a **Usage** card. Pick **Today**, **7 days** or **30 days**.

The Usage card adds up credits or cost, model calls, input tokens and output tokens from:

- the Bot's own chat, with its Heartbeat and check-ins;
- the sessions working on its tasks;
- the runs of its scheduled jobs.

It does not count a removed job's runs, workers that its scheduled runs start, channel threads or sub-agent turns. A value nothing measured reads **Not reported**, not zero. **By model** splits credits and cost per model.

When the number is higher than you expected, the usual reason is a busy Heartbeat. If the card climbs while nobody talks to the Bot, look at the Heartbeat interval on its Schedules tab. Since 0.17, out-of-date fields on its Dashboard tab also start short turns; see [the dashboard tab](../concepts/bots.md#the-dashboard-tab) for how to stop them.

### 5. Pause it

On the Bot's Profile card, press **Pause**, beside Fresh start. The dialog tells you how many running workers it will stop. Confirm.

The Bot's row on the Bots page shows **Paused**, and its Usage card shows **Paused since**. The chat gets one notice row: "You paused this bot." While it is paused:

- its Heartbeat, check-ins and own schedules skip. Their run history says `skipped: the Bot is paused`. A skip is not a failure, so no alert fires and the failure count does not grow;
- messages you send wait in the queue;
- it is not woken for out-of-date Dashboard fields (0.17+);
- it starts no new turn and opens no new session.

The pause survives a gateway restart.

### 6. Pause several Bots at once

On the Bots page, open **Pause bots…** at the end of the line that counts your Bots. Tick the Bots, or **Select all**, and confirm. Each ticked Bot gets the same pause as in step 5. **Resume bots…** on the same line resumes several at once.

### 7. Resume

Press **Resume** on the Profile card, or use **Resume bots…**. The Bot continues the turn and workers the pause stopped and sends the messages that waited. Skipped Heartbeats, check-ins and schedules do not run; each comes back at its next time.

## What can go wrong

- **A one-time job did not run after Resume.** A one-time job that came due during the pause is skipped and turned off, because its time has passed. Run it again from the Schedule page.
- **The Bot did something while paused.** Check what it was: a scheduled run that was already going, a schedule that runs several agents in turn, or another chat that runs this Bot. None of those are held. Pause or stop them on their own.
- **A turn was not stopped.** A turn waiting for your approval or an answer is left as it is. Answer it or press Stop in its chat.
- **Your message was refused instead of queued.** A send that lands in the instant the pause starts can be refused with "This bot is paused. Resume it from its profile." Send it again after Resume.
- **The Bot ignores your reply style.** **This Soul sets how it talks** is on. Turn it off, or write the style you want into the Soul.
- **The Bot ignores the folder's `SOUL.md`.** It has its own Soul, which replaces that file for this Bot.

## Related

- [Design your first bot](design-your-first-bot.md)
- [Schedule real work](schedule-real-work.md)
- [Bots: agents with their own job](../concepts/bots.md)
