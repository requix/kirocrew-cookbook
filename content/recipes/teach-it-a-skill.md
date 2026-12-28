---
title: Teach it a skill
description: Write a project-local skill once, so the agent follows your method every time.
category: Skills
difficulty: beginner
time: 20 min
surfaces: [dashboard, cli]
tags: [skills, steering]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew running (see Your first hour)
  - A project folder the session works in
---

**Problem.** You explain the same procedure in every chat: "Review PRs this way", or "Write in my voice, not AI voice". A lesson holds one line, and this is a whole method, so it needs a **skill**.

A skill is a markdown file with steps. You write the method once, and Kiro Crew reads the file and follows it when a task matches.

## Skill vs lesson vs steering

There are three ways to teach the agent, and what you have decides which one to use. This recipe covers the skill.

| You have | Use | Lives in |
|---|---|---|
| A one-line rule ("always use SSH") | A **lesson** | memory |
| A whole procedure ("how I review a PR") | A **skill** | `.kiro/skills/<name>/SKILL.md` |
| Facts about this project ("our stack, our conventions") | **Steering** | `.kiro/steering/*.md` |

## Project-local vs global

A skill can live in two places:

- **This project only:** `<project>/.kiro/skills/<name>/SKILL.md`. It loads only when this project is open, and only after you trust that project in the dashboard.
- **Every project:** `~/.kiro/crew/skills/<name>/SKILL.md`. It loads everywhere.

If both places have a skill with the same name, the global one wins. Start project-local, and move a skill to global only when you reuse it across repos.

## Steps

### 1. Make the folder and file

A skill is a folder with one required file, `SKILL.md`:

```tree
<project>/.kiro/skills/pr-review/
  SKILL.md
```

### 2. Write the SKILL.md

The top block (the frontmatter) decides how the skill is shown and when it loads. `name` is the name shown for it (without it, the folder path is used). `description` says when to use it.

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

This is already a working skill. The steps are plain markdown.

### 3. Let it load

A skill loads automatically when a request matches its `description`. You can also call it by name in the composer with `$`, so `pr-review` becomes `$pr-review`.

```prompt
$pr-review focus on the auth changes
```

The rest of your message is sent as usual, with the skill attached.

### 4. Keep big docs separate

Keep `SKILL.md` short and put long reference material beside it in a `references/` folder. Kiro Crew loads those files only when the steps point to them, which keeps the skill fast to read.

```text
pr-review/
├── SKILL.md
└── references/
    └── security-checklist.md
```

## Verify

- Open the project. Ask for the task the skill covers ("review this PR").
- It should follow your steps without you pasting them.
- Type `$` and your skill name. It should show as a skill you can pick.

## Gotchas

- **Keep `name` and the folder name the same.** Use lowercase letters, numbers and hyphens. The folder is the skill's key, so a matching `name` avoids confusion.
- **The `description` is the trigger.** With a vague description the skill does not load on its own. Write down *when to use this*, not *what it is*.
- **To rename a skill, rename the folder.** The skill's key follows the folder. Change the folder and the frontmatter `name` together so they still match.
- **Discovery is at session start.** Add a skill, then start a new chat session so it gets picked up.
- **Do not force everything into skills.** One line is a lesson, and "what our project is" belongs in steering. A skill holds a method.

## A real one

This cookbook was written with a skill called `authentic-voice`. It holds the rules for one writing voice (plain, honest, no AI filler), so every page sounds the same and nobody has to explain the voice again in each chat. It started in the project's `.kiro/skills/` and later moved to the global skills folder, so other projects can use it too.

## What you learned

A skill is a markdown procedure Kiro Crew follows when the task matches. Start project-local, keep the body short and move long docs to `references/`. If the skill does not load on its own, look at the `description` first, because it has to say when to use the skill.
