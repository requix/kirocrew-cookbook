---
title: "Headless mode and the Crew API"
description: How to run Kiro Crew with no dashboard, call it from scripts and OpenAI-style clients, and run unattended chats from the terminal.
category: Concepts
difficulty: intermediate
time: 12 min
surfaces: [cli]
tags: [headless, api, automation, ci]
updated: 2026-12-21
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

The owner can also list, read, update and delete conversations. `GET /v1/crew/events` serves the events of one conversation, which is how a client follows what the agent is doing while a turn runs. The owner reads it for any conversation; since 0.16 a local app reads it for its own conversations (see Local apps below).

## Cancel a turn (0.15+)

The machine owner can stop a running Crew API turn with:

```
POST /v1/responses/{response_id}/cancel
```

This returns the Response as it stands. A tool call that was still waiting for approval can no longer be approved after the cancel.

## Event stream (0.15+)

The owner can call `GET /v1/crew/events` without a conversation to read the whole instance's stream of created and deleted conversations and revoked grants. Use `Accept: text/event-stream` for Server-Sent Events that resume from `Last-Event-ID`. If the client's cursor is older than the oldest kept event, the API tells it to read the current state and continue from `latest_seq`.

A Crew API client can also watch for tool approvals without polling: the event stream sends `approval.requested` when an answer is needed and `approval.decided` once it is given. The owner can list the tool approvals of the owner's own Crew API turns with `GET /v1/crew/approvals`, filtered by `state` and `conversation` and paged with `after` and `limit`, and read one with `GET /v1/crew/approvals/{approval_id}`. An app's turns are listed under `GET /v1/crew/owner/approvals` instead, and the owner answers one with `POST /v1/crew/owner/approvals/{approval_id}/decision`.

## Artifacts through the Crew API (0.15+)

The machine owner, or an app holding `artifacts:write`, can save artifacts:

```
POST /v1/crew/artifacts
```

An app holding `artifacts:read` can list and read them with `GET /v1/crew/artifacts` and `GET /v1/crew/artifacts/{artifact_id}`. An app sees only the artifacts it saved.

`PATCH` and `DELETE /v1/crew/artifacts/{artifact_id}` change and delete an artifact with `artifacts:write`. `GET /v1/crew/artifacts/{artifact_id}/versions` lists its versions with `artifacts:read`. An app can also list and add comments on its own artifacts with `GET` and `POST /v1/crew/artifacts/{artifact_id}/comments`.

## Bots and retries (0.15+)

The machine owner can read a Bot's goals and reports:

```
GET /v1/crew/bots/{bot_id}/goals
GET /v1/crew/bots/{bot_id}/reports
```

An app holding `bots:read` can do the same for its own Bots.

The Crew API honors an `Idempotency-Key` header on `POST /v1/responses`, on the conversation routes, and on the `POST` routes for artifacts and artifact comments. Retry the same request with the same key within 24 hours to get the original result without running the work again or paying twice.

## Pause an app (0.15+)

The machine owner can pause an app's grant and resume it later:

```
PATCH /v1/crew/owner/grants/{grant_id}
POST /v1/crew/owner/grants/{grant_id}/resume
```

The `PATCH` pauses the grant. While it is paused, the app's requests are refused with `grant_paused`.

## Local apps (0.16+)

A local app with its own Crew API credential can do more for its own work:

- Create, list, read, update and delete the conversations its own turns ran in, read back their responses, and cancel its own turns with `POST /v1/responses/{response_id}/cancel`.
- Read its own turns' tool approvals with `GET /v1/crew/approvals`. It cannot answer them.
- With the `chats:list` scope, page through chat names with `GET /v1/crew/chats`, `after` and `limit`.
- With `bots:chat`, run a turn with a Bot it is allowed to use through `/v1/responses`. Each tool call waits for the owner.
- With `conversations:read`, read the event stream of its own conversations through `GET /v1/crew/events`, as paged JSON or a live stream.

## Unattended chats from the terminal

If you do not want to write HTTP calls, `kirocrew chat --headless` runs one chat on the local gateway and returns when it ends. The flags decide how it behaves:

- `--mode conductor` runs the chat in conductor mode, so the work is split across worker chats.
- `--approval-mode trust` lets tools run without asking. There is nobody to answer a prompt, so pick the mode on purpose.
- `--until-done` keeps the run going through worker and patrol wakes until every work item is finished (conductor mode) or nothing has run for `--idle-grace` seconds (15 minutes by default).
- `--timeout` caps the run. The default is 6 hours, and `0` removes the limit.
- `--budget` caps the Kiro credits the run may spend.
- `--json` prints the result in a form a script can parse.

The command exits with a distinct code for each outcome, so a pipeline can tell a finished task from a timeout without reading the output.

Chats that ended can be reopened. `kirocrew chat --continue` reopens the newest terminal chat started in the current folder with the same `--agent`. `--list` shows your recent ones from any folder, `--resume <id>` reopens one of them, and `--or-new` starts a new chat when there is nothing to reopen.

## The entry port

A reverse proxy on the same computer sometimes needs to expose the API without exposing the dashboard. Set `dashboard.entry_port` for that. It is off by default. When set, the gateway serves the Crew API alone on a second loopback port, and the proxy forwards to that port. The setting takes effect after a restart.

## When to use it

Use headless mode when no person is watching:

- **CI pipelines.** Run `kirocrew chat --headless` with `--timeout` and `--budget` set, and branch on the exit code.
- **Scripts and cron-like jobs.** Call `POST /v1/responses` and read the result later with `GET /v1/responses/{id}`.
- **OpenAI-style clients.** Point an existing tool at the gateway and give it a bearer token.
- **A server with no screen.** Install the service with `--headless` and reach it only through the API.

Skip it when you want to watch and steer the work. The dashboard shows approvals, the Board and the chat as they happen, and a headless run shows none of that.
