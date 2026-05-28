/**
 * @file constants.js
 * @description App-wide constants shared between the watch app, companion, and
 *              settings page. Centralising them here prevents magic numbers
 *              from being scattered across the codebase.
 */

// ─── Timer List Limits ────────────────────────────────────────────────────────

/** Maximum number of timers the user can save at one time (FR-23). */
export const MAX_TIMERS = 10;

// ─── Phase Duration Bounds ────────────────────────────────────────────────────

/** Minimum duration for a single phase in seconds (FR-06). */
export const MIN_PHASE_DURATION_SECONDS = 1;

/** Maximum duration for a single phase in seconds = 90 minutes (FR-06). */
export const MAX_PHASE_DURATION_SECONDS = 5400;

// ─── Title / Label Length Constraints ────────────────────────────────────────

/** Minimum characters required for a timer title. */
export const MIN_TITLE_LENGTH = 1;

/** Maximum characters allowed for a timer title. */
export const MAX_TITLE_LENGTH = 40;

/** Minimum characters required for a phase label. */
export const MIN_PHASE_LABEL_LENGTH = 1;

/** Maximum characters allowed for a phase label. */
export const MAX_PHASE_LABEL_LENGTH = 30;

// ─── Mode A Constraints ───────────────────────────────────────────────────────

/** Minimum number of repeats for a Mode A timer (FR-03). */
export const MIN_REPEATS = 1;

// ─── Storage & Messaging Keys ─────────────────────────────────────────────────

/** Filename used to persist the timer list on the watch filesystem. */
export const TIMERS_FILE = "timers.json";

/** settingsStorage key used by the companion to persist the timer list. */
export const STORAGE_KEY_TIMERS = "timers";

/** settingsStorage key used to persist navigation state in the settings UI. */
export const STORAGE_KEY_NAV = "nav";

/** Message type sent from companion → watch when pushing timer data. */
export const MSG_SYNC = "SYNC_TIMERS";

/** Message type sent from watch → companion to request a fresh sync. */
export const MSG_REQUEST_SYNC = "REQUEST_SYNC";

// ─── Vibration Configuration ──────────────────────────────────────────────────

/**
 * Vibration pattern definitions.
 *
 * `pattern`  — Fitbit named haptic pattern (mapped in app/vibration.js).
 * `count`    — Number of times to fire the pattern.
 * `interval` — Milliseconds between burst starts (on-time + off-time).
 */
export const VIBRATION = {
  /** 5 short bursts — fired after each non-final phase (FR-08). */
  INTER_PHASE: { pattern: "nudge", count: 5, interval: 200 },

  /** 3 long bursts — fired after the final phase of the session (FR-09). */
  SESSION_COMPLETE: { pattern: "alert", count: 3, interval: 700 },
};

// ─── Phase Colour Swatches ────────────────────────────────────────────────────

/**
 * Preset colour swatches available for phase colour selection in the
 * companion app. Chosen for strong contrast on small AMOLED displays
 * and clear visual distinction between work and rest phases.
 *
 * @type {Array<{ label: string, hex: string }>}
 */
export const COLOR_SWATCHES = [
  { label: "Coral",   hex: "#FF6B6B" },
  { label: "Teal",    hex: "#4ECDC4" },
  { label: "Amber",   hex: "#FFB347" },
  { label: "Violet",  hex: "#A78BFA" },
  { label: "Sky",     hex: "#38BDF8" },
  { label: "Lime",    hex: "#84CC16" },
  { label: "Rose",    hex: "#FB7185" },
  { label: "Indigo",  hex: "#6366F1" },
];

/** Default colour for a work phase (Coral — energetic). */
export const DEFAULT_WORK_COLOR = "#FF6B6B";

/** Default colour for a rest phase (Teal — recovery). */
export const DEFAULT_REST_COLOR = "#4ECDC4";

// ─── Default Timer (FR-24) ────────────────────────────────────────────────────

/**
 * Seed values for the default timer pre-loaded on first launch.
 * Mode A: 30 min work / 4 min rest / 4 rounds.
 */
export const DEFAULT_TIMER_CONFIG = {
  title:               "Classic 30/4",
  mode:                "A",
  repeats:             4,
  workDurationSeconds: 1800, // 30 minutes
  restDurationSeconds: 240,  // 4 minutes
};

// ─── Runtime Timing ───────────────────────────────────────────────────────────

/**
 * How long (ms) the "Session Complete" screen is shown before auto-returning
 * to the timer list. The spec states 3 seconds.
 */
export const COMPLETE_SCREEN_DURATION_MS = 3000;
