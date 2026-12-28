---
title: "Ask Kiro Crew on a Mac"
description: Open a small panel over any Mac app, type or say what you want done there, and stop or pause the work at any time.
category: Previews
difficulty: beginner
time: 10 min
surfaces: [dashboard]
tags: [ask-kiro-crew, macos, computer-use, voice, preview]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew 0.17.0 or later, as the Mac desktop app
  - Computer Use turned on
---

Computer Use lets the agent work in your desktop apps, but you start it from a chat. That means switching to the dashboard to describe the app you were just looking at.

Ask Kiro Crew, a preview in 0.17.0, opens a small panel over the app in front. You type or say what you want, and the agent does it in that app. It may change between releases.

## Turn it on

It works only in the Kiro Crew desktop app on a Mac, and only when that app runs its own gateway.

1. In the desktop app, open **Settings > Developer > Feature Previews** and turn on **Ask Kiro Crew**. The switch needs no restart.
2. Open **Settings > Computer Use** and find the **Ask Kiro Crew** card.
3. Turn on **Let Kiro Crew click and type in your apps**. This is the Computer Use switch.
4. Next to **Shortcut**, press **Turn on**, or record your own keys first.
5. Under **Permissions**, press **Allow** for Accessibility and Screen Recording, and turn on each switch in System Settings. After Screen Recording, choose **Restart Kiro Crew**, because macOS applies it only to a freshly started app.
6. If you want to talk instead of type, allow the microphone on the same card.

## Ask for something

1. Bring the app you want to work in to the front.
2. Press your shortcut, or choose **Ask Kiro Crew** from the menu bar icon.
3. Type the request and send it.

The panel folds into a small capsule under the menu bar that shows the current step. Click it to see all steps or to type more guidance while the agent works. A permission or a question opens the panel by itself, and you answer it there.

For hands-free use, turn on **Streaming** under Settings > Voice. The panel then keeps listening between requests. Start with the name, as in "Kiro, open my mail". Listening ends after 5 minutes without speech meant for it.

## Stop and pause

- **Pause** and **Stop** take effect on the agent's next action. Stop also ends its turn.
- Your shortcut and the menu bar's **Stop** stop a run too.
- Clicking or typing in the app the agent uses pauses the run until you resume it.

Once a request has ended, the agent changes nothing more on the Mac until you ask again from the panel.

## What it sees and keeps

By default the agent reads the app's on-screen text through the accessibility layer, and no screenshot is taken. **Screenshots from Ask Kiro Crew requests** on the same card turns them on. It is off by default, and only you can change it. While it is off, the panel sends no screenshots even if **Attach screenshots** is on for Computer Use.

All requests go into one desktop chat, which you find in the dashboard and in History. You can read it and follow up there, but a message typed on the chat page cannot drive the Mac.

## Verify

1. The menu bar icon has an **Ask Kiro Crew** entry.
2. Open Notes, press your shortcut and ask for a new note with one line of text.
3. Each finished step has a check. A step that was denied, refused or failed has a cross.
4. The request is in the desktop chat in History.

## Limits and what can go wrong

- **The switch cannot be turned on.** You are in a browser, on another system, or not in the desktop app. Windows and Linux do not offer the panel.
- **"Turn on Computer Use in Settings".** Computer Use is off. Turn it on from the card.
- **A permission still reads as missing.** Quit the app and open it again.
- **The microphone takes one request at a time.** **Streaming** or Computer Use is off.
- **Only you.** Shared Crew teammates, apps and the agent's own tools cannot use the panel.

For Computer Use from a normal chat, see [Let it use your desktop](../recipes/let-it-use-your-desktop.md).
