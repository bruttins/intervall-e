/**
 * @file timer-utils.js
 * @description Shared utility functions for timer data management.
 *              Used by the companion app (settings), the watch app, and unit tests.
 *              All functions are pure (no side effects) to keep them fully testable.
 */

import {
  MAX_TIMERS,
  MIN_PHASE_DURATION_SECONDS,
  MAX_PHASE_DURATION_SECONDS,
  MIN_TITLE_LENGTH,
  MAX_TITLE_LENGTH,
  MIN_PHASE_LABEL_LENGTH,
  MAX_PHASE_LABEL_LENGTH,
  MIN_REPEATS,
  DEFAULT_TIMER_CONFIG,
  DEFAULT_WORK_COLOR,
  DEFAULT_REST_COLOR,
} from "./constants.js";

// ─── UUID Generation ──────────────────────────────────────────────────────────

/**
 * Generates a RFC 4122 UUID v4 string using Math.random().
 * Avoids crypto.randomUUID() which is unavailable on older Fitbit OS runtimes.
 *
 * @returns {string} e.g. "110e8400-e29b-41d4-a716-446655440000"
 */
export function generateUUID() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// ─── Validation ───────────────────────────────────────────────────────────────

/**
 * Validates a timer title for length and uniqueness.
 *
 * @param {string}   title          - Title to validate
 * @param {string[]} existingTitles - Already-used titles (exclude the timer being edited)
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateTitle(title, existingTitles = []) {
  const trimmed = (title || "").trim();

  if (trimmed.length < MIN_TITLE_LENGTH) {
    return { valid: false, error: "Timer name is required." };
  }
  if (trimmed.length > MAX_TITLE_LENGTH) {
    return {
      valid: false,
      error: `Timer name must be ${MAX_TITLE_LENGTH} characters or fewer.`,
    };
  }
  // Case-insensitive uniqueness check (FR-19)
  const lower = trimmed.toLowerCase();
  if (existingTitles.some((t) => t.trim().toLowerCase() === lower)) {
    return {
      valid: false,
      error: `A timer named "${trimmed}" already exists.`,
    };
  }
  return { valid: true };
}

/**
 * Validates a phase duration in seconds.
 *
 * @param {number} seconds
 * @returns {{ valid: boolean, error?: string }}
 */
export function validatePhaseDuration(seconds) {
  const n = Number(seconds);
  if (!Number.isInteger(n) || isNaN(n)) {
    return { valid: false, error: "Duration must be a whole number of seconds." };
  }
  if (n < MIN_PHASE_DURATION_SECONDS) {
    return {
      valid: false,
      error: `Minimum phase duration is ${MIN_PHASE_DURATION_SECONDS} second.`,
    };
  }
  if (n > MAX_PHASE_DURATION_SECONDS) {
    return {
      valid: false,
      error: `Maximum phase duration is ${MAX_PHASE_DURATION_SECONDS / 60} minutes (${MAX_PHASE_DURATION_SECONDS}s).`,
    };
  }
  return { valid: true };
}

/**
 * Validates a phase label for length.
 *
 * @param {string} label
 * @returns {{ valid: boolean, error?: string }}
 */
export function validatePhaseLabel(label) {
  const trimmed = (label || "").trim();
  if (trimmed.length < MIN_PHASE_LABEL_LENGTH) {
    return { valid: false, error: "Phase label is required." };
  }
  if (trimmed.length > MAX_PHASE_LABEL_LENGTH) {
    return {
      valid: false,
      error: `Phase label must be ${MAX_PHASE_LABEL_LENGTH} characters or fewer.`,
    };
  }
  return { valid: true };
}

/**
 * Validates a complete Timer object before saving.
 * Collects all errors and returns them together so the UI can display a
 * full list rather than one error at a time.
 *
 * @param {Object}   timer          - Timer to validate
 * @param {string[]} existingTitles - Other timers' titles (for uniqueness check)
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateTimer(timer, existingTitles = []) {
  const errors = [];

  // Title
  const titleResult = validateTitle(timer.title, existingTitles);
  if (!titleResult.valid) errors.push(titleResult.error);

  // Mode
  if (timer.mode !== "A" && timer.mode !== "B") {
    errors.push("Timer mode must be A or B.");
  }

  // Mode A: needs exactly 2 phases and valid repeat count
  if (timer.mode === "A") {
    if (!Number.isInteger(timer.repeats) || timer.repeats < MIN_REPEATS) {
      errors.push(`Repeats must be a whole number of at least ${MIN_REPEATS}.`);
    }
    if (!Array.isArray(timer.phases) || timer.phases.length !== 2) {
      errors.push("Mode A timers must have exactly 2 phases (work and rest).");
    }
  }

  // Mode B: needs at least 1 phase
  if (timer.mode === "B") {
    if (!Array.isArray(timer.phases) || timer.phases.length < 1) {
      errors.push("Mode B timers must have at least 1 phase.");
    }
  }

  // Validate each phase
  if (Array.isArray(timer.phases)) {
    timer.phases.forEach((phase, i) => {
      const num = i + 1;
      const durationResult = validatePhaseDuration(phase.durationSeconds);
      if (!durationResult.valid) {
        errors.push(`Phase ${num}: ${durationResult.error}`);
      }
      const labelResult = validatePhaseLabel(phase.label);
      if (!labelResult.valid) {
        errors.push(`Phase ${num}: ${labelResult.error}`);
      }
    });
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Returns true when the timer cap (MAX_TIMERS) has been reached.
 * Used to hide the "Create Timer" button (FR-23).
 *
 * @param {number} currentCount - Number of currently saved timers
 * @returns {boolean}
 */
