---
title: "The memory graph: see what the agent knows"
description: How the memory graph visualizes your facts, lessons and experiences, and how to use it to find and fix what the agent remembers.
category: Concepts
difficulty: beginner
time: 10 min
surfaces: [dashboard]
tags: [memory, graph, search, recall]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew 0.15.0 or later
---

The agent remembers things you teach it. But what exactly does it remember? The memory graph shows you, as a visual map of topics with memories clustered inside them.

## Open the graph

Go to **Settings > Memory** and choose the **Graph** tab. Every memory (facts, lessons and experiences) appears as a dot. Related memories cluster into topics, shown as circles.

```widget memory-graph
```

## What you see

Each dot is one memory:

- **Facts**: stable truths about you and your work (your stack, your projects).
- **Lessons**: rules the agent learned ("always use SSH", "never commit secrets").
- **Experiences**: episodes it remembers from past work.

The dots glow when a recall or a new session reads them. Watch the graph while you chat and you can see which memories the agent is using.

### Strength and fade

Since 0.14, each experience in the main store shows a **strength** chip, a fade curve and the date newer memories outrank it. The Memories list has a Strength filter and sort with three labels: **Strong**, **Fading soon** and **Faded**.

Fading is how old experiences leave on their own. You rarely need to delete them by hand.

## Navigate the graph

Since 0.16, the graph opens at once from the picture the browser kept and places new memories in the background. As you interact:

- **Pan**: drag with the mouse.
- **Select**: on desktop, turn on the **Select an area** switch and draw a box around memories. On a touch screen, one finger draws the selection box. The selected ones appear in the Memories list.
- **Zoom**: scroll wheel or pinch (every memory stays visible as a dot at every zoom level).
- **Click**: tap a dot to open that memory's details.
- **Search**: the graph's search has the same **Words** and **Meaning** switch as the Memories list.

## How the agent searches: recall modes

Since 0.15, the agent's `memory_recall` tool takes a **mode** that controls how it searches. These are the agent's modes, not buttons on the graph:

| Mode | What it does |
|---|---|
| **auto** | The default: ranks as recall always has |
| **words** | Searches by word; memories that hold a named identifier come first, newest first |
| **meaning** | Searches by meaning, closest first |
| **exact** | Finds memories that name an identifier (a PR number, a SHA, a version) |
| **latest** | Lists the newest memories on a subject |
| **browse** | Lists memory keys under a prefix |

**More actions > Test recall** on the Memory page shows what a new session would start with and what a task you type would recall.

## Pin memories to a chat

Ask the agent to pin a memory to the current chat. It can also pin one itself when it matters for the whole chat. Since 0.17, **Pinned memory** (Settings tab of Settings > Memory) is on by default. Pinned memories:

- Show in the chat's side panel under **Pinned memory**
- Survive compaction: the chat gets the current text of every pin again
- A pin's line in the chat opens the Pinned memory panel at that pin

A rule the agent saves when you correct it is pinned for the rest of that chat.

## Copy to another Bot

Since 0.15, select memories in the **Settings > Memory** list or on the graph and choose **Copy to…** to copy them into another Bot's memory. **Undo** takes the copy back.

## Send memories between Bots

Since 0.16, a chat can offer a card that sends a set of its memories to another Bot. You see what will be sent and press **Send**; **Undo** takes it back. The receiving Bot is told only the counts.

This is useful when you want one Bot to inherit what another learned.

## Fix and tidy

When you spot a wrong or stale memory:

1. Click its dot on the graph (or find it in the list).
2. Open its details.
3. Delete or edit it.

Or ask a Bot to clean up its memory: it proposes deletes and edits on one card, you tick the ones to apply.

Two CLI commands cover bulk cleanup:

```bash
# forget a list of keys from a file, after one confirmation
kirocrew memory forget --file keys.txt

# add back only rows a Bot's store is missing (a dry run unless you add --apply)
kirocrew memory restore --store <bot store> --merge-from <memory.db>
```

## Gotchas

- **The graph shows one store at a time.** Use the store switcher to move between Global memory and each Bot's private store.
- **Memories light up when recalled, not when mentioned.** The glow shows what the agent actually used, not what it talked about.
- **Pinned memory can still be off after an upgrade.** It is on by default since 0.17, but a stored `off` is kept. Check the switch in Settings > Memory.
- **Fading is automatic.** You do not need to delete old memories; they fade when newer ones outrank them.

For how to teach the agent in the first place, see [Make it remember](../recipes/make-it-remember.md). For the page that holds all this, see [What's new in 0.14](../start/whats-new-0.14.md).
