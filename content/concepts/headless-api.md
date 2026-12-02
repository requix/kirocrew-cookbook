---
title: "Headless mode and the Crew API"
description: How to run Kiro Crew with no dashboard, call it from scripts and OpenAI-style clients, and run unattended chats from the terminal.
category: Concepts
difficulty: intermediate
time: 12 min
surfaces: [cli]
tags: [headless, api, automation, ci]
updated: 2026-12-02
featured: false
prerequisites:
  - Kiro Crew 0.14.0 or later
  - Comfort with a terminal and HTTP requests
---

Most of this cookbook assumes you sit in front of the dashboard. A CI job does not. It has no browser, nobody to click an approval, and it needs to start, finish and exit with a result a script can read. Kiro Crew 0.14.0 added a way to run it like that: a headless gateway, an HTTP API on top of it, and a terminal chat that works without anyone watching.

## What headless mode is

The gateway normally serves the dashboard and the API together. A headless gateway starts without the dashboard. What remains is the Crew API, so the gateway is something you call from code instead of something you open in a tab.

Start it in the foreground:

```bash
kirocrew gateway --headless
```

Or install it as a service, so it starts with the machine:

```bash
kirocrew service install --headless
```

## The Crew API

The Crew API answers OpenAI-style clients. Two routes cover most uses:

- `POST /v1/responses` runs one turn. It streams the answer when the client asks for a stream.
- `GET /v1/responses/{id}` reads a finished turn back. Kiro Crew keeps it for 30 days.

Any client that already speaks the OpenAI Responses format can point at the gateway's address and work without changes beyond the base URL and the credential.

The owner routes of the API also list the tool approvals that are waiting and let you answer them. That matters when a turn stops on a tool call that needs a yes.

## Bearer tokens

The API needs a credential. Create one with:

```bash
kirocrew token --bearer
```

Give the printed value to your client as its API key. It is sent as a bearer token in the `Authorization` header. Treat it like a password. Anyone who holds it can run turns on your gateway.

## Conversations

One request to `/v1/responses` is one turn with no memory of the previous one. To keep several turns together, use a conversation:

1. Create it with `POST /v1/conversations`.
2. Pass its id as `conversation` on `POST /v1/responses`, or pass `previous_response_id` to continue from an earlier response.

The owner can also list, read, update and delete conversations. `GET /v1/crew/events` serves the events of one conversation to the owner, which is how a client follows what the agent is doing while a turn runs.

## Unattended chats from the terminal

If you do not want to write HTTP calls, `kirocrew chat --headless` runs one chat on the local gateway and returns when it ends. The flags decide how it behaves:

- `--mode conductor` runs the chat in conductor mode, so the work is split across worker chats.
- `--approval-mode trust` lets tools run without asking. There is nobody to answer a prompt, so pick the mode on purpose.
- `--until-done` keeps the chat going until the agent considers the task finished.
- `--timeout` caps the run. The default is 6 hours, and `0` removes the limit.
- `--budget` sets a spending limit for the run.
- `--json` prints the result in a form a script can parse.

The command exits with a distinct code for each outcome, so a pipeline can tell a finished task from a timeout without reading the output.

Chats that ended can be reopened. `kirocrew chat --continue` reopens the latest finished chat in the current folder. `--list` shows your recent ones from any folder, `--resume <id>` reopens one of them, and `--or-new` starts a new chat when there is nothing to reopen.

## The entry port

A reverse proxy on the same computer sometimes needs to expose the API without exposing the dashboard. Set `dashboard.entry_port` for that. It is off by default. When set, the gateway serves the Crew API alone on a second loopback port, and the proxy forwards to that port. The setting takes effect after a restart.

## When to use it

Use headless mode when no person is watching:

- **CI pipelines.** Run `kirocrew chat --headless` with `--timeout` and `--budget` set, and branch on the exit code.
- **Scripts and cron-like jobs.** Call `POST /v1/responses` and read the result later with `GET /v1/responses/{id}`.
- **OpenAI-style clients.** Point an existing tool at the gateway and give it a bearer token.
- **A server with no screen.** Install the service with `--headless` and reach it only through the API.

Skip it when you want to watch and steer the work. The dashboard shows approvals, the Board and the chat as they happen, and a headless run shows none of that.
