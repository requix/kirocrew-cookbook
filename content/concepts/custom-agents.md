---
title: "Custom agents: shaping the agent that answers you"
description: When and why to write your own agent spec, what goes in it, and how Kiro Crew layers memory and rules on top.
category: Concepts
difficulty: intermediate
time: 15 min
surfaces: [dashboard, cli]
tags: [agents, custom-agents, prompt, model, spec]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew running (see Your first hour)
  - You have used the default agent for real work
---

Every Kiro Crew session starts with the `kirocrew` agent: a managed prompt, every MCP tool, and the memory store you share across sessions. That is a sensible default until you want something more focused — a code reviewer that only reads files, a background worker with a stripped-down prompt, or a translator that always answers in one specific style. A custom agent is a spec file you write, usually JSON; it sets the prompt, narrows the tools, and picks a default model. Kiro Crew's memory, learned corrections, and reply rules still ride every session on top of your spec unless you explicitly turn them off.

If what you actually want is memory isolation — a separate store that stays out of your main chat — that is a [bot](bots.md), not a custom agent. A bot uses a spec too, but it gets its own memory and a standing thread. A custom agent shapes the session; a bot shapes the identity.

## What a custom agent is made of

A custom agent is a JSON file at `~/.kiro/agents/<name>.json`. Kiro Crew picks up every file there and lists it in the agent picker under the composer. A file at `<project>/.kiro/agents/<name>.json` is also listed when that project is set as the chat's folder.

| Field | What it controls |
|---|---|
| `prompt` | The agent's system prompt; inline text or a path to a `.md` file; appended to every turn as the `[AGENT SYSTEM PROMPT]` block on every harness |
| `model` | The preferred model for this agent's sessions; wins over the global default but a per-session pick still overrides it |
| `mcpServers` | MCP servers this agent mounts; Kiro Crew's control-plane servers are always added beside yours |
| `tools` | What the agent may use: `"*"` for every tool, built-in names such as `fs_read`, or `@server` and `@server/tool` refs. Absent or `[]`, the agent has no tools on KAS |
| `excludedTools` | Block specific tools by `@server/tool`, subtracted after `tools` |
| `includeCrewContext` | Kiro Crew-specific; `false` drops the dashboard reply rules and tool reminders from every turn |
| `name` | The display name in the agent picker; defaults to the filename without the extension |

A minimal spec needs a prompt and a `tools` list. Without `tools`, the agent runs with no tool access on KAS.

```json
{
  "prompt": "You review code. Name the file and line. State the class of problem. Suggest the fix in one sentence.",
  "tools": ["*"]
}
```

Save that as `~/.kiro/agents/reviewer.json`. It shows up immediately in the agent picker as `reviewer`.

## JSON vs Markdown

An agent can be JSON (`<name>.json`) or a Markdown file (`<name>.md` with YAML frontmatter and a prompt body). Both live in the same directory, and both show in the picker.

Both forms run on **KAS**, the default harness. The difference is editing: Kiro Crew treats a Markdown agent as read-only, so you change it in your own editor, while a JSON agent of yours can also be edited under **Customize > Custom agents**.

When a `.json` and a `.md` of the same name exist side by side, the JSON wins and the Markdown is silently dropped — the gateway logs which file was shadowed. Keep one file per name.

## Choosing a harness

The harness is the engine that runs your agent's turns. You pick it under **Settings > Agent Harness**, and your spec's prompt arrives the same way on all of them. These are the options you will meet:

| Harness | What you need | Notes |
|---|---|---|
| KAS | Nothing extra | The default. Runs the engine Kiro Crew ships, on Kiro Crew's own sign-in (**Settings > Kiro account**) or a Kiro API key |
| Claude Code, Codex | The matching CLI | Native tools sit outside the MCP array |
| Strands | The Strands CLI and a Python environment | A button on its card sets up the Python environment (0.17+). Provider keys are kept in **Settings > Secrets** |
| GitHub Copilot CLI | The Copilot CLI installed | Sessions are refused on any release other than 1.0.100 |

