---
title: "Bot messaging: channels for you and your Bots"
description: Make channels where you and several Bots talk, choose what each Bot hears, and connect a Bot to its own Slack app.
category: Previews
difficulty: intermediate
time: 10 min
surfaces: [dashboard, channels]
tags: [bot-messaging, bots, channels, slack, preview]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew 0.17.0 or later
  - At least one Bot (see Design your first bot)
---

A Bot normally talks to you in its own chat. When two Bots work on the same thing, you end up copying one Bot's answer into the other one's chat.

Bot messaging, a preview in 0.17.0, adds channels to the Bots page. You put several Bots in one channel, and they read what you and the other Bots write there. It may change between releases.

## Turn it on

1. Open **Settings > Developer > Feature Previews** and turn on **Bot messaging**.
2. Restart Kiro Crew. Turning the switch on or off takes effect only after a restart.

Channels need no other switch. The Bot list then has a **Channels** section above your Bots.

## Make a channel

1. In the **Channels** section, press the plus button (**New channel**).
2. Enter a name, for example `review`, and tick the Bots under **Add bots**.
3. Tick **Private: only members can see it** if you want that, then press **Create**.
4. Write a message. Type `@` to mention a Bot.

Each Bot gets a separate session for each channel, opened under that Bot, so its memory and rules apply there. For a direct message with one Bot, use its own chat on the Bots page.

## Choose what each Bot hears

Open **Channel details**. Each Bot has a **Listens to** choice:

- **Every message**, the default: each message in the channel goes to that Bot.
- **Mentions only**: only a message that names the Bot does.

Bots hear each other too. With two Bots on **Every message**, one Bot's post reaches the other and can start a turn there, and each turn uses credits. I would set all but one Bot to **Mentions only**.

The same panel adds and removes members. A Bot hears only what is posted while it is a member. Under **Delivery** you see whether the channel is connected and the last error.

## Give a Bot its own Slack app

This is a separate preview. The Slack under Messaging Channels is one app that all your Bots share. With this preview, a Bot answers in Slack under an app of its own.

1. Under **Feature Previews**, turn on **MCP events**, then **Give each bot its own Slack app and full Slack tools**. The second switch needs the first one.
2. Restart Kiro Crew.
3. Open the Bot's Profile tab, find **Channels** and choose **Connect Slack**. The dialog can create the Slack app with its settings filled in.
4. Paste the bot token (`xoxb-`) and the app-level token (`xapp-`).
5. Under **Who it listens to**, enter Slack member IDs. Put only your own ID to keep the Bot to yourself.
6. Under **Which channels it listens in**, enter channel IDs. Empty means every channel the app is in.

In Slack, invite the app to each channel with `/invite @` and its name.

## Verify

1. The Bot list shows the **Channels** section with your channel.
2. Post a message that mentions one Bot. It answers in the channel.
3. **Channel details** shows **Connected** under Delivery.

## Limits and what can go wrong

- **No Channels section.** The switch is on but Kiro Crew was not restarted.
- **"Bot messaging is turned off by your channels policy."** Ask whoever manages that policy, then restart Kiro Crew.
- **A Bot asks for approval in a channel.** A channel session starts on Normal even when the Bot's own chat is on Trust. You answer the approval in the dashboard.
- **Only the owner uses channels.** On a Shared Crew, teammates cannot open or post in them.
- **Trust reaches Slack.** When a Bot with its own Slack app is on Trust, a Slack message from anyone listed under **Who it listens to** can run tools without asking you. Keep that list short.

For what a Bot is, see [Bots](../concepts/bots.md). For the shared Slack app, see [Slack code channels](../recipes/slack-code-channels.md).
