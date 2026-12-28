---
title: Design your first bot
description: Pick a responsibility, set boundaries, and build one bot that runs without constant steering.
category: Automation
difficulty: intermediate
time: 20 min
surfaces: [dashboard]
tags: [bots, crewmates, goals, delegation]
updated: 2026-12-28
featured: true
prerequisites:
  - Kiro Crew running (see Your first hour)
  - You understand what a bot is (see Bots in Concepts)
---

**Problem.** Three sessions run in parallel: one refactors code, another looks for the cause of a flaky test, a third drafts a migration plan. When you come back, you have to work out for each one where it stopped, what it decided and what still needs you. The more sessions you run, the more time you spend on this.

With a bot, you hand off a whole responsibility, so you no longer track sessions one by one. The bot owns the work, keeps its own notes, and comes back to you when it needs a decision or has a result.

This recipe walks through the design: what makes a good first bot, how to scope it, and how to set it up so it runs without constant steering.

## Pick a responsibility, not a task

A bot stays around after a task is done and builds up memory about its job. A one-shot task gets nothing from that, so pick something that:

- **Repeats.** "Triage incoming issues" comes back every day. "Fix this bug" is done once.
- **Carries context.** Later decisions build on earlier ones, such as a convention you settled or a dependency you ruled out.
- **Can run while you are away.** The bot should be able to move work forward between your messages.

Bad first bots:

- "Help me with this PR": too narrow, no recurring context.
- "Do everything on my backlog": too broad, no clear boundary.
- "Research new libraries": no end state, no way to measure progress.

Good first bots:

| Bot | What it owns | Why it works |
|---|---|---|
| Issue triage | Reads new issues, labels them, flags duplicates, drafts repro steps for bugs | Repeats daily, learns your labeling conventions, has clear outputs |
| Build health | Checks CI every 30 minutes, sorts new failures from known flakes, shows you what needs you | Repeats on a schedule, learns which failures to ignore, stays quiet when the build is green |
| Code review | Checks each PR against decisions you made before (your error-handling pattern, dependencies you ruled out) | Carries context across reviews, applies your standards consistently |
| Release readiness | Owns the checklist before each release: tests, notes, sign-off | Clear scope, measurable done state, repeats each cycle |

## Set boundaries first

Before you create the bot, write down:

1. **What it receives.** Where does work come from? A ticket queue, a PR list, a Slack channel?
2. **What it may do.** Comment on issues? Label them? Close them? Merge PRs? Allow less at the start.
3. **What a good handoff looks like.** When it brings something to you, what should be included?
4. **When it should ask.** What decisions must wait for you?

Keep the first version narrow, because a triage bot that can only label and comment is safer than one that closes issues on its own. You can expand permissions later, one at a time, by approving the bot's capability requests.

## Steps

### 1. Create the bot

Open the Bots page in the dashboard. Press **Create your first bot**, or **New bot** from the **Add…** menu once you have one.

Give it a name that says what it does. `issue-triage` tells you that and `helper-1` does not.

### 2. Set triggers

In Advanced settings, add trigger phrases that route work to this bot:

```text
new issue, incoming ticket, triage, label this, duplicate check
```

Other agents use the triggers to decide whether to hand work to this bot, so keep them specific to the job.

### 3. Give it a goal

When you create the bot, it opens its chat and asks what you want it to do. Tell it plainly:

```prompt
You triage incoming issues on the kirodotdev/KiroCrew repo. For each new issue:
- Label it (bug, feature, question, docs)
- Check if it duplicates an existing issue
- For bugs, draft reproduction steps
- For anything unclear, flag it for me

You can comment and label. You cannot close issues or assign them.
```

The bot proposes this as a goal card. Press it, and the goal is recorded so the bot can refer back to it.

### 4. Set milestones

After the goal is set, the bot proposes milestones, which are measurable readings that show progress. For a triage bot:

- Issues triaged this week: target 20
- Duplicates caught: target 5
- Unlabeled issues in queue: target 0

Review what it proposes and adjust the targets if they do not fit your volume. Then press the card to confirm.

### 5. Turn on the heartbeat

On the bot's Schedules tab, find the **Proactive** section. Turn on **Heartbeat** and pick an interval:

- 30 minutes for a bot that should catch things fast (build health)
- 1 hour for most triage work
- 2–4 hours for slower queues

The heartbeat wakes the bot on schedule. It checks for new work, moves what it can, and only writes in the chat when something needs you.

### 6. Do a trial run

Send the bot a test:

```prompt
Triage the last 5 open issues on kirodotdev/KiroCrew.
```

Watch what it does. Check:

- Did it label correctly?
- Did it catch an obvious duplicate?
- Did it ask before doing anything outside its scope?

If something is wrong, correct it now. The correction becomes a lesson the bot keeps.

## What happens next

Once the bot is running:

- **It works while you are away.** The heartbeat moves things forward on schedule.
- **It learns from corrections.** Tell it "that was not a duplicate" and it adjusts its judgment.
- **It writes in the chat only when it is blocked or has a question.** The rest of its work shows up on the Dashboard tab.
- **You check the Dashboard tab and leave the transcript alone.** The tab shows what is in flight, what is done, and what needs you.

After a few cycles, tune it:

- Raise or lower the heartbeat interval based on volume.
- Add permissions if it needs them. Each one is a card you approve.
- Adjust the goal or milestones as your process changes.

## Gotchas

- **Start with one bot.** Get one working well before you add a second. Two bots with overlapping triggers confuse routing.
- **Less permission is safer.** A bot that can only comment and label cannot break anything. Add merge rights only after you have seen it work well for a while.
- **Correct mistakes immediately.** A bot that learns a wrong pattern keeps applying it. Say what was wrong and what to do instead, right when you see it.
- **The heartbeat costs credits.** Each wake is a model turn. If the bot has nothing to do, it calls `nothing_to_do` and the wake is cheap. If it works every wake, you pay for it.
- **Triggers need the words you use.** If you say "look at this ticket" but the triggers only have "issue", routing misses the bot. Add your own words for the same thing.

## What you learned

Pick a responsibility that repeats and carries context, and set its boundaries before you create the bot. The goal and milestones tell the bot what success looks like, and the heartbeat lets it work between your messages. Correct mistakes early, and check the Dashboard tab to see where things stand. Add a second bot once the first one runs without constant steering, because one bot that handles triage well helps you more than five that each need your attention.
