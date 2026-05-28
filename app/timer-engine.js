/**
 * @file timer-engine.js
 * @description Core timer state machine for the watch app.
 *
 *              Uses wall-clock drift correction (Date.now()) rather than naive
 *              setInterval counting to maintain ±1 second accuracy over a
 *              90-minute session (NFR-03).
 *
 *              State machine:
 *                IDLE → RUNNING → PAUSED → RUNNING → COMPLETE → IDLE
 *                                        ↘ (stop) → IDLE
 *
 *              Public API:
 *                registerHandlers(handlers)  - bind event callbacks
 *                start(timer)               - load timer and begin first phase
 *                pause()                    - freeze countdown
 *                resume()                   - continue from frozen point
 *                skip()                     - advance to next phase immediately
 *                stop()                     - abort without vibration
 *                getStatus()                - current TimerState value
 *                getCurrentPhase()          - active Phase object or null
 *                getPhaseIndex()            - index in expanded phase array
 *                getExpandedPhases()        - full flat phase list for this session
 *                getRemainingMs()           - remaining ms in current phase
 */

import clock from "clock";
import { expandPhasesForExecution } from "../common/timer-utils.js";
import {
  playInterPhaseVibration,
  playSessionCompleteVibration,
  stopVibration,
} from "./vibration.js";

// ─── State Enum ───────────────────────────────────────────────────────────────

/**
 * All possible states of the timer engine.
 * @enum {string}
 */
export const TimerState = {
  IDLE:     "IDLE",
  RUNNING:  "RUNNING",
  PAUSED:   "PAUSED",
  COMPLETE: "COMPLETE",
};

// ─── Module-level State ───────────────────────────────────────────────────────

/** Mutable session state — reset fully on stop(). */
let state = _emptyState();

/** Event handler callbacks registered by the caller. */
let handlers = {
  onPhaseStart:     null,
  onTick:           null,
  onPhaseEnd:       null,
  onSessionComplete: null,
};

/** Returns a clean, zeroed state object. */
function _emptyState() {
  return {
    status:           TimerState.IDLE,
    expandedPhases:   [],   // Flat list of phases in execution order
    phaseIndex:       0,    // Current index into expandedPhases
    phaseEndTime:     0,    // Wall-clock ms at which current phase should end
    remainingMs:      0,    // Updated on each tick
    frozenRemainingMs: 0,   // Snapshot taken at pause()
  };
}

// ─── Event Registration ───────────────────────────────────────────────────────

/**
 * Registers event callbacks. Call once at app startup before start().
 *
 * @param {Object}   h
 * @param {Function} h.onPhaseStart      - (phase, phaseIndex, expandedPhases) => void
 * @param {Function} h.onTick            - (remainingMs) => void
 * @param {Function} h.onPhaseEnd        - (phase, isFinal) => void
 * @param {Function} h.onSessionComplete - () => void
 */
export function registerHandlers(h) {
  handlers = {
    onPhaseStart:      h.onPhaseStart      || null,
    onTick:            h.onTick            || null,
    onPhaseEnd:        h.onPhaseEnd        || null,
    onSessionComplete: h.onSessionComplete || null,
  };
}

// ─── Clock ────────────────────────────────────────────────────────────────────

/**
 * Activates the Fitbit clock module at 1-second granularity.
 * The tick handler derives remaining time from Date.now() rather than
 * counting ticks — this is the core of drift correction.
 */
function _startClock() {
  clock.granularity = "seconds";
  clock.ontick = _handleTick;
}

/** Deactivates the clock tick handler. */
function _stopClock() {
  clock.granularity = "off";
  clock.ontick = null;
}

/**
 * Called ~once per second by the Fitbit clock module.
 * Computes remaining time using wall-clock arithmetic to avoid drift.
 */
function _handleTick() {
  if (state.status !== TimerState.RUNNING) return;

  const now = Date.now();
  state.remainingMs = Math.max(0, state.phaseEndTime - now);

  // Notify the screen manager so the countdown display updates
  if (typeof handlers.onTick === "function") {
    handlers.onTick(state.remainingMs);
  }

  // Transition to next phase when time runs out
  if (state.remainingMs <= 0) {
    _handlePhaseEnd();
  }
}

// ─── Phase Lifecycle ──────────────────────────────────────────────────────────

