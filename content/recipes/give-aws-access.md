---
title: Give AWS access
description: Let the agent run aws commands in a chat whose AWS files are hidden, by approving short-lived credentials for one account and role.
category: Recipes
difficulty: intermediate
time: 8 min
surfaces: [dashboard]
tags: [aws, credentials, security]
updated: 2026-12-02
featured: false
prerequisites:
  - Kiro Crew 0.14.0 or later (see Your first hour)
  - An AWS login that works in your own terminal
---

**Problem.** You ask the agent to list a bucket. It runs `aws s3 ls` and gets "Unable to locate credentials". The sandbox hides `~/.aws`, so the agent sees none of your profiles. It then starts guessing `--profile` names, which is slow and wrong.

This recipe shows how the agent asks for access, what you approve, and how long it lasts.

```widget aws-access-flow
```

## How the pieces fit

The agent has a tool called `aws_access`. When `aws` finds no credentials, or a profile is missing, the agent calls it once instead of retrying.

The call raises an approval card in the chat. The card names the account and the role. Nothing happens until you answer.

If you say Yes, Kiro Crew gives the `aws` commands short-lived credentials for that account and role. The agent never reads your credential files.

The grant is shared. Every chat that asks for the same account and role gets the same access. It lasts until Kiro Crew restarts.

## Steps

### 1. Ask for a real task

Give the agent something that needs AWS and name the account if you can:

```prompt
List the S3 buckets in my dev account and tell me which ones have no lifecycle rule.
```

The agent runs `aws` plainly first. That uses your default setup when it is visible.

### 2. Watch for the card

If credentials are missing, the agent calls `aws_access`. A card appears with the account and the role.

Read both before you answer. A card for the wrong account is the one case where Yes costs you something.

### 3. Approve

Answer Yes on the card. The agent reruns its `aws` command and it works. You do not paste keys, and you do not set a profile.

### 4. Know when it ends

Access ends when Kiro Crew restarts. After a restart the agent asks again and you get a new card. Nothing from yesterday carries over.

## What it blocks

Three built-in rules in **Settings > Security > Denied Commands** stop the agent from reaching around the card:

- `aws configure export-credentials`
- `aws configure get` for a secret key or session token
- `ada credentials print`

Gateway AWS keys also no longer reach agents. The only route to credentials is the card.

If a command hits one of these rules, do not rewrite it. Use `aws_access`.

## Git over SSH is a separate switch

AWS access does not cover your SSH keys. For git over SSH and commit signing, open **Settings > Security**, find the **SSH agent** card, and press **Allow SSH agent**. **Stop allowing SSH agent** takes it back.

## Verify

- The card named the account and role you expected.
- `aws sts get-caller-identity` returns that account.
- After you restart Kiro Crew, the same command fails until the agent asks again.

## Gotchas

- **Not for scheduled runs.** A cron job has nobody to answer the card.
- **Not on governed hosts.** If your organization manages the host, the grant is not available.
- **Not on Windows.**
- **Shared across chats.** A Yes in one chat covers every chat that asks for that account and role. Say No if you do not want that.
- **Do not guess `--profile` names.** Use a name only if you gave it to the agent.
- **Every chat gets a note** about which AWS access works at its sandbox tier, so the agent has no reason to guess.

## What you learned

The sandbox hides your AWS files, so the agent asks. You read the account and role on the card, approve, and short-lived credentials work until Kiro Crew restarts. Three deny rules keep the agent from taking keys any other way, and SSH keys have their own switch.
