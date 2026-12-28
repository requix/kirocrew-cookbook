---
title: Trust a site for the chat
description: Let the agent's browser work one site without a card each step, and see what a site grant, Trust all tools and YOLO cover.
category: Browser
difficulty: intermediate
time: 10 min
surfaces: [dashboard]
tags: [browser, trust, approvals, security, local-preview]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew 0.16.0 or later
  - Browser set up in Settings > Browser
---

**Problem.** The agent is filling in a form on your team's admin site. Every file it attaches and every small script it runs stops on a card, so you sit there pressing Allow. Turning on Trust all tools makes the cards stop, but then the agent can also run DevTools commands and plain fetches on any site without asking. You want something in between: trust this one site, for this chat, and nothing more.

This recipe shows what a site grant covers, how to give one, and which addresses the browser will not open whatever you grant. For the browser itself, read [Browser](../concepts/browser.md). For approval modes in general, read [Pick an approval mode](pick-an-approval-mode.md).

## See what each grant covers

Six sites, six browser steps. Pick the chat's grant and each tile says whether the step runs, asks you on a card, or is refused. The read and act grants name `docs.example.com`.

```widget site-trust
```

Press Play to walk the grants from none to YOLO. Turn on **Agent asks before each step** to see a custom agent that asks for every browser step. Click a tile for its rule and the source file. Click a total to pick out its tiles.

Three things hold whatever you pick:

- **The address gate comes first.** The browser opens public http(s) pages and the exact `host:port` entries you list in Settings > Browser. An unlisted `localhost` port or private IP address is refused under YOLO too.
- **A site grant names one host.** `docs.example.com` and `example.com` are two hosts. A dev server's grant names its port too.
- **cdp and http_get always ask, unless you trust all tools.** No site grant covers them. `cdp` can read every site's cookies and control every tab, and `http_get` fetches outside the browser.

## Steps

### 1. Know what already runs

On the default agent, opening a page, reading it, scrolling, taking a screenshot, clicking and typing run without a card. Four steps stop on their own card in the chat:

| Step | What the card says it can do |
|---|---|
| `upload` | sends files from this computer to the page |
| `js` | runs a script that can read and change anything the page shows |
| `cdp` | can read every site's cookies and control every tab |
| `http_get` | fetches a URL directly, outside the browser |

These cards have Allow and Deny and no text box. One Allow runs one step. If no dashboard window is open to show the card, the step does not run.

### 2. Trust the site from the card

When an `upload` card, or a `js` card for the agent's current tab, comes up on the site you want, pick the middle choice:

> Trust docs.example.com for this chat: read, click, type, upload and run scripts

It runs the step now and stores the grant. Until the chat ends, uploads and current-tab scripts on that host run without a card. The card offers this only for the page's own host; a `js` that names another tab or frame, `cdp` and `http_get` never offer it.

### 3. Pick read or act on an agent that asks each step

If your agent asks before every browser step, its approval card has a **Trust** menu with two site grants. The menu shows the one that fits the step in front of you:

- **Trust reading pages on docs.example.com for this session.** Offered on a reading step. Covers opening, reading, scrolling and screenshots on that host.
- **Trust reading, clicking, typing and uploading on docs.example.com for this session.** Offered on a clicking, typing or upload step. Covers reading too, plus `js` in the current tab.

Pick read for a site you only want summarized. Pick act for a site the agent has to work. A site grant has no lifetime option: it lasts for the session.

### 4. Add your dev server to the local addresses

To let the agent test your own dev server, open **Settings > Browser > More** and add its address, such as `localhost:5173`, under **Local addresses for the Preview tab and Kiro's browser**. An entry is `host:port`, with the host `localhost`, `127.0.0.1`, `[::1]`, a dev name such as `myapp.test`, or a private IPv4 address such as `192.168.1.20`. The port is required and matched exactly, so one entry opens one server. The dashboard's own port is refused even when listed.

The agent can also reach an internal site by a host name that resolves to a private address. A name that resolves to loopback or an IPv4 link-local address is refused.

The agent cannot add entries for itself while its sandbox is on. Add them yourself.

### 5. Keep Trust all tools for short bursts

**Trust all tools** (the Trust approval mode) and **YOLO** lift every browser card, `cdp` and `http_get` included. Use a site grant when one site is all the agent needs. Switch back when the burst is over: YOLO covers one chat or the whole gateway, and ends after 6 hours by default.

## What can go wrong

- **The step asked again on the site you trusted.** The page moved to another host, by a redirect or a link, between the approval and the step. The step is refused with `trust_scope_changed` and the agent's retry meets a card. Check where the page is before you allow it.
- **An upload still asks after you trusted the site.** The file is in a folder the agent's sandbox hides, such as `~/.kube`. Those ask even under Trust all tools or YOLO.
- **The card has no Trust choice.** Your operator named the browser tool in `hooks.confirm_tools`, which always puts it to a person, or the card is for a `js` in another tab, `cdp` or `http_get`.
- **The agent cannot open your dev server.** The address is not in the local addresses, the port differs, or you listed the dashboard's own port.
- **An internal page loads but its data does not.** That is a different setting. **Settings > Security > Browser** has `browser.local_network_access`, which lets a page you opened fetch from your private network. It is on by default and never opens loopback or cloud metadata addresses.
- **An app's agent keeps asking for uploads.** An app's own agent browses only the **Browsing sites** you approved on the app's page. That list never covers `upload`, `js`, `cdp`, `http_get` or closing a tab, so those still ask.
