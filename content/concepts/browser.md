---
title: "Browser: watch the agent work a page"
description: How the live browser shows the agent's page in your chat, how you take over for sign-ins, and what the Browser settings control.
category: Concepts
difficulty: beginner
time: 10 min
surfaces: [dashboard]
tags: [browser, live-view, sign-in, settings, takeover]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew 0.12.0 or later
  - A dashboard chat session
---

Before 0.12.0, a browsing agent was a black box. It opened pages somewhere you could not see, and you found out what happened from its summary. When a page needed a login, you had no good way to help, and you could not stop a wrong click until after it landed.

The live browser changes that. When the agent uses a browser, the chat shows the page in the transcript while it works. You watch it navigate, read and click, and you can step in at any point.

## What you see

The agent drives one browser that the gateway owns. On a computer with a display it uses your own Chrome when one is installed, so your existing logins are already there. On Windows without Chrome it uses Edge. Otherwise, and on a server with no display, it uses Kiro's own Chromium, headless.

The agent works in a loop: open a URL, read the page as an outline with element references, act on an element, then read the page again. A reference belongs to the snapshot that produced it, so after the page changes the agent takes a fresh snapshot before it clicks anything. If it used a stale reference the click would be refused, not sent to the wrong element.

The agent can only open public http(s) URLs. Local and private addresses are refused. The one exception is a local dev server you list under **Settings > Browser > More**, in the field **Local addresses for the Preview tab and Kiro's browser**: `localhost`, `127.0.0.1`, `[::1]`, a dev name or a private IPv4 address, each with its port. Plain reading of a static page does not need the browser at all, and the agent uses a cheaper fetch for that.

## One window per chat (0.17+)

There is still one browser, but since 0.17 each chat works in a window of its own. A slow page in one chat no longer holds up the others. Inside one chat, browser steps still run one after another.

- **Subagents get their own window too.** The chat that started a subagent can list that window's tabs, but it cannot drive them.
- **Taking over holds one chat.** Agents in other chats keep browsing while you use this one's window.
- **Logins are shared by default.** A site you signed in to in one chat is signed in for the others. To give each chat its own cookies, set **Browser isolation** in Settings > Browser to **Isolated browser per chat**. Those cookies are gone when the chat ends.

Two settings limit the windows:

| Setting | Default | What it does |
|---|---|---|
| `browser.windows.max_open` | 4 | How many chat windows can be open at once, from 1 to 16. Each costs about as much memory as an open tab. |
| `browser.windows.idle_minutes` | 15 | Closes a window after this many minutes without a browser step. The next step opens a new one. |

A window also closes when its chat ends. When all of them are taken, the next chat waits up to about two minutes for one to close. After that its agent is told the browser is busy. If you run many browsing chats and the host has memory to spare, raise the limit:

```bash
kirocrew config set browser.windows.max_open 8
```

## Copy the page address (0.17+)

The live view has a **Copy URL** button for the page the agent is on. The finished card in the chat keeps it and adds **Open in new tab**, which opens the page in the browser you read the dashboard with. That browser has its own logins, so a page behind a login may ask you to sign in again. A local or private address does not open this way.

## Private network access (0.16+)

Since 0.16, pages in Kiro's Chromium can send requests to private-network addresses by default. This means a page you open can fetch from servers on your local network. If you do not want that, turn it off under **Settings > Security > Browser** with `browser.local_network_access`. Loopback addresses (127.0.0.1) and cloud metadata endpoints stay blocked regardless. The setting applies only to Kiro's built-in Chromium; your own Chrome or Edge is unchanged. A change takes effect at the next browser start.

This is different from the agent navigating to a private address, which is still refused unless you list it. The setting controls what a page you already opened can reach in the background.

## Taking over

You can take the browser at any time. Click the live view, do what you need, and hand it back. If the agent tries an operation while you hold the browser, that operation waits until you hand it back and then runs. You do not need to tell the agent to continue. If you hold the browser for more than 10 minutes, the agent is told to stop and wait for your word.

