---
title: "Shared Kiro Crew: one agent for your whole team"
description: Set up a shared crew so teammates work in the same memory, skills and schedules.
category: Concepts
difficulty: intermediate
time: 15 min
surfaces: [dashboard]
tags: [shared-crew, teams, collaboration, memory, skills, tailscale]
updated: 2026-12-28
featured: true
prerequisites:
  - Kiro Crew 0.14.0 or later
  - Tailscale installed on the host
---

You leave the same comment on three pull requests. Your agent knows the rule, your teammate's does not. The on-call engineer spends an afternoon chasing a timeout spike, finds a suspect deploy and gets halfway to a fix. Then the shift ends and the next engineer starts from scratch.

A shared crew is one Kiro Crew that several people use together. Everyone works in the same memory, skills, schedules and webhooks. A correction one person makes becomes a skill everyone's sessions follow.

```widget shared-crew-flow
```

## What gets shared

A shared crew shares these parts:

| Part | What it means |
|---|---|
| Memory | Facts, rules and preferences the crew learned. Stored in one SQLite database with embeddings. |
| Skills | Markdown procedures on disk the crew follows when a task matches. |
| Lessons | Corrections anyone taught. A lesson any person teaches applies to every session. |
| Schedules | Cron jobs that run on this crew's clock. |
| Webhooks | Inbound hooks other systems call. |
| Sessions | Every session is visible to everyone. Anyone can read, steer or take over. |
| Connected tools | MCP servers the crew can call, with their permissions. |
| Identity | The crew's own account in GitHub, Jira and other systems. |
| Budget | Inference credits drawn from one pool. |

Personal work stays separate. Developers keep their own crews for individual tasks. Private conversations do not flow into the shared crew.

## How a lesson spreads

Maya starts a session in the shared crew and asks for a client for the new refunds service. The crew reads the existing clients, writes the integration and opens a pull request with tests.

Omar owns the payments service and reviews the pull request. He catches a gap: the client retries a fixed number of times, so a slow first attempt can still push the total past the caller's timeout budget. Omar tells the crew to retry only on timeouts, to compute the remaining budget before each retry and to send the same idempotency key on every attempt. The crew makes the change, the tests pass and Omar approves.

The crew also wrote down what it learned. It created a skill from Omar's correction:

```yaml
# skills/payments/retry-budget.md
When writing a client that retries:
- Retry only on timeout errors, not on every failure
- Compute the remaining budget before each retry
- Send the same idempotency key on every attempt
- Add a test for the slow-first-attempt case
```

A week later Ines starts a new session in the shared crew and asks for a client for the ledger service. Ines never worked on the refunds client and does not mention retries. The crew applies the skill without being asked, computes the budget before each retry and adds the slow-first-attempt test. Retries stopped coming up in review.

## Who gets in

Tailscale is the access authority. The tailnet ACL and device sharing decide who can reach this machine. (If you turn on **Let teammates join over AWS SSM**, an SSM invite link is a second way in.) The crew approves nobody itself. Remove a person by revoking their Tailscale invite or removing them from the tailnet.

Every person the crew admits has the same rights. There are no roles and no per-session ACLs. Anyone can direct its work, approve its actions and start or stop a session. Nobody gets terminal or root access to the machine the crew runs on.

When two groups need different knowledge or access, run two shared crews, with users, data and tools scoped to each group's needs. Each crew keeps its own memory, so lessons from one project do not show up in another. Teammates switch between the crews they belong to in the same app.

## Identity and audit

Give the crew its own account in GitHub, Jira and other systems, with permissions scoped to its job. When it opens a pull request or updates an issue, it acts as itself, not as whoever started the task. That identity stays the same while different teammates direct the work. Giving a teammate access to the crew does not escalate what the crew can do in those systems and does not override your repository's approval rules.

Every request, correction and approval is recorded against the person who made it. The agent is told who sent each message, so it knows who is talking. The session list shows who created each session and you can filter by person.

The audit log writes every consequential shared action: session create, message, approval, question answer, steer, cancel, retry and memory changes. It names the initiator, the responder where one exists and the outcome. The log is tamper-evident (HMAC chain) and bounded by size and age.

## Crews you might start with

```widget crew-use-cases
```

| Crew | What it does |
|---|---|
| Code review | Checks each pull request against the skills the team has built. Can comment and request changes. Cannot approve or merge. |
| Dependency | Runs on a schedule, updates dependencies, runs tests and brings back pull requests ready for review. |
| On-call | Picks up incoming alerts, investigates and prepares a fix. Each shift starts from what the last one found. |
| Bug reproduction | Reproduces incoming reports and prepares fixes against the project's contribution guidelines. Any maintainer can add context without waiting for whoever started. |
| Feedback triage | Sorts incoming customer feedback, links it to existing issues and fixes the bugs it can reproduce. |