The separate Kiro CLI harness is gone in 0.17. A saved `agent.acp_backend` of `kiro` still loads and runs on KAS, so you do not have to change it.

With Strands, the provider keys live in the secret store, so they stay out of your spec and out of the chat. Since 0.17, **Settings > Agent Harness > Strands** also has **Your providers**, where you add your own model provider from a preset and press **Test connection**. With Copilot, check the installed version first, because a mismatch fails at session start rather than falling back to another harness.

A bot can run on a different harness than the rest of your sessions. The bot's profile card has an **Agent harness** row, out of preview since 0.13.0, so one bot can run on Claude Code while the others stay on KAS. It lists only the harnesses a bot can run on here, and **Inherited** follows **Settings > Agent Harness**. When a bot has to stay on KAS, a bell note names the entries in its file that keep it there.

## What Kiro Crew adds to every session

Your spec's prompt arrives as the `[AGENT SYSTEM PROMPT]` block in every turn, on every harness. That is a separate injection from everything else Kiro Crew adds: the session's memory and learned corrections, and — for dashboard sessions — the reply rules that control formatting and tool reminders.

Setting `"includeCrewContext": false` in your spec removes the reply rules and reminders. Memory and learned corrections are not affected; those belong to the session, not the spec. Use `includeCrewContext: false` when you need a clean prompt surface for a background worker or a specialized agent you are testing:

```json
{
  "prompt": "You are a strict JSON validator. Output only valid JSON. No prose.",
  "includeCrewContext": false
}
```

Some formatting guidance still arrives because parts of it are tied to the harness, not the spec, but removing `includeCrewContext` cuts most of the reply-rules block.

If you want an agent whose sessions get no stored memory from your other chats, set `"includeCrossSessionContext": false` in its spec (0.14+). That keeps stored memory, lessons, learned corrections and recent-session snippets out. A bot with its own store, or a `spawn_run` call with `include_memory=false`, also works.

## When a custom agent is the right tool

