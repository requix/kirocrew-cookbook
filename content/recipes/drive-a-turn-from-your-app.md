---
title: Drive a turn from your app
description: Run one Crew API turn from a local app, follow it on the event stream, cancel it, and handle approvals and a paused grant.
category: Recipes
difficulty: advanced
time: 20 min
surfaces: [cli]
tags: [api, headless, apps, approvals, automation]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew 0.16.0 or later
  - A local app with its own Crew API credential, granted `responses:write`, `bots:chat` and `conversations:read`
  - A Bot the app's grant may run
---

**Problem.** Your app sends a turn with `POST /v1/responses` and the request hangs. The app does not know whether the Bot is thinking, waiting for a tool approval, or stopped because you paused the app. Your app can't answer the approval itself, and it has no response id to cancel with until the turn ends. The conversation's event stream answers all of that, if you open it before you send the turn.

This recipe walks one turn from a local app through the Crew API, event by event. For the routes in general, read [Headless mode and the Crew API](../concepts/headless-api.md).

## See one turn, event by event

The diagram has three lanes: your app, Kiro Crew, and you as the owner. Time runs from top to bottom. Solid arrows are HTTP calls, dashed arrows are events on the conversation's stream, numbered by their `seq`.

```widget turn-timeline
```

Pick a scenario and press Play. Click any step to see its fields and the call that caused it.

Three things hold in every scenario:

- **Events carry ids, not text.** An event holds `seq`, `event_id`, `type`, `conversation`, `response`, `created_at` and `data`. Read the texts from `GET /v1/conversations/{conversation_id}/items`.
- **Your app can see an approval, not answer it.** Every tool call in an app's turn waits for the owner. `GET /v1/crew/approvals` shows the app the approval with `answerable_by_you: false`.
- **`turn.completed` says how it ended.** Its `result` is the Response status: `completed`, `incomplete`, `cancelled` or `failed`.

## Steps

### 1. Create the conversation

Events belong to a conversation, so make the conversation first:

```
POST /v1/conversations
Authorization: Bearer <app access token>

{"metadata": {}}
```

The answer holds its `conv_` id. A turn with no `conversation` also starts one, but then your app learns the id too late to watch the turn from its start.

### 2. Open the event stream before you send the turn

```
GET /v1/crew/events?conversation=conv_...
Accept: text/event-stream
```

This needs `conversations:read`, and your app reads only its own conversations. Without a cursor the stream sends events from now on, so anything written before you connect is missed. The first frame holds only an `id:` line: the cursor the stream starts from. Keep the last `id:` you read.

Without `Accept: text/event-stream` the same route answers paged JSON. Pass `since` with the last `seq` you read and `wait` (up to 30 seconds) to long-poll.

### 3. Send the turn

```
POST /v1/responses
Idempotency-Key: 6b1f0c2e-build-summary

{"model": "Build Bot", "conversation": "conv_...", "input": "Summarize yesterday's failed builds"}
```

`model` is the name of a Bot your grant may run. The request stays open until the turn ends. Add `"stream": true` if you want the reply text as it is written.

For a long turn on 0.17, send `"background": true` instead. The request then answers `queued` at once with the `resp_` id, the turn runs on without the connection, and you read it with `GET /v1/responses/{response_id}`. It cannot be combined with `"stream": true`.

The stream now sends `turn.started`. Its `response` field is the turn's `resp_` id. Keep it: you need it to cancel.

A conversation runs one turn at a time. A second turn sent while the first runs gets `409 response_in_progress`.

### 4. Tell the user when a tool call waits

When the Bot calls a tool, the stream sends `approval.requested` with an `approval_id`. Your app can't answer it. Show the user that the turn is waiting and where to answer: the approval card in the dashboard, or the owner's route:

```
POST /v1/crew/owner/approvals/{approval_id}/decision

{"decision": "allow"}
```

That route takes only the owner's credential. Since 0.17 your page can also show `/embed?approval=<approval_id>` in a frame, if the page is served from the same machine. The frame is Kiro Crew's own page: the owner signs in and confirms an allow in small windows it opens, and your app never gets the credential.

Once the approval is answered, the stream sends `approval.decided` with `state` set to `allowed` or `denied`. A deny refuses that one call and the turn goes on without it. If nobody answers, the approval reads `expired` with reason `timeout` after `agent.tool_approval_timeout_secs` (600 seconds unless set).

### 5. Cancel if the user gives up

```
POST /v1/responses/{response_id}/cancel
```

Your app can cancel only its own turns. The answer waits until the turn is kept, then gives back its Response with status `cancelled`. A tool call still waiting for approval can no longer be approved: the stream sends `approval.decided` with `state: expired` and `expired_reason: turn_cancelled`, and then `turn.completed` with `result: cancelled`.

### 6. Read the result

After the turn ends, the stream sends one `message.created` per message (your input and the reply), then `turn.completed`. The `POST /v1/responses` request answers right after. To show the texts, read:

```
GET /v1/conversations/{conversation_id}/items
```

## What can go wrong

- **The app gets `403 grant_paused`.** You paused the app's grant. Its running turns stop as a revoke stops them, and its open event stream closes without a frame. The last events are still written. Every route but `GET /v1/crew/grant` refuses the app until you resume it. The message says not to retry on a timer, so show the user why the app stopped. After `POST /v1/crew/owner/grants/{grant_id}/resume`, reconnect with `Last-Event-ID` to read what was missed.
- **The stream answers `410 resync_required`.** The cursor can't be continued from: it is past the newest event, or below events the stream lost or dropped. Read the current state and continue from the `latest_seq` the error gives.
- **The app's connection dropped mid-turn.** Unless it was a background turn, the turn is stopped and answers `500`, and it is not kept. A retry with the same `Idempotency-Key` runs a new turn. Tool calls that ran before the stop are not undone.
- **A retry got `409 idempotency_key_in_use`.** The first request with that key is still running. The error carries its `response_id` once the turn can be read; follow that turn instead of sending a new one.
- **`404 model_not_found` on the turn.** The Bot is not in the app's grant. Ask the owner to grant it.
- **The owner's allow is refused with `approval_requires_dashboard`.** The tool call needs a security rule override. Those can be allowed only from the dashboard; deny still works through the route.
