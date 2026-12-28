---
title: Give AWS access
description: Let the agent run aws commands in a chat whose AWS files are hidden, by approving short-lived credentials for one account and role.
category: Recipes
difficulty: intermediate
time: 8 min
surfaces: [dashboard]
tags: [aws, credentials, security]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew 0.14.0 or later (see Your first hour)
  - An AWS login that works in your own terminal
---

**Problem.** You ask the agent to list a bucket. It runs `aws s3 ls` and gets "Unable to locate credentials". The sandbox hides `~/.aws`, so the agent sees none of your profiles. It then starts guessing `--profile` names, which is slow and wrong.

That happens when `agent.sandbox` is `strict`. The default tier leaves `~/.aws` visible: `aws` works with your own profiles there, and the agent needs no card.

This recipe shows how the agent asks for access, what you approve, and how long it lasts.

```widget aws-access-flow
```

## How the pieces fit

The agent has a tool called `aws_access`. When `aws` finds no credentials, or a profile is missing, the agent calls it once instead of retrying.

The call raises an approval card in the chat. The card names the account and the role. Nothing happens until you answer. In Trust or YOLO there is no card: the mode says yes for you.

If you say Yes, Kiro Crew gives the `aws` commands short-lived credentials for that account and role. The agent never needs to read your credential files.

Your Yes is shared. Every chat that asks for the same account and role gets the same access, until Kiro Crew restarts. A yes that came from Trust or YOLO covers that session only.

## Steps

### 1. Ask for a real task

Give the agent something that needs AWS and name the account if you can:

```prompt
List the S3 buckets in my dev account and tell me which ones have no lifecycle rule.
```

The agent runs `aws` plainly first. That uses your default setup when it is visible.

### 2. Watch for the card

If credentials are missing, the agent calls `aws_access`. A card appears with the account and the role.

Read both before you answer. If the card names the wrong account, a Yes gives the agent access you did not want it to have.

### 3. Approve

Answer Yes on the card. The agent reruns its `aws` command and it works. You do not paste keys, and you do not set a profile.

### 4. Know when it ends

Access ends when Kiro Crew restarts. An earlier Yes does not carry over, so after a restart the agent asks again and you get a new card.

## Close the ways around the card

Some commands print AWS keys directly. Since 0.17 no built-in deny rule is on until you turn it on, so nothing blocks these by default. In **Settings > Security > Denied Commands**:

1. Turn on the rule for `aws configure export-credentials`.
2. Turn on the rule for `aws configure get` with a secret key or session token.
3. If you use `ada`, add your own pattern `ada\s+credentials\s+print`, with a note that says to use `aws_access`. The built-in rule for it shows up only when an organization policy pins it.

The first two have no approval card. Once on, they refuse the command in every mode, YOLO included.

AWS keys in the gateway's own environment do not reach agents, whatever the rules say.

If a command hits one of these rules, do not rewrite it. Use `aws_access`.

## Git over SSH is a separate switch

AWS access does not cover your SSH keys. For git over SSH and commit signing, open **Settings > Security**, find the **SSH agent** card, and press **Allow SSH agent**. **Stop allowing SSH agent** takes it back.

## Verify

- The card named the account and role you expected.
- `aws sts get-caller-identity` returns that account.
- After you restart Kiro Crew, the same command fails until the agent asks again.

## Gotchas

- **Scheduled runs cannot answer the card.** A job gets access only if you already said Yes for that account and role since the last restart, or if the job runs in Trust or under whole-gateway YOLO.
- **Deletes still ask.** Access does not cover commands such as `aws s3 rb`. In a chat you drive, those [wait for you](../concepts/security.md#cloud-commands-that-cannot-be-undone) outside YOLO.
- **Not on governed hosts.** If your organization manages the host, the grant is not available.
- **Not on Windows.**
- **Shared across chats.** A Yes in one chat covers every chat that asks for that account and role. Say No if you do not want that.
- **Do not guess `--profile` names.** Use a name only if you gave it to the agent.
- **Every chat gets a note** about which AWS access works at its sandbox tier, so the agent has no reason to guess.

## What you learned

When the sandbox hides your AWS files, the agent asks. You read the account and role on the card, approve, and short-lived credentials work until Kiro Crew restarts. The deny rules that keep the agent from printing keys are yours to turn on, and SSH keys have their own switch.
