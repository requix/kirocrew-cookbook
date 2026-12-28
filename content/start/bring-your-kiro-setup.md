---
title: Bring your Kiro setup
description: What Kiro Crew reuses from your Kiro CLI/IDE config, what changes, and what to check.
category: Getting started
difficulty: intermediate
time: 15 min
surfaces: [dashboard, cli]
tags: [agents, steering, skills, mcp, hooks, migration]
updated: 2026-12-28
prerequisites:
  - Kiro Crew running (see Your first hour)
  - An existing ~/.kiro with your agents, steering, skills, or MCP servers
---

You already have a `~/.kiro` tree: steering files, a few custom agents, skills, MCP servers, maybe some hooks. Kiro Crew reads the same folders, so most of that tree carries over untouched. A few parts behave differently, and skills are one of them: yours do not load until you add their path.

Your agent files, steering and MCP servers carry over, and your `kiro-cli` login does not. Since 0.17, Kiro Crew runs only its own copy of the Kiro engine (KAS) on its own sign-in, and you do not need `kiro-cli` installed. A new chat also runs Kiro Crew's own `kirocrew` agent with its own prompt, and skills follow a different root than the kiro-cli default.

## What carries over

| Thing | Picked up? | Where it lives | Note |
|---|---|---|---|
| Login | **No** | Kiro Crew's own sign-in | `kiro-cli login` is not read. Sign in under **Settings > Kiro account** or with `kirocrew kas login`. |
| Global steering | Yes | `~/.kiro/steering/**/*.md` | Loaded for every session, as in the terminal. |
| Project steering | Yes, with a project | `<project>/.kiro/steering/**/*.md` | Needs a project bound to the chat. |
| Custom agents (JSON) | Yes | `~/.kiro/agents/*.json`, `<project>/.kiro/agents/*.json` | Switch with the agent chip or `/agent <name>`. |
| Custom agents (Markdown) | Yes | the same folders, `*.md` | The dashboard cannot edit them; change the file yourself. |
| MCP servers (global) | Yes | `~/.kiro/settings/mcp.json` | Merged into the `kirocrew` agent; file never modified. |
| MCP servers (agent) | Yes | a spec's `mcpServers` | A custom agent keeps its own. |
| Your skills | **No, not by default** | `~/.kiro/skills/` | The default agent reads `~/.kiro/crew/skills/`. Add your path in Settings. |
| Hooks | Partly | the Hooks tab, or `agent.kiro_hooks` in config | Kiro CLI's five events run; the IDE's extra triggers are stored, not fired. |
| Prompts | Yes | `~/.kiro/prompts`, `<project>/.kiro/prompts` | Mention with `@<name>` in the composer. |

The sections below explain each row, followed by steps to move your setup and the problems you may run into.

## Steering

You do not have to move anything. The engine loads both steering roots itself: the global `~/.kiro/steering/**/*.md` for every session, and `<project>/.kiro/steering/**/*.md` because the session subprocess runs with the chat slot's project directory as its working directory. A workspace steering file therefore needs a project bound to the chat. Set it with the project button in the message box, or start the chat in a sidebar folder that has a linked project. With no project, the Steering files tab offers only the global root and a workspace document is refused with `steering_workspace_unavailable`.

Inclusion modes belong to Kiro's own steering format. `inclusion` is one of `always`, `fileMatch`, `manual`, `auto` (absent or misspelled reads as `always`), and `fileMatchPattern` is a glob that only means anything beside `inclusion: fileMatch`. Kiro Crew reports and edits the declaration but does not decide delivery from it. The harness decides what a mode does, which differs from the Kiro IDE and has changed between releases. `manual` is the one mode that gave the same result in every measurement: there is no way to pull a `manual` document into a turn over ACP. You can rely on a steering file reaching a session when it declares `always` (or declares nothing) and lives in a root that session loads.

The Claude Code backend does not read an agent spec's `resources` array, so there the gateway loads the global root explicitly (`_load_steering_resources` in `src/kiro_crew/context_assembly/agent_spec.py` globs `file://.kiro/steering/**/*.md` against `$HOME`). It loads only the global root, not the workspace one.

Steering sits ahead of memory in context assembly: steering resources are injected before thread history, before memory, before lessons, and an earlier layer outranks a later one. Where a steering file and a stored memory disagree, the steering file is the one the agent follows.

## Custom agents

