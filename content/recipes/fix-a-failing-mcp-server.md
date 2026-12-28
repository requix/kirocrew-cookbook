---
title: Fix a failing MCP server
description: Find the check an MCP server fails at start-up, read the error and hint the dashboard shows, and make the one fix it needs.
category: Recipes
difficulty: beginner
time: 10 min
surfaces: [dashboard, cli]
tags: [mcp, troubleshooting, oauth, secrets]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew 0.16.0 or later (0.16.1 for OAuth sign-in on KAS)
  - At least one MCP server of your own in Customize > MCP Servers
---

**Problem.** You added an MCP server and its row says Error, or a chat will not start, or the agent has none of the server's tools. "Error" alone does not say whether the program is missing, a key is missing, the server crashed or it is only slow. Each of those has a different fix, and guessing costs an afternoon.

Kiro Crew checks a server in a fixed order before it calls it healthy, and it stops at the first check that fails. This recipe shows that order, what you see at each stop, and the one thing to fix. For how MCP servers fit in with the rest, read [How it fits together](../concepts/how-it-fits.md).

## See where start-up stops

Pick an example. Press Play to send the server along its start-up checks. It stops at the first one that fails and shows the text the dashboard or the chat shows there.

```widget mcp-startup
```

Click a check to see what it tests and how it reads when it fails.

Three things hold for every server:

- **The order is fixed.** Entry, secrets, program, process, `initialize`, `tools/list`. A remote server has no program or process of its own, so it goes straight to `initialize` over HTTP.
- **The row keeps the last failure.** Under a failing row you see when it last failed, the saved error and, for a known shape, a fix hint.
- **Three failures in a row quarantine it.** The row then reads Quarantined, and Kiro Crew stops probing the server until the cause is fixed. Chat sessions can still use it. A server waiting for an OAuth sign-in never counts.

## Steps

### 1. Read the row

Open **Customize > MCP Servers** and find the server. The badge tells you which kind of stop it is:

| Badge | Means |
|---|---|
| **Online** | Every check passed. The row shows the tool count. |
| **Error** | A check failed. The error and, if it matches a known shape, a hint are under the row. |
| **Sign-in required** | A remote server answered with an OAuth sign-in request. Nothing is broken. |
| **Routed via gateway** | The MCP gateway starts this server and resolves its `secret://` values, so the page does not test it and makes no health claim. |
| **Quarantined** | It failed 3 probes in a row. Kiro Crew stopped probing it. |

The hint appears for four shapes of error:

| The error says | The hint says |
|---|---|
| `command not found: ...` | Install the command or fix its name or PATH, then test it again. |
| `HTTP 401` or `HTTP 403` | The server refused the credentials. Check the key or token it uses, then test it again. |
| A missing environment variable, such as `Missing required environment variable: GITHUB_TOKEN` | The server needs an environment variable it does not have. Add it to this server's env, then test it again. |
| `timeout` | The server did not answer in time. Check that it starts on this computer, then test it again. |

Any other error gets no hint, because Kiro Crew never guesses here. Read its `stderr:` line instead: that is the server's own reason, and servers print it last.

### 2. Fix the one thing

- **Program not found.** Install the program, or set the server's command to the program's full path. The error counts how many directories were searched; the gateway log lists them. For `npx`, `npm` or `node`, the error adds that Node.js is what to install. Then restart the gateway from **Settings > About > Restart gateway**, so the agent is rebuilt with the server in it.
- **Missing env value.** Add the variable to the server's `env` in its MCP config entry. For a key, write the value as `secret://NAME` and store the secret under **Settings > Secrets**.
- **Missing secret.** Only the MCP gateway resolves `secret://` values, when it starts the server. If the secret is not in the vault, it does not start the server, and its error names the env key, never the secret. Store the secret under **Settings > Secrets** with the name after `secret://`.
- **Crash on start.** The row says the server stopped before it answered, with its exit code and the end of its stderr. Run the same command in a terminal, fix what it complains about, then test again.
- **OAuth sign-in.** Start a new chat and send any message; approve the sign-in when the chat asks. On the Kiro Agent engine, sign in from the chat's Authorize card: a sign-in made on the MCP Servers page does not carry over. Then press **Probe MCP servers** and the row reads Signed in.

On KAS, remote servers set to `enterprise`, `auto` or `client-credentials` OAuth need a newer KAS engine. If the server's OAuth client needs a client secret, the chat says so: add it as `oauth.clientSecret` in the server's entry in your MCP config, then start a new chat.

### 3. Judge a slow start

On the Kiro Agent engine, a chat waits for its MCP servers before it starts. The budget is `agent.session_start_timeout_secs`: 90 seconds by default, which is also the lowest value. While the start queue keeps moving, Kiro Crew waits longer, but never more than 240 seconds past the budget.

When it still runs out, the error names each waiting server's place in the queue, such as `waiting for a spawn permit (position 4 of 12, 171s)`. Near the front, more time would have let it start:

```bash
kirocrew config set agent.session_start_timeout_secs 300
```

If the server was far back in a queue that did not move, more time does not help. Remove the servers this agent does not need from the agent instead.

### 4. Test it again

Press **Test** on the row. It starts the server now and checks that it answers. A quarantined server shows **Retry server** instead: press it after the fix, and the count starts over. Editing the server's command, args, env or url also starts the count over.

## What can go wrong

- **The row says Online, but the agent has no tools from it.** The page tests the server itself, not each chat. If the program was missing when the agent was last rebuilt, the row says so and the agent left the server out. Restart the gateway after installing the program.
- **It works in your terminal but not here.** Your terminal's PATH is not the one the gateway searches. Set the full path in the server's command.
- **The row says `not probed: env ... holds a secret:// reference`.** The page does not resolve secrets, so it will not start such a server with the literal reference. Follow **How to route this server through the MCP gateway** on the row.
- **The row reads Signed in, but a tool fails.** The page's test runs without your token, so it cannot confirm the sign-in still works. Calling one of the server's tools in a chat is the real check; **Sign in again** asks you to approve only if the sign-in stopped working.
- **`kirocrew doctor` shows nothing about your server.** Its MCP Tools section tests Kiro Crew's own servers. Use the MCP Servers page for yours.

Related: [Bring your Kiro setup](../start/bring-your-kiro-setup.md), [When it goes wrong](when-it-goes-wrong.md).
