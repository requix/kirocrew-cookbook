---
title: When it goes wrong
description: What a loop, a blocked command, a drifted session and a dead gateway look like, and the fix for each.
category: Troubleshooting
difficulty: beginner
time: 10 min
surfaces: [dashboard, cli]
tags: [recovery, approvals, doctor]
updated: 2026-12-28
featured: false
---

**Problem.** Sooner or later the agent repeats the same failing fix, a command gets blocked, or the session drifts away from what you asked. Each of these looks different in the chat and needs a different reaction from you. The sections below show how to recognize each failure and what to do.

## It is stuck in a loop

**Looks like:** it tries a fix, fails, tries almost the same fix, fails again. After three rounds there is no progress.

**Do this:**

1. Stop it. Say so plainly:
   ```prompt
   Stop. This isn't working.
   ```
2. Ask for the root cause before it patches again:
   ```prompt
   Don't try another small change. Tell me the root cause first, then propose a different approach.
   ```

A good agent changes its approach after two failures on its own. When it does not, this prompt forces it.

## A command was blocked

**Looks like:** a refusal that says why the command was blocked, or an approval prompt you did not expect.

**Why it happens:** Kiro Crew checks every tool call at a safety gate, so a block is a **decision** and not a bug. A few blocks are always there, such as a recursive force delete of your home folder. Others come from rules you turned on in **Settings > Security > Denied Commands**, and some only mean that credentials are missing.

**Do this:**

- **Read the reason.** The refusal says *why*. That tells you which of the three it is.
- **If it is missing credentials:** fix the credential, then retry. ("Run `aws sso login` first.")
- **If it is your own rule and you meant it:** leave it. The gate did what you asked for.
- **If you want this one command:** approve it when it asks. An approval is for that one call, not forever.

**Never** ask it to rewrite the command to get around the check. This is always wrong, because the check is there to stop what the command does.

## The session drifted

**Looks like:** you started on one task, went through three other topics, and now its answers mix in old context.

**Do this:**

```prompt
Reset this conversation — start fresh, forget the earlier context.
```

The tab and your transcript stay, but the agent starts with an empty context. **First** copy out anything you still need, such as a path or a decision, because the agent will not see it after the reset.

## It won't start at all

**Looks like:** dashboard won't load, or every session errors.

**Do this:** go to a terminal and run the doctor.

```bash
kirocrew doctor
```

It walks your setup section by section and flags what is broken. Fix what it flags.

Common ones:

- **"Not signed in to Kiro"**: sign in under **Settings > Kiro account**, or run `kirocrew kas login`. A `kiro-cli` login does not count since 0.17.
- **The engine is missing**: `kirocrew kas status` shows what is installed, and `kirocrew kas install` downloads it.
- **Gateway not running**: start it with `kirocrew gateway`.

## A turn was slow or failed and you do not know why

**Looks like:** a reply took minutes, or ended in an error, and the chat does not show where the time went.

**Do this:** if traces are on, list the recent ones and open the one you want (0.17+):

```bash
kirocrew trace list --limit 5
kirocrew trace show <trace id>
```

The list is newest first, and a `!` marks a trace in which something failed. Traces are off by default. [Trace agent turns](trace-agent-turns.md) shows how to turn them on.

## It did something you did not want

**Looks like:** it edited a file, ran a command, made a change you did not ask for.

**Do this:**

- **For a file:** ask for the diff and revert it.
  ```prompt
  Show me what you changed and undo it.
  ```
- **For git:** local changes you can reset. A push is different: in Normal and Reads it waits for your yes, but in Trust and YOLO it runs, to `main` too. To guard your branches, turn on the git publish rules in **Settings > Security > Denied Commands**.
- **Teach it the boundary:** turn the mistake into a rule so it does not happen again.
  ```prompt
  Never edit config files without asking me first.
  ```
  That becomes a lesson. Next time it asks.

## Gotchas

- **Step in after two failures.** If it has tried twice, do not let it try a third small patch. Make it change its approach.
- **Read the reason for a block before you react.** It tells you which fix you need.
- **Reset loses the agent's context, not your transcript.** You can still read the old messages, but the agent cannot. Save what you need first.
- **Run `kirocrew doctor` first for any startup failure.** Do this before you start to guess.

## What you learned

When the agent loops, stop it and ask for the root cause. When a command is blocked, read the reason and never try to get around it. A drifted session needs a reset, after you saved what you still need, and a Kiro Crew that won't start needs `kirocrew doctor`. If the agent did something you did not want, teach it a rule so it does not happen twice.