Your agents in `~/.kiro/agents/*.json` and a project's `.kiro/agents/*.json` are listed and runnable. Switch a chat to one with the agent chip under the message box or `/agent <name>`; a project agent needs the chat to have that project as its folder. If no agent has that name, Kiro Crew refuses the switch and does not silently run the default.

### Running on your own agent instead of `kirocrew`

A new chat runs Kiro Crew's own `kirocrew` agent, not kiro-cli's `kiro_default`. That is the main reason the same request can get a different answer than it would in `kiro-cli chat`: `kirocrew` has a different system prompt, and Kiro Crew adds context to every turn (memory, learned corrections, the skill catalog, dashboard reply rules). To work on a CLI-style agent instead:

- **Your own agent, per chat.** Pick it with the agent chip or `/agent <name>`. JSON and Markdown agents both run.
- **kiro-cli's built-in `kiro_default`.** It does not run in a Kiro Crew chat, and neither do `kiro_planner` and `kiro_guide`: the chat refuses to start and names the agent to pick instead. If you need one of them and have `kiro-cli` installed, run `kiro-cli --agent <name>` in a chat's **Terminal** tab.
- **Default for all new chats.** Open **Customize > Custom agents** and set it in **New sessions use**. This writes `agent.default_agent`.

You can also pin an agent per cron job (at creation time) and per crew member.

Even on your own agent, Kiro Crew still adds memory, learned corrections and the dashboard reply rules. A custom agent in `~/.kiro/agents/` can set `"includeCrewContext": false` to drop Kiro Crew's block of dashboard rules and its dashboard-tool reminders, though some reply-format guidance is still added to each turn.

### What Kiro Crew adds to or overrides in the prompt

Kiro Crew's own managed default spec (`~/.kiro/agents/kirocrew.json`) does **not** point `prompt` at a file. It carries a short native-prompt stub, and Kiro Crew injects the resolved operating contract itself on session start, so the persona reaches every backend exactly once. A custom or forked agent that sets its own `prompt` keeps it, because only the managed default uses the stub. Your own agent's prompt is loaded and appended as the `[AGENT SYSTEM PROMPT]` block, on every harness, with no backend condition.

