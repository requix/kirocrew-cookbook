---
title: What Kiro Crew actually is
description: Harness, agent config and gateway on one page, and the five words behind the dashboard.
category: Concepts
difficulty: beginner
time: 5 min
surfaces: [dashboard, cli]
tags: [concepts, gateway, harness]
updated: 2026-12-28
featured: false
---

You have used Kiro in your editor and on the CLI, so you already know agents. Kiro Crew is not another one: it is **the layer around the agent**.

## The three layers

There are three layers, one on top of the other, and they are easy to confuse:

| Layer | What it is | Example |
|---|---|---|
| The harness | The agent runtime. Runs the model, runs tools, holds one session. | Kiro Agent (KAS), or Claude Code |
| The agent config | A JSON file that says how the agent behaves: prompt, tools, MCP servers. | `~/.kiro/agents/kirocrew.json` |
| Kiro Crew | The gateway. One process that wraps the harness and adds everything it lacks. | the `kirocrew` gateway |

A harness on its own gives you a session. It does not keep Kiro Crew's memory between sessions, run your schedules or answer you in Slack.

Kiro Crew wraps the harness and adds the missing parts:

- **Many sessions at once**: dashboard tabs, chat channels, cron jobs, subagents.
- **Memory**: it remembers your preferences, projects and lessons across sessions.
- **Schedules**: cron jobs that run work while you sleep.
- **Subagents**: helpers that do parts of the work in parallel.
- **Learning**: it turns your corrections into rules for later.
- **A safety gate**: every tool call is checked before it runs.

The agent itself stays the same. Kiro Crew adds these parts around it.

## The picture

```flow
- box: You
- box: Kiro Crew gateway
  note: One process. Memory, schedules, safety, tabs.
  accent: true
- box: Kiro Agent, the harness
  note: It runs the model and the tools.
  via: ACP, a JSON-RPC pipe
- split:
    - - box: The model
    - - box: Tools
        note: bash, files, grep, MCP
```

As you can see, **the gateway talks to the harness; the harness talks to the model.**

## Words you will see

The dashboard is much less confusing once you know these five words:

- **Gateway**: the Kiro Crew process. Everything runs through it.
- **Session**: one conversation. A dashboard tab is a session, and so is a cron run.
- **Agent**: a config that sets the behavior. `kirocrew` is the default one; it is just another config.
- **Memory**: what carries over between sessions. Not every session shares the same memory (see the memory recipe).
- **Harness**: the runtime under the agent. By default that is Kiro Agent (KAS), an engine Kiro Crew ships. You can pick another one, such as Claude Code or Codex, under **Settings > Agent Harness**.

## Why the gateway, not just the CLI

There are three reasons:

1. **Work runs without you.** Cron jobs and subagents act with nobody typing.
2. **It gets better over time.** Your corrections become lessons, so a later session starts with them.
3. **One safety line.** The gateway checks every tool call, and the agent cannot turn that check off.

Everything in the recipes builds on these five words. The rest of the vocabulary, from projects and steering to mates and apps, is on one diagram in [How the pieces fit](how-it-fits.md).
