---
title: "The memory graph: see what the agent knows"
description: How the memory graph visualizes your facts, lessons and experiences, and how to use it to find and fix what the agent remembers.
category: Concepts
difficulty: beginner
time: 10 min
surfaces: [dashboard]
tags: [memory, graph, search, recall]
updated: 2026-12-21
featured: false
prerequisites:
  - Kiro Crew 0.15.0 or later
---

The agent remembers things you teach it. But what exactly does it remember? The memory graph shows you, as a visual map of topics with memories clustered inside them.

## Open the graph

Go to **Settings > Memory** and choose the **Graph** tab. Every memory — facts, lessons and experiences — appears as a dot. Related memories cluster into topics, shown as circles.

```widget memory-graph
```

## What you see

Each dot is one memory:

- **Facts** — stable truths about you and your work (your stack, your projects).
- **Lessons** — rules the agent learned ("always use SSH", "never commit secrets").
- **Experiences** — episodes it remembers from past work.

The dots glow when a recall or a new session reads them. Watch the graph while you chat and you can see which memories the agent is using.

### Strength and fade

Since 0.15, each memory shows its **strength** — how firmly the agent holds it:

- **Strong** — fresh and certain.
- **Fading** — older, may be outranked by newer memories soon.
- **Faded** — will drop out unless reinforced.

Fading is how old noise leaves on its own. You rarely need to delete memories by hand; they fade when they stop being relevant.

## Navigate the graph

Since 0.16, the graph opens instantly from a cached picture. As you interact:

- **Pan** — drag with the mouse (or one finger on touch).
- **Select** — turn on the **Select an area** switch and draw a box around memories. The selected ones appear in the Memories list.
- **Zoom** — scroll wheel or pinch (every memory stays visible as a dot at every zoom level).
- **Click** — tap a dot to see the full memory text.

## Search modes

The agent's `memory_recall` tool has a **mode** parameter that controls how it searches:

| Mode | What it does |
|---|---|
| **auto** | Default ranking, balances words and meaning |
| **words** | Search by exact words, good for identifiers |
| **meaning** | Search by similarity, good for describing what you want |
| **exact** | Find memories that name a specific identifier |
| **latest** | List the newest memories on a subject |
| **browse** | List keys under a prefix |

You can test these modes yourself in **More actions > Test recall** on the Memory page. Type a question and see what the agent would recall.

## Pin memories to a chat (Preview)

Since 0.15, with **Pinned memory** on (Settings tab of Settings > Memory), you can ask the agent to pin memories to the current chat. Pinned memories:

- Show in the chat's side panel under **Pinned memory**
- Survive compaction — the chat gets the current text of every pin again
- Stay visible in the chat transcript when the agent uses them

A rule the agent saves when you correct it is pinned for the rest of that chat.

## Send memories between Bots

Since 0.16, a chat can send a set of its memories to another Bot. The Bot proposes this on a card; you see what will be sent and press Send. The receiving Bot learns only the counts, not the content, until it reads the memories itself.

This is useful when you want one Bot to inherit what another learned, without manually copying.

## Fix and tidy

When you spot a wrong or stale memory:

1. Click its dot on the graph (or find it in the list).
2. Open its details.
3. Delete or edit it.

Or ask a Bot to clean up its memory — it proposes deletes and edits on one card, you tick the ones to apply.

Two CLI commands cover bulk cleanup:

```bash
# forget a list of keys from a file, after one confirmation
kirocrew memory forget --file keys.txt

# add back only rows a Bot's store is missing
kirocrew memory restore --store <bot store> --merge-from <memory.db>
```

## Gotchas

- **The graph shows one store at a time.** Use the store switcher to move between Global memory and each Bot's private store.
- **Memories light up when recalled, not when mentioned.** The glow shows what the agent actually used, not what it talked about.
- **Pinned memory is a preview.** Turn it on in Settings > Memory to try it.
- **Fading is automatic.** You do not need to delete old memories; they fade when newer ones outrank them.

For how to teach the agent in the first place, see [Make it remember](../recipes/make-it-remember.md). For the page that holds all this, see [What's new in 0.14](../start/whats-new-0.14.md).
