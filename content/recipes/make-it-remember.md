---
title: Make it remember
description: Teach rules and facts, keep tickets out, and fix stale memory before it spreads.
category: Memory
difficulty: beginner
time: 15 min
surfaces: [dashboard, cli]
tags: [memory, lessons]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew running (see Your first hour)
---

**Problem.** You told the agent something yesterday and today it forgot. Or it remembered the wrong thing and now repeats a stale fact, which is worse. Memory is Kiro Crew's main feature, and it is also the one people set up wrong. This recipe shows what to teach it, how, and what to keep out.

## The one rule

Save only what stays true. That leaves two kinds of things to teach:

- **Rules**: "always do X", "never do Y". These change how it behaves forever.
- **Facts**: things about you and your work that rarely change, such as your stack, your conventions and your projects.

Everything else (a ticket number, today's bug, a one-off path) does **not** belong in memory. It is out of date soon, and then it makes every future answer worse.

## Two memory tiers

Kiro Crew has two memory stores, and what you teach goes into the one your session uses.

| Tier | Who has it | Shared across sessions? |
|---|---|---|
| Global | The default agent and plain sessions | Yes, all plain sessions share it |
| Private | A crew member you create | No, only that member's sessions |

Most people start on **Global**. Everything you teach the default agent is shared by every default session, which is usually what you want.

## The Memory page

Since 0.14, memory has its own page at **Settings > Memory**. It used to sit in Settings > Overview and in the Developer memory graph. Everything below lives on that page, so open it before you start guessing what the agent knows.

```widget memory-anatomy
```

**Graph, search and stores.** The Graph view draws the connections between memories, which helps when a stale fact keeps coming back and you want to see what it is connected to. Topic search narrows the page to one subject. The store switcher moves between Global and a crew member's private store.

**Memory graph improvements (0.15/0.16).** Since 0.15, the Graph tab groups every fact, lesson and experience into named topics, and memories light up when a recall or a new session reads them. Since 0.16 it draws every memory as a dot at every zoom level, over a dim round for each topic, and opens at once from the picture the browser kept. A mouse drag pans the graph, and the **Select an area** switch draws a selection box on desktop. On a touch screen, one finger draws the box.

**Pin memories to a chat.** Ask the agent to pin memories you already have. It can also pin one itself when it matters for the whole chat. Since 0.17, **Pinned memory** in the Settings tab of Settings > Memory is on by default, but an upgrade keeps a stored `off`. A chat's side panel has a **Pinned memory** item that shows the full text of every pin. Pinned memories survive compaction: the chat gets the current text of every pin again after each compaction. A rule the agent saves when you correct it is pinned for the rest of that chat.

**Copy and send memories between Bots (0.15/0.16).** Since 0.15, select memories in the Settings > Memory list or on the graph and choose **Copy to…** to copy them into another Bot's memory; **Undo** takes the copy back. Since 0.16, a chat can also offer a card that sends a set of its memories to another Bot, with **Send** and **Undo**. The receiving Bot is told only the counts.

**Audit tab.** Every memory write is listed here, whether it was made or refused. You can filter the list and set a date range. Each row shows the before and after values, and a refused write shows the rule that refused it. Use it when something appeared in memory and you do not know where it came from. A Bot's own memory page has the same tab.

**Test recall.** Open More actions > Test recall to see the memory, lessons and provider facts a new session would start with. You can also type a task and see what it would recall. This is faster than opening a new session to check a fix.

**Strength and fade.** Each experience in the main store shows a strength chip and a fade curve. The curve includes the date after which newer memories outrank it. A Strength filter (Strong, Fading soon, Faded) and a sort help you find what is about to drop out. Old experiences fade on their own, so you rarely need to delete them by hand.

**Tidy and repair.** Ask a Bot to clean up its memory. It proposes deletes and edits of its memories and lessons on one card, you tick the ones you agree with, and apply. Two CLI commands cover the cases the card does not:

```bash
# forget a list of keys from a file, after one confirmation
kirocrew memory forget --file keys.txt

# add back only the rows a Bot's store is missing (dry run until --apply)
kirocrew memory restore --store <bot store> --merge-from <memory.db>
```

The relevance rule is on by default now, so short shared words no longer pull unrelated findings into a new session. If you want the old behavior, set `memory.relevance_rule` to `off`.

### Two settings that guard what gets learned

**`memory.fact_origin_gate`** stops facts about you from being learned from turns no person sent. That means another session's message, an auto-nudge, or a cron or heartbeat run. In 0.17 the default is `enforce`, which skips those writes. `off` writes them as before, and a stored `shadow` reads as `enforce`. An upgrade keeps a stored `off`; `kirocrew config defaults` shows it. If a span of history has even one message from you, nothing changes. Stored facts, `project.*` facts and episodes are never touched.

**`memory.lesson_origin_gate`** (0.16+) does the same for lessons. Since 0.16 it defaults to `enforce`, so a lesson learned only from turns no person sent is stored as an on-topic finding instead of a standing rule. Set it to `off` to keep the previous behavior. This prevents a scheduled job or a Bot's heartbeat from teaching rules you never saw.

**`memory.extraction_instructions`** is free text that tells consolidation what to keep and what to leave out:

```bash
kirocrew config set memory.extraction_instructions "keep build commands, never store customer names"
```

It guides the model and does not filter, so check the Audit tab if a topic must never appear. Text past 2,000 characters is ignored.

## Steps

### 1. Teach it a rule

Say it in plain words, with "always" or "never":

```prompt
Always use SSH for git remotes, never HTTPS.
```

The agent saves it as a **lesson** right then. Lessons are the "always/never" rules, and they come back in future sessions, even unrelated ones.

### 2. Teach it a fact

This works the same way. Tell it:

```prompt
Remember: my main project is the az-pet Terraform modules, and we own the cloud and infra, not the application.
```

It stores this as a fact. Unlike lessons, facts come back when the topic is relevant.

### 3. Ask it what it knows

To check, ask:

```prompt
What do you remember about my git preferences?
```

It reads its memory and tells you. If a rule is wrong or stale, say so and it removes it.

### 4. Fix a wrong memory

```prompt
Forget the rule about using HTTPS for git. The correct rule is SSH only.
```

It drops the bad lesson. Do this as soon as you see a stale rule, because the agent keeps following it until you do. A stale rule is worse than none.

## Verify

- Start a **new** session. Ask it a question that needs the rule. It should follow the rule without being told again.
- Ask "what do you remember about X". The answer should be right and short, without old entries you no longer need.
- Open More actions > Test recall on the Memory page. The list a new session would start with should hold your rule and nothing stale.
- Check the Audit tab. Your write should show up with the before and after values.

## Gotchas

- **Do not save tickets or today's bug.** "Fix JIRA-412" is not a rule, and next week nobody needs it.
- **A rule and a fact are different.** "Always sign commits" is a rule (behavior). "My repo is at /home/me/app" is a fact. You can save both, but do not phrase one as the other.
- **Private member memory does not reach the default agent.** What you teach a crew member stays with that member. The default agent will not know it.
- **Some sessions learn nothing on purpose.** Incognito and temporary sessions keep their transcript for you but save no memory or lessons. Use them when you do *not* want the agent to remember.
- **Say "always/never" to make a rule stick.** Vague phrasing may be stored as a weaker fact, so use the words "always", "never" and "remember".

## What you learned

Teach the agent rules and facts, and keep tickets out. Ask "what do you remember" from time to time and fix a stale entry as soon as you see it, because every future session starts with what is in there.
