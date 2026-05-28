# Fitbit Interval Timer — intervall-e

A Fitbit OS interval timer app for **Versa 2** (SDK 4.2) and **Versa 3** (SDK 5.0),
with a companion settings page for managing timers from your phone.

---

## Features

- **Mode A** — repeating work / rest cycles with a configurable round count
- **Mode B** — fully custom sequence of named phases, each with its own duration and colour
- **Haptic alerts** — 5 short bursts between phases; 3 long bursts at session end
- **Controls** — Pause / Resume / Skip / Stop from the watch
- **Offline operation** — runs any previously synced timer without a phone connection
- **Companion app** — create, edit, reorder (drag-and-drop), and delete up to 10 timers

---

## Project Structure

```
intervall-e/
├── common/            # Shared logic (watch + companion)
│   ├── constants.js   # App-wide constants (limits, vibration config, colours)
│   ├── devices.js     # Device model registry — add new Fitbit models here
│   └── timer-utils.js # Validation, factory functions, runtime helpers
├── app/               # Watch app (runs on Fitbit OS)
│   ├── index.js       # Entry point
│   ├── timer-engine.js# Drift-corrected timer state machine
│   ├── vibration.js   # Haptic pattern sequencer
│   ├── screens.js     # SVG screen manager
│   └── storage.js     # Watch-side file persistence
├── companion/
│   └── index.js       # Companion: sync timer list to watch via peerSocket
├── settings/          # Companion settings UI (JSX)
│   ├── index.jsx      # Root component + navigation + first-launch defaults
│   ├── TimerList.jsx  # Timer list (drag-drop reorder, delete, create)
│   ├── TimerEditor.jsx# Create / edit timer form
│   └── PhaseEditor.jsx# Inline phase card (label, duration, colour swatch)
├── resources/         # Watch UI (SVG-based)
│   ├── index.gui      # Screen layout (list / running / paused / complete)
│   ├── widgets.gui    # Tile list widget pool
│   └── styles.css     # Watch CSS
└── tests/
    └── timer-utils.test.js  # Unit tests for common/ logic
```

---

## Getting Started

### Prerequisites

- Node.js ≥ 18
- A [Fitbit developer account](https://dev.fitbit.com)
- The Fitbit mobile app installed and a paired Versa 2 or Versa 3

### Install dependencies

```bash
npm install
```

### Build

```bash
npm run build
```

### Deploy to device (interactive CLI)

```bash
npm run dev
```

The `fitbit` CLI will guide you through connecting to your device and sideloading the app.

### Run unit tests

```bash
npm test
```

---

## Adding a New Fitbit Model

1. Open [`common/devices.js`](common/devices.js) and add a new entry to `DEVICE_REGISTRY`
   with the device's build target codename, SDK version, and display dimensions.
2. Set `supported: true` on the new entry.
3. Add the build target codename to the `buildTargets` array in [`package.json`](package.json).
4. Run `npm run build` to verify compilation for the new target.

No other code changes are required for standard screen layouts — the watch UI
uses percentage-based sizing where possible.

---

## Data Model

```
Timer {
  id:              string   // UUID v4
  title:           string   // 1–40 chars, unique
  mode:            'A'|'B'
  phases:          Phase[]  // Mode A: [work, rest]; Mode B: 1+
  repeats:         number   // Mode A only, ≥ 1
  sortOrder:       number   // 0-based list position
  createdAt:       string   // ISO timestamp
}

Phase {
  id:              string   // UUID v4
  label:           string   // 1–30 chars
  durationSeconds: number   // 1–5400 (1s – 90min)
  color:           string   // Hex e.g. "#FF6B6B"
}
```

---

## Vibration Patterns

| Event | Pattern |
|---|---|
| End of any non-final phase | 5 × short burst (nudge, 200 ms interval) |
| End of final phase (session done) | 3 × long burst (alert, 700 ms interval) |

---

## License

GPL-3.0 — see [LICENSE](LICENSE).
