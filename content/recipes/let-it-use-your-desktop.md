---
title: Let it use your desktop
description: Turn on Computer Use, give the agent one task in a desktop app, and know what it can touch and how to stop it.
category: Agents
difficulty: intermediate
time: 20 min
surfaces: [dashboard, cli]
tags: [computer-use, desktop, approvals, linux, headless]
updated: 2026-12-28
featured: false
prerequisites:
  - Kiro Crew 0.17.0 or later
  - A computer you are signed in to, or a headless Linux host
  - A dashboard chat in Normal approval mode
---

**Problem.** The thing you want done lives in a desktop app. There is no API, no command and no web page, so the agent can only tell you where to click. Computer Use lets it read the app's window and work the controls itself.

It acts in your real apps, as you. If your mail app is signed in, the agent can send mail from it. Computer Use is off until you turn it on, and you should start with an app where a wrong click costs nothing.

## See one task, call by call

The agent adds an entry to a small to-do app. Press Play, or click a step to see the call and its reply. Then change what happens in between.

```widget desktop-run
```

The agent works in a loop. It reads the window with `computer_get_state`, which lists the controls and gives each one a number. It acts on a number, and the reply brings the window as it is afterwards.

A number is only good for the reading it came from. After 90 seconds, or when a different control now has that number, the call is refused and nothing is sent. The refusal carries a fresh reading, so the agent can carry on from there.

## Pick the right tool first

| The task is in | Use |
|---|---|
| A web page | The browser tool. It has its own window, and you can sign in without the agent seeing the password. See [Let it browse](let-it-browse.md). |
| Files, or a program with a command line | The shell. It is faster and easier to check. |
| A desktop app with neither | Computer Use |

## Check what your system can do

| System | What you need | Limits |
|---|---|---|
| macOS | Accessibility and Screen Recording, granted to the app you started Kiro Crew from | Does not work over SSH or on a locked screen |
| Windows | A signed-in desktop. There is no permission screen. | Does not work from a service or over SSH. A key press takes your keyboard focus. |
| Linux, X11 | The desktop's accessibility bus (AT-SPI) | No screenshot of a covered window. A key press takes your keyboard focus. Display scaling above 1 is not supported. |
| Linux, Wayland | The desktop's accessibility bus (AT-SPI) | Numbered controls only: no screenshots, no key presses, no clicks at a point |
| Linux, no screen | A private desktop, see below | The agent's apps only, not yours |

On Linux, 0.17 brings a built-in driver, so there is nothing to download. An app that does not describe its controls to the accessibility bus gives the agent little to work with. Flatpak apps are one example.

If you use Wayland and need screenshots or key presses, log in with an X11 session. There is also an older upstream driver, which you choose with `"driver": "upstream"` in `computer_use.json`. It downloads a separate program, and it is due to be removed in a coming release, so try X11 first.

## Steps

### 1. Turn it on

Open **Settings > Computer Use** and click **Set up Computer Use**. The dialog takes you through the permissions your system needs and ends with a check. With the built-in driver, **Run check** lists the windows, reads one and takes a picture of it. It does not click or type.

On macOS, quit and reopen the app you started Kiro Crew from after you grant Screen Recording. The permission has no effect before that.

The switch itself is **Enable computer use**. Only you can turn it on, the agent cannot. Turning it on restarts your open chats, and their messages stay.

To see the state from a terminal:

```bash
kirocrew computer doctor
```

It changes nothing. It tells you whether this computer is supported, whether Computer Use is on, and what is missing.

### 2. Give it one small task

Open a simple app yourself, such as a notes or to-do app. Close windows you do not want read. Then ask for one thing with a result you can see:

```prompt
Use Computer Use in my Tasks app. Add an entry "Call the plumber", then read the window again and show me the line that proves it is there. Do not change anything else.
```

### 3. Read the cards

In Normal mode, Computer Use calls ask before they run, and that includes reading a window. Look at the app name and the number or text on the card before you allow it. If you take longer than 90 seconds, the agent's reading has expired and it has to try again.

In Trust and YOLO there are no cards. For a real app with your accounts in it, stay in Normal. [Pick an approval mode](pick-an-approval-mode.md) covers the modes.

### 4. Check the result

Every action's reply has an Effect line: confirmed, no change seen, or could not confirm. The proof is the window read again after the action. Ask the agent to show you that line, or look at the app.

### 5. Know how to stop it

- **Stop the turn** in the chat. The agent makes no further calls.
- **Turn off Enable computer use.** It is checked on every call, so the next one is refused in every chat.
- **Turn off Private desktop**, if you use one. That closes every app on it.

An action that was already sent is not undone.

## Watch it work

A desktop card in the chat shows the screenshots the agent takes. Two switches in **Settings > Computer Use > More** are off by default:

- **Live view of the agent's window** shows the window as moving pictures while the agent works. It does not work on Wayland, and a window with a password field is not shown.
- **Keep the screen awake while Computer Use runs** holds the screen on until up to five minutes after the last action. On macOS and Windows this also holds off the screen lock, so use it only where nobody else can walk up to the computer.

## Use a private desktop on a server (0.17+)

A headless Linux host has no windows to work in. A private desktop is a screen that exists only for the agent, with its own apps.

Install the packages first. On Debian or Ubuntu:

```bash
sudo apt install xvfb dbus-daemon at-spi2-core gsettings-desktop-schemas libatk-adaptor fonts-dejavu-core
```

On Fedora and similar:

```bash
sudo dnf install xorg-x11-server-Xvfb dbus-daemon at-spi2-core gsettings-desktop-schemas at-spi2-atk dejavu-sans-fonts
```

Then turn on **Private desktop** in Settings > Computer Use. It needs Linux 5.3 or later, a regular user rather than root, and the agent sandbox working. `kirocrew computer doctor` names what is missing. In a container, that is often user namespaces.

Know these before you rely on it:

- Apps on the private desktop run outside the agent's sandbox. They can use your account's files and the network, and nobody is watching that screen.
- Every start gets an empty home folder, so apps do not remember settings or sign-ins from last time.
- Up to 12 apps can run. Flatpak and Snap apps do not.
- It is refused when the computer has a desktop session of its own.

## What it refuses

These hold in every approval mode:

- **Password fields.** The agent sees `<secure>` in place of the content and cannot type there. Type passwords yourself.
- **Kiro Crew's own dashboard.** A window with "Kiro Crew" in its title is refused.
- **Starting a program by path or address.** The agent can start an app by its name only.
- **An old number**, as in the widget above.

These checks do not judge whether an action is a good idea. A Send or Delete button is a button like any other, so the card is where you catch it.

## What can go wrong

- **The agent sees no windows.** On macOS the screen is locked or a permission is missing. On Windows, Kiro Crew runs as a service or over SSH. Run `kirocrew computer doctor`.
- **A click does nothing on Linux.** Some GTK and Qt apps ignore a click sent to a point. Ask the agent to use the numbered control.
- **Your typing lands in the wrong app.** A key press from the agent moved the keyboard focus. Leave the keyboard alone while it works, or ask it to fill fields with `computer_set_value`, which sends no keys.
- **Your mouse pointer moves.** The agent used the `global` click method. The other methods leave the pointer where it is.
- **The switch is locked.** A policy on this install turns Computer Use off, and you cannot change that from Settings.
- **You want to know what it did.** Each call is in the security log. `kirocrew security events --since 1h` lists the last hour.

## What you learned

The agent reads a window, acts on a number, and reads again. Start in Normal mode with an app that does not matter, use the browser for web pages, and turn **Enable computer use** off when you are done.
