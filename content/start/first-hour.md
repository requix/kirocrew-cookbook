---
title: Your first hour
description: Install Kiro Crew, open the dashboard and get one real task done.
category: Getting started
difficulty: beginner
time: 60 min
surfaces: [dashboard, cli]
tags: [install, dashboard, doctor]
updated: 2026-12-28
featured: true
prerequisites:
  - Linux or macOS (Windows has its own install guide)
  - A Kiro account you can sign in with
---

**Problem.** You have not installed Kiro Crew yet, or you have and the dashboard shows more panels than you can place. You want to get one real task done. The steps below go from the install to a first answer about your own project.

## Steps

### 1. Install Kiro Crew

One command fetches a signed, verified build. You need no clone and no npm, and it brings its own Python 3.12. You do not need `kiro-cli` either: since 0.17, Kiro Crew runs only its own engine.

```bash
curl -fsSL https://download.crew.kiro.dev/cli.sh | sh
```

This puts `kirocrew` on your `PATH`. Then run the first-time setup once. It installs the agent config and asks for your workspace folder, timezone and dashboard URL:

```bash
kirocrew setup
```

For every install option, Windows, and what the installer writes where, see [Install Kiro Crew step by step](install.md).

### 2. Start the gateway

```bash
kirocrew gateway
```

The gateway is the one process that runs everything, so leave it running.

### 3. Open the dashboard and sign in

In your browser:

```text
http://localhost:5476
```

If you are not signed in, the first run shows a **Set up Kiro** page that walks you through it. An older `kiro-cli login` does not count, because Kiro Crew keeps its own sign-in. You can also sign in from a second terminal and approve the code on any device:

```bash
kirocrew kas login
```

To switch account or use an API key later, open **Settings > Kiro account**.

### 4. Send one real task

A "hello" does not show whether it can work with your files, so give it a small task from your own work. For example:

```prompt
Read package.json in this project and list every dependency that is a major version behind.
```

Watch it read the file and answer. Other tasks work the same way: you ask, it uses tools, and then it answers.

### 5. Point it at your project

A dashboard session works in one directory. To aim it at your repo, tell it in chat:

```prompt
Work in /home/me/projects/my-app from now on.
```

Now its file search, edits and commands default to that repo.

## Verify

You are set up when all three are true:

- `kirocrew doctor` shows no problems.
- The dashboard loads at `localhost:5476`.
- Your first task came back with a real answer, not an error.

```bash
kirocrew doctor
```

`doctor` walks through your setup section by section: the engine and your Kiro sign-in, config, MCP servers, memory and connectivity. Run it first when something does not start.

## Gotchas

- **"Not signed in to Kiro" in a chat.** Sign in under **Settings > Kiro account** or with `kirocrew kas login`, then send the message again.
- **Dashboard won't load.** The gateway is not running. Start `kirocrew gateway` and keep that terminal open.
- **It answers but can't see your files.** It is working in the wrong directory. Tell it which folder to work in (step 5).
- **Port 5476 is taken.** Something else already listens there, often a second gateway. Start with `kirocrew gateway --port auto` to take a free port, or set `KIROCREW_PORT`.

## What you learned

You installed Kiro Crew, started the gateway, opened the dashboard and signed in. Then you ran a first task and pointed the chat at a project. The rest of the cookbook builds on this setup.
