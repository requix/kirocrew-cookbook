---
title: Pick an approval mode
description: Choose how often the agent stops to ask you, from Normal to YOLO, and see which steps each mode lets run on their own.
category: Recipes
difficulty: beginner
time: 10 min
surfaces: [dashboard, cli]
tags: [security, approvals, trust, kas]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew 0.17.0 or later
  - For Approve for me, a chat that runs on Kiro Agent (KAS)
---

**Problem.** In Normal mode the agent stops for every edit and every test run, and a long task turns into a stream of approval cards. Trust makes the cards go away, but it also lets through the one step you would have said no to. The approval mode picker sits between those two ends. Pick the wrong mode and you either click all afternoon or nobody looks at anything.

This recipe shows what each mode lets run, then sets the one that fits the chat in front of you. For the layers behind it, read [How Kiro Crew keeps you safe](../concepts/security.md).

## See what each mode does

One task, twelve steps. Pick a mode and every step walks the checkpoints from left to right. It stops at the first one that decides: blocked, ran on its own, or asked you.

```widget approval-ladder
```

Press Play to send the steps one by one. Click a step to see what happens to it in every mode. Click a total to pick out its steps.

Three things stay the same in every mode:

- **The safety floor comes first.** Always-refused commands, sensitive files, your policy and your hooks run before any mode is read. The agent's file tools cannot open `~/.aws/credentials` in YOLO either. The built-in deny rules are part of this floor only once you [turn them on](../concepts/security.md#turn-a-rule-on): since 0.17 they ship off.
- **Lookups never ask.** Even Normal runs read-only shell commands, file reads, file searches and web searches on its own. A command that runs `git` is the exception: git reads `.git/config`, which can name a program to run, so it always counts as a change.
- **Changes need a yes.** Editing a file, running tests or installing a package needs a person, Trust, YOLO or Kiro Agent to approve it.

## Steps

### 1. Open the picker

The **Approval mode** picker sits under the message box of every chat. The mode belongs to that chat. YOLO is the exception: you turn it on at the bottom of **Settings > Security**, for single chats or for the whole gateway.

| Mode | Runs on its own | Applies to | Turns off |
|---|---|---|---|
| **Normal** | Lookups | This chat | Always available |
| **Reads** | Lookups, plus searches of memory, past chats, skills and the knowledge library | This chat and the sessions it starts | A restart can turn it off |
| **Approve for me** | Lookups, plus what Kiro Agent judges routine | This chat only | A gateway restart turns it off |
| **Trust** | Everything past the safety floor, except cloud deletes and deny rules you turned on: those still ask | This chat and the sessions it starts | A restart can turn it off |
| **YOLO** | Everything past the safety floor, cloud deletes and most deny rules included | One chat or the whole gateway | After 6 hours by default (`agent.yolo_duration`) |

New chats start in Normal. To change that, set **Settings > Chat > Sessions > Default Approval Mode**, or use **Change default mode** in the picker. A scheduled job has its own mode, covered in [Schedule real work](schedule-real-work.md).

When a step asks, the card above the message box shows the whole command. **Reject** and **Allow once** answer this one call. **Trust** opens a menu where you pick how long (1 hour, today, or this chat) and what it covers, from this exact command up to all tools. That is often enough to keep a chat in Normal.

### 2. Use Reads for research chats

When a chat mostly looks things up, pick **Reads**. The agent then searches its memory, your past chats, its skills and the knowledge library without a card each time. Edits and commands still ask.

An agent that already lists these tools in its `allowedTools` runs them without a card in Normal too.

### 3. Let Kiro Agent approve routine steps

**Approve for me** hands the routine calls to Kiro Agent, the KAS engine. It approves the steps it judges routine, shell commands and file edits included, and sends you a card when it is not sure. It can also block a step itself; that row then says **Blocked by Kiro Agent**.

Kiro Crew still checks each step before that yes counts: the safety floor, your approval rules and your hooks. If a check says no, you get the usual card. A cloud command that cannot be undone, or a tool named in the `hooks.confirm_tools` setting, always asks.

You can use it when all of these hold:

- the chat runs on Kiro Agent;
- your organization's security policy does not rule it out. A policy whose `approval_modes` rule lists the allowed modes has to include `approve_for_me`;
- you drive the chat from the dashboard. A chat linked to Slack or another channel, a scheduled job or an app does not get it;
- no admin profile applies to the chat, and Trust, Reads and YOLO are off in it.

Pick **Approve for me** in the picker. After a gateway restart it is off again, so pick it again.

### 4. Use Trust for a short burst

When you are watching the chat and want it to move, pick **Trust**. Nearly every step past the safety floor runs. In the widget, pick Trust and look at `rm -r tests/fixtures`: it runs, and nobody looked at it.

Two things still ask in Trust: a [cloud command that cannot be undone](../concepts/security.md#cloud-commands-that-cannot-be-undone), once per service, and a deny rule you turned on.

Switch back to Normal when the burst is over. YOLO drops those two questions as well, except for the few rules held for you, so keep it for when you sit at the screen. It switches itself off after 6 hours by default.

### 5. Check what ran

Every approval, auto-approval and block lands in the security event log. Read the last hour from a terminal:

```bash
kirocrew security events --since 1h
```

Steps Kiro Agent approved or blocked under Approve for me are there too.

## What can go wrong

- **Approve for me is missing from the picker.** Check the list in step 3. The chat may be linked to a channel, or a policy may rule the mode out. The picker says why when you pick it in a linked chat.
- **Approve for me turned itself off.** A gateway restart forgets it. Turning on Trust, Reads or YOLO also takes its place.
- **Reads still asks for a command.** Reads adds Kiro Crew's own searches, not more shell commands. A command that writes, or that runs `git`, asks in Reads as in Normal.
- **Trust came back on after a restart.** If Kiro Crew restarted without being stopped, it keeps Trust and Reads and tells you. Stopping Kiro Crew turns them off.
- **A step is blocked in every mode.** That is the safety floor. Read the block message. If it names a deny rule you turned on, change that rule in **Settings > Security > Denied Commands**. Some refusals, such as deleting the home folder, have no switch.