/**
 * Starts the phase at the given index in the expanded phase list.
 *
 * @param {number} index
 */
function _startPhase(index) {
  const phase = state.expandedPhases[index];
  state.phaseIndex  = index;
  state.phaseEndTime = Date.now() + phase.durationSeconds * 1000;
  state.remainingMs  = phase.durationSeconds * 1000;
  state.status       = TimerState.RUNNING;

  if (typeof handlers.onPhaseStart === "function") {
    handlers.onPhaseStart(phase, index, state.expandedPhases);
  }
}

/**
 * Handles the natural (or skip-triggered) end of the current phase.
 * Fires the appropriate vibration, then either starts the next phase
 * or marks the session as complete.
 */
function _handlePhaseEnd() {
  const currentPhase = state.expandedPhases[state.phaseIndex];
  const nextIndex    = state.phaseIndex + 1;
  const isFinal      = nextIndex >= state.expandedPhases.length;

  // Notify observers (the screen manager uses this for logging / future hooks)
  if (typeof handlers.onPhaseEnd === "function") {
    handlers.onPhaseEnd(currentPhase, isFinal);
  }

  if (isFinal) {
    // ── Session complete ────────────────────────────────────────────────────
    _stopClock();
    state.status = TimerState.COMPLETE;

    // Fire 3 long bursts, then notify the screen manager
    playSessionCompleteVibration(() => {
      if (typeof handlers.onSessionComplete === "function") {
        handlers.onSessionComplete();
      }
    });
  } else {
    // ── Advance to next phase ───────────────────────────────────────────────
    // Fire 5 short bursts, then immediately start the next phase
    playInterPhaseVibration(() => {
      _startPhase(nextIndex);
    });
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Loads a timer and starts the first phase from the beginning.
 * Any previously running session is stopped cleanly first.
 *
 * @param {Timer} timer
 */
export function start(timer) {
  stop(); // clean up any prior session
  state.expandedPhases = expandPhasesForExecution(timer);
  _startClock();
  _startPhase(0);
}

/**
 * Pauses the running timer, freezing the remaining time.
 * No vibrations fire while paused (FR-12, AC3).
 */
export function pause() {
  if (state.status !== TimerState.RUNNING) return;
  state.frozenRemainingMs = state.remainingMs;
  state.status = TimerState.PAUSED;
  _stopClock();
}

/**
 * Resumes a paused timer from exactly where it was frozen.
 * Recalculates phaseEndTime from the current wall clock.
 */
export function resume() {
  if (state.status !== TimerState.PAUSED) return;
  state.phaseEndTime = Date.now() + state.frozenRemainingMs;
  state.remainingMs  = state.frozenRemainingMs;
  state.status = TimerState.RUNNING;
  _startClock();
}

/**
 * Immediately ends the current phase, triggering the normal phase-end
 * vibration and advancing to the next phase (or completing the session).
 * Works in both RUNNING and PAUSED states (FR-13, AC1).
 */
export function skip() {
  if (state.status !== TimerState.RUNNING && state.status !== TimerState.PAUSED) return;
  // Stop the clock before handling phase end to avoid a double-trigger
  _stopClock();
  // Temporarily force RUNNING so _handlePhaseEnd behaves correctly
  state.status = TimerState.RUNNING;
  _handlePhaseEnd();
}

/**
 * Aborts the session immediately without any vibration and resets state
 * to IDLE (FR-14, AC1).
 */
export function stop() {
  _stopClock();
  stopVibration();
  state = _emptyState();
}

// ─── Accessors ────────────────────────────────────────────────────────────────

/** @returns {string} Current TimerState value */
export function getStatus() {
  return state.status;
}

/** @returns {Phase | null} Active phase object, or null when idle */
export function getCurrentPhase() {
  if (!state.expandedPhases.length) return null;
  return state.expandedPhases[state.phaseIndex] || null;
}

/** @returns {number} Index of the current phase in the expanded list */
export function getPhaseIndex() {
  return state.phaseIndex;
}

/** @returns {Phase[]} Full flat phase list for the current session */
export function getExpandedPhases() {
  return state.expandedPhases;
}

/** @returns {number} Remaining milliseconds in the current phase */
export function getRemainingMs() {
  return state.remainingMs;
}
