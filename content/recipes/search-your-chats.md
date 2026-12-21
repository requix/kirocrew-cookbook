---
title: Search your chats
description: Find the exact words from an earlier chat, across all chats or inside one, without scrolling back.
category: Recipes
difficulty: beginner
time: 5 min
surfaces: [dashboard]
tags: [search, history, find]
updated: 2026-12-21
featured: false
prerequisites:
  - Kiro Crew 0.14.0 or later
---

**Problem.** You said something last week. You need the exact words. Scrolling back is slow and you might miss it. Kiro Crew 0.14.0 has two searches for this: one across all your chats and one inside the chat you have open. This recipe shows both, and how to turn on a third mode that finds a chat from a description.

```widget search-modes
```

## Steps

### 1. Search all chats

Press Cmd+Shift+F (Ctrl+Shift+F on Windows and Linux). You can also open the sidebar's **Sort and filter sessions** menu and pick **Search all chats**.

Type a word or phrase. Every message that matches is listed, grouped by chat, so you see which chat it came from before you read the line.

### 2. Jump to the message

Click a result. The chat opens at that message, so you read it in context and do not have to hunt for it.

### 3. Search this chat

Inside a chat, press Cmd+F (Ctrl+F). This opens **Search this chat**. It searches the whole history of that chat, not only what is on screen.

Before you type anything, it works as a browser. You can browse by:

- **Date**
- **Images**, **Files**, **Links**, **Videos**, **PDFs**, **HTML** and **Widgets**
- **Pinned**

Use this when you do not remember the words but you remember the kind of thing. A link you pasted, or a file the agent made.

### 4. Find a chat by describing it (optional)

Search matches words by default. If you remember what the chat was about but not how it was worded, turn on semantic search. The setting is `session.semantic_search`, and it is off by default.

```bash
kirocrew config set session.semantic_search true
```

With it on, a search can also return a chat that matches your description, labelled as a meaning match with the passage that matched. Matches by words still show. Kiro Crew embeds a chat in the background with the local embedding model once it has been quiet for two minutes, so new chats take a little while to become searchable by meaning. Incognito and temporary sessions are never indexed. If `memory.embedding_provider` is `ollama_http`, search stays text only.

### 5. Verify it worked

1. Press Cmd+Shift+F (Ctrl+Shift+F) and search for a phrase you know you used.
2. Check that the result sits under the right chat, then click it and confirm the chat opens at that message.
3. Open a chat, press Cmd+F (Ctrl+F), and check that the empty search shows the **Date** and **Links** browse options.

## What can go wrong

**Problem:** A search by description finds nothing.

**Fix:** Check that `session.semantic_search` is on. Recent chats need a few minutes before they are indexed, and the chat must not be incognito or temporary.

**Problem:** You searched for exact words and got no result.

**Fix:** Try one distinctive word instead of the whole sentence, or turn on semantic search.

**Problem:** Cmd+F opens the browser's find bar instead.

**Fix:** Click inside the chat first so the dashboard has focus, then press the shortcut again.
