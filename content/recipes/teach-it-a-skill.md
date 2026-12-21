---
title: Teach it a skill
description: Write a project-local skill once, so the agent follows your method every time.
category: Skills
difficulty: beginner
time: 20 min
surfaces: [dashboard, cli]
tags: [skills, steering]
updated: 2026-12-21
featured: false
prerequisites:
  - Kiro Crew running (see Your first hour)
  - A project folder the session works in
---

**Problem.** You keep explaining the same procedure every chat. "Review PRs this way." "Write in my voice, not AI voice." A lesson is one line; this is a whole method. That is what a **skill** is for.

A skill is a markdown file with steps. Kiro Crew reads it when the task matches. You write the method once; it follows it every time.

## Skill vs lesson vs steering

Three ways to teach it. Pick the right one.

| You have | Use | Lives in |
|---|---|---|
| A one-line rule ("always use SSH") | A **lesson** | memory |
| A whole procedure ("how I review a PR") | A **skill** | `.kiro/skills/<name>/SKILL.md` |
| Facts about this project ("our stack, our conventions") | **Steering** | `.kiro/steering/*.md` |

This recipe is the skill.

## Project-local vs global

A skill can live in two places:

- **This project only:** `<project>/.kiro/skills/<name>/SKILL.md` — loads only when this project is open, and only after you trust that project in the dashboard.
- **Every project:** `~/.kiro/crew/skills/<name>/SKILL.md` — loads everywhere.

On a name clash, the global one wins. Start project-local. Promote to global only when you reuse it across repos.

## Steps

### 1. Make the folder and file

A skill is a folder with one required file, `SKILL.md`:

```tree
<project>/.kiro/skills/pr-review/
  SKILL.md
```

### 2. Write the SKILL.md

The top block (the frontmatter) is what matters. `name` is the name shown for it (without it, the folder path is used). `description` is when to use it.

```markdown
---
name: pr-review
description: Review pull requests for code quality, security, and test coverage.
---

## Review checklist
1. Check for injection risks and exposed secrets.
2. Verify edge cases and failure modes.
3. Confirm new code has tests.
4. Flag unclear naming.
```

That is a working skill. Steps in plain markdown.

### 3. Let it load

A skill loads automatically when a request matches its `description`. You can also call it by name in the composer with `$` — `pr-review` becomes `$pr-review`.

```prompt
$pr-review focus on the auth changes
```

The rest of your message is sent as usual, with the skill attached.

### 4. Keep big docs separate

Short skill in `SKILL.md`. Long reference material goes beside it in a `references/` folder — Kiro Crew loads those only when the steps point to them. This keeps the skill fast to read.

```text
pr-review/
├── SKILL.md
└── references/
    └── security-checklist.md
```

## Verify

- Open the project. Ask for the task the skill covers ("review this PR").
- It should follow your steps without you pasting them.
- Type `$` and your skill name — it should show as a skill you can pick.

## Gotchas

- **Keep `name` and the folder name the same.** Lowercase, numbers, hyphens. The folder is the skill's key, so a matching `name` avoids confusion.
- **The `description` is the trigger.** Vague description, no auto-load. Write it as *when to use this*, not *what it is*.
- **Rename = rename the folder.** The skill's key follows the folder. Change the folder and the frontmatter `name` together so they still match.
- **Discovery is at session start.** Add a skill, then start a new chat session so it gets picked up.
- **A skill is a method, not a fact.** If it is one line, it is a lesson. If it is "what our project is", it is steering. Do not force everything into skills.

## A real one

This cookbook was written with a project-local skill called `authentic-voice`. It holds the rules for one writing voice — plain, honest, no AI filler — so every page sounds the same without re-explaining the voice each time. That is the pattern: a repeatable method, written once, in `.kiro/skills/`.

## What you learned

A skill is a markdown procedure Kiro Crew follows when the task matches. Start project-local. Keep the body short, push long docs to `references/`. Match the folder name and write a trigger-shaped description.