| You want | Reach for |
|---|---|
| A different prompt for one kind of work | Custom agent |
| A narrower or different MCP tool surface | Custom agent |
| A specific default model for this kind of session | Custom agent |
| Memory that stays separate from your main chat | [Bot](bots.md) |
| A standing thread you return to over days | [Bot](bots.md) |
| A rule that applies to all agents automatically | [Steering file](../start/bring-your-kiro-setup.md#steering) |
| A reusable procedure or checklist | Skill |
| A one-off parallel task with no standing identity | Subagent |

Custom agents and bots are built separately. A new bot starts from the built-in worker template (`kirocrew agent create --kiro-agent` accepts only `kirocrew`), and you add other abilities in the bot's own editor. The bot gets its own memory store.

## MCP tools on a custom agent

A custom agent gets only the tools its `tools` field names. `"*"` grants every tool; a list narrows it to an explicit allowlist. The built-in names below come from kiro-cli and still work, because Kiro Crew adds the matching KAS tools (`fs_read` to `read_file` and `list_directory`, `grep` to `grep_search`, `glob` to `file_search`):

```json
{
  "tools": [
    "fs_read",
    "grep",
    "glob"
  ]
}
```

`"tools": []` means mount nothing from the MCP array. This does not block the harness's own native tools (Bash and file access on the claude harness, for example), because those sit outside the array. On the claude and codex harnesses, native tools can still run even on a `tools: []` spec, so `tools: []` is a starting point, not a hard guarantee.

To block one specific tool rather than narrowing the whole list, use `excludedTools`:

```json
{
  "tools": ["*"],
  "excludedTools": ["@kirocrew-core/file_send"]
}
```

On Claude Code, an `excludedTools` entry `@builtin/<Name>` turns off one of its own built-in tools, for example `@builtin/Workflow` (0.17+). Write the exact name with its capital letter; a pattern such as `@builtin/Web*` does nothing.

One thing to know about `@server/tool` refs: on KAS, a ref like `@my-server/one_tool` mounts just that one tool. On the other harnesses that are handed a server list, such as Claude Code and Codex, it mounts the whole server. If you need a tight surface there, block specific calls instead: `excludedTools` for Kiro Crew's own servers, and the `disabledTools` list inside your own server's `mcpServers` entry for yours.

## Steps: write a focused code-review agent

### 1. Create the spec

```bash
cat > ~/.kiro/agents/reviewer.json << 'EOF'
{
  "name": "Reviewer",
  "prompt": "You review code changes. For each problem: name the file, name the line, state the class of bug or concern, and suggest the fix in one sentence. If there are no problems, say so in one line. Do not summarize what the code does.",
  "tools": [
    "fs_read",
    "grep",
    "glob"
  ]
}
EOF
```

No `includeCrewContext: false` here — the dashboard rules keep the output formatted cleanly. If this were a background worker, you would drop them.

### 2. Switch a chat to the new agent

Pick **Reviewer** in the agent chip under the composer, or type:

```prompt
/agent reviewer
```

A name that does not match any spec is refused rather than silently falling back, so a clean switch confirms the file loaded.

### 3. Review some code

```prompt
Review the changes in src/auth/login.py against the main branch.
```

### 4. Confirm the tool surface

```prompt
List the tools you have available.
```

You should see only the read tools from the spec. If the full tool set appears, the spec did not load — check the filename and path.

### 5. Set it as the default (optional)

Open **Customize > Custom agents** and set **New sessions use** to `reviewer`. To undo:

```bash
kirocrew config set agent.default_agent ""
```

## Verify

- The agent chip shows your agent name, not `kirocrew`.
- `List the tools you have available` returns only what the spec declares.
- Memory works normally — the store belongs to the session, not the spec, so the agent answers from your full history.
- If the agent does not appear in the picker, run `kirocrew agent validate`. It checks the specs in `~/.kiro/agents/` without starting a session and prints one line per problem.

## Gotchas

- **A misspelled key does nothing.** Kiro Crew passes on only the fields it knows, so `exludedTools` blocks no tool and the agent still starts. `kirocrew agent validate` reports it as an unknown field.
- **`includeMcpJson` is pinned `false` on every agent Kiro Crew manages.** Kiro Crew already merged your global `~/.kiro/settings/mcp.json` into the rendered agent file, so allowing the merge a second time would let a stale path shadow the live one. Add servers directly to your spec's own `mcpServers` instead.
- **`tools: []` does not block the harness's native tools.** It covers the MCP array only. On the claude and codex harnesses, the harness's own tools (Bash, file access) are outside that array and can still run.
- **Memory is the session's, not the spec's.** Switching to a custom agent does not reset or isolate memory. To keep other chats' memory out, set `includeCrossSessionContext: false`; for a separate store, create a bot.
- **A `.json` beside a `.md` of the same name shadows the Markdown.** Keep one file per name.
- **An agent that exists only in a project brings no MCP servers on KAS.** Its prompt and tools load, but the `mcpServers` in `<project>/.kiro/agents/` do not, because a cloned repo is untrusted. Put the agent in `~/.kiro/agents/` if it needs its own servers.
- **`includeCrewContext: false` removes the reply-rules block, not all Kiro Crew context.** Memory, briefing, and learned corrections still arrive. Use this flag for background workers or when you need a clean prompt surface, not when you want a blank slate.
- **`@server/tool` does not narrow to one tool on every harness.** On harnesses handed a server list, such as Claude Code and Codex, it mounts the whole server. Use `excludedTools` (Kiro Crew's own servers) or a server's own `disabledTools` list when you need to block specific tools reliably across harnesses.

For the memory model behind sessions, see [make-it-remember.md](../recipes/make-it-remember.md). When memory isolation is the goal, see [bots.md](bots.md). For how existing agent files carry over from kiro-cli, see [bring-your-kiro-setup.md](../start/bring-your-kiro-setup.md).