The agent spec has many fields, and most of them behave differently per harness. If you are porting a spec that relies on per-tool restrictions, hooks, or `resources`, read [agent-spec-fields.md](https://github.com/kirodotdev/KiroCrew/blob/main/src/kiro_crew/docs/agent-spec-fields.md) in the repo. Its per-field table is the authority. On harnesses other than KAS the fields degrade in predictable ways that are not obvious. For example, a `@server/tool` ref mounts one tool on KAS and the whole server on Claude Code or Codex.

### Markdown vs JSON agents

A markdown agent (YAML frontmatter plus a prompt body) is a form KAS and Kiro IDE both read. It is listed in pickers and runs like a JSON agent. The dashboard cannot edit it, so change the file yourself.

`<name>.json` and `<name>.md` side by side count as the same agent. In Kiro Crew the JSON wins and the markdown is not read (the gateway log warns which file is shadowed); kiro-cli v3's own loader resolves the pair the other way. Keep one file per name to get the same agent everywhere.

## Skills

Skills are the part most likely to surprise you, because the default `kirocrew` agent reads them from `~/.kiro/crew/skills/`, **not** `~/.kiro/skills/`. Your terminal skills in `~/.kiro/skills/` are not read by the default agent until you tell Kiro Crew where they are.

Skill sources and precedence, highest first:

1. `~/.kiro/crew/skills/`: Kiro Crew's global skills.
2. `skills.extra_paths`: read-only extra directories; a global skill wins on a duplicate name.
3. `<active-project>/.kiro/skills/`: loaded last, only when project skills are enabled and you have granted that exact project directory trust.

To use your existing `~/.kiro/skills` with the default agent, add it under **Settings > Skills > Extra skill paths** (one path per line), or from a terminal:

```bash
kirocrew config set skills.extra_paths '["/home/me/.kiro/skills"]'
```

A custom agent does not inherit `~/.kiro/skills` either. Map the skills it needs in its **Skills** section under **Customize > Custom agents**.

A skill is any directory holding a `SKILL.md`. In its frontmatter, `always: true` injects the whole body every session, `triggers` is a comma-separated phrase list, and `repo_scope` restricts a skill to a project tree. `SKILL.md` must be UTF-8; a UTF-16 file (PowerShell's default redirect) is skipped with a log warning.

## MCP servers

Kiro Crew never writes to your provider's global config. `~/.kiro/settings/mcp.json` belongs to you: Kiro Crew reads it and merges it into the per-agent file it fully owns, `~/.kiro/agents/kirocrew.json`, at render time. That keeps Kiro Crew-scoped tools out of every interactive kiro-cli and Kiro IDE session you run outside Kiro Crew.

Three config files are in play:

| File | Owner | Read by |
|---|---|---|
| `~/.kiro/agents/kirocrew.json` | Kiro Crew gateway | the engine, as the `kirocrew` agent |
| `~/.kiro/settings/mcp.json` | You | merged into Kiro Crew's agent file; your own agents only when they opt in (below) |
| `~/.kiro/crew/mcp.json` | You, via the dashboard MCP panel | Kiro Crew gateway only |

Kiro Crew's own managed servers (`kirocrew-core`, `kirocrew-cron`, and the others) sit **beside** yours in the generated agent file. They are refreshed on every rebuild, their `command`/`args` rewritten from the live `kirocrew` binary. A custom agent keeps its own `mcpServers`; on KAS it also loads `~/.kiro/settings/mcp.json` and the project's `.kiro/settings/mcp.json` only when it sets `"includeMcpJson": true`. An agent file you already had when this rule reached KAS, and that does not set the key, keeps loading them.

Two details about the global file:

- **`includeMcpJson` is pinned `false` on every agent Kiro Crew manages.** The gateway already merged the global file into the agent file, so the agent file holds both. With `true`, the engine would load the global file a second time and a stale path there could shadow the fresh one the gateway resolved. A crew's fork of a custom template gets the same pin, so a server a fork reached only through the global `mcp.json` is not loaded for it. List it in the fork's own `mcpServers` instead.
- **If `kirocrew-core` / `kirocrew-cron` show up in your provider global, that is leftover state from an older install.** Clean it from the dashboard MCP panel or run `kirocrew setup`.

Reference tokens as `${ENV_VAR}` in a server entry, never a literal value. On the KAS wire, `headers` are withheld from every entry and `env` is filtered per key, because those routinely hold credentials.

Manage all of this from **Customize > MCP Servers**. Changes there do not restart sessions by default; scope changes take effect at the next session spawn, or use Apply & Restart to drain the warm pool.

## Hooks

Chat lifecycle hooks live on the **Hooks** tab (`~/.kiro/crew/hooks.json`) and fire on six events: `AgentSpawn`, `UserPromptSubmit`, `PreToolUse`, `PostToolUse`, `Stop` and `SessionLaneChanged`. `PreToolUse` is the only event whose exit code decides anything, and only where the gateway is the one approving the call: exit 0 allows, exit 2 denies (stderr goes to the model), anything else resolves to deny. Where the harness has already approved the call, the hook is informational.

If you have hooks from kiro-cli that should survive `kirocrew update`, put them in `agent.kiro_hooks` in `~/.kiro/crew/config.json`:

```json
{"agent": {"kiro_hooks": {"preToolUse": [{"matcher": "*", "command": "/path/to/hook.sh"}]}}}
```

This field also accepts the array of hook documents a kiro-agent profile uses, so a spec written for either tool loads. Fifteen triggers are accepted in any spelling, but only the five Kiro CLI events are installed (`PreToolUse`, `PostToolUse`, `UserPromptSubmit`, `SessionStart` as `agentSpawn`, `Stop`). A hook on the other ten triggers (the file and task triggers the Kiro IDE uses, plus `SessionEnd`, `Manual`, `PreCompact`, `PostCompact` and `SubagentStop`) stays in your config and is not installed. An `action` of type `agent` does not run either.

On KAS, Kiro Crew runs these hooks and keeps kiro-cli's exit codes: a `preToolUse` hook that exits 2 blocks the call, and any other failure only logs a warning. That is looser than the Hooks tab, where a crashed `PreToolUse` hook denies.

A hook does not inherit the gateway's environment. It gets an allowlisted slice (`PATH`, home, temp, locale, TLS trust, `KIROCREW_HOME`), so a command that works in your terminal can fail as a hook when something like `VIRTUAL_ENV`, `PYTHONPATH` or `AWS_PROFILE` is not forwarded. Set what you need inside the command, or use absolute paths.

## Settings and config

Everything Kiro Crew remembers lives in `~/.kiro/crew/config.json`, created on the first `kirocrew gateway` run. Most keys are editable from the Settings pages; the full set is in the config schema, rendered under **Developer > Config**.

```bash
kirocrew config get agent.acp_backend     # which harness
kirocrew config get skills.extra_paths     # where your skills come from
kirocrew config defaults                   # values holding a superseded default
```

Your terminal `kiro-cli` config is separate. Kiro Crew's config is about the gateway: the harness, memory, schedules, channels, sandbox. If you want another harness, such as `claude` or `codex`, set `agent.acp_backend` early (`kas` is the default).

## Kiro IDE specifics

Two parts of a project's `.kiro/` folder are shared with the IDE: project steering (`<project>/.kiro/steering`) and project agents (`<project>/.kiro/agents`) are the same files the IDE uses. A Markdown agent written for the IDE loads on KAS here. An agent that exists only in the project brings no MCP servers of its own, though: Kiro Crew leaves them out, because a cloned repo is untrusted. The repo does not document anything else IDE-specific (specs, for instance), so treat other IDE features as outside what Kiro Crew reuses.

## Steps: move into Kiro Crew in 15 minutes

Each step moves or checks one piece, so you know Kiro Crew sees it before you depend on it.

### 1. Confirm the harness and the sign-in

```bash
kirocrew config get agent.acp_backend
kirocrew kas whoami
```

Empty or `kas` is the default (KAS). A `kiro` saved by an older release runs on KAS too, so you can leave it. If `whoami` says you are not signed in, run `kirocrew kas login`.

### 2. Confirm a steering file loaded

Start a chat with your project as its folder and ask it something your steering answers:

```prompt
What are the steering rules you're currently following for this project?
```

If a project rule is missing, the chat has no project bound. Set it with the project button in the message box.

### 3. Point the default agent at your skills

The default agent reads `~/.kiro/crew/skills/`, not `~/.kiro/skills/`. Add your path:

```bash
kirocrew config set skills.extra_paths '["/home/me/.kiro/skills"]'
```

Then confirm a specific skill is in scope:

```prompt
Search your skills for "<name of one of my skills>" and tell me where it loaded from.
```

### 4. Confirm your MCP servers merged

Open **Customize > MCP Servers** and check the **Servers** list: the servers from your `~/.kiro/settings/mcp.json` should be listed beside Kiro Crew's own. A red "0 tools" row on a server that works in your terminal is usually a probe limitation on a host with no OS sandbox, not a broken server. The error text says so.

### 5. Run your own agent

Switch one chat to a custom agent and confirm the switch:

```prompt
/agent my-reviewer
```

An unknown name is refused, so a switch without an error means the spec loaded.

### 6. Carry over the hooks that matter

Move any `kiro-cli` hooks you want to keep into `agent.kiro_hooks` (config) or the Hooks tab, remembering that only five triggers run there and that a hook runs with a stripped environment. Test each one from the Hooks tab before you rely on it.

## Gotchas

- **Your skills do not load until you add the path.** The default agent reads `~/.kiro/crew/skills/`, so it does not see `~/.kiro/skills/` until you add it under Extra skill paths. This is the most common reason a setup looks incomplete.
- **Your kiro-cli login does not count.** Kiro Crew keeps its own sign-in, so after an update to 0.17 you may have to sign in once more.
- **Two agent files with one name are one agent.** A `.json` beside a `.md` of the same name shadows the markdown entirely.
- **A forked agent loses a server it only had through the global `mcp.json`.** Forks pin `includeMcpJson: false` on every refresh, so list the server in the fork's own `mcpServers`.
- **Project steering needs a project bound to the chat.** Without one, the chat works in Kiro Crew's own workspace and your workspace steering never loads.
- **A hook's environment is not your shell's.** `VIRTUAL_ENV`, `PYTHONPATH`, `JAVA_HOME`, `AWS_PROFILE` and the like are not forwarded; set them inside the command.
- **The default chat runs `kirocrew`, not `kiro_default`.** It has a different prompt, plus injected memory and rules. If you want an agent closer to the one in your terminal, switch the chat to your own agent.
- **Steering outranks memory.** A steering rule wins over a stored memory where they conflict, so do not teach a lesson that only duplicates a steering file.
