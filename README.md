# ⏱ Countdown Timers — Chrome Extension

A lightweight Chrome extension that displays customisable countdown timers as a persistent bar at the bottom of every browser window. Click to start, click to reset. Plays a jingle when time's up.

---

## Features

- **Always-visible timer bar** — timers sit pinned to the bottom of every page, so you never lose track of them
- **Multiple timers** — create as many timers as you need, each with a custom name and duration
- **One-click start / reset** — click a timer to start it; click again while running to stop and reset it
- **Auto-restart** — optional mode that automatically restarts a timer when it finishes, looping until you manually stop it
- **Alarm jingle** — a cheerful ascending tone plays when a timer reaches zero
- **Per-timer visibility** — hide individual timers from the bar without deleting them
- **Show/hide bar toggle** — instantly hide the entire timer bar when you don't need it
- **Sorted by duration** — timers are displayed longest-first, left to right

---

## Installation

This extension is not published to the Chrome Web Store. Install it manually in Developer Mode:

1. Download or clone this repository and unzip it if needed
2. Open Chrome and navigate to `chrome://extensions`
3. Enable **Developer mode** using the toggle in the top-right corner
4. Click **Load unpacked**
5. Select the `countdown-timers` folder

The extension icon will appear in your Chrome toolbar.

---

## Usage

### The Timer Bar

Once installed, a dark bar appears at the bottom of every page showing your configured timers.

| Action | Result |
|---|---|
| Click an idle timer | Starts the countdown |
| Click a running timer | Stops and resets to full duration |

Each timer chip shows:
- The remaining time in `MM:SS` format
- The timer's name
- A green progress bar draining along the bottom as time runs down
- A ▶ or ■ indicator showing current state

Timers are ordered **longest duration first**, left to right.

---

### Popup (Extension Icon)

Click the extension icon in the toolbar to access quick settings:

- **Show timer bar** — toggle the entire timer bar on or off across all pages
- **Auto-restart on finish** — when enabled, any timer that reaches zero will immediately restart and loop continuously. Clicking a running timer to stop it will always reset it regardless of this setting
- **Manage Timers** — opens the full settings page

---

### Managing Timers (Settings Page)

Right-click the extension icon and choose **Options**, or click **Manage Timers** in the popup.

#### Adding a timer
1. Click **Add Timer**
2. Enter a name (e.g. *Pasta*, *Pomodoro*, *Tea*)
3. Set the duration in minutes and seconds
4. Click **Save Timer**

#### Editing a timer
Click the ✏️ pencil icon on any timer row to update its name or duration.

#### Deleting a timer
Click the 🗑 bin icon on any timer row. You will be asked to confirm.

#### Showing / hiding individual timers
Each timer row has a toggle switch. Turn it off to hide that timer from the bar without deleting it. Turn it back on to restore it.

---

## File Structure

```
countdown-timers/
├── manifest.json       # Extension manifest (MV3)
├── background.js       # Service worker — handles alarms when no tab is active
├── content.js          # Injected into every page — renders and drives the timer bar
├── content.css         # Styles for the injected timer bar
├── popup.html          # Extension popup UI
├── popup.js            # Popup logic (toggles, settings)
├── options.html        # Settings page UI
├── options.js          # Settings page logic (add/edit/delete timers)
├── options.css         # Settings page styles
├── offscreen.html      # Offscreen document for background audio playback
├── offscreen.js        # Plays alarm sound from the offscreen document
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## Permissions

| Permission | Reason |
|---|---|
| `storage` | Save timer configurations and state across sessions |
| `alarms` | Fire timer completion events even when no tab is active |
| `offscreen` | Play audio from the background service worker |

---

## Notes

- Timers survive page navigation — they continue counting down as you browse
- If a timer finishes while no page is open, the alarm fires via the background service worker when you next open a tab
- Timer configurations sync via `chrome.storage.sync` — if you're signed into Chrome they will follow you across devices
- Timer running state is stored locally via `chrome.storage.local` and does not sync

---

## License

MIT