/**
 * @file screens.js
 * @description Watch-side screen manager.
 *              Controls which SVG layer is visible and updates DOM element
 *              text/fill properties as the timer state changes.
 *
 *              Screens:
 *                LIST     (#screen-list)     — scrollable timer selection
 *                RUNNING  (#screen-running)  — active countdown display
 *                PAUSED   (#screen-paused)   — frozen countdown + Resume
 *                COMPLETE (#screen-complete) — session finished confirmation
 *
 *              All element IDs used here must match those declared in
 *              resources/index.gui. The tile-list widget is configured with a
 *              delegate so the SDK handles virtual scrolling automatically.
 */

import document from "document";
import { formatDuration } from "../common/timer-utils.js";
import { COMPLETE_SCREEN_DURATION_MS } from "../common/constants.js";

// ─── Screen IDs ───────────────────────────────────────────────────────────────

const SCREEN = {
  LIST:     "screen-list",
  RUNNING:  "screen-running",
  PAUSED:   "screen-paused",
  COMPLETE: "screen-complete",
};

// ─── Module State ─────────────────────────────────────────────────────────────

/** Cached timer list for the tile-list delegate. */
let _timerList = [];

/** Callback invoked when the user taps a timer row. */
let _onTimerSelected = null;

/** Reference to the tile-list SVG widget (lazy-initialised). */
let _listWidget = null;

/** Handle for the complete-screen auto-return timer. */
let _completeTimeout = null;

// ─── Internal Helpers ─────────────────────────────────────────────────────────

/**
 * Makes one screen visible and hides all others.
 *
 * @param {string} screenId - One of the SCREEN constant values
 */
function _showScreen(screenId) {
  Object.values(SCREEN).forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.style.display = id === screenId ? "inline" : "none";
    }
  });
}

/**
 * Safely reads the text property of an SVG element by ID.
 * Logs a warning (instead of throwing) when the element is not found.
 *
 * @param {string} id  - SVG element ID
 * @param {string} val - Text value to set
 */
function _setText(id, val) {
  const el = document.getElementById(id);
  if (el) {
    el.text = val;
  } else {
    console.warn(`[screens] Element #${id} not found.`);
  }
}

/**
 * Safely sets the fill style of an SVG element.
 *
 * @param {string} id    - SVG element ID
 * @param {string} color - CSS hex colour
 */
function _setFill(id, color) {
  const el = document.getElementById(id);
  if (el) el.style.fill = color;
}

// ─── Tile List Setup ──────────────────────────────────────────────────────────

/**
 * Configures the tile-list widget delegate so the Fitbit SDK can
 * render each timer row on demand (virtual scrolling).
 * Called once on init and whenever showListScreen() runs.
 */
function _setupListDelegate() {
  _listWidget = document.getElementById("timer-list-widget");
  if (!_listWidget) {
    console.warn("[screens] #timer-list-widget not found.");
    return;
  }

  _listWidget.delegate = {
    /**
     * Returns metadata for the tile at `index`.
     * The SDK calls this before configureTile().
     */
    getTileInfo: (index) => ({ type: "timer-tile", index }),

    /**
     * Populates the visual elements of a tile with timer data.
     *
     * @param {Element} tile - The reused tile element
     * @param {Object}  info - Metadata from getTileInfo()
     */
    configureTile: (tile, info) => {
      const timer = _timerList[info.index];
      if (!timer) return;

      // Timer title
      const nameEl = tile.getElementById("tile-timer-name");
      if (nameEl) nameEl.text = timer.title;

      // Mode badge e.g. "A · 4×" or "B · 3 ph"
      const modeEl = tile.getElementById("tile-timer-mode");
      if (modeEl) {
        modeEl.text = timer.mode === "A"
          ? `A · ${timer.repeats}×`
          : `B · ${(timer.phases || []).length}ph`;
      }

      // Colour dot — first phase colour
      const dotEl = tile.getElementById("tile-color-dot");
      if (dotEl && timer.phases && timer.phases.length > 0) {
        dotEl.style.fill = timer.phases[0].color;
      }
    },
  };

  // Handle tap on any tile
  _listWidget.addEventListener("click", (evt) => {
    const idx = evt.tile ? evt.tile.index : null;
    if (idx !== null && typeof _onTimerSelected === "function") {
      _onTimerSelected(_timerList[idx]);
    }
  });
}

// ─── Running / Paused Content Updater ────────────────────────────────────────

