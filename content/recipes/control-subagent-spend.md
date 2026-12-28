---
title: Keep sub-agent spend under control
description: Set a credit budget for each sub-agent, pick a model per kind of work, and read what every model delivered for its credits.
category: Agents
difficulty: intermediate
time: 15 min
surfaces: [dashboard, cli]
tags: [subagents, credits, models, limits, usage]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew 0.17.0 or later
  - The Kiro Agent engine, because the budget counts only credits
---

**Problem.** You ask for a review of three packages and the chat sends three sub-agents. Two come back in ten minutes. The third keeps trying to make a failing test pass, and since 0.17.0 a sub-agent has no turn limit and no time limit by default. It does have a budget of 5000 credits, but Kiro Crew checks that budget only between prompts.

This recipe sets the budget, gives each kind of work its own model, and shows how to check what you got for the credits.

## See what stops a run

One chat sends three sub-agents. Pick a budget, pick what goes wrong, and press Play.

```widget subagent-budget
```

Click a run to see how it ended and which setting chose its model.

The hatched part of a meter is the reason a run can end above its budget. Kiro Agent reports a prompt's credits when the prompt ends, so Kiro Crew can only check the budget between prompts:

- **A prompt that is running is not cut.** If it finishes normally, you get its full result, even when it cost more than the budget.
- **No further prompt starts once the run is past the budget.** A run gets further prompts when, for example, a Stop hook sends it back to work or a background job it started ends.
- **There is no warning before the stop.** The run ends as failed, its partial text goes to the parent chat, and the parent can pick it up with `spawn_continue`. The continued run starts with a budget of its own.

The budget is per run. Three sub-agents can spend up to three budgets, and a sub-agent's own sub-agents each have theirs.

## Steps

### 1. Set the budget

```bash
kirocrew config set agent.subagent_max_credits 2000
```

`0` turns the budget off. A running gateway picks the new value up without a restart, and it also applies to sub-agents that are already running.

Look at your usual runs (step 4) before you choose a number. A budget below what a good run costs gives you partial results that you then pay to continue.

### 2. Bound the single long prompt

The budget cannot cut one long prompt, so use one of these two when a task might loop inside it.

For one task, ask for a turn limit:

```prompt
Send a sub-agent to find why the login test is flaky. Give it max_turns 40.
```

`max_turns` stops the run after that many tool calls that needed approval. Calls the engine runs without asking are not counted. It belongs to that one call. There is no setting for it any more, and an old `agent.subagent_max_turns` is ignored.

For every run, set a deadline in seconds:

```bash
kirocrew config set agent.subagent_timeout_secs 3600
```

The default is `0`, no deadline. A running sub-agent keeps the deadline it started with. Both limits keep the partial result too.

### 3. Pick a model and effort per kind of work

When the agent sends a sub-agent it can name the kind of work: `coding`, `research`, `writing` or `review`. Each kind has a role in `agent.role_models` and `agent.role_efforts`: `subagent_coding`, `subagent_research`, `subagent_writing` and `subagent_review`. All of them are empty by default.

First check whether you already have values there, because the next commands replace the whole map:

```bash
kirocrew config get agent.role_models
kirocrew config get agent.role_efforts
kirocrew models
```

Then set the kinds you care about, together with any values you want to keep. Use model names from the `kirocrew models` list:

```bash
kirocrew config set agent.role_models '{"subagent_research": "claude-haiku-4.5"}'
kirocrew config set agent.role_efforts '{"subagent_research": "low", "subagent_review": "high"}'
```

Efforts are `low`, `medium`, `high`, `xhigh` and `max`, and they apply only on models that support them. A key such as `agent.role_models.subagent_research` works only after that role is in the map. Before that the command answers `Unknown key`.

Model and effort are looked up separately, and the first one that is set wins:

1. what the call itself names;
2. the role for the kind of work, such as `subagent_research`;
3. the light tier, for a run the call marks as light, when `agent.subagent_light_tier` is on;
4. the general sub-agent setting, **Subagent Model** and **Subagent Effort** under Settings > Chat > Models.

The light tier is for helpers that search or summarize. It is off by default and takes its values from the `subagent_light` role. If you already set a research model, you probably do not need it.

A run with a reasoning effort of its own starts its own process instead of sharing the parent chat's, which takes about 0.55 GB of memory. On a small machine, set the model and leave the effort alone.

### 4. Check what each model delivered

```bash
kirocrew usage --days 30 models --by-kind
```

You get one row per model and kind of work: how many runs ended clean, partial or with an error, the credits, the credits per clean run and the median time. `--by-effort` splits the rows by reasoning effort. `--by-tier` splits them by difficulty tier, which is filled in only for runs that model routing placed.

**Per clean** is the column to compare. A cheaper model that fails half its runs can cost more per finished task than the one you replaced. A row marked `(unattributed)` under Kind means the agent named no kind for those runs, so your roles from step 3 did not apply to them. Ask for the kind in your prompt when it matters.

## When a run goes quiet

When a sub-agent has no output for more than two minutes on two checks in a row, the parent chat gets a `[Subagent health notice]` with the running time, idle time, tool calls and credits. Nothing is stopped. The parent looks at the run, then steers it, stops it or leaves it alone.

A long run that is still working sends no notice, however long it takes. A run waiting on its own tool call sends none either. Only a dashboard chat gets notices, so a sub-agent of a scheduled job or a Slack thread can stall without anyone noticing. Set the deadline from step 2 if you run those.

## When your plan runs out first

Some Kiro plans have usage windows, such as a 5-hour or a weekly limit. The credit pill then shows the most used window. When one runs out and Kiro Crew knows its reset time, sub-agents wait for the reset and go on by themselves, and a scheduled agent job waits with its next run. Your own chat stops with an error card, where you can choose to continue automatically after the reset.

## What can go wrong

- **A run cost more than the budget.** It did so inside one prompt. Use `max_turns` or the deadline for that kind of task.
- **The budget never stops anything.** It counts credits only, so a sub-agent on a harness that does not bill in credits is not stopped by it. Sub-agents from the "KAS sub-agents" preview are not covered either. Their credits are part of the chat's answer.
- **A role has no effect.** The call named its own model, which always wins, or it named no kind of work, which skips the role.
- **Setting one role removed another.** `config set` with a whole map replaces it. Put every role you want to keep into the same command.
- **Many partial results.** The budget is lower than the work needs. Raise it, or split the task.

For a crew of worker chats instead of sub-agents, see [conductor mode](../concepts/conductor-mode.md). Those workers are chats of their own, so the sub-agent budget does not apply to them.
