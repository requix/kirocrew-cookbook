---
title: Pick an approval mode
description: Choose how often the agent stops to ask you, from Normal to YOLO, and see which steps each mode lets run on their own.
category: Recipes
difficulty: beginner
time: 10 min
surfaces: [dashboard, cli]
tags: [security, approvals, trust, kas]
updated: 2026-12-21
featured: false
prerequisites:
  - Kiro Crew 0.16.0 or later
  - For Approve for me, the KAS engine 0.66.127 or later and a security policy that allows it
---

**Problem.** In Normal mode the agent stops for every edit and every test run, and a long task turns into a stream of approval cards. Trust makes the cards go away, but it also lets through the one step you would have said no to. The approval mode picker sits between those two ends. Pick the wrong mode and you either click all afternoon or nobody looks at anything.

This recipe shows what each mode lets run, then sets the one that fits the chat in front of you. For the layers behind it, read [How Kiro Crew keeps you safe](../concepts/security.md).

## See what each mode does

One task, twelve steps. Pick a mode and every step walks the checkpoints from left to right. It stops at the first one that decides: blocked, ran on its own, or asked you.

```widget approval-ladder
```

Press Play to send the steps one by one. Click a step to see what happens to it in every mode. Click a total to pick out its steps.

Three things stay the same in every mode:

- **The safety floor comes first.** Deny rules, sensitive files, your policy and your hooks run before any mode is read. `cat ~/.aws/credentials` is blocked in YOLO too, even though it only reads.
- **Lookups never ask.** Even Normal runs read-only shell commands, file reads, file searches and web searches on its own. A command that runs `git` is the exception: git reads `.git/config`, which can name a program to run, so it always counts as a change.
- **Changes need a yes.** Editing a file, running tests or installing a package needs a person, Trust, YOLO or KAS to approve it.

## Steps

### 1. Open the picker

The **Approval mode** picker sits under the message box of every chat. The mode belongs to that chat, except YOLO, which covers all of them.

| Mode | Runs on its own | Applies to | Turns off |
|---|---|---|---|
| **Normal** | Lookups | This chat | Always available |
| **Reads** | Lookups, plus searches of memory, past chats, skills and the knowledge library | This chat and the sessions it starts | A restart can turn it off |
| **Approve for me** | Lookups, plus what KAS judges routine | This chat only | A gateway restart turns it off |
| **Trust** | Everything past the safety floor | This chat and the sessions it starts | A restart can turn it off |
| **YOLO** | Everything past the safety floor | Every chat | After 6 hours by default (`agent.yolo_duration`) |

### 2. Use Reads for research chats

When a chat mostly looks things up, pick **Reads**. The agent then searches its memory, your past chats, its skills and the knowledge library without a card each time. Edits and commands still ask.

This is the cheapest win. In Normal, every `memory_recall` is a card.

### 3. Let KAS approve routine steps

**Approve for me** hands the routine calls to the Kiro Agent engine (KAS). It approves the steps it judges routine, shell commands and file edits included, and sends you a card when it is not sure. It can also block a step itself; that row then says **Blocked by KAS**.

Kiro Crew still checks each step before KAS's yes counts: the safety floor, your approval rules and your hooks. If a check says no, you get the usual card. A tool named in the `hooks.confirm_tools` setting always asks.

The option shows up only when all of these hold:

- the chat runs on KAS 0.66.127 or later;
- your organization's security policy has an `approval_modes` rule that lists `approve_for_me` in its `allow` list. The baseline list holds only `normal`, `trust` and `trust_reads`, so without such a rule the option stays off;
- you drive the chat from the dashboard. A chat linked to Slack or another channel, a scheduled job or an app does not get it;
- no admin profile applies to the chat, and Trust, Reads and YOLO are off in it.

Pick **Approve for me** in the picker. After a gateway restart it is off again, so pick it again.

### 4. Use Trust for a short burst

When you are watching the chat and want it to move, pick **Trust**. Every step past the safety floor runs. In the widget, pick Trust and look at `rm -r tests/fixtures`: it runs, and nobody looked at it.

Switch back to Normal when the burst is over. YOLO does the same for every chat at once, so keep it for when you sit at the screen. It switches itself off after 6 hours.

### 5. Check what ran

Every approval, auto-approval and block lands in the security event log. Read the last hour from a terminal:

```bash
kirocrew security events --since 1h
```

Steps KAS approved or blocked under Approve for me are there too.

## What can go wrong

- **Approve for me is missing from the picker.** Check the list in step 3. Most often the policy rule is missing, or the chat is linked to a channel. The picker says why when you pick it in a linked chat.
- **Approve for me turned itself off.** A gateway restart forgets it. Turning on Trust, Reads or YOLO also takes its place.
- **Reads still asks for a command.** Reads adds Kiro Crew's own searches, not more shell commands. A command that writes, or that runs `git`, asks in Reads as in Normal.
- **Trust came back on after a restart.** If Kiro Crew restarted without being stopped, it keeps Trust and Reads and tells you. Stopping Kiro Crew turns them off.
- **A step is blocked in every mode.** That is the safety floor. Read the block message: it names the rule. Change the rule in Settings > Security if you really need the step; no approval mode will let it through.