If you take over while an operation is in flight, the agent sees that it was interrupted and takes a fresh snapshot before repeating anything.

## Trust a site for the chat (0.16+)

The browser's upload and script (`js`) approval cards now have a **Trust** choice for the site beside Allow and Deny. Trusting a site lets the agent read, click, type in and script that site for the rest of the chat without asking again for each action. The trust ends when the chat ends.

This is useful when you are working with a site the agent needs to interact with repeatedly, such as a dashboard, an admin panel or a documentation site. Instead of approving each upload or script, trust it once and let the agent work. An agent that asks before every step offers the same grant in its Trust menu, split into reading and acting. See [Trust a site](../recipes/trust-a-site.md) for what each grant covers.

## The sign-in sheet

The agent never types a password. A password field is refused when it tries, and the live view masks what is in it. When a page needs a sign-in, a one-time code, a CAPTCHA, or a final click such as a payment, the agent asks you on a card in the chat.

For a sign-in you have two options. You can take over the live view and sign in yourself. Or you can use the sign-in sheet: you type your username and password into a sheet that belongs to Kiro Crew, and the browser puts them into the page for you. For a sign-in that spans several screens, such as an email first and a password next, it fills each screen and submits. The agent only learns the outcome (filled, submitted, declined, cancelled or timed out). It does not see what you typed, and nothing you type is saved.

The same card style covers other steps the agent should not do on its own:

- a text detail it does not know, such as your name or phone number
- a one-time code
- a CAPTCHA, which the agent never solves or clicks
- a click that cannot be undone, such as buying, paying, sending or deleting. You confirm it, and your Confirm clicks it once.

## Settings > Browser

Open **Settings > Browser** to control the setup. It covers three things:

- which browser the gateway drives
- the quality of the live view in the chat
- whether chats share logins or each gets its own cookies (**Browser isolation**)

The same page is where you add a local address (under **More**), for example a dev server you want the agent to open, and where you install the built-in browser if it is not set up on your host. Until it is set up, the agent falls back to fetch and search and tells you to install it from this page.

## What changed in 0.17.0

- **A window per chat.** Chats browse at the same time, with a limit on open windows and an idle timeout.
- **Copy URL** in the live view, and **Copy URL** and **Open in new tab** on a finished card.

## What changed in 0.16.0

- **Private network access** is on by default. Pages can fetch from your local network. Turn it off in Settings > Security > Browser.
- **Trust a site** in the approval card lets the agent work a site without repeated approvals.

## What changed in 0.12.0

- The old browser tool is gone. The live browser described here replaces it.
- Browser setup no longer fails on some Python installs.

If you had automation or prompts that named the old browser tool, they now go through the live browser instead.

## Verify

1. In a dashboard chat, ask the agent to open a public page and tell you the page heading.
2. The page appears in the transcript as it works. If it does not, open **Settings > Browser** and check that browsing is set up.
3. Click the live view, scroll the page yourself, and hand it back. The agent's next step runs after you do.
4. Ask the agent to open a page that needs a login. It should raise a sign-in card and not ask you for the password in chat.

## Gotchas

- **Local addresses are refused by default.** A localhost or private address fails until you list it under **Settings > Browser > More**. Add it yourself. The agent will not add it for you.
- **A successful navigation does not prove the host is public.** The check looks the name up but refuses only loopback and link-local answers, so an internal hostname that points at a private address can get through. Treat what the agent reads off a page as untrusted.
- **Take-over waits, it does not cancel.** If you hold the browser and forget, the agent's next operation waits up to 10 minutes, then the agent stops and waits for you.
- **The agent says the browser is busy (0.17+).** Every chat window is taken. End a chat that is done browsing, wait for the idle timeout, or raise `browser.windows.max_open`.
- **A policy denial is final.** If browsing is turned off by policy, the agent says so and stops.

For an app that is not a web page, see [Let it use your desktop](../recipes/let-it-use-your-desktop.md). For how approvals and permissions work around actions like these, see [security](security.md). For the layer the browser sits on, see [what-kirocrew-is](what-kirocrew-is.md).