/**
 * Writes current phase state into a set of SVG element IDs.
 * Used by both the running and paused screens (they share the same data).
 *
 * @param {string} prefix       - Element ID prefix: "running" or "paused"
 * @param {Phase}  phase        - Current phase
 * @param {number} phaseIndex   - Index in the expanded phase array
 * @param {number} totalPhases  - Total number of phases in this session
 * @param {number} remainingMs  - Remaining milliseconds
 */
function _populateActiveScreen(prefix, phase, phaseIndex, totalPhases, remainingMs) {
  _setFill(`${prefix}-bg`, phase.color);
  _setText(`${prefix}-phase-label`, phase.label);
  _setText(`${prefix}-countdown`, formatDuration(remainingMs / 1000));
  _setText(`${prefix}-round-indicator`, `${phaseIndex + 1} / ${totalPhases}`);
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Initialises the screen manager. Must be called once at app startup.
 * Hides all screens and sets up the tile-list delegate.
 */
export function initScreens() {
  Object.values(SCREEN).forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = "none";
  });
  _setupListDelegate();
}

/**
 * Shows the timer list screen, populated with the given array of timers.
 *
 * @param {Timer[]} timers    - Sorted array of synced timers
 * @param {Function} onSelect - Called with the chosen Timer when a row is tapped
 */
export function showListScreen(timers, onSelect) {
  _timerList        = timers;
  _onTimerSelected  = onSelect;

  // Refresh delegate reference in case it was set up before timers were loaded
  if (!_listWidget) _setupListDelegate();

  // Toggle empty-state message
  const emptyMsg = document.getElementById("list-empty-message");
  if (emptyMsg) {
    emptyMsg.style.display = timers.length === 0 ? "inline" : "none";
  }

  // Update the tile count so the SDK knows how many rows to render
  if (_listWidget) {
    _listWidget.length = timers.length;
  }

  _showScreen(SCREEN.LIST);
}

/**
 * Transitions to the running screen for a newly started phase.
 *
 * @param {Phase}   phase          - Phase that just started
 * @param {number}  phaseIndex     - Its index in the expanded list
 * @param {Phase[]} expandedPhases - Full flat phase list
 */
export function showRunningScreen(phase, phaseIndex, expandedPhases) {
  _populateActiveScreen(
    "running",
    phase,
    phaseIndex,
    expandedPhases.length,
    phase.durationSeconds * 1000
  );
  _showScreen(SCREEN.RUNNING);
}

/**
 * Updates the countdown on the running screen without switching screens.
 * Called every tick by the timer engine.
 *
 * @param {Phase}   phase          - Current phase
 * @param {number}  phaseIndex
 * @param {Phase[]} expandedPhases
 * @param {number}  remainingMs
 */
export function updateRunningScreen(phase, phaseIndex, expandedPhases, remainingMs) {
  _populateActiveScreen(
    "running",
    phase,
    phaseIndex,
    expandedPhases.length,
    remainingMs
  );
}

/**
 * Shows the paused screen, mirroring the running layout with a PAUSED badge.
 *
 * @param {Phase}   phase
 * @param {number}  phaseIndex
 * @param {Phase[]} expandedPhases
 * @param {number}  remainingMs
 */
export function showPausedScreen(phase, phaseIndex, expandedPhases, remainingMs) {
  _populateActiveScreen(
    "paused",
    phase,
    phaseIndex,
    expandedPhases.length,
    remainingMs
  );
  _showScreen(SCREEN.PAUSED);
}

/**
 * Shows the session-complete screen and sets up the auto-return.
 * The screen returns to the timer list after COMPLETE_SCREEN_DURATION_MS,
 * or immediately when tapped (FR: Session Complete Screen).
 *
 * @param {Function} onReturn - Called when returning to the list
 */
export function showCompleteScreen(onReturn) {
  // Cancel any existing auto-return from a previous session
  if (_completeTimeout !== null) {
    clearTimeout(_completeTimeout);
    _completeTimeout = null;
  }

  _showScreen(SCREEN.COMPLETE);

  const doReturn = () => {
    if (_completeTimeout !== null) {
      clearTimeout(_completeTimeout);
      _completeTimeout = null;
    }
    if (typeof onReturn === "function") onReturn();
  };

  // Auto-return after 3 seconds
  _completeTimeout = setTimeout(doReturn, COMPLETE_SCREEN_DURATION_MS);

  // Allow tapping the screen to return early
  const completeEl = document.getElementById(SCREEN.COMPLETE);
  if (completeEl) {
    completeEl.addEventListener("click", doReturn, { once: true });
  }
}