export function isTimerCapReached(currentCount) {
  return currentCount >= MAX_TIMERS;
}

// ─── Factory Functions ────────────────────────────────────────────────────────

/**
 * Creates a new Phase object with defaults, optionally overridden.
 *
 * @param {Partial<Phase>} [overrides]
 * @returns {Phase}
 */
export function createPhase(overrides = {}) {
  return {
    id:              generateUUID(),
    label:           "Phase",
    durationSeconds: 60,
    color:           DEFAULT_WORK_COLOR,
    ...overrides,
  };
}

/**
 * Creates a new Timer object with defaults, optionally overridden.
 *
 * @param {Partial<Timer>} [overrides]
 * @param {number}         [sortOrder=0]
 * @returns {Timer}
 */
export function createTimer(overrides = {}, sortOrder = 0) {
  return {
    id:        generateUUID(),
    title:     "",
    mode:      "A",
    phases: [
      createPhase({ label: "Work", color: DEFAULT_WORK_COLOR }),
      createPhase({ label: "Rest", color: DEFAULT_REST_COLOR }),
    ],
    repeats:   4,
    sortOrder,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

/**
 * Creates the default timer pre-loaded on first launch (FR-24).
 * Mode A — 30 min work / 4 min rest / 4 rounds.
 *
 * @returns {Timer}
 */
export function createDefaultTimer() {
  return createTimer(
    {
      title:   DEFAULT_TIMER_CONFIG.title,
      mode:    "A",
      repeats: DEFAULT_TIMER_CONFIG.repeats,
      phases: [
        createPhase({
          label:           "Work",
          durationSeconds: DEFAULT_TIMER_CONFIG.workDurationSeconds,
          color:           DEFAULT_WORK_COLOR,
        }),
        createPhase({
          label:           "Rest",
          durationSeconds: DEFAULT_TIMER_CONFIG.restDurationSeconds,
          color:           DEFAULT_REST_COLOR,
        }),
      ],
    },
    0
  );
}

// ─── Runtime Helpers ──────────────────────────────────────────────────────────

/**
 * Expands a timer into a flat, ordered array of phases for sequential execution.
 *
 * - Mode A: repeats [work, rest] for `timer.repeats` rounds.
 * - Mode B: returns the phases array as-is (runs exactly once).
 *
 * @param {Timer} timer
 * @returns {Phase[]}
 */
export function expandPhasesForExecution(timer) {
  if (timer.mode === "A") {
    const expanded = [];
    for (let i = 0; i < timer.repeats; i++) {
      // Spread both phases in order for every round
      expanded.push(...timer.phases);
    }
    return expanded;
  }
  // Mode B: single pass through the user-defined sequence
  return [...timer.phases];
}

/**
 * Formats a duration in seconds as a "MM:SS" string for display on the watch.
 * Values below 0 are clamped to 0; fractional seconds are floored.
 *
 * @param {number} totalSeconds
 * @returns {string} e.g. "05:30"
 */
export function formatDuration(totalSeconds) {
  const s       = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(s / 60);
  const seconds = s % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/**
 * Returns a new array with the item at `fromIndex` moved to `toIndex`,
 * and `sortOrder` fields updated to reflect the new positions.
 * Does not mutate the original array.
 *
 * @param {Timer[]} timers    - Current ordered list
 * @param {number}  fromIndex - Index of the dragged item
 * @param {number}  toIndex   - Drop destination index
 * @returns {Timer[]}
 */
export function reorderTimers(timers, fromIndex, toIndex) {
  const result = [...timers];
  const [moved] = result.splice(fromIndex, 1);
  result.splice(toIndex, 0, moved);
  // Reassign sequential sortOrder values to match new positions
  return result.map((t, i) => ({ ...t, sortOrder: i }));
}
