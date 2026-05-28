# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with this repository.

## Commands

```bash
npm install          # Install dependencies
npm run build        # Compile via fitbit-build (Rollup + Fitbit SDK)
npm run dev          # Interactive Fitbit CLI — connect device and sideload
npm test             # Run Jest unit tests
npm test -- --coverage   # Run tests with coverage report
```

To run a single test file:
```bash
npx jest tests/timer-utils.test.js
```

## Architecture

This is a **Fitbit OS application** targeting the Versa 2 (SDK 4.x). It has three runtime contexts that cannot share code at runtime but share `common/` logic at build time:

| Layer | Directory | Runtime | Purpose |
|---|---|---|---|
| Watch app | `app/` | Fitbit OS on device | Display + execute timers, haptic alerts |
| Companion | `companion/` | Fitbit mobile app (JS) | Sync bridge — settings → watch |
| Settings UI | `settings/` | Fitbit mobile app (JSX) | React-like companion settings page |
| Shared logic | `common/` | All three (built in) | Pure functions, constants, data model |

### Data flow

```
settings/index.jsx  →  settingsStorage  →  companion/index.js
                                         →  peerSocket → watch app (app/)
```

The companion is a passive relay — it has no timer logic. The settings page writes to `settingsStorage`; `companion/index.js` listens for changes via `settingsStorage.onchange` and immediately pushes via `peerSocket`. The watch caches the last received list in its local filesystem (`timers.json`) for offline use.

### Timer engine state machine (`app/timer-engine.js`)

```
IDLE → RUNNING → PAUSED → RUNNING → COMPLETE → IDLE
                        ↘ (stop)  → IDLE
```

The engine uses **wall-clock drift correction** (`Date.now()` vs. naive `setInterval` counting) to stay within ±1 second over a 90-minute session. Vibration callbacks (`onDone`) are used to chain phase transitions — the next phase starts only _after_ all inter-phase vibration bursts have fired.

### Screen manager (`app/screens.js`)

Four SVG layers in `resources/index.gui`: `#screen-list`, `#screen-running`, `#screen-paused`, `#screen-complete`. Only one is `display:inline` at a time; `_showScreen()` swaps visibility. The timer list uses Fitbit's tile-list virtual scrolling widget configured via a `delegate`.

## Testing Scope

**Only `common/` is testable with Jest.** The `app/` modules import Fitbit built-ins (`document`, `haptics`, `messaging`, `clock`, `display`) that don't exist in Node.js, so they are excluded from the test suite. The `babel.config.js` transforms ES modules to CommonJS **in the test environment only** — do not add global transforms or `fitbit-build` will break.

Tests live in `tests/` and cover: validation functions, factory functions (`createTimer`, `createPhase`, `createDefaultTimer`), `expandPhasesForExecution`, `reorderTimers`, and `formatDuration`.

## Key Implementation Details

- **UUID generation**: Uses `Math.random()`-based v4 rather than `crypto.randomUUID()`, which is unavailable on Fitbit OS 4.x.
- **Timer modes**: Mode A expands `[work, rest]` phases into a flat array repeated `timer.repeats` times via `expandPhasesForExecution()`. Mode B uses phases as-is (single pass).
- **Vibration**: Configured entirely via `VIBRATION` constants in `common/constants.js`. Patterns use `setTimeout` sequencing — `playInterPhaseVibration` (5 × nudge, 200 ms) fires before the next phase starts; `playSessionCompleteVibration` (3 × alert, 700 ms) fires at session end.
- **All magic numbers** (durations, limits, keys, colours) live in `common/constants.js`.

## Adding a New Fitbit Device Target

1. Add an entry to `DEVICE_REGISTRY` in `common/devices.js` with the codename, SDK version, and display dimensions.
2. Add the codename to `buildTargets` in `package.json`.
3. Run `npm run build` to verify.

SDK version requirements are documented in `_buildNotes` inside `package.json` — switching targets (e.g. Versa 3 = SDK 5.x, Versa 4 / Sense 2 = out of scope) requires changing the `@fitbit/sdk` dependency version as well.