The work does not have to be code. A product manager can share a crew with the engineers on their team. That crew has worked in the codebase, triaged the customer feedback and taken the team's corrections. When the product manager asks it to scope a feature, it can point out which services the change touches and which earlier team decisions limit the options.

## Setup

A shared crew needs three things: Tailscale running on the host, the Shared Crew preview turned on and identity trust turned on.

### 1. Install Tailscale

The host running Kiro Crew needs Tailscale. Install it from [tailscale.com/download](https://tailscale.com/download) and sign in. This puts the machine on your tailnet.

### 2. Turn on the Shared Crew preview

Shared Crew is a preview. Turn on **Settings > Developer > Feature Previews > Shared Crew** and restart the gateway. Or set the environment variable before starting the gateway:

```bash
export KIROCREW_SHARED_CREW_PREVIEW=1
kirocrew gateway
```

Or for the installed service:

```bash
# Linux systemd
sudo systemctl edit kirocrew
# Add: Environment="KIROCREW_SHARED_CREW_PREVIEW=1"
sudo systemctl restart kirocrew
```

### 3. Turn on identity trust

Identity trust (`dashboard.tailscale.trust_identity`) tells the gateway to look up who is connecting instead of treating everyone as the local operator. You do not set it by hand: the first accepted invite turns it on and keeps your own Tailscale login on the allowlist. Restart Kiro Crew when **Settings > People** asks you to.

### 4. Turn on the direct tailnet listener (optional)

For the strongest identity proof, turn on **Direct tailnet link** under **Settings > People > Advanced**. This binds the dashboard directly on the machine's tailnet addresses, so Tailscale names every person without relying on a forwarding header.

### 5. Invite teammates

Open **Settings > People**. Use **Invite…** to send a Tailscale device invite by email or link; the first time, it asks for a Tailscale API access key. When a teammate accepts, their Tailscale login is added to the allowlist automatically and they can connect.

The first invite asks you to confirm: teammates will see all sessions and crew memory. On a laptop host it adds that teammates lose access while the host sleeps.

### 6. Use Slack through the Kiro relay (optional, 0.17+)

A shared crew that is connected to the Kiro relay can use the relay's Slack app, so the crew holds no Slack token:

```bash
kirocrew config set slack.transport relay
kirocrew restart
```

A relay admin maps your Slack channel to this crew. Files, modals, the Home tab, direct messages and slash commands do not work in this mode. The owner and the people under **Share Slack access** still decide what the crew does in Slack. If your crew is not on the relay, keep the default, `socket`.

## Export and move

Memory is stored in a SQLite database with embeddings at `<data-home>/memory_stores/`. You can inspect what it remembers, back it up and export it.

Skills are markdown files. Anyone on the team can open them, read what the crew learned and change them, or retire them if they no longer apply. Move a skill from your personal crew into the shared one, or from one shared crew to another.

Add back rows from an older copy of the same store's `memory.db` (for example one from a backup):

```bash
kirocrew memory restore --store <bot store> --merge-from <memory.db>
```

This adds back only the rows the target store is missing (dry run until `--apply`).

## Gotchas

- **The preview is required.** Without the Shared Crew preview (or `KIROCREW_SHARED_CREW_PREVIEW=1`) the gateway behaves as a single-operator crew. The stored config values are kept but have no effect.
- **Tailscale is the access path.** There is no username/password login. If a person is not on your tailnet, they cannot connect, unless you turned on joining over AWS SSM and sent them an SSM invite.
- **Everyone has the same rights.** There are no roles. Anyone can steer, approve or stop any session.
- **Slack roles are a separate thing.** Since 0.17, people under **Share Slack access** are a Guest or a Member. The role sets what the agent does for them in Slack, mainly whether it may look up saved memory. It limits nobody in the dashboard.
- **Lessons apply immediately.** A correction one person makes changes what every session does, including sessions already open.
- **A laptop host sleeps.** When the host goes to sleep, teammates lose access. The crew keeps someone else's work from blocking on a closed laptop by holding the host awake while a collaborator has a socket open or work running.
- **Memory is not role-scoped.** What the crew learns is visible to everyone who can connect. If two groups need separate knowledge, run two crews.

## What is next

For how memory and lessons work, see [Make it remember](../recipes/make-it-remember.md). For standing work that runs on its own, see [Schedule real work](../recipes/schedule-real-work.md). For the layer a shared crew sits on, see [What Kiro Crew is](what-kirocrew-is.md).
